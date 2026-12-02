import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { CATEGORIES, type Split } from './types'

export function encodeSplit(s: Split): string {
  return compressToEncodedURIComponent(JSON.stringify(s))
}

const MODES = ['equal', 'items', 'exact', 'shares', 'percent']
const isStr = (x: unknown): x is string => typeof x === 'string'
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

/** Decode and validate a split from a link. Anything malformed returns null. */
export function decodeSplit(data: string): Split | null {
  if (!data) return null
  try {
    const json = decompressFromEncodedURIComponent(data)
    if (!json) return null
    const s = JSON.parse(json) as Split
    if (!s || s.v !== 1 || !isStr(s.id) || !isStr(s.title) || !isStr(s.payerId) || !isStr(s.payerName)) return null
    if (!CATEGORIES.includes(s.category) || !MODES.includes(s.mode)) return null
    if (!Array.isArray(s.people) || !s.people.every((p) => p && isStr(p.id) && isStr(p.name))) return null
    if (!Array.isArray(s.items) || !s.items.every((i) => i && isStr(i.name) && isNum(i.priceSen) && Array.isArray(i.sharedBy)))
      return null
    if (!isNum(s.amountSen) || !s.charges || !isNum(s.charges.servicePct) || !isNum(s.charges.sstPct) || !isNum(s.charges.discountSen))
      return null
    if (typeof s.exact !== 'object' || typeof s.weights !== 'object' || !s.exact || !s.weights) return null
    if (s.percent !== undefined && (typeof s.percent !== 'object' || !s.percent)) return null
    if (s.dueDate !== undefined && !isStr(s.dueDate)) return null
    return s
  } catch {
    return null
  }
}

/** Base URL of the app (without the hash), e.g. https://user.github.io/kongsilah/ */
export function appBase(): string {
  return location.origin + location.pathname
}

export function sharePath(s: Split): string {
  return '#/s/' + encodeSplit(s)
}

export function confirmPath(splitId: string, personId: string): string {
  return `#/c/${encodeURIComponent(splitId)}/${encodeURIComponent(personId)}`
}

export function shareUrl(s: Split): string {
  return appBase() + sharePath(s)
}
