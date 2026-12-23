import crypto from 'node:crypto'

const DEFAULT_SEED_USERS = [
  { id: 'admin-1', role: 'admin', name: 'Admin', username: 'admin', password: 'admin123' },
  { id: 'emp-1', role: 'employee', name: 'Hariom Kumar', username: 'hariom', password: 'emp123' },
  { id: 'emp-2', role: 'employee', name: 'Ahmed Al Mansoori', username: 'ahmed', password: 'emp123' },
  { id: 'emp-3', role: 'employee', name: 'Sara Khan', username: 'sara', password: 'emp123' },
  { id: 'emp-4', role: 'employee', name: 'Mohammed Ali', username: 'mohammed', password: 'emp123' },
]

const DEFAULT_SEED_PRODUCTS = [
  { id: 'prod-1', nameEn: 'Umrah by Bus', nameAr: 'عمرة بالحافلة', category: 'umrah', commissionMode: 'fixed', commissionValue: 25, defaultPrice: 1090, defaultCost: 1040, sortOrder: 1 },
  { id: 'prod-2', nameEn: 'Umrah by Air', nameAr: 'عمرة جواً', category: 'umrah', commissionMode: 'fixed', commissionValue: 60, defaultPrice: 3200, defaultCost: 2950, sortOrder: 2 },
  { id: 'prod-3', nameEn: 'Desert Safari', nameAr: 'سفاري الصحراء', category: 'safari', commissionMode: 'fixed', commissionValue: 15, defaultPrice: 150, defaultCost: 110, sortOrder: 3 },
  { id: 'prod-4', nameEn: 'Marina Cruise', nameAr: 'رحلة بحرية في مارينا', category: 'cruise', commissionMode: 'fixed', commissionValue: 10, defaultPrice: 120, defaultCost: 90, sortOrder: 4 },
  { id: 'prod-5', nameEn: 'Abu Dhabi City Tour', nameAr: 'جولة في مدينة أبوظبي', category: 'tour', commissionMode: 'fixed', commissionValue: 15, defaultPrice: 220, defaultCost: 175, sortOrder: 5 },
  { id: 'prod-6', nameEn: 'Baku Tour', nameAr: 'جولة باكو', category: 'tour', commissionMode: 'fixed', commissionValue: 100, defaultPrice: 2450, defaultCost: 2150, sortOrder: 6 },
  { id: 'prod-7', nameEn: 'Airline Tickets', nameAr: 'تذاكر الطيران', category: 'ticket', commissionMode: 'custom', commissionValue: 0, defaultPrice: 0, defaultCost: 0, sortOrder: 7 },
  { id: 'prod-8', nameEn: 'Visa Assistance', nameAr: 'مساعدة التأشيرات', category: 'visa', commissionMode: 'custom', commissionValue: 0, defaultPrice: 0, defaultCost: 0, sortOrder: 8 },
  { id: 'prod-9', nameEn: 'Hotel Booking', nameAr: 'حجز فندقي', category: 'hotel', commissionMode: 'custom', commissionValue: 0, defaultPrice: 0, defaultCost: 0, sortOrder: 9 },
]

function hashPassword(plainText) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(plainText), salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(plainText, storedHash) {
  if (!storedHash) return false
  if (!storedHash.includes(':')) {
    return String(plainText) === storedHash
  }
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(String(plainText), salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

function toNumber(val) {
  if (val === '' || val === null || val === undefined) return 0
  const n = Number(val)
  return Number.isFinite(n) ? n : 0
}

function computeInvoiceMetrics(payload) {
  const items = Array.isArray(payload.items) ? payload.items : []
  let subtotal = 0
  let totalDiscount = 0
  let totalExclVat = 0
  let totalVat = 0
  let itemsGrandTotal = 0

  const normalizedItems = items.map((item, idx) => {
    const qty = Math.max(0, toNumber(item.qty))
    const unitPrice = Math.max(0, toNumber(item.unitPrice))
    const rawDiscount = Math.max(0, toNumber(item.discount))
    const vatRate = Math.max(0, toNumber(item.vatRate))

    const gross = qty * unitPrice
    const discount = Math.min(rawDiscount, gross)
    const taxable = Math.max(0, gross - discount)
    const vatAmount = taxable * (vatRate / 100)
    const total = taxable + vatAmount

    subtotal += gross
    totalDiscount += discount
    totalExclVat += taxable
    totalVat += vatAmount
    itemsGrandTotal += total

    return {
      lineNo: idx + 1,
      descriptionEn: String(item.descriptionEn || ''),
      descriptionAr: String(item.descriptionAr || ''),
      qty,
      unitPrice,
      discount,
      taxableAmount: taxable,
      vatRate,
      vatAmount,
      total,
    }
  })

  const emiProvider = payload.emi?.provider || 'none'
  const emiActive = emiProvider === 'tamara' || emiProvider === 'tabby'
  const emiRate = emiActive ? Math.max(0, toNumber(payload.emi?.rate ?? 8)) : 0
  const emiAmount = emiActive ? itemsGrandTotal * (emiRate / 100) : 0
  const grandTotal = itemsGrandTotal + emiAmount

  const amountPaid = Math.max(0, toNumber(payload.payment?.amountPaid))
  const balanceDue = grandTotal - amountPaid

  const employeeName = String(payload.employee?.name || '').trim()
  const commissionType = String(payload.employee?.commissionType || 'percent_excl_vat')
  const commissionValue = Math.max(0, toNumber(payload.employee?.commissionValue))

  let commissionAmount = 0
  if (employeeName) {
    if (commissionType === 'fixed') {
      commissionAmount = commissionValue
    } else if (commissionType === 'percent_grand') {
      commissionAmount = grandTotal * (commissionValue / 100)
    } else {
      commissionAmount = totalExclVat * (commissionValue / 100)
    }
  }

  return {
    normalizedItems,
    subtotal,
    totalDiscount,
    totalExclVat,
    totalVat,
    grandTotal,
    amountPaid,
    balanceDue,
    employeeName,
    commissionType,
    commissionValue,
    commissionAmount,
  }
}

export function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '')
  const key = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_PUBLIC_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.SUPABASE_KEY ||
      ''
  ).trim()
  return { url, key, enabled: Boolean(url && key) }
}

