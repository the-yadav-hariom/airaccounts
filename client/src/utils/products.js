export const PRODUCTS_STORAGE_KEY = 'air_dream_products_v1'

export const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    nameEn: 'Umrah by Bus',
    nameAr: 'عمرة بالحافلة',
    category: 'umrah',
    commissionMode: 'fixed', // 'fixed' | 'custom' | 'percent'
    commissionValue: 25,
    defaultPrice: 1090,
    defaultCost: 1040,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'prod-2',
    nameEn: 'Umrah by Air',
    nameAr: 'عمرة جواً',
    category: 'umrah',
    commissionMode: 'fixed',
    commissionValue: 60,
    defaultPrice: 3200,
    defaultCost: 2950,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'prod-3',
    nameEn: 'Desert Safari',
    nameAr: 'سفاري الصحراء',
    category: 'safari',
    commissionMode: 'fixed',
    commissionValue: 15,
    defaultPrice: 150,
    defaultCost: 110,
    active: true,
    sortOrder: 3,
  },
  {
    id: 'prod-4',
    nameEn: 'Marina Cruise',
    nameAr: 'رحلة بحرية في مارينا',
    category: 'cruise',
    commissionMode: 'fixed',
    commissionValue: 10,
    defaultPrice: 120,
    defaultCost: 90,
    active: true,
    sortOrder: 4,
  },
  {
    id: 'prod-5',
    nameEn: 'Abu Dhabi City Tour',
    nameAr: 'جولة في مدينة أبوظبي',
    category: 'tour',
    commissionMode: 'fixed',
    commissionValue: 15,
    defaultPrice: 220,
    defaultCost: 175,
    active: true,
    sortOrder: 5,
  },
  {
    id: 'prod-6',
    nameEn: 'Baku Tour',
    nameAr: 'جولة باكو',
    category: 'tour',
    commissionMode: 'fixed',
    commissionValue: 100,
    defaultPrice: 2450,
    defaultCost: 2150,
    active: true,
    sortOrder: 6,
  },
  {
    id: 'prod-7',
    nameEn: 'Airline Tickets',
    nameAr: 'تذاكر الطيران',
    category: 'ticket',
    commissionMode: 'custom',
    commissionValue: 0,
    defaultPrice: 0,
    defaultCost: 0,
    active: true,
    sortOrder: 7,
  },
  {
    id: 'prod-8',
    nameEn: 'Visa Assistance',
    nameAr: 'مساعدة التأشيرات',
    category: 'visa',
    commissionMode: 'custom',
    commissionValue: 0,
    defaultPrice: 0,
    defaultCost: 0,
    active: true,
    sortOrder: 8,
  },
  {
    id: 'prod-9',
    nameEn: 'Hotel Booking',
    nameAr: 'حجز فندقي',
    category: 'hotel',
    commissionMode: 'custom',
    commissionValue: 0,
    defaultPrice: 0,
    defaultCost: 0,
    active: true,
    sortOrder: 9,
  },
]

export function loadLocalProducts() {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PRODUCTS
}

export function saveLocalProducts(products) {
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products))
  } catch {
    // Ignore storage errors
  }
}

export function formatProductCommissionLabel(product) {
  if (!product) return 'Custom'
  if (product.commissionMode === 'custom') return 'Custom'
  if (product.commissionMode === 'percent') return `${product.commissionValue}%`
  return `AED ${Number(product.commissionValue || 0)}`
}

export function calculateCommissionDeal({
  sellingPrice,
  supplierCost,
  agentCommission,
  includeVat = false,
  vatRate = 5,
  emiRate = 0,
}) {
  const sell = Math.max(0, Number(sellingPrice) || 0)
  const cost = Math.max(0, Number(supplierCost) || 0)
  const comm = Math.max(0, Number(agentCommission) || 0)

  const grossProfit = sell - cost
  const companyRemainingProfit = grossProfit - comm
  const vatAmount = includeVat ? sell * ((Number(vatRate) || 0) / 100) : 0
  const emiAmount = emiRate > 0 ? (sell + vatAmount) * ((Number(emiRate) || 0) / 100) : 0
  const customerPayable = sell + vatAmount + emiAmount

  return {
    sellingPrice: sell,
    supplierCost: cost,
    agentCommission: comm,
    grossProfit,
    companyRemainingProfit,
    vatAmount,
    emiAmount,
    customerPayable,
    isLoss: companyRemainingProfit < 0,
  }
}
