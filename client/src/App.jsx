import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  FileSpreadsheet,
  Printer,
  Edit3,
  PlusCircle,
  History,
  X,
  Trash2,
  Eye,
  Save,
  Copy,
  Check,
  Download,
  FileDown,
  FilePlus2,
  Users,
  BarChart3,
  LogOut,
  Home,
  Bell,
  Menu,
  User,
  Tag,
  Calculator,
  Receipt,
} from 'lucide-react'
import { AirDreamLogo } from './components/BrandArtwork'
import LoginPage from './components/LoginPage'
import OverviewDashboard from './components/OverviewDashboard'
import InvoiceForm from './components/InvoiceForm'
import InvoicePreview from './components/InvoicePreview'
import EmployeeDashboard from './components/EmployeeDashboard'
import CompanyDashboard from './components/CompanyDashboard'
import ProductsCommission from './components/ProductsCommission'
import CommissionCalculator from './components/CommissionCalculator'
import PaymentReceiptsSection from './components/PaymentReceiptsSection'
import { exportInvoiceElementToPdf } from './utils/pdfExport'
import {
  loadLocalProducts,
  saveLocalProducts,
} from './utils/products'
import {
  authenticateLocal,
  loadAuthSession,
  loadLocalUsers,
  saveAuthSession,
  saveLocalUsers,
} from './utils/auth'
import {
  buildWhatsAppShareText,
  collectEmployeeNames,
  computeEmployeeCommission,
  computeInvoiceSummary,
  createInitialInvoice,
  createSampleInvoice,
  DEFAULT_SUPPLIERS,
  formatMoney,
  getPaymentStatus,
  validateInvoice,
} from './utils/invoiceMath'

const STORAGE_KEY = 'air_dream_saved_invoices_v1'
const RECEIPTS_STORAGE_KEY = 'air_dream_receipts_v1'
const SUPPLIERS_STORAGE_KEY = 'air_dream_suppliers_v1'

