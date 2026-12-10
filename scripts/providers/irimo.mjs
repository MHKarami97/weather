import { round, isDaylight } from '../../src/lib/weather.js'
import { irimoCondition, IRIMO_PROVINCE_STATIONS } from '../../src/lib/irimo.js'
import { fetchForecasts, fetchPublicRows } from '../lib/irimo-fetch.mjs'
import { buildStation } from '../lib/irimo-data.mjs'
import { BaseProvider } from './base-provider.mjs'

const TEHRAN_OFFSET_MS = 3.5 * 3600 * 1000
const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const KEEP_PAST_MS = 3 * HOUR_MS
const HORIZON_MS = 10 * DAY_MS

const PTYPE = Object.freeze({ NONE: 0, RAIN: 1, FREEZING_RAIN: 3, SNOW: 5, SLEET: 7 })

const CLOUD_BY_CODE = {  'clear-day': 5,
  'clear-night': 5,
  'partly-day': 35,
  'partly-night': 35,
  cloudy: 80,
  overcast: 92,
  rain: 90,
  'heavy-rain': 95,
  drizzle: 75,
  snow: 90,
  sleet: 90,
  storm: 96,
  fog: 75,
  dust: 55,
  wind: 30,
}

const PTYPE_BY_CODE = {
  rain: PTYPE.RAIN,
  'heavy-rain': PTYPE.RAIN,
  drizzle: PTYPE.RAIN,
  snow: PTYPE.SNOW,
  sleet: PTYPE.SLEET,
  storm: PTYPE.RAIN,
}

