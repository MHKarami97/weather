import { aggregateDaily, apparentTemp, buildSummary, round } from '../lib/weather.js'

const PHOTON_URL = 'https://photon.komoot.io/api/'
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'

const TIMEOUT_MS = 10_000
const HOUR_MS = 3_600_000
const KEEP_PAST_MS = 3 * HOUR_MS
const HORIZON_MS = 10 * 24 * HOUR_MS
const SNOW_WATER_RATIO = 10 / 7

const PTYPE = Object.freeze({ NONE: 0, RAIN: 1, FREEZING_RAIN: 3, SNOW: 5 })
const FREEZING_CODES = new Set([56, 57, 66, 67])
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86])

const HOURLY_FIELDS = [
  'temperature_2m', 'relative_humidity_2m', 'dew_point_2m', 'apparent_temperature', 'precipitation', 'snowfall',
  'weather_code', 'surface_pressure', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'cape',
].join(',')

const AIR_FIELDS = [
  'us_aqi', 'pm10', 'pm2_5', 'dust', 'nitrogen_dioxide', 'sulphur_dioxide', 'ozone', 'carbon_monoxide',
].join(',')

async function fetchJson(url, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

function precipitationType(code, precip) {
  if (FREEZING_CODES.has(code)) return PTYPE.FREEZING_RAIN
  if (SNOW_CODES.has(code)) return PTYPE.SNOW
  return precip > 0 ? PTYPE.RAIN : PTYPE.NONE
}

function normalizeHourly(body, nowMs) {
  const h = body?.hourly
  if (!h?.time?.length) throw new Error('empty hourly block')
  const from = nowMs - KEEP_PAST_MS
  const to = nowMs + HORIZON_MS
  const rows = []

  for (let i = 0; i < h.time.length; i++) {
    const t = h.time[i] * 1000
    if (t < from || t > to) continue
    const temp = round(h.temperature_2m?.[i])
    if (temp === null) continue
    const rh = round(h.relative_humidity_2m?.[i], 0)
    const wind = round(h.wind_speed_10m?.[i], 0)
    const precip = round(h.precipitation?.[i], 2)
    const snowCm = h.snowfall?.[i]
    const snowWater = snowCm == null ? 0 : snowCm * SNOW_WATER_RATIO
    const snow = precip == null ? null : round(Math.min(precip, snowWater), 2)

    rows.push({
      t,
      temp,
      feels: round(h.apparent_temperature?.[i] ?? apparentTemp(temp, rh, wind == null ? null : wind / 3.6)),
      dew: round(h.dew_point_2m?.[i]),
      rh,
      wind,
      dir: round(h.wind_direction_10m?.[i], 0),
      gust: round(h.wind_gusts_10m?.[i], 0),
      precip,
      snow,
      conv: null,
      low: round(h.cloud_cover_low?.[i], 0),
      mid: round(h.cloud_cover_mid?.[i], 0),
      high: round(h.cloud_cover_high?.[i], 0),
      cloud: round(h.cloud_cover?.[i], 0),
      pressure: round(h.surface_pressure?.[i], 0),
      cape: round(h.cape?.[i], 0),
      ptype: precipitationType(h.weather_code?.[i], precip ?? 0),
    })
  }
  return rows
}

function normalizeAir(body, nowMs) {
  const h = body?.hourly
  if (!h?.time?.length) return []
  const from = nowMs - KEEP_PAST_MS
  const to = nowMs + HORIZON_MS
  const rows = []
  for (let i = 0; i < h.time.length; i++) {
    const t = h.time[i] * 1000
    if (t < from || t > to) continue
    rows.push({
      t,
      aqi: round(h.us_aqi?.[i], 0),
      pm25: round(h.pm2_5?.[i], 1),
      pm10: round(h.pm10?.[i], 1),
      dust: round(h.dust?.[i], 1),
      no2: round(h.nitrogen_dioxide?.[i], 1),
      so2: round(h.sulphur_dioxide?.[i], 1),
      o3: round(h.ozone?.[i], 1),
      co: round(h.carbon_monoxide?.[i], 0),
    })
  }
  return rows
}

function dedupeLocations(items, limit = 6) {
  const seen = new Set()
  const results = []
  for (const item of items) {
    const name = item.name?.trim()
    if (!name || item.lat == null || item.lon == null) continue
    const subtitle = item.subtitle || `${item.lat.toFixed(2)}, ${item.lon.toFixed(2)}`
    const dedupeKey = `${name}|${subtitle}`.toLocaleLowerCase('fa')
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    results.push({
      key: `${item.lat.toFixed(3)},${item.lon.toFixed(3)},${results.length}`,
      name,
      subtitle,
      lat: item.lat,
      lon: item.lon,
    })
    if (results.length >= limit) break
  }
  return results
}

export async function searchLocations(query) {
  const q = query.trim()
  if (q.length < 2) return []

  try {
    const params = new URLSearchParams({ q, limit: '10' })
    const data = await fetchJson(`${PHOTON_URL}?${params}`, 6000)
    if (Array.isArray(data?.features) && data.features.length) {
      const mapped = data.features.map((f) => {
        const [lon, lat] = f.geometry?.coordinates || []
        const p = f.properties || {}
        const name = p.name || p.city || p.state
        const subtitle = [p.city !== name ? p.city : null, p.state !== name ? p.state : null, p.country]
          .filter(Boolean)
          .join('، ')
        return { name, subtitle, lat, lon }
      })
      const results = dedupeLocations(mapped)
      if (results.length) return results
    }
  } catch {
    // Fallback to Open-Meteo geocoding if Photon is unreachable
  }

  const params = new URLSearchParams({ name: q, count: '10', language: 'fa', format: 'json' })
  const data = await fetchJson(`${GEOCODING_URL}?${params}`)
  if (!Array.isArray(data?.results)) return []
  return dedupeLocations(
    data.results.map((item) => ({
      name: item.name,
      subtitle: [item.admin1, item.country].filter(Boolean).join('، '),
      lat: item.latitude,
      lon: item.longitude,
    })),
  )
}

export async function reverseGeocode(lat, lon) {
  try {
    const params = new URLSearchParams({ format: 'json', lat: String(lat), lon: String(lon), 'accept-language': 'fa' })
    const data = await fetchJson(`${NOMINATIM_REVERSE_URL}?${params}`, 6000)
    const addr = data?.address || {}
    const name = addr.city || addr.town || addr.village || addr.suburb || addr.county || addr.state
    const subtitle = [addr.state !== name ? addr.state : null, addr.country].filter(Boolean).join('، ')
    if (name) return { name, subtitle: subtitle || 'موقعیت فعلی شما' }
  } catch {
    // Fallback to coordinate label when reverse geocoding is unavailable
  }
  return {
    name: `موقعیت من (${lat.toFixed(2)}°، ${lon.toFixed(2)}°)`,
    subtitle: 'موقعیت فعلی شما',
  }
}

export async function fetchCustomWeather(lat, lon, nowMs = Date.now()) {
  const forecastParams = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timeformat: 'unixtime',
    hourly: HOURLY_FIELDS,
    wind_speed_unit: 'kmh',
    forecast_days: '10',
  })
  const airParams = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timeformat: 'unixtime',
    hourly: AIR_FIELDS,
    forecast_days: '5',
  })

  const [forecastRes, airRes] = await Promise.allSettled([
    fetchJson(`${FORECAST_URL}?${forecastParams}`),
    fetchJson(`${AIR_URL}?${airParams}`),
  ])

  if (forecastRes.status !== 'fulfilled') throw forecastRes.reason
  const hourly = normalizeHourly(forecastRes.value, nowMs)
  if (!hourly.length) throw new Error('no forecast rows')

  const air = airRes.status === 'fulfilled' ? normalizeAir(airRes.value, nowMs) : []
  const daily = aggregateDaily(hourly, { lat, lon })
  const summary = buildSummary(hourly, { lat, lon }, nowMs)

  return {
    fetchedAtMs: nowMs,
    summary,
    hourly,
    daily,
    air,
    attribution: 'Open-Meteo.com (دریافت مستقیم در مرورگر)',
  }
}
