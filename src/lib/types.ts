export type Category = 'food' | 'court' | 'shopping' | 'trip' | 'bills' | 'other'
export type SplitMode = 'equal' | 'items' | 'exact' | 'shares' | 'percent'

export interface Person {
  id: string
  name: string
  phone?: string
}

export interface Item {
  id: string
  name: string
  priceSen: number
  sharedBy: string[]
}

export interface Charges {
  servicePct: number
  sstPct: number
  discountSen: number
}

/** Everything a friend needs; travels inside the share link. */
export interface Split {
  v: 1
  id: string
  title: string
  category: Category
  date: string
  payerId: string
  payerName: string
  payerPhone?: string
  /** decoded DuitNow QR payload text */
  payerQr?: string
  /** free text e.g. "Maybank 1234 5678 9012" */
  payerBank?: string
  people: Person[]
  mode: SplitMode
  /** subtotal for equal / shares modes */
  amountSen: number
  items: Item[]
  exact: Record<string, number>
  weights: Record<string, number>
  /** percent mode: personId -> % of the bill */
  percent?: Record<string, number>
  charges: Charges
  groupId?: string
  note?: string
  /** optional ISO date friends should pay by */
  dueDate?: string
}

export interface PersonShare {
  baseSen: number
  chargesSen: number
  totalSen: number
  items: { name: string; sen: number }[]
}

export interface Breakdown {
  subtotalSen: number
  discountSen: number
  serviceSen: number
  sstSen: number
  totalSen: number
  perPerson: Record<string, PersonShare>
}

export const CATEGORIES: Category[] = ['food', 'court', 'shopping', 'trip', 'bills', 'other']
