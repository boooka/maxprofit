import 'dotenv/config'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

const VITE_LOG_REQUESTS = /^(1|true|yes)$/i.test(
  String(process.env.LOG_REQUESTS || process.env.VITE_LOG_REQUESTS || '').trim()
)
const VITE_REQUEST_LOG_FILE = path.join(__dirname, 'server', 'logs', 'vite-requests.log')

function viteRequestLogger() {
  return {
    name: 'vite-request-logger',
    configureServer(server) {
      if (!VITE_LOG_REQUESTS) return
      server.middlewares.use((req, _res, next) => {
        const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket?.remoteAddress || '-'
        const client = {
          method: req.method,
          path: req.url?.split('?')[0] ?? req.url,
          ip,
          userAgent: req.headers['user-agent'] || '-',
          referer: req.headers['referer'] || req.headers['referrer'] || '-',
          host: req.headers['host'] || '-',
          acceptLanguage: req.headers['accept-language'] || '-',
        }
        const line = `[${new Date().toISOString()}] [Vite request] ${JSON.stringify(client)}\n`
        process.stdout.write(line)
        try {
          const dir = path.dirname(VITE_REQUEST_LOG_FILE)
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
          fs.appendFileSync(VITE_REQUEST_LOG_FILE, line)
        } catch (e) {
          // ignore
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), viteRequestLogger()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Хост из .env: DEV_HOST (например 192.168.1.7 или 0.0.0.0). Не задан — слушаем на всех интерфейсах (true).
    host: process.env.DEV_HOST || true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
