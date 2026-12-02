import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { fmtRM } from '../lib/money'
import { isOverdue, splitStatus } from '../lib/status'
import { store, useStore, type SavedSplit } from '../lib/store'
import { buildDemo } from '../lib/demo'
import { Button, CatBadge, Empty, LinkButton, ProgressBar } from '../components/ui'
import { GroupIcon } from '../components/Icon'
import { CalendarClock, Check, FlaskConical, Plus, ReceiptText } from 'lucide-react'
import { formatDate } from '../lib/dates'

function SplitRow({ s }: { s: SavedSplit }) {
  const { t, lang } = useT()
  const st = splitStatus(s)
  return (
    <Link to={`/split/${s.split.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 hover:border-ink">
      <CatBadge category={s.split.category} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-bold">{s.split.title}</span>
          <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">{fmtRM(st.totalSen)}</span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2 text-sm text-muted">
          <span>{formatDate(s.split.date, lang)}</span>
          <span className={`inline-flex items-center gap-1 ${st.done ? 'font-semibold text-pandan' : ''}`}>
            {st.done && <Check size={14} strokeWidth={3} />}
            {t('home.paidOf', { paid: st.paidCount, total: st.debtors })}
          </span>
        </div>
        {!st.done && isOverdue(s.split.dueDate) && (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-sambal/10 px-2 py-0.5 text-xs font-bold text-sambal">
            <CalendarClock size={13} /> {t('due.overdue')}
          </span>
        )}
        {!st.done && (
          <div className="mt-2">
            <ProgressBar value={st.debtors ? st.paidCount / st.debtors : 0} />
          </div>
        )}
      </div>
    </Link>
  )
}

export function Home() {
  const { profile, splits, groups } = useStore()
  const { t } = useT()
  const hasDemo = splits.some((s) => s.demo) || groups.some((g) => g.demo)
  const loadDemo = () => store.loadDemo(buildDemo(profile.name || t('demo.me')))
  const statuses = splits.map((s) => ({ s, st: splitStatus(s) }))
  const active = statuses.filter((x) => !x.st.done)
  const done = statuses.filter((x) => x.st.done)
  const owed = active.reduce((a, x) => a + x.st.outstandingSen, 0)
  const sessionGroups = groups.filter((g) => g.template)

  return (
    <div className="pt-6">
      <header className="mb-5">
        <p className="text-sm font-semibold text-muted">{t('app.tagline')}</p>
        <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight">
          {profile.name ? t('home.hi', { name: profile.name.split(' ')[0] }) : t('home.hiAnon')}
        </h1>
      </header>

      {hasDemo && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border-2 border-dashed border-ink/30 p-3.5">
          <FlaskConical size={22} className="shrink-0" />
          <p className="flex-1 text-sm font-semibold">{t('demo.banner')}</p>
          <button type="button" onClick={() => store.clearDemo()} className="shrink-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm font-bold hover:border-ink">
            {t('demo.clear')}
          </button>
        </div>
      )}

      {!profile.name && !hasDemo && (
        <div className="mb-5 rounded-2xl bg-kunyit/30 p-4">
          <h2 className="font-extrabold">{t('home.setup.title')}</h2>
          <p className="mt-1 text-sm">{t('home.setup.body')}</p>
          <div className="mt-3">
            <LinkButton to="/settings">{t('home.setup.cta')}</LinkButton>
          </div>
        </div>
      )}

      {splits.length > 0 && (
        <section className="mb-6 rounded-3xl bg-ink p-5 text-paper">
          <p className="text-sm font-semibold opacity-80">{t('home.owedToYou')}</p>
          <p className="mt-1 font-mono text-[40px] font-bold leading-none tabular-nums">{fmtRM(owed)}</p>
          <p className="mt-3 text-sm opacity-80">{active.length ? t('home.activeCount', { n: active.length }) : t('home.allClear')}</p>
        </section>
      )}

      {sessionGroups.length > 0 && (
        <div className="mb-6 flex gap-3 overflow-x-auto pb-1">
          {sessionGroups.map((g) => (
            <Link
              key={g.id}
              to={`/groups/${g.id}?session=1`}
              className="flex min-w-[220px] items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 hover:border-ink"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#D6F0E2] text-[#14653F] dark:bg-[#1d4434] dark:text-[#8BE0B4]" aria-hidden>
                <GroupIcon icon={g.emoji} />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-bold">{g.name}</span>
                <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-pandan"><Plus size={14} strokeWidth={3} /> {t('home.session')}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {splits.length === 0 ? (
        <Empty
          icon={ReceiptText}
          title={t('home.empty.title')}
          body={t('home.empty.body')}
          action={
            <div className="flex flex-wrap gap-2">
              <LinkButton to="/new">{t('home.empty.cta')}</LinkButton>
              <Button variant="secondary" onClick={loadDemo}>
                <FlaskConical size={18} /> {t('demo.load')}
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {active.length > 0 && (
            <section className="mb-6">
              <h2 className="mb-3 text-lg font-extrabold">{t('home.active')}</h2>
              <div className="flex flex-col gap-2.5">
                {active.map(({ s }) => (
                  <SplitRow key={s.split.id} s={s} />
                ))}
              </div>
            </section>
          )}
          {done.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-extrabold">{t('home.done')}</h2>
              <div className="flex flex-col gap-2.5">
                {done.map(({ s }) => (
                  <SplitRow key={s.split.id} s={s} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
