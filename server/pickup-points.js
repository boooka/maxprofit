import fs from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { logger } from './logger.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

let omnivaCache = null
let omnivaCacheTime = 0
const CACHE_TTL = 24 * 60 * 60 * 1000

const DPD_DATA_PATH = join(__dirname, 'dpd-points.json')

/** Нормализует строку для поиска: снимает диакритику (Š→S, Ą→A и т.д.) и приводит к нижнему регистру. */
function normalizeForSearch(str) {
  if (typeof str !== 'string') return ''
  return str
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
}

function loadDpdPoints() {
  try {
    if (fs.existsSync(DPD_DATA_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DPD_DATA_PATH, 'utf8'))
      return raw.map((p) => ({
        ...p,
        displayAddress: [p.address, p.city].filter(Boolean).join(', '),
        comment: p.name || null,
      }))
    }
  } catch (err) {
    logger.error(err, { context: 'loadDpdPoints' })
  }
  return []
}

async function fetchOmnivaLocations() {
  if (omnivaCache && Date.now() - omnivaCacheTime < CACHE_TTL) {
    return omnivaCache
  }
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    const resp = await fetch('https://www.omniva.lt/locations.json', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MaxProfit-Store/1.0',
        Accept: 'application/json',
      },
    })
    clearTimeout(timeoutId)
    if (!resp.ok) throw new Error(`Omniva HTTP ${resp.status}`)
    const data = await resp.json()
    const points = data
      .filter((loc) => loc.TYPE === '0')
      .map((loc) => {
        const city = (loc.A3_NAME && loc.A3_NAME.trim())
          ? loc.A3_NAME.trim()
          : (loc.A2_NAME && loc.A2_NAME.trim())
            ? loc.A2_NAME.trim()
            : (loc.A1_NAME && loc.A1_NAME.trim())
              ? loc.A1_NAME.trim()
              : ''
        const displayAddress = [loc.A5_NAME, loc.A7_NAME, loc.A1_NAME, loc.A2_NAME, loc.A3_NAME].filter(Boolean).join(', ')
        const comment = [loc.comment_est, loc.comment_lav, loc.comment_lit].filter(Boolean).join(' | ')
        return {
          id: loc.ZIP,
          name: loc.NAME,
          city,
          address: [loc.A5_NAME, loc.A7_NAME].filter(Boolean).join(' '),
          displayAddress: displayAddress || [loc.A5_NAME, loc.A7_NAME].filter(Boolean).join(' '),
          comment: comment || null,
          country: loc.A0_NAME,
          zipCode: loc.ZIP ? String(loc.ZIP).trim() : null,
          lat: parseFloat(loc.Y_COORDINATE) || null,
          lng: parseFloat(loc.X_COORDINATE) || null,
          carrier: 'omniva',
        }
      })
    omnivaCache = points
    omnivaCacheTime = Date.now()
    logger.info(`Omniva locations cached: ${points.length} points`)
    return points
  } catch (err) {
    logger.error(err, { context: 'fetchOmnivaLocations' })
    return omnivaCache || []
  }
}

export async function getPickupPoints(carrier, country, search, city) {
  let points = []

  if (carrier === 'omniva') {
    points = await fetchOmnivaLocations()
  } else if (carrier === 'dpd') {
    points = loadDpdPoints()
  }

  if (country) {
    points = points.filter((p) => p.country === country.toUpperCase())
  }

  if (city && city.trim()) {
    const cityNorm = normalizeForSearch(city)
    points = points.filter((p) => p.city && normalizeForSearch(p.city) === cityNorm)
  }

  if (search && search.trim().length >= 1) {
    const q = normalizeForSearch(search)
    points = points.filter(
      (p) =>
        (p.name && normalizeForSearch(p.name).includes(q)) ||
        (p.address && normalizeForSearch(p.address).includes(q)) ||
        (p.displayAddress && normalizeForSearch(p.displayAddress).includes(q)) ||
        (p.city && normalizeForSearch(p.city).includes(q)) ||
        (p.id && normalizeForSearch(String(p.id)).includes(q)) ||
        (p.zipCode && normalizeForSearch(String(p.zipCode)).includes(q))
    )
  }

  return points.slice(0, 50)
}

export async function getPickupCities(carrier, country) {
  let points = []
  if (carrier === 'omniva') {
    points = await fetchOmnivaLocations()
  } else if (carrier === 'dpd') {
    points = loadDpdPoints()
  }
  if (country) {
    points = points.filter((p) => p.country === country.toUpperCase())
  }
  const cities = [...new Set(points.map((p) => p.city).filter(Boolean))].sort()
  return cities
}
