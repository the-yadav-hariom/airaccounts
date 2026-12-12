import React, { useEffect, useState } from 'react'
import {
  Calculator,
  FilePlus2,
  AlertTriangle,
  Info,
  Sparkles,
  RotateCcw,
} from 'lucide-react'
import { formatMoney } from '../utils/invoiceMath'
import { calculateCommissionDeal } from '../utils/products'

export default function CommissionCalculator({
  products = [],
  initialProduct = null,
  onApplyToInvoice,
}) {
  const [selectedProductId, setSelectedProductId] = useState(
    initialProduct?.id || 'prod-1'
  )
  const [serviceName, setServiceName] = useState(
    initialProduct?.nameEn || 'Umrah by Bus'
  )
  const [serviceNameAr, setServiceNameAr] = useState(
    initialProduct?.nameAr || 'عمرة بالحافلة'
  )
  const [sellingPrice, setSellingPrice] = useState(
    initialProduct?.defaultPrice > 0 ? String(initialProduct.defaultPrice) : '1090'
  )
  const [supplierCost, setSupplierCost] = useState(
    initialProduct?.defaultCost > 0 ? String(initialProduct.defaultCost) : '1040'
  )
  const [agentCommission, setAgentCommission] = useState(
    initialProduct
      ? initialProduct.commissionMode === 'fixed'
        ? String(initialProduct.commissionValue)
        : '25'
      : '25'
  )
  const [includeVat, setIncludeVat] = useState(false)
  const [emiRate, setEmiRate] = useState('0')

  useEffect(() => {
    if (initialProduct) {
      loadProductPreset(initialProduct)
    }
  }, [initialProduct])

  const loadProductPreset = (prod) => {
    if (!prod) return
    setSelectedProductId(prod.id)
    setServiceName(prod.nameEn || '')
    setServiceNameAr(prod.nameAr || '')
    setSellingPrice(prod.defaultPrice > 0 ? String(prod.defaultPrice) : '1090')
    setSupplierCost(prod.defaultCost > 0 ? String(prod.defaultCost) : '1040')
    if (prod.commissionMode === 'fixed') {
      setAgentCommission(String(prod.commissionValue ?? 0))
    } else if (prod.commissionMode === 'percent' && prod.defaultPrice > 0) {
      setAgentCommission(
        String(
          Math.round((prod.defaultPrice * (prod.commissionValue || 0)) / 100)
        )
      )
    } else {
      setAgentCommission('25')
    }
  }

  const deal = calculateCommissionDeal({
    sellingPrice,
    supplierCost,
    agentCommission,
    includeVat,
    vatRate: 5,
    emiRate: Number(emiRate || 0),
  })

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-up">
      {/* Header Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#0284c7]" />
            <h2 className="text-lg font-extrabold text-[#07254e]">
              Air Dream Commission Calculator
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Calculate gross profit, agent commission, and company remaining profit per booking before creating an invoice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setServiceName('Umrah by Bus')
            setServiceNameAr('عمرة بالحافلة')
            setSellingPrice('1090')
            setSupplierCost('1040')
            setAgentCommission('25')
            setIncludeVat(false)
            setEmiRate('0')
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Umrah Example
        </button>
      </section>

      {/* Main Calculator Card (Styled from Image 1) */}
      <section className="bg-[#0b1f3d] text-white rounded-3xl border border-sky-400/20 shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#07254e] to-[#0c356e]">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight">
              Air Dream Commission Calculator
            </h3>
            <p className="text-xs text-sky-200 mt-0.5">
              {serviceName || 'Custom Service'} &bull; Margin &amp; Commission Check
            </p>
          </div>

          {/* Quick Service Preset Selector */}
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-300 hidden sm:block" />
            <select
              value={selectedProductId}
              onChange={(e) => {
                const chosen = products.find((p) => p.id === e.target.value)
                if (chosen) loadProductPreset(chosen)
              }}
              className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-bold text-white outline-none focus:border-sky-300"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id} className="text-slate-900">
                  {p.nameEn} (
                  {p.commissionMode === 'custom'
                    ? 'Custom'
                    : p.commissionMode === 'percent'
                      ? `${p.commissionValue}%`
                      : `AED ${p.commissionValue}`}
                  )
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* 3 Primary Calculator Inputs matching Image 1 */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1.5">
                Selling price (AED)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full rounded-full bg-white/10 border border-white/20 px-5 py-3 text-right text-base font-extrabold text-white tabular-nums outline-none focus:border-[#38bdf8] focus:ring-2 focus:ring-sky-400/30 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1.5">
                Supplier cost (AED)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={supplierCost}
                onChange={(e) => setSupplierCost(e.target.value)}
                className="w-full rounded-full bg-white/10 border border-white/20 px-5 py-3 text-right text-base font-extrabold text-white tabular-nums outline-none focus:border-[#38bdf8] focus:ring-2 focus:ring-sky-400/30 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1.5">
                Agent commission (AED)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={agentCommission}
                onChange={(e) => setAgentCommission(e.target.value)}
                className="w-full rounded-full bg-white/10 border border-white/20 px-5 py-3 text-right text-base font-extrabold text-white tabular-nums outline-none focus:border-[#38bdf8] focus:ring-2 focus:ring-sky-400/30 transition"
              />
            </div>
          </div>

          {/* Live Profit & Commission Breakdown */}
          <div className="pt-4 border-t border-white/15 space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-extrabold tabular-nums text-white">
                AED {formatMoney(deal.grossProfit)}
              </span>
              <span className="text-sky-200 font-semibold">Gross profit</span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="font-extrabold tabular-nums text-white">
                AED {formatMoney(deal.agentCommission)}
              </span>
              <span className="text-sky-200 font-semibold">
                Agent commission
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span
                className={`text-xl font-extrabold tabular-nums ${
                  deal.isLoss ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                AED {formatMoney(deal.companyRemainingProfit)}
              </span>
              <span className="text-sm font-extrabold text-white">
                Company remaining profit
              </span>
            </div>
          </div>

          {deal.isLoss && (
            <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-4 py-2.5 text-xs font-bold text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0" />
              <span>
                Commission is higher than Gross Profit! Reduce commission or increase selling price to prevent company loss.
              </span>
            </div>
          )}

          {/* Optional VAT & Tamara/Tabby EMI Preview */}
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-sky-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeVat}
                  onChange={(e) => setIncludeVat(e.target.checked)}
                  className="w-4 h-4 rounded border-white/30"
                />
                <span>Preview 5% VAT</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-sky-200 font-semibold">EMI Fee:</span>
                <select
                  value={emiRate}
                  onChange={(e) => setEmiRate(e.target.value)}
                  className="rounded-lg bg-white/10 border border-white/20 px-2.5 py-1 text-xs font-bold text-white outline-none"
                >
                  <option value="0" className="text-slate-900">
                    None (0%)
                  </option>
                  <option value="8" className="text-slate-900">
                    Tamara / Tabby (8%)
                  </option>
                </select>
              </div>
            </div>

            {(includeVat || Number(emiRate) > 0) && (
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-bold text-sky-100">
                <span>Customer Invoice Payable Total:</span>
                <span className="text-sm text-sky-300 tabular-nums">
                  AED {formatMoney(deal.customerPayable)}
                </span>
              </div>
            )}
          </div>

          <p className="text-[11px] text-sky-200/80 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span>
              VAT and payment gateway charges (Tamara / Tabby) are applied separately on the customer Tax Invoice.
            </span>
          </p>

          {onApplyToInvoice && (
            <button
              type="button"
              onClick={() =>
                onApplyToInvoice({
                  nameEn: serviceName || 'Travel Package',
                  nameAr: serviceNameAr || 'باقة سفر',
                  sellingPrice: deal.sellingPrice,
                  agentCommission: deal.agentCommission,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0ea5e9] hover:bg-sky-400 text-white font-extrabold py-3 px-4 text-sm shadow-md transition cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              Use This Deal in New Customer Invoice
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
