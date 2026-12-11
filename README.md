# Air Dream Travel & Tourism — Tax Invoice Website

Bilingual (English / Arabic) Tax Invoice generator built with **React + Vite + Tailwind CSS** in `client/` and a zero-dependency **Node.js HTTP API** in `service/` for persisting saved customer invoices.

## Features
- **Invoice Form (`1. Invoice Form`)**:
  - Company details & editable **Company TRN**
  - **Customer Information / بيانات العميل**: Customer Name, Customer TRN, Contact Number, Address
  - **Invoice Information / بيانات الفاتورة**: Invoice No. (auto-generator included), Invoice Date, Date of Supply, Due Date, Currency (`AED`, `USD`, `SAR`, `EUR`)
  - **Services & Line Items**: Pre-loaded with `Tours / الجولات السياحية`, `Tickets / تذاكر السفر`, `Visa Services / خدمات التأشيرات` (all editable, plus add/remove rows)
  - Auto-calculation for **Taxable Amount**, **VAT % / VAT Amount**, **Subtotal**, **Discount**, **Total Excl. VAT**, **Grand Total**, and **Balance Due**
  - **Payment Details / تفاصيل الدفع**: Payment Method, Bank, Reference, Amount Paid
  - Optional **Authorized / Customer Signature Names** and **Digital Company Stamp** toggle
- **Customer Invoice View (`2. Customer Invoice`)**:
  - Renders the bilingual Air Dream Tax Invoice layout matching the template image (logo, Arabic/English headers, Dubai skyline footer)
  - **Print / Save PDF** (`A4` print-ready styling)
  - **Saved Invoices History** drawer (stored via `service/` API when running, with `localStorage` fallback)

## How to Run

### 1. Start the Invoice Service (`service/`)
```bash
cd service
npm start
```
Runs on `http://localhost:5000`.

### 2. Install Dependencies & Start the React Client (`client/`)
```bash
cd client
npm install
npm run dev
```
Open the URL shown by Vite (default `http://localhost:5173`).
