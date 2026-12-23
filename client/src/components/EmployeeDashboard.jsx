import React, { useEffect, useMemo, useState } from 'react'
import {
  Users,
  Calendar,
  Eye,
  Edit3,
  Award,
  FileText,
  Wallet,
  TrendingUp,
  RotateCcw,
  UserPlus,
  Trash2,
  FileDown,
} from 'lucide-react'
import {
  computeEmployeeCommission,
  computeEmployeeStats,
  computeInvoiceSummary,
  filterInvoicesByDateRange,
  formatDisplayDate,
  formatMoney,
  getInvoiceDateISO,
  getPaymentStatus,
  getTodayISO,
} from '../utils/invoiceMath'

export default function EmployeeDashboard({
  invoices,
  employeeNames,
  initialSelectedEmployee = 'ALL',
  lockedEmployeeName = '',
  isAdmin = false,
  employeeAccounts = [],
  onAddEmployee,
  onDeleteEmployee,
  onViewInvoice,
  onEditInvoice,
  onDownloadPdf,
}) {
  const [selectedEmployee, setSelectedEmployee] = useState(
    lockedEmployeeName || initialSelectedEmployee || 'ALL'
  )
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [showManageStaff, setShowManageStaff] = useState(false)
  const [newEmpName, setNewEmpName] = useState('')
  const [newEmpUser, setNewEmpUser] = useState('')
  const [newEmpPass, setNewEmpPass] = useState('')
  const [staffError, setStaffError] = useState('')

  useEffect(() => {
    if (lockedEmployeeName) {
      setSelectedEmployee(lockedEmployeeName)
    } else if (initialSelectedEmployee) {
      setSelectedEmployee(initialSelectedEmployee)
    }
  }, [initialSelectedEmployee, lockedEmployeeName])

  const applyPreset = (preset) => {
    const today = getTodayISO()
    const [yyyy, mm] = today.split('-')
    if (preset === 'all') {
      setFromDate('')
      setToDate('')
    } else if (preset === 'today') {
      setFromDate(today)
      setToDate(today)
    } else if (preset === 'month') {
      setFromDate(`${yyyy}-${mm}-01`)
      setToDate(today)
    } else if (preset === 'year') {
      setFromDate(`${yyyy}-01-01`)
      setToDate(today)
    } else if (preset === '30d') {
      const d = new Date()
      d.setDate(d.getDate() - 29)
      const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      setFromDate(start)
      setToDate(today)
    }
  }

  const rangeInvoices = useMemo(
    () => filterInvoicesByDateRange(invoices, fromDate, toDate),
    [invoices, fromDate, toDate]
  )

  const employeeStats = useMemo(
    () => computeEmployeeStats(rangeInvoices),
    [rangeInvoices]
  )

  const allEmployeeOptions = useMemo(() => {
    const map = new Map()
    for (const name of employeeNames || []) {
      map.set(name.toLowerCase(), name)
    }
    for (const stat of employeeStats) {
      if (!map.has(stat.name.toLowerCase())) {
        map.set(stat.name.toLowerCase(), stat.name)
      }
    }
    return [...map.values()]
  }, [employeeNames, employeeStats])

  const effectiveSelectedEmployee = lockedEmployeeName || selectedEmployee

  const filteredEntries = useMemo(() => {
    const rows = []
    for (const inv of rangeInvoices) {
      const summary = computeInvoiceSummary(inv)
      const commission = computeEmployeeCommission(inv, summary)
      if (
        effectiveSelectedEmployee !== 'ALL' &&
        commission.employeeName.toLowerCase() !== effectiveSelectedEmployee.toLowerCase()
      ) {
        continue
      }
      rows.push({
        invoice: inv,
        summary,
        commission,
        date: getInvoiceDateISO(inv),
      })
    }
    return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [rangeInvoices, effectiveSelectedEmployee])

  const handleCreateEmployee = async (e) => {
    e.preventDefault()
    setStaffError('')
    if (!onAddEmployee) return
    const res = await onAddEmployee({
      name: newEmpName,
      username: newEmpUser,
      password: newEmpPass,
    })
    if (!res.ok) {
      setStaffError(res.error || 'Could not add employee')
      return
    }
    setNewEmpName('')
    setNewEmpUser('')
    setNewEmpPass('')
  }

  const totals = useMemo(() => {
    return filteredEntries.reduce(
      (acc, entry) => {
        acc.count += 1
        acc.exclVat += entry.summary.totalExclVat
        acc.grandTotal += entry.summary.grandTotal
        acc.paid += entry.summary.amountPaid
        acc.balance += entry.summary.balanceDue
        acc.commission += entry.commission.commissionAmount
        return acc
      },
      { count: 0, exclVat: 0, grandTotal: 0, paid: 0, balance: 0, commission: 0 }
    )
  }, [filteredEntries])

  const statusBadge = {
    PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'PARTIALLY PAID': 'bg-amber-100 text-amber-800 border-amber-200',
    UNPAID: 'bg-rose-100 text-rose-800 border-rose-200',
    DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  }

  return (
    <div className="space-y-6">
      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0c1e3e] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0284c7]" />
              Employee Commission &amp; Invoice Dashboard
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Select an employee and a date-to-date range to see every invoice and total commission earned.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowManageStaff((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0c2d57] text-white text-xs font-bold hover:bg-[#092244] transition cursor-pointer mr-1"
              >
                <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                {showManageStaff ? 'Hide Staff Logins' : 'Manage Employee Logins'}
              </button>
            )}
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'month', label: 'This Month' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'year', label: 'This Year' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 text-xs font-bold text-slate-700 transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {isAdmin && showManageStaff && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-4">
            <h3 className="text-sm font-extrabold text-[#0c1e3e]">
              Add Employee Login Account
            </h3>
            {staffError && (
              <p className="text-xs font-semibold text-rose-600">{staffError}</p>
            )}
            <form
              onSubmit={handleCreateEmployee}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ali Hassan"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#0284c7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ali"
                  value={newEmpUser}
                  onChange={(e) => setNewEmpUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#0284c7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="text"
                  required
                  placeholder="emp123"
                  value={newEmpPass}
                  onChange={(e) => setNewEmpPass(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#0284c7]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white px-3.5 py-2 text-xs font-bold transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Employee
              </button>
            </form>

            {employeeAccounts.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {employeeAccounts.map((emp) => (
                  <div
                    key={emp.id}
                    className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs"
                  >
                    <span className="font-bold text-[#0c1e3e]">{emp.name}</span>
                    <span className="text-slate-400">({emp.username})</span>
                    {onDeleteEmployee && (
                      <button
                        type="button"
                        onClick={() => onDeleteEmployee(emp.id)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove employee login"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {lockedEmployeeName ? 'Logged-in Employee' : 'Select Employee'}
            </label>
            {lockedEmployeeName ? (
              <div className="w-full rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-sm font-bold text-[#0c2d57]">
                {lockedEmployeeName}
              </div>
            ) : (
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
              >
                <option value="ALL">All Employees ({allEmployeeOptions.length})</option>
                {allEmployeeOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0284c7]" />
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0284c7]" />
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSelectedEmployee('ALL')
                setFromDate('')
                setToDate('')
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<FileText className="w-5 h-5 text-[#0284c7]" />}
          label={
            selectedEmployee === 'ALL'
              ? 'Total Invoices (All Staff)'
              : `${selectedEmployee} — Invoices`
          }
          value={String(totals.count)}
          sub={
            fromDate || toDate
              ? `${fromDate ? formatDisplayDate(fromDate) : 'Start'} → ${toDate ? formatDisplayDate(toDate) : 'Today'}`
              : 'All dates included'
          }
        />
        <KpiCard
          icon={<TrendingUp className="w-5 h-5 text-indigo-600" />}
          label="Total Sales (Excl. VAT)"
          value={`${formatMoney(totals.exclVat)} AED`}
          sub={`Grand Total: ${formatMoney(totals.grandTotal)} AED`}
        />
        <KpiCard
          icon={<Award className="w-5 h-5 text-emerald-600" />}
          label="Commission Earned"
          value={`${formatMoney(totals.commission)} AED`}
          sub={
            totals.count > 0
              ? `Avg ${formatMoney(totals.commission / totals.count)} AED / invoice`
              : 'No invoices in range'
          }
          highlight
        />
        <KpiCard
          icon={<Wallet className="w-5 h-5 text-amber-600" />}
          label="Collected vs Balance Due"
          value={`${formatMoney(totals.paid)} AED`}
          sub={`Balance Due: ${formatMoney(totals.balance)} AED`}
        />
      </div>

      {/* Per-Employee Summary Table (Admin only — Click any employee to filter) */}
      {!lockedEmployeeName && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
          <h3 className="font-bold text-sm">
            Employee Commission Summary{' '}
            {fromDate || toDate
              ? `(${fromDate || '...'} to ${toDate || '...'})`
              : '(All Time)'}
          </h3>
          <span className="text-xs text-sky-200">
            Click an employee to inspect their invoices
          </span>
        </div>

        {employeeStats.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No invoices found for the selected date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Employee Name</th>
                  <th className="py-3 px-4 text-center">Invoices</th>
                  <th className="py-3 px-4 text-right">Sales (Excl. VAT)</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-right">Commission Earned</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeeStats.map((emp) => {
                  const isActive =
                    selectedEmployee.toLowerCase() === emp.name.toLowerCase()
                  return (
                    <tr
                      key={emp.name}
                      className={`transition ${
                        isActive ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-[#0c1e3e]">
                        {emp.name}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold">
                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-bold">
                          {emp.invoiceCount}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium">
                        {formatMoney(emp.totalExclVat)} AED
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {formatMoney(emp.grandTotal)} AED
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-extrabold text-emerald-700">
                        {formatMoney(emp.totalCommission)} AED
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEmployee(isActive ? 'ALL' : emp.name)
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            isActive
                              ? 'bg-[#0c2d57] text-white'
                              : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200'
                          }`}
                        >
                          {isActive ? 'Showing (Reset)' : 'Select Employee'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      )}

      {/* Detailed Invoice Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0c2d57] text-white px-5 py-3 flex items-center justify-between">
          <h3 className="font-bold text-sm">
            {selectedEmployee === 'ALL'
              ? 'All Employee Invoices'
              : `Invoices by ${selectedEmployee}`}
          </h3>
          <span className="text-xs text-sky-200">
            {filteredEntries.length} invoice(s)
          </span>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No invoices match the selected employee and date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Invoice No.</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Supplier</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4 text-right">Excl. VAT</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-right">Commission</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map(({ invoice, summary, commission, date }) => {
                  const currency = invoice.invoiceInfo?.currency || 'AED'
                  const status = getPaymentStatus(summary)
                  const rateLabel =
                    commission.commissionType === 'fixed'
                      ? 'Fixed'
                      : `${commission.commissionValue}%`
                  return (
                    <tr key={invoice.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-bold text-[#0284c7]">
                        {invoice.invoiceInfo?.invoiceNo || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {formatDisplayDate(date) || '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0c1e3e]">
                        {commission.employeeName}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-[#0284c7] border border-sky-200 text-xs font-bold">
                          {commission.supplierName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        {invoice.customer?.name || '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatMoney(summary.totalExclVat)} {currency}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#0c1e3e]">
                        {formatMoney(summary.grandTotal)} {currency}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <div className="font-extrabold text-emerald-700">
                          {formatMoney(commission.commissionAmount)} {currency}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold">
                          {commission.isAssigned ? rateLabel : 'Not assigned'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusBadge[status]}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditInvoice(invoice)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          {onDownloadPdf && (
                            <button
                              type="button"
                              onClick={() => onDownloadPdf(invoice)}
                              title="Download Invoice PDF"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-[#0284c7] cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              PDF
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewInvoice(invoice)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0c2d57] hover:bg-[#092244] text-xs font-semibold text-white cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function KpiCard({ icon, label, value, sub, highlight = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm ${
        highlight
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-slate-500">{label}</span>
        <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs">
          {icon}
        </div>
      </div>
      <div
        className={`text-xl font-extrabold tabular-nums ${
          highlight ? 'text-emerald-800' : 'text-[#0c1e3e]'
        }`}
      >
        {value}
      </div>
      <p className="text-xs text-slate-500 mt-1">{sub}</p>
    </div>
  )
}
