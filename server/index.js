import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import fs from 'fs'
import Stripe from 'stripe'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { logger } from './logger.js'
import { getPickupPoints, getPickupCities } from './pickup-points.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

const UPLOADS_DIR = join(__dirname, 'uploads')
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })

const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif']
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || '').toLowerCase()
    const safeExt = ALLOWED_EXT.includes(ext) ? ext : '.jpg'
    cb(null, `${crypto.randomUUID()}${safeExt}`)
  },
})
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    cb(null, allowed.includes(file.mimetype))
  },
})

process.on('uncaughtException', (err) => {
  logger.error(err, { type: 'uncaughtException' })
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error(reason instanceof Error ? reason : String(reason), {
    type: 'unhandledRejection',
    promise: String(promise),
  })
})

const LOG_REQUESTS = /^(1|true|yes)$/i.test(String(process.env.LOG_REQUESTS || '').trim())

const app = express()
const corsOrigin = process.env.CORS_ORIGIN
app.use(cors(corsOrigin ? { origin: corsOrigin.split(',').map((o) => o.trim()) } : {}))
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(UPLOADS_DIR))

if (LOG_REQUESTS) {
  app.use((req, _res, next) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '-'
    logger.info('request', { method: req.method, path: req.path, ip })
    next()
  })
}

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null

const DB_PATH = join(__dirname, 'db.json')

function readDb() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8')
    return JSON.parse(data)
  } catch (err) {
    logger.warn('readDb failed, using empty data', { error: err.message })
    return { products: [], orders: [] }
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
  } catch (err) {
    logger.error(err, { context: 'writeDb' })
    throw err
  }
}

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
const JWT_SECRET = process.env.JWT_SECRET || process.env.ADMIN_PASSWORD || 'maxprofit-secret-key-change-in-production'
if (process.env.NODE_ENV === 'production') {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    logger.error('In production set ADMIN_PASSWORD (min 8 chars) in .env')
    process.exit(1)
  }
  if (!process.env.JWT_SECRET && !process.env.ADMIN_PASSWORD) {
    logger.error('In production set JWT_SECRET (or ADMIN_PASSWORD) in .env')
    process.exit(1)
  }
}
const ADMIN_PASSWORD_CHECK = ADMIN_PASSWORD || 'admin123'

function jwtSign(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 86400000 })).toString('base64url')
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${sig}`
}

function jwtVerify(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString())
    if (payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' })
  const token = auth.slice(7)
  const payload = jwtVerify(token)
  if (!payload) return res.status(401).json({ error: 'Invalid token' })
  req.user = payload
  next()
}

// Address validation (Nominatim) - rate limit 1 req/sec
let lastNominatimRequest = 0
async function rateLimitNominatim() {
  const now = Date.now()
  const elapsed = now - lastNominatimRequest
  if (elapsed < 1100) await new Promise((r) => setTimeout(r, 1100 - elapsed))
  lastNominatimRequest = Date.now()
}

// Address validation (Nominatim) - must be before /api/products/:id
app.get('/api/validate-address', async (req, res) => {
  const { address } = req.query
  if (!address || typeof address !== 'string' || address.trim().length < 5) {
    return res.json({ valid: false, suggestions: [] })
  }
  try {
    await rateLimitNominatim()
    const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
      q: address.trim(),
      format: 'json',
      limit: '5',
      addressdetails: '1',
    })}`
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MaxProfit-Store/1.0 (https://github.com/maxprofit-store)',
        'Accept': 'application/json',
        'Accept-Language': 'en',
      },
    })
    clearTimeout(timeoutId)
    const text = await resp.text()
    if (!resp.ok) {
      logger.error('Nominatim error', { status: resp.status, body: text.slice(0, 200) })
      return res.json({ valid: false, suggestions: [] })
    }
    let data
    try {
      data = JSON.parse(text)
    } catch {
      logger.error('Nominatim invalid JSON', { body: text.slice(0, 200) })
      return res.json({ valid: false, suggestions: [] })
    }
    const suggestions = Array.isArray(data)
      ? data.map((r) => r && r.display_name).filter(Boolean)
      : []
    res.json({ valid: suggestions.length > 0, suggestions })
  } catch (err) {
    const isNetworkError = err.name === 'AbortError' || err.message?.includes('fetch failed')
    logger.error(err, { context: 'validate-address', address: address?.slice(0, 50) })
    res.json({
      valid: false,
      suggestions: [],
      error: isNetworkError ? 'service_unavailable' : undefined,
    })
  }
})

// Pickup points (Omniva, DPD): carrier, country, city (optional), search (optional)
app.get('/api/pickup-points', async (req, res) => {
  const { carrier, country, city, search } = req.query
  if (!carrier || !['omniva', 'dpd'].includes(carrier)) {
    return res.status(400).json({ error: 'carrier must be omniva or dpd' })
  }
  try {
    const points = await getPickupPoints(
      carrier,
      country || 'LT',
      search ? String(search) : '',
      city ? String(city) : ''
    )
    res.json(points)
  } catch (err) {
    logger.error(err, { context: 'pickup-points' })
    res.status(500).json({ error: 'Failed to load pickup points' })
  }
})

app.get('/api/pickup-points/cities', async (req, res) => {
  const { carrier, country } = req.query
  if (!carrier || !['omniva', 'dpd'].includes(carrier)) {
    return res.status(400).json({ error: 'carrier must be omniva or dpd' })
  }
  try {
    const cities = await getPickupCities(carrier, country || 'LT')
    res.json(cities)
  } catch (err) {
    logger.error(err, { context: 'pickup-points-cities' })
    res.status(500).json({ error: 'Failed to load cities' })
  }
})

