export const DEFAULT_COMPANY = {
  nameEn: 'Air Dream Travel & Tourism L.L.C',
  nameAr: 'اير دريم للسفريات والسياحة ش.ذ.م.م',
  address: 'Al Rigga Road, Deira, Dubai, UAE',
  phones: '+971 55 265 1733 | +971 58 833 8927',
  email: 'airdreamtraveltourism@gmail.com',
  website: 'airdreamtraveltourism.com',
  trn: '',
}

export const DEFAULT_SUPPLIERS = ['A', 'V', 'D']

export const DEFAULT_EMPLOYEES = [
  'Hariom Kumar',
  'Ahmed Al Mansoori',
  'Sara Khan',
  'Mohammed Ali',
]

export const DEFAULT_ITEMS = [
  {
    id: 'row-1',
    descriptionEn: 'Tours',
    descriptionAr: 'الجولات السياحية',
    arManual: false,
    qty: '',
    unitPrice: '',
    discount: '',
    vatRate: '5',
  },
  {
    id: 'row-2',
    descriptionEn: 'Tickets',
    descriptionAr: 'تذاكر السفر',
    arManual: false,
    qty: '',
    unitPrice: '',
    discount: '',
    vatRate: '5',
  },
  {
    id: 'row-3',
    descriptionEn: 'Visa Services',
    descriptionAr: 'خدمات التأشيرات',
    arManual: false,
    qty: '',
    unitPrice: '',
    discount: '',
    vatRate: '5',
  },
]

export function getTodayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function generateInvoiceNumber() {
  return String(Math.floor(1000 + Math.random() * 9000))
}

export function findInvoiceByNumber(invoices, invoiceNo) {
  const clean = String(invoiceNo || '').trim().toLowerCase()
  if (!clean) return null
  return (
    (invoices || []).find((inv) => {
      const no = String(inv.invoiceInfo?.invoiceNo || '').trim().toLowerCase()
      return no === clean
    }) || null
  )
}

/**
 * Generates a random 15-digit UAE-format Tax Registration Number (TRN)
 * starting with "100".
 */
export function generateRandomTRN() {
  let digits = '100'
  for (let i = 0; i < 12; i++) {
    digits += Math.floor(Math.random() * 10)
  }
  return digits
}

export function createInitialInvoice() {
  const today = getTodayISO()
  return {
    id: '',
    company: {
      ...DEFAULT_COMPANY,
      trn: generateRandomTRN(),
    },
    customer: {
      name: '',
      trn: '',
      contactNumber: '',
      address: '',
    },
    invoiceInfo: {
      invoiceNo: generateInvoiceNumber(),
      invoiceDate: today,
      dateOfSupply: today,
      dueDate: today,
      currency: 'AED',
    },
    employee: {
      name: '',
      supplierName: '',
      commissionType: 'percent_excl_vat',
      commissionValue: '5',
    },
    emi: {
      provider: 'none', // 'none' | 'tamara' | 'tabby'
      rate: '8',
    },
    items: DEFAULT_ITEMS.map((item) => ({ ...item })),
    payment: {
      method: '',
      bank: '',
      reference: '',
      amountPaid: '',
    },
    signatures: {
      authorizedName: '',
      customerName: '',
      showDigitalStamp: true,
    },
  }
}

export function createSampleInvoice() {
  const today = getTodayISO()
  return {
    id: '',
    company: {
      ...DEFAULT_COMPANY,
      trn: generateRandomTRN(),
    },
    customer: {
      name: 'Al Noor Hospitality Group L.L.C',
      trn: generateRandomTRN(),
      contactNumber: '+971 50 482 1930',
      address: 'Office 408, Business Bay Tower, Dubai, UAE',
    },
    invoiceInfo: {
      invoiceNo: generateInvoiceNumber(),
      invoiceDate: today,
      dateOfSupply: today,
      dueDate: today,
      currency: 'AED',
    },
    employee: {
      name: 'Hariom Kumar',
      supplierName: 'A',
      commissionType: 'percent_excl_vat',
      commissionValue: '5',
    },
    emi: {
      provider: 'none',
      rate: '8',
    },
    items: [
      {
        id: 'row-1',
        descriptionEn: 'Tours',
        descriptionAr: 'الجولات السياحية',
        arManual: false,
        qty: '2',
        unitPrice: '850',
        discount: '100',
        vatRate: '5',
      },
      {
        id: 'row-2',
        descriptionEn: 'Tickets',
        descriptionAr: 'تذاكر السفر',
        arManual: false,
        qty: '2',
        unitPrice: '1450',
        discount: '0',
        vatRate: '5',
      },
      {
        id: 'row-3',
        descriptionEn: 'Visa Services',
        descriptionAr: 'خدمات التأشيرات',
        arManual: false,
        qty: '2',
        unitPrice: '550',
        discount: '50',
        vatRate: '5',
      },
    ],
    payment: {
      method: 'Bank Transfer',
      bank: 'Emirates NBD',
      reference: 'ENBD-TXN-884920',
      amountPaid: '3000',
    },
    signatures: {
      authorizedName: 'Air Dream Accounts Dept.',
      customerName: 'Mohammed Al Rashid',
      showDigitalStamp: true,
    },
  }
}

