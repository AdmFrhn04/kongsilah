import { fmtRM } from './money'
import { confirmPath } from './link'
import type { Breakdown, Person, Split } from './types'

export type Lang = 'ms' | 'en'

/** Turn "012-345 6789" / "+60 12…" into wa.me form "60123456789". */
export function normalisePhone(phone?: string): string {
  if (!phone) return ''
  let d = phone.replace(/\D/g, '')
  if (d.startsWith('0')) d = '6' + d
  return d
}

export function waLink(phone: string | undefined, text: string): string {
  return `https://wa.me/${normalisePhone(phone)}?text=${encodeURIComponent(text)}`
}

const EMOJI: Record<Split['category'], string> = {
  food: '🍜', court: '🏸', shopping: '🛍️', trip: '✈️', bills: '💡', other: '✨',
}

export function shareMessage(s: Split, b: Breakdown, url: string, lang: Lang): string {
  const lines = s.people
    .filter((p) => p.id !== s.payerId)
    .map((p) => `• ${p.name}: ${fmtRM(b.perPerson[p.id]?.totalSen ?? 0)}`)
  const head =
    lang === 'ms'
      ? `${EMOJI[s.category]} *${s.title}* — jumlah ${fmtRM(b.totalSen)}\n${s.payerName} dah bayar dulu. Bahagian korang:`
      : `${EMOJI[s.category]} *${s.title}* — total ${fmtRM(b.totalSen)}\n${s.payerName} paid first. Your shares:`
  const tail =
    lang === 'ms'
      ? `Tekan link, pilih nama, scan QR & tekan "Dah bayar" 👇\n${url}`
      : `Open the link, pick your name, scan the QR & tap "I've paid" 👇\n${url}`
  return `${head}\n${lines.join('\n')}\n\n${tail}`
}

export function paidMessage(s: Split, p: Person, amountSen: number, lang: Lang, base: string): string {
  const link = base + confirmPath(s.id, p.id)
  return lang === 'ms'
    ? `✅ Hai ${s.payerName}, ${p.name} dah bayar ${fmtRM(amountSen)} untuk "${s.title}". Resit saya lampirkan.\n\nTekan untuk sahkan dalam KongsiLah:\n${link}`
    : `✅ Hi ${s.payerName}, ${p.name} has paid ${fmtRM(amountSen)} for "${s.title}". Receipt attached.\n\nTap to confirm in KongsiLah:\n${link}`
}

export function reminderMessage(s: Split, p: Person, amountSen: number, url: string, lang: Lang): string {
  return lang === 'ms'
    ? `Hai ${p.name} 👋 peringatan mesra untuk "${s.title}" — bahagian kau ${fmtRM(amountSen)}. Bayar & tekan "Dah bayar" kat sini ya, terima kasih! 🙏\n${url}`
    : `Hi ${p.name} 👋 friendly reminder for "${s.title}" — your share is ${fmtRM(amountSen)}. Pay & tap "I've paid" here, thanks! 🙏\n${url}`
}

export function groupReminderMessage(s: Split, owed: { name: string; sen: number }[], url: string, lang: Lang): string {
  const lines = owed.map((o) => `• ${o.name}: ${fmtRM(o.sen)}`).join('\n')
  return lang === 'ms'
    ? `👋 Peringatan mesra untuk "${s.title}". Yang belum bayar:\n${lines}\n\nBayar & tekan "Dah bayar" kat sini ya, terima kasih! 🙏\n${url}`
    : `👋 Friendly reminder for "${s.title}". Still unpaid:\n${lines}\n\nPay & tap "I've paid" here, thanks! 🙏\n${url}`
}
