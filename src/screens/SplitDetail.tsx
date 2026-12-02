import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useT } from '../i18n'
import { computeBreakdown, fmtRM } from '../lib/money'
import { shareUrl } from '../lib/link'
import { splitStatus } from '../lib/status'
import { store, useStore } from '../lib/store'
import { groupReminderMessage, reminderMessage, waLink } from '../lib/whatsapp'
import { formatDate } from '../lib/dates'
import { Avatar, Button, btnClass, CatBadge, Empty, LinkButton, ProgressBar, TopBar } from '../components/ui'
import { ShareSheet } from '../components/ShareSheet'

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
        <Empty emoji="🔍" title={t('detail.notFound')} body="" action={<LinkButton to="/">{t('confirm.home')}</LinkButton>} />
      </div>
    )
  }

  const { split, paid } = saved
  const b = computeBreakdown(split)
  const st = splitStatus(saved)
  const url = shareUrl(split)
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
        {st.done && <p className="mt-3 font-bold text-pandan">{t('detail.allPaid')}</p>}
      </section>

      <ul className="mb-5 flex flex-col gap-2">
        {split.people.map((p) => {
          const amt = b.perPerson[p.id]?.totalSen ?? 0
          const isPayer = p.id === split.payerId
          const isPaid = !!paid[p.id]
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-3">
              <Avatar name={p.name} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className={`text-sm font-semibold ${isPayer ? 'text-muted' : isPaid ? 'text-pandan' : 'text-sambal'}`}>
                  {isPayer ? `💳 ${t('detail.payer')}` : isPaid ? `✓ ${t('detail.paid')}` : t('detail.unpaid')}
                </p>
              </div>
              <span className="font-mono font-semibold tabular-nums">{fmtRM(amt)}</span>
              {!isPayer && (
                <div className="flex flex-col gap-1">
                  {!isPaid && (
                    <a
                      href={waLink(p.phone, reminderMessage(split, p, amt, url, lang))}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-[#25D366]/15 px-2.5 py-1.5 text-center text-xs font-bold text-[#0f6b35] dark:text-[#5fe39a]"
                    >
                      {t('detail.remind')}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => store.setPaid(split.id, p.id, !isPaid)}
                    className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold hover:border-ink"
                  >
                    {isPaid ? t('detail.unmark') : t('detail.markPaid')}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-3">
        <Button block onClick={() => setShareOpen(true)}>
          🔗 {t('detail.share')}
        </Button>
        {unpaid.length > 1 && (
          <a
            href={waLink(
              undefined,
              groupReminderMessage(split, unpaid.map((p) => ({ name: p.name, sen: b.perPerson[p.id]?.totalSen ?? 0 })), url, lang),
            )}
            target="_blank"
            rel="noreferrer"
            className={btnClass('wa', true)}
          >
            🔔 {t('detail.remindAll')}
          </a>
        )}
        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={() => nav(`/new?edit=${split.id}`)}>
            ✏️ {t('detail.edit')}
          </Button>
          <Button variant="secondary" onClick={() => nav(`/new?repeat=${split.id}`)}>
            🔁 {t('detail.repeat')}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm(t('detail.confirmDelete'))) {
                store.deleteSplit(split.id)
                nav('/', { replace: true })
              }
            }}
          >
            🗑️ {t('detail.delete')}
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
