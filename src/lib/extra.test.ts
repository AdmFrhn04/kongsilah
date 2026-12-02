import { describe, it, expect } from 'vitest'
import { simplifyDebts, groupBalances } from './debts'
import { crc16, withAmount, parseTLV } from './duitnow'
import { parseReceipt } from './receipt'
import type { SavedSplit } from './store'
import type { Split } from './types'

describe('debts', () => {
  it('collapses a chain into one transfer', () => {
    expect(simplifyDebts({ a: -1000, b: 0, c: 1000 })).toEqual([{ from: 'a', to: 'c', sen: 1000 }])
  })
  it('settles everyone with at most n-1 transfers', () => {
    const t = simplifyDebts({ a: -500, b: -700, c: 300, d: 900 })
    expect(t.length).toBeLessThanOrEqual(3)
    const net: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 }
    t.forEach((x) => { net[x.from] += x.sen; net[x.to] -= x.sen })
    expect(net).toEqual({ a: 500, b: 700, c: -300, d: -900 })
  })
  it('group balances ignore paid people and match names case-insensitively', () => {
    const mk = (id: string, payer: string, others: string[], amt: number): Split => ({
      v: 1, id, title: id, category: 'court', date: '2026-12-01', payerId: 'p0', payerName: payer,
      people: [{ id: 'p0', name: payer }, ...others.map((n, i) => ({ id: 'p' + (i + 1), name: n }))],
      mode: 'equal', amountSen: amt, items: [], exact: {}, weights: {}, charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
    })
    const saved: SavedSplit[] = [
      { split: mk('s1', 'Irham', ['Adam', 'Faris'], 3000), paid: { p2: 1 }, createdAt: 1 },
      { split: mk('s2', 'adam', ['irham'], 2000), paid: {}, createdAt: 2 },
    ]
    const { balances, names } = groupBalances(saved)
    // s1: Adam owes Irham 1000 (Faris paid). s2: Irham owes Adam 1000.
    expect(balances.irham).toBe(0)
    expect(balances.adam).toBe(0)
    expect(names.irham).toBe('Irham')
  })
})

function tlv(id: string, v: string) { return id + String(v.length).padStart(2, '0') + v }
function sample() {
  const body = tlv('00', '01') + tlv('01', '11') + tlv('26', tlv('00', 'A000000615000101') + tlv('01', '890053') + tlv('02', '1234567890')) +
    tlv('52', '0000') + tlv('53', '458') + tlv('58', 'MY') + tlv('59', 'IRHAM') + tlv('60', 'KUALA LUMPUR') + '6304'
  return body + crc16(body)
}

describe('duitnow', () => {
  it('crc16 CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
  it('adds amount, marks dynamic, keeps CRC valid', () => {
    const out = withAmount(sample(), 1250)!
    expect(out).toContain('540512.50')
    expect(out).toContain('010212')
    const body = out.slice(0, -4)
    expect(crc16(body)).toBe(out.slice(-4))
    expect(parseTLV(out)!.find((t) => t.id === '59')!.value).toBe('IRHAM')
  })
  it('replaces an existing amount', () => {
    const once = withAmount(sample(), 1000)!
    const twice = withAmount(once, 2000)!
    expect(twice).toContain('540520.00')
    expect(twice).not.toContain('540510.00')
  })
  it('returns null for non-EMV text', () => {
    expect(withAmount('https://example.com', 100)).toBeNull()
  })
})

describe('receipt', () => {
  it('picks item lines and skips totals', () => {
    const text = `RESTORAN MAJU\nNasi Lemak Ayam 8.50\n2 x Teh Ais 3.00 6.00\nRoti Canai RM 1.80\nSUBTOTAL 16.30\nSST 6% 0.98\nTOTAL 17.28\nCASH 20.00\nCHANGE 2.72`
    expect(parseReceipt(text)).toEqual([
      { name: 'Nasi Lemak Ayam', priceSen: 850 },
      { name: '2 x Teh Ais', priceSen: 600 },
      { name: 'Roti Canai', priceSen: 180 },
    ])
  })
})
