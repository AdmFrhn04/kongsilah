import type { ReactNode } from 'react'

/** Thermal-receipt slip. Used only where money is shown. */
export function Receipt({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`receipt px-5 py-7 font-mono text-[15px] leading-relaxed ${className}`}>{children}</div>
}

export function Row({ left, right, strong, muted }: { left: ReactNode; right: ReactNode; strong?: boolean; muted?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? 'text-lg font-bold' : ''} ${muted ? 'text-muted' : ''}`}>
      <span className="min-w-0 break-words">{left}</span>
      <span className="shrink-0 tabular-nums">{right}</span>
    </div>
  )
}

export function Rule() {
  return <div className="receipt-rule my-3" />
}
