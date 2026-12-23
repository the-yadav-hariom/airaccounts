import http from 'node:http'
import { loadEnvFile } from './env.js'
import * as sqliteDb from './db.js'
import * as supabaseDb from './db-supabase.js'

// Load service/.env before reading environment variables
loadEnvFile()

const PORT = Number(process.env.PORT) || 5000
const supabaseConfig = supabaseDb.getSupabaseConfig()
const useSupabase = supabaseConfig.enabled
const store = useSupabase ? supabaseDb : sqliteDb

if (useSupabase) {
  console.log(`Database engine: Supabase (${supabaseConfig.url})`)
  supabaseDb.initSupabase().catch((err) => {
    console.error('Supabase initial seed check failed:', err.message)
  })
} else {
  sqliteDb.getDb()
  console.log(
    'Database engine: Local SQLite (paste SUPABASE_SERVICE_ROLE_KEY in service/.env to activate Supabase)'
  )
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
      if (body.length > 8 * 1024 * 1024) {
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
      try {
        const stats = await store.getDatabaseStats()
        sendJson(res, 200, {
          status: 'ok',
          service: 'air-dream-invoice-service',
          database: { ready: true, ...stats },
        })
      } catch (dbErr) {
        sendJson(res, 200, {
          status: 'degraded',
          service: 'air-dream-invoice-service',
          database: {
            engine: useSupabase ? 'supabase' : 'sqlite',
            ready: false,
            error: dbErr.message,
          },
        })
      }
      return
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const payload = await readJsonBody(req)
      const session = await store.authenticateUser({
        role: payload?.role,
        identifier: payload?.identifier,
        password: payload?.password,
      })

      if (!session) {
        sendJson(res, 401, { error: 'Invalid username or password' })
        return
      }

      sendJson(res, 200, session)
      return
    }

    if (req.method === 'GET' && pathname === '/api/employees') {
      sendJson(res, 200, await store.listEmployees())
      return
    }

    if (req.method === 'POST' && pathname === '/api/employees') {
      const payload = await readJsonBody(req)
      const result = await store.createEmployee({
        name: payload?.name,
        username: payload?.username,
        password: payload?.password,
      })

      if (result.error) {
        sendJson(res, result.status, { error: result.error })
        return
      }

      sendJson(res, 201, result.employee)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/employees/')) {
      const id = decodeURIComponent(pathname.slice('/api/employees/'.length))
      sendJson(res, 200, await store.deleteEmployee(id))
      return
    }

    if (req.method === 'GET' && pathname === '/api/products') {
      sendJson(res, 200, await store.listProducts())
      return
    }

    if (req.method === 'POST' && pathname === '/api/products') {
      const payload = await readJsonBody(req)
      const result = await store.upsertProduct(payload)
      if (result.error) {
        sendJson(res, result.status, { error: result.error })
        return
      }
      sendJson(res, 201, result.product)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/products/')) {
      const id = decodeURIComponent(pathname.slice('/api/products/'.length))
      sendJson(res, 200, await store.deleteProduct(id))
      return
    }

    if (req.method === 'GET' && pathname === '/api/receipts') {
      sendJson(res, 200, await store.listReceipts())
      return
    }

    if (req.method === 'POST' && pathname === '/api/receipts') {
      const payload = await readJsonBody(req)
      const result = await store.createReceipt(payload)
      if (result.error) {
        sendJson(res, result.status, { error: result.error })
        return
      }
      sendJson(res, 201, result.receipt)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/receipts/')) {
      const id = decodeURIComponent(pathname.slice('/api/receipts/'.length))
      sendJson(res, 200, await store.deleteReceipt(id))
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
      const invoices = await store.listInvoices({
        employee: url.searchParams.get('employee') || undefined,
        fromDate: url.searchParams.get('from') || undefined,
        toDate: url.searchParams.get('to') || undefined,
      })
      sendJson(res, 200, invoices)
      return
    }

    if (req.method === 'POST' && pathname === '/api/invoices') {
      const payload = await readJsonBody(req)
      if (!payload || typeof payload !== 'object') {
        sendJson(res, 400, { error: 'Invalid invoice payload' })
        return
      }

      const record = await store.upsertInvoice(payload)
      sendJson(res, 201, record)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/invoices/')) {
      const id = decodeURIComponent(pathname.slice('/api/invoices/'.length))
      sendJson(res, 200, await store.deleteInvoice(id))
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
