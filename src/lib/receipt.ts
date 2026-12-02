const SKIP = /(sub\s*-?\s*total|total|tax|sst|gst|service|svc|s\/c|change|cash|tunai|baki|rounding|round|amount|jumlah|balance|card|visa|master|debit|credit|paid|tip|discount|diskaun|qty|invoice|receipt|resit|tel|date|time)/i
const LINE = /^(.+?)\s+(?:RM\s*)?(?:\d{1,4}[.,]\d{2}\s+)?(?:RM\s*)?(\d{1,4}[.,]\d{2})\s*[A-Z*]?$/i

/** Pull item lines ("Nasi Lemak 8.50") out of OCR text. Results are meant to be reviewed by the user. */
export function parseReceipt(text: string): { name: string; priceSen: number }[] {
  const out: { name: string; priceSen: number }[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/\s+/g, ' ')
    const m = LINE.exec(line)
    if (!m) continue
    const name = m[1].replace(/[:.\-]+$/, '').replace(/\s+RM$/i, '').trim()
    if (!/[a-z]{2,}/i.test(name) || SKIP.test(name)) continue
    const priceSen = Math.round(parseFloat(m[2].replace(',', '.')) * 100)
    if (priceSen > 0) out.push({ name, priceSen })
  }
  return out
}
