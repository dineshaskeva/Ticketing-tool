/** Totals of an invoice document. The discount comes off before tax. */
export function getInvoiceTotals(doc) {
  const items = Array.isArray(doc.items) ? doc.items : []
  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const discount = Math.min(Number(doc.discount) || 0, subtotal)
  const taxable = subtotal - discount
  const taxPercent = Number(doc.taxPercent) || 0
  const taxAmount = Math.round((taxable * taxPercent) / 100)
  return { items, subtotal, discount, taxable, taxPercent, taxAmount, total: taxable + taxAmount }
}

/** 11799 → "Rupees Eleven Thousand Seven Hundred Ninety Nine Only" */
export function numberToIndianWords(num) {
  const n = Math.round(Number(num) || 0)
  if (n === 0) return 'Rupees Zero Only'
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ]
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const twoDigits = (x) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ''}`
  const threeDigits = (x) => {
    const h = Math.floor(x / 100)
    const r = x % 100
    return `${h ? `${ones[h]} Hundred` : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`
  }
  const crore = Math.floor(n / 10000000)
  const lakh = Math.floor((n % 10000000) / 100000)
  const thousand = Math.floor((n % 100000) / 1000)
  const rest = n % 1000
  const parts = []
  if (crore) parts.push(`${twoDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`)
  if (rest) parts.push(threeDigits(rest))
  return `Rupees ${parts.join(' ')} Only`
}
