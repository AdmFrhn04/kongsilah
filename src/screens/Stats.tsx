import { useMemo, useState, type ReactNode } from 'react'
import { ChartColumn, Crown } from 'lucide-react'
import { useT } from '../i18n'
import { computeBreakdown, fmtRM } from '../lib/money'
import { useStore, type SavedSplit } from '../lib/store'
import { splitStatus } from '../lib/status'
import { CATEGORIES } from '../lib/types'
import { formatMonth, monthKey, todayISO } from '../lib/dates'
import { Avatar, Chip, Empty, TopBar } from '../components/ui'
import { CAT_STYLE, CatIcon, GroupIcon } from '../components/Icon'

type Period = 'month' | '3m' | 'all'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Time buckets for the trend chart: days (this month), weeks (3 months) or months (all). */
function buckets(period: Period, splits: SavedSplit[], lang: 'ms' | 'en'): { key: string; label: string; from: string; to: string }[] {
  const today = new Date(todayISO() + 'T00:00:00')
  const short = (d: Date) => d.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-MY', { day: 'numeric', month: 'short' })
  if (period === 'month') {
    const out = []
    for (let d = new Date(today.getFullYear(), today.getMonth(), 1); d <= today; d.setDate(d.getDate() + 1)) {
      out.push({ key: iso(d), label: short(d), from: iso(d), to: iso(d) })
    }
    return out
  }
  if (period === '3m') {
    const out = []
    const start = new Date(today)
    start.setDate(start.getDate() - 7 * 12 - ((today.getDay() + 6) % 7)) // Monday, 12 weeks back
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 7)) {
      const end = new Date(d)
      end.setDate(end.getDate() + 6)
      out.push({ key: iso(d), label: short(d), from: iso(d), to: iso(end) })
    }
    return out
  }
  const first = splits.reduce((m, s) => (s.split.date < m ? s.split.date : m), todayISO()).slice(0, 7)
  const out = []
  const d = new Date(first + '-01T00:00:00')
  d.setMonth(Math.min(d.getMonth(), today.getMonth() - 1 + (today.getFullYear() - d.getFullYear()) * 12))
  for (; d <= today; d.setMonth(d.getMonth() + 1)) {
    const k = monthKey(iso(d))
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0)
    out.push({ key: k, label: formatMonth(k, lang), from: iso(d), to: iso(end) })
  }
  return out
}

function Trend({ points, ariaLabel }: { points: { label: string; sen: number }[]; ariaLabel: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 340
  const H = 150
  const PAD = { l: 4, r: 4, t: 12, b: 22 }
  const max = Math.max(1, ...points.map((p) => p.sen))
  const n = points.length
  const x = (i: number) => PAD.l + (n <= 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (n - 1))
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.sen).toFixed(1)}`).join(' ')
  const area = `${line} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`
  const h = hover ?? null

  const pick = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect()
    const rel = ((clientX - r.left) / r.width) * W
    let best = 0
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - rel) < Math.abs(x(best) - rel)) best = i
    setHover(best)
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none select-none text-ink"
        role="img"
        aria-label={ariaLabel}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setHover(null)}
      >
        {[0.5, 1].map((f) => (
          <line key={f} x1={PAD.l} x2={W - PAD.r} y1={y(max * f)} y2={y(max * f)} className="stroke-line" strokeWidth="1" strokeDasharray="3 4" />
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} className="stroke-line" strokeWidth="1" />
        <path d={area} fill="currentColor" opacity="0.08" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h !== null && (
          <>
            <line x1={x(h)} x2={x(h)} y1={PAD.t - 6} y2={y(0)} className="stroke-muted" strokeWidth="1" />
            <circle cx={x(h)} cy={y(points[h].sen)} r="5" fill="currentColor" className="stroke-paper" strokeWidth="2" />
          </>
        )}
        <text x={PAD.l} y={H - 6} className="fill-muted text-[10px]">
          {points[0]?.label}
        </text>
        <text x={W - PAD.r} y={H - 6} textAnchor="end" className="fill-muted text-[10px]">
          {points[n - 1]?.label}
        </text>
      </svg>
      {h !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-paper shadow"
          style={{ left: `${Math.min(85, Math.max(15, (x(h) / W) * 100))}%` }}
          role="status"
        >
          {points[h].label}: <span className="font-mono">{fmtRM(points[h].sen)}</span>
        </div>
      )}
    </div>
  )
}

function Bars({ rows }: { rows: { key: string; label: ReactNode; sen: number; sub?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.sen))
  const total = rows.reduce((a, r) => a + r.sen, 0)
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="mb-1 flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-semibold">{r.label}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {fmtRM(r.sen)} <span className="text-muted">· {total ? Math.round((r.sen / total) * 100) : 0}%</span>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-base">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(r.sen / max) * 100}%` }} />
          </div>
          {r.sub && <p className="mt-1 text-xs text-muted">{r.sub}</p>}
        </li>
      ))}
    </ul>
  )
}

