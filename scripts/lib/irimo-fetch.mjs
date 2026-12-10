import { getJson, getLegacyText, settleWithConcurrency } from './http.mjs'
import { IRIMO_API_BASE, IRIMO_WARNINGS_URL } from '../../src/lib/irimo.js'
import { parseWarningDetail, parseWarningList, parseWarningPageOffsets } from './irimo-data.mjs'

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://webapp.irimo.ir/',
}

export const fetchPublicRows = () => getJson(`${IRIMO_API_BASE}public.json`, { headers: HEADERS })
export const fetchRainRows = () => getJson(`${IRIMO_API_BASE}pwrain.php`, { headers: HEADERS })
export const fetchStationList = () => getJson(`${IRIMO_API_BASE}stationlist.php`, { headers: HEADERS })

export const fetchForecast = (code) =>
  getJson(`${IRIMO_API_BASE}forecast.php?code=${encodeURIComponent(code)}`, {
    headers: HEADERS,
    attempts: 2,
  }).then((body) => (Array.isArray(body) ? body[0] : body))

export function fetchForecasts(codes, { concurrency = 4, delayMs = 120 } = {}) {
  return settleWithConcurrency(
    codes,
    concurrency,
    (code) => fetchForecast(code),
    delayMs,
  )
}

const warningPageUrl = (offset = 0) =>
  offset > 0 ? `${IRIMO_WARNINGS_URL}?form_32533s=${offset}&form_32533a=4670` : IRIMO_WARNINGS_URL

/** Reads the warning index (multiple pages) and every warning detail. */
export async function fetchWarnings({ maxItems = 100, pages = 4, concurrency = 6 } = {}) {
  const firstHtml = await getLegacyText(warningPageUrl(0), { headers: HEADERS, attempts: 3 })
  const offsets = parseWarningPageOffsets(firstHtml).filter((offset) => offset < 40 * pages)
  const pageOffsets = [0, ...offsets.slice(0, Math.max(0, pages - 1))]

  const pagesHtml = await Promise.all(
    pageOffsets.map((offset) =>
      offset === 0
        ? Promise.resolve(firstHtml)
        : getLegacyText(warningPageUrl(offset), { headers: HEADERS, attempts: 3 }).catch(() => ''),
    ),
  )

  const seen = new Set()
  const links = []
  for (const html of pagesHtml) {
    for (const item of parseWarningList(html)) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      links.push(item)
    }
  }

  const selected = links.slice(0, maxItems)
  const nowMs = Date.now()
  const results = await settleWithConcurrency(
    selected,
    concurrency,
    async (item) => {
      const html = await getLegacyText(item.url, { headers: HEADERS, attempts: 2 })
      return parseWarningDetail(html, item, nowMs)
    },
    250,
  )

  const details = results.filter((result) => result.ok).map((result) => result.value)
  return { links: selected, details }
}
