import React, { useState } from 'react'
import {
  Tag,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Plane,
  Compass,
  Building2,
  Ship,
  FileCheck2,
  Sun,
  Calculator,
  FilePlus2,
  ShieldCheck,
} from 'lucide-react'
import { formatMoney } from '../utils/invoiceMath'
import { formatProductCommissionLabel } from '../utils/products'
import { translateEnglishToArabicLocal } from '../utils/translateArabic'

const CATEGORY_OPTIONS = [
  { id: 'umrah', label: 'Umrah / Pilgrimage' },
  { id: 'tour', label: 'City Tour / Package' },
  { id: 'safari', label: 'Desert Safari' },
  { id: 'cruise', label: 'Cruise / Marine' },
  { id: 'ticket', label: 'Airline Tickets' },
  { id: 'visa', label: 'Visa Services' },
  { id: 'hotel', label: 'Hotel Booking' },
]

export default function ProductsCommission({
  products = [],
  isAdmin = false,
  onSaveProduct,
  onDeleteProduct,
  onCalculateProduct,
  onCreateInvoiceFromProduct,
}) {
  const [editingId, setEditingId] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formState, setFormState] = useState({
    id: '',
    nameEn: '',
    nameAr: '',
    category: 'tour',
    commissionMode: 'fixed',
    commissionValue: '25',
    defaultPrice: '0',
    defaultCost: '0',
    active: true,
    sortOrder: 10,
  })
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const visibleProducts = isAdmin
    ? products
    : products.filter((p) => p.active !== false)

  const openAdd = () => {
    setEditingId(null)
    setErrorMsg('')
    setFormState({
      id: '',
      nameEn: '',
      nameAr: '',
      category: 'tour',
      commissionMode: 'fixed',
      commissionValue: '25',
      defaultPrice: '0',
      defaultCost: '0',
      active: true,
      sortOrder: products.length + 1,
    })
    setShowAddForm(true)
  }

  const openEdit = (prod) => {
    setShowAddForm(false)
    setErrorMsg('')
    setEditingId(prod.id)
    setFormState({
      id: prod.id,
      nameEn: prod.nameEn || '',
      nameAr: prod.nameAr || '',
      category: prod.category || 'tour',
      commissionMode: prod.commissionMode || 'fixed',
      commissionValue: String(prod.commissionValue ?? 0),
      defaultPrice: String(prod.defaultPrice ?? 0),
      defaultCost: String(prod.defaultCost ?? 0),
      active: prod.active !== false,
      sortOrder: prod.sortOrder ?? 10,
    })
  }

  const handleNameEnChange = (val) => {
    const ar = translateEnglishToArabicLocal(val).text
    setFormState((prev) => ({
      ...prev,
      nameEn: val,
      nameAr: ar || prev.nameAr,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (!formState.nameEn.trim()) {
      setErrorMsg('Service name is required')
      return
    }
    setSaving(true)
    try {
      const res = await onSaveProduct({
        ...formState,
        commissionValue:
          formState.commissionMode === 'custom'
            ? 0
            : Number(formState.commissionValue || 0),
        defaultPrice: Number(formState.defaultPrice || 0),
        defaultCost: Number(formState.defaultCost || 0),
      })
      if (!res?.ok) {
        setErrorMsg(res?.error || 'Could not save product')
        return
      }
      setShowAddForm(false)
      setEditingId(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#0284c7]" />
            <h2 className="text-lg font-extrabold text-[#07254e]">
              Products &amp; Commission System
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#0284c7] border border-sky-200">
              {isAdmin ? 'Admin Rate Manager' : 'Agent Commission Rates'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {isAdmin
              ? 'Set fixed AED, percentage, or custom commissions per travel service. All employees see these live rates.'
              : 'All available Air Dream services and commissions set by Admin. Click Calculate or Create Invoice on any service.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-xl bg-[#07254e] hover:bg-[#0c356e] text-white text-xs sm:text-sm font-bold px-4 py-2.5 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-sky-300" />
            Add New Service
          </button>
        )}
      </section>

      {/* Admin Add / Edit Product Panel */}
      {isAdmin && (showAddForm || editingId) && (
        <section className="bg-white rounded-2xl border border-sky-300 shadow-md overflow-hidden animate-fade-up">
          <div className="bg-[#07254e] text-white px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="w-4 h-4 text-sky-300" />
              <span>
                {editingId
                  ? `Edit Service Rate: ${formState.nameEn}`
                  : 'Add New Service & Commission Rate'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false)
                setEditingId(null)
              }}
              className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {errorMsg && (
              <p className="text-xs font-bold text-rose-600">{errorMsg}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Service Name (EN) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Umrah by Bus"
                  value={formState.nameEn}
                  onChange={(e) => handleNameEnChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0284c7]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Service Name (AR)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  placeholder="الاسم بالعربي"
                  value={formState.nameAr}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, nameAr: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-arabic outline-none focus:border-[#0284c7]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  value={formState.category}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#0284c7]"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Commission Type
                </label>
                <select
                  value={formState.commissionMode}
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      commissionMode: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#0284c7]"
                >
                  <option value="fixed">Fixed Amount (AED)</option>
                  <option value="percent">Percentage (%)</option>
                  <option value="custom">Custom (Per Deal)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {formState.commissionMode === 'percent'
                    ? 'Commission (%)'
                    : 'Commission (AED)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  disabled={formState.commissionMode === 'custom'}
                  value={
                    formState.commissionMode === 'custom'
                      ? ''
                      : formState.commissionValue
                  }
                  placeholder={
                    formState.commissionMode === 'custom' ? 'Custom' : '25'
                  }
                  onChange={(e) =>
                    setFormState((p) => ({
                      ...p,
                      commissionValue: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold outline-none focus:border-[#0284c7] disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Default Selling Price (AED)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={formState.defaultPrice}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, defaultPrice: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0284c7]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Default Supplier Cost (AED)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={formState.defaultCost}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, defaultCost: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0284c7]"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.active}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, active: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-[#0284c7]"
                  />
                  <span>Active for Employees</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  setEditingId(null)
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Service Rate'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Services & Commission List (Styled cleanly like Image 2) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up animate-delay-1">
        <div className="bg-[#07254e] text-white px-5 py-3.5 flex items-center justify-between text-xs sm:text-sm font-extrabold">
          <span>Service / الخدمة</span>
          <div className="flex items-center gap-8 sm:gap-14">
            <span>Default Price</span>
            <span>Agent Commission</span>
            <span className="w-36 text-right">Actions</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {visibleProducts.map((prod) => {
            const commLabel = formatProductCommissionLabel(prod)
            const isCustom = prod.commissionMode === 'custom'
            return (
              <div
                key={prod.id}
                className={`px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition hover:bg-sky-50/50 ${
                  prod.active === false ? 'opacity-55 bg-slate-50' : ''
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <ProductIcon category={prod.category} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-[#07254e]">
                        {prod.nameEn}
                      </span>
                      {prod.nameAr && (
                        <span className="font-arabic text-xs font-bold text-[#0284c7]">
                          ({prod.nameAr})
                        </span>
                      )}
                      {prod.active === false && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {prod.defaultPrice > 0
                        ? `Suggested Price: AED ${formatMoney(prod.defaultPrice, 0)} • Supplier Cost: AED ${formatMoney(prod.defaultCost, 0)}`
                        : 'Flexible pricing per customer quote'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-5">
                  <span className="text-xs font-bold text-slate-500 tabular-nums min-w-[85px] md:text-right">
                    {prod.defaultPrice > 0
                      ? `AED ${formatMoney(prod.defaultPrice, 0)}`
                      : 'Variable'}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold tabular-nums min-w-[90px] text-center ${
                      isCustom
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {commLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {onCalculateProduct && (
                      <button
                        type="button"
                        onClick={() => onCalculateProduct(prod)}
                        title="Open in Commission Calculator"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        Calc
                      </button>
                    )}

                    {onCreateInvoiceFromProduct && (
                      <button
                        type="button"
                        onClick={() => onCreateInvoiceFromProduct(prod)}
                        title="Use in New Invoice"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#07254e] hover:bg-[#0c356e] text-white text-xs font-bold cursor-pointer"
                      >
                        <FilePlus2 className="w-3.5 h-3.5 text-sky-300" />
                        Invoice
                      </button>
                    )}

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(prod)}
                          title="Edit service & commission"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(prod.id)}
                          title="Delete service"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function ProductIcon({ category }) {
  const map = {
    umrah: {
      bg: 'bg-gradient-to-br from-slate-800 to-slate-950',
      icon: <Building2 className="w-5 h-5" />,
    },
    safari: {
      bg: 'bg-gradient-to-br from-amber-500 to-orange-600',
      icon: <Sun className="w-5 h-5" />,
    },
    cruise: {
      bg: 'bg-gradient-to-br from-cyan-500 to-blue-700',
      icon: <Ship className="w-5 h-5" />,
    },
    ticket: {
      bg: 'bg-gradient-to-br from-sky-500 to-indigo-700',
      icon: <Plane className="w-5 h-5" />,
    },
    visa: {
      bg: 'bg-gradient-to-br from-emerald-500 to-teal-700',
      icon: <FileCheck2 className="w-5 h-5" />,
    },
    hotel: {
      bg: 'bg-gradient-to-br from-violet-500 to-purple-700',
      icon: <Building2 className="w-5 h-5" />,
    },
    tour: {
      bg: 'bg-gradient-to-br from-blue-500 to-cyan-700',
      icon: <Compass className="w-5 h-5" />,
    },
  }
  const entry = map[category] || map.tour
  return (
    <div
      className={`w-10 h-10 rounded-xl text-white flex items-center justify-center flex-shrink-0 shadow-2xs ${entry.bg}`}
    >
      {entry.icon}
    </div>
  )
}
