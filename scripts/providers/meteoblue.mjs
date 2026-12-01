import { getJson } from '../lib/http.mjs'
import { PTYPE, finalizeRows } from '../lib/series.mjs'
import { BaseProvider } from './base-provider.mjs'

const ENDPOINT = 'https://my.meteoblue.com/packages/basic-1h'

function parseUtcTime(value) {
  if (typeof value !== 'string') return NaN
  const normalized = value.includes('Z') || value.includes('+') ? value : `${value.replace(' ', 'T')}Z`
  return Date.parse(normalized)
}

export class MeteoblueProvider extends BaseProvider {
  get id() { return 'meteoblue' }
  get label() { return 'Meteoblue' }
  get model() { return 'basic-1h' }
  get attribution() { return 'Weather data provided by meteoblue (meteoblue.com)' }
  get envKey() { return 'METEOBLUE_API_KEY' }

  async fetchProvince(province, nowMs) {
    const query = new URLSearchParams({
      lat: String(province.lat),
      lon: String(province.lon),
      windspeed: 'kmh',
      tz: 'UTC',
      format: 'json',
      apikey: this.apiKey,
    })
    const body = await getJson(`${ENDPOINT}?${query}`)
    const h = body?.data_1h
    if (!h?.time?.length) throw new Error('empty data_1h block')

    const raw = h.time.map((timeStr, i) => {
      const precip = h.precipitation?.[i] ?? null
      const snowFrac = h.snowfraction?.[i] ?? 0
      const snow = precip == null ? null : precip * snowFrac
      const ptype = snowFrac >= 0.5 && precip > 0 ? PTYPE.SNOW : precip > 0 ? PTYPE.RAIN : PTYPE.NONE
      return {
        t: parseUtcTime(timeStr),
        temp: h.temperature?.[i] ?? null,
        feels: h.felttemperature?.[i] ?? null,
        rh: h.relativehumidity?.[i] ?? null,
        wind: h.windspeed?.[i] ?? null,
        dir: h.winddirection?.[i] ?? null,
        pressure: h.sealevelpressure?.[i] ?? null,
        precip,
        snow,
        ptype,
      }
    }).filter((row) => Number.isFinite(row.t))

    return { rows: finalizeRows(raw, nowMs), air: [] }
  }
}
