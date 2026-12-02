import { computeBreakdown } from './money'
import type { SavedSplit } from './store'

export interface Transfer {
  from: string
  to: string
  sen: number
}

const key = (name: string) => name.trim().toLowerCase()

/**
 * Net balance per person across unpaid shares. Positive = is owed money.
 * People are matched by name (case-insensitive) since there are no accounts.
 */
export function groupBalances(saved: SavedSplit[]): { balances: Record<string, number>; names: Record<string, string> } {
  const balances: Record<string, number> = {}
  const names: Record<string, string> = {}
  const touch = (n: string) => {
    const k = key(n)
    if (!(k in balances)) {
      balances[k] = 0
      names[k] = n.trim()
    }
    return k
  }
  for (const { split, paid } of saved) {
    const b = computeBreakdown(split)
    const payer = touch(split.payerName)
    for (const p of split.people) {
      const k = touch(p.name)
      if (p.id === split.payerId || paid[p.id] || k === payer) continue
      const owe = b.perPerson[p.id]?.totalSen ?? 0
      balances[k] -= owe
      balances[payer] += owe
    }
  }
  return { balances, names }
}

/** Greedy: biggest debtor pays biggest creditor until settled. At most n-1 transfers. */
export function simplifyDebts(bal: Record<string, number>): Transfer[] {
  const debtors = Object.entries(bal).filter(([, v]) => v < 0).map(([k, v]) => ({ k, v: -v }))
  const creditors = Object.entries(bal).filter(([, v]) => v > 0).map(([k, v]) => ({ k, v }))
  const out: Transfer[] = []
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.v - a.v)
    creditors.sort((a, b) => b.v - a.v)
    const d = debtors[0]
    const c = creditors[0]
    const amt = Math.min(d.v, c.v)
    out.push({ from: d.k, to: c.k, sen: amt })
    d.v -= amt
    c.v -= amt
    if (d.v === 0) debtors.shift()
    if (c.v === 0) creditors.shift()
  }
  return out
}
