import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { translate } from '../i18n'
import { computeBreakdown, fmtRM, senToPlain } from '../lib/money'
import { appBase, decodeSplit } from '../lib/link'
import { withAmount } from '../lib/duitnow'
import { store, useStore } from '../lib/store'
import { paidMessage, waLink } from '../lib/whatsapp'
import { formatDate } from '../lib/dates'
import { Avatar, Button, copyText, toast } from '../components/ui'
import { CAT_STYLE, CatIcon } from '../components/Icon'
import { CalendarClock, Copy, CreditCard, Download, Landmark, PartyPopper, ReceiptText } from 'lucide-react'
import { isOverdue } from '../lib/status'
import { Receipt, Row, Rule } from '../components/Receipt'
import { useQrDataUrl, QR } from '../components/QR'

function local(key: string, value?: string | null): string | null {
  try {
    if (value === undefined) return localStorage.getItem(key)
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage blocked: fine, just not remembered */
  }
  return null
}

function LangToggle() {
  const { profile } = useStore()
  return (
    <div className="flex rounded-full border border-line bg-paper p-0.5 text-xs font-bold" role="group" aria-label="Language">
      {(['ms', 'en'] as const).map((l) => (
        <button key={l} type="button" aria-pressed={profile.lang === l} onClick={() => store.saveProfile({ lang: l })} className={`rounded-full px-3 py-1.5 ${profile.lang === l ? 'bg-ink text-paper' : ''}`}>
          {l === 'ms' ? 'BM' : 'EN'}
        </button>
      ))}
    </div>
  )
}

