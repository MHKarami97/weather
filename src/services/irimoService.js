import { DATA_SOURCES } from '../config.js'

const TIMEOUT_MS = 9000
const IRIMO_LATEST_PATH = 'irimo/latest.json'
const IRIMO_WARNINGS_PATH = 'irimo/warnings.json'
const LOCAL_WARNINGS_PATH = 'irimo/warnings.json'

const isValidWarnings = (data) => Array.isArray(data?.items)

async function fetchJson(url, validate) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const payload = await response.json()
    if (!validate(payload)) throw new Error('invalid payload')
    return payload
  } finally {
    clearTimeout(timer)
  }
}

async function request(path, validate) {
  let lastError = new Error('no data source')
  for (const base of DATA_SOURCES) {
    try {
      const root = String(base).replace(/\/+$/, '')
      return await fetchJson(`${root}/${path}?t=${Math.floor(Date.now() / 60000)}`, validate)
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

export const fetchIrimoLatest = () =>
  request(IRIMO_LATEST_PATH, (data) => Array.isArray(data?.stations))

/**
 * هشدارهای IRIMO فقط از داخل ایران قابل دریافت‌اند؛ چون GitHub Actions به
 * www.irimo.ir دسترسی ندارد، یک نسخه‌ی snapshot داخل خود سایت نگهداری می‌شود
 * که در صورت نبود فایل شاخه‌ی data استفاده شود.
 */
export async function fetchIrimoWarnings() {
  try {
    return await request(IRIMO_WARNINGS_PATH, isValidWarnings)
  } catch (error) {
    const root = String(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
    try {
      return await fetchJson(`${root}/${LOCAL_WARNINGS_PATH}?t=${Math.floor(Date.now() / 60000)}`, isValidWarnings)
    } catch {
      throw error
    }
  }
}

export { IRIMO_LATEST_PATH, IRIMO_WARNINGS_PATH, LOCAL_WARNINGS_PATH }
