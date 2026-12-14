import React from 'react'
import { MapPin, Phone, Mail, Globe, CreditCard, Info } from 'lucide-react'
import {
  AirDreamLogo,
  TopCornerSwoosh,
  DubaiSkylineFooter,
  DigitalCompanyStamp,
} from './BrandArtwork'
import {
  computeInvoiceSummary,
  formatDisplayDate,
  formatMoney,
} from '../utils/invoiceMath'

export default function InvoicePreview({ invoice, sheetRef = null }) {
  const summary = computeInvoiceSummary(invoice)
  const currency = invoice.invoiceInfo?.currency || 'AED'

  // Show active rows if any row has Qty/Price/Discount; otherwise keep named template rows
  const activeRows = summary.rows.filter((r) => r.calc.hasActivity)
  const namedRows = summary.rows.filter(
    (r) => r.descriptionEn.trim() || r.descriptionAr.trim()
  )
  const displayRows =
    activeRows.length > 0
      ? activeRows
      : namedRows.length > 0
        ? namedRows
        : summary.rows

  // Determine VAT summary label cleanly (5% if all active rows are 5%, else generic VAT)
  const vatRates = new Set(
    displayRows.map((r) => String(r.calc.vatRate))
  )
  const singleRate = vatRates.size === 1 ? [...vatRates][0] : null
  const vatLabelEn = singleRate ? `VAT ${singleRate}%` : 'VAT'
  const vatLabelAr = singleRate
    ? `ضريبة القيمة المضافة ${singleRate}%`
    : 'ضريبة القيمة المضافة'

  // Scale down gently when printing many line items so it always stays on 1 A4 page
  const extraRows = Math.max(0, displayRows.length - 4)
  const printZoom = Math.max(0.68, Number((0.94 - extraRows * 0.045).toFixed(2)))

  return (
    <div
      ref={sheetRef}
      style={{ '--print-zoom': printZoom }}
      className="print-only-container relative mx-auto w-full max-w-[880px] bg-white shadow-xl border border-slate-200 overflow-hidden text-[#0c1e3e]"
    >
      {/* Top-Right Decorative Curve */}
      <div className="absolute top-0 right-0 z-0">
        <TopCornerSwoosh />
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-6 sm:px-9 print:px-6 pt-5 print:pt-3 pb-2 print:pb-1">
        {/* Header Section */}
        <header className="flex flex-col sm:flex-row print:flex-row items-center justify-between gap-4 print:gap-3 pb-3 print:pb-2 border-b-2 border-[#0ea5e9]">
          <div className="flex-shrink-0">
            <AirDreamLogo />
          </div>

          {/* Vertical Divider on desktop & print */}
          <div className="hidden sm:block print:block w-[1.5px] self-stretch bg-slate-300 mx-1 my-1" />

          {/* Company Contact Info */}
          <div className="flex-1 text-left space-y-1 pt-1">
            <h1 className="text-[17px] sm:text-[19px] font-extrabold text-[#0c1e3e] leading-tight">
              {invoice.company?.nameEn}
            </h1>
            <p className="font-arabic text-[15px] sm:text-[16px] font-bold text-[#1e293b] leading-snug">
              {invoice.company?.nameAr}
            </p>

            <div className="pt-1 space-y-1 text-[12px] text-slate-800 font-medium">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#0c1e3e] flex-shrink-0" />
                <span>{invoice.company?.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#0c1e3e] flex-shrink-0" />
                <span>{invoice.company?.phones}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0c1e3e] flex-shrink-0" />
                <span>{invoice.company?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#0c1e3e] flex-shrink-0" />
                <span>{invoice.company?.website}</span>
              </div>
            </div>

            {/* TRN Badge */}
            <div className="flex items-center gap-2 pt-1.5">
              <span className="inline-flex items-center justify-center rounded bg-[#0c2d57] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-white">
                TRN
              </span>
              <span className="font-bold text-[#0c1e3e]">:</span>
              <span className="min-w-[180px] border-b border-slate-500 pb-0.5 text-[12.5px] font-bold tracking-wide text-[#0c1e3e] tabular-nums">
                {invoice.company?.trn || '\u00A0'}
              </span>
            </div>
          </div>
        </header>

        {/* TAX INVOICE Banner */}
        <div className="my-4 print:my-2.5 flex items-center justify-center gap-2.5">
          <div className="h-7 w-4 bg-[#0ea5e9] -skew-x-[24deg] rounded-[2px]" />
          <div className="flex-1 max-w-[540px] bg-[#0c2d57] text-white py-1.5 px-6 rounded-[4px] flex items-center justify-center gap-3 shadow-sm">
            <span className="text-[17px] sm:text-[19px] font-extrabold tracking-[0.06em] uppercase">
              TAX INVOICE
            </span>
            <span className="text-sky-300 font-light text-lg">|</span>
            <span className="font-arabic text-[18px] sm:text-[20px] font-bold">
              فاتورة ضريبية
            </span>
          </div>
          <div className="h-7 w-4 bg-[#0ea5e9] -skew-x-[24deg] rounded-[2px]" />
        </div>

        {/* Customer Info & Invoice Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3.5 print:gap-2.5 mb-4 print:mb-2.5">
          {/* Customer Information Card */}
          <div className="rounded-lg border border-[#0c2d57]/60 overflow-hidden bg-white">
            <div className="bg-[#0c2d57] text-white px-3.5 py-1.5 flex items-center justify-between text-[12.5px] font-bold">
              <span>Customer Information /</span>
              <span className="font-arabic text-[13px]">بيانات العميل</span>
            </div>
            <div className="text-[11.5px]">
              <InfoRow
                labelEn="Customer Name"
                labelAr="اسم العميل"
                value={invoice.customer?.name}
                boldValue
              />
              <InfoRow
                labelEn="Customer TRN"
                labelAr="الرقم الضريبي للعميل"
                value={invoice.customer?.trn}
              />
              <InfoRow
                labelEn="Contact Number"
                labelAr="رقم التواصل"
                value={invoice.customer?.contactNumber}
              />
              <InfoRow
                labelEn="Address"
                labelAr="العنوان"
                value={invoice.customer?.address}
                multiline
                isLast
              />
            </div>
          </div>

          {/* Invoice Information Card */}
          <div className="rounded-lg border border-[#0c2d57]/60 overflow-hidden bg-white">
            <div className="bg-[#0c2d57] text-white px-3.5 py-1.5 flex items-center justify-between text-[12.5px] font-bold">
              <span>Invoice Information /</span>
              <span className="font-arabic text-[13px]">بيانات الفاتورة</span>
            </div>
            <div className="text-[11.5px]">
              <InfoRow
                labelEn="Invoice No."
                labelAr="رقم الفاتورة"
                value={invoice.invoiceInfo?.invoiceNo}
                boldValue
              />
              <InfoRow
                labelEn="Invoice Date"
                labelAr="تاريخ الفاتورة"
                value={formatDisplayDate(invoice.invoiceInfo?.invoiceDate)}
              />
              <InfoRow
                labelEn="Date of Supply"
                labelAr="تاريخ التوريد"
                value={formatDisplayDate(invoice.invoiceInfo?.dateOfSupply)}
              />
              <InfoRow
                labelEn="Due Date"
                labelAr="تاريخ الاستحقاق"
                value={formatDisplayDate(invoice.invoiceInfo?.dueDate)}
              />
              <InfoRow
                labelEn="Currency"
                labelAr="العملة"
                value={currency}
                boldValue
                isLast
              />
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="rounded-lg border border-[#0c2d57]/65 overflow-hidden mb-4 print:mb-2.5">
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#0c2d57] text-white text-center font-bold">
                  <th className="py-2 px-1.5 border-r border-slate-500/40 w-9">
                    <div>Sr. No.</div>
                    <div className="font-arabic text-[11px] font-semibold">م</div>
                  </th>
                  <th className="py-2 px-2.5 border-r border-slate-500/40 text-left min-w-[175px]">
                    <div className="text-center">Description</div>
                    <div className="font-arabic text-[11px] font-semibold text-center">
                      البيان
                    </div>
                  </th>
                  <th className="py-2 px-1.5 border-r border-slate-500/40 w-12">
                    <div>Qty</div>
                    <div className="font-arabic text-[11px] font-semibold">الكمية</div>
                  </th>
                  <th className="py-2 px-2 border-r border-slate-500/40 w-20">
                    <div>Unit Price</div>
                    <div className="font-arabic text-[11px] font-semibold">
                      سعر الوحدة
                    </div>
                  </th>
                  <th className="py-2 px-2 border-r border-slate-500/40 w-18">
                    <div>Discount</div>
                    <div className="font-arabic text-[11px] font-semibold">الخصم</div>
                  </th>
                  <th className="py-2 px-2 border-r border-slate-500/40 w-24">
                    <div>Taxable Amount</div>
                    <div className="font-arabic text-[10.5px] font-semibold leading-tight">
                      المبلغ الخاضع للضريبة
                    </div>
                  </th>
                  <th className="py-2 px-1.5 border-r border-slate-500/40 w-16">
                    <div>VAT %</div>
                    <div className="font-arabic text-[10.5px] font-semibold">
                      نسبة الضريبة
                    </div>
                  </th>
                  <th className="py-2 px-2 border-r border-slate-500/40 w-20">
                    <div>VAT Amount</div>
                    <div className="font-arabic text-[10.5px] font-semibold">
                      مبلغ الضريبة
                    </div>
                  </th>
                  <th className="py-2 px-2 w-24">
                    <div>Total</div>
                    <div className="font-arabic text-[11px] font-semibold">
                      الإجمالي
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((row, idx) => {
                  const active = row.calc.hasActivity
                  return (
                    <tr
                      key={row.id || idx}
                      className="border-t border-[#0c2d57]/35 text-slate-900 odd:bg-white even:bg-slate-50/40"
                    >
                      <td className="py-2 px-1.5 border-r border-[#0c2d57]/30 text-center font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-2.5 border-r border-[#0c2d57]/30">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0c1e3e]">
                            {row.descriptionEn}
                          </span>
                          {row.descriptionAr && (
                            <span
                              dir="rtl"
                              className="font-arabic text-[11.5px] font-semibold text-[#0c1e3e]"
                            >
                              {row.descriptionAr}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-1.5 border-r border-[#0c2d57]/30 text-center font-medium">
                        {active ? row.calc.qty : ''}
                      </td>
                      <td className="py-2 px-2 border-r border-[#0c2d57]/30 text-right font-medium tabular-nums">
                        {active ? formatMoney(row.calc.unitPrice) : ''}
                      </td>
                      <td className="py-2 px-2 border-r border-[#0c2d57]/30 text-right font-medium tabular-nums">
                        {active && row.calc.discount > 0
                          ? formatMoney(row.calc.discount)
                          : active
                            ? '0.00'
                            : ''}
                      </td>
                      <td className="py-2 px-2 border-r border-[#0c2d57]/30 text-right font-semibold tabular-nums">
                        {active ? formatMoney(row.calc.taxableAmount) : ''}
                      </td>
                      <td className="py-2 px-1.5 border-r border-[#0c2d57]/30 text-center font-bold">
                        {row.calc.vatRate}%
                      </td>
                      <td className="py-2 px-2 border-r border-[#0c2d57]/30 text-right font-medium tabular-nums">
                        {active ? formatMoney(row.calc.vatAmount) : ''}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-[#0c1e3e] tabular-nums">
                        {active ? formatMoney(row.calc.total) : ''}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lower Section: Payment Details + Totals Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-4 print:gap-2.5 mb-4 print:mb-2.5 items-start">
          {/* Payment Details (Left 6 cols) */}
          <div className="md:col-span-6 print:col-span-6 rounded-lg border border-[#0c2d57]/60 overflow-hidden bg-white">
            <div className="bg-[#0c2d57] text-white px-3.5 py-1.5 flex items-center justify-between text-[12.5px] font-bold">
              <span className="inline-flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-sky-300" />
                <span>Payment Details /</span>
              </span>
              <span className="font-arabic text-[13px]">تفاصيل الدفع</span>
            </div>
            <div className="text-[11.5px]">
              <InfoRow
                labelEn="Payment Method"
                labelAr="طريقة الدفع"
                value={invoice.payment?.method}
              />
              <InfoRow
                labelEn="Bank"
                labelAr="البنك"
                value={invoice.payment?.bank}
              />
              <InfoRow
                labelEn="Reference"
                labelAr="المرجع"
                value={invoice.payment?.reference}
                isLast
              />
            </div>
          </div>

          {/* Totals Breakdown (Right 6 cols) */}
          <div className="md:col-span-6 print:col-span-6 rounded-lg border border-[#0c2d57]/60 overflow-hidden bg-white text-[11.5px]">
            <SummaryRow
              labelEn="Subtotal"
              labelAr="الإجمالي قبل الضريبة"
              value={`${formatMoney(summary.subtotal)} ${currency}`}
            />
            <SummaryRow
              labelEn="Discount"
              labelAr="الخصم"
              value={`${formatMoney(summary.totalDiscount)} ${currency}`}
            />
            <SummaryRow
              labelEn="Total Excl. VAT"
              labelAr="الإجمالي غير شامل الضريبة"
              value={`${formatMoney(summary.totalExclVat)} ${currency}`}
            />
            <SummaryRow
              labelEn={vatLabelEn}
              labelAr={vatLabelAr}
              value={`${formatMoney(summary.totalVat)} ${currency}`}
            />
            {summary.emiActive && (
              <SummaryRow
                labelEn={`${summary.emiProvider === 'tamara' ? 'Tamara' : 'Tabby'} EMI (${summary.emiRate}%)`}
                labelAr={
                  summary.emiProvider === 'tamara'
                    ? `رسوم تقسيط تمارا (${summary.emiRate}%)`
                    : `رسوم تقسيط تابي (${summary.emiRate}%)`
                }
                value={`${formatMoney(summary.emiAmount)} ${currency}`}
              />
            )}
            {/* Highlighted Grand Total */}
            <div className="flex items-center bg-[#0ea5e9] text-white font-extrabold border-y border-[#0284c7]">
              <div className="w-[54%] px-3 py-1.5 flex items-center justify-between gap-1 text-[12.5px]">
                <span>Grand Total</span>
                <span className="font-arabic text-[13px]">الإجمالي الكلي</span>
              </div>
              <div className="px-1.5 font-bold">:</div>
              <div className="flex-1 px-3 py-1.5 text-right text-[13px] tabular-nums">
                {formatMoney(summary.grandTotal)} {currency}
              </div>
            </div>
            <SummaryRow
              labelEn="Amount Paid"
              labelAr="المبلغ المدفوع"
              value={`${formatMoney(summary.amountPaid)} ${currency}`}
            />
            <SummaryRow
              labelEn="Balance Due"
              labelAr="الرصيد المستحق"
              value={`${formatMoney(summary.balanceDue)} ${currency}`}
              boldValue
              isLast
            />
          </div>
        </div>

        {/* Signatures & Stamp Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 print:gap-2.5 mb-4 print:mb-2">
          <div className="rounded-lg border border-[#0c2d57]/55 overflow-hidden bg-white flex flex-col justify-between min-h-[104px] print:min-h-[84px]">
            <div className="bg-[#e0f2fe] px-2.5 py-1 text-center text-[11px] font-bold text-[#0c1e3e] border-b border-[#0c2d57]/20">
              <div>Authorized Signature /</div>
              <div className="font-arabic text-[11.5px]">التوقيع المعتمد</div>
            </div>
            <div className="flex-1 flex flex-col items-center justify-end px-4 pb-3 pt-4 print:pb-2 print:pt-2">
              {invoice.signatures?.authorizedName && (
                <span className="text-[12px] font-semibold italic text-[#0c2d57] mb-1">
                  {invoice.signatures.authorizedName}
                </span>
              )}
              <div className="w-full border-b border-slate-500" />
            </div>
          </div>

          <div className="rounded-lg border border-[#0c2d57]/55 overflow-hidden bg-white flex flex-col justify-between min-h-[104px] print:min-h-[84px]">
            <div className="bg-[#e0f2fe] px-2.5 py-1 text-center text-[11px] font-bold text-[#0c1e3e] border-b border-[#0c2d57]/20">
              <div>Company Stamp /</div>
              <div className="font-arabic text-[11.5px]">ختم الشركة</div>
            </div>
            <div className="flex-1 flex items-center justify-center py-2 print:py-1">
              {invoice.signatures?.showDigitalStamp ? (
                <DigitalCompanyStamp />
              ) : (
                <div className="w-16 h-16 rounded-full border border-dashed border-slate-500" />
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#0c2d57]/55 overflow-hidden bg-white flex flex-col justify-between min-h-[104px] print:min-h-[84px]">
            <div className="bg-[#e0f2fe] px-2.5 py-1 text-center text-[11px] font-bold text-[#0c1e3e] border-b border-[#0c2d57]/20">
              <div>Customer Signature /</div>
              <div className="font-arabic text-[11.5px]">توقيع العميل</div>
            </div>
            <div className="flex-1 flex flex-col items-center justify-end px-4 pb-3 pt-4 print:pb-2 print:pt-2">
              {invoice.signatures?.customerName && (
                <span className="text-[12px] font-semibold italic text-slate-700 mb-1">
                  {invoice.signatures.customerName}
                </span>
              )}
              <div className="w-full border-b border-slate-500" />
            </div>
          </div>
        </div>

        {/* Footer Gratitude & Note */}
        <div className="text-center space-y-1.5">
          <div className="flex items-center justify-center gap-3">
            <span className="hidden sm:block print:block h-[2px] flex-1 max-w-[120px] bg-gradient-to-r from-transparent to-[#38bdf8]" />
            <p className="text-[13px] font-extrabold italic text-[#0c1e3e]">
              Thank you for choosing Air Dream Travel &amp; Tourism
            </p>
            <span className="hidden sm:block print:block h-[2px] flex-1 max-w-[120px] bg-gradient-to-l from-transparent to-[#38bdf8]" />
          </div>

          <p className="font-arabic text-[13.5px] font-bold text-[#0284c7]">
            شكراً لاختياركم اير دريم للسفريات والسياحة
          </p>

          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e0f2fe]/80 px-4 py-1 text-[10.5px] font-semibold text-[#0c1e3e] border border-sky-200/70">
            <Info className="w-3.5 h-3.5 text-[#0c2d57] flex-shrink-0" />
            <span>
              Please verify TRN and payment details before issuing. &nbsp;|&nbsp;{' '}
              <span className="font-arabic">
                يرجى التحقق من الرقم الضريبي وتفاصيل الدفع قبل الإصدار.
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Skyline Wave Footer */}
      <DubaiSkylineFooter />
    </div>
  )
}

function InfoRow({
  labelEn,
  labelAr,
  value,
  multiline = false,
  boldValue = false,
  isLast = false,
}) {
  return (
    <div
      className={`flex items-stretch ${!isLast ? 'border-b border-slate-200' : ''}`}
    >
      <div className="w-[48%] bg-[#e6f3fc] px-2.5 py-1.5 flex items-center justify-between gap-1 font-semibold text-[#0c1e3e]">
        <span className="truncate">{labelEn} /</span>
        <span className="font-arabic text-[11.5px] truncate">{labelAr}</span>
      </div>
      <div className="flex items-center px-1.5 font-bold text-[#0c1e3e] bg-white">
        :
      </div>
      <div
        className={`flex-1 px-2 py-1.5 bg-white text-slate-900 ${
          multiline ? 'min-h-[38px] whitespace-pre-line' : ''
        } ${boldValue ? 'font-bold text-[#0c1e3e]' : 'font-medium'}`}
      >
        {value || <span className="text-transparent select-none">.</span>}
      </div>
    </div>
  )
}

function SummaryRow({
  labelEn,
  labelAr,
  value,
  boldValue = false,
  isLast = false,
}) {
  return (
    <div
      className={`flex items-center ${!isLast ? 'border-b border-slate-200' : ''}`}
    >
      <div className="w-[54%] bg-[#e6f3fc] px-3 py-1.5 flex items-center justify-between gap-1 font-semibold text-[#0c1e3e]">
        <span className="truncate">{labelEn}</span>
        <span className="font-arabic text-[11.5px] truncate">{labelAr}</span>
      </div>
      <div className="px-1.5 font-bold text-[#0c1e3e]">:</div>
      <div
        className={`flex-1 px-3 py-1.5 text-right tabular-nums ${
          boldValue ? 'font-extrabold text-[#0c1e3e]' : 'font-semibold text-slate-800'
        }`}
      >
        {value}
      </div>
    </div>
  )
}
