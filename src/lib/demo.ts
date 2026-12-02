import type { Group, SavedSplit } from './store'
import type { Split } from './types'

const day = 86400000

function isoDaysAgo(n: number, now: number): string {
  const d = new Date(now - n * day)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Sample data so judges can explore a filled-in app. Names are fictional and
 * every record is flagged demo: true so it can be removed in one tap.
 */
export function buildDemo(meName: string, now = Date.now()): { groups: Group[]; splits: SavedSplit[] } {
  const me = { id: 'dm-me', name: meName }
  const ali = { id: 'dm-ali', name: 'Ali' }
  const siti = { id: 'dm-siti', name: 'Siti' }
  const mei = { id: 'dm-mei', name: 'Mei Ling' }
  const kumar = { id: 'dm-kumar', name: 'Kumar' }
  const abu = { id: 'dm-abu', name: 'Abu' }
  const gang = [me, ali, siti, mei, kumar]

  const group: Group = {
    id: 'dm-g1',
    name: 'Badminton Geng (demo)',
    emoji: 'court',
    members: gang,
    template: { title: 'Badminton Selasa', venue: 'Dewan Komuniti', pricePerHourSen: 2000, hours: 2 },
    demo: true,
  }

  const base = (id: string, ago: number, over: Partial<Split>): Split => ({
    v: 1,
    id,
    title: '',
    category: 'other',
    date: isoDaysAgo(ago, now),
    payerId: me.id,
    payerName: meName,
    people: gang,
    mode: 'equal',
    amountSen: 0,
    items: [],
    exact: {},
    weights: {},
    charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
    ...over,
  })

  // paid: personId -> hours after creation
  const saved = (split: Split, ago: number, paidAfterHours: Record<string, number>): SavedSplit => {
    const createdAt = now - ago * day + 20 * 3600000 - day / 2
    return {
      split,
      createdAt,
      paid: Object.fromEntries(Object.entries(paidAfterHours).map(([k, h]) => [k, createdAt + h * 3600000])),
      demo: true,
    }
  }

  const splits: SavedSplit[] = [
    saved(base('dm-s1', 1, { title: 'Makan malam mamak', category: 'food', mode: 'items', people: [me, ali, siti, kumar], charges: { servicePct: 10, sstPct: 6, discountSen: 0 },
      items: [
        { id: 'i1', name: 'Nasi lemak ayam', priceSen: 950, sharedBy: [me.id] },
        { id: 'i2', name: 'Maggi goreng', priceSen: 750, sharedBy: [ali.id] },
        { id: 'i3', name: 'Roti telur x2', priceSen: 560, sharedBy: [siti.id, kumar.id] },
        { id: 'i4', name: 'Teh tarik x4', priceSen: 1000, sharedBy: [me.id, ali.id, siti.id, kumar.id] },
        { id: 'i5', name: 'Ayam goreng (share)', priceSen: 1200, sharedBy: [me.id, ali.id, siti.id, kumar.id] },
      ], dueDate: isoDaysAgo(-2, now) }), 1, { [siti.id]: 0.4 }),
    saved(base('dm-s2', 2, { title: 'Badminton Selasa', category: 'court', groupId: group.id, amountSen: 4000, note: 'Dewan Komuniti' }), 2, { [ali.id]: 0.2, [mei.id]: 1.5 }),
    saved(base('dm-s3', 9, { title: 'Badminton Selasa', category: 'court', groupId: group.id, amountSen: 4000, mode: 'shares', weights: { [me.id]: 2, [ali.id]: 2, [siti.id]: 1, [mei.id]: 2, [kumar.id]: 1 } }), 9, { [ali.id]: 0.3, [siti.id]: 2, [mei.id]: 1, [kumar.id]: 20 }),
    saved(base('dm-s4', 16, { title: 'Badminton Selasa', category: 'court', groupId: group.id, amountSen: 4000 }), 16, { [ali.id]: 0.1, [siti.id]: 3, [mei.id]: 0.8, [kumar.id]: 30 }),
    saved(base('dm-s5', 6, { title: 'Barang dapur rumah sewa', category: 'shopping', people: [me, abu, kumar], mode: 'percent', amountSen: 18640, percent: { [me.id]: 40, [abu.id]: 30, [kumar.id]: 30 } }), 6, { [abu.id]: 5, [kumar.id]: 26 }),
    saved(base('dm-s6', 12, { title: 'Bil elektrik rumah sewa', category: 'bills', people: [me, abu, kumar], amountSen: 21345, dueDate: isoDaysAgo(5, now) }), 12, { [abu.id]: 48 }),
    saved(base('dm-s7', 40, { title: 'Trip Cameron Highlands', category: 'trip', mode: 'exact', exact: { [me.id]: 18000, [ali.id]: 18000, [siti.id]: 15000, [mei.id]: 18000, [kumar.id]: 15000 } }), 40, { [ali.id]: 3, [siti.id]: 10, [mei.id]: 1, [kumar.id]: 50 }),
    saved(base('dm-s8', 70, { title: 'Hadiah hari jadi Mei Ling', category: 'other', people: [me, ali, siti, kumar], amountSen: 24000 }), 70, { [ali.id]: 2, [siti.id]: 4, [kumar.id]: 12 }),
  ]
  return { groups: [group], splits }
}
