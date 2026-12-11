import React, { useEffect, useMemo, useState } from 'react'
import {
  FileSpreadsheet,
  Printer,
  Edit3,
  PlusCircle,
  History,
  X,
  Trash2,
  Eye,
  Plane,
  Save,
  Copy,
  Check,
  Download,
  FilePlus2,
  Users,
  BarChart3,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import LoginPage from './components/LoginPage'
import InvoiceForm from './components/InvoiceForm'
import InvoicePreview from './components/InvoicePreview'
import EmployeeDashboard from './components/EmployeeDashboard'
import CompanyDashboard from './components/CompanyDashboard'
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
  computeEmployeeStats,
  computeInvoiceSummary,
  createInitialInvoice,
  createSampleInvoice,
  formatMoney,
  getPaymentStatus,
  validateInvoice,
} from './utils/invoiceMath'

const STORAGE_KEY = 'air_dream_saved_invoices_v1'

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
  const [invoice, setInvoice] = useState(() => makeBlankForSession(loadAuthSession()))
  const [errors, setErrors] = useState({})
  const [activeSection, setActiveSection] = useState('generate') // 'generate' | 'employee' | 'company'
  const [viewMode, setViewMode] = useState('form') // 'form' | 'invoice'
  const [selectedEmployeeForDash, setSelectedEmployeeForDash] = useState('ALL')
  const [savedInvoices, setSavedInvoices] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [apiOnline, setApiOnline] = useState(false)

  // Load saved invoices & employee directory from service API or localStorage fallback
  useEffect(() => {
    let active = true
    async function loadInitialData() {
      try {
        const [invRes, empRes] = await Promise.all([
          fetch('/api/invoices'),
          fetch('/api/employees'),
        ])

        if (invRes.ok) {
          const data = await invRes.json()
          let merged = Array.isArray(data) ? data : []

          // Sync any locally-created offline invoices into SQLite database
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
                const localMatch = prev.find((p) => p.id === e.id || p.username === e.username)
                return { ...e, password: localMatch?.password || 'emp123' }
              })
              return [...admins, ...mergedEmployees]
            })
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

  // Invoices visible in Saved drawer & personal stats (Admin sees all; Employee sees own)
  const visibleInvoices = useMemo(() => {
    if (isAdmin) return savedInvoices
    if (!lockedEmployeeName) return []
    return savedInvoices.filter(
      (inv) =>
        (inv.employee?.name || '').trim().toLowerCase() ===
        lockedEmployeeName.toLowerCase()
    )
  }, [isAdmin, lockedEmployeeName, savedInvoices])

  const dashboardOverview = useMemo(() => {
    const empStats = computeEmployeeStats(visibleInvoices)
    let totalRevenueExclVat = 0
    let totalCommission = 0
    for (const inv of visibleInvoices) {
      const sum = computeInvoiceSummary(inv)
      const comm = computeEmployeeCommission(inv, sum)
      totalRevenueExclVat += sum.totalExclVat
      totalCommission += comm.commissionAmount
    }
    return {
      activeEmployees: empStats.filter((e) => e.isAssigned).length,
      totalRevenueExclVat,
      totalCommission,
    }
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
        setActiveSection('generate')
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
    setActiveSection('generate')
    setViewMode('form')
    setErrors({})
    return { ok: true }
  }

  const handleLogout = () => {
    setSession(null)
    saveAuthSession(null)
    setShowHistory(false)
    setErrors({})
    setActiveSection('generate')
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

  // Gate the app behind the 2-portal LoginPage when not signed in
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

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top App Navbar (Hidden during print) */}
      <header className="no-print sticky top-0 z-30 bg-[#0c2d57] text-white shadow-md border-b border-sky-400/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0ea5e9] flex items-center justify-center shadow-sm">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight">
                Air Dream Travel &amp; Tourism
              </h1>
              <p className="text-[11px] text-sky-200 font-medium">
                Accounts, Tax Invoice &amp; Commission Portal{' '}
                {apiOnline ? '• Connected to Service' : '• Local Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeSection === 'generate' && (
              <div className="hidden lg:flex bg-[#071d3a] p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('form')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'form'
                      ? 'bg-[#0ea5e9] text-white shadow-sm'
                      : 'text-sky-100 hover:text-white'
                  }`}
                >
                  1. Invoice Form
                </button>
                <button
                  type="button"
                  onClick={handleGenerateInvoice}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'invoice'
                      ? 'bg-[#0ea5e9] text-white shadow-sm'
                      : 'text-sky-100 hover:text-white'
                  }`}
                >
                  2. Customer Invoice
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition cursor-pointer"
            >
              <History className="w-4 h-4 text-sky-300" />
              <span className="hidden sm:inline">Saved</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#0ea5e9] text-[10px]">
                {visibleInvoices.length}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold">
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-amber-300" />
              ) : (
                <UserCheck className="w-4 h-4 text-sky-300" />
              )}
              <span>{isAdmin ? 'Admin' : session.name}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {/* Section Cards Navigation Hub (Hidden during print) */}
        <section
          className={`no-print grid grid-cols-1 ${
            isAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'
          } gap-4 mb-6`}
        >
          <SectionCard
            active={activeSection === 'generate'}
            icon={<FilePlus2 className="w-6 h-6" />}
            title="Generate Invoice"
            subtitle="Create bilingual Tax Invoice, auto-Arabic & track commission"
            badge={
              activeSection === 'generate'
                ? viewMode === 'invoice'
                  ? 'Viewing Customer Invoice'
                  : 'Form Active'
                : 'Open Invoice Form'
            }
            onClick={() => setActiveSection('generate')}
          />

          <SectionCard
            active={activeSection === 'employee'}
            icon={<Users className="w-6 h-6" />}
            title={isAdmin ? 'Employee Dashboard' : 'My Commission Dashboard'}
            subtitle={
              isAdmin
                ? 'Select employee & date-to-date filter to see invoices & earned commission'
                : `View your invoices & earned commission (${session.name}) by date range`
            }
            badge={
              isAdmin
                ? `${dashboardOverview.activeEmployees} Staff • ${formatMoney(dashboardOverview.totalCommission)} AED`
                : `${visibleInvoices.length} Invoices • ${formatMoney(dashboardOverview.totalCommission)} AED`
            }
            onClick={() => setActiveSection('employee')}
          />

          {isAdmin && (
            <SectionCard
              active={activeSection === 'company'}
              icon={<BarChart3 className="w-6 h-6" />}
              title="Company Dashboard"
              subtitle="Monthly & yearly earnings, VAT collected & employee commission earners"
              badge={`${savedInvoices.length} Invoices • ${formatMoney(dashboardOverview.totalRevenueExclVat)} AED`}
              onClick={() => setActiveSection('company')}
            />
          )}
        </section>

        {saveNotice && (
          <div className="no-print mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center justify-between">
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

        {activeSection === 'generate' &&
          (viewMode === 'form' ? (
            <InvoiceForm
              invoice={invoice}
              errors={errors}
              employeeNames={employeeNames}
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
          ) : (
            <div className="space-y-5">
              {/* Customer Invoice Toolbar (Hidden during print) */}
              <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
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
                      Invoice #{invoice.invoiceInfo.invoiceNo} • TRN{' '}
                      {invoice.company.trn} •{' '}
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
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedSummary ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    {copiedSummary ? 'Copied Summary!' : 'Copy WhatsApp Text'}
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
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c2d57] hover:bg-[#092244] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-sky-300" />
                    Print / Save PDF
                  </button>
                </div>
              </div>

              {/* Rendered Bilingual Tax Invoice */}
              <InvoicePreview invoice={invoice} />
            </div>
          ))}

        {activeSection === 'employee' && (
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
          />
        )}

        {activeSection === 'company' && isAdmin && (
          <CompanyDashboard
            invoices={savedInvoices}
            onInspectEmployee={(empName) => {
              setSelectedEmployeeForDash(empName)
              setActiveSection('employee')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}
      </main>

      {/* Saved Invoices Drawer */}
      {showHistory && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="bg-[#0c2d57] text-white px-5 py-4 flex items-center justify-between">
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
                            Date: {item.invoiceInfo?.invoiceDate || '—'} • Staff:{' '}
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
                          onClick={() => handleOpenSaved(item, 'invoice')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0c2d57] hover:bg-[#092244] text-xs font-semibold text-white cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Invoice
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
    </div>
  )
}

function SectionCard({ active, icon, title, subtitle, badge, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
        active
          ? 'bg-gradient-to-br from-[#0c2d57] to-[#0e3a70] text-white border-[#0c2d57] shadow-lg ring-2 ring-[#0ea5e9]/40'
          : 'bg-white text-[#0c1e3e] border-slate-200 hover:border-[#0ea5e9] hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
            active
              ? 'bg-[#0ea5e9] text-white shadow-sm'
              : 'bg-sky-50 text-[#0284c7] border border-sky-100'
          }`}
        >
          {icon}
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
            active
              ? 'bg-white/15 text-sky-100'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {badge}
        </span>
      </div>

      <div>
        <h2 className="text-base font-extrabold tracking-tight">{title}</h2>
        <p
          className={`text-xs mt-1 leading-relaxed ${
            active ? 'text-sky-100/90' : 'text-slate-500'
          }`}
        >
          {subtitle}
        </p>
      </div>
    </button>
  )
}
