import { PROVINCES, PROVINCE_BY_ID } from '../../src/lib/provinces.js'
import {
  irimoCondition,
  irimoWeatherText,
  isWarningActive,
  parseJalaliKey,
  parseWarningBody,
  provinceIdFromIrimoName,
  warningCategory,
  warningLevel,
} from '../../src/lib/irimo.js'
import { isDaylight } from '../../src/lib/weather.js'

const TEHRAN_OFFSET_MS = 3.5 * 3600 * 1000
const STALE_AFTER_MS = 12 * 3600 * 1000

const asNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const number = Number(String(value).trim())
  return Number.isFinite(number) ? number : null
}

const cleanText = (value) =>
  String(value ?? '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim()

const stampOf = (row) => {
  const text = String(row?.data_time_text ?? '').trim()
  if (text) {
    const match = text.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})[ T](\d{1,2}):(\d{2})/)
    if (match) {
      const [, y, m, d, h, min] = match
      const ms = Date.parse(
        `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:${min}:00Z`,
      )
      if (Number.isFinite(ms)) return ms - TEHRAN_OFFSET_MS
    }
  }
  const raw = asNumber(row?.data_time)
  if (raw === null || raw <= 0) return null
  return raw > 100_000_000_000 ? raw : raw * 1000
}

/** تاریخ محلی ایران (شمسی/میلادی irimo) را به epoch میلی‌ثانیه تبدیل می‌کند. */
export function parseTehranDate(value, hours = 12, minutes = 0) {
  const match = String(value ?? '').match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/)
  if (!match) return null
  const [, y, m, d] = match
  const ms = Date.parse(
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00Z`,
  )
  return Number.isFinite(ms) ? ms - TEHRAN_OFFSET_MS : null
}

export function buildStation(row, nowMs) {
  const id = cleanText(row?.wmo_code) || `${cleanText(row?.local_station || row?.station)}|${cleanText(row?.local_province)}`
  const name = cleanText(row?.local_station || row?.station)
  if (!id || !name) return null

  const lat = asNumber(row?.lat)
  const lon = asNumber(row?.lon)
  const stamp = stampOf(row)
  const t = asNumber(row?.t)
  const tMin = asNumber(row?.t_min)
  const tMax = asNumber(row?.t_max)
  if (lat === null || lon === null) return null
  if (t === null && tMin === null && tMax === null) return null

  const province = cleanText(row?.local_province)
  const provinceId = provinceIdFromIrimoName(province)
  const center = row?.is_center === true || cleanText(row?.is_center) === 'true' || row?.is_center === 1
  const code = asNumber(row?.weather)
  const at = stamp ?? nowMs
  const condition = irimoCondition(code, isDaylight(lat, lon, at))
  const windMs = asNumber(row?.ff)
  const rain24 = asNumber(row?.rrr24)
  const rain6 = asNumber(row?.rrr6)
  const humidity = asNumber(row?.u)
  const pressure = asNumber(row?.p)
  const visibility = asNumber(row?.vv)

  return {
    id,
    name,
    province,
    provinceId,
    center,
    lat,
    lon,
    t,
    tMin,
    tMax,
    rain24: rain24 !== null && rain24 >= 0 ? Math.round(rain24 * 10) / 10 : null,
    rain6: rain6 !== null && rain6 >= 0 ? Math.round(rain6 * 10) / 10 : null,
    wind: windMs === null ? null : Math.round(windMs * 3.6),
    dir: asNumber(row?.dd),
    humidity,
    pressure,
    visibility,
    code,
    weather: irimoWeatherText(code) || cleanText(row?.weather_24_fa) || '',
    condition,
    weather24: cleanText(row?.weather_24_fa),
    weather48: cleanText(row?.weather_48_fa),
    weather72: cleanText(row?.weather_72_fa),
    stamp,
    stale: stamp !== null && nowMs - stamp > STALE_AFTER_MS,
  }
}

function aggregateProvinces(stations) {
  const byProvince = new Map()
  for (const station of stations) {
    if (!station.provinceId) continue
    const item = byProvince.get(station.provinceId) ?? {
      id: station.provinceId,
      name: PROVINCE_BY_ID[station.provinceId]?.name ?? station.province,
      capital: PROVINCE_BY_ID[station.provinceId]?.capital ?? '',
      stationCount: 0,
      center: null,
      coldest: null,
      warmest: null,
      rain24: null,
      rainStation: '',
    }
    item.stationCount += 1
    if (station.center && !item.center) item.center = station
    if (station.tMin !== null && (!item.coldest || station.tMin < item.coldest.tMin)) {
      item.coldest = { station: station.name, tMin: station.tMin, stamp: station.stamp }
    }
    if (station.tMax !== null && (!item.warmest || station.tMax > item.warmest.tMax)) {
      item.warmest = { station: station.name, tMax: station.tMax, stamp: station.stamp }
    }
    if (station.rain24 !== null && (item.rain24 === null || station.rain24 > item.rain24)) {
      item.rain24 = station.rain24
      item.rainStation = station.name
    }
    byProvince.set(station.provinceId, item)
  }

  return [...byProvince.values()]
    .map((item) => {
      const center = item.center
      return {
        ...item,
        t: center?.t ?? null,
        tMin: center?.tMin ?? item.coldest?.tMin ?? null,
        tMax: center?.tMax ?? item.warmest?.tMax ?? null,
        condition: center?.condition ?? null,
        station: center?.name ?? '',
        lat: center?.lat ?? PROVINCE_BY_ID[item.id]?.lat ?? null,
        lon: center?.lon ?? PROVINCE_BY_ID[item.id]?.lon ?? null,
        stamp: center?.stamp ?? null,
      }
    })
    .sort((a, b) => (b.t ?? -999) - (a.t ?? -999))
}

function normalizeRain(rows) {
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => {
      const amount = asNumber(row?.amount)
      if (amount === null || amount <= 0) return null
      const province = cleanText(row?.province)
      return {
        city: cleanText(row?.city),
        province,
        provinceId: provinceIdFromIrimoName(province),
        amount: Math.round(amount * 10) / 10,
        timestamp: asNumber(row?.timestamp),
      }
    })
    .filter((row) => row?.city)
    .sort((a, b) => b.amount - a.amount)
}

export function buildIrimoLatest({ publicRows, rainRows, nowMs = Date.now() }) {
  const seen = new Map()
  for (const row of Array.isArray(publicRows) ? publicRows : []) {
    const station = buildStation(row, nowMs)
    if (!station) continue
    const previous = seen.get(station.id)
    if (!previous || (station.stamp ?? 0) > (previous.stamp ?? 0)) seen.set(station.id, station)
  }
  const stations = [...seen.values()].sort(
    (a, b) =>
      Number(b.center) - Number(a.center) ||
      String(a.province).localeCompare(String(b.province), 'fa') ||
      String(a.name).localeCompare(String(b.name), 'fa'),
  )
  const provinces = aggregateProvinces(stations)
  const rain = normalizeRain(rainRows)
  const newest = stations.reduce((latest, item) => Math.max(latest, item.stamp ?? 0), 0)
  return {
    schema: 1,
    generatedAt: new Date(nowMs).toISOString(),
    fetchedAtMs: nowMs,
    newestStationAtMs: newest || null,
    stations,
    provinces,
    rain,
    totals: {
      stations: stations.length,
      provinces: provinces.length,
      rainCities: rain.length,
      rainAmount: Math.round(rain.reduce((sum, item) => sum + item.amount, 0) * 10) / 10,
    },
  }
}

/* ------------------------------ warnings ------------------------------ */

const decodeEntities = (value) =>
  String(value ?? '')
    .replace(/&zwnj;/gi, '\u200c')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))

export function stripHtml(value) {
  return decodeEntities(
    String(value ?? '')
      .replace(/\r/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const attr = (tag, name) => {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i')) ||
    tag.match(new RegExp(`${name}\\s*=\\s*'([^']*)'`, 'i'))
  return match ? decodeEntities(match[1]) : ''
}