export function toNumber(val) {
  if (val === '' || val === null || val === undefined) return 0
  const parsed = Number(val)
  return Number.isFinite(parsed) ? parsed : 0
}

export function computeRowTotals(item) {
  const qty = Math.max(0, toNumber(item.qty))
  const unitPrice = Math.max(0, toNumber(item.unitPrice))
  const rawDiscount = Math.max(0, toNumber(item.discount))
  const vatRate = Math.max(0, toNumber(item.vatRate))

  const gross = qty * unitPrice
  const discount = Math.min(rawDiscount, gross)
  const taxableAmount = Math.max(0, gross - discount)
  const vatAmount = taxableAmount * (vatRate / 100)
  const total = taxableAmount + vatAmount

  const hasActivity = qty > 0 || unitPrice > 0 || rawDiscount > 0

  return {
    qty,
    unitPrice,
    gross,
    discount,
    vatRate,
    taxableAmount,
    vatAmount,
    total,
    hasActivity,
  }
}

export function computeInvoiceSummary(invoice) {
  const rows = (invoice.items || []).map((item) => ({
    ...item,
    calc: computeRowTotals(item),
  }))

  let subtotal = 0
  let totalDiscount = 0
  let totalExclVat = 0
  let totalVat = 0
  let itemsGrandTotal = 0

  for (const row of rows) {
    subtotal += row.calc.gross
    totalDiscount += row.calc.discount
    totalExclVat += row.calc.taxableAmount
    totalVat += row.calc.vatAmount
    itemsGrandTotal += row.calc.total
  }

  const emiProvider = invoice.emi?.provider || 'none'
  const emiActive = emiProvider === 'tamara' || emiProvider === 'tabby'
  const emiRate = emiActive ? Math.max(0, toNumber(invoice.emi?.rate ?? 8)) : 0
  const emiAmount = emiActive ? itemsGrandTotal * (emiRate / 100) : 0
  const grandTotal = itemsGrandTotal + emiAmount

  const amountPaid = Math.max(0, toNumber(invoice.payment?.amountPaid))
  const balanceDue = grandTotal - amountPaid

  return {
    rows,
    subtotal,
    totalDiscount,
    totalExclVat,
    totalVat,
    itemsGrandTotal,
    emiProvider,
    emiActive,
    emiRate,
    emiAmount,
    grandTotal,
    amountPaid,
    balanceDue,
  }
}

export function computeEmployeeCommission(invoice, existingSummary = null) {
  const summary = existingSummary || computeInvoiceSummary(invoice)
  const emp = invoice.employee || {}
  const name = (emp.name || '').trim()
  const supplierName = (emp.supplierName || '').trim()
  const commissionType = emp.commissionType || 'percent_excl_vat'
  const rawValue = Math.max(0, toNumber(emp.commissionValue))

  let commissionAmount = 0
  if (name || rawValue > 0) {
    if (commissionType === 'fixed') {
      commissionAmount = rawValue
    } else if (commissionType === 'percent_grand') {
      commissionAmount = summary.grandTotal * (rawValue / 100)
    } else {
      commissionAmount = summary.totalExclVat * (rawValue / 100)
    }
  }

  // Only count commission if employee is assigned or commission explicitly > 0 with employee
  if (!name) {
    commissionAmount = 0
  }

  return {
    employeeName: name || 'Unassigned',
    supplierName: supplierName || '—',
    isAssigned: Boolean(name),
    commissionType,
    commissionValue: rawValue,
    commissionAmount,
  }
}

