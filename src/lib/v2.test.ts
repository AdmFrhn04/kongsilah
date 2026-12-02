import { describe, it, expect } from 'vitest'
import { computeBreakdown, validateSplit } from './money'
import { decodeSplit, encodeSplit } from './link'
import { statusMessage, reminderMessage } from './whatsapp'
import { isOverdue } from './status'
import type { Split } from './types'

const base = (over: Partial<Split> = {}): Split => ({
  v: 1, id: 's1', title: 'Futsal', category: 'court', date: '2026-12-01', payerId: 'p0', payerName: 'Irham',
  people: [{ id: 'p0', name: 'Irham' }, { id: 'p1', name: 'Adam' }, { id: 'p2', name: 'Daniel' }],
  mode: 'equal', amountSen: 6000, items: [], exact: {}, weights: {},
  charges: { servicePct: 0, sstPct: 0, discountSen: 0 }, ...over,
})

describe('percentage split', () => {
  it('splits RM60 by 50/30/20', () => {
    const b = computeBreakdown(base({ mode: 'percent', percent: { p0: 50, p1: 30, p2: 20 } }))
    expect(b.perPerson.p0.totalSen).toBe(3000)
    expect(b.perPerson.p1.totalSen).toBe(1800)
    expect(b.perPerson.p2.totalSen).toBe(1200)
  })
  it('flags percentages that do not add to 100', () => {
    expect(validateSplit(base({ mode: 'percent', percent: { p0: 50, p1: 30, p2: 10 } }))).toContain('err.pctSum')
    expect(validateSplit(base({ mode: 'percent', percent: { p0: 50, p1: 30, p2: 20 } }))).toEqual([])
  })
  it('treats missing percents as 0', () => {
    expect(validateSplit(base({ mode: 'percent', percent: { p0: 100 } }))).toEqual([])
  })
  it('survives the share link', () => {
    const s = base({ mode: 'percent', percent: { p0: 50, p1: 30, p2: 20 }, dueDate: '2026-12-06' })
    expect(decodeSplit(encodeSplit(s))).toEqual(s)
  })
})

describe('due date', () => {
  it('is overdue only after the due day', () => {
    expect(isOverdue('2026-12-06', new Date('2026-12-06T23:00:00'))).toBe(false)
    expect(isOverdue('2026-12-06', new Date('2026-12-07T00:30:00'))).toBe(true)
    expect(isOverdue(undefined, new Date())).toBe(false)
  })
  it('reminder mentions the due date', () => {
    const s = base({ dueDate: '2026-12-06' })
    expect(reminderMessage(s, s.people[1], 2000, 'https://l', 'en')).toContain('6 Dec')
  })
})

describe('status message', () => {
  it('lists who paid and who has not', () => {
    const s = base()
    const m = statusMessage(s, { p1: 1 }, 'https://l', 'en')
    expect(m).toContain('Adam — RM20.00 — ✅ Paid')
    expect(m).toContain('Daniel — RM20.00 — ⏳ Pending')
    expect(m).not.toContain('Irham —')
    expect(m).toContain('RM20.00 of RM40.00')
  })
})