// Image upload
app.post('/api/upload', authMiddleware, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' })
  const url = `/uploads/${req.file.filename}`
  res.json({ url })
})

// Phone validation
function isValidPhone(phone) {
  const cleaned = phone.replace(/[\s\-().]/g, '')
  return /^\+?\d{7,15}$/.test(cleaned)
}

// Products
app.get('/api/products', (req, res) => {
  const db = readDb()
  res.json(db.products)
})

app.get('/api/products/:id', (req, res) => {
  const db = readDb()
  const p = db.products.find((x) => x.id === req.params.id)
  if (!p) return res.status(404).json({ error: 'Not found' })
  res.json(p)
})

app.post('/api/products', authMiddleware, (req, res) => {
  const db = readDb()
  const p = {
    id: crypto.randomUUID(),
    ...req.body,
  }
  db.products.push(p)
  writeDb(db)
  res.json(p)
})

app.put('/api/products/:id', authMiddleware, (req, res) => {
  const db = readDb()
  const i = db.products.findIndex((x) => x.id === req.params.id)
  if (i === -1) return res.status(404).json({ error: 'Not found' })
  db.products[i] = { ...db.products[i], ...req.body }
  writeDb(db)
  res.json(db.products[i])
})

app.delete('/api/products/:id', authMiddleware, (req, res) => {
  const db = readDb()
  db.products = db.products.filter((x) => x.id !== req.params.id)
  writeDb(db)
  res.status(204).send()
})

// Orders
app.get('/api/orders', authMiddleware, (req, res) => {
  const db = readDb()
  res.json(db.orders)
})

app.post('/api/orders', (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Invalid body' })
  }
  if (req.body.phone && !isValidPhone(req.body.phone)) {
    return res.status(400).json({ error: 'Invalid phone number' })
  }
  if (Array.isArray(req.body.items) && req.body.items.length > 100) {
    return res.status(400).json({ error: 'Too many items' })
  }
  const db = readDb()
  const order = {
    id: crypto.randomUUID(),
    status: 'paid',
    deliveryMethod: req.body.deliveryMethod || 'omniva',
    deliveryDetails: req.body.deliveryDetails || null,
    createdAt: new Date().toISOString(),
    ...req.body,
  }
  db.orders.push(order)
  writeDb(db)
  res.json(order)
})

// Stripe Checkout
app.post('/api/stripe/create-checkout-session', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe not configured. Set STRIPE_SECRET_KEY in .env' })
  }

  const { name, email, phone, address, deliveryMethod, deliveryDetails, items, total, origin } = req.body || {}
  if (!items?.length || !email) {
    return res.status(400).json({ error: 'Missing required fields' })
  }
  if (items.length > 100) {
    return res.status(400).json({ error: 'Too many items' })
  }
  if (phone && !isValidPhone(phone)) {
    return res.status(400).json({ error: 'Invalid phone number' })
  }

  const db = readDb()
  const orderId = crypto.randomUUID()
  const order = {
    id: orderId,
    name,
    email,
    phone: phone || '',
    address: address || '',
    deliveryMethod: deliveryMethod || 'omniva',
    deliveryDetails: deliveryDetails || null,
    paymentMethod: 'card',
    items,
    total,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  db.orders.push(order)
  writeDb(db)

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map((o) => o.trim()).filter(Boolean)
  const requestedOrigin = origin || req.headers.origin || ''
  const baseUrl = allowedOrigins.includes(requestedOrigin) ? requestedOrigin : allowedOrigins[0] || 'http://localhost:5173'

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: email,
      metadata: { orderId },
      line_items: items.map((item) => ({
        price_data: {
          currency: 'eur',
          product_data: {
            name: item.name,
            images: item.image ? [item.image] : [],
          },
          unit_amount: Math.round(item.price * 100),
        },
        /* price: 'price_1T3DqZFZxj2XIl0cBiqosfpS', */
        quantity: item.quantity,
      })),
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout`,
    })
    res.json({ url: session.url })
  } catch (err) {
    logger.error(err, { context: 'stripe-create-session' })
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/stripe/verify-session', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe not configured' })
  }
  const { session_id } = req.query
  if (!session_id) {
    return res.status(400).json({ error: 'Missing session_id' })
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(session_id)
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Payment not completed' })
    }
    const orderId = session.metadata?.orderId
    if (!orderId) return res.status(400).json({ error: 'Invalid session' })

    const db = readDb()
    const order = db.orders.find((o) => o.id === orderId)
    if (!order) return res.status(404).json({ error: 'Order not found' })
    order.status = 'paid'
    order.stripePayment = {
      sessionId: session.id,
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total,
      currency: session.currency,
      customerEmail: session.customer_details?.email || null,
      paymentIntentId: session.payment_intent || null,
    }
    writeDb(db)
    res.json(order)
  } catch (err) {
    logger.error(err, { context: 'stripe-verify-session' })
    res.status(500).json({ error: err.message })
  }
})

// Auth
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body
  if (password !== ADMIN_PASSWORD_CHECK) return res.status(401).json({ error: 'Invalid password' })
  const token = jwtSign({ sub: 'admin' })
  res.json({ token })
})

// 404 handler
app.use((req, res) => {
  logger.warn('404 Not Found', { path: req.path, method: req.method })
  res.status(404).json({ error: 'Not found' })
})

// Express error handler
app.use((err, req, res, next) => {
  logger.error(err, { path: req.path, method: req.method })
  res.status(500).json({ error: err.message || 'Internal server error' })
})

const PORT = Number(process.env.PORT) || 3001
const HOST = process.env.HOST || '127.0.0.1' // только localhost; доступа по сети к API нет — запросы идут через прокси Vite
app.listen(PORT, HOST, () => {
  logger.info(`API running on http://${HOST}:${PORT}`)
})