export function getInvoiceDateISO(invoice) {
  return (
    invoice.invoiceInfo?.invoiceDate ||
    (invoice.updatedAt ? invoice.updatedAt.slice(0, 10) : '') ||
    ''
  )
}

export function filterInvoicesByDateRange(invoices, fromDate, toDate) {
  return (invoices || []).filter((inv) => {
    const d = getInvoiceDateISO(inv)
    if (!d) return !fromDate && !toDate
    if (fromDate && d < fromDate) return false
    if (toDate && d > toDate) return false
    return true
  })
}

export function collectEmployeeNames(invoices, extraNames = []) {
  const seen = new Map()
  for (const name of [...DEFAULT_EMPLOYEES, ...(extraNames || [])]) {
    const clean = (name || '').trim()
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.set(clean.toLowerCase(), clean)
    }
  }
  for (const inv of invoices || []) {
    const clean = (inv.employee?.name || '').trim()
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.set(clean.toLowerCase(), clean)
    }
  }
  return [...seen.values()]
}

export function computeEmployeeStats(invoices) {
  const map = new Map()

  for (const inv of invoices || []) {
    const summary = computeInvoiceSummary(inv)
    const comm = computeEmployeeCommission(inv, summary)
    const key = comm.employeeName.toLowerCase()

    if (!map.has(key)) {
      map.set(key, {
        name: comm.employeeName,
        isAssigned: comm.isAssigned,
        invoiceCount: 0,
        totalExclVat: 0,
        totalVat: 0,
        grandTotal: 0,
        amountPaid: 0,
        balanceDue: 0,
        totalCommission: 0,
        invoices: [],
      })
    }

    const bucket = map.get(key)
    bucket.invoiceCount += 1
    bucket.totalExclVat += summary.totalExclVat
    bucket.totalVat += summary.totalVat
    bucket.grandTotal += summary.grandTotal
    bucket.amountPaid += summary.amountPaid
    bucket.balanceDue += summary.balanceDue
    bucket.totalCommission += comm.commissionAmount
    bucket.invoices.push({
      invoice: inv,
      summary,
      commission: comm,
      date: getInvoiceDateISO(inv),
    })
  }

  return [...map.values()].sort((a, b) => b.totalCommission - a.totalCommission)
}

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function computeCompanyMonthlyStats(invoices, year) {
  const targetYear = String(year)
  const months = MONTH_LABELS.map((label, idx) => ({
    monthIndex: idx,
    label,
    invoiceCount: 0,
    subtotal: 0,
    totalDiscount: 0,
    totalExclVat: 0,
    totalVat: 0,
    grandTotal: 0,
    amountPaid: 0,
    balanceDue: 0,
    totalCommission: 0,
    netCompanyEarnings: 0,
  }))

  for (const inv of invoices || []) {
    const d = getInvoiceDateISO(inv)
    if (!d || !d.startsWith(targetYear)) continue
    const monthNum = Number(d.slice(5, 7))
    if (!monthNum || monthNum < 1 || monthNum > 12) continue

    const summary = computeInvoiceSummary(inv)
    const comm = computeEmployeeCommission(inv, summary)
    const m = months[monthNum - 1]
    m.invoiceCount += 1
    m.subtotal += summary.subtotal
    m.totalDiscount += summary.totalDiscount
    m.totalExclVat += summary.totalExclVat
    m.totalVat += summary.totalVat
    m.grandTotal += summary.grandTotal
    m.amountPaid += summary.amountPaid
    m.balanceDue += summary.balanceDue
    m.totalCommission += comm.commissionAmount
    m.netCompanyEarnings = m.totalExclVat - m.totalCommission
  }

  return months
}

export function computeCompanyYearlyStats(invoices) {
  const yearMap = new Map()

  for (const inv of invoices || []) {
    const d = getInvoiceDateISO(inv)
    const year = d && /^\d{4}/.test(d) ? d.slice(0, 4) : String(new Date().getFullYear())

    if (!yearMap.has(year)) {
      yearMap.set(year, {
        year,
        invoiceCount: 0,
        subtotal: 0,
        totalDiscount: 0,
        totalExclVat: 0,
        totalVat: 0,
        grandTotal: 0,
        amountPaid: 0,
        balanceDue: 0,
        totalCommission: 0,
        netCompanyEarnings: 0,
      })
    }

    const summary = computeInvoiceSummary(inv)
    const comm = computeEmployeeCommission(inv, summary)
    const bucket = yearMap.get(year)
    bucket.invoiceCount += 1
    bucket.subtotal += summary.subtotal
    bucket.totalDiscount += summary.totalDiscount
    bucket.totalExclVat += summary.totalExclVat
    bucket.totalVat += summary.totalVat
    bucket.grandTotal += summary.grandTotal
    bucket.amountPaid += summary.amountPaid
    bucket.balanceDue += summary.balanceDue
    bucket.totalCommission += comm.commissionAmount
    bucket.netCompanyEarnings = bucket.totalExclVat - bucket.totalCommission
  }

  return [...yearMap.values()].sort((a, b) => Number(b.year) - Number(a.year))
}