export function FriendView() {
  const { data = '' } = useParams()
  const { profile, splits } = useStore()
  const lang = profile.lang
  const t = (k: string, v?: Record<string, string | number>) => translate(lang, k, v)
  const split = useMemo(() => decodeSplit(data), [data])
  const [pid, setPid] = useState<string | null>(() => (split ? local(`kongsilah:me:${split.id}`) : null))
  const [tapped, setTapped] = useState(false)
  const [usePlainQr, setUsePlainQr] = useState(false)

  useEffect(() => {
    if (split && pid) setTapped(!!local(`kongsilah:tapped:${split.id}:${pid}`))
  }, [split, pid])

  if (!split) {
    return (
      <div className="mx-auto max-w-[480px] px-4 pt-16">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-paper" aria-hidden>
          <ReceiptText size={34} />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">{t('friend.broken.title')}</h1>
        <p className="hint mt-2">{t('friend.broken.body')}</p>
      </div>
    )
  }

  const b = computeBreakdown(split)
  const person = split.people.find((p) => p.id === pid && p.id !== split.payerId) ?? null
  const share = person ? b.perPerson[person.id] : null
  const amt = share?.totalSen ?? 0
  const ownSplit = splits.some((s) => s.split.id === split.id)
  const amountQr = split.payerQr && amt > 0 ? withAmount(split.payerQr, amt) : null
  const qrText = amountQr && !usePlainQr ? amountQr : split.payerQr

  const pick = (id: string | null) => {
    setPid(id)
    local(`kongsilah:me:${split.id}`, id)
    if (id) window.scrollTo({ top: 0 })
  }

  const markTapped = () => {
    if (!person) return
    local(`kongsilah:tapped:${split.id}:${person.id}`, String(Date.now()))
    setTapped(true)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({ particleCount: 140, spread: 75, origin: { y: 0.7 }, colors: ['#F5C518', '#1F8A5B', '#D6453B', '#1C2B4A'] })
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-[480px] px-4 pb-16 pt-5">
      <div className="mb-5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold tracking-tight">
          <ReceiptText size={18} /> KongsiLah
        </span>
        <LangToggle />
      </div>

      {ownSplit && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-kunyit/30 p-3 text-sm font-semibold">
          <span>{t('friend.ownSplit')}</span>
          <Link to={`/split/${split.id}`} className="shrink-0 underline underline-offset-4">
            {t('friend.openDashboard')}
          </Link>
        </div>
      )}

      <header className="mb-5">
        <p className="text-sm font-semibold text-muted">{t('friend.paidFor', { payer: split.payerName })}</p>
        <div className="mt-2 flex items-center gap-3">
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${CAT_STYLE[split.category]}`}>
            <CatIcon category={split.category} size={24} />
          </span>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{split.title}</h1>
        </div>
        <p className="mt-2 text-sm text-muted">
          {formatDate(split.date, lang)} — {fmtRM(b.totalSen)}
        </p>
        {split.dueDate && (
          <p className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${isOverdue(split.dueDate) ? 'bg-sambal/10 text-sambal' : 'bg-kunyit/25 text-[#7A5B00] dark:text-kunyit'}`}>
            <CalendarClock size={15} /> {t('due.payBy', { date: formatDate(split.dueDate, lang) })}
          </p>
        )}
      </header>

      {!person && (
        <section>
          <h2 className="text-xl font-extrabold">{t('friend.who')}</h2>
          <p className="hint mb-4">{t('friend.pickName')}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {split.people.map((p) => {
              const isPayer = p.id === split.payerId
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isPayer}
                  onClick={() => pick(p.id)}
                  className="flex min-h-[64px] items-center gap-3 rounded-2xl border-2 border-line bg-paper p-3 text-left font-bold transition hover:border-ink disabled:opacity-50"
                >
                  <Avatar name={p.name} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate">{p.name}</span>
                    <span className="block text-xs font-semibold text-muted">{isPayer ? (
                        <span className="inline-flex items-center gap-1">
                          <CreditCard size={12} /> {t('friend.isPayer')}
                        </span>
                      ) : (
                        fmtRM(b.perPerson[p.id]?.totalSen ?? 0)
                      )}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {person && share && (
        <>
          <Receipt className="printing mb-5">
            <div className="text-center font-sans">
              <p className="text-sm font-semibold text-muted">{t('friend.forName', { name: person.name })}</p>
              <p className="mt-1 text-sm font-bold">{t('friend.yourShare')}</p>
              <p className="mt-1 font-mono text-[44px] font-bold leading-none tabular-nums">{fmtRM(amt)}</p>
            </div>
            {(share.items.length > 0 || share.chargesSen !== 0) && <Rule />}
            {share.items.map((it, i) => (
              <Row key={i} left={it.name} right={fmtRM(it.sen)} />
            ))}
            {split.mode !== 'items' && share.chargesSen !== 0 && <Row left={t('mode.' + split.mode)} right={fmtRM(share.baseSen)} />}
            {share.chargesSen > 0 && <Row muted left={t('friend.charges')} right={fmtRM(share.chargesSen)} />}
            {share.chargesSen < 0 && <Row muted left={t('friend.discount')} right={fmtRM(share.chargesSen)} />}
            {split.note && (
              <>
                <Rule />
                <p className="text-sm text-muted">{split.note}</p>
              </>
            )}
          </Receipt>

          {tapped ? (
            <section className="section mb-5 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-pandan/15 text-pandan" aria-hidden>
                <PartyPopper size={32} />
              </span>
              <h2 className="mt-2 text-xl font-extrabold">{t('friend.thanks', { name: person.name })}</h2>
              <p className="hint mt-1">{t('friend.thanksBody', { payer: split.payerName })}</p>
              <a href={waLink(split.payerPhone, paidMessage(split, person, amt, lang, appBase()))} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold underline underline-offset-4">
                {t('friend.again')}
              </a>
            </section>
          ) : (
            <section className="section mb-5">
              <h2 className="mb-3 text-lg font-extrabold">{t('friend.payWith', { payer: split.payerName })}</h2>
              {qrText ? (
                <PayQr text={qrText} hint={amountQr && !usePlainQr ? t('friend.qrAmount') : t('friend.qrPlain', { amt: fmtRM(amt) })} saveLabel={t('friend.saveQr')} fileName={`kongsilah-${split.payerName}-${senToPlain(amt)}.png`} />
              ) : (
                <p className="hint">{t('friend.noQr', { payer: split.payerName })}</p>
              )}
              {amountQr && (
                <button type="button" onClick={() => setUsePlainQr(!usePlainQr)} className="mt-3 block w-full text-center text-sm font-semibold text-muted underline underline-offset-4">
                  {usePlainQr ? t('friend.qrTogglePlain') : t('friend.qrToggleAmount')}
                </button>
              )}
              <div className="mt-4 flex flex-col gap-2">
                <Button variant="secondary" block onClick={async () => (await copyText(senToPlain(amt))) && toast(t('friend.copied'))}>
                  <Copy size={18} /> {t('friend.copyAmt')} ({fmtRM(amt)})
                </Button>
                {split.payerBank && (
                  <div className="flex items-center gap-2 rounded-xl border border-line px-4 py-2">
                    <span className="inline-flex flex-1 items-center gap-2 text-sm font-semibold">
                      <Landmark size={16} /> {split.payerBank}
                    </span>
                    <button type="button" className="rounded-lg px-2 py-1.5 text-sm font-bold underline underline-offset-4" onClick={async () => (await copyText(split.payerBank!.replace(/[^\d]/g, '') || split.payerBank!)) && toast(t('friend.copied'))}>
                      {t('friend.copyBank')}
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {!tapped && (
            <div className="mb-6">
              <a
                href={waLink(split.payerPhone, paidMessage(split, person, amt, lang, appBase()))}
                target="_blank"
                rel="noreferrer"
                onClick={markTapped}
                className="flex min-h-[60px] w-full items-center justify-center rounded-xl bg-pandan text-lg font-extrabold text-white hover:brightness-95"
              >
                {t('friend.iPaid')}
              </a>
              <p className="hint mt-2 text-center">{t('friend.iPaidHint', { payer: split.payerName })}</p>
            </div>
          )}

          <button type="button" onClick={() => pick(null)} className="mx-auto block text-sm font-semibold text-muted underline underline-offset-4">
            {t('friend.notYou')}
          </button>
        </>
      )}

      <Link to="/" className="mt-10 block rounded-2xl border-2 border-dashed border-line p-4 text-center text-sm font-semibold text-muted hover:border-ink">
        {t('friend.cta')}
      </Link>
    </div>
  )
}

function PayQr({ text, hint, saveLabel, fileName }: { text: string; hint: string; saveLabel: string; fileName: string }) {
  const url = useQrDataUrl(text)
  return (
    <div>
      <QR text={text} label="DuitNow QR" />
      <p className="hint mt-3 text-center">{hint}</p>
      {url && (
        <a href={url} download={fileName} className="mt-2 block text-center text-sm font-bold underline underline-offset-4">
          <Download size={15} className="mr-1 inline" /> {saveLabel}
        </a>
      )}
    </div>
  )
}
