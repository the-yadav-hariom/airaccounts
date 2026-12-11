import React, { useEffect, useState } from 'react'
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
} from 'lucide-react'
import InvoiceForm from './components/InvoiceForm'
import InvoicePreview from './components/InvoicePreview'
import {
  buildWhatsAppShareText,
  createInitialInvoice,
  createSampleInvoice,
  computeInvoiceSummary,
  formatMoney,
  getPaymentStatus,
  validateInvoice,
} from './utils/invoiceMath'

const STORAGE_KEY = 'air_dream_saved_invoices_v1'

export default function App() {
  const [invoice, setInvoice] = useState(createInitialInvoice)
  const [errors, setErrors] = useState({})
  const [viewMode, setViewMode] = useState('form') // 'form' | 'invoice'
  const [savedInvoices, setSavedInvoices] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [apiOnline, setApiOnline] = useState(false)

  // Load saved invoices from service API or localStorage fallback
  useEffect(() => {
    let active = true
    async function loadInvoices() {
      try {
        const res = await fetch('/api/invoices')
        if (res.ok) {
          const data = await res.json()
          if (active && Array.isArray(data)) {
            setSavedInvoices(data)
            setApiOnline(true)
            return
          }
        }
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
    loadInvoices()
    return () => {
      active = false
    }
  }, [])

  const persistLocal = (list) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    } catch {
      // Ignore storage quota errors
    }
  }

  const saveInvoiceRecord = async (recordToSave) => {
    const summary = computeInvoiceSummary(recordToSave)
    const entry = {
      ...recordToSave,
      id: recordToSave.id || `inv-${Date.now()}`,
      grandTotal: summary.grandTotal,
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
    const validationErrors = validateInvoice(invoice)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    await saveInvoiceRecord(invoice)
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
    setInvoice(createSampleInvoice())
    setErrors({})
  }

  const handleReset = () => {
    setInvoice(createInitialInvoice())
    setErrors({})
  }

  const handleNewInvoice = () => {
    setInvoice(createInitialInvoice())
    setErrors({})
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
    setInvoice(savedItem)
    setErrors({})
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
                Tax Invoice Generator{' '}
                {apiOnline ? '• Connected to Service' : '• Local Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex bg-[#071d3a] p-1 rounded-xl border border-white/10">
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

            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition cursor-pointer"
            >
              <History className="w-4 h-4 text-sky-300" />
              <span className="hidden sm:inline">Saved</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#0ea5e9] text-[10px]">
                {savedInvoices.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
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

        {viewMode === 'form' ? (
          <InvoiceForm
            invoice={invoice}
            errors={errors}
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
        )}
      </main>

      {/* Saved Invoices Drawer */}
      {showHistory && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="bg-[#0c2d57] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <History className="w-5 h-5 text-sky-300" />
                <span>Saved Customer Invoices</span>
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
              {savedInvoices.length === 0 ? (
                <div className="text-center py-14 text-slate-500 text-sm">
                  No invoices saved yet. Fill out the form and click{' '}
                  <span className="font-bold text-slate-700">
                    Generate &amp; Show Customer Invoice
                  </span>
                  .
                </div>
              ) : (
                savedInvoices.map((item) => {
                  const total =
                    item.grandTotal ?? computeInvoiceSummary(item).grandTotal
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
                            Date: {item.invoiceInfo?.invoiceDate || '—'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-sm text-[#0c1e3e] tabular-nums">
                            {formatMoney(total)} {currency}
                          </p>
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
                        <button
                          type="button"
                          onClick={() => handleDeleteSaved(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete saved invoice"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
