import { DatabaseSync } from 'node:sqlite'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, 'data')
const DB_PATH = path.join(DATA_DIR, 'airaccount.db')
const LEGACY_INVOICES_JSON = path.join(DATA_DIR, 'invoices.json')
const LEGACY_USERS_JSON = path.join(DATA_DIR, 'users.json')

const DEFAULT_SEED_USERS = [
  { id: 'admin-1', role: 'admin', name: 'Admin', username: 'admin', password: 'admin123' },
  { id: 'emp-1', role: 'employee', name: 'Hariom Kumar', username: 'hariom', password: 'emp123' },
  { id: 'emp-2', role: 'employee', name: 'Ahmed Al Mansoori', username: 'ahmed', password: 'emp123' },
  { id: 'emp-3', role: 'employee', name: 'Sara Khan', username: 'sara', password: 'emp123' },
  { id: 'emp-4', role: 'employee', name: 'Mohammed Ali', username: 'mohammed', password: 'emp123' },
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

let dbInstance = null

export function getDb() {
  if (dbInstance) return dbInstance

  fs.mkdirSync(DATA_DIR, { recursive: true })
  const db = new DatabaseSync(DB_PATH)

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK(role IN ('admin', 'employee')),
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_no TEXT NOT NULL,
      invoice_date TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_trn TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'AED',
      employee_name TEXT NOT NULL DEFAULT '',
      commission_type TEXT NOT NULL DEFAULT 'percent_excl_vat',
      commission_value REAL NOT NULL DEFAULT 0,
      commission_amount REAL NOT NULL DEFAULT 0,
      subtotal REAL NOT NULL DEFAULT 0,
      total_discount REAL NOT NULL DEFAULT 0,
      total_excl_vat REAL NOT NULL DEFAULT 0,
      total_vat REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      balance_due REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id TEXT NOT NULL,
      line_no INTEGER NOT NULL,
      description_en TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      qty REAL NOT NULL,
      unit_price REAL NOT NULL,
      discount REAL NOT NULL,
      taxable_amount REAL NOT NULL,
      vat_rate REAL NOT NULL,
      vat_amount REAL NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(invoice_date);
    CREATE INDEX IF NOT EXISTS idx_invoices_employee ON invoices(employee_name);
    CREATE INDEX IF NOT EXISTS idx_invoices_no ON invoices(invoice_no);
  `)

  dbInstance = db
  seedAndMigrate(db)
  return db
}

function seedAndMigrate(db) {
  const now = new Date().toISOString()

  // 1. Seed users or migrate from legacy users.json
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt
  if (userCount === 0) {
    let sourceUsers = DEFAULT_SEED_USERS
    if (fs.existsSync(LEGACY_USERS_JSON)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(LEGACY_USERS_JSON, 'utf8'))
        if (Array.isArray(parsed) && parsed.length > 0) {
          sourceUsers = parsed
        }
      } catch {
        // Fallback to default seed users
      }
    }

    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (id, role, name, username, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    for (const u of sourceUsers) {
      insertUser.run(
        u.id || `${u.role}-${Date.now()}`,
        u.role === 'admin' ? 'admin' : 'employee',
        String(u.name || u.username),
        String(u.username || u.name).trim().toLowerCase(),
        hashPassword(u.password || 'emp123'),
        now
      )
    }
  }

  // 2. Migrate any legacy invoices.json records not yet in SQLite
  if (fs.existsSync(LEGACY_INVOICES_JSON)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_INVOICES_JSON, 'utf8'))
      if (Array.isArray(legacy) && legacy.length > 0) {
        const existsStmt = db.prepare('SELECT 1 FROM invoices WHERE id = ?')
        for (const inv of legacy) {
          if (inv && inv.id && !existsStmt.get(inv.id)) {
            upsertInvoice(inv)
          }
        }
      }
    } catch {
      // Ignore invalid legacy JSON
    }
  }
}

export function authenticateUser({ role, identifier, password }) {
  const db = getDb()
  const cleanId = String(identifier || '').trim()
  const cleanPass = String(password || '')

  const row = db
    .prepare(
      `
      SELECT id, role, name, username, password_hash
      FROM users
      WHERE role = ?
        AND (LOWER(username) = LOWER(?) OR LOWER(name) = LOWER(?))
      LIMIT 1
      `
    )
    .get(role, cleanId, cleanId)

  if (!row || !verifyPassword(cleanPass, row.password_hash)) {
    return null
  }

  return {
    id: row.id,
    role: row.role,
    name: row.name,
    username: row.username,
    loggedInAt: new Date().toISOString(),
  }
}

export function listEmployees() {
  const db = getDb()
  return db
    .prepare(
      `SELECT id, role, name, username, created_at AS createdAt FROM users WHERE role = 'employee' ORDER BY name ASC`
    )
    .all()
}

export function createEmployee({ name, username, password }) {
  const db = getDb()
  const cleanName = String(name || '').trim()
  const cleanUser = String(username || '').trim().toLowerCase()
  const cleanPass = String(password || '').trim()

  if (!cleanName || !cleanUser || !cleanPass) {
    return { error: 'Name, username, and password are required', status: 400 }
  }

  const existing = db
    .prepare(
      `SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(name) = LOWER(?) LIMIT 1`
    )
    .get(cleanUser, cleanName)

  if (existing) {
    return { error: 'Employee name or username already exists', status: 409 }
  }

  const id = `emp-${Date.now()}`
  const createdAt = new Date().toISOString()
  db.prepare(
    `INSERT INTO users (id, role, name, username, password_hash, created_at) VALUES (?, 'employee', ?, ?, ?, ?)`
  ).run(id, cleanName, cleanUser, hashPassword(cleanPass), createdAt)

  return {
    status: 201,
    employee: { id, role: 'employee', name: cleanName, username: cleanUser, createdAt },
  }
}

export function deleteEmployee(id) {
  const db = getDb()
  const info = db
    .prepare(`DELETE FROM users WHERE id = ? AND role = 'employee'`)
    .run(id)
  return { deleted: info.changes > 0, id }
}

export function listInvoices({ employee, fromDate, toDate } = {}) {
  const db = getDb()
  const clauses = []
  const params = []

  if (employee && employee !== 'ALL') {
    clauses.push('LOWER(employee_name) = LOWER(?)')
    params.push(employee.trim())
  }
  if (fromDate) {
    clauses.push('invoice_date >= ?')
    params.push(fromDate)
  }
  if (toDate) {
    clauses.push('invoice_date <= ?')
    params.push(toDate)
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
  const rows = db
    .prepare(
      `SELECT payload_json FROM invoices ${where} ORDER BY invoice_date DESC, updated_at DESC`
    )
    .all(...params)

  return rows.map((r) => JSON.parse(r.payload_json))
}

export function upsertInvoice(payload) {
  const db = getDb()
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

  const existing = db.prepare('SELECT created_at FROM invoices WHERE id = ?').get(id)
  const createdAt = existing?.created_at || now

  const invoiceNo = String(payload.invoiceInfo?.invoiceNo || '')
  const invoiceDate = String(
    payload.invoiceInfo?.invoiceDate || now.slice(0, 10)
  )
  const customerName = String(payload.customer?.name || '')
  const customerTrn = String(payload.customer?.trn || '')
  const currency = String(payload.invoiceInfo?.currency || 'AED')
  const paymentMethod = String(payload.payment?.method || '')

  db.exec('BEGIN')
  try {
    db.prepare(
      `
      INSERT INTO invoices (
        id, invoice_no, invoice_date, customer_name, customer_trn, currency,
        employee_name, commission_type, commission_value, commission_amount,
        subtotal, total_discount, total_excl_vat, total_vat, grand_total,
        amount_paid, balance_due, payment_method, payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        invoice_no = excluded.invoice_no,
        invoice_date = excluded.invoice_date,
        customer_name = excluded.customer_name,
        customer_trn = excluded.customer_trn,
        currency = excluded.currency,
        employee_name = excluded.employee_name,
        commission_type = excluded.commission_type,
        commission_value = excluded.commission_value,
        commission_amount = excluded.commission_amount,
        subtotal = excluded.subtotal,
        total_discount = excluded.total_discount,
        total_excl_vat = excluded.total_excl_vat,
        total_vat = excluded.total_vat,
        grand_total = excluded.grand_total,
        amount_paid = excluded.amount_paid,
        balance_due = excluded.balance_due,
        payment_method = excluded.payment_method,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
      `
    ).run(
      id,
      invoiceNo,
      invoiceDate,
      customerName,
      customerTrn,
      currency,
      metrics.employeeName,
      metrics.commissionType,
      metrics.commissionValue,
      metrics.commissionAmount,
      metrics.subtotal,
      metrics.totalDiscount,
      metrics.totalExclVat,
      metrics.totalVat,
      metrics.grandTotal,
      metrics.amountPaid,
      metrics.balanceDue,
      paymentMethod,
      JSON.stringify(record),
      createdAt,
      now
    )

    db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id)

    const insertItem = db.prepare(`
      INSERT INTO invoice_items (
        invoice_id, line_no, description_en, description_ar, qty, unit_price,
        discount, taxable_amount, vat_rate, vat_amount, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const item of metrics.normalizedItems) {
      insertItem.run(
        id,
        item.lineNo,
        item.descriptionEn,
        item.descriptionAr,
        item.qty,
        item.unitPrice,
        item.discount,
        item.taxableAmount,
        item.vatRate,
        item.vatAmount,
        item.total
      )
    }

    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }

  return record
}

export function deleteInvoice(id) {
  const db = getDb()
  const info = db.prepare('DELETE FROM invoices WHERE id = ?').run(id)
  return { deleted: info.changes > 0, id }
}

export function getDatabaseStats() {
  const db = getDb()
  const invoiceCount = db.prepare('SELECT COUNT(*) AS cnt FROM invoices').get().cnt
  const employeeCount = db
    .prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'employee'`)
    .get().cnt
  const itemCount = db.prepare('SELECT COUNT(*) AS cnt FROM invoice_items').get().cnt

  return {
    engine: 'sqlite',
    dbPath: DB_PATH,
    invoiceCount,
    employeeCount,
    itemCount,
  }
}