export function getPaymentStatus(summary) {
  if (summary.grandTotal <= 0) return 'DRAFT'
  if (summary.balanceDue <= 0.01) return 'PAID'
  if (summary.amountPaid > 0) return 'PARTIALLY PAID'
  return 'UNPAID'
}

export function formatMoney(amount, decimals = 2) {
  const num = Number.isFinite(amount) ? amount : 0
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function validateInvoice(invoice) {
  const errors = {}

  if (!invoice.company?.trn?.trim()) {
    errors.companyTrn = 'Company TRN is required'
  }
  if (!invoice.customer?.name?.trim()) {
    errors.customerName = 'Customer Name is required'
  }
  if (!invoice.customer?.contactNumber?.trim()) {
    errors.contactNumber = 'Contact Number is required'
  }
  if (!invoice.customer?.address?.trim()) {
    errors.address = 'Customer Address is required'
  }
  if (!invoice.invoiceInfo?.invoiceNo?.trim()) {
    errors.invoiceNo = 'Invoice No. is required'
  }
  if (!invoice.invoiceInfo?.invoiceDate?.trim()) {
    errors.invoiceDate = 'Invoice Date is required'
  }
  if (!invoice.invoiceInfo?.dateOfSupply?.trim()) {
    errors.dateOfSupply = 'Date of Supply is required'
  }
  if (!invoice.invoiceInfo?.dueDate?.trim()) {
    errors.dueDate = 'Due Date is required'
  }
  if (!invoice.employee?.name?.trim()) {
    errors.employeeName = 'Employee Name is required for commission tracking'
  }
  if (!invoice.payment?.method?.trim()) {
    errors.paymentMethod = 'Payment Method is required'
  }

  const activeRows = (invoice.items || []).filter((item) => {
    const qty = toNumber(item.qty)
    const price = toNumber(item.unitPrice)
    return qty > 0 && price > 0
  })

  if (activeRows.length === 0) {
    errors.items = 'Please enter Qty and Unit Price for at least one service row'
  }

  return errors
}

export function buildWhatsAppShareText(invoice, summary) {
  const currency = invoice.invoiceInfo?.currency || 'AED'
  const lines = [
    `*TAX INVOICE | فاتورة ضريبية*`,
    `*${invoice.company?.nameEn}*`,
    `TRN: ${invoice.company?.trn || '-'}`,
    ``,
    `*Invoice No:* ${invoice.invoiceInfo?.invoiceNo}`,
    `*Date:* ${formatDisplayDate(invoice.invoiceInfo?.invoiceDate)}`,
    `*Customer:* ${invoice.customer?.name}`,
    ``,
    `*Items:*`,
    ...summary.rows
      .filter((r) => r.calc.hasActivity)
      .map(
        (r, i) =>
          `${i + 1}. ${r.descriptionEn}${r.descriptionAr ? ` (${r.descriptionAr})` : ''} — ${r.calc.qty} x ${formatMoney(r.calc.unitPrice)} = *${formatMoney(r.calc.total)} ${currency}*`
      ),
    ``,
    `*Grand Total:* ${formatMoney(summary.grandTotal)} ${currency}`,
    ...(summary.emiActive
      ? [
          `*EMI (${summary.emiProvider === 'tamara' ? 'Tamara' : 'Tabby'} ${summary.emiRate}%):* ${formatMoney(summary.emiAmount)} ${currency}`,
        ]
      : []),
    `*Amount Paid:* ${formatMoney(summary.amountPaid)} ${currency}`,
    `*Balance Due:* ${formatMoney(summary.balanceDue)} ${currency}`,
    ``,
    `Thank you for choosing Air Dream Travel & Tourism!`,
  ]
  return lines.join('\n')
}