function loadLocalSuppliers() {
  try {
    const raw = localStorage.getItem(SUPPLIERS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SUPPLIERS
  } catch {
    return DEFAULT_SUPPLIERS
  }
}

function saveLocalSuppliers(list) {
  try {
    localStorage.setItem(SUPPLIERS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage errors
  }
}

function loadLocalReceipts() {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveLocalReceipts(list) {
  try {
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors
  }
}

function makeBlankForSession(session) {
  const base = createInitialInvoice()
  if (session?.role === 'employee' && session?.name) {
    base.employee = { ...base.employee, name: session.name }
  }
  return base
}

export default function App() {
  const [session, setSession] = useState(loadAuthSession)
  const [users, setUsers] = useState(loadLocalUsers)
  const [products, setProducts] = useState(loadLocalProducts)
  const [suppliers, setSuppliers] = useState(loadLocalSuppliers)
  const [calculatorPreset, setCalculatorPreset] = useState(null)
  const [invoice, setInvoice] = useState(() => makeBlankForSession(loadAuthSession()))
  const [errors, setErrors] = useState({})
  const [activeSection, setActiveSection] = useState('dashboard') // 'dashboard' | 'generate' | 'products' | 'calculator' | 'employee' | 'company'
  const [viewMode, setViewMode] = useState('form') // 'form' | 'invoice'
  const [selectedEmployeeForDash, setSelectedEmployeeForDash] = useState('ALL')
  const [savedInvoices, setSavedInvoices] = useState([])
  const [receipts, setReceipts] = useState(loadLocalReceipts)
  const [showHistory, setShowHistory] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [apiOnline, setApiOnline] = useState(false)
  const [dbEngine, setDbEngine] = useState('local') // 'supabase' | 'sqlite' | 'local'
  const [dbError, setDbError] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pendingPdfInvoice, setPendingPdfInvoice] = useState(null)

  const invoicePreviewRef = useRef(null)
  const hiddenPdfRef = useRef(null)

  // Load saved invoices & employee directory from SQLite API or localStorage fallback
  useEffect(() => {
    let active = true
    async function loadInitialData() {
      try {
        const [invRes, empRes, prodRes, rcptRes, healthRes] = await Promise.all([
          fetch('/api/invoices'),
          fetch('/api/employees'),
          fetch('/api/products'),
          fetch('/api/receipts'),
          fetch('/api/health').catch(() => null),
        ])

        if (healthRes && healthRes.ok) {
          const healthData = await healthRes.json().catch(() => null)
          if (active && healthData?.database?.engine) {
            setApiOnline(true)
            setDbEngine(healthData.database.engine)
            setDbError(
              healthData.database.ready === false
                ? healthData.database.error || 'Database setup incomplete'
                : ''
            )
          }
        }

        if (invRes.ok) {
          const data = await invRes.json()
          let merged = Array.isArray(data) ? data : []

          try {
            const localRaw = localStorage.getItem(STORAGE_KEY)
            const localList = localRaw ? JSON.parse(localRaw) : []
            if (Array.isArray(localList) && localList.length > 0) {
              const serverIds = new Set(merged.map((i) => i.id))
              for (const localInv of localList) {
                if (localInv && localInv.id && !serverIds.has(localInv.id)) {
                  const syncRes = await fetch('/api/invoices', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(localInv),
                  })
                  if (syncRes.ok) {
                    const synced = await syncRes.json()
                    merged = [synced, ...merged]
                  }
                }
              }
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
          } catch {
            // Ignore localStorage sync errors
          }

          if (active) {
            setSavedInvoices(merged)
            setApiOnline(true)
          }
        }
        if (empRes.ok) {
          const empData = await empRes.json()
          if (active && Array.isArray(empData)) {
            setUsers((prev) => {
              const admins = prev.filter((u) => u.role === 'admin')
              const mergedEmployees = empData.map((e) => {
                const localMatch = prev.find(
                  (p) => p.id === e.id || p.username === e.username
                )
                return { ...e, password: localMatch?.password || 'emp123' }
              })
              return [...admins, ...mergedEmployees]
            })
          }
        }
        if (prodRes.ok) {
          const prodData = await prodRes.json()
          if (active && Array.isArray(prodData) && prodData.length > 0) {
            setProducts(prodData)
            saveLocalProducts(prodData)
          }
        }
        if (rcptRes.ok) {
          const rcptData = await rcptRes.json()
          if (active && Array.isArray(rcptData)) {
            setReceipts(rcptData)
            saveLocalReceipts(rcptData)
          }
        }
        if (invRes.ok) return
      } catch {
        // Fallback to localStorage when service backend is offline
      }

      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw && active) {
          setSavedInvoices(JSON.parse(raw))
        }
      } catch {
        // Ignore corrupt localStorage
      }
    }
    loadInitialData()
    return () => {
      active = false
    }
  }, [])

  const isAdmin = session?.role === 'admin'
  const lockedEmployeeName = session?.role === 'employee' ? session.name : ''

  const employeeAccounts = useMemo(
    () => users.filter((u) => u.role === 'employee'),
    [users]
  )

  const employeeNames = useMemo(
    () =>
      collectEmployeeNames(
        savedInvoices,
        employeeAccounts.map((e) => e.name)
      ),
    [savedInvoices, employeeAccounts]
  )

  const visibleInvoices = useMemo(() => {
    if (isAdmin) return savedInvoices
    if (!lockedEmployeeName) return []
    return savedInvoices.filter(
      (inv) =>
        (inv.employee?.name || '').trim().toLowerCase() ===
        lockedEmployeeName.toLowerCase()
    )
  }, [isAdmin, lockedEmployeeName, savedInvoices])

  const unpaidCount = useMemo(() => {
    return visibleInvoices.filter(
      (inv) => getPaymentStatus(computeInvoiceSummary(inv)) !== 'PAID'
    ).length
  }, [visibleInvoices])

  const handleLogin = async ({ role, identifier, password }) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, identifier, password }),
      })
      if (res.ok) {
        const userSession = await res.json()
        setApiOnline(true)
        setSession(userSession)
        saveAuthSession(userSession)
        setInvoice(makeBlankForSession(userSession))
        setActiveSection('dashboard')
        setViewMode('form')
        setErrors({})
        return { ok: true }
      }
      if (res.status === 401) {
        const errData = await res.json().catch(() => ({}))
        return { ok: false, error: errData.error || 'Invalid credentials' }
      }
    } catch {
      // Backend offline -> authenticate locally
    }

    const localSession = authenticateLocal(users, { role, identifier, password })
    if (!localSession) {
      return { ok: false, error: 'Invalid username or password' }
    }

    setSession(localSession)
    saveAuthSession(localSession)
    setInvoice(makeBlankForSession(localSession))
    setActiveSection('dashboard')
    setViewMode('form')
    setErrors({})
    return { ok: true }
  }

  const handleLogout = () => {
    setSession(null)
    saveAuthSession(null)
    setShowHistory(false)
    setMobileMenuOpen(false)
    setErrors({})
    setActiveSection('dashboard')
    setViewMode('form')
    setInvoice(createInitialInvoice())
  }

  const handleAddEmployee = async ({ name, username, password }) => {
    const cleanName = (name || '').trim()
    const cleanUser = (username || '').trim().toLowerCase()
    const cleanPass = (password || '').trim()
    if (!cleanName || !cleanUser || !cleanPass) {
      return { ok: false, error: 'Name, username, and password are required' }
    }

    const duplicate = users.some(
      (u) =>
        u.username.toLowerCase() === cleanUser ||
        u.name.toLowerCase() === cleanName.toLowerCase()
    )
    if (duplicate) {
      return { ok: false, error: 'Employee name or username already exists' }
    }

    let created = {
      id: `emp-${Date.now()}`,
      role: 'employee',
      name: cleanName,
      username: cleanUser,
      password: cleanPass,
    }

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          username: cleanUser,
          password: cleanPass,
        }),
      })
      if (res.ok) {
        const remote = await res.json()
        created = { ...remote, password: cleanPass }
      } else if (res.status === 409 || res.status === 400) {
        const err = await res.json().catch(() => ({}))
        return { ok: false, error: err.error || 'Could not add employee' }
      }
    } catch {
      // Offline fallback uses local created object
    }

    setUsers((prev) => {
      const next = [...prev, created]
      saveLocalUsers(next)
      return next
    })
    return { ok: true }
  }

  const handleDeleteEmployee = async (id) => {
    try {
      await fetch(`/api/employees/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    } catch {
      // Offline fallback
    }
    setUsers((prev) => {
      const next = prev.filter((u) => u.id !== id || u.role === 'admin')
      saveLocalUsers(next)
      return next
    })
  }

  const handleSaveProduct = async (productPayload) => {
    const cleanName = (productPayload?.nameEn || '').trim()
    if (!cleanName) {
      return { ok: false, error: 'Service name is required' }
    }

    let savedProd = {
      ...productPayload,
      id: productPayload.id || `prod-${Date.now()}`,
      nameEn: cleanName,
      updatedAt: new Date().toISOString(),
    }

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(savedProd),
      })
      if (res.ok) {
        savedProd = await res.json()
      } else if (res.status === 400) {
        const err = await res.json().catch(() => ({}))
        return { ok: false, error: err.error || 'Could not save product' }
      }
    } catch {
      // Offline fallback
    }

    setProducts((prev) => {
      const exists = prev.some((p) => p.id === savedProd.id)
      const next = exists
        ? prev.map((p) => (p.id === savedProd.id ? savedProd : p))
        : [...prev, savedProd]
      saveLocalProducts(next)
      return next
    })
    return { ok: true }
  }

  const handleDeleteProduct = async (id) => {
    try {
      await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    } catch {
      // Offline fallback
    }
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== id)
      saveLocalProducts(next)
      return next
    })
  }

  const handleUpdateSuppliers = (nextList) => {
    const arr =
      Array.isArray(nextList) && nextList.length > 0 ? nextList : DEFAULT_SUPPLIERS
    setSuppliers(arr)
    const cleaned = arr.map((s) => s.trim()).filter(Boolean)
    saveLocalSuppliers(cleaned.length > 0 ? cleaned : DEFAULT_SUPPLIERS)
  }

  const handleSaveReceipt = async (receiptPayload) => {
    let saved = {
      ...receiptPayload,
      id: receiptPayload.id || `rcpt-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }

    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saved),
      })
      if (res.ok) {
        saved = await res.json()
      } else if (res.status === 400) {
        const err = await res.json().catch(() => ({}))
        return { ok: false, error: err.error || 'Could not upload receipt' }
      }
    } catch {
      // Offline fallback uses local state
    }

    setReceipts((prev) => {
      const next = [saved, ...prev.filter((r) => r.id !== saved.id)]
      saveLocalReceipts(next)
      return next
    })
    return { ok: true, receipt: saved }
  }

  const handleDeleteReceipt = async (id) => {
    try {
      await fetch(`/api/receipts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    } catch {
      // Offline fallback
    }
    setReceipts((prev) => {
      const next = prev.filter((r) => r.id !== id)
      saveLocalReceipts(next)
      return next
    })
  }

  const handleUpdateInvoicePayment = async (targetInvoice, paidAdded) => {
    if (!targetInvoice) return
    const currentPaid = Number(targetInvoice.payment?.amountPaid || 0)
    const nextPaid = Math.max(0, currentPaid + Number(paidAdded || 0))
    const updated = {
      ...targetInvoice,
      payment: {
        ...(targetInvoice.payment || {}),
        amountPaid: nextPaid.toFixed(2),
      },
    }
    await saveInvoiceRecord(updated)
  }

  const handleCalculateProduct = (prod) => {
    setCalculatorPreset({ ...prod, _nonce: Date.now() })
    setActiveSection('calculator')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCreateInvoiceFromProduct = (prod) => {
    const nextInv = makeBlankForSession(session)
    nextInv.items = [
      {
        id: `row-${Date.now()}`,
        descriptionEn: prod.nameEn || '',
        descriptionAr: prod.nameAr || '',
        arManual: Boolean(prod.nameAr),
        qty: '1',
        unitPrice: prod.defaultPrice > 0 ? String(prod.defaultPrice) : '',
        discount: '0',
        vatRate: '5',
      },
    ]
    if (prod.commissionMode === 'fixed') {
      nextInv.employee = {
        ...nextInv.employee,
        commissionType: 'fixed',
        commissionValue: String(prod.commissionValue ?? 0),
      }
    } else if (prod.commissionMode === 'percent') {
      nextInv.employee = {
        ...nextInv.employee,
        commissionType: 'percent_excl_vat',
        commissionValue: String(prod.commissionValue ?? 5),
      }
    }
    setInvoice(nextInv)
    setErrors({})
    setActiveSection('generate')
    setViewMode('form')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleApplyDealToInvoice = (deal) => {
    const nextInv = makeBlankForSession(session)
    nextInv.items = [
      {
        id: `row-${Date.now()}`,
        descriptionEn: deal.nameEn || 'Travel Package',
        descriptionAr: deal.nameAr || 'باقة سفر',
        arManual: Boolean(deal.nameAr),
        qty: '1',
        unitPrice: deal.sellingPrice > 0 ? String(deal.sellingPrice) : '',
        discount: '0',
        vatRate: '5',
      },
    ]
    nextInv.employee = {
      ...nextInv.employee,
      commissionType: 'fixed',
      commissionValue: String(deal.agentCommission ?? 0),
    }
    setInvoice(nextInv)
    setErrors({})
    setActiveSection('generate')
    setViewMode('form')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const persistLocal = (list) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    } catch {
      // Ignore storage quota errors
    }
  }

  const saveInvoiceRecord = async (recordToSave) => {
    const normalizedRecord = lockedEmployeeName
      ? {
          ...recordToSave,
          employee: {
            ...(recordToSave.employee || {}),
            name: lockedEmployeeName,
          },
        }
      : recordToSave

    const summary = computeInvoiceSummary(normalizedRecord)
    const comm = computeEmployeeCommission(normalizedRecord, summary)
    const entry = {
      ...normalizedRecord,
      id: normalizedRecord.id || `inv-${Date.now()}`,
      grandTotal: summary.grandTotal,
      commissionAmount: comm.commissionAmount,
      updatedAt: new Date().toISOString(),
    }

    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      })
      if (res.ok) {
        const saved = await res.json()
        setApiOnline(true)
        setSavedInvoices((prev) => {
          const next = [saved, ...prev.filter((i) => i.id !== saved.id)]
          persistLocal(next)
          return next
        })
        setInvoice(saved)
        return saved
      }
    } catch {
      // Fallback to localStorage
    }

    setSavedInvoices((prev) => {
      const next = [entry, ...prev.filter((i) => i.id !== entry.id)]
      persistLocal(next)
      return next
    })
    setInvoice(entry)
    return entry
  }

  const handleGenerateInvoice = async () => {
    const candidate = lockedEmployeeName
      ? {
          ...invoice,
          employee: { ...(invoice.employee || {}), name: lockedEmployeeName },
        }
      : invoice

    const validationErrors = validateInvoice(candidate)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      setActiveSection('generate')
      setViewMode('form')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    await saveInvoiceRecord(candidate)
    setActiveSection('generate')
    setViewMode('invoice')
    setSaveNotice('Customer invoice generated and saved.')
    setTimeout(() => setSaveNotice(''), 3500)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveDraft = async () => {
    await saveInvoiceRecord(invoice)
    setSaveNotice('Invoice saved to history.')
    setTimeout(() => setSaveNotice(''), 3000)
  }

  const handleFillSample = () => {
    const sample = createSampleInvoice()
    if (lockedEmployeeName) {
      sample.employee = { ...sample.employee, name: lockedEmployeeName }
    }
    setInvoice(sample)
    setErrors({})
  }

  const handleReset = () => {
    setInvoice(makeBlankForSession(session))
    setErrors({})
  }

  const handleNewInvoice = () => {
    setInvoice(makeBlankForSession(session))
    setErrors({})
    setActiveSection('generate')
    setViewMode('form')
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeleteSaved = async (id) => {
    try {
      await fetch(`/api/invoices/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
    } catch {
      // Ignore if backend is offline
    }
    setSavedInvoices((prev) => {
      const next = prev.filter((item) => item.id !== id)
      persistLocal(next)
      return next
    })
  }

  const handleOpenSaved = (savedItem, mode = 'invoice') => {
    setInvoice({
      ...savedItem,
      employee: savedItem.employee || {
        name: lockedEmployeeName || '',
        commissionType: 'percent_excl_vat',
        commissionValue: '5',
      },
    })
    setErrors({})
    setActiveSection('generate')
    setViewMode(mode)
    setShowHistory(false)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCopySummary = async () => {
    const summary = computeInvoiceSummary(invoice)
    const text = buildWhatsAppShareText(invoice, summary)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 2500)
    } catch {
      // Clipboard fallback ignored if blocked
    }
  }

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(invoice, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${invoice.invoiceInfo?.invoiceNo || 'invoice'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPdf = async (targetInv = invoice) => {
    if (pdfBusy) return
    const safeNo = (targetInv?.invoiceInfo?.invoiceNo || 'Invoice').replace(
      /[^a-zA-Z0-9_-]+/g,
      '-'
    )
    const filename = `Tax-Invoice-${safeNo}.pdf`
    setPdfBusy(true)

    try {
      const isVisibleSheet =
        activeSection === 'generate' &&
        viewMode === 'invoice' &&
        invoicePreviewRef.current &&
        targetInv?.id === invoice?.id

      if (isVisibleSheet) {
        await exportInvoiceElementToPdf(invoicePreviewRef.current, filename)
        setSaveNotice(`Downloaded ${filename}`)
        setTimeout(() => setSaveNotice(''), 3000)
      } else {
        setPendingPdfInvoice(targetInv)
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
        await new Promise((resolve) => setTimeout(resolve, 120))
        if (hiddenPdfRef.current) {
          await exportInvoiceElementToPdf(hiddenPdfRef.current, filename)
          setSaveNotice(`Downloaded ${filename}`)
          setTimeout(() => setSaveNotice(''), 3000)
        }
      }
    } finally {
      setPendingPdfInvoice(null)
      setPdfBusy(false)
    }
  }

  const navigateTo = (section) => {
    setActiveSection(section)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!session) {
    return (
      <LoginPage employeeOptions={employeeAccounts} onLogin={handleLogin} />
    )
  }

  const activeSummary = computeInvoiceSummary(invoice)
  const paymentStatus = getPaymentStatus(activeSummary)
  const statusStyles = {
    PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'PARTIALLY PAID': 'bg-amber-100 text-amber-800 border-amber-200',
    UNPAID: 'bg-rose-100 text-rose-800 border-rose-200',
    DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'generate', label: 'Generate Invoice', icon: FilePlus2 },
    { id: 'products', label: 'Products & Commission', icon: Tag },
    { id: 'calculator', label: 'Commission Calculator', icon: Calculator },
    {
      id: 'receipts',
      label: 'Payment Receipts',
      icon: Receipt,
      badge: receipts.length > 0 ? receipts.length : null,
    },
    {
      id: 'employee',
      label: isAdmin ? 'Employee Dashboard' : 'My Commissions',
      icon: Users,
    },
    ...(isAdmin
      ? [{ id: 'company', label: 'Company Dashboard', icon: BarChart3 }]
      : []),
  ]

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#07254e] text-white select-none">
      <div>
        {/* Sidebar Brand Header */}
        <div className="px-4 pt-5 pb-4 flex flex-col items-center text-center border-b border-white/10">
          <div className="w-full rounded-2xl bg-white px-4 py-2.5 shadow-md flex items-center justify-center transition-transform duration-300 hover:scale-[1.02]">
            <AirDreamLogo compact />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3.5 py-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0ea5e9] to-[#0284c7] text-white shadow-md translate-x-0.5'
                    : 'text-sky-100/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-[#0ea5e9] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => {
              setShowHistory(true)
              setMobileMenuOpen(false)
            }}
            className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-sky-100/85 hover:bg-white/10 hover:text-white transition-all duration-200 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <History className="w-4 h-4 flex-shrink-0" />
              <span>Saved Invoices</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#0ea5e9] text-[10px] font-extrabold text-white">
              {visibleInvoices.length}
            </span>
          </button>
        </nav>
      </div>

      {/* Bottom Burj Khalifa "Fly Dream Earn More..." Artwork from admindashboard.jpeg */}
      <div className="relative overflow-hidden mt-auto">
        <img
          src="/sidebar-skyline.png"
          alt="Fly Dream Earn More"
          className="w-full h-auto block object-cover transition-transform duration-700 hover:scale-105"
        />
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f3f7fc] flex">
      {/* Desktop Fixed Sidebar (Hidden on Print) */}
      <aside className="no-print hidden lg:block w-64 flex-shrink-0 sticky top-0 h-screen shadow-xl z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 text-white z-20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Right Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Welcome Header Bar (Hidden on Print) */}
        <header className="no-print bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 bg-slate-50 text-[#07254e] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#38bdf8] to-[#0284c7] flex items-center justify-center text-white shadow-sm flex-shrink-0">
                <User className="w-6 h-6" />
              </div>

              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-extrabold text-[#07254e] truncate">
                  Welcome, {session.name}!{' '}
                  <span className="animate-wave-hand" aria-hidden="true">
                    👋
                  </span>
                </h1>
                <p className="text-xs font-medium text-slate-500 truncate">
                  {isAdmin
                    ? 'Air Dream Admin Dashboard'
                    : 'Air Dream Sales Agent Dashboard'}{' '}
                  &bull;{' '}
                  {!apiOnline
                    ? 'Local Mode'
                    : dbEngine === 'supabase'
                      ? dbError
                        ? 'Supabase Setup Pending'
                        : 'Supabase Connected'
                      : 'SQLite Synced'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeSection === 'generate' && (
                <div className="hidden md:flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setViewMode('form')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === 'form'
                        ? 'bg-[#07254e] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1. Invoice Form
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateInvoice}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === 'invoice'
                        ? 'bg-[#07254e] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    2. Customer Invoice
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowHistory(true)}
                title="Recent & Unpaid Invoices"
                className="relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unpaidCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                    {unpaidCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-500 text-rose-700 hover:text-white px-3.5 py-2 text-xs font-extrabold transition cursor-pointer shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Panel Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {dbError && (
            <div className="no-print mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900 flex items-center justify-between gap-3 animate-fade-up">
              <span>
                Supabase connection note: {dbError}. Make sure{' '}
                <strong>service/supabase-schema.sql</strong> is executed in Supabase SQL Editor.
              </span>
              <button
                type="button"
                onClick={() => setDbError('')}
                className="text-amber-700 hover:text-amber-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {saveNotice && (
            <div className="no-print mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center justify-between animate-fade-up">
              <span>{saveNotice}</span>
              <button
                type="button"
                onClick={() => setSaveNotice('')}
                className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <OverviewDashboard
              session={session}
              isAdmin={isAdmin}
              invoices={visibleInvoices}
              allInvoices={savedInvoices}
              employeeNames={employeeNames}
              receiptsCount={receipts.length}
              onNavigate={navigateTo}
              onInspectEmployee={(empName) => {
                if (isAdmin) {
                  setSelectedEmployeeForDash(empName)
                }
                setActiveSection('employee')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              onNewInvoice={handleNewInvoice}
              onViewInvoice={(inv) => handleOpenSaved(inv, 'invoice')}
              onOpenSavedDrawer={() => setShowHistory(true)}
            />
          )}

          {activeSection === 'generate' &&
            (viewMode === 'form' ? (
              <div className="animate-fade-up">
                <InvoiceForm
                  invoice={invoice}
                  errors={errors}
                  employeeNames={employeeNames}
                  suppliers={suppliers}
                  savedInvoices={visibleInvoices}
                  isAdmin={isAdmin}
                  onUpdateSuppliers={handleUpdateSuppliers}
                  onLoadInvoice={(found) => handleOpenSaved(found, 'form')}
                  lockedEmployeeName={lockedEmployeeName}
                  onChange={(updater) => {
                    setInvoice((prev) =>
                      typeof updater === 'function' ? updater(prev) : updater
                    )
                    if (Object.keys(errors).length > 0) setErrors({})
                  }}
                  onFillSample={handleFillSample}
                  onReset={handleReset}
                  onGenerateInvoice={handleGenerateInvoice}
                />
              </div>
            ) : (
              <div className="space-y-5 animate-fade-up">
                {/* Customer Invoice Toolbar & Download Section (Hidden during print) */}
                <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="w-5 h-5 text-[#0284c7]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm sm:text-base font-extrabold text-[#0c1e3e]">
                            Customer Tax Invoice Ready
                          </h2>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusStyles[paymentStatus]}`}
                          >
                            {paymentStatus}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Invoice #{invoice.invoiceInfo.invoiceNo} &bull; TRN{' '}
                          {invoice.company.trn} &bull;{' '}
                          <span className="font-semibold text-slate-700">
                            {invoice.customer.name}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewMode('form')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                        Edit Form
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDraft}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={handleNewInvoice}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        New
                      </button>
                    </div>
                  </div>

                  {/* Invoice Download & Share Bar */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-bold text-slate-600 flex items-center gap-2">
                      <FileDown className="w-4 h-4 text-[#0284c7]" />
                      <span>Invoice Download Section (1-Page A4 PDF &amp; Print)</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={pdfBusy}
                        onClick={() => handleDownloadPdf(invoice)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer disabled:opacity-60"
                      >
                        <FileDown className="w-4 h-4" />
                        {pdfBusy ? 'Generating PDF...' : 'Download PDF'}
                      </button>

                      <button
                        type="button"
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#07254e] hover:bg-[#0c356e] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                      >
                        <Printer className="w-4 h-4 text-sky-300" />
                        Print (1 Page)
                      </button>

                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition cursor-pointer"
                      >
                        {copiedSummary ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        {copiedSummary ? 'Copied Summary!' : 'Copy WhatsApp'}
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadJson}
                        title="Download Invoice JSON"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        JSON
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rendered Bilingual Tax Invoice */}
                <InvoicePreview invoice={invoice} sheetRef={invoicePreviewRef} />
              </div>
            ))}

          {activeSection === 'products' && (
            <div className="animate-fade-up">
              <ProductsCommission
                products={products}
                isAdmin={isAdmin}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onCalculateProduct={handleCalculateProduct}
                onCreateInvoiceFromProduct={handleCreateInvoiceFromProduct}
              />
            </div>
          )}

          {activeSection === 'calculator' && (
            <div className="animate-fade-up">
              <CommissionCalculator
                products={products}
                initialProduct={calculatorPreset}
                onApplyToInvoice={handleApplyDealToInvoice}
              />
            </div>
          )}

          {activeSection === 'receipts' && (
            <div className="animate-fade-up">
              <PaymentReceiptsSection
                receipts={receipts}
                invoices={visibleInvoices}
                session={session}
                isAdmin={isAdmin}
                onSaveReceipt={handleSaveReceipt}
                onUpdateInvoicePayment={handleUpdateInvoicePayment}
                onDeleteReceipt={handleDeleteReceipt}
              />
            </div>
          )}

          {activeSection === 'employee' && (
            <div className="animate-fade-up">
              <EmployeeDashboard
                invoices={visibleInvoices}
                employeeNames={employeeNames}
                initialSelectedEmployee={selectedEmployeeForDash}
                lockedEmployeeName={lockedEmployeeName}
                isAdmin={isAdmin}
                employeeAccounts={employeeAccounts}
                onAddEmployee={handleAddEmployee}
                onDeleteEmployee={handleDeleteEmployee}
                onViewInvoice={(inv) => handleOpenSaved(inv, 'invoice')}
                onEditInvoice={(inv) => handleOpenSaved(inv, 'form')}
                onDownloadPdf={(inv) => handleDownloadPdf(inv)}
              />
            </div>
          )}

          {activeSection === 'company' && isAdmin && (
            <div className="animate-fade-up">
              <CompanyDashboard
                invoices={savedInvoices}
                onInspectEmployee={(empName) => {
                  setSelectedEmployeeForDash(empName)
                  setActiveSection('employee')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </div>
          )}
        </main>
      </div>

      {/* Saved Invoices Drawer */}
      {showHistory && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="bg-[#07254e] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <History className="w-5 h-5 text-sky-300" />
                <span>
                  {isAdmin ? 'All Saved Customer Invoices' : 'My Saved Invoices'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {visibleInvoices.length === 0 ? (
                <div className="text-center py-14 text-slate-500 text-sm">
                  No invoices saved yet. Fill out the form and click{' '}
                  <span className="font-bold text-slate-700">
                    Generate &amp; Show Customer Invoice
                  </span>
                  .
                </div>
              ) : (
                visibleInvoices.map((item) => {
                  const sum = computeInvoiceSummary(item)
                  const comm = computeEmployeeCommission(item, sum)
                  const currency = item.invoiceInfo?.currency || 'AED'
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 p-3.5 hover:border-sky-300 transition bg-slate-50/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#0284c7]">
                            {item.invoiceInfo?.invoiceNo || 'No Invoice #'}
                          </p>
                          <p className="font-bold text-sm text-[#0c1e3e]">
                            {item.customer?.name || 'Unnamed Customer'}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Date: {item.invoiceInfo?.invoiceDate || '—'} &bull; Staff:{' '}
                            <span className="font-semibold text-slate-700">
                              {comm.employeeName}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-sm text-[#0c1e3e] tabular-nums">
                            {formatMoney(sum.grandTotal)} {currency}
                          </p>
                          {comm.isAssigned && (
                            <p className="text-[11px] font-bold text-emerald-700 tabular-nums">
                              Comm: {formatMoney(comm.commissionAmount)} {currency}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenSaved(item, 'form')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusy}
                          onClick={() => handleDownloadPdf(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-[#0284c7] cursor-pointer disabled:opacity-60"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenSaved(item, 'invoice')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#07254e] hover:bg-[#0c356e] text-xs font-semibold text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSaved(item.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete saved invoice"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offscreen Invoice Renderer for One-Click PDF Download from Drawer / Dashboard */}
      {pendingPdfInvoice && (
        <div
          aria-hidden="true"
          className="no-print fixed -left-[9999px] top-0 w-[880px] pointer-events-none opacity-0"
        >
          <InvoicePreview invoice={pendingPdfInvoice} sheetRef={hiddenPdfRef} />
        </div>
      )}
    </div>
  )
}
