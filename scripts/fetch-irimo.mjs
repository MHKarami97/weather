/**
 * Fetches IRIMO (سازمان هواشناسی) observational data, rainfall reports and
 * weather warnings, then writes:
 *   <OUT_DIR>/irimo/latest.json    station observations + per-province aggregates + rain report
 *   <OUT_DIR>/irimo/warnings.json  every warning with full title and body (merged over time)
 *
 * Environment: OUT_DIR (default data-out) | IRIMO_SKIP_WARNINGS=1 | IRIMO_WARNING_PAGES | IRIMO_WARNING_LIMIT
 * Usage: node scripts/fetch-irimo.mjs --snapshot   (only refreshes public/irimo/warnings.json)
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { buildIrimoLatest, buildWarnings } from './lib/irimo-data.mjs'
import { fetchPublicRows, fetchRainRows, fetchWarnings } from './lib/irimo-fetch.mjs'

const snapshotMode = process.argv.includes('--snapshot')
const outDir = path.resolve(process.env.OUT_DIR || (snapshotMode ? 'public' : 'data-out'))
const skipWarnings = process.env.IRIMO_SKIP_WARNINGS === '1'
const warningPages = Number(process.env.IRIMO_WARNING_PAGES || 5)
const warningLimit = Number(process.env.IRIMO_WARNING_LIMIT || 120)
const MAX_WARNINGS = 400

const readJson = async (file) => {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return null
  }
}

const writeJson = async (file, data) => {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(data))
}

async function fetchObservations(nowMs) {
  const [publicResult, rainResult] = await Promise.allSettled([fetchPublicRows(), fetchRainRows()])
  if (publicResult.status !== 'fulfilled') throw publicResult.reason
  const rainRows = rainResult.status === 'fulfilled' ? rainResult.value : []
  if (rainResult.status === 'rejected') {
    console.warn(`[irimo] pwrain.php unavailable: ${rainResult.reason.message}`)
  }
  return buildIrimoLatest({ publicRows: publicResult.value, rainRows, nowMs })
}

async function mergeWarnings(nowMs) {
  const file = path.join(outDir, 'irimo', 'warnings.json')
  const previous = await readJson(file)
  const { details, links } = await fetchWarnings({ maxItems: warningLimit, pages: warningPages })
  const fresh = buildWarnings({ details, nowMs })

  const byId = new Map()
  for (const item of previous?.items ?? []) {
    if (item?.id) byId.set(item.id, item)
  }
  // Refresh activity flag of retained items using the same "now" as the new batch.
  const { isWarningActive } = await import('../src/lib/irimo.js')
  for (const item of byId.values()) item.active = isWarningActive(item, nowMs)
  for (const item of fresh.items) byId.set(item.id, item)

  const items = [...byId.values()]
    .sort((a, b) => (b.publishedKey ?? 0) - (a.publishedKey ?? 0) || String(b.id).localeCompare(String(a.id)))
    .slice(0, MAX_WARNINGS)

  return {
    schema: 1,
    generatedAt: new Date(nowMs).toISOString(),
    fetchedAtMs: nowMs,
    count: items.length,
    activeCount: items.filter((item) => item.active).length,
    listed: links.length,
    fetched: fresh.items.length,
    items,
  }
}

async function main() {
  const nowMs = Date.now()
  let exitedWithError = false

  if (!snapshotMode) {
    try {
      const latest = await fetchObservations(nowMs)
      if (latest.stations.length === 0) throw new Error('no station rows')
      await writeJson(path.join(outDir, 'irimo', 'latest.json'), latest)
      console.log(
        `irimo/latest.json: ${latest.totals.stations} stations, ${latest.totals.provinces} provinces, ${latest.totals.rainCities} rain cities`,
      )
    } catch (error) {
      exitedWithError = true
      console.error(`[irimo] observations failed: ${error.message}`)
      console.log(`::warning title=irimo observations failed::${error.message}`)
    }
  }

  if (!skipWarnings) {
    try {
      const warnings = await mergeWarnings(nowMs)
      await writeJson(path.join(outDir, 'irimo', 'warnings.json'), warnings)
      console.log(`irimo/warnings.json: ${warnings.count} stored, ${warnings.activeCount} active`)
    } catch (error) {
      exitedWithError = true
      console.error(`[irimo] warnings failed: ${error.message}`)
      console.log(`::warning title=irimo warnings failed::${error.message}`)
    }
  }

  if (exitedWithError) process.exitCode = 0 // never block the rest of the data pipeline
}

await main()
