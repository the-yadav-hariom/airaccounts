import React, { useMemo, useState } from 'react'
import {
  Wallet,
  Copy,
  Check,
  Users,
  CheckCircle2,
  Clock,
  BarChart2,
  History,
  ArrowRight,
  FilePlus2,
  Search,
  BarChart3,
  UserCog,
  Plane,
  Compass,
  FileCheck2,
  Sparkles,
  Tag,
  Calculator,
  Trophy,
  Receipt,
} from 'lucide-react'
import {
  computeCompanyMonthlyStats,
  computeEmployeeCommission,
  computeEmployeeStats,
  computeInvoiceSummary,
  formatMoney,
  getInvoiceDateISO,
  getPaymentStatus,
} from '../utils/invoiceMath'

export default function OverviewDashboard({
  session,
  isAdmin,
  invoices,
  allInvoices = null,
  employeeNames = [],
  receiptsCount = 0,
  onNavigate,
  onInspectEmployee,
  onNewInvoice,
  onViewInvoice,
  onOpenSavedDrawer,
}) {
  const [rangeMode, setRangeMode] = useState('6m') // '6m' | '12m'
  const [copiedCode, setCopiedCode] = useState(false)

  const agentCode = isAdmin
    ? 'AD-ADMIN'
    : `AD-${(session?.username || '1001').toUpperCase()}`

  const metrics = useMemo(() => {
    let totalCount = 0
    let paidCount = 0
    let pendingCount = 0
    let totalExclVat = 0
    let totalGrand = 0
    let totalCommission = 0

    const enriched = []

    for (const inv of invoices || []) {
      const sum = computeInvoiceSummary(inv)
      const comm = computeEmployeeCommission(inv, sum)
      const status = getPaymentStatus(sum)
      const date = getInvoiceDateISO(inv)

      totalCount += 1
      if (status === 'PAID') paidCount += 1
      else pendingCount += 1

      totalExclVat += sum.totalExclVat
      totalGrand += sum.grandTotal
      totalCommission += comm.commissionAmount

      enriched.push({ inv, sum, comm, status, date })
    }

    enriched.sort((a, b) => (b.date || '').localeCompare(a.date || ''))

    const netCompany = totalExclVat - totalCommission
    const paidPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0

    return {
      totalCount,
      paidCount,
      pendingCount,
      paidPct,
      totalExclVat,
      totalGrand,
      totalCommission,
      netCompany,
      recent: enriched.slice(0, 4),
    }
  }, [invoices])

  const currentYear = String(new Date().getFullYear())
  const monthlyData = useMemo(() => {
    const allMonths = computeCompanyMonthlyStats(invoices, currentYear)
    if (rangeMode === '12m') return allMonths
    const currentMonthIdx = new Date().getMonth()
    const startIdx = Math.max(0, currentMonthIdx - 5)
    return allMonths.slice(startIdx, startIdx + 6)
  }, [invoices, currentYear, rangeMode])

  const maxBarValue = Math.max(
    1,
    ...monthlyData.map((m) => Math.round(m.grandTotal))
  )

  const topAgents = useMemo(() => {
    const sourceInvoices = allInvoices || invoices || []
    const stats = computeEmployeeStats(sourceInvoices)
      .filter((s) => s.isAssigned)
      .sort((a, b) => b.totalExclVat - a.totalExclVat)

    const result = [...stats]
    const seen = new Set(result.map((r) => r.name.toLowerCase()))

    for (const empName of employeeNames || []) {
      if (result.length >= 3) break
      if (!seen.has(empName.toLowerCase())) {
        seen.add(empName.toLowerCase())
        result.push({
          name: empName,
          invoiceCount: 0,
          totalExclVat: 0,
          totalCommission: 0,
        })
      }
    }

    return result.slice(0, 3)
  }, [allInvoices, invoices, employeeNames])

  const maxAgentSales = Math.max(
    1,
    ...topAgents.map((a) => a.totalExclVat || 0)
  )

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(agentCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="space-y-5">
      {/* Row 1: Hero Sky Banner + Dark Navy Commission Wallet Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Hero Banner (8 cols) */}
        <div className="xl:col-span-8 relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#b8e4ff] via-[#52beff] to-[#0ea5e9] shadow-md min-h-[188px] flex items-center animate-fade-up">
          {/* Animated Shimmer Light Sweep */}
          <div className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-sweep" />

          {/* Left Copy */}
          <div className="relative z-10 p-6 sm:p-8 max-w-md space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 backdrop-blur-xs px-3 py-1 text-[11px] font-extrabold text-[#0c2d57] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0284c7]" />
              Air Dream Travel &amp; Tourism
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#07254e] tracking-tight leading-tight">
              Together We Grow
            </h2>
            <p className="text-sm font-semibold text-[#0c2d57]/90">
              Create Tax Invoices &bull; Track Sales &bull; Earn Commission
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onNewInvoice}
                className="inline-flex items-center gap-2 rounded-xl bg-[#07254e] hover:bg-[#0c3975] text-white text-xs font-extrabold px-4 py-2.5 shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-sky-300" />
                Generate New Invoice
              </button>
            </div>
          </div>

          {/* Right Animated Airplane Artwork from admindashboard.jpeg */}
          <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-[52%] pointer-events-none overflow-hidden">
            <img
              src="/hero-airplane.png"
              alt="Air Dream Airplane"
              className="w-full h-full object-cover object-center animate-plane-float [mask-image:linear-gradient(to_right,transparent_0%,black_28%)]"
            />
          </div>
        </div>

        {/* Dark Navy Wallet Card (4 cols) */}
        <div className="xl:col-span-4 rounded-2xl bg-gradient-to-br from-[#07254e] to-[#0c3369] text-white p-5 sm:p-6 shadow-lg flex flex-col justify-between gap-4 animate-fade-up animate-delay-1">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0ea5e9] flex items-center justify-center shadow-md flex-shrink-0">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold text-sky-200">
                {isAdmin ? 'Net Company Earnings' : 'Available Commission'}
              </p>
              <p className="text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums">
                AED {formatMoney(isAdmin ? metrics.netCompany : metrics.totalCommission)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-sky-200/90">
              {isAdmin ? 'Your Admin Portal Code' : 'Your Agent Code'}
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl border border-dashed border-sky-300/60 bg-white/5 px-3 py-2 text-center font-extrabold tracking-wider text-sm">
                {agentCode}
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0ea5e9] hover:bg-sky-400 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition cursor-pointer"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: 4 Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PastelStatCard
          delayClass="animate-delay-1"
          bgClass="bg-[#e8f4ff] border-[#cce5ff]"
          iconBg="bg-[#0ea5e9]"
          icon={<Users className="w-5 h-5 text-white" />}
          label="Total Invoices"
          value={String(metrics.totalCount)}
          trend={`↑ ${isAdmin ? 'All Staff' : 'Your Sales'}`}
          trendColor="text-emerald-600"
        />
        <PastelStatCard
          delayClass="animate-delay-2"
          bgClass="bg-[#e4faef] border-[#bcf0d6]"
          iconBg="bg-emerald-500"
          icon={<CheckCircle2 className="w-5 h-5 text-white" />}
          label="Paid Bookings"
          value={String(metrics.paidCount)}
          trend={`↑ ${metrics.paidPct}% settled`}
          trendColor="text-emerald-600"
        />
        <PastelStatCard
          delayClass="animate-delay-3"
          bgClass="bg-[#fff3e2] border-[#ffe0b8]"
          iconBg="bg-amber-500"
          icon={<Clock className="w-5 h-5 text-white" />}
          label="Pending Balance"
          value={String(metrics.pendingCount)}
          trend="Open invoices"
          trendColor="text-amber-700"
        />
        <PastelStatCard
          delayClass="animate-delay-4"
          bgClass="bg-[#f2ebff] border-[#dfd0ff]"
          iconBg="bg-violet-500"
          icon={<Wallet className="w-5 h-5 text-white" />}
          label={isAdmin ? 'Total Gross Sales' : 'Total Commission'}
          value={`AED ${formatMoney(isAdmin ? metrics.totalGrand : metrics.totalCommission, 0)}`}
          trend={`↑ ${currentYear}`}
          trendColor="text-emerald-600"
        />
      </div>

      {/* Row 3: Monthly Sales Performance Chart + Top Performing Agents */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Sales Performance Bar Chart (7 cols) */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-fade-up animate-delay-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-[#0284c7]" />
              <h3 className="text-base font-extrabold text-[#07254e]">
                Monthly Sales Performance
              </h3>
            </div>
            <select
              value={rangeMode}
              onChange={(e) => setRangeMode(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0c1e3e] outline-none focus:border-[#0ea5e9]"
            >
              <option value="6m">Last 6 Months</option>
              <option value="12m">Full Year ({currentYear})</option>
            </select>
          </div>

          <div className="h-60 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 px-2 border-b border-slate-200 bg-gradient-to-b from-slate-50/50 to-white rounded-xl">
            {monthlyData.map((m, idx) => {
              const val = Math.round(m.grandTotal)
              const barPx = val > 0 ? Math.max(18, Math.round((val / maxBarValue) * 165)) : 8
              return (
                <div
                  key={m.label}
                  className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full group"
                >
                  <span className="text-[11px] font-extrabold text-[#07254e] tabular-nums transition-transform group-hover:-translate-y-0.5">
                    {val > 0 ? val.toLocaleString() : '0'}
                  </span>
                  <div
                    style={{
                      height: `${barPx}px`,
                      animationDelay: `${idx * 75}ms`,
                    }}
                    className={`w-full max-w-[44px] rounded-t-lg animate-bar-grow transition-all duration-300 group-hover:brightness-110 ${
                      val > 0
                        ? 'bg-gradient-to-t from-[#0284c7] to-[#38bdf8] shadow-sm'
                        : 'bg-slate-200/80'
                    }`}
                    title={`${m.label} ${currentYear}: AED ${formatMoney(m.grandTotal)} (${m.invoiceCount} invoices)`}
                  />
                  <span className="text-xs font-bold text-slate-600 pt-1">
                    {m.label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        {/* Top Performing Agents Card (5 cols - matching uploaded image) */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between animate-fade-up animate-delay-3">
          <div className="bg-[#0c2d57] text-white px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-white" />
              <h3 className="text-base font-extrabold tracking-tight">
                Top Performing Agents
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('employee')}
              className="inline-flex items-center gap-1 text-xs font-bold text-sky-100 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-center space-y-4">
            {topAgents.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No agent sales recorded yet.
              </div>
            ) : (
              topAgents.map((agent, idx) => {
                const rank = idx + 1
                const barColors = [
                  'bg-emerald-500',
                  'bg-[#0ea5e9]',
                  'bg-violet-500',
                ]
                const amountColors = [
                  'text-emerald-700',
                  'text-emerald-700',
                  'text-[#0c2d57]',
                ]
                const pct =
                  agent.totalExclVat > 0
                    ? Math.max(
                        18,
                        Math.round((agent.totalExclVat / maxAgentSales) * 92)
                      )
                    : 8

                return (
                  <button
                    key={agent.name}
                    type="button"
                    onClick={() =>
                      onInspectEmployee
                        ? onInspectEmployee(agent.name)
                        : onNavigate('employee')
                    }
                    className="w-full flex items-center justify-between gap-3 p-2 -mx-2 rounded-2xl hover:bg-sky-50/70 transition text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <RankMedal rank={rank} />
                      <AgentAvatar name={agent.name} rank={rank} />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-[#0c2d57] truncate group-hover:text-[#0284c7] transition-colors">
                          {agent.name}
                        </p>

                        <div className="mt-1.5 h-2 w-full max-w-[190px] rounded-full bg-slate-200/80 overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full transition-all duration-700 ${barColors[idx] || 'bg-sky-500'}`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p
                        className={`text-sm font-extrabold tabular-nums ${amountColors[idx] || 'text-[#0c2d57]'}`}
                      >
                        AED {formatMoney(agent.totalExclVat, 0)}
                      </p>
                      <div className="mt-1 h-1.5 w-16 ml-auto rounded-full bg-emerald-100/80" />
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </section>
      </div>

      {/* Row 4: Recent Invoices List */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-fade-up animate-delay-3">
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#07254e]" />
              <h3 className="text-base font-extrabold text-[#07254e]">
                Recent Invoices
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenSavedDrawer}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0284c7] hover:underline cursor-pointer"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {metrics.recent.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No invoices generated yet. Click <strong>Generate New Invoice</strong> to create your first customer invoice!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
              {metrics.recent.map(({ inv, sum, status }) => {
                const firstDesc =
                  inv.items?.find((r) => r.descriptionEn?.trim())?.descriptionEn ||
                  'Travel Service'
                const badgeStyle =
                  status === 'PAID'
                    ? 'bg-emerald-100 text-emerald-700'
                    : status === 'PARTIALLY PAID'
                      ? 'bg-sky-100 text-sky-700'
                      : 'bg-amber-100 text-amber-700'
                const badgeLabel =
                  status === 'PAID'
                    ? 'Confirmed'
                    : status === 'PARTIALLY PAID'
                      ? 'Processing'
                      : 'Pending'
                const currency = inv.invoiceInfo?.currency || 'AED'

                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onViewInvoice(inv)}
                    className="w-full py-2.5 px-3 rounded-xl border border-transparent hover:border-sky-100 hover:bg-sky-50/70 transition flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryBadge description={firstDesc} />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#07254e] truncate group-hover:text-[#0284c7] transition-colors">
                          {inv.customer?.name || firstDesc}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 truncate">
                          Booking #{inv.invoiceInfo?.invoiceNo || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeStyle}`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-sm font-extrabold text-[#07254e] tabular-nums">
                        {currency} {formatMoney(sum.grandTotal, 0)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 4: 5 Bottom Quick-Action Icon Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 animate-fade-up animate-delay-4">
        <QuickActionCard
          icon={<FilePlus2 className="w-6 h-6 text-[#0284c7]" />}
          label="Create New Invoice"
          onClick={onNewInvoice}
        />
        <QuickActionCard
          icon={<Receipt className="w-6 h-6 text-[#0284c7]" />}
          label={`Payment Receipts (${receiptsCount})`}
          onClick={() => onNavigate('receipts')}
        />
        <QuickActionCard
          icon={<Tag className="w-6 h-6 text-[#0284c7]" />}
          label="Products & Commission"
          onClick={() => onNavigate('products')}
        />
        <QuickActionCard
          icon={<Calculator className="w-6 h-6 text-[#0284c7]" />}
          label="Commission Calculator"
          onClick={() => onNavigate('calculator')}
        />
        <QuickActionCard
          icon={<BarChart3 className="w-6 h-6 text-[#0284c7]" />}
          label={isAdmin ? 'Company Reports' : 'My Commissions'}
          onClick={() => onNavigate(isAdmin ? 'company' : 'employee')}
        />
      </div>
    </div>
  )
}

function PastelStatCard({
  delayClass,
  bgClass,
  iconBg,
  icon,
  label,
  value,
  trend,
  trendColor,
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md animate-fade-up ${delayClass} ${bgClass}`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm flex-shrink-0 ${iconBg}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-600 truncate">{label}</p>
          <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
            <span className="text-xl font-extrabold text-[#07254e] tabular-nums">
              {value}
            </span>
            <span className={`text-[11px] font-bold ${trendColor}`}>
              {trend}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function QuickActionCard({ icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-md hover:border-[#38bdf8] hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer group"
    >
      <div className="w-11 h-11 rounded-2xl bg-sky-50 group-hover:bg-sky-100 flex items-center justify-center transition-colors">
        {icon}
      </div>
      <span className="text-xs font-extrabold text-[#07254e] leading-snug">
        {label}
      </span>
    </button>
  )
}

function CategoryBadge({ description }) {
  const lower = (description || '').toLowerCase()
  if (lower.includes('ticket') || lower.includes('flight')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
        <Plane className="w-5 h-5" />
      </div>
    )
  }
  if (lower.includes('visa')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
        <FileCheck2 className="w-5 h-5" />
      </div>
    )
  }
  return (
    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
      <Compass className="w-5 h-5" />
    </div>
  )
}

function RankMedal({ rank }) {
  const palette = {
    1: { circle: '#f59e0b', inner: '#fbbf24', ribbon: '#ef4444' },
    2: { circle: '#94a3b8', inner: '#cbd5e1', ribbon: '#64748b' },
    3: { circle: '#b45309', inner: '#d97706', ribbon: '#92400e' },
  }
  const c = palette[rank] || palette[3]
  return (
    <svg viewBox="0 0 36 42" className="w-7 h-8 flex-shrink-0">
      <path d="M11 24 L8 40 L15 35 L18 40 L18 24 Z" fill={c.ribbon} />
      <path d="M25 24 L28 40 L21 35 L18 40 L18 24 Z" fill={c.ribbon} opacity="0.85" />
      <circle cx="18" cy="16" r="13" fill={c.circle} />
      <circle cx="18" cy="16" r="10.5" fill={c.inner} />
      <text
        x="18"
        y="20.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="12"
        fontWeight="900"
      >
        {rank}
      </text>
    </svg>
  )
}

function AgentAvatar({ name, rank }) {
  const parts = String(name || 'A').trim().split(/\s+/)
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : String(name || 'A').slice(0, 2).toUpperCase()

  const gradients = {
    1: 'from-sky-500 to-blue-800',
    2: 'from-indigo-500 to-slate-800',
    3: 'from-cyan-500 to-teal-800',
  }

  return (
    <div
      className={`w-11 h-11 rounded-full bg-gradient-to-br ${gradients[rank] || gradients[1]} text-white font-extrabold text-sm flex items-center justify-center flex-shrink-0 ring-2 ring-slate-100 shadow-xs`}
    >
      {initials}
    </div>
  )
}
