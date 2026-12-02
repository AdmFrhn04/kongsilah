import { useMemo } from 'react'
import { useT } from '../i18n'
import { computeBreakdown, fmtRM } from '../lib/money'
import { useStore } from '../lib/store'
import { CATEGORIES } from '../lib/types'
import { formatMonth, monthKey } from '../lib/dates'
import { Avatar, CAT_EMOJI, Empty, TopBar } from '../components/ui'

function Bars({ rows }: { rows: { label: string; sen: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.sen))
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-semibold">{r.label}</span>
            <span className="font-mono tabular-nums text-muted">{fmtRM(r.sen)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-base">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(r.sen / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function fmtDuration(ms: number, lang: 'ms' | 'en'): string {
  const m = Math.max(1, Math.round(ms / 60000))
  if (m < 60) return `${m} ${lang === 'ms' ? 'min' : 'min'}`
  const h = Math.round(m / 6) / 10
  if (h < 48) return `${h} ${lang === 'ms' ? 'jam' : 'hrs'}`
  return `${Math.round(h / 24)} ${lang === 'ms' ? 'hari' : 'days'}`
}

export function Stats() {
  const { splits } = useStore()
  const { t, lang } = useT()

  const data = useMemo(() => {
    let total = 0
    let people = 0
    const byCat: Record<string, number> = {}
    const byMonth: Record<string, number> = {}
    const speed: Record<string, { name: string; sum: number; n: number }> = {}
    for (const s of splits) {
      const b = computeBreakdown(s.split)
      total += b.totalSen
      people += s.split.people.length - 1
      byCat[s.split.category] = (byCat[s.split.category] ?? 0) + b.totalSen
      const mk = monthKey(s.split.date)
      byMonth[mk] = (byMonth[mk] ?? 0) + b.totalSen
      for (const p of s.split.people) {
        const ts = s.paid[p.id]
        if (!ts || p.id === s.split.payerId) continue
        const k = p.name.trim().toLowerCase()
        speed[k] ??= { name: p.name.trim(), sum: 0, n: 0 }
        speed[k].sum += Math.max(0, ts - s.createdAt)
        speed[k].n++
      }
    }
    const cats = CATEGORIES.filter((c) => byCat[c]).map((c) => ({ label: `${CAT_EMOJI[c]} ${t('cat.' + c)}`, sen: byCat[c] })).sort((a, b) => b.sen - a.sen)
    const months = Object.keys(byMonth).sort().slice(-6).map((k) => ({ label: formatMonth(k, lang), sen: byMonth[k] }))
    const fastest = Object.values(speed).map((x) => ({ name: x.name, avg: x.sum / x.n, n: x.n })).sort((a, b) => a.avg - b.avg).slice(0, 5)
    return { total, minutes: people * 3, cats, months, fastest }
  }, [splits, t, lang])

  return (
    <div>
      <TopBar title={t('stats.title')} />
      {splits.length === 0 ? (
        <Empty emoji="📊" title={t('stats.title')} body={t('stats.empty')} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-ink p-4 text-paper">
              <p className="text-sm opacity-80">{t('stats.total')}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{fmtRM(data.total)}</p>
              <p className="mt-1 text-sm opacity-80">
                {splits.length} {t('stats.splits')}
              </p>
            </div>
            <div className="rounded-2xl bg-kunyit p-4 text-[#1C2B4A]">
              <p className="text-sm font-semibold">{t('stats.saved')}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{data.minutes}</p>
              <p className="mt-1 text-sm">{t('stats.min')}</p>
            </div>
          </div>
          <p className="hint -mt-2">{t('stats.savedHint')}</p>

          {data.fastest.length > 0 && (
            <section className="section">
              <h2 className="text-lg font-extrabold">👑 {t('stats.fastest')}</h2>
              <p className="hint mb-3">{t('stats.fastestHint')}</p>
              <ol className="flex flex-col gap-2">
                {data.fastest.map((f, i) => (
                  <li key={f.name} className="flex items-center gap-3">
                    <span className="w-6 text-center font-mono font-bold text-muted">{i + 1}</span>
                    <Avatar name={f.name} size={32} />
                    <span className="flex-1 font-semibold">
                      {f.name} {i === 0 && '👑'}
                    </span>
                    <span className="font-mono text-sm tabular-nums">{fmtDuration(f.avg, lang)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="section">
            <h2 className="mb-3 text-lg font-extrabold">{t('stats.byCat')}</h2>
            <Bars rows={data.cats} />
          </section>
          <section className="section">
            <h2 className="mb-3 text-lg font-extrabold">{t('stats.byMonth')}</h2>
            <Bars rows={data.months} />
          </section>
        </div>
      )}
    </div>
  )
}
