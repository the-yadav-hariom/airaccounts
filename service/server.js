import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, 'data')
const DATA_FILE = path.join(DATA_DIR, 'invoices.json')
const PORT = Number(process.env.PORT) || 5000

async function readInvoices() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    const raw = await fs.readFile(DATA_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    if (err.code === 'ENOENT') {
      return []
    }
    throw err
  }
}

async function writeInvoices(invoices) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(DATA_FILE, JSON.stringify(invoices, null, 2), 'utf8')
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(data))
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload too large'))
      }
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : null)
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

async function translateEnToAr(text) {
  // 1. Try Google Translate gtx endpoint
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2200)
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&q=${encodeURIComponent(text)}`,
      { signal: controller.signal }
    )
    clearTimeout(timer)
    if (res.ok) {
      const data = await res.json()
      const translated = Array.isArray(data?.[0])
        ? data[0].map((part) => part?.[0] || '').join('').trim()
        : ''
      if (translated) return translated
    }
  } catch {
    // Fall through to MyMemory
  }

  // 2. Try MyMemory endpoint
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2200)
    const apiRes = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ar`,
      { signal: controller.signal }
    )
    clearTimeout(timer)
    if (apiRes.ok) {
      const data = await apiRes.json()
      const candidate = data?.responseData?.translatedText || ''
      if (
        data?.responseStatus === 200 &&
        candidate &&
        !/MYMEMORY WARNING/i.test(candidate)
      ) {
        return candidate
      }
    }
  } catch {
    // Offline fallback
  }

  return ''
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`)
  const pathname = url.pathname

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {})
    return
  }

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { status: 'ok', service: 'air-dream-invoice-service' })
      return
    }

    if (req.method === 'GET' && pathname === '/api/translate') {
      const q = (url.searchParams.get('q') || '').trim()
      if (!q) {
        sendJson(res, 200, { translatedText: '' })
        return
      }

      const translatedText = await translateEnToAr(q)
      sendJson(res, 200, { translatedText })
      return
    }

    if (req.method === 'GET' && pathname === '/api/invoices') {
      const invoices = await readInvoices()
      sendJson(res, 200, invoices)
      return
    }

    if (req.method === 'POST' && pathname === '/api/invoices') {
      const payload = await readJsonBody(req)
      if (!payload || typeof payload !== 'object') {
        sendJson(res, 400, { error: 'Invalid invoice payload' })
        return
      }

      const invoices = await readInvoices()
      const record = {
        ...payload,
        id: payload.id || `inv-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      }

      const next = [record, ...invoices.filter((inv) => inv.id !== record.id)]
      await writeInvoices(next)
      sendJson(res, 201, record)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/invoices/')) {
      const id = decodeURIComponent(pathname.slice('/api/invoices/'.length))
      const invoices = await readInvoices()
      const next = invoices.filter((inv) => inv.id !== id)
      await writeInvoices(next)
      sendJson(res, 200, { deleted: true, id })
      return
    }

    sendJson(res, 404, { error: 'Not found' })
  } catch (err) {
    sendJson(res, 500, { error: 'Internal server error', details: err.message })
  }
})

server.listen(PORT, () => {
  console.log(`Air Dream Invoice Service listening on http://localhost:${PORT}`)
})
