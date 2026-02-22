import fs from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const LOG_DIR = join(__dirname, 'logs')
const LOG_FILE = join(LOG_DIR, 'error.log')

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true })
  }
}

function formatMessage(level, message, meta = {}) {
  const timestamp = new Date().toISOString()
  const metaStr = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : ''
  return `[${timestamp}] [${level}] ${message}${metaStr}\n`
}

function writeToFile(level, message, meta) {
  try {
    ensureLogDir()
    fs.appendFileSync(LOG_FILE, formatMessage(level, message, meta))
  } catch (err) {
    console.error('Failed to write to log file:', err.message)
  }
}

export const logger = {
  error(message, meta = {}) {
    const isError = message instanceof Error
    const fullMessage = isError ? message.message : String(message)
    const errMeta = isError && message.stack
      ? { ...meta, stack: message.stack }
      : meta
    console.error('[ERROR]', fullMessage, Object.keys(errMeta).length ? errMeta : '')
    writeToFile('ERROR', fullMessage, errMeta)
  },
  warn(message, meta = {}) {
    const fullMessage = typeof message === 'object' && message?.message
      ? message.message
      : String(message)
    console.warn('[WARN]', fullMessage, Object.keys(meta).length ? meta : '')
    writeToFile('WARN', fullMessage, meta)
  },
  info(message, meta = {}) {
    const fullMessage = String(message)
    console.log('[INFO]', fullMessage, Object.keys(meta).length ? meta : '')
    writeToFile('INFO', fullMessage, meta)
  },
}
