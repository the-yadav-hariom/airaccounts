import React, { useEffect, useRef, useState } from 'react'
import {
  Building2,
  User,
  FileText,
  CreditCard,
  Plus,
  Trash2,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Stamp,
  RefreshCw,
  Languages,
  Shuffle,
  UserCheck,
  Pencil,
  X,
} from 'lucide-react'
import {
  computeEmployeeCommission,
  computeInvoiceSummary,
  findInvoiceByNumber,
  formatMoney,
  generateInvoiceNumber,
  generateRandomTRN,
} from '../utils/invoiceMath'
import {
  translateEnglishToArabicLocal,
  translateEnglishToArabicRemote,
} from '../utils/translateArabic'

export default function InvoiceForm({
  invoice,
  errors,
  employeeNames = [],
  suppliers = ['A', 'V', 'D'],
  savedInvoices = [],
  isAdmin = false,
  onUpdateSuppliers,
  onLoadInvoice,
  lockedEmployeeName = '',
  onChange,
  onFillSample,
  onReset,
  onGenerateInvoice,
}) {
  const summary = computeInvoiceSummary(invoice)
  const commission = computeEmployeeCommission(invoice, summary)
  const currency = invoice.invoiceInfo?.currency || 'AED'
  const errorList = Object.values(errors || {})

  const [translatingRows, setTranslatingRows] = useState({})
  const [editingSuppliers, setEditingSuppliers] = useState(false)
  const [newSupplierInput, setNewSupplierInput] = useState('')
  const translateTimersRef = useRef({})

  useEffect(() => {
    return () => {
      Object.values(translateTimersRef.current).forEach((t) => clearTimeout(t))
    }
  }, [])

  const updateCompany = (field, value) => {
    onChange({
      ...invoice,
      company: { ...invoice.company, [field]: value },
    })
  }

  const updateCustomer = (field, value) => {
    onChange({
      ...invoice,
      customer: { ...invoice.customer, [field]: value },
    })
  }

  const updateInvoiceInfo = (field, value) => {
    onChange((prev) => ({
      ...prev,
      invoiceInfo: { ...prev.invoiceInfo, [field]: value },
    }))
  }

  const updateEmployee = (field, value) => {
    onChange((prev) => ({
      ...prev,
      employee: {
        name: prev.employee?.name || '',
        supplierName: prev.employee?.supplierName || '',
        commissionType: prev.employee?.commissionType || 'percent_excl_vat',
        commissionValue: prev.employee?.commissionValue ?? '5',
        [field]: value,
      },
    }))
  }

  const handleAddSupplierOption = () => {
    const clean = newSupplierInput.trim()
    if (!clean || !onUpdateSuppliers) return
    if (!suppliers.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      onUpdateSuppliers([...suppliers, clean])
    }
    updateEmployee('supplierName', clean)
    setNewSupplierInput('')
  }

  const handleRenameSupplier = (idx, nextName) => {
    if (!onUpdateSuppliers) return
    const updated = suppliers.map((s, i) => (i === idx ? nextName : s))
    onUpdateSuppliers(updated)
  }

  const handleRemoveSupplier = (idx) => {
    if (!onUpdateSuppliers || suppliers.length <= 1) return
    const removed = suppliers[idx]
    const next = suppliers.filter((_, i) => i !== idx)
    onUpdateSuppliers(next)
    if (invoice.employee?.supplierName === removed) {
      updateEmployee('supplierName', '')
    }
  }

  const updatePayment = (field, value) => {
    onChange({
      ...invoice,
      payment: { ...invoice.payment, [field]: value },
    })
  }

  const updateSignatures = (field, value) => {
    onChange((prev) => ({
      ...prev,
      signatures: { ...prev.signatures, [field]: value },
    }))
  }

  const updateEmiProvider = (provider) => {
    onChange((prev) => {
      const currentMethod = prev.payment?.method || ''
      let nextMethod = currentMethod
      if (provider === 'tamara' && (!currentMethod || currentMethod === 'Tabby EMI')) {
        nextMethod = 'Tamara EMI'
      } else if (provider === 'tabby' && (!currentMethod || currentMethod === 'Tamara EMI')) {
        nextMethod = 'Tabby EMI'
      } else if (
        provider === 'none' &&
        (currentMethod === 'Tamara EMI' || currentMethod === 'Tabby EMI')
      ) {
        nextMethod = ''
      }

      return {
        ...prev,
        emi: {
          provider,
          rate: prev.emi?.rate !== undefined && prev.emi?.rate !== '' ? prev.emi.rate : '8',
        },
        payment: {
          ...prev.payment,
          method: nextMethod,
        },
      }
    })
  }

  const updateEmiRate = (rateValue) => {
    onChange((prev) => ({
      ...prev,
      emi: {
        provider: prev.emi?.provider || 'tamara',
        rate: rateValue,
      },
    }))
  }

  const updateItem = (index, field, value) => {
    const targetRow = invoice.items[index]
    if (!targetRow) return
    const rowId = targetRow.id || String(index)

    if (field === 'descriptionEn') {
      const local = translateEnglishToArabicLocal(value)
      clearTimeout(translateTimersRef.current[rowId])

      onChange((prev) => ({
        ...prev,
        items: prev.items.map((item, i) => {
          if (i !== index) return item
          return {
            ...item,
            descriptionEn: value,
            descriptionAr: item.arManual ? item.descriptionAr : local.text,
          }
        }),
      }))

      // If not a curated exact match and user hasn't manually locked Arabic,
      // refine with remote translation after a short pause.
      if (!targetRow.arManual && value.trim() && !local.exact) {
        setTranslatingRows((prev) => ({ ...prev, [rowId]: true }))
        translateTimersRef.current[rowId] = setTimeout(async () => {
          try {
            const translated = await translateEnglishToArabicRemote(value)
            if (translated) {
              onChange((prev) => ({
                ...prev,
                items: prev.items.map((it, idx) =>
                  idx === index && it.descriptionEn === value && !it.arManual
                    ? { ...it, descriptionAr: translated }
                    : it
                ),
              }))
            }
          } finally {
            setTranslatingRows((prev) => ({ ...prev, [rowId]: false }))
          }
        }, 350)
      } else {
        setTranslatingRows((prev) => ({ ...prev, [rowId]: false }))
      }
      return
    }

    if (field === 'descriptionAr') {
      onChange((prev) => ({
        ...prev,
        items: prev.items.map((item, i) =>
          i === index
            ? {
                ...item,
                descriptionAr: value,
                arManual: value.trim() !== '',
              }
            : item
        ),
      }))
      return
    }

    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }))
  }

  const syncRowArabic = async (index) => {
    const row = invoice.items[index]
    if (!row) return
    const rowId = row.id || String(index)
    const local = translateEnglishToArabicLocal(row.descriptionEn)

    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? { ...item, descriptionAr: local.text, arManual: false }
          : item
      ),
    }))

    if (!local.exact && row.descriptionEn.trim()) {
      setTranslatingRows((prev) => ({ ...prev, [rowId]: true }))
      try {
        const remoteText = await translateEnglishToArabicRemote(row.descriptionEn)
        if (remoteText) {
          onChange((prev) => ({
            ...prev,
            items: prev.items.map((it, idx) =>
              idx === index && it.descriptionEn === row.descriptionEn
                ? { ...it, descriptionAr: remoteText, arManual: false }
                : it
            ),
          }))
        }
      } finally {
        setTranslatingRows((prev) => ({ ...prev, [rowId]: false }))
      }
    }
  }

  const syncAllArabic = async () => {
    for (let i = 0; i < invoice.items.length; i++) {
      await syncRowArabic(i)
    }
  }

  const addItem = () => {
    const nextItems = [
      ...invoice.items,
      {
        id: `row-${Date.now()}`,
        descriptionEn: '',
        descriptionAr: '',
        arManual: false,
        qty: '',
        unitPrice: '',
        discount: '',
        vatRate: '5',
      },
    ]
    onChange({ ...invoice, items: nextItems })
  }

  const removeItem = (index) => {
    if (invoice.items.length <= 1) return
    const nextItems = invoice.items.filter((_, i) => i !== index)
    onChange({ ...invoice, items: nextItems })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onGenerateInvoice()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action & Quick Fill Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0c1e3e]">
            Fill Tax Invoice Details
          </h2>
          <p className="text-sm text-slate-500">
            TRN and Invoice No. are auto-generated. Writing any service in English automatically fills Arabic in the invoice.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onFillSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 text-sm font-semibold transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Fill Sample Data
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm font-semibold transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Form
          </button>
        </div>
      </div>

      {/* Validation Alert */}
      {errorList.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-rose-800">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">
              Please complete all required invoice fields before generating:
            </p>
            <ul className="mt-1 list-disc list-inside text-xs space-y-0.5">
              {errorList.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Section 1: Company / Tax Registration */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Building2 className="w-4 h-4 text-sky-300" />
            <span>Company &amp; TRN Details</span>
          </div>
          <span className="text-xs text-sky-200">Air Dream Travel &amp; Tourism L.L.C</span>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <FieldInput
            label="Company Name (English)"
            value={invoice.company.nameEn}
            onChange={(v) => updateCompany('nameEn', v)}
          />
          <FieldInput
            label="Company Name (Arabic)"
            value={invoice.company.nameAr}
            onChange={(v) => updateCompany('nameAr', v)}
            dir="rtl"
          />
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Company TRN (Auto Random) *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="15-digit TRN"
                value={invoice.company.trn}
                onChange={(e) => updateCompany('trn', e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold tabular-nums outline-none transition ${
                  errors.companyTrn
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                    : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
                }`}
              />
              <button
                type="button"
                title="Generate Random Company TRN"
                onClick={() => updateCompany('trn', generateRandomTRN())}
                className="inline-flex items-center gap-1 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition cursor-pointer flex-shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Random
              </button>
            </div>
            {errors.companyTrn && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.companyTrn}
              </p>
            )}
          </div>
          <FieldInput
            label="Address"
            value={invoice.company.address}
            onChange={(v) => updateCompany('address', v)}
          />
          <FieldInput
            label="Contact Phones"
            value={invoice.company.phones}
            onChange={(v) => updateCompany('phones', v)}
          />
          <FieldInput
            label="Email"
            value={invoice.company.email}
            onChange={(v) => updateCompany('email', v)}
          />
        </div>
      </section>

      {/* Section 2 & 3: Customer Information + Invoice Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Information */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <User className="w-4 h-4 text-sky-300" />
              <span>Customer Information</span>
            </div>
            <span className="font-arabic text-sm font-bold text-sky-200">
              بيانات العميل
            </span>
          </div>
          <div className="p-5 space-y-4">
            <FieldInput
              label="Customer Name / اسم العميل *"
              placeholder="Enter customer or company name"
              value={invoice.customer.name}
              onChange={(v) => updateCustomer('name', v)}
              error={errors.customerName}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Customer TRN / الرقم الضريبي للعميل
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Optional or generate random"
                    value={invoice.customer.trn}
                    onChange={(e) => updateCustomer('trn', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm tabular-nums outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                  />
                  <button
                    type="button"
                    title="Generate Random Customer TRN"
                    onClick={() => updateCustomer('trn', generateRandomTRN())}
                    className="px-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer flex-shrink-0"
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <FieldInput
                label="Contact Number / رقم التواصل *"
                placeholder="+971 5X XXX XXXX"
                value={invoice.customer.contactNumber}
                onChange={(v) => updateCustomer('contactNumber', v)}
                error={errors.contactNumber}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Address / العنوان *
              </label>
              <textarea
                rows={3}
                placeholder="Building, street, city, UAE"
                value={invoice.customer.address}
                onChange={(e) => updateCustomer('address', e.target.value)}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${
                  errors.address
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                    : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
                }`}
              />
              {errors.address && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.address}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Invoice Information */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <FileText className="w-4 h-4 text-sky-300" />
              <span>Invoice Information</span>
            </div>
            <span className="font-arabic text-sm font-bold text-sky-200">
              بيانات الفاتورة
            </span>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Invoice No. (4 Digits) / رقم الفاتورة *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="1234"
                    value={invoice.invoiceInfo.invoiceNo}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4)
                      updateInvoiceInfo('invoiceNo', digitsOnly)
                    }}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-extrabold tracking-widest outline-none transition ${
                      errors.invoiceNo
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
                    }`}
                  />
                  <button
                    type="button"
                    title="Generate 4-digit Invoice No."
                    onClick={() =>
                      updateInvoiceInfo('invoiceNo', generateInvoiceNumber())
                    }
                    className="px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                {(() => {
                  const found = findInvoiceByNumber(
                    savedInvoices,
                    invoice.invoiceInfo.invoiceNo
                  )
                  if (found && found.id !== invoice.id && onLoadInvoice) {
                    return (
                      <button
                        type="button"
                        onClick={() => onLoadInvoice(found)}
                        className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        Load #{found.invoiceInfo?.invoiceNo} ({found.customer?.name || 'Saved'})
                      </button>
                    )
                  }
                  return null
                })()}
                {errors.invoiceNo && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.invoiceNo}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Currency / العملة
                </label>
                <select
                  value={invoice.invoiceInfo.currency}
                  onChange={(e) => updateInvoiceInfo('currency', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                >
                  <option value="AED">AED (UAE Dirham)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="SAR">SAR (Saudi Riyal)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="GBP">GBP (British Pound)</option>
                  <option value="INR">INR (Indian Rupee)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldInput
                label="Invoice Date / تاريخ الفاتورة *"
                type="date"
                value={invoice.invoiceInfo.invoiceDate}
                onChange={(v) => updateInvoiceInfo('invoiceDate', v)}
                error={errors.invoiceDate}
              />
              <FieldInput
                label="Date of Supply / تاريخ التوريد *"
                type="date"
                value={invoice.invoiceInfo.dateOfSupply}
                onChange={(v) => updateInvoiceInfo('dateOfSupply', v)}
                error={errors.dateOfSupply}
              />
              <FieldInput
                label="Due Date / تاريخ الاستحقاق *"
                type="date"
                value={invoice.invoiceInfo.dueDate}
                onChange={(v) => updateInvoiceInfo('dueDate', v)}
                error={errors.dueDate}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Employee & Commission Tracking (Internal Only) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <UserCheck className="w-4 h-4 text-sky-300" />
            <span>Employee &amp; Commission Tracking</span>
          </div>
          <span className="text-[11px] font-semibold text-sky-200 bg-white/10 px-2.5 py-0.5 rounded-full">
            Internal Only (Hidden on Customer Invoice)
          </span>
        </div>
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Employee Name *
              </label>
              <input
                type="text"
                list="air-dream-employees"
                placeholder="Select or type employee name"
                readOnly={Boolean(lockedEmployeeName)}
                value={lockedEmployeeName || invoice.employee?.name || ''}
                onChange={(e) => {
                  if (!lockedEmployeeName) updateEmployee('name', e.target.value)
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium outline-none transition ${
                  lockedEmployeeName
                    ? 'bg-slate-100 text-slate-700 border-slate-200 cursor-not-allowed'
                    : errors.employeeName
                      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                      : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
                }`}
              />
              {!lockedEmployeeName && (
                <datalist id="air-dream-employees">
                  {employeeNames.map((empName) => (
                    <option key={empName} value={empName} />
                  ))}
                </datalist>
              )}
              {errors.employeeName && !lockedEmployeeName && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.employeeName}
                </p>
              )}
              {!lockedEmployeeName && employeeNames.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {employeeNames.slice(0, 6).map((empName) => {
                    const selected =
                      (invoice.employee?.name || '').trim().toLowerCase() ===
                      empName.toLowerCase()
                    return (
                      <button
                        key={empName}
                        type="button"
                        onClick={() => updateEmployee('name', empName)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                          selected
                            ? 'bg-[#0c2d57] text-white border-[#0c2d57]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        {empName}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Supplier Name (Admin Editable) */}
            <div className="md:col-span-3">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Supplier Name
                </label>
                {isAdmin && onUpdateSuppliers && (
                  <button
                    type="button"
                    onClick={() => setEditingSuppliers((s) => !s)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284c7] hover:underline cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    {editingSuppliers ? 'Done' : 'Edit List'}
                  </button>
                )}
              </div>

              {isAdmin ? (
                <input
                  type="text"
                  list="air-dream-suppliers"
                  placeholder="Select or type (e.g. A, V, D)"
                  value={invoice.employee?.supplierName || ''}
                  onChange={(e) => updateEmployee('supplierName', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                />
              ) : (
                <select
                  value={invoice.employee?.supplierName || ''}
                  onChange={(e) => updateEmployee('supplierName', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                >
                  <option value="">Select Supplier (A, V, D...)</option>
                  {suppliers
                    .filter((s) => s.trim())
                    .map((sup) => (
                      <option key={sup} value={sup}>
                        {sup}
                      </option>
                    ))}
                </select>
              )}
              <datalist id="air-dream-suppliers">
                {suppliers
                  .filter((s) => s.trim())
                  .map((sup) => (
                    <option key={sup} value={sup} />
                  ))}
              </datalist>

              {/* Quick-pick Supplier Chips (A, V, D...) */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suppliers
                  .filter((s) => s.trim())
                  .map((sup) => {
                    const active =
                      (invoice.employee?.supplierName || '').trim().toLowerCase() ===
                      sup.trim().toLowerCase()
                    return (
                      <button
                        key={sup}
                        type="button"
                        onClick={() => updateEmployee('supplierName', sup)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition cursor-pointer ${
                          active
                            ? 'bg-[#0284c7] text-white border-[#0284c7]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50 hover:border-sky-200'
                        }`}
                      >
                        {sup}
                      </button>
                    )
                  })}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Commission Type
              </label>
              <select
                value={invoice.employee?.commissionType || 'percent_excl_vat'}
                onChange={(e) => updateEmployee('commissionType', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
              >
                <option value="percent_excl_vat">% of Sales (Excl. VAT)</option>
                <option value="percent_grand">% of Grand Total</option>
                <option value="fixed">Fixed Amount ({currency})</option>
              </select>
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {invoice.employee?.commissionType === 'fixed' ? currency : 'Rate %'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="5"
                value={invoice.employee?.commissionValue ?? '5'}
                onChange={(e) => updateEmployee('commissionValue', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Earned Commission
              </label>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm font-extrabold text-emerald-800 tabular-nums">
                {formatMoney(commission.commissionAmount)} {currency}
              </div>
            </div>
          </div>

          {/* Admin Supplier List Editor */}
          {isAdmin && editingSuppliers && onUpdateSuppliers && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-[#0c1e3e] uppercase tracking-wider">
                  Admin: Edit Supplier Options (e.g. A, V, D)
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingSuppliers(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {suppliers.map((sup, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1 pl-2"
                  >
                    <input
                      type="text"
                      value={sup}
                      onChange={(e) => handleRenameSupplier(idx, e.target.value)}
                      className="w-24 text-xs font-bold text-[#0c1e3e] outline-none"
                    />
                    {suppliers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSupplier(idx)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove supplier"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 max-w-sm">
                <input
                  type="text"
                  placeholder="Add new supplier (e.g. Emirates, E)"
                  value={newSupplierInput}
                  onChange={(e) => setNewSupplierInput(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0284c7]"
                />
                <button
                  type="button"
                  onClick={handleAddSupplierOption}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 4: Line Items Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <span>Services &amp; Line Items</span>
            <span className="font-arabic text-sky-200 font-semibold">
              (البيان والخدمات)
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 border border-sky-400/30">
              <Languages className="w-3 h-3" />
              Auto EN → AR
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={syncAllArabic}
              title="Auto-translate all English descriptions to Arabic"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-sky-100 transition cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              Auto Translate All
            </button>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0ea5e9] hover:bg-sky-400 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Service Row
            </button>
          </div>
        </div>

        {errors.items && (
          <div className="mx-5 mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {errors.items}
          </div>
        )}

        <div className="p-5 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                <th className="pb-2.5 pr-2 w-10">#</th>
                <th className="pb-2.5 px-2 min-w-[175px]">Description (EN)</th>
                <th className="pb-2.5 px-2 min-w-[185px]">Description (Auto AR)</th>
                <th className="pb-2.5 px-2 w-20">Qty</th>
                <th className="pb-2.5 px-2 w-28">Unit Price</th>
                <th className="pb-2.5 px-2 w-24">Discount</th>
                <th className="pb-2.5 px-2 w-20">VAT %</th>
                <th className="pb-2.5 px-2 w-28 text-right">Taxable</th>
                <th className="pb-2.5 px-2 w-24 text-right">VAT Amt</th>
                <th className="pb-2.5 px-2 w-28 text-right">Total</th>
                <th className="pb-2.5 pl-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.rows.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-2 font-bold text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-2">
                    <input
                      type="text"
                      placeholder="Type e.g. Hotel Booking, Desert Safari"
                      value={row.descriptionEn}
                      onChange={(e) =>
                        updateItem(idx, 'descriptionEn', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm outline-none focus:border-[#0284c7]"
                    />
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        dir="rtl"
                        placeholder={
                          translatingRows[row.id || String(idx)]
                            ? 'جاري الترجمة...'
                            : 'تلقائي بالعربي'
                        }
                        value={row.descriptionAr}
                        onChange={(e) =>
                          updateItem(idx, 'descriptionAr', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-arabic outline-none focus:border-[#0284c7]"
                      />
                      {row.arManual && (
                        <button
                          type="button"
                          title="Re-sync Arabic automatically from English"
                          onClick={() => syncRowArabic(idx)}
                          className="px-1.5 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 text-[10px] font-bold border border-sky-200 cursor-pointer flex-shrink-0"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0"
                      value={row.qty}
                      onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-center outline-none focus:border-[#0284c7]"
                    />
                  </td>
                  <td className="py-3 px-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={row.unitPrice}
                      onChange={(e) =>
                        updateItem(idx, 'unitPrice', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-right outline-none focus:border-[#0284c7]"
                    />
                  </td>
                  <td className="py-3 px-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={row.discount}
                      onChange={(e) =>
                        updateItem(idx, 'discount', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-right outline-none focus:border-[#0284c7]"
                    />
                  </td>
                  <td className="py-3 px-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={row.vatRate}
                      onChange={(e) => updateItem(idx, 'vatRate', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-center font-semibold outline-none focus:border-[#0284c7]"
                    />
                  </td>
                  <td className="py-3 px-2 text-right font-medium tabular-nums text-slate-700">
                    {formatMoney(row.calc.taxableAmount)}
                  </td>
                  <td className="py-3 px-2 text-right font-medium tabular-nums text-slate-700">
                    {formatMoney(row.calc.vatAmount)}
                  </td>
                  <td className="py-3 px-2 text-right font-bold tabular-nums text-[#0c1e3e]">
                    {formatMoney(row.calc.total)}
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <button
                      type="button"
                      disabled={invoice.items.length <= 1}
                      onClick={() => removeItem(idx)}
                      title="Remove row"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* EMI Section: Tamara / Tabby */}
        <div className="mx-5 mb-5 rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-[#0c1e3e]">
                  EMI Installment Option (Tamara / Tabby)
                </h3>
                <span className="font-arabic text-xs font-bold text-[#0284c7]">
                  (خيار التقسيط)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Select Tamara or Tabby to add an editable EMI fee percentage (default 8%) to the invoice total.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Option Buttons */}
              <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-2xs">
                {[
                  { id: 'none', label: 'No EMI' },
                  { id: 'tamara', label: 'Tamara' },
                  { id: 'tabby', label: 'Tabby' },
                ].map((opt) => {
                  const selected = (invoice.emi?.provider || 'none') === opt.id
                  const activeCls =
                    opt.id === 'tamara'
                      ? 'bg-[#0c2d57] text-white shadow-xs'
                      : opt.id === 'tabby'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-700 text-white shadow-xs'
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateEmiProvider(opt.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        selected ? activeCls : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              {/* Editable Percentage Input */}
              <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-1.5">
                <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
                  EMI %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  disabled={!summary.emiActive}
                  value={invoice.emi?.rate ?? '8'}
                  onChange={(e) => updateEmiRate(e.target.value)}
                  className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm font-extrabold text-center outline-none focus:border-[#0284c7] disabled:bg-slate-100 disabled:text-slate-400"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>

              {/* Live EMI Fee Display */}
              <div
                className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold tabular-nums ${
                  summary.emiActive
                    ? 'bg-white border-sky-300 text-[#0c1e3e]'
                    : 'bg-slate-100 border-slate-200 text-slate-400'
                }`}
              >
                {summary.emiActive ? (
                  <span>
                    {summary.emiProvider === 'tamara' ? 'Tamara' : 'Tabby'} Fee:{' '}
                    <span className="text-[#0284c7]">
                      +{formatMoney(summary.emiAmount)} {currency}
                    </span>
                    {summary.grandTotal > 0 && (
                      <span className="ml-2 text-[11px] font-semibold text-slate-500">
                        (4 × {formatMoney(summary.grandTotal / 4)} {currency})
                      </span>
                    )}
                  </span>
                ) : (
                  <span>EMI Fee: 0.00 {currency}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5 & 6: Payment Details + Live Totals & Signatures */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Payment Details */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CreditCard className="w-4 h-4 text-sky-300" />
              <span>Payment Details</span>
            </div>
            <span className="font-arabic text-sm font-bold text-sky-200">
              تفاصيل الدفع
            </span>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Method / طريقة الدفع *
              </label>
              <select
                value={invoice.payment.method}
                onChange={(e) => updatePayment('method', e.target.value)}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition ${
                  errors.paymentMethod
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
                    : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
                }`}
              >
                <option value="">Select payment method</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Credit / Debit Card">Credit / Debit Card</option>
                <option value="Tamara EMI">Tamara EMI</option>
                <option value="Tabby EMI">Tabby EMI</option>
                <option value="Cheque">Cheque</option>
                <option value="Online Payment Link">Online Payment Link</option>
              </select>
              {errors.paymentMethod && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.paymentMethod}
                </p>
              )}
            </div>

            <FieldInput
              label="Bank / البنك"
              placeholder="e.g. Emirates NBD / ADCB"
              value={invoice.payment.bank}
              onChange={(v) => updatePayment('bank', v)}
            />

            <FieldInput
              label="Reference / المرجع"
              placeholder="Transaction / Receipt Ref."
              value={invoice.payment.reference}
              onChange={(v) => updatePayment('reference', v)}
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Amount Paid ({currency}) / المبلغ المدفوع
                </label>
                {summary.grandTotal > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePayment('amountPaid', summary.grandTotal.toFixed(2))
                    }
                    className="text-[11px] font-bold text-[#0284c7] hover:underline cursor-pointer"
                  >
                    Paid in Full
                  </button>
                )}
              </div>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0.00"
                value={invoice.payment.amountPaid}
                onChange={(e) => updatePayment('amountPaid', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>

          {/* Signatures */}
          <div className="px-5 pb-5 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Stamp className="w-3.5 h-3.5 text-[#0284c7]" />
              Signatures &amp; Stamp (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldInput
                label="Authorized Signature Name"
                placeholder="Signatory name"
                value={invoice.signatures.authorizedName}
                onChange={(v) => updateSignatures('authorizedName', v)}
              />
              <FieldInput
                label="Customer Signature Name"
                placeholder="Customer signatory name"
                value={invoice.signatures.customerName}
                onChange={(v) => updateSignatures('customerName', v)}
              />
            </div>
            <label className="mt-3 inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={invoice.signatures.showDigitalStamp}
                onChange={(e) =>
                  updateSignatures('showDigitalStamp', e.target.checked)
                }
                className="w-4 h-4 rounded border-slate-300 text-[#0284c7] focus:ring-[#0284c7]"
              />
              <span>Include digital Air Dream Company Stamp on invoice</span>
            </label>
          </div>
        </section>

        {/* Live Totals Summary */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-[#0c2d57] text-white px-5 py-3 font-bold text-sm flex items-center justify-between">
              <span>Live Calculation Summary</span>
              <span className="font-arabic text-sky-200">ملخص الحساب</span>
            </div>
            <div className="p-5 space-y-2.5 text-sm">
              <SummaryLine
                label="Subtotal / الإجمالي قبل الضريبة"
                value={`${formatMoney(summary.subtotal)} ${currency}`}
              />
              <SummaryLine
                label="Discount / الخصم"
                value={`${formatMoney(summary.totalDiscount)} ${currency}`}
              />
              <SummaryLine
                label="Total Excl. VAT / غير شامل الضريبة"
                value={`${formatMoney(summary.totalExclVat)} ${currency}`}
              />
              <SummaryLine
                label="VAT / ضريبة القيمة المضافة"
                value={`${formatMoney(summary.totalVat)} ${currency}`}
              />
              {summary.emiActive && (
                <SummaryLine
                  label={`${summary.emiProvider === 'tamara' ? 'Tamara' : 'Tabby'} EMI (${summary.emiRate}%)`}
                  value={`+${formatMoney(summary.emiAmount)} ${currency}`}
                />
              )}
              <div className="rounded-xl bg-[#0ea5e9] text-white px-4 py-3 flex items-center justify-between font-extrabold text-base shadow-sm">
                <span>Grand Total</span>
                <span className="tabular-nums">
                  {formatMoney(summary.grandTotal)} {currency}
                </span>
              </div>
              <SummaryLine
                label="Amount Paid / المبلغ المدفوع"
                value={`${formatMoney(summary.amountPaid)} ${currency}`}
              />
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-extrabold text-[#0c1e3e] text-base">
                <span>Balance Due / الرصيد المستحق</span>
                <span className="tabular-nums">
                  {formatMoney(summary.balanceDue)} {currency}
                </span>
              </div>
            </div>
          </div>

          <div className="p-5 bg-slate-50 border-t border-slate-200">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c2d57] hover:bg-[#092244] text-white font-bold py-3.5 px-5 text-base shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 text-sky-300" />
              Generate &amp; Show Customer Invoice
            </button>
          </div>
        </section>
      </div>
    </form>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  error,
  type = 'text',
  placeholder = '',
  dir,
  min,
  step,
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        dir={dir}
        min={min}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition ${
          error
            ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-200'
            : 'border-slate-300 focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100'
        }`}
      />
      {error && (
        <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  )
}

function SummaryLine({ label, value }) {
  return (
    <div className="flex items-center justify-between text-slate-700">
      <span className="text-xs font-semibold">{label}</span>
      <span className="font-bold tabular-nums text-slate-900">{value}</span>
    </div>
  )
}
