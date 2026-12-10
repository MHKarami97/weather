import { DATA_SOURCES } from '../config.js'

const TIMEOUT_MS = 9000
const IRIMO_LATEST_PATH = 'irimo/latest.json'
const IRIMO_WARNINGS_PATH = 'irimo/warnings.json'

async function request(path, read, validate) {
  let lastError = new Error('no data source')
  for (const base of DATA_SOURCES) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const root = String(base).replace(/\/+$/, '')
      const url = `${root}/${path}?t=${Math.floor(Date.now() / 60000)}`
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const payload = await read(response)
      if (!validate(payload)) throw new Error('invalid payload')
      return payload
    } catch (error) {
      lastError = error
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastError
}

export const fetchIrimoLatest = () =>
  request(IRIMO_LATEST_PATH, (response) => response.json(), (data) => Array.isArray(data?.stations))

export const fetchIrimoWarnings = () =>
  request(IRIMO_WARNINGS_PATH, (response) => response.json(), (data) => Array.isArray(data?.items))

export { IRIMO_LATEST_PATH, IRIMO_WARNINGS_PATH }
