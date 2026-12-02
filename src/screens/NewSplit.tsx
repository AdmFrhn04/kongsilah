import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useT } from '../i18n'
import { computeBreakdown, fmtRM, percentTotal, validateSplit } from '../lib/money'
import { parseReceipt } from '../lib/receipt'
import { store, uid, useStore, type Profile } from '../lib/store'
import { formatDate, todayISO } from '../lib/dates'
import { CATEGORIES, type Category, type Item, type Person, type Split, type SplitMode } from '../lib/types'
import { Avatar, Button, Chip, TopBar, toast } from '../components/ui'
import { CAT_STYLE, CatIcon } from '../components/Icon'
import { Camera, Check, CreditCard, Plus, X } from 'lucide-react'
import { MoneyInput } from '../components/MoneyInput'
import { Receipt, Row, Rule } from '../components/Receipt'

function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Equal percentages that add up to exactly 100 (2 decimals). */
function evenPercents(ids: string[]): Record<string, number> {
  const parts = ids.length ? Array.from({ length: ids.length }, (_, i) => Math.floor(10000 / ids.length) + (i < 10000 % ids.length ? 1 : 0)) : []
  return Object.fromEntries(ids.map((id, i) => [id, parts[i] / 100]))
}

const STEPS = ['new.step.what', 'new.step.who', 'new.step.amount', 'new.step.review'] as const

function applyPayer(s: Split, meId: string, profile: Profile): Split {
  const payer = s.people.find((p) => p.id === s.payerId)
  if (s.payerId === meId) {
    return { ...s, payerName: profile.name || payer?.name || 'Saya', payerPhone: profile.phone, payerQr: profile.qr, payerBank: profile.bank }
  }
  return { ...s, payerName: payer?.name ?? '', payerQr: undefined }
}

function blankSplit(profile: Profile, meId: string): Split {
  return {
    v: 1,
    id: uid(10),
    title: '',
    category: 'food',
    date: todayISO(),
    payerId: meId,
    payerName: profile.name || 'Saya',
    people: [{ id: meId, name: profile.name || 'Saya' }],
    mode: 'equal',
    amountSen: 0,
    items: [],
    exact: {},
    weights: {},
    charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
  }
}

