import React, { useState } from 'react'
import {
  ShieldCheck,
  UserCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import { AirDreamLogo } from './BrandArtwork'

export default function LoginPage({ employeeOptions = [], onLogin }) {
  const [role, setRole] = useState('admin') // 'admin' | 'employee'
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isAdminTab = role === 'admin'

  const handleSwitchRole = (nextRole) => {
    if (nextRole === role) return
    setRole(nextRole)
    setIdentifier('')
    setPassword('')
    setError('')
    setShowPassword(false)
  }

  const handleFillDemo = () => {
    setError('')
    if (isAdminTab) {
      setIdentifier('admin')
      setPassword('admin123')
    } else {
      setIdentifier('Hariom Kumar')
      setPassword('emp123')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await onLogin({
        role,
        identifier,
        password,
      })
      if (!result.ok) {
        setError(
          result.error ||
            (isAdminTab
              ? 'Invalid admin username or password'
              : 'Invalid employee name/username or password')
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50/70 to-slate-200 flex flex-col justify-center py-8 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-200/80">
            <AirDreamLogo compact />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0c1e3e] tracking-tight pt-1">
            Air Dream Travel &amp; Tourism
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Sign in to access Tax Invoices, Employee Commissions &amp; Company Accounts
          </p>
        </div>

        {/* Single Login Card with Admin / Employee Switch */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Role Switch Bar */}
          <div className="p-3 bg-slate-100 border-b border-slate-200">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => handleSwitchRole('admin')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  isAdminTab
                    ? 'bg-[#0c2d57] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Login</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchRole('employee')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  !isAdminTab
                    ? 'bg-[#0284c7] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Employee Login</span>
              </button>
            </div>
          </div>

          {/* Active Portal Banner */}
          <div
            className={`px-6 py-4 text-white flex items-center justify-between transition-colors ${
              isAdminTab
                ? 'bg-[#0c2d57]'
                : 'bg-gradient-to-r from-[#0284c7] to-[#0ea5e9]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                {isAdminTab ? (
                  <ShieldCheck className="w-5 h-5 text-sky-300" />
                ) : (
                  <UserCheck className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h2 className="text-base font-extrabold leading-tight">
                  {isAdminTab ? 'Admin Portal' : 'Employee Portal'}
                </h2>
                <p className="text-[11px] text-sky-100">
                  {isAdminTab
                    ? 'Full access to invoices, staff & company dashboard'
                    : 'Create invoices & view your commission dashboard'}
                </p>
              </div>
            </div>
          </div>

          {/* Single Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isAdminTab ? 'Admin Username' : 'Employee Name or Username'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  list={isAdminTab ? undefined : 'single-login-employee-list'}
                  placeholder={
                    isAdminTab ? 'admin' : 'e.g. Hariom Kumar or hariom'
                  }
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                />
                {!isAdminTab && (
                  <datalist id="single-login-employee-list">
                    {employeeOptions.map((emp) => (
                      <option key={emp.id || emp.username} value={emp.name} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={
                    isAdminTab
                      ? 'Enter admin password'
                      : 'Enter employee password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl text-white font-bold py-3 px-4 text-sm shadow-md transition cursor-pointer disabled:opacity-60 ${
                isAdminTab
                  ? 'bg-[#0c2d57] hover:bg-[#092244]'
                  : 'bg-[#0284c7] hover:bg-[#0369a1]'
              }`}
            >
              <LogIn className="w-4 h-4 text-sky-200" />
              {loading
                ? 'Signing In...'
                : isAdminTab
                  ? 'Login as Admin'
                  : 'Login as Employee'}
            </button>
          </form>

          {/* Demo Credentials Bar */}
          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
            <div className="text-slate-600">
              {isAdminTab ? (
                <>
                  Demo: <span className="font-bold text-[#0c1e3e]">admin</span> /{' '}
                  <span className="font-bold text-[#0c1e3e]">admin123</span>
                </>
              ) : (
                <>
                  Demo: <span className="font-bold text-[#0c1e3e]">hariom</span> /{' '}
                  <span className="font-bold text-[#0c1e3e]">emp123</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="inline-flex items-center gap-1 text-[#0284c7] font-bold hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Fill Demo
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
