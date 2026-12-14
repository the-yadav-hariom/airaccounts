/**
 * Pure client-side single-page A4 PDF generator (zero external dependencies).
 * Embeds a high-DPI JPEG capture of the invoice DOM inside a standard PDF 1.4 file.
 */

function base64ToBytes(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function buildPdfBytesFromJpeg(jpegDataUrl, imgWidth, imgHeight) {
  const base64 = jpegDataUrl.split(',')[1]
  if (!base64) {
    throw new Error('Invalid JPEG data URL')
  }
  const imgBytes = base64ToBytes(base64)

  // A4 portrait in PDF points (72 DPI)
  const pageW = 595.28
  const pageH = 841.89
  const margin = 12
  const maxW = pageW - margin * 2
  const maxH = pageH - margin * 2

  const ratio = Math.min(maxW / imgWidth, maxH / imgHeight)
  const drawW = Number((imgWidth * ratio).toFixed(2))
  const drawH = Number((imgHeight * ratio).toFixed(2))
  const offsetX = Number(((pageW - drawW) / 2).toFixed(2))
  const offsetY = Number((pageH - margin - drawH).toFixed(2))

  const contentStream = `q\n${drawW} 0 0 ${drawH} ${offsetX} ${offsetY} cm\n/Im0 Do\nQ\n`

  const encoder = new TextEncoder()
  const chunks = []
  let byteLength = 0
  const offsets = [0] // obj 0

  const pushStr = (str) => {
    const b = encoder.encode(str)
    chunks.push(b)
    byteLength += b.length
  }

  const pushBytes = (bytes) => {
    chunks.push(bytes)
    byteLength += bytes.length
  }

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')

  // 1: Catalog
  offsets.push(byteLength)
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // 2: Pages
  offsets.push(byteLength)
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')

  // 3: Page
  offsets.push(byteLength)
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  )

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(byteLength)
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  )
  pushBytes(imgBytes)
  pushStr('\nendstream\nendobj\n')

  // 5: Content Stream
  offsets.push(byteLength)
  const streamBytes = encoder.encode(contentStream)
  pushStr(`5 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`)
  pushBytes(streamBytes)
  pushStr('endstream\nendobj\n')

  // Cross-reference table
  const xrefOffset = byteLength
  pushStr(`xref\n0 ${offsets.length}\n`)
  pushStr('0000000000 65535 f \n')
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  )

  const pdfBytes = new Uint8Array(byteLength)
  let pos = 0
  for (const chunk of chunks) {
    pdfBytes.set(chunk, pos)
    pos += chunk.length
  }
  return pdfBytes
}

async function imageToDataUrl(imgEl) {
  const src = imgEl.getAttribute('src') || ''
  if (!src || src.startsWith('data:')) return src

  return new Promise((resolve) => {
    const loader = new Image()
    loader.crossOrigin = 'anonymous'
    loader.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = loader.naturalWidth || imgEl.width || 200
        c.height = loader.naturalHeight || imgEl.height || 200
        const ctx = c.getContext('2d')
        ctx.drawImage(loader, 0, 0)
        resolve(c.toDataURL('image/png'))
      } catch {
        resolve(src)
      }
    }
    loader.onerror = () => resolve(src)
    loader.src = src
  })
}

function collectDocumentCss() {
  const rules = []
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules || [])) {
        rules.push(rule.cssText)
      }
    } catch {
      // Skip cross-origin font stylesheets that disallow cssRules reading
    }
  }
  return rules.join('\n')
}

export async function exportInvoiceElementToPdf(element, filename = 'Air-Dream-Tax-Invoice.pdf') {
  if (!element) {
    window.print()
    return { method: 'print-fallback' }
  }

  try {
    const width = Math.max(820, Math.round(element.scrollWidth || 880))
    const height = Math.max(600, Math.round(element.scrollHeight || 1120))

    const clone = element.cloneNode(true)
    clone.style.margin = '0'
    clone.style.boxShadow = 'none'
    clone.style.border = 'none'
    clone.style.width = `${width}px`
    clone.style.maxWidth = `${width}px`
    clone.style.background = '#ffffff'

    // Inline all <img> tags so SVG foreignObject never taints the canvas
    const imgs = Array.from(clone.querySelectorAll('img'))
    await Promise.all(
      imgs.map(async (img) => {
        const dataUrl = await imageToDataUrl(img)
        if (dataUrl) img.setAttribute('src', dataUrl)
      })
    )

    const cssText = collectDocumentCss()
    const wrapper = document.createElement('div')
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
    wrapper.style.width = `${width}px`
    wrapper.style.background = '#ffffff'
    wrapper.style.fontFamily = "'Plus Jakarta Sans', 'Cairo', 'Tahoma', 'Arial', sans-serif"

    const styleEl = document.createElement('style')
    styleEl.textContent = `${cssText}\n* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }`
    wrapper.appendChild(styleEl)
    wrapper.appendChild(clone)

    const serialized = new XMLSerializer().serializeToString(wrapper)
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${serialized}</foreignObject></svg>`

    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    })
    const svgUrl = URL.createObjectURL(svgBlob)

    const scale = 2
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        try {
          ctx.scale(scale, scale)
          ctx.drawImage(img, 0, 0, width, height)
          URL.revokeObjectURL(svgUrl)
          resolve()
        } catch (err) {
          URL.revokeObjectURL(svgUrl)
          reject(err)
        }
      }
      img.onerror = (err) => {
        URL.revokeObjectURL(svgUrl)
        reject(err)
      }
      img.src = svgUrl
    })

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95)
    const pdfBytes = buildPdfBytesFromJpeg(jpegDataUrl, canvas.width, canvas.height)
    const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' })
    const pdfUrl = URL.createObjectURL(pdfBlob)

    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 4000)

    return { method: 'direct-pdf' }
  } catch {
    // Graceful fallback to browser Print -> Save as PDF if canvas export is restricted
    const prevTitle = document.title
    document.title = filename.replace(/\.pdf$/i, '')
    window.print()
    setTimeout(() => {
      document.title = prevTitle
    }, 1000)
    return { method: 'print-fallback' }
  }
}