function fmtDuration(ms: number, lang: 'ms' | 'en'): string {
  const m = Math.max(1, Math.round(ms / 60000))
  if (m < 60) return `${m} min`
  const h = Math.round(m / 6) / 10
  if (h < 48) return `${h} ${lang === 'ms' ? 'jam' : 'hrs'}`
  return `${Math.round(h / 24)} ${lang === 'ms' ? 'hari' : 'days'}`
}

export function Stats() {
  const { splits, groups, profile } = useStore()
  const { t, lang } = useT()
  const [period, setPeriod] = useState<Period>('month')

  const data = useMemo(() => {
    const bs = buckets(period, splits, lang)
    const from = bs[0]?.from ?? '0000'
    const inRange = splits.filter((s) => s.split.date >= from && s.split.date <= todayISO())
    const me = (profile.name || t('demo.me')).trim().toLowerCase()
    let total = 0
    let mine = 0
    let outstanding = 0
    let people = 0
    const byCat: Record<string, number> = {}
    const byGroup: Record<string, { sen: number; n: number; last: string }> = {}
    const speed: Record<string, { name: string; sum: number; n: number }> = {}
    const series = bs.map((b) => ({ label: b.label, sen: 0, from: b.from, to: b.to }))
    for (const s of inRange) {
      const b = computeBreakdown(s.split)
      total += b.totalSen
      people += s.split.people.length - 1
      outstanding += splitStatus(s).outstandingSen
      // no profile name yet: assume this phone's owner is the payer
      const myId = s.split.people.find((p) => p.name.trim().toLowerCase() === me)?.id ?? (profile.name ? undefined : s.split.payerId)
      if (myId) mine += b.perPerson[myId]?.totalSen ?? 0
      byCat[s.split.category] = (byCat[s.split.category] ?? 0) + b.totalSen
      if (s.split.groupId) {
        const g = (byGroup[s.split.groupId] ??= { sen: 0, n: 0, last: '' })
        g.sen += b.totalSen
        g.n++
        if (s.split.date > g.last) g.last = s.split.date
      }
      const slot = series.find((x) => s.split.date >= x.from && s.split.date <= x.to)
      if (slot) slot.sen += b.totalSen
      for (const p of s.split.people) {
        const ts = s.paid[p.id]
        if (!ts || p.id === s.split.payerId) continue
        const k = p.name.trim().toLowerCase()
        speed[k] ??= { name: p.name.trim(), sum: 0, n: 0 }
        speed[k].sum += Math.max(0, ts - s.createdAt)
        speed[k].n++
      }
    }
    const cats = CATEGORIES.filter((c) => byCat[c])
      .map((c) => ({
        key: c,
        label: (
          <>
            <span className={`grid h-7 w-7 place-items-center rounded-lg ${CAT_STYLE[c]}`}>
              <CatIcon category={c} size={15} />
            </span>
            {t('cat.' + c)}
          </>
        ),
        sen: byCat[c],
      }))
      .sort((a, b) => b.sen - a.sen)
    const grp = Object.entries(byGroup)
      .map(([id, v]) => {
        const g = groups.find((x) => x.id === id)
        return {
          key: id,
          label: (
            <>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#D6F0E2] text-[#14653F] dark:bg-[#1d4434] dark:text-[#8BE0B4]">
                <GroupIcon icon={g?.emoji ?? 'court'} size={15} />
              </span>
              <span className="truncate">{g?.name ?? t('stats.oldGroup')}</span>
            </>
          ),
          sen: v.sen,
          sub: t('stats.groupSub', { n: v.n, avg: fmtRM(Math.round(v.sen / v.n)) }),
        }
      })
      .sort((a, b) => b.sen - a.sen)
    const fastest = Object.values(speed)
      .map((x) => ({ name: x.name, avg: x.sum / x.n }))
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 5)
    return { count: inRange.length, total, mine, outstanding, minutes: people * 3, series, cats, grp, fastest }
  }, [splits, groups, profile.name, period, lang, t])

  if (splits.length === 0) {
    return (
      <div>
        <TopBar title={t('stats.title')} />
        <Empty icon={ChartColumn} title={t('stats.title')} body={t('stats.empty')} />
      </div>
    )
  }

  return (
    <div>
      <TopBar title={t('stats.title')} />
      <div className="mb-4 flex gap-2" role="group" aria-label={t('stats.period')}>
        {(['month', '3m', 'all'] as Period[]).map((p) => (
          <Chip key={p} active={period === p} onClick={() => setPeriod(p)}>
            {t('stats.p.' + p)}
          </Chip>
        ))}
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-ink p-4 text-paper">
          <p className="text-sm opacity-80">{t('stats.total')}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{fmtRM(data.total)}</p>
          <p className="mt-1 text-sm opacity-80">
            {data.count} {t('stats.splits')}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-paper p-4">
          <p className="text-sm text-muted">{t('stats.mine')}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{fmtRM(data.mine)}</p>
          <p className="mt-1 text-sm text-muted">{t('stats.mineHint')}</p>
        </div>
        <div className="rounded-2xl border border-line bg-paper p-4">
          <p className="text-sm text-muted">{t('detail.outstanding')}</p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${data.outstanding ? 'text-sambal' : ''}`}>{fmtRM(data.outstanding)}</p>
        </div>
        <div className="rounded-2xl bg-kunyit p-4 text-[#1C2B4A]">
          <p className="text-sm font-semibold">{t('stats.saved')}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {data.minutes} <span className="text-base">{t('stats.min')}</span>
          </p>
        </div>
      </div>
      <p className="hint mb-4">{t('stats.savedHint')}</p>

      <section className="section mb-4">
        <h2 className="text-lg font-extrabold">{t('stats.trend')}</h2>
        <p className="hint mb-2">{t('stats.trendHint.' + period)}</p>
        <Trend points={data.series} ariaLabel={t('stats.trend')} />
      </section>

      {data.cats.length > 0 && (
        <section className="section mb-4">
          <h2 className="mb-3 text-lg font-extrabold">{t('stats.byCat')}</h2>
          <Bars rows={data.cats} />
        </section>
      )}

      {data.grp.length > 0 && (
        <section className="section mb-4">
          <h2 className="mb-3 text-lg font-extrabold">{t('stats.byGroup')}</h2>
          <Bars rows={data.grp} />
        </section>
      )}

      {data.fastest.length > 0 && (
        <section className="section mb-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Crown size={20} className="text-[#B88A00] dark:text-kunyit" /> {t('stats.fastest')}
          </h2>
          <p className="hint mb-3">{t('stats.fastestHint')}</p>
          <ol className="flex flex-col gap-2">
            {data.fastest.map((f, i) => (
              <li key={f.name} className="flex items-center gap-3">
                <span className="w-6 text-center font-mono font-bold text-muted">{i + 1}</span>
                <Avatar name={f.name} size={32} />
                <span className="flex flex-1 items-center gap-1.5 font-semibold">
                  {f.name} {i === 0 && <Crown size={16} className="text-[#B88A00] dark:text-kunyit" />}
                </span>
                <span className="font-mono text-sm tabular-nums">{fmtDuration(f.avg, lang)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
