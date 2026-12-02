import { describe, it, expect } from 'vitest'
import { allocate, computeBreakdown, toSen, fmtRM, validateSplit } from './money'
import type { Split } from './types'

const people = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i }))

const base = (over: Partial<Split> = {}): Split => ({
  v: 1,
  id: 's1',
  title: 'Test',
  category: 'food',
  date: '2026-12-02',
  payerId: 'p0',
  payerName: 'P0',
  people: people(2),
  mode: 'equal',
  amountSen: 0,
  items: [],
  exact: {},
  weights: {},
  charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
  ...over,
})

const sum = (r: Record<string, { totalSen: number }>) =>
  Object.values(r).reduce((a, b) => a + b.totalSen, 0)

describe('allocate', () => {
  it('splits RM10 three ways exactly', () => {
    expect(allocate(1000, [1, 1, 1])).toEqual([334, 333, 333])
  })
  it('handles zero', () => {
    expect(allocate(0, [1, 1])).toEqual([0, 0])
  })
  it('handles all-zero weights without NaN', () => {
    expect(allocate(100, [0, 0])).toEqual([50, 50])
  })
})

describe('computeBreakdown', () => {
  it('equal RM100 / 4 with service 10% then SST 6%', () => {
    const b = computeBreakdown(
      base({ people: people(4), amountSen: 10000, charges: { servicePct: 10, sstPct: 6, discountSen: 0 } }),
    )
    expect(b.serviceSen).toBe(1000)
    expect(b.sstSen).toBe(660)
    expect(b.totalSen).toBe(11660)
    expect(sum(b.perPerson)).toBe(11660)
  })
  it('items mode shares an item between two people', () => {
    const b = computeBreakdown(
      base({
        mode: 'items',
        items: [
          { id: 'i1', name: 'Pizza', priceSen: 900, sharedBy: ['p0', 'p1'] },
          { id: 'i2', name: 'Teh', priceSen: 500, sharedBy: ['p0'] },
        ],
      }),
    )
    expect(b.perPerson.p0.baseSen).toBe(950)
    expect(b.perPerson.p1.baseSen).toBe(450)
    expect(b.perPerson.p0.items).toEqual([
      { name: 'Pizza', sen: 450 },
      { name: 'Teh', sen: 500 },
    ])
  })
  it('exact mode sums', () => {
    const b = computeBreakdown(base({ mode: 'exact', exact: { p0: 1200, p1: 800 } }))
    expect(b.totalSen).toBe(2000)
    expect(b.perPerson.p1.totalSen).toBe(800)
  })
  it('shares 2:1 of RM30', () => {
    const b = computeBreakdown(base({ mode: 'shares', amountSen: 3000, weights: { p0: 2, p1: 1 } }))
    expect(b.perPerson.p0.totalSen).toBe(2000)
    expect(b.perPerson.p1.totalSen).toBe(1000)
  })
  it('discount comes off before charges', () => {
    const b = computeBreakdown(base({ amountSen: 5000, charges: { servicePct: 0, sstPct: 0, discountSen: 500 } }))
    expect(b.perPerson.p0.totalSen).toBe(2250)
    expect(b.perPerson.p1.totalSen).toBe(2250)
  })
  it('odd charges still sum exactly', () => {
    const b = computeBreakdown(
      base({ people: people(3), amountSen: 3337, charges: { servicePct: 10, sstPct: 8, discountSen: 0 } }),
    )
    expect(sum(b.perPerson)).toBe(b.totalSen)
  })
})

describe('validateSplit', () => {
  it('flags an item nobody shares', () => {
    const s = base({ mode: 'items', items: [{ id: 'i', name: 'X', priceSen: 100, sharedBy: [] }] })
    expect(validateSplit(s)).toContain('err.itemNobody')
  })
  it('flags no people', () => {
    expect(validateSplit(base({ people: [], amountSen: 100 }))).toContain('err.noPeople')
  })
  it('flags zero total', () => {
    expect(validateSplit(base({ amountSen: 0 }))).toContain('err.zero')
  })
  it('passes a good split', () => {
    expect(validateSplit(base({ amountSen: 100 }))).toEqual([])
  })
})

describe('format', () => {
  it('parses ringgit', () => {
    expect(toSen('12.5')).toBe(1250)
    expect(toSen('RM 7.05')).toBe(705)
    expect(toSen('abc')).toBeNull()
    expect(toSen('')).toBeNull()
  })
  it('formats', () => {
    expect(fmtRM(1250)).toBe('RM12.50')
    expect(fmtRM(123456)).toBe('RM1,234.56')
  })
})
