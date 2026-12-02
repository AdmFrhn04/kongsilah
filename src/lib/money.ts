import type { Breakdown, PersonShare, Split } from './types'

/** Parse "12.5", "RM 7.05", "1,200" into sen. Returns null when not a valid amount. */
export function toSen(input: string): number | null {
  const cleaned = input.replace(/rm/gi, '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(cleaned)) return null
  return Math.round(parseFloat(cleaned) * 100)
}

export function fmtRM(sen: number): string {
  const neg = sen < 0
  const abs = Math.abs(Math.round(sen))
  const rm = Math.floor(abs / 100).toLocaleString('en-MY')
  const s = String(abs % 100).padStart(2, '0')
  return `${neg ? '-' : ''}RM${rm}.${s}`
}

/** Plain "12.50" for inputs and QR amounts. */
export function senToPlain(sen: number): string {
  return (sen / 100).toFixed(2)
}

/**
 * Split totalSen across weights so the parts sum exactly (largest remainder).
 * Ties go to the earlier index. All-zero weights are treated as equal.
 */
export function allocate(totalSen: number, weights: number[]): number[] {
  if (weights.length === 0) return []
  let w = weights.map((x) => (x > 0 ? x : 0))
  let sumW = w.reduce((a, b) => a + b, 0)
  if (sumW === 0) {
    w = weights.map(() => 1)
    sumW = w.length
  }
  const raw = w.map((x) => (totalSen * x) / sumW)
  const parts = raw.map(Math.floor)
  let left = totalSen - parts.reduce((a, b) => a + b, 0)
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) parts[order[k].i]++
  return parts
}

export function computeBreakdown(s: Split): Breakdown {
  const ids = s.people.map((p) => p.id)
  const per: Record<string, PersonShare> = {}
  ids.forEach((id) => (per[id] = { baseSen: 0, chargesSen: 0, totalSen: 0, items: [] }))

  let subtotal = 0
  if (s.mode === 'equal' || s.mode === 'shares') {
    subtotal = Math.max(0, s.amountSen)
    const weights = ids.map((id) => (s.mode === 'equal' ? 1 : s.weights[id] ?? 1))
    allocate(subtotal, weights).forEach((v, i) => (per[ids[i]].baseSen = v))
  } else if (s.mode === 'percent') {
    subtotal = Math.max(0, s.amountSen)
    const pct = ids.map((id) => Math.max(0, s.percent?.[id] ?? 0))
    allocate(subtotal, pct).forEach((v, i) => (per[ids[i]].baseSen = v))
  } else if (s.mode === 'exact') {
    ids.forEach((id) => {
      const v = Math.max(0, s.exact[id] ?? 0)
      per[id].baseSen = v
      subtotal += v
    })
  } else {
    for (const item of s.items) {
      const who = item.sharedBy.filter((id) => per[id])
      if (who.length === 0) continue
      subtotal += item.priceSen
      allocate(item.priceSen, who.map(() => 1)).forEach((v, i) => {
        per[who[i]].baseSen += v
        per[who[i]].items.push({ name: item.name, sen: v })
      })
    }
  }

  const discount = Math.min(Math.max(0, s.charges.discountSen), subtotal)
  const afterDiscount = subtotal - discount
  const service = Math.round((afterDiscount * s.charges.servicePct) / 100)
  const sst = Math.round(((afterDiscount + service) * s.charges.sstPct) / 100)
  const total = afterDiscount + service + sst

  const totals = allocate(total, ids.map((id) => per[id].baseSen))
  ids.forEach((id, i) => {
    per[id].totalSen = totals[i]
    per[id].chargesSen = totals[i] - per[id].baseSen
  })

  return { subtotalSen: subtotal, discountSen: discount, serviceSen: service, sstSen: sst, totalSen: total, perPerson: per }
}

/** Returns i18n keys describing what is wrong; empty when the split is ready. */
export function validateSplit(s: Split): string[] {
  const errs: string[] = []
  if (s.people.length === 0) errs.push('err.noPeople')
  if (!s.title.trim()) errs.push('err.noTitle')
  if (s.mode === 'items') {
    if (s.items.some((i) => i.sharedBy.length === 0)) errs.push('err.itemNobody')
    if (s.items.some((i) => i.priceSen <= 0)) errs.push('err.itemPrice')
  }
  if (s.mode === 'percent' && Math.abs(percentTotal(s) - 100) > 0.01) errs.push('err.pctSum')
  if (s.people.length > 0 && computeBreakdown(s).totalSen <= 0) errs.push('err.zero')
  return errs
}

/** Sum of the percentages entered for people still in the split. */
export function percentTotal(s: Split): number {
  return s.people.reduce((a, p) => a + Math.max(0, s.percent?.[p.id] ?? 0), 0)
}
