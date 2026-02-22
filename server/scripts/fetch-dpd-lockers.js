/**
 * Получение пунктов выдачи DPD из статического JSON dpdbaltics.com и сохранение в dpd-points.json.
 *
 * Источник: https://dpdbaltics.com/PickupParcelShopData.json (публичный, без авторизации).
 *
 * Запуск:
 *   node server/scripts/fetch-dpd-lockers.js
 *
 * Опция --raw сохраняет сырой ответ в server/dpd-lockers-raw.json.
 * Результат пишется в server/dpd-points.json в формате, ожидаемом pickup-points.js.
 */

import fs from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const PICKUP_JSON_URL = 'https://dpdbaltics.com/PickupParcelShopData.json'
const DPD_JSON_PATH = join(__dirname, '..', 'dpd-points.json')

/**
 * Преобразует один пункт из PickupParcelShopData.json в формат dpd-points.json.
 */
function mapShopToPoint(shop, index) {
  const id = shop.parcelShopId ?? shop.legacyShopId ?? `dpd-${String(index + 1).padStart(3, '0')}`
  const name = shop.companyName ?? shop.companyShortName ?? shop.street ?? String(id)
  const city = shop.city ?? ''
  const addressParts = [shop.street, shop.houseNo, shop.addressLine2].filter(Boolean)
  const address = addressParts.length ? addressParts.join(', ') : (shop.zipCode ? `${shop.city}, ${shop.zipCode}` : city)
  const lat = shop.latitude != null ? parseFloat(shop.latitude) : null
  const lng = shop.longitude != null ? parseFloat(shop.longitude) : null
  const country = (shop.countryCode ?? 'LT').toUpperCase()

  return {
    id: String(id),
    name: String(name),
    city: String(city).trim() || name,
    address: String(address).trim(),
    zipCode: shop.zipCode ? String(shop.zipCode).trim() : null,
    country,
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    carrier: 'dpd',
  }
}

function normalizeResponse(data) {
  const list = Array.isArray(data) ? data : data?.data ?? data?.parcelShops ?? []
  if (!Array.isArray(list)) return []
  return list.map((item, i) => mapShopToPoint(item, i))
}

async function fetchDpdLockers() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'application/json',
  }

  const res = await fetch(PICKUP_JSON_URL, { headers })
  if (!res.ok) {
    throw new Error(`DPD JSON HTTP ${res.status}: ${res.statusText}`)
  }
  const raw = await res.json()
  if (process.argv.includes('--raw')) {
    const rawPath = join(__dirname, '..', 'dpd-lockers-raw.json')
    fs.writeFileSync(rawPath, JSON.stringify(raw, null, 2), 'utf8')
    console.log('Сырой ответ сохранён в', rawPath)
  }
  return normalizeResponse(raw)
}

async function main() {
  console.log('Загрузка пунктов выдачи DPD из', PICKUP_JSON_URL, '...')
  try {
    const points = await fetchDpdLockers()
    if (points.length === 0) {
      console.warn('Получен пустой список. Проверьте формат ответа.')
    } else {
      fs.writeFileSync(DPD_JSON_PATH, JSON.stringify(points, null, 2), 'utf8')
      console.log(`Сохранено ${points.length} пунктов в ${DPD_JSON_PATH}`)
    }
    return points
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}

main()
