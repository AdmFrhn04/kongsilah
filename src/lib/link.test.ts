import { describe, it, expect } from 'vitest'
import { encodeSplit, decodeSplit, confirmPath } from './link'
import { waLink, paidMessage, shareMessage, reminderMessage } from './whatsapp'
import { computeBreakdown } from './money'
import type { Split } from './types'

const split: Split = {
  v: 1, id: 'abc123', title: 'Badminton Selasa', category: 'court', date: '2026-12-02',
  payerId: 'p0', payerName: 'Irham', payerPhone: '0123456789',
  payerQr: '00020101021126' + 'x'.repeat(130), payerBank: 'Maybank 1234',
  people: Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, name: 'Kawan Nama ' + i })),
  mode: 'items', amountSen: 0,
  items: Array.from({ length: 8 }, (_, i) => ({ id: 'i' + i, name: 'Item makanan ' + i, priceSen: 1000 + i, sharedBy: ['p0', 'p' + (i % 6)] })),
  exact: {}, weights: {}, charges: { servicePct: 10, sstPct: 6, discountSen: 0 },
}

describe('link codec', () => {
  it('round-trips', () => {
    expect(decodeSplit(encodeSplit(split))).toEqual(split)
  })
  it('rejects garbage', () => {
    expect(decodeSplit('garbage!!')).toBeNull()
    expect(decodeSplit('')).toBeNull()
  })
  it('rejects objects without people', () => {
    const bad = encodeSplit({ ...split, people: undefined } as unknown as Split)
    expect(decodeSplit(bad)).toBeNull()
  })
  it('stays short enough for WhatsApp', () => {
    expect(encodeSplit(split).length).toBeLessThan(2000)
  })
  it('confirm path', () => {
    expect(confirmPath('abc123', 'p2')).toBe('#/c/abc123/p2')
  })
})

describe('whatsapp', () => {
  it('normalises Malaysian numbers', () => {
    expect(waLink('012-345 6789', 'hi')).toBe('https://wa.me/60123456789?text=hi')
    expect(waLink('+60 12 345 6789', 'a b')).toBe('https://wa.me/60123456789?text=a%20b')
    expect(waLink(undefined, 'hi')).toBe('https://wa.me/?text=hi')
  })
  it('paid message carries the confirm link and amount', () => {
    const m = paidMessage(split, split.people[2], 1234, 'ms', 'https://x.github.io/kongsilah/')
    expect(m).toContain('https://x.github.io/kongsilah/#/c/abc123/p2')
    expect(m).toContain('RM12.34')
  })
  it('share message lists everyone except payer', () => {
    const b = computeBreakdown(split)
    const m = shareMessage(split, b, 'https://l', 'en')
    expect(m).toContain('Kawan Nama 3')
    expect(m).not.toContain('Kawan Nama 0:')
    expect(m).toContain('https://l')
  })
  it('reminder mentions amount', () => {
    expect(reminderMessage(split, split.people[1], 500, 'https://l', 'ms')).toContain('RM5.00')
  })
})