async function sbFetch(pathAndQuery, options = {}) {
  const { url, key, enabled } = getSupabaseConfig()
  if (!enabled) {
    throw new Error('Supabase URL or API key is not configured')
  }

  // Only send Authorization: Bearer for legacy JWT keys (eyJ...).
  // Modern Supabase sb_publishable_... / sb_secret_... keys use the apikey header only.
  const isLegacyJwt = key.startsWith('eyJ')
  const headers = {
    apikey: key,
    ...(isLegacyJwt ? { Authorization: `Bearer ${key}` } : {}),
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Supabase error ${res.status}: ${errText}`)
  }

  if (res.status === 204) return null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

let seededPromise = null

export async function initSupabase() {
  if (seededPromise) return seededPromise
  seededPromise = (async () => {
    try {
      const existingUsers = await sbFetch('users?select=id&limit=1')
      if (Array.isArray(existingUsers) && existingUsers.length === 0) {
        const now = new Date().toISOString()
        await sbFetch('users', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates' },
          body: JSON.stringify(
            DEFAULT_SEED_USERS.map((u) => ({
              id: u.id,
              role: u.role,
              name: u.name,
              username: u.username,
              password_hash: hashPassword(u.password),
              created_at: now,
            }))
          ),
        })
      }

      const existingProducts = await sbFetch('products?select=id&limit=1')
      if (Array.isArray(existingProducts) && existingProducts.length === 0) {
        const now = new Date().toISOString()
        await sbFetch('products', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates' },
          body: JSON.stringify(
            DEFAULT_SEED_PRODUCTS.map((p) => ({
              id: p.id,
              name_en: p.nameEn,
              name_ar: p.nameAr,
              category: p.category,
              commission_mode: p.commissionMode,
              commission_value: p.commissionValue,
              default_price: p.defaultPrice,
              default_cost: p.defaultCost,
              active: true,
              sort_order: p.sortOrder,
              updated_at: now,
            }))
          ),
        })
      }
    } catch (err) {
      seededPromise = null
      throw err
    }
  })()
  return seededPromise
}

export async function authenticateUser({ role, identifier, password }) {
  await initSupabase()
  const cleanId = String(identifier || '').trim()
  const cleanPass = String(password || '')
  if (!cleanId || !cleanPass) return null

  const rows = await sbFetch(
    `users?select=id,role,name,username,password_hash&role=eq.${encodeURIComponent(role)}`
  )
  const match = (rows || []).find(
    (u) =>
      u.username.toLowerCase() === cleanId.toLowerCase() ||
      u.name.toLowerCase() === cleanId.toLowerCase()
  )

  if (!match || !verifyPassword(cleanPass, match.password_hash)) {
    return null
  }

  return {
    id: match.id,
    role: match.role,
    name: match.name,
    username: match.username,
    loggedInAt: new Date().toISOString(),
  }
}

export async function listEmployees() {
  await initSupabase()
  const rows = await sbFetch(
    `users?select=id,role,name,username,created_at&role=eq.employee&order=name.asc`
  )
  return (rows || []).map((r) => ({
    id: r.id,
    role: r.role,
    name: r.name,
    username: r.username,
    createdAt: r.created_at,
  }))
}

export async function createEmployee({ name, username, password }) {
  await initSupabase()
  const cleanName = String(name || '').trim()
  const cleanUser = String(username || '').trim().toLowerCase()
  const cleanPass = String(password || '').trim()

  if (!cleanName || !cleanUser || !cleanPass) {
    return { error: 'Name, username, and password are required', status: 400 }
  }

  const allUsers = await sbFetch('users?select=id,name,username')
  const duplicate = (allUsers || []).some(
    (u) =>
      u.username.toLowerCase() === cleanUser ||
      u.name.toLowerCase() === cleanName.toLowerCase()
  )
  if (duplicate) {
    return { error: 'Employee name or username already exists', status: 409 }
  }

  const id = `emp-${Date.now()}`
  const createdAt = new Date().toISOString()
  await sbFetch('users', {
    method: 'POST',
    body: JSON.stringify({
      id,
      role: 'employee',
      name: cleanName,
      username: cleanUser,
      password_hash: hashPassword(cleanPass),
      created_at: createdAt,
    }),
  })

  return {
    status: 201,
    employee: { id, role: 'employee', name: cleanName, username: cleanUser, createdAt },
  }
}

export async function deleteEmployee(id) {
  await initSupabase()
  await sbFetch(`users?id=eq.${encodeURIComponent(id)}&role=eq.employee`, {
    method: 'DELETE',
  })
  return { deleted: true, id }
}

export async function listInvoices({ employee, fromDate, toDate } = {}) {
  await initSupabase()
  const filters = ['select=payload_json', 'order=invoice_date.desc,updated_at.desc']
  if (employee && employee !== 'ALL') {
    filters.push(`employee_name=ilike.${encodeURIComponent(employee.trim())}`)
  }
  if (fromDate) {
    filters.push(`invoice_date=gte.${encodeURIComponent(fromDate)}`)
  }
  if (toDate) {
    filters.push(`invoice_date=lte.${encodeURIComponent(toDate)}`)
  }

  const rows = await sbFetch(`invoices?${filters.join('&')}`)
  return (rows || []).map((r) =>
    typeof r.payload_json === 'string' ? JSON.parse(r.payload_json) : r.payload_json
  )
}

export async function upsertInvoice(payload) {
  await initSupabase()
  const now = new Date().toISOString()
  const id = payload.id || `inv-${Date.now()}`
  const metrics = computeInvoiceMetrics(payload)

  const record = {
    ...payload,
    id,
    grandTotal: metrics.grandTotal,
    commissionAmount: metrics.commissionAmount,
    updatedAt: now,
  }

  await sbFetch('invoices', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({
      id,
      invoice_no: String(payload.invoiceInfo?.invoiceNo || ''),
      invoice_date: String(payload.invoiceInfo?.invoiceDate || now.slice(0, 10)),
      customer_name: String(payload.customer?.name || ''),
      customer_trn: String(payload.customer?.trn || ''),
      currency: String(payload.invoiceInfo?.currency || 'AED'),
      employee_name: metrics.employeeName,
      commission_type: metrics.commissionType,
      commission_value: metrics.commissionValue,
      commission_amount: metrics.commissionAmount,
      subtotal: metrics.subtotal,
      total_discount: metrics.totalDiscount,
      total_excl_vat: metrics.totalExclVat,
      total_vat: metrics.totalVat,
      grand_total: metrics.grandTotal,
      amount_paid: metrics.amountPaid,
      balance_due: metrics.balanceDue,
      payment_method: String(payload.payment?.method || ''),
      payload_json: record,
      updated_at: now,
    }),
  })

  await sbFetch(`invoice_items?invoice_id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })

  if (metrics.normalizedItems.length > 0) {
    await sbFetch('invoice_items', {
      method: 'POST',
      body: JSON.stringify(
        metrics.normalizedItems.map((item) => ({
          invoice_id: id,
          line_no: item.lineNo,
          description_en: item.descriptionEn,
          description_ar: item.descriptionAr,
          qty: item.qty,
          unit_price: item.unitPrice,
          discount: item.discount,
          taxable_amount: item.taxableAmount,
          vat_rate: item.vatRate,
          vat_amount: item.vatAmount,
          line_total: item.total,
        }))
      ),
    })
  }

  return record
}

