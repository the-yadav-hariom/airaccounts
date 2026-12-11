import React, { useMemo, useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  Coins,
  Receipt,
  Users,
  ArrowUpRight,
  Building2,
} from 'lucide-react'
import {
  computeCompanyMonthlyStats,
  computeCompanyYearlyStats,
  computeEmployeeStats,
  formatMoney,
  getInvoiceDateISO,
} from '../utils/invoiceMath'

export default function CompanyDashboard({
  invoices,
  onInspectEmployee,
}) {
  const currentYear = String(new Date().getFullYear())

  const availableYears = useMemo(() => {
    const years = new Set([currentYear])
    for (const inv of invoices || []) {
      const d = getInvoiceDateISO(inv)
      if (d && /^\d{4}/.test(d)) {
        years.add(d.slice(0, 4))
      }
    }
    return [...years].sort((a, b) => Number(b) - Number(a))
  }, [invoices, currentYear])

  const [periodMode, setPeriodMode] = useState('monthly') // 'monthly' | 'yearly'
  const [selectedYear, setSelectedYear] = useState(availableYears[0] || currentYear)

  const monthlyStats = useMemo(
    () => computeCompanyMonthlyStats(invoices, selectedYear),
    [invoices, selectedYear]
  )

  const yearlyStats = useMemo(
    () => computeCompanyYearlyStats(invoices),
    [invoices]
  )

  const scopedInvoices = useMemo(() => {
    if (periodMode === 'yearly') return invoices || []
    return (invoices || []).filter((inv) =>
      getInvoiceDateISO(inv).startsWith(String(selectedYear))
    )
  }, [invoices, periodMode, selectedYear])

  const employeeBreakdown = useMemo(
    () => computeEmployeeStats(scopedInvoices),
    [scopedInvoices]
  )

  const totals = useMemo(() => {
    const source = periodMode === 'monthly' ? monthlyStats : yearlyStats
    return source.reduce(
      (acc, row) => {
        acc.invoiceCount += row.invoiceCount
        acc.totalExclVat += row.totalExclVat
        acc.totalVat += row.totalVat
        acc.grandTotal += row.grandTotal
        acc.amountPaid += row.amountPaid
        acc.balanceDue += row.balanceDue
        acc.totalCommission += row.totalCommission
        acc.netCompanyEarnings += row.netCompanyEarnings
        return acc
      },
      {
        invoiceCount: 0,
        totalExclVat: 0,
        totalVat: 0,
        grandTotal: 0,
        amountPaid: 0,
        balanceDue: 0,
        totalCommission: 0,
        netCompanyEarnings: 0,
      }
    )
  }, [periodMode, monthlyStats, yearlyStats])

  const chartRows =
    periodMode === 'monthly'
      ? monthlyStats.map((m) => ({
          key: m.label,
          label: m.label,
          revenue: m.totalExclVat,
          commission: m.totalCommission,
          net: m.netCompanyEarnings,
          count: m.invoiceCount,
        }))
      : yearlyStats
          .slice()
          .reverse()
          .map((y) => ({
            key: y.year,
            label: y.year,
            revenue: y.totalExclVat,
            commission: y.totalCommission,
            net: y.netCompanyEarnings,
            count: y.invoiceCount,
          }))

  const maxChartVal = Math.max(
    1,
    ...chartRows.map((r) => Math.max(r.revenue, r.net, r.commission))
  )

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0c1e3e] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#0284c7]" />
            Company Earnings &amp; Commission Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Track monthly and yearly company revenue, net earnings after employee commissions, and top earning employees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setPeriodMode('monthly')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                periodMode === 'monthly'
                  ? 'bg-[#0c2d57] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly View
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('yearly')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                periodMode === 'yearly'
                  ? 'bg-[#0c2d57] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yearly View
            </button>
          </div>

          {periodMode === 'monthly' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0c1e3e] outline-none focus:border-[#0284c7]"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Year {yr}
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      {/* Top Company KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CompanyKpi
          icon={<TrendingUp className="w-5 h-5 text-[#0284c7]" />}
          title="Gross Sales (Excl. VAT)"
          value={`${formatMoney(totals.totalExclVat)} AED`}
          subtitle={`Grand Total incl. VAT: ${formatMoney(totals.grandTotal)} AED`}
        />
        <CompanyKpi
          icon={<Coins className="w-5 h-5 text-emerald-600" />}
          title="Net Company Earnings"
          value={`${formatMoney(totals.netCompanyEarnings)} AED`}
          subtitle="Sales Excl. VAT minus Employee Commissions"
          accent="emerald"
        />
        <CompanyKpi
          icon={<Users className="w-5 h-5 text-amber-600" />}
          title="Employee Commissions"
          value={`${formatMoney(totals.totalCommission)} AED`}
          subtitle={`Across ${employeeBreakdown.length} staff / ${totals.invoiceCount} invoices`}
          accent="amber"
        />
        <CompanyKpi
          icon={<Receipt className="w-5 h-5 text-indigo-600" />}
          title="VAT Collected &amp; Cash Flow"
          value={`${formatMoney(totals.totalVat)} AED`}
          subtitle={`Paid: ${formatMoney(totals.amountPaid)} | Due: ${formatMoney(totals.balanceDue)} AED`}
        />
      </div>

      {/* Visual Chart */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <BarChart3 className="w-4 h-4 text-sky-300" />
            <span>
              {periodMode === 'monthly'
                ? `Monthly Company Earnings (${selectedYear})`
                : 'Yearly Company Earnings Comparison'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0ea5e9]" />
              Sales (Excl. VAT)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Net Earnings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
              Commissions
            </span>
          </div>
        </div>

        <div className="p-5">
          {chartRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No invoice data recorded yet. Generate an invoice to see company earnings.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[620px] h-56 flex items-end justify-between gap-2 pt-4 pb-2 border-b border-slate-200">
                {chartRows.map((bar) => {
                  const revH = Math.max(4, Math.round((bar.revenue / maxChartVal) * 160))
                  const netH = Math.max(4, Math.round((Math.max(0, bar.net) / maxChartVal) * 160))
                  const commH = Math.max(
                    bar.commission > 0 ? 4 : 0,
                    Math.round((bar.commission / maxChartVal) * 160)
                  )
                  return (
                    <div
                      key={bar.key}
                      className="flex-1 flex flex-col items-center gap-2 group"
                      title={`${bar.label}: Sales ${formatMoney(bar.revenue)} AED | Net ${formatMoney(bar.net)} AED | Commission ${formatMoney(bar.commission)} AED`}
                    >
                      <div className="flex items-end justify-center gap-1 h-44 w-full">
                        <div
                          style={{ height: `${bar.revenue > 0 ? revH : 2}px` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm transition-all ${
                            bar.revenue > 0 ? 'bg-[#0ea5e9]' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          style={{ height: `${bar.net > 0 ? netH : 2}px` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm transition-all ${
                            bar.net > 0 ? 'bg-emerald-500' : 'bg-slate-200'
                          }`}
                        />
                        <div
                          style={{ height: `${commH > 0 ? commH : 2}px` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm transition-all ${
                            commH > 0 ? 'bg-amber-400' : 'bg-slate-200'
                          }`}
                        />
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-bold text-[#0c1e3e]">
                          {bar.label}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold">
                          {bar.count} inv
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Two-Column Breakdown: Period Earnings Table + Employee Commission Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Monthly / Yearly Table */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
            <h3 className="font-bold text-sm">
              {periodMode === 'monthly'
                ? `Month-by-Month Earnings (${selectedYear})`
                : 'Year-by-Year Earnings'}
            </h3>
            <span className="text-xs text-sky-200">Amounts in AED</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">
                    {periodMode === 'monthly' ? 'Month' : 'Year'}
                  </th>
                  <th className="py-3 px-3 text-center">Invoices</th>
                  <th className="py-3 px-3 text-right">Sales Excl. VAT</th>
                  <th className="py-3 px-3 text-right">VAT</th>
                  <th className="py-3 px-3 text-right">Commissions</th>
                  <th className="py-3 px-4 text-right">Net Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(periodMode === 'monthly' ? monthlyStats : yearlyStats).map(
                  (row) => {
                    const label = periodMode === 'monthly' ? row.label : row.year
                    return (
                      <tr
                        key={label}
                        className={
                          row.invoiceCount > 0
                            ? 'bg-white hover:bg-slate-50'
                            : 'bg-slate-50/40 text-slate-400'
                        }
                      >
                        <td className="py-2.5 px-4 font-bold text-[#0c1e3e]">
                          {label}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold">
                          {row.invoiceCount}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(row.totalExclVat)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(row.totalVat)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-amber-700">
                          {formatMoney(row.totalCommission)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-extrabold text-emerald-700">
                          {formatMoney(row.netCompanyEarnings)}
                        </td>
                      </tr>
                    )
                  }
                )}
              </tbody>
              <tfoot>
                <tr className="bg-[#e6f3fc] border-t-2 border-[#0c2d57]/30 font-extrabold text-[#0c1e3e]">
                  <td className="py-3 px-4">Total</td>
                  <td className="py-3 px-3 text-center">{totals.invoiceCount}</td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatMoney(totals.totalExclVat)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatMoney(totals.totalVat)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-amber-800">
                    {formatMoney(totals.totalCommission)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-emerald-800">
                    {formatMoney(totals.netCompanyEarnings)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Employee Commission Breakdown */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
            <h3 className="font-bold text-sm">
              Employee Commission Earners
            </h3>
            <span className="text-xs text-sky-200">
              {periodMode === 'monthly' ? `Year ${selectedYear}` : 'All Years'}
            </span>
          </div>

          <div className="p-4 flex-1 space-y-3">
            {employeeBreakdown.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No employee commissions recorded in this period.
              </div>
            ) : (
              employeeBreakdown.map((emp) => {
                const share =
                  totals.totalCommission > 0
                    ? Math.round((emp.totalCommission / totals.totalCommission) * 100)
                    : 0
                return (
                  <div
                    key={emp.name}
                    className="rounded-xl border border-slate-200 p-3.5 hover:border-sky-300 transition bg-slate-50/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-[#0c1e3e]">
                          {emp.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {emp.invoiceCount} invoice(s) • Sales{' '}
                          <span className="font-semibold text-slate-700">
                            {formatMoney(emp.totalExclVat)} AED
                          </span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-sm text-emerald-700 tabular-nums">
                          {formatMoney(emp.totalCommission)} AED
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400">
                          {share}% of commissions
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.max(share, emp.totalCommission > 0 ? 4 : 0)}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onInspectEmployee(emp.name)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0284c7] hover:underline cursor-pointer"
                      >
                        View Employee Invoices
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function CompanyKpi({ icon, title, value, subtitle, accent = 'default' }) {
  const accentMap = {
    default: 'bg-white border-slate-200',
    emerald: 'bg-emerald-50/70 border-emerald-200',
    amber: 'bg-amber-50/60 border-amber-200',
  }
  const valueMap = {
    default: 'text-[#0c1e3e]',
    emerald: 'text-emerald-800',
    amber: 'text-amber-800',
  }

  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${accentMap[accent]}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-slate-500">{title}</span>
        <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs">
          {icon}
        </div>
      </div>
      <div className={`text-xl font-extrabold tabular-nums ${valueMap[accent]}`}>
        {value}
      </div>
      <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
    </div>
  )
}
