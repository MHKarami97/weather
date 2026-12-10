import { get as httpsGet } from 'node:https'
import { get as httpGet } from 'node:http'

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404])

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export class HttpError extends Error {
  constructor(status, body) {
    super(`HTTP ${status} ${body}`.trim())
    this.name = 'HttpError'
    this.status = status
  }
}

/**
 * Legacy servers (e.g. www.irimo.ir) negotiate a 1024-bit DH key, which OpenSSL 3 rejects by default.
 * Node's fetch has no knob for that, so such requests are retried through a low-security TLS client.
 */
function legacyRequest(url, { headers = {}, timeoutMs = 25_000 } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url)
    const client = target.protocol === 'http:' ? httpGet : httpsGet
    const options = {
      headers,
      timeout: timeoutMs,
      ...(target.protocol === 'http:'
        ? {}
        : { ciphers: 'DEFAULT@SECLEVEL=0', minVersion: 'TLSv1.2' }),
    }
    const request = client(target, options, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { body += chunk })
      response.on('end', () => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          resolve(legacyRequest(new URL(response.headers.location, url).href, { headers, timeoutMs }))
          return
        }
        resolve({ status: response.statusCode, headers: response.headers, body })
      })
    })
    request.setTimeout(timeoutMs, () => request.destroy(new Error('timeout')))
    request.on('error', reject)
  })
}

async function request(url, read, { headers = {}, attempts = 3, timeoutMs = 25_000, legacyTls = false } = {}) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      if (!legacyTls) {
        const response = await fetch(url, {
          headers: { ...headers },
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (!response.ok) {
          const body = await response.text().catch(() => '')
          throw new HttpError(response.status, body.slice(0, 160))
        }
        return await read(response)
      }

      const response = await legacyRequest(url, { headers, timeoutMs })
      if (response.status >= 400) throw new HttpError(response.status, String(response.body || '').slice(0, 160))
      return await read({ text: async () => response.body })
    } catch (error) {
      lastError = error
      if (NON_RETRYABLE_STATUSES.has(error.status) || attempt === attempts) break
      await sleep(1500 * attempt)
    }
  }
  throw lastError
}

export const getJson = (url, options = {}) =>
  request(url, (response) => response.json(), { headers: { Accept: 'application/json' }, ...options })

export const getText = (url, options = {}) =>
  request(url, (response) => response.text(), {
    headers: { Accept: 'text/html,application/xhtml+xml' },
    ...options,
  })

/** HTML from servers with weak legacy TLS (currently www.irimo.ir). */
export const getLegacyText = (url, options = {}) =>
  getText(url, {
    legacyTls: true,
    headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'fa,en;q=0.8' },
    ...options,
  })

/** Runs `worker` over `items` with bounded concurrency. Never throws: every slot is `{ ok, value | error }`. */
export async function settleWithConcurrency(items, limit, worker, delayMs = 0) {
  const results = new Array(items.length)
  let cursor = 0
  const lane = async () => {
    while (cursor < items.length) {
      const index = cursor++
      results[index] = await worker(items[index], index).then(
        (value) => ({ ok: true, value }),
        (error) => ({ ok: false, error }),
      )
      if (delayMs) await sleep(delayMs)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane))
  return results
}
