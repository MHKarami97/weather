import { defineStore } from 'pinia'
import { fetchCustomWeather } from '../services/customLocationService.js'

const LOCATIONS_KEY = 'weather-custom-locations'
const CACHE_KEY = 'weather-custom-weather-cache'
// Weather for custom locations is refreshed automatically once it is one hour old.
const STALE_MS = 60 * 60 * 1000

function readJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key))
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode / quota */
  }
}

function makeId(name, lat, lon) {
  const latPart = Math.round(lat * 1000)
  const lonPart = Math.round(lon * 1000)
  return `custom-${latPart}_${lonPart}`
}

export const useCustomLocationsStore = defineStore('customLocations', {
  state: () => ({
    locations: readJson(LOCATIONS_KEY, []), // [{ id, name, subtitle, lat, lon, addedAtMs }]
    weather: readJson(CACHE_KEY, {}), // { [id]: { fetchedAtMs, summary, hourly, daily, air, attribution } }
    status: {}, // { [id]: 'idle' | 'loading' | 'ok' | 'error' }
  }),

  getters: {
    byId(state) {
      return Object.fromEntries(state.locations.map((loc) => [loc.id, loc]))
    },
    cards(state) {
      return state.locations.map((loc) => {
        const cached = state.weather[loc.id]
        return {
          ...loc,
          isCustom: true,
          summary: cached?.summary || null,
          fetchedAtMs: cached?.fetchedAtMs || null,
        }
      })
    },
    lastFetchedAtMs(state) {
      let latest = null
      for (const loc of state.locations) {
        const fetchedAt = state.weather[loc.id]?.fetchedAtMs
        if (fetchedAt && (!latest || fetchedAt > latest)) latest = fetchedAt
      }
      return latest
    },
  },

  actions: {
    async addLocation({ name, subtitle, lat, lon }) {
      const id = makeId(name, lat, lon)
      const existing = this.locations.find(
        (loc) => loc.id === id || (Math.abs(loc.lat - lat) < 0.01 && Math.abs(loc.lon - lon) < 0.01),
      )
      if (existing) {
        await this.refreshLocation(existing.id, { force: true })
        return existing
      }

      const entry = {
        id,
        name: name.trim(),
        subtitle: subtitle?.trim() || `${lat.toFixed(2)}°، ${lon.toFixed(2)}°`,
        lat: Number(lat),
        lon: Number(lon),
        addedAtMs: Date.now(),
      }
      this.locations = [entry, ...this.locations]
      writeJson(LOCATIONS_KEY, this.locations)
      await this.refreshLocation(entry.id, { force: true })
      return entry
    },

    removeLocation(id) {
      this.locations = this.locations.filter((loc) => loc.id !== id)
      writeJson(LOCATIONS_KEY, this.locations)
      if (this.weather[id]) {
        const next = { ...this.weather }
        delete next[id]
        this.weather = next
        writeJson(CACHE_KEY, this.weather)
      }
    },

    async refreshLocation(id, { force = false } = {}) {
      const loc = this.byId[id]
      if (!loc) return null
      if (this.status[id] === 'loading') return this.weather[id] || null
      const cached = this.weather[id]
      if (!force && cached?.fetchedAtMs && Date.now() - cached.fetchedAtMs < STALE_MS) {
        return cached
      }

      this.status[id] = 'loading'
      try {
        const data = await fetchCustomWeather(loc.lat, loc.lon)
        this.weather = { ...this.weather, [id]: data }
        writeJson(CACHE_KEY, this.weather)
        this.status[id] = 'ok'
        return data
      } catch {
        this.status[id] = 'error'
        return cached || null
      }
    },

    async refreshAll({ force = false } = {}) {
      if (!this.locations.length) return
      await Promise.all(this.locations.map((loc) => this.refreshLocation(loc.id, { force })))
    },
  },
})
