import http from 'node:http'
import {
  authenticateUser,
  createEmployee,
  deleteEmployee,
  deleteInvoice,
  deleteProduct,
  getDatabaseStats,
  getDb,
  listEmployees,
  listInvoices,
  listProducts,
  upsertInvoice,
  upsertProduct,
} from './db.js'

const PORT = Number(process.env.PORT) || 5000

// Initialize SQLite database & run automatic legacy migrations on boot
getDb()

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
      const stats = getDatabaseStats()
      sendJson(res, 200, {
        status: 'ok',
        service: 'air-dream-invoice-service',
        database: stats,
      })
      return
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const payload = await readJsonBody(req)
      const session = authenticateUser({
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
      sendJson(res, 200, listEmployees())
      return
    }

    if (req.method === 'POST' && pathname === '/api/employees') {
      const payload = await readJsonBody(req)
      const result = createEmployee({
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
      sendJson(res, 200, deleteEmployee(id))
      return
    }

    if (req.method === 'GET' && pathname === '/api/products') {
      sendJson(res, 200, listProducts())
      return
    }

    if (req.method === 'POST' && pathname === '/api/products') {
      const payload = await readJsonBody(req)
      const result = upsertProduct(payload)
      if (result.error) {
        sendJson(res, result.status, { error: result.error })
        return
      }
      sendJson(res, 201, result.product)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/products/')) {
      const id = decodeURIComponent(pathname.slice('/api/products/'.length))
      sendJson(res, 200, deleteProduct(id))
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
      const invoices = listInvoices({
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

      const record = upsertInvoice(payload)
      sendJson(res, 201, record)
      return
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/invoices/')) {
      const id = decodeURIComponent(pathname.slice('/api/invoices/'.length))
      sendJson(res, 200, deleteInvoice(id))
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
