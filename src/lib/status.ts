import { computeBreakdown } from './money'
import type { SavedSplit } from './store'

export interface SplitStatus {
  totalSen: number
  owedSen: number
  collectedSen: number
  outstandingSen: number
  debtors: number
  paidCount: number
  done: boolean
}

/** Money owed to the payer: everyone except the payer. */
export function splitStatus(s: SavedSplit): SplitStatus {
  const b = computeBreakdown(s.split)
  const debtors = s.split.people.filter((p) => p.id !== s.split.payerId)
  let owed = 0
  let collected = 0
  let paidCount = 0
  for (const p of debtors) {
    const amt = b.perPerson[p.id]?.totalSen ?? 0
    owed += amt
    if (s.paid[p.id]) {
      collected += amt
      paidCount++
    }
  }
  return {
    totalSen: b.totalSen,
    owedSen: owed,
    collectedSen: collected,
    outstandingSen: owed - collected,
    debtors: debtors.length,
    paidCount,
    done: paidCount === debtors.length,
  }
}

/** True once the whole due day has passed (local time). */
export function isOverdue(dueDate: string | undefined, now: Date = new Date()): boolean {
  if (!dueDate) return false
  const end = new Date(dueDate + 'T23:59:59')
  return !isNaN(end.getTime()) && now.getTime() > end.getTime()
}
