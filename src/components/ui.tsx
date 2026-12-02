import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Category } from '../lib/types'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'wa'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:opacity-90',
  secondary: 'bg-paper text-ink border border-line hover:border-ink',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-paper text-sambal border border-sambal/40 hover:bg-sambal/5',
  wa: 'bg-[#25D366] text-[#08311b] hover:brightness-95',
}

/** Shared button look, also for <a> elements that act as buttons. */
export function btnClass(variant: Variant = 'primary', block = false, extra = ''): string {
  return `inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-base font-bold transition
    disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${extra}`
}

export function Button({
  variant = 'primary',
  block,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return <button className={btnClass(variant, block, className)} {...rest} />
}

export const CAT_EMOJI: Record<Category, string> = {
  food: '🍜',
  court: '🏸',
  shopping: '🛍️',
  trip: '✈️',
  bills: '💡',
  other: '✨',
}

export const CAT_TINT: Record<Category, string> = {
  food: 'bg-[#FFE7C2] dark:bg-[#4a3a1c]',
  court: 'bg-[#D6F0E2] dark:bg-[#1d4434]',
  shopping: 'bg-[#F7DCEB] dark:bg-[#4a2338]',
  trip: 'bg-[#DCE8FB] dark:bg-[#22355a]',
  bills: 'bg-[#FFF3B8] dark:bg-[#4a4319]',
  other: 'bg-[#E9E3FA] dark:bg-[#352c55]',
}

export function CatBadge({ category, size = 'md' }: { category: Category; size?: 'md' | 'lg' }) {
  const s = size === 'lg' ? 'h-14 w-14 text-3xl rounded-2xl' : 'h-11 w-11 text-xl rounded-xl'
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center ${s} ${CAT_TINT[category]}`}>
      {CAT_EMOJI[category]}
    </span>
  )
}

const AVATAR_TINTS = ['#FFD9A8', '#BDE8D0', '#F6C6DC', '#C8DAFA', '#FFEE9E', '#DCD2F7', '#BFE6EE']

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full font-bold text-[#1C2B4A]"
      style={{ width: size, height: size, background: AVATAR_TINTS[h % AVATAR_TINTS.length], fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  )
}

export function TopBar({ title, back, right }: { title: string; back?: string | true; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-4 flex min-h-[56px] items-center gap-2 bg-base/90 px-4 backdrop-blur">
      {back && (
        <button
          onClick={() => (back === true ? nav(-1) : nav(back))}
          aria-label="Back"
          className="-ml-2 grid h-11 w-11 place-items-center rounded-full text-2xl hover:bg-ink/5"
        >
          ‹
        </button>
      )}
      <h1 className="flex-1 truncate text-xl font-extrabold tracking-tight">{title}</h1>
      {right}
    </header>
  )
}

export function Chip({
  active,
  children,
  onClick,
  className = '',
}: {
  active?: boolean
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition
        ${active ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink hover:border-ink'} ${className}`}
    >
      {children}
    </button>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#0b1426]/50" onClick={onClose} />
      <div className="sheet-up relative max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-base p-5 pb-8 pb-safe">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
        <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Empty({ emoji, title, body, action }: { emoji: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-line p-6">
      <span className="text-4xl" aria-hidden>
        {emoji}
      </span>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="hint max-w-[36ch]">{body}</p>
      {action}
    </div>
  )
}

let toastSet: ((s: string | null) => void) | null = null
export function toast(msg: string) {
  toastSet?.(msg)
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    toastSet = setMsg
    return () => {
      toastSet = null
    }
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 2200)
    return () => clearTimeout(t)
  }, [msg])
  if (!msg) return null
  return (
    <div role="status" className="fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4">
      <div className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper shadow-lg">{msg}</div>
    </div>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(value * 100)}>
      <div className="h-full rounded-full bg-pandan transition-all" style={{ width: `${Math.min(100, value * 100)}%` }} />
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-4">
      <span className="font-semibold">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-pandan' : 'bg-line'}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

export function LinkButton({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: 'bg-ink text-paper',
    secondary: 'bg-paper text-ink border border-line',
    ghost: 'text-ink',
    danger: 'text-sambal',
    wa: 'bg-[#25D366] text-[#08311b]',
  }
  return (
    <Link to={to} className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 font-bold ${styles[variant]}`}>
      {children}
    </Link>
  )
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
