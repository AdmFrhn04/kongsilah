import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bell, CalendarClock, Check, ClipboardList, Clock, CreditCard, Link2, Pencil, Repeat, SearchX, Trash2, Undo2 } from 'lucide-react'
import { useT } from '../i18n'
import { computeBreakdown, fmtRM } from '../lib/money'
import { shareUrl } from '../lib/link'
import { isOverdue, splitStatus } from '../lib/status'
import { store, useStore } from '../lib/store'
import { groupReminderMessage, reminderMessage, statusMessage, waLink } from '../lib/whatsapp'
import { formatDate } from '../lib/dates'
import { Avatar, Button, btnClass, CatBadge, Empty, LinkButton, ProgressBar, TopBar } from '../components/ui'
import { ShareSheet } from '../components/ShareSheet'

function fmtPaidAt(ts: number, lang: 'ms' | 'en'): string {
  return new Date(ts).toLocaleString(lang === 'ms' ? 'ms-MY' : 'en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

type Badge = 'paid' | 'pending' | 'overdue' | 'payer'

function StatusBadge({ kind, label }: { kind: Badge; label: string }) {
  const style: Record<Badge, string> = {
    paid: 'bg-pandan/15 text-pandan',
    pending: 'bg-kunyit/25 text-[#7A5B00] dark:text-kunyit',
    overdue: 'bg-sambal/15 text-sambal',
    payer: 'bg-ink/10 text-muted',
  }
  const Icon = { paid: Check, pending: Clock, overdue: CalendarClock, payer: CreditCard }[kind]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${style[kind]}`}>
      <Icon size={12} strokeWidth={2.6} /> {label}
    </span>
  )
}

export function SplitDetail() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { splits } = useStore()
  const { t, lang } = useT()
  const nav = useNavigate()
  const saved = splits.find((s) => s.split.id === id)
  const [shareOpen, setShareOpen] = useState(params.get('new') === '1')

  if (!saved) {
    return (
      <div>
        <TopBar title="" back="/" />
        <Empty icon={SearchX} title={t('detail.notFound')} body="" action={<LinkButton to="/">{t('confirm.home')}</LinkButton>} />
      </div>
    )
  }

  const { split, paid } = saved
  const b = computeBreakdown(split)
  const st = splitStatus(saved)
  const url = shareUrl(split)
  const overdue = !st.done && isOverdue(split.dueDate)
  const unpaid = split.people.filter((p) => p.id !== split.payerId && !paid[p.id])

  return (
    <div>
      <TopBar title={split.title} back="/" />

      <section className="mb-5 flex items-center gap-4">
        <CatBadge category={split.category} size="lg" />
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {formatDate(split.date, lang)} — {t('cat.' + split.category)}
          </p>
          <p className="font-mono text-3xl font-bold tabular-nums">{fmtRM(st.totalSen)}</p>
          {split.note && <p className="mt-0.5 text-sm text-muted">{split.note}</p>}
        </div>
      </section>

      {split.dueDate && !st.done && (
        <div className={`mb-4 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold ${overdue ? 'bg-sambal/10 text-sambal' : 'bg-kunyit/25 text-[#7A5B00] dark:text-kunyit'}`}>
          <CalendarClock size={18} />
          {overdue ? t('due.overdueSince', { date: formatDate(split.dueDate, lang) }) : t('due.payBy', { date: formatDate(split.dueDate, lang) })}
        </div>
      )}

      <section className="section mb-5">
        <div className="mb-3 grid grid-cols-2 gap-4">
          <div>
            <p className="hint">{t('detail.collected')}</p>
            <p className="font-mono text-xl font-bold tabular-nums text-pandan">{fmtRM(st.collectedSen)}</p>
          </div>
          <div className="text-right">
            <p className="hint">{t('detail.outstanding')}</p>
            <p className={`font-mono text-xl font-bold tabular-nums ${st.outstandingSen ? 'text-sambal' : 'text-muted'}`}>{fmtRM(st.outstandingSen)}</p>
          </div>
        </div>
        <ProgressBar value={st.owedSen ? st.collectedSen / st.owedSen : 1} />
        <p className={`mt-3 text-sm font-bold ${st.done ? 'text-pandan' : 'text-muted'}`}>
          {st.done ? t('detail.allPaid') : t('home.paidOf', { paid: st.paidCount, total: st.debtors })}
        </p>
      </section>

      <h2 className="mb-2 text-lg font-extrabold">{t('detail.who')}</h2>
      <ul className="mb-5 flex flex-col gap-2">
        {split.people.map((p) => {
          const amt = b.perPerson[p.id]?.totalSen ?? 0
          const isPayer = p.id === split.payerId
          const paidAt = paid[p.id]
          const kind: Badge = isPayer ? 'payer' : paidAt ? 'paid' : overdue ? 'overdue' : 'pending'
          const label = isPayer ? t('detail.payer') : paidAt ? t('detail.paid') : overdue ? t('due.overdue') : t('detail.pending')
          return (
            <li key={p.id} className="rounded-2xl border border-line bg-paper p-3">
              <div className="flex items-center gap-3">
                <Avatar name={p.name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <StatusBadge kind={kind} label={label} />
                    {paidAt && <span className="text-xs text-muted">{fmtPaidAt(paidAt, lang)}</span>}
                  </div>
                </div>
                <span className="font-mono font-semibold tabular-nums">{fmtRM(amt)}</span>
              </div>
              {!isPayer && (
                <div className="mt-2.5 flex gap-2 border-t border-line pt-2.5">
                  {!paidAt && (
                    <a
                      href={waLink(p.phone, reminderMessage(split, p, amt, url, lang))}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366]/15 py-2 text-sm font-bold text-[#0f6b35] dark:text-[#5fe39a]"
                    >
                      <Bell size={15} /> {t('detail.remind')}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => store.setPaid(split.id, p.id, !paidAt)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-sm font-bold hover:border-ink"
                  >
                    {paidAt ? <Undo2 size={15} /> : <Check size={15} />} {paidAt ? t('detail.unmark') : t('detail.markPaid')}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-3">
        <Button block onClick={() => setShareOpen(true)}>
          <Link2 size={20} /> {t('detail.share')}
        </Button>
        <a href={waLink(undefined, statusMessage(split, paid, url, lang))} target="_blank" rel="noreferrer" className={btnClass('secondary', true)}>
          <ClipboardList size={20} /> {t('detail.shareStatus')}
        </a>
        {unpaid.length > 1 && (
          <a
            href={waLink(undefined, groupReminderMessage(split, unpaid.map((p) => ({ name: p.name, sen: b.perPerson[p.id]?.totalSen ?? 0 })), url, lang))}
            target="_blank"
            rel="noreferrer"
            className={btnClass('wa', true)}
          >
            <Bell size={20} /> {t('detail.remindAll')}
          </a>
        )}
        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" className="px-2" onClick={() => nav(`/new?edit=${split.id}`)}>
            <Pencil size={17} /> {t('detail.edit')}
          </Button>
          <Button variant="secondary" className="px-2" onClick={() => nav(`/new?repeat=${split.id}`)}>
            <Repeat size={17} /> {t('detail.repeat')}
          </Button>
          <Button
            variant="danger"
            className="px-2"
            onClick={() => {
              if (confirm(t('detail.confirmDelete'))) {
                store.deleteSplit(split.id)
                nav('/', { replace: true })
              }
            }}
          >
            <Trash2 size={17} /> {t('detail.delete')}
          </Button>
        </div>
      </div>

      <ShareSheet
        split={split}
        open={shareOpen}
        onClose={() => {
          setShareOpen(false)
          if (params.get('new')) setParams({}, { replace: true })
        }}
      />
    </div>
  )
}
