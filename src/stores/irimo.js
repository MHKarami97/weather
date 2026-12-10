import { defineStore } from 'pinia'
import { fetchIrimoLatest, fetchIrimoWarnings } from '../services/irimoService.js'
import { PROVINCE_BY_ID } from '../lib/provinces.js'
import { isWarningActive } from '../lib/irimo.js'

const LATEST_CACHE = 'weather-irimo-latest-cache'
const WARNINGS_CACHE = 'weather-irimo-warnings-cache'
const MIN_REFRESH_MS = 5 * 60 * 1000

function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // private mode / quota
  }
}

const numOr = (value, fallback = -Infinity) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

export const useIrimoStore = defineStore('irimo', {
  state: () => ({
    latest: readCache(LATEST_CACHE),
    warnings: readCache(WARNINGS_CACHE),
    latestStatus: 'idle', // idle | loading | ok | stale | error
    warningsStatus: 'idle',
    latestLoadedAt: 0,
    warningsLoadedAt: 0,
  }),

  getters: {
    stations: (state) => state.latest?.stations ?? [],
    provinces: (state) => state.latest?.provinces ?? [],
    rain: (state) => state.latest?.rain ?? [],
    totals: (state) => state.latest?.totals ?? null,
    latestUpdatedAtMs: (state) => state.latest?.fetchedAtMs ?? null,
    warningsUpdatedAtMs: (state) => state.warnings?.fetchedAtMs ?? null,
    warningItems: (state) => state.warnings?.items ?? [],
    activeWarnings: (state) =>
      (state.warnings?.items ?? [])
        .filter((item) => isWarningActive(item))
        .map((item) => ({ ...item, active: true })),

    centerStations(state) {
      return state.latest?.stations?.filter((station) => station.center) ?? []
    },

    provinceStationCount() {
      return this.provinces.length
    },

    warmestStations() {
      return [...(this.latest?.stations ?? [])]
        .filter((station) => typeof station.t === 'number')
        .sort((a, b) => b.t - a.t)
    },

    coldestStations() {
      return [...(this.latest?.stations ?? [])]
        .filter((station) => typeof station.t === 'number')
        .sort((a, b) => a.t - b.t)
    },

    maxStations() {
      return [...(this.latest?.stations ?? [])]
        .filter((station) => typeof station.tMax === 'number')
        .sort((a, b) => b.tMax - a.tMax)
    },

    minStations() {
      return [...(this.latest?.stations ?? [])]
        .filter((station) => typeof station.tMin === 'number')
        .sort((a, b) => a.tMin - b.tMin)
    },

    rainyStations() {
      return [...(this.latest?.stations ?? [])]
        .filter((station) => typeof station.rain24 === 'number' && station.rain24 > 0)
        .sort((a, b) => b.rain24 - a.rain24)
    },

    rainyProvinces() {
      return [...(this.latest?.provinces ?? [])]
        .filter((province) => typeof province.rain24 === 'number' && province.rain24 > 0)
        .sort((a, b) => b.rain24 - a.rain24)
    },

    phenomenonStations() {
      const interesting = new Set(['storm', 'heavy-rain', 'rain', 'drizzle', 'snow', 'sleet', 'fog', 'dust', 'wind'])
      return [...(this.latest?.stations ?? [])]
        .filter((station) => station.condition && interesting.has(station.condition.code))
        .sort((a, b) => a.condition.label.localeCompare(b.condition.label, 'fa'))
    },

    maxMinByProvince() {
      const map = new Map()
      for (const station of this.latest?.stations ?? []) {
        if (!station.provinceId) continue
        const item = map.get(station.provinceId) ?? {
          id: station.provinceId,
          name: PROVINCE_BY_ID[station.provinceId]?.name ?? station.province,
          cold: null,
          warm: null,
        }
        if (typeof station.tMin === 'number' && (!item.cold || station.tMin < item.cold.tMin)) {
          item.cold = { station: station.name, tMin: station.tMin }
        }
        if (typeof station.tMax === 'number' && (!item.warm || station.tMax > item.warm.tMax)) {
          item.warm = { station: station.name, tMax: station.tMax }
        }
        map.set(station.provinceId, item)
      }
      return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'fa'))
    },

    byId: () => (id) => {
      const province = PROVINCE_BY_ID[id]
      return province ?? null
    },
  },

  actions: {
    async loadLatest(force = false) {
      if (this.latestStatus === 'loading') return
      if (!force && Date.now() - this.latestLoadedAt < MIN_REFRESH_MS && this.latest) return
      const hadData = Boolean(this.latest)
      this.latestStatus = 'loading'
      try {
        this.latest = await fetchIrimoLatest()
        this.latestLoadedAt = Date.now()
        writeCache(LATEST_CACHE, this.latest)
        this.latestStatus = 'ok'
      } catch {
        this.latestStatus = hadData ? 'stale' : 'error'
      }
    },

    async loadWarnings(force = false) {
      if (this.warningsStatus === 'loading') return
      if (!force && Date.now() - this.warningsLoadedAt < MIN_REFRESH_MS && this.warnings) return
      const hadData = Boolean(this.warnings)
      this.warningsStatus = 'loading'
      try {
        const payload = await fetchIrimoWarnings()
        // وضعیت «فعال» بر اساس زمان حال دوباره محاسبه می‌شود تا snapshot قدیمی هم درست نمایش داده شود.
        this.warnings = {
          ...payload,
          items: payload.items.map((item) => ({ ...item, active: isWarningActive(item) })),
        }
        this.warningsLoadedAt = Date.now()
        writeCache(WARNINGS_CACHE, this.warnings)
        this.warningsStatus = 'ok'
      } catch {
        this.warningsStatus = hadData ? 'stale' : 'error'
      }
    },

    async loadAll(force = false) {
      await Promise.all([this.loadLatest(force), this.loadWarnings(force)])
    },
  },
})

export const compareTemperature = (a, b, key = 't') => numOr(b[key]) - numOr(a[key])
