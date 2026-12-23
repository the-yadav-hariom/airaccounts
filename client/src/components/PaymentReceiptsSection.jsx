import React, { useMemo, useRef, useState } from 'react'
import {
  Upload,
  FileText,
  Eye,
  Trash2,
  Download,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Receipt,
  Image as ImageIcon,
  User,
  Phone,
  Calendar,
  Hash,
  UserCheck,
} from 'lucide-react'
import {
  computeEmployeeCommission,
  computeInvoiceSummary,
  findInvoiceByNumber,
  formatDisplayDate,
  formatMoney,
  getTodayISO,
} from '../utils/invoiceMath'

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB

export default function PaymentReceiptsSection({
  receipts = [],
  invoices = [],
  session,
  isAdmin = false,
  onSaveReceipt,
  onUpdateInvoicePayment,
  onDeleteReceipt,
}) {
  const [invoiceNo, setInvoiceNo] = useState('')
  const [amount, setAmount] = useState('')
  const [amountEditedManually, setAmountEditedManually] = useState(false)
  const [paymentDate, setPaymentDate] = useState(getTodayISO)
  const [updateInvoicePaid, setUpdateInvoicePaid] = useState(true)
  const [fileName, setFileName] = useState('')
  const [fileType, setFileType] = useState('')
  const [fileDataUrl, setFileDataUrl] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [uploading, setUploading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewReceipt, setPreviewReceipt] = useState(null)

  const fileInputRef = useRef(null)

  const invoiceNoSuggestions = useMemo(() => {
    const list = []
    for (const inv of invoices || []) {
      const no = String(inv.invoiceInfo?.invoiceNo || '').trim()
      if (no) {
        list.push({
          no,
          customer: inv.customer?.name || 'Customer',
        })
      }
    }
    return list
  }, [invoices])

  const matchedInvoice = useMemo(
    () => findInvoiceByNumber(invoices, invoiceNo),
    [invoices, invoiceNo]
  )

  const matchedDetails = useMemo(() => {
    if (!matchedInvoice) return null
    const summary = computeInvoiceSummary(matchedInvoice)
    const comm = computeEmployeeCommission(matchedInvoice, summary)
    const services = (matchedInvoice.items || [])
      .filter((r) => r.descriptionEn?.trim() && (Number(r.qty) > 0 || Number(r.unitPrice) > 0))
      .map((r) => r.descriptionEn.trim())
    const currency = matchedInvoice.invoiceInfo?.currency || 'AED'
    return {
      summary,
      comm,
      currency,
      servicesText: services.join(', ') || 'Travel Services',
      suggestedPay:
        summary.balanceDue > 0 ? summary.balanceDue : summary.grandTotal,
    }
  }, [matchedInvoice])

  const handleInvoiceNoChange = (val) => {
    setInvoiceNo(val)
    const found = findInvoiceByNumber(invoices, val)
    if (found && !amountEditedManually) {
      const sum = computeInvoiceSummary(found)
      const due = sum.balanceDue > 0 ? sum.balanceDue : sum.grandTotal
      setAmount(due > 0 ? due.toFixed(2) : '')
    } else if (!found && !amountEditedManually) {
      setAmount('')
    }
  }

  const handleFileChange = (e) => {
    setErrorMsg('')
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg('File size must be under 5 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setFileName(file.name)
      setFileType(file.type || '')
      setFileDataUrl(String(reader.result || ''))
    }
    reader.onerror = () => {
      setErrorMsg('Failed to read selected receipt file.')
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    const cleanNo = invoiceNo.trim()
    if (!cleanNo) {
      setErrorMsg('Please enter Invoice No.')
      return
    }
    const paidNum = Number(amount)
    if (!amount || !Number.isFinite(paidNum) || paidNum <= 0) {
      setErrorMsg('Please enter a valid Paid Amount.')
      return
    }
    if (!paymentDate) {
      setErrorMsg('Please select Date.')
      return
    }
    if (!fileDataUrl || !fileName) {
      setErrorMsg('Please choose a receipt image.')
      return
    }

    const autoCustomerName =
      matchedInvoice?.customer?.name?.trim() || `Invoice #${cleanNo}`
    const autoTransactionId =
      matchedInvoice?.payment?.reference?.trim() ||
      matchedInvoice?.customer?.trn?.trim() ||
      `INV-${cleanNo}`

    setUploading(true)
    try {
      const res = await onSaveReceipt({
        customerName: autoCustomerName,
        transactionId: autoTransactionId,
        invoiceNo: cleanNo,
        amount: paidNum,
        paymentDate,
        uploadedBy: session?.name || 'Staff',
        fileName,
        fileType,
        fileDataUrl,
      })

      if (!res?.ok) {
        setErrorMsg(res?.error || 'Could not upload payment receipt.')
        return
      }

      if (matchedInvoice && updateInvoicePaid && onUpdateInvoicePayment) {
        await onUpdateInvoicePayment(matchedInvoice, paidNum)
      }

      setInvoiceNo('')
      setAmount('')
      setAmountEditedManually(false)
      setPaymentDate(getTodayISO())
      setFileName('')
      setFileType('')
      setFileDataUrl('')
      if (fileInputRef.current) fileInputRef.current.value = ''

      setSuccessMsg(
        `Payment receipt saved for Invoice #${cleanNo} (${autoCustomerName}).`
      )
      setTimeout(() => setSuccessMsg(''), 3500)
    } finally {
      setUploading(false)
    }
  }

  const filteredReceipts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return receipts
    return receipts.filter(
      (r) =>
        (r.invoiceNo || '').toLowerCase().includes(q) ||
        (r.customerName || '').toLowerCase().includes(q) ||
        (r.transactionId || '').toLowerCase().includes(q)
    )
  }, [receipts, searchQuery])

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-up">
      {/* Header */}
      <div className="bg-[#07254e] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Receipt className="w-5 h-5 text-sky-300" />
          <div>
            <h3 className="text-base font-extrabold tracking-tight leading-tight">
              Upload Payment Receipt
            </h3>
            <p className="text-[11px] text-sky-200">
              Enter Invoice No. to automatically load customer &amp; billing details, then upload the receipt image.
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold text-sky-100">
          {receipts.length} Receipt{receipts.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="p-5 space-y-6">
        {/* Upload Form: Only Invoice No., Paid Amount, Date, Choose Receipt Image */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-sky-200 bg-sky-50/45 p-4 sm:p-5 space-y-4"
        >
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Invoice No. (4 Digits) *
              </label>
              <input
                type="text"
                required
                list="receipt-invoice-nos"
                placeholder="e.g. 4821"
                value={invoiceNo}
                onChange={(e) => handleInvoiceNoChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold tracking-wider outline-none focus:border-[#0284c7]"
              />
              <datalist id="receipt-invoice-nos">
                {invoiceNoSuggestions.map((item) => (
                  <option
                    key={item.no}
                    value={item.no}
                    label={`${item.no} — ${item.customer}`}
                  />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Paid Amount ({matchedDetails?.currency || 'AED'}) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value)
                  setAmountEditedManually(true)
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#0284c7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0284c7]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Receipt Image *
              </label>
              <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#0284c7] bg-white hover:bg-sky-50 px-3.5 py-2.5 text-xs font-extrabold text-[#0284c7] cursor-pointer transition">
                <Upload className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">
                  {fileName ? fileName : 'Choose Receipt Image'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Auto-Loaded Invoice Data Panel */}
          {matchedInvoice && matchedDetails ? (
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Invoice #{matchedInvoice.invoiceInfo?.invoiceNo} Auto-Loaded
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Services: <span className="text-[#07254e]">{matchedDetails.servicesText}</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <User className="w-3 h-3" /> Customer
                  </span>
                  <p className="font-extrabold text-[#07254e] mt-0.5 truncate">
                    {matchedInvoice.customer?.name || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Contact
                  </span>
                  <p className="font-bold text-slate-700 mt-0.5 truncate">
                    {matchedInvoice.customer?.contactNumber || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <Hash className="w-3 h-3" /> Customer TRN
                  </span>
                  <p className="font-bold text-slate-700 mt-0.5 truncate">
                    {matchedInvoice.customer?.trn || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <UserCheck className="w-3 h-3" /> Staff / Supplier
                  </span>
                  <p className="font-bold text-slate-700 mt-0.5 truncate">
                    {matchedDetails.comm.employeeName} ({matchedDetails.comm.supplierName})
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Grand Total
                  </span>
                  <p className="font-extrabold text-[#07254e] mt-0.5 tabular-nums">
                    {formatMoney(matchedDetails.summary.grandTotal)} {matchedDetails.currency}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Balance Due</span>
                  <p className="font-extrabold text-amber-700 mt-0.5 tabular-nums">
                    {formatMoney(matchedDetails.summary.balanceDue)} {matchedDetails.currency}
                  </p>
                </div>
              </div>

              {onUpdateInvoicePayment && matchedDetails.summary.balanceDue > 0 && (
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={updateInvoicePaid}
                    onChange={(e) => setUpdateInvoicePaid(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#0284c7]"
                  />
                  <span>
                    Also add this Paid Amount to Invoice #{matchedInvoice.invoiceInfo?.invoiceNo} balance
                  </span>
                </label>
              )}
            </div>
          ) : (
            invoiceNo.trim() !== '' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-semibold text-amber-800">
                No saved invoice found matching #{invoiceNo.trim()} — receipt will still save under Invoice #{invoiceNo.trim()}.
              </div>
            )
          )}

          {/* Selected Receipt Image Preview + Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 min-w-0">
              {fileName && (
                <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-[#07254e] bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  {fileType.startsWith('image/') && fileDataUrl ? (
                    <img
                      src={fileDataUrl}
                      alt="Preview"
                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                    />
                  ) : (
                    <FileText className="w-5 h-5 text-[#0284c7] flex-shrink-0" />
                  )}
                  <span className="truncate max-w-[200px]">{fileName}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#07254e] hover:bg-[#0c356e] text-white text-xs sm:text-sm font-extrabold px-5 py-2.5 shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-4 h-4 text-sky-300" />
              {uploading ? 'Uploading...' : 'Upload Payment Receipt'}
            </button>
          </div>
        </form>

        {/* Uploaded Receipts List */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-[#07254e]">
              Uploaded Payment Receipts
            </h4>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Invoice No. or Customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs outline-none focus:border-[#0284c7] focus:bg-white"
              />
            </div>
          </div>

          {filteredReceipts.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              No payment receipts uploaded yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs sm:text-sm border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-3">Receipt</th>
                    <th className="py-2.5 px-3">Invoice No.</th>
                    <th className="py-2.5 px-3">Customer (Auto)</th>
                    <th className="py-2.5 px-3 text-right">Paid Amount</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Uploaded By</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReceipts.map((r) => {
                    const isImage =
                      (r.fileType || '').startsWith('image/') ||
                      (r.fileDataUrl || '').startsWith('data:image/')
                    return (
                      <tr key={r.id} className="hover:bg-sky-50/40">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setPreviewReceipt(r)}
                            className="inline-flex items-center gap-2 text-left cursor-pointer group"
                          >
                            {isImage ? (
                              <img
                                src={r.fileDataUrl}
                                alt={r.fileName}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 group-hover:scale-105 transition"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-[#0284c7]">
                                <FileText className="w-4 h-4" />
                              </div>
                            )}
                            <span className="text-xs font-semibold text-slate-600 max-w-[120px] truncate group-hover:text-[#0284c7]">
                              {r.fileName}
                            </span>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-extrabold text-[#0284c7] tabular-nums">
                          #{r.invoiceNo || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#07254e]">
                          {r.customerName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold tabular-nums text-emerald-700">
                          {r.amount > 0 ? `AED ${formatMoney(r.amount)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {formatDisplayDate(r.paymentDate) || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {r.uploadedBy || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewReceipt(r)}
                              title="View Receipt"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#07254e] hover:bg-[#0c356e] text-white text-xs font-bold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            <a
                              href={r.fileDataUrl}
                              download={r.fileName || 'receipt'}
                              title="Download Receipt"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                            {(isAdmin || r.uploadedBy === session?.name) && (
                              <button
                                type="button"
                                onClick={() => onDeleteReceipt(r.id)}
                                title="Delete Receipt"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Receipt Preview Lightbox Modal */}
      {previewReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-[#07254e] text-white px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <ImageIcon className="w-4 h-4 text-sky-300 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate">
                    Invoice #{previewReceipt.invoiceNo || '—'} &bull;{' '}
                    {previewReceipt.customerName}
                  </p>
                  <p className="text-[11px] text-sky-200 truncate">
                    {previewReceipt.fileName} &bull; Paid AED{' '}
                    {formatMoney(previewReceipt.amount)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReceipt(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center">
              {(previewReceipt.fileType || '').startsWith('image/') ||
              (previewReceipt.fileDataUrl || '').startsWith('data:image/') ? (
                <img
                  src={previewReceipt.fileDataUrl}
                  alt={previewReceipt.fileName}
                  className="max-w-full max-h-[70vh] rounded-xl shadow-md object-contain bg-white"
                />
              ) : (
                <iframe
                  title={previewReceipt.fileName}
                  src={previewReceipt.fileDataUrl}
                  className="w-full h-[70vh] rounded-xl bg-white border border-slate-200"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