export async function deleteInvoice(id) {
  await initSupabase()
  await sbFetch(`invoices?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  return { deleted: true, id }
}

export async function listProducts() {
  await initSupabase()
  const rows = await sbFetch(
    'products?select=id,name_en,name_ar,category,commission_mode,commission_value,default_price,default_cost,active,sort_order,updated_at&order=sort_order.asc,name_en.asc'
  )
  return (rows || []).map((r) => ({
    id: r.id,
    nameEn: r.name_en,
    nameAr: r.name_ar,
    category: r.category,
    commissionMode: r.commission_mode,
    commissionValue: r.commission_value,
    defaultPrice: r.default_price,
    defaultCost: r.default_cost,
    active: Boolean(r.active),
    sortOrder: r.sort_order,
    updatedAt: r.updated_at,
  }))
}

export async function upsertProduct(payload) {
  await initSupabase()
  const now = new Date().toISOString()
  const nameEn = String(payload?.nameEn || '').trim()
  if (!nameEn) {
    return { error: 'Service name is required', status: 400 }
  }

  const id = payload.id || `prod-${Date.now()}`
  const nameAr = String(payload.nameAr || '').trim()
  const category = String(payload.category || 'tour').trim()
  const commissionMode = ['fixed', 'custom', 'percent'].includes(payload.commissionMode)
    ? payload.commissionMode
    : 'fixed'
  const commissionValue = Math.max(0, toNumber(payload.commissionValue))
  const defaultPrice = Math.max(0, toNumber(payload.defaultPrice))
  const defaultCost = Math.max(0, toNumber(payload.defaultCost))
  const active = payload.active !== false
  const sortOrder = Math.max(0, Math.round(toNumber(payload.sortOrder || 100)))

  await sbFetch('products', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({
      id,
      name_en: nameEn,
      name_ar: nameAr,
      category,
      commission_mode: commissionMode,
      commission_value: commissionValue,
      default_price: defaultPrice,
      default_cost: defaultCost,
      active,
      sort_order: sortOrder,
      updated_at: now,
    }),
  })

  return {
    status: 201,
    product: {
      id,
      nameEn,
      nameAr,
      category,
      commissionMode,
      commissionValue,
      defaultPrice,
      defaultCost,
      active,
      sortOrder,
      updatedAt: now,
    },
  }
}

export async function deleteProduct(id) {
  await initSupabase()
  await sbFetch(`products?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  return { deleted: true, id }
}

export async function listReceipts() {
  await initSupabase()
  const rows = await sbFetch(
    'payment_receipts?select=id,customer_name,transaction_id,invoice_no,amount,payment_date,uploaded_by,file_name,file_type,file_data_url,created_at&order=created_at.desc'
  )
  return (rows || []).map((r) => ({
    id: r.id,
    customerName: r.customer_name,
    transactionId: r.transaction_id,
    invoiceNo: r.invoice_no,
    amount: r.amount,
    paymentDate: r.payment_date,
    uploadedBy: r.uploaded_by,
    fileName: r.file_name,
    fileType: r.file_type,
    fileDataUrl: r.file_data_url,
    createdAt: r.created_at,
  }))
}

export async function createReceipt(payload) {
  await initSupabase()
  const customerName = String(payload?.customerName || '').trim()
  const transactionId = String(payload?.transactionId || '').trim()
  const fileName = String(payload?.fileName || '').trim()
  const fileDataUrl = String(payload?.fileDataUrl || '')

  if (!customerName || !transactionId || !fileName || !fileDataUrl) {
    return {
      error: 'Customer Name, Transaction ID, and Receipt file are required',
      status: 400,
    }
  }

  const id = payload.id || `rcpt-${Date.now()}`
  const invoiceNo = String(payload.invoiceNo || '').trim()
  const amount = Math.max(0, toNumber(payload.amount))
  const paymentDate = String(payload.paymentDate || new Date().toISOString().slice(0, 10))
  const uploadedBy = String(payload.uploadedBy || '').trim()
  const fileType = String(payload.fileType || '').trim()
  const createdAt = new Date().toISOString()

  await sbFetch('payment_receipts', {
    method: 'POST',
    body: JSON.stringify({
      id,
      customer_name: customerName,
      transaction_id: transactionId,
      invoice_no: invoiceNo,
      amount,
      payment_date: paymentDate,
      uploaded_by: uploadedBy,
      file_name: fileName,
      file_type: fileType,
      file_data_url: fileDataUrl,
      created_at: createdAt,
    }),
  })

  return {
    status: 201,
    receipt: {
      id,
      customerName,
      transactionId,
      invoiceNo,
      amount,
      paymentDate,
      uploadedBy,
      fileName,
      fileType,
      fileDataUrl,
      createdAt,
    },
  }
}

export async function deleteReceipt(id) {
  await initSupabase()
  await sbFetch(`payment_receipts?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  return { deleted: true, id }
}

export async function getDatabaseStats() {
  await initSupabase()
  const { url } = getSupabaseConfig()
  const [invoices, employees, products, receipts] = await Promise.all([
    sbFetch('invoices?select=id'),
    sbFetch('users?select=id&role=eq.employee'),
    sbFetch('products?select=id'),
    sbFetch('payment_receipts?select=id'),
  ])

  return {
    engine: 'supabase',
    ready: true,
    projectUrl: url,
    invoiceCount: (invoices || []).length,
    employeeCount: (employees || []).length,
    productCount: (products || []).length,
    receiptCount: (receipts || []).length,
  }
}
