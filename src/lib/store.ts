import { useSyncExternalStore } from 'react'
import type { Person, Split } from './types'
import type { Lang } from './whatsapp'

export interface Profile {
  name: string
  phone?: string
  bank?: string
  /** decoded DuitNow QR payload */
  qr?: string
  lang: Lang
  dark: boolean
  onboarded?: boolean
}

export interface GroupTemplate {
  title: string
  venue?: string
  pricePerHourSen: number
  hours: number
}

export interface Group {
  id: string
  name: string
  emoji: string
  members: Person[]
  template?: GroupTemplate
  demo?: boolean
}

export interface SavedSplit {
  split: Split
  /** personId -> timestamp marked paid */
  paid: Record<string, number>
  createdAt: number
  /** sample data loaded for judges */
  demo?: boolean
}

export interface State {
  profile: Profile
  splits: SavedSplit[]
  groups: Group[]
  storageWarning: boolean
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const KEY = 'kongsilah:v1'

const emptyState = (): State => ({
  profile: { name: '', lang: 'ms', dark: false },
  splits: [],
  groups: [],
  storageWarning: false,
})

function isState(x: unknown): x is Omit<State, 'storageWarning'> {
  const s = x as State
  return !!s && typeof s === 'object' && !!s.profile && Array.isArray(s.splits) && Array.isArray(s.groups)
}

export function createStore(storage: StorageLike | null) {
  let state = emptyState()
  try {
    const raw = storage?.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (isState(parsed)) state = { ...emptyState(), ...parsed, storageWarning: false }
    }
  } catch {
    state.storageWarning = true
  }

  const listeners = new Set<() => void>()

  function commit(next: State) {
    try {
      const { storageWarning: _w, ...persist } = next
      storage?.setItem(KEY, JSON.stringify(persist))
    } catch {
      next = { ...next, storageWarning: true }
    }
    state = next
    listeners.forEach((l) => l())
  }

  const mapSplit = (id: string, fn: (s: SavedSplit) => SavedSplit) =>
    commit({ ...state, splits: state.splits.map((s) => (s.split.id === id ? fn(s) : s)) })

  return {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    saveProfile(p: Partial<Profile>) {
      commit({ ...state, profile: { ...state.profile, ...p } })
    },
    upsertSplit(split: Split) {
      const existing = state.splits.find((s) => s.split.id === split.id)
      if (existing) mapSplit(split.id, (s) => ({ ...s, split }))
      else commit({ ...state, splits: [{ split, paid: {}, createdAt: Date.now() }, ...state.splits] })
    },
    deleteSplit(id: string) {
      commit({ ...state, splits: state.splits.filter((s) => s.split.id !== id) })
    },
    setPaid(splitId: string, personId: string, paid: boolean) {
      mapSplit(splitId, (s) => {
        const next = { ...s.paid }
        if (paid) next[personId] = Date.now()
        else delete next[personId]
        return { ...s, paid: next }
      })
    },
    markPaidFromLink(splitId: string, personId: string): 'ok' | 'already' | 'not-found' {
      const s = state.splits.find((x) => x.split.id === splitId)
      if (!s || !s.split.people.some((p) => p.id === personId)) return 'not-found'
      if (s.paid[personId]) return 'already'
      this.setPaid(splitId, personId, true)
      return 'ok'
    },
    upsertGroup(g: Group) {
      const exists = state.groups.some((x) => x.id === g.id)
      commit({ ...state, groups: exists ? state.groups.map((x) => (x.id === g.id ? g : x)) : [...state.groups, g] })
    },
    deleteGroup(id: string) {
      commit({ ...state, groups: state.groups.filter((g) => g.id !== id) })
    },
    loadDemo(demo: { groups: Group[]; splits: SavedSplit[] }) {
      const keepS = state.splits.filter((s) => !s.demo)
      const keepG = state.groups.filter((g) => !g.demo)
      commit({ ...state, splits: [...demo.splits, ...keepS].sort((a, b) => b.split.date.localeCompare(a.split.date)), groups: [...keepG, ...demo.groups] })
    },
    clearDemo() {
      commit({ ...state, splits: state.splits.filter((s) => !s.demo), groups: state.groups.filter((g) => !g.demo) })
    },
    hasDemo(): boolean {
      return state.splits.some((s) => s.demo) || state.groups.some((g) => g.demo)
    },
    exportJson(): string {
      const { storageWarning: _w, ...persist } = state
      return JSON.stringify({ app: 'kongsilah', ...persist }, null, 2)
    },
    importJson(json: string): boolean {
      try {
        const parsed = JSON.parse(json)
        if (!isState(parsed)) return false
        commit({ ...emptyState(), profile: parsed.profile, splits: parsed.splits, groups: parsed.groups })
        return true
      } catch {
        return false
      }
    },
  }
}

export type Store = ReturnType<typeof createStore>

function safeLocalStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export const store = createStore(safeLocalStorage())

export function useStore(): State {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

export function uid(len = 8): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}
