export const DEFAULT_COMPANY = {
  nameEn: 'Air Dream Travel & Tourism L.L.C-FZ',
  nameAr: 'اير دريم للسفريات والسياحة ش.ذ.م.م - م.ح',
  address: 'Al Rigga Road, Deira, Dubai, UAE',
  phones: '+971 55 265 1733 | +971 58 833 8927',
  email: 'airdreamtraveltourism@gmail.com',
  website: 'airdreamtraveltourism.com',
  trn: '',
}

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
  const now = new Date()
  const yy = String(now.getFullYear()).slice(-2)
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const rand = String(Math.floor(100 + Math.random() * 900))
  return `ADT-${yy}${mm}-${rand}`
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
      showDigitalStamp: false,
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
  let grandTotal = 0

  for (const row of rows) {
    subtotal += row.calc.gross
    totalDiscount += row.calc.discount
    totalExclVat += row.calc.taxableAmount
    totalVat += row.calc.vatAmount
    grandTotal += row.calc.total
  }

  const amountPaid = Math.max(0, toNumber(invoice.payment?.amountPaid))
  const balanceDue = grandTotal - amountPaid

  return {
    rows,
    subtotal,
    totalDiscount,
    totalExclVat,
    totalVat,
    grandTotal,
    amountPaid,
    balanceDue,
  }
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
    `*Amount Paid:* ${formatMoney(summary.amountPaid)} ${currency}`,
    `*Balance Due:* ${formatMoney(summary.balanceDue)} ${currency}`,
    ``,
    `Thank you for choosing Air Dream Travel & Tourism!`,
  ]
  return lines.join('\n')
}
