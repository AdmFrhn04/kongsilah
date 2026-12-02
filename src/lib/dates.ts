import type { Lang } from './whatsapp'

export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso + 'T00:00:00')
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function formatMonth(key: string, lang: Lang): string {
  const d = new Date(key + '-01T00:00:00')
  return d.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { month: 'short', year: '2-digit' })
}
