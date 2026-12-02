import { useEffect, useRef, useState } from 'react'
import { senToPlain, toSen } from '../lib/money'

/** Ringgit text input that reports sen. Keeps the user's typing while focused. */
export function MoneyInput({
  value,
  onChange,
  label,
  className = '',
  big,
  id,
}: {
  value: number
  onChange: (sen: number) => void
  label: string
  className?: string
  big?: boolean
  id?: string
}) {
  const [text, setText] = useState(value ? senToPlain(value) : '')
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(value ? senToPlain(value) : '')
  }, [value])
  return (
    <div className={`relative ${className}`}>
      <span className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted ${big ? 'text-xl' : ''}`}>RM</span>
      <input
        id={id}
        aria-label={label}
        inputMode="decimal"
        placeholder="0.00"
        className={`field font-mono tabular-nums ${big ? 'py-4 pl-14 text-2xl font-bold' : 'pl-12'}`}
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false
          setText(value ? senToPlain(value) : '')
        }}
        onChange={(e) => {
          const v = e.target.value.replace(/[^\d.,]/g, '').replace(',', '.')
          setText(v)
          const sen = v === '' ? 0 : toSen(v)
          if (sen !== null) onChange(sen)
        }}
      />
    </div>
  )
}