export function NewSplit() {
  const { profile, splits, groups } = useStore()
  const { t, lang } = useT()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const editId = params.get('edit')
  const repeatId = params.get('repeat')

  const [{ initial, meId }] = useState(() => {
    const src = splits.find((s) => s.split.id === (editId ?? repeatId))?.split
    if (src) {
      const me = src.people.find((p) => p.name.trim().toLowerCase() === profile.name.trim().toLowerCase())?.id ?? src.payerId
      const copy: Split = repeatId ? { ...structuredClone(src), id: uid(10), date: todayISO() } : structuredClone(src)
      return { initial: copy, meId: me }
    }
    const me = uid(6)
    const blank = blankSplit(profile, me)
    const g = groups.find((x) => x.id === params.get('group'))
    if (g) {
      const others = g.members.filter((m) => m.name.trim().toLowerCase() !== profile.name.trim().toLowerCase())
      blank.groupId = g.id
      blank.people = [blank.people[0], ...others.map((m) => ({ ...m }))]
    }
    return { initial: blank, meId: me }
  })

  const [s, setS] = useState<Split>(initial)
  const [step, setStep] = useState(0)
  const [newName, setNewName] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [scan, setScan] = useState<{ p: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const final = useMemo(() => applyPayer(s, meId, profile), [s, meId, profile])
  const b = useMemo(() => computeBreakdown(final), [final])
  const set = (patch: Partial<Split>) => setS((prev) => ({ ...prev, ...patch }))

  const addPerson = (name: string) => {
    const n = name.trim()
    if (!n) return
    if (s.people.some((p) => p.name.toLowerCase() === n.toLowerCase())) return setNewName('')
    const p: Person = { id: uid(6), name: n }
    set({ people: [...s.people, p], items: s.items.map((i) => (i.sharedBy.length === s.people.length ? { ...i, sharedBy: [...i.sharedBy, p.id] } : i)) })
    setNewName('')
  }
  const removePerson = (id: string) => {
    if (id === s.payerId) return
    set({ people: s.people.filter((p) => p.id !== id), items: s.items.map((i) => ({ ...i, sharedBy: i.sharedBy.filter((x) => x !== id) })) })
  }
  const loadGroup = (gid: string) => {
    const g = groups.find((x) => x.id === gid)
    if (!g) return
    const me = s.people.find((p) => p.id === meId)
    const members = g.members.filter((m) => m.name.trim().toLowerCase() !== (me?.name ?? '').trim().toLowerCase())
    set({ groupId: g.id, people: [...(me ? [me] : []), ...members], payerId: me ? me.id : members[0]?.id ?? s.payerId })
  }

  const updateItem = (id: string, patch: Partial<Item>) => set({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })
  const addItem = (name = '', priceSen = 0) => ({ id: uid(6), name, priceSen, sharedBy: s.people.map((p) => p.id) })

  async function runScan(file: File) {
    setScan({ p: 0 })
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('eng', 1, {
        logger: (m: { status: string; progress: number }) => m.status === 'recognizing text' && setScan({ p: Math.round(m.progress * 100) }),
      })
      const { data } = await worker.recognize(file)
      await worker.terminate()
      const found = parseReceipt(data.text)
      if (found.length) {
        set({ mode: 'items', items: [...s.items.filter((i) => i.name || i.priceSen), ...found.map((f) => addItem(f.name, f.priceSen))] })
        toast(t('new.scanFound', { n: found.length }))
      } else toast(t('new.scanNone'))
    } catch {
      toast(t('new.scanNone'))
    } finally {
      setScan(null)
    }
  }

  function stepErrors(i: number): string[] {
    if (i === 0) return s.title.trim() ? [] : ['err.noTitle']
    if (i === 1) return s.people.length < 2 ? ['err.needTwo'] : []
    if (i === 2) return validateSplit(final)
    return []
  }

  function next() {
    const e = stepErrors(step)
    setErrors(e)
    if (e.length) return
    if (step < 3) {
      setStep(step + 1)
      window.scrollTo(0, 0)
      return
    }
    store.upsertSplit(final)
    nav(`/split/${final.id}${editId ? '' : '?new=1'}`, { replace: true })
  }

  const isEdit = !!editId

  return (
    <div className="pb-28">
      <TopBar title={isEdit ? t('new.editTitle') : t('new.title')} back={true} />

      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((k, i) => (
          <li key={k}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => i < step && setStep(i)}
              className="w-full text-left"
              aria-current={i === step ? 'step' : undefined}
            >
              <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-ink' : 'bg-line'}`} />
              <span className={`mt-1.5 block text-xs font-bold ${i === step ? 'text-ink' : 'text-muted'}`}>
                {i + 1}. {t(k)}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="flex flex-col gap-5">
          <div>
            <span className="label">{t('new.category')}</span>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((c: Category) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={s.category === c}
                  onClick={() => set({ category: c })}
                  className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-3 font-bold transition ${
                    s.category === c ? `border-ink ${CAT_STYLE[c]}` : 'border-transparent bg-paper'
                  }`}
                >
                  <CatIcon category={c} size={26} />
                  <span className="text-sm">{t('cat.' + c)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="title">
              {t('new.name')}
            </label>
            <input id="title" className="field" value={s.title} maxLength={60} placeholder={t('new.namePh.' + s.category)} onChange={(e) => set({ title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="date">
                {t('new.date')}
              </label>
              <input id="date" type="date" className="field" value={s.date} onChange={(e) => set({ date: e.target.value || todayISO() })} />
            </div>
            <div>
              <label className="label" htmlFor="due">
                {t('due.label')}
              </label>
              <input id="due" type="date" className="field" min={s.date} value={s.dueDate ?? ''} onChange={(e) => set({ dueDate: e.target.value || undefined })} />
            </div>
          </div>
          <div className="-mt-3 flex flex-wrap gap-2">
            {[1, 3, 7].map((d) => {
              const v = addDays(s.date, d)
              return (
                <Chip key={d} active={s.dueDate === v} className="min-h-[34px] text-xs" onClick={() => set({ dueDate: s.dueDate === v ? undefined : v })}>
                  {t('due.inDays', { n: d })}
                </Chip>
              )
            })}
          </div>
          <div>
            <label className="label" htmlFor="note">
              {t('new.note')}
            </label>
            <input id="note" className="field" value={s.note ?? ''} maxLength={120} onChange={(e) => set({ note: e.target.value || undefined })} />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-5">
          {groups.length > 0 && (
            <div>
              <span className="label">{t('new.fromGroup')}</span>
              <div className="flex flex-wrap gap-2">
                {groups.map((g) => (
                  <Chip key={g.id} active={s.groupId === g.id} onClick={() => loadGroup(g.id)}>
                    {g.emoji} {g.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}
          <div>
            <span className="label">{t('new.people')}</span>
            <ul className="flex flex-col gap-2">
              {s.people.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                  <Avatar name={p.name} />
                  <span className="flex-1 font-semibold">
                    {p.name}
                    {p.id === meId && <span className="ml-1 text-sm font-normal text-muted">({t('new.you')})</span>}
                  </span>
                  {p.id !== s.payerId && (
                    <button type="button" onClick={() => removePerson(p.id)} aria-label={`${t('common.remove')} ${p.name}`} className="grid h-10 w-10 place-items-center rounded-full text-xl text-muted hover:bg-ink/5">
                      <X size={20} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                addPerson(newName)
              }}
            >
              <input className="field" aria-label={t('new.addPerson')} placeholder={t('new.addPersonPh')} value={newName} maxLength={30} onChange={(e) => setNewName(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={!newName.trim()}>
                {t('new.add')}
              </Button>
            </form>
          </div>
          <div>
            <span className="label">{t('new.payer')}</span>
            <div className="flex flex-wrap gap-2">
              {s.people.map((p) => (
                <Chip key={p.id} active={s.payerId === p.id} onClick={() => set({ payerId: p.id })}>
                  <CreditCard size={16} /> {p.name}
                </Chip>
              ))}
            </div>
            {s.payerId !== meId && (
              <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-paper p-4">
                <p className="hint">{t('new.payerNote')}</p>
                <input className="field" inputMode="tel" placeholder={t('new.payerPhone')} aria-label={t('new.payerPhone')} value={s.payerPhone ?? ''} onChange={(e) => set({ payerPhone: e.target.value })} />
                <input className="field" placeholder={t('new.payerBank')} aria-label={t('new.payerBank')} value={s.payerBank ?? ''} onChange={(e) => set({ payerBank: e.target.value })} />
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-5">
          <div>
            <span className="label">{t('new.mode')}</span>
            <div className="grid grid-cols-2 gap-2">
              {(['equal', 'percent', 'items', 'exact', 'shares'] as SplitMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={s.mode === m}
                  onClick={() =>
                    set({
                      mode: m,
                      items: m === 'items' && s.items.length === 0 ? [addItem()] : s.items,
                      percent: m === 'percent' && !s.percent ? evenPercents(s.people.map((p) => p.id)) : s.percent,
                    })
                  }
                  className={`rounded-2xl border-2 p-3 text-left transition ${s.mode === m ? 'border-ink bg-paper' : 'border-transparent bg-paper/60'}`}
                >
                  <span className="block font-bold">{t('mode.' + m)}</span>
                  <span className="mt-0.5 block text-xs text-muted">{t(`mode.${m}.hint`)}</span>
                </button>
              ))}
            </div>
          </div>

          {(s.mode === 'equal' || s.mode === 'shares' || s.mode === 'percent') && (
            <div>
              <label className="label" htmlFor="amt">
                {t('new.amount')}
              </label>
              <MoneyInput id="amt" big label={t('new.amount')} value={s.amountSen} onChange={(v) => set({ amountSen: v })} />
            </div>
          )}

          {s.mode === 'percent' && (
            <div className="flex flex-col gap-2">
              <ul className="flex flex-col gap-2">
                {s.people.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                    <Avatar name={p.name} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                    <div className="relative w-24">
                      <input
                        aria-label={`${p.name} %`}
                        inputMode="decimal"
                        className="field pr-8 text-right font-mono tabular-nums"
                        value={s.percent?.[p.id] ?? 0}
                        onChange={(e) => {
                          const v = Math.min(100, Math.max(0, Number(e.target.value.replace(/[^\d.]/g, '')) || 0))
                          set({ percent: { ...(s.percent ?? {}), [p.id]: v } })
                        }}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-bold text-muted">%</span>
                    </div>
                    <span className="w-20 text-right font-mono text-sm tabular-nums text-muted">{fmtRM(b.perPerson[p.id]?.baseSen ?? 0)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between px-1">
                <span className={`text-sm font-bold ${Math.abs(percentTotal(final) - 100) > 0.01 ? 'text-sambal' : 'text-pandan'}`}>
                  {t('pct.total', { n: Math.round(percentTotal(final) * 100) / 100 })}
                </span>
                <button type="button" className="text-sm font-bold underline underline-offset-4" onClick={() => set({ percent: evenPercents(s.people.map((p) => p.id)) })}>
                  {t('pct.even')}
                </button>
              </div>
            </div>
          )}

          {s.mode === 'shares' && (
            <ul className="flex flex-col gap-2">
              {s.people.map((p) => {
                const w = s.weights[p.id] ?? 1
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                    <Avatar name={p.name} />
                    <span className="flex-1 font-semibold">{p.name}</span>
                    <button type="button" aria-label="-" className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg font-bold" onClick={() => set({ weights: { ...s.weights, [p.id]: Math.max(0, w - 0.5) } })}>
                      −
                    </button>
                    <span className="w-10 text-center font-mono font-bold tabular-nums">{w}</span>
                    <button type="button" aria-label="+" className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg font-bold" onClick={() => set({ weights: { ...s.weights, [p.id]: w + 0.5 } })}>
                      +
                    </button>
                    <span className="w-20 text-right font-mono text-sm tabular-nums text-muted">{fmtRM(b.perPerson[p.id]?.baseSen ?? 0)}</span>
                  </li>
                )
              })}
            </ul>
          )}

          {s.mode === 'exact' && (
            <ul className="flex flex-col gap-2">
              {s.people.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                  <Avatar name={p.name} />
                  <span className="flex-1 font-semibold">{p.name}</span>
                  <MoneyInput className="w-36" label={p.name} value={s.exact[p.id] ?? 0} onChange={(v) => set({ exact: { ...s.exact, [p.id]: v } })} />
                </li>
              ))}
            </ul>
          )}

          {s.mode === 'items' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="label mb-0">{t('new.items')}</span>
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && runScan(e.target.files[0])} />
                <Button type="button" variant="secondary" className="min-h-[40px] text-sm" disabled={!!scan} onClick={() => fileRef.current?.click()}>
                  <Camera size={18} /> {scan ? t('new.scanning', { p: scan.p }) : t('new.scan')}
                </Button>
              </div>
              {s.items.map((it) => {
                const all = it.sharedBy.length === s.people.length
                return (
                  <div key={it.id} className="rounded-2xl bg-paper p-3">
                    <div className="flex gap-2">
                      <input className="field" aria-label={t('new.itemName')} placeholder={t('new.itemName')} value={it.name} maxLength={40} onChange={(e) => updateItem(it.id, { name: e.target.value })} />
                      <MoneyInput className="w-32 shrink-0" label={t('new.itemPrice')} value={it.priceSen} onChange={(v) => updateItem(it.id, { priceSen: v })} />
                      <button type="button" aria-label={t('common.remove')} className="grid w-10 shrink-0 place-items-center rounded-full text-xl text-muted hover:bg-ink/5" onClick={() => set({ items: s.items.filter((x) => x.id !== it.id) })}>
                        <X size={20} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Chip active={all} onClick={() => updateItem(it.id, { sharedBy: all ? [] : s.people.map((p) => p.id) })} className="min-h-[34px] text-xs">
                        {t('new.everyone')}
                      </Chip>
                      {s.people.map((p) => {
                        const on = it.sharedBy.includes(p.id)
                        return (
                          <Chip key={p.id} active={on && !all} className="min-h-[34px] text-xs" onClick={() => updateItem(it.id, { sharedBy: on ? it.sharedBy.filter((x) => x !== p.id) : [...it.sharedBy, p.id] })}>
                            {on && all && <Check size={12} strokeWidth={3} />}
                            {p.name}
                          </Chip>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              <Button type="button" variant="ghost" className="border-2 border-dashed border-line" onClick={() => set({ items: [...s.items, addItem()] })}>
                <Plus size={18} /> {t('new.addItem')}
              </Button>
            </div>
          )}

          <div className="section flex flex-col gap-4">
            <span className="font-bold">{t('new.charges')}</span>
            <div>
              <span className="hint mb-1.5 block">{t('new.service')}</span>
              <div className="flex flex-wrap gap-2">
                {[0, 5, 10].map((v) => (
                  <Chip key={v} active={s.charges.servicePct === v} onClick={() => set({ charges: { ...s.charges, servicePct: v } })}>
                    {v === 0 ? t('new.none') : `${v}%`}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <span className="hint mb-1.5 block">{t('new.sst')}</span>
              <div className="flex flex-wrap gap-2">
                {[0, 6, 8].map((v) => (
                  <Chip key={v} active={s.charges.sstPct === v} onClick={() => set({ charges: { ...s.charges, sstPct: v } })}>
                    {v === 0 ? t('new.none') : `${v}%`}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <span className="hint mb-1.5 block">{t('new.discount')}</span>
              <MoneyInput label={t('new.discount')} value={s.charges.discountSen} onChange={(v) => set({ charges: { ...s.charges, discountSen: v } })} />
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <Receipt>
          <div className="text-center">
            <div className={`mx-auto grid h-12 w-12 place-items-center rounded-xl ${CAT_STYLE[final.category]}`}>
              <CatIcon category={final.category} size={24} />
            </div>
            <div className="mt-1 font-sans text-lg font-extrabold">{final.title}</div>
            <div className="text-sm text-muted">{formatDate(final.date, lang)}</div>
            <div className="text-sm text-muted">{t('detail.payer')}: {final.payerName}</div>
            {final.dueDate && <div className="text-sm font-bold text-sambal">{t('due.payBy', { date: formatDate(final.dueDate, lang) })}</div>}
          </div>
          <Rule />
          {final.people.map((p) => (
            <Row key={p.id} left={p.name + (p.id === final.payerId ? ` (${t('detail.payer').toLowerCase()})` : '')} right={fmtRM(b.perPerson[p.id]?.totalSen ?? 0)} />
          ))}
          <Rule />
          <Row muted left={t('new.subtotal')} right={fmtRM(b.subtotalSen)} />
          {b.discountSen > 0 && <Row muted left={t('friend.discount')} right={'-' + fmtRM(b.discountSen)} />}
          {b.serviceSen > 0 && <Row muted left={`${t('new.service')} ${final.charges.servicePct}%`} right={fmtRM(b.serviceSen)} />}
          {b.sstSen > 0 && <Row muted left={`SST ${final.charges.sstPct}%`} right={fmtRM(b.sstSen)} />}
          <Row strong left={t('new.total')} right={fmtRM(b.totalSen)} />
        </Receipt>
      )}

      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-xl bg-sambal/10 p-3 text-sm font-semibold text-sambal">
          {errors.map((e) => (
            <p key={e}>{t(e)}</p>
          ))}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-base/95 backdrop-blur pb-safe">
        <div className="mx-auto flex max-w-[480px] items-center gap-3 px-4 py-3">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              {t('new.back')}
            </Button>
          )}
          <div className="flex-1 text-right font-mono text-sm tabular-nums text-muted">{step >= 2 && fmtRM(b.totalSen)}</div>
          <Button onClick={next}>{step < 3 ? t('new.next') : isEdit ? t('new.save') : t('new.create')}</Button>
        </div>
      </div>
    </div>
  )
}