const dayStartMs = (dateText) => {
  const match = String(dateText ?? '').match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/)
  if (!match) return null
  const [, y, m, d] = match
  const ms = Date.parse(
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T00:00:00Z`,
  )
  return Number.isFinite(ms) ? ms - TEHRAN_OFFSET_MS : null
}

const num = (value) => {
  const parsed = Number(String(value ?? '').trim())
  return Number.isFinite(parsed) ? parsed : null
}

function resolveStationCode(province, publicRows) {
  const fixed = IRIMO_PROVINCE_STATIONS[province.id]
  if (fixed) return fixed
  // Fallback: the nearest center observation to the province capital.
  let best = null
  for (const row of publicRows) {
    const station = buildStation(row, Date.now())
    if (!station || !station.center) continue
    const distance = Math.hypot(station.lat - province.lat, station.lon - province.lon)
    if (!best || distance < best.distance) best = { distance, code: station.id }
  }
  return best ? { code: best.code, station: province.capital } : null
}

const CODE_WEIGHT = (code) => {
  const t = Number(code)
  if (!Number.isFinite(t) || t <= 0) return 0
  if ([14, 15, 16].includes(t)) return 90
  if (t === 35) return 80
  if ([32, 33, 34, 36, 46].includes(t)) return 70
  if ([26, 27, 28, 29, 30, 31, 43, 44, 45].includes(t)) return 60
  if ([18, 20, 21, 22, 23, 24, 25, 40, 42, 49, 50, 53, 54].includes(t)) return 50
  if ([12, 13, 17, 19, 37, 39].includes(t)) return 40
  if ([10, 11, 51, 52, 55].includes(t)) return 30
  if ([4, 5, 38].includes(t)) return 20
  if ([2, 3, 6, 7, 8, 9, 47].includes(t)) return 15
  if (t === 1) return 10
  return 5
}

/** کد غالب پدیده برای یک بازه‌ی روز/شب از فیلدهای ws1..ws6 انتخاب می‌شود. */
function pickWeatherCode(forecast, prefix) {
  let best = null
  for (let slot = 1; slot <= 6; slot++) {
    const value = num(forecast[`${prefix}ws${slot}`])
    if (value === null || value <= 0) continue
    if (best === null || CODE_WEIGHT(value) > CODE_WEIGHT(best)) best = value
  }
  if (best === null) {
    const fallback = num(forecast[`${prefix}ws`])
    if (fallback !== null && fallback > 0) best = fallback
  }
  return best
}

function rowsFromForecast(forecast, stationMeta, province, nowMs, observation) {
  if (!forecast) throw new Error('forecast is empty')
  const firstDay = dayStartMs(forecast.date)
  if (firstDay === null) throw new Error('forecast has no date')
  // Some bulletins stall (e.g. a station repeats an old date). Rebase clearly stale bulletins to today
  // so the province still gets a usable, clearly-labelled forecast instead of disappearing.
  const todayStart = Math.floor((nowMs + TEHRAN_OFFSET_MS) / DAY_MS) * DAY_MS - TEHRAN_OFFSET_MS
  const baseDay = Math.abs(firstDay - todayStart) > 3 * DAY_MS ? todayStart : firstDay

  const lat = num(forecast.lat) ?? province.lat
  const lon = num(forecast.lon) ?? province.lon
  const rows = []

  for (let d = 1; d <= 5; d++) {
    const min = num(forecast[`d${d}mintemp`])
    const max = num(forecast[`d${d}maxtemp`])
    if (min === null || max === null) continue
    const dayPrefix = d <= 2 ? `d${d}day` : `d${d}`
    const dayCode = pickWeatherCode(forecast, dayPrefix) ?? 1
    const nightCode = d <= 2 ? pickWeatherCode(forecast, `d${d}night`) : null
    const dayStart = baseDay + (d - 1) * DAY_MS
    const mean = (min + max) / 2
    const amp = (max - min) / 2

    for (let hour = 0; hour < 24; hour += 1) {
      const t = dayStart + hour * HOUR_MS
      if (t < nowMs - KEEP_PAST_MS || t > nowMs + HORIZON_MS) continue
      // کمینه حدود ساعت ۵ و بیشینه حدود ساعت ۱۵ به وقت محلی ایران.
      const temp = round(mean + amp * Math.cos((2 * Math.PI * (hour - 15)) / 24))
      if (temp === null) continue
      const isDay = isDaylight(lat, lon, t)
      const code = !isDay && nightCode ? nightCode : dayCode
      const condition = irimoCondition(code, isDay)
      const isWet = ['rain', 'heavy-rain', 'drizzle', 'snow', 'sleet', 'storm'].includes(condition.code)
      rows.push({
        t,
        temp,
        feels: temp,
        dew: null,
        rh: isWet ? 78 : 45,
        wind: null,
        dir: null,
        gust: null,
        precip: null,
        snow: null,
        conv: null,
        low: null,
        mid: null,
        high: null,
        cloud: CLOUD_BY_CODE[condition.code] ?? 30,
        pressure: null,
        cape: null,
        ptype: PTYPE_BY_CODE[condition.code] ?? PTYPE.NONE,
        cond: condition,
      })
    }
  }

  if (rows.length < 4) throw new Error('forecast too short')
  applyObservation(rows, observation, nowMs, lat, lon)
  return rows
}

/** Fills the nearest hourly row with the exact current observation so the card shows wind/pressure/humidity. */
function applyObservation(rows, observation, nowMs, lat, lon) {
  if (!observation) return
  let index = 0
  for (let i = 1; i < rows.length; i++) {
    if (Math.abs(rows[i].t - nowMs) < Math.abs(rows[index].t - nowMs)) index = i
  }
  const row = rows[index]
  const t = num(observation.t)
  const wind = num(observation.ff)
  const pressure = num(observation.p)
  const humidity = num(observation.u)
  const dir = num(observation.dd)
  const dew = num(observation.td)
  const rain = num(observation.rrr6)

  if (t !== null) {
    row.temp = round(t)
    row.feels = row.temp
  }
  if (wind !== null) row.wind = round(wind * 3.6)
  if (pressure !== null) row.pressure = round(pressure)
  if (humidity !== null) row.rh = round(humidity)
  if (dir !== null) row.dir = dir
  if (dew !== null) row.dew = round(dew)
  if (rain !== null && rain >= 0) {
    row.precip = round(rain)
    row.ptype = row.temp != null && row.temp <= 0.5 ? PTYPE.SNOW : PTYPE.RAIN
  }
  const code = num(observation.weather)
  if (code !== null && code > 0) row.cond = irimoCondition(code, isDaylight(lat, lon, row.t))
}

export class IrimoProvider extends BaseProvider {
  get id() { return 'irimo' }
  get label() { return 'IRIMO (هواشناسی)' }
  get model() { return 'observation+forecast' }
  get attribution() { return 'سازمان هواشناسی کشور - webapp.irimo.ir' }
  get intervalMinutes() { return 60 }
  get concurrency() { return 4 }
  get delayMs() { return 120 }
  /** IRIMO endpoints are station based and not usable directly from the browser. */
  get supportsCustom() { return false }

  async fetchProvinces(provinces, nowMs) {
    let publicRows = []
    try {
      publicRows = await fetchPublicRows()
    } catch (error) {
      console.warn(`[${this.id}] public.json unavailable: ${error.message}`)
    }

    const stations = provinces.map((province) => resolveStationCode(province, publicRows))
    const obsByCode = new Map()
    for (const row of publicRows) {
      const code = String(row?.wmo_code ?? '').trim()
      if (code) obsByCode.set(code, row)
    }
    const codes = stations.map((station) => station?.code).filter(Boolean)
    const forecasts = await fetchForecasts(codes, { concurrency: this.concurrency, delayMs: this.delayMs })
    const forecastByCode = new Map()
    codes.forEach((code, index) => {
      const result = forecasts[index]
      if (result?.ok) forecastByCode.set(code, result.value)
    })

    return provinces.map((province, index) => {
      const station = stations[index]
      try {
        if (!station) throw new Error('no station for province')
        const forecast = forecastByCode.get(station.code)
        if (!forecast) throw new Error(`forecast unavailable for ${station.code}`)
        const rows = rowsFromForecast(forecast, station, province, nowMs, obsByCode.get(station.code))
        return { ok: true, value: { rows, air: [] } }
      } catch (error) {
        return { ok: false, error }
      }
    })
  }
}