/** لینک‌های هشدارهای یک صفحه‌ی فهرست. */
export function parseWarningList(html) {
  const items = []
  const seen = new Set()
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi
  let match
  while ((match = linkRe.exec(String(html ?? ''))) !== null) {
    const tag = match[1]
    const href = attr(tag, 'href')
    const idMatch = href.match(/\/far\/services\/news\/(\d+)-([^?]+?)(?:\.html)?(?:\?|$)/i) ||
      href.match(/\/far\/services\/news\/(\d+)-/i)
    if (!idMatch) continue
    const id = idMatch[1]
    if (seen.has(id)) continue
    seen.add(id)
    const title = (attr(tag, 'title') || stripHtml(match[2])).replace(/\s+/g, ' ').trim()
    const url = href.startsWith('http')
      ? href.split('?')[0]
      : `https://www.irimo.ir${href.startsWith('/') ? '' : '/'}${href.split('?')[0]}`
    items.push({ id, title, url })
  }
  return items
}

/** شماره‌ی صفحه‌های بعدی از لینک‌های صفحه‌بندی. */
export function parseWarningPageOffsets(html) {
  const offsets = new Set()
  const re = /form_32533s=(\d+)/g
  let match
  while ((match = re.exec(String(html ?? ''))) !== null) {
    const offset = Number(match[1])
    if (Number.isFinite(offset) && offset > 0) offsets.add(offset)
  }
  return [...offsets].sort((a, b) => a - b)
}

