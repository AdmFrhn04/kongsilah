import { describe, it, expect } from 'vitest'
import { createStore } from './store'
import type { Split } from './types'

const split: Split = {
  v: 1, id: 's1', title: 'Makan', category: 'food', date: '2026-12-02', payerId: 'p0', payerName: 'Irham',
  people: [{ id: 'p0', name: 'Irham' }, { id: 'p1', name: 'Adam' }], mode: 'equal', amountSen: 2000,
  items: [], exact: {}, weights: {}, charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
}

function memStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('store', () => {
  it('confirm link: not-found, ok, already', () => {
    const st = createStore(memStorage())
    expect(st.markPaidFromLink('s1', 'p1')).toBe('not-found')
    st.upsertSplit(split)
    expect(st.markPaidFromLink('s1', 'p1')).toBe('ok')
    expect(st.markPaidFromLink('s1', 'p1')).toBe('already')
    expect(st.markPaidFromLink('s1', 'nobody')).toBe('not-found')
    expect(st.get().splits[0].paid.p1).toBeGreaterThan(0)
  })
  it('persists and reloads', () => {
    const mem = memStorage()
    createStore(mem).upsertSplit(split)
    expect(createStore(mem).get().splits).toHaveLength(1)
  })
  it('rejects invalid import and keeps data', () => {
    const st = createStore(memStorage())
    st.upsertSplit(split)
    expect(st.importJson('{nope')).toBe(false)
    expect(st.importJson('{"a":1}')).toBe(false)
    expect(st.get().splits).toHaveLength(1)
  })
  it('export then import round-trips', () => {
    const a = createStore(memStorage())
    a.upsertSplit(split)
    const b = createStore(memStorage())
    expect(b.importJson(a.exportJson())).toBe(true)
    expect(b.get().splits[0].split.title).toBe('Makan')
  })
  it('keeps working when storage throws', () => {
    const broken = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => {} }
    const st = createStore(broken)
    st.upsertSplit(split)
    st.setPaid('s1', 'p1', true)
    expect(st.get().splits[0].paid.p1).toBeGreaterThan(0)
    expect(st.get().storageWarning).toBe(true)
  })
  it('upsert keeps paid status when editing', () => {
    const st = createStore(memStorage())
    st.upsertSplit(split)
    st.setPaid('s1', 'p1', true)
    st.upsertSplit({ ...split, title: 'Makan malam' })
    expect(st.get().splits[0].paid.p1).toBeGreaterThan(0)
    expect(st.get().splits[0].split.title).toBe('Makan malam')
  })
})

import { buildDemo } from './demo'
import { computeBreakdown, validateSplit } from './money'

describe('demo data', () => {
  it('loads, is valid, and clears without touching real data', () => {
    const st = createStore(memStorage())
    st.upsertSplit(split)
    const demo = buildDemo('Saya', new Date('2026-12-03T12:00:00').getTime())
    for (const s of demo.splits) expect(validateSplit(s.split)).toEqual([])
    for (const s of demo.splits) expect(computeBreakdown(s.split).totalSen).toBeGreaterThan(0)
    st.loadDemo(demo)
    expect(st.hasDemo()).toBe(true)
    expect(st.get().splits.length).toBe(demo.splits.length + 1)
    st.loadDemo(demo) // loading twice does not duplicate
    expect(st.get().splits.length).toBe(demo.splits.length + 1)
    st.clearDemo()
    expect(st.hasDemo()).toBe(false)
    expect(st.get().splits.map((s) => s.split.id)).toEqual(['s1'])
  })
})