export function parseWarningDetail(html, fallback = {}, nowMs = Date.now()) {
  const source = String(html ?? '')
  const title =
    stripHtml(source.match(/<div class="saman_title">([\s\S]*?)<\/div>/i)?.[1] ?? '') ||
    fallback.title ||
    ''
  const dateText = stripHtml(
    source.match(/تاریخ انتشار:\s*(?:<\/span>)?\s*([^<\n]+)/i)?.[1] ?? '',
  ).trim()
  const updated = stripHtml(
    source.match(/name="sisRecord\[0\]\[last_modified_date\]"[^>]*value="([^"]+)"/i)?.[1] ?? '',
  ).trim()

  let bodyBlock = source.match(/<div class="saman_description">([\s\S]*?)<div class="saman_file">/i)?.[1]
  if (!bodyBlock) bodyBlock = source.match(/<div class="saman_description">([\s\S]*?)<\/form>/i)?.[1]
  if (!bodyBlock) bodyBlock = source.match(/<div class="saman_description">([\s\S]{0,20000})/i)?.[1] ?? ''
  bodyBlock = bodyBlock.replace(/<div class="saman_pic">[\s\S]*?<\/div>/gi, '')
  const body = stripHtml(bodyBlock)

  const fields = parseWarningBody(body)
  const level = warningLevel(title)
  const category = warningCategory(title)
  const startKey = parseJalaliKey(fields.start)
  const endKey = parseJalaliKey(fields.end)
  const publishedKey = parseJalaliKey(dateText || title)
  const item = {
    id: String(fallback.id ?? ''),
    title,
    url: fallback.url ?? '',
    publishedAt: dateText,
    updatedAt: updated,
    level: level.id,
    levelLabel: level.label,
    category: category.id,
    categoryLabel: category.label,
    body,
    fields,
    startKey,
    endKey,
    publishedKey,
    active: false,
  }
  item.active = isWarningActive(item, nowMs)
  return item
}

export function buildWarnings({ details, nowMs = Date.now() }) {
  const seen = new Set()
  const items = []
  for (const detail of details) {
    if (!detail?.id || !detail.title || seen.has(detail.id)) continue
    seen.add(detail.id)
    items.push({ ...detail, active: isWarningActive(detail, nowMs) })
  }
  items.sort((a, b) => {
    const ak = a.publishedKey ?? 0
    const bk = b.publishedKey ?? 0
    return bk - ak || String(b.id).localeCompare(String(a.id))
  })
  const active = items.filter((item) => item.active).length
  return {
    schema: 1,
    generatedAt: new Date(nowMs).toISOString(),
    fetchedAtMs: nowMs,
    count: items.length,
    activeCount: active,
    items,
  }
}

export { PROVINCES }
