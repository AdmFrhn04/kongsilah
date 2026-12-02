import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useT } from '../i18n'
import { fmtRM } from '../lib/money'
import { groupBalances, simplifyDebts } from '../lib/debts'
import { splitStatus } from '../lib/status'
import { store, uid, useStore, type Group } from '../lib/store'
import { todayISO, formatDate } from '../lib/dates'
import type { Split } from '../lib/types'
import { Avatar, Button, CatBadge, Chip, Empty, LinkButton, Sheet, Toggle, TopBar } from '../components/ui'
import { MoneyInput } from '../components/MoneyInput'
import { GROUP_ICONS, GroupIcon, groupIconKey } from '../components/Icon'
import { Check, Pencil, Plus, SearchX, Users, X } from 'lucide-react'


function GroupEditor({ group, open, onClose, onSaved }: { group?: Group; open: boolean; onClose: () => void; onSaved: (g: Group) => void }) {
  const { t } = useT()
  const { profile } = useStore()
  const [g, setG] = useState<Group>(
    () =>
      group ?? {
        id: uid(8),
        name: '',
        emoji: 'court',
        members: profile.name ? [{ id: uid(6), name: profile.name }] : [],
      },
  )
  const [name, setName] = useState('')
  const [useTpl, setUseTpl] = useState(!!group?.template)
  const tpl = g.template ?? { title: '', venue: '', pricePerHourSen: 0, hours: 2 }

  const add = () => {
    const n = name.trim()
    if (n && !g.members.some((m) => m.name.toLowerCase() === n.toLowerCase())) setG({ ...g, members: [...g.members, { id: uid(6), name: n }] })
    setName('')
  }
  const valid = g.name.trim() && g.members.length >= 2 && (!useTpl || tpl.pricePerHourSen > 0)

  return (
    <Sheet open={open} onClose={onClose} title={group ? t('groups.edit') : t('groups.create')}>
      <div className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="gname">
            {t('groups.name')}
          </label>
          <input id="gname" className="field" value={g.name} maxLength={30} placeholder={t('groups.namePh')} onChange={(e) => setG({ ...g, name: e.target.value })} />
        </div>
        <div>
          <span className="label">{t('groups.emoji')}</span>
          <div className="flex flex-wrap gap-2">
            {Object.keys(GROUP_ICONS).map((e) => (
              <button key={e} type="button" aria-label={e} aria-pressed={groupIconKey(g.emoji) === e} onClick={() => setG({ ...g, emoji: e })} className={`grid h-11 w-11 place-items-center rounded-xl border-2 ${groupIconKey(g.emoji) === e ? 'border-ink bg-paper' : 'border-transparent bg-paper/60'}`}>
                <GroupIcon icon={e} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">
            {t('groups.membersLabel')} ({g.members.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {g.members.map((m) => (
              <span key={m.id} className="inline-flex items-center gap-1 rounded-full bg-paper py-1 pl-1 pr-1.5 text-sm font-semibold">
                <Avatar name={m.name} size={28} />
                {m.name}
                <button type="button" aria-label={`${t('common.remove')} ${m.name}`} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-ink/5" onClick={() => setG({ ...g, members: g.members.filter((x) => x.id !== m.id) })}>
                  <X size={20} />
                </button>
              </span>
            ))}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              add()
            }}
          >
            <input className="field" aria-label={t('new.addPerson')} placeholder={t('new.addPersonPh')} value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={!name.trim()}>
              {t('new.add')}
            </Button>
          </form>
        </div>
        <div className="section">
          <Toggle checked={useTpl} onChange={setUseTpl} label={t('groups.template')} />
          <p className="hint">{t('groups.templateHint')}</p>
          {useTpl && (
            <div className="mt-3 flex flex-col gap-3">
              <input className="field" aria-label={t('groups.tplTitle')} placeholder={`${t('groups.tplTitle')} — ${t('new.namePh.court')}`} value={tpl.title} onChange={(e) => setG({ ...g, template: { ...tpl, title: e.target.value } })} />
              <input className="field" aria-label={t('groups.tplVenue')} placeholder={t('groups.tplVenue')} value={tpl.venue ?? ''} onChange={(e) => setG({ ...g, template: { ...tpl, venue: e.target.value } })} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="hint mb-1 block">{t('groups.tplPrice')}</span>
                  <MoneyInput label={t('groups.tplPrice')} value={tpl.pricePerHourSen} onChange={(v) => setG({ ...g, template: { ...tpl, pricePerHourSen: v } })} />
                </div>
                <div>
                  <span className="hint mb-1 block">{t('groups.tplHours')}</span>
                  <input className="field" inputMode="decimal" aria-label={t('groups.tplHours')} value={tpl.hours} onChange={(e) => setG({ ...g, template: { ...tpl, hours: Math.max(0, Number(e.target.value.replace(/[^\d.]/g, '')) || 0) } })} />
                </div>
              </div>
            </div>
          )}
        </div>
        <Button
          block
          disabled={!valid}
          onClick={() => {
            const saved: Group = { ...g, name: g.name.trim(), template: useTpl ? { ...tpl, title: tpl.title.trim() || g.name.trim() } : undefined }
            store.upsertGroup(saved)
            onSaved(saved)
          }}
        >
          {t('groups.save')}
        </Button>
      </div>
    </Sheet>
  )
}

export function Groups() {
  const { groups } = useStore()
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  return (
    <div>
      <TopBar
        title={t('groups.title')}
        right={
          groups.length > 0 && (
            <Button variant="secondary" className="min-h-[40px] text-sm" onClick={() => setOpen(true)}>
              <Plus size={16} strokeWidth={3} /> {t('groups.create')}
            </Button>
          )
        }
      />
      {groups.length === 0 ? (
        <Empty icon={Users} title={t('groups.empty.title')} body={t('groups.empty.body')} action={<Button onClick={() => setOpen(true)}>{t('groups.create')}</Button>} />
      ) : (
        <div className="flex flex-col gap-2.5">
          {groups.map((g) => (
            <Link key={g.id} to={`/groups/${g.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 hover:border-ink">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#D6F0E2] text-[#14653F] dark:bg-[#1d4434] dark:text-[#8BE0B4]" aria-hidden>
                <GroupIcon icon={g.emoji} size={24} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{g.name}</p>
                <p className="text-sm text-muted">{t('groups.members', { n: g.members.length })}</p>
              </div>
              <div className="flex -space-x-2">
                {g.members.slice(0, 4).map((m) => (
                  <span key={m.id} className="rounded-full ring-2 ring-paper">
                    <Avatar name={m.name} size={30} />
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
      {open && (
        <GroupEditor
          open
          onClose={() => setOpen(false)}
          onSaved={(g) => {
            setOpen(false)
            nav(`/groups/${g.id}`)
          }}
        />
      )}
    </div>
  )
}

function SessionSheet({ group, open, onClose }: { group: Group; open: boolean; onClose: () => void }) {
  const { t } = useT()
  const { profile } = useStore()
  const nav = useNavigate()
  const tpl = group.template!
  const [came, setCame] = useState<string[]>(group.members.map((m) => m.id))
  const [byHours, setByHours] = useState(false)
  const [hours, setHours] = useState<Record<string, number>>({})
  const [total, setTotal] = useState(Math.round(tpl.pricePerHourSen * tpl.hours))

  const me = group.members.find((m) => m.name.trim().toLowerCase() === profile.name.trim().toLowerCase())

  const create = () => {
    const people = group.members.filter((m) => came.includes(m.id))
    const payer = me && came.includes(me.id) ? me : people[0]
    const split: Split = {
      v: 1,
      id: uid(10),
      title: tpl.title || group.name,
      category: 'court',
      date: todayISO(),
      payerId: payer.id,
      payerName: payer.id === me?.id ? profile.name : payer.name,
      payerPhone: payer.id === me?.id ? profile.phone : undefined,
      payerQr: payer.id === me?.id ? profile.qr : undefined,
      payerBank: payer.id === me?.id ? profile.bank : undefined,
      people,
      mode: byHours ? 'shares' : 'equal',
      amountSen: total,
      items: [],
      exact: {},
      weights: byHours ? Object.fromEntries(people.map((p) => [p.id, hours[p.id] ?? tpl.hours])) : {},
      charges: { servicePct: 0, sstPct: 0, discountSen: 0 },
      groupId: group.id,
      note: tpl.venue || undefined,
    }
    store.upsertSplit(split)
    nav(`/split/${split.id}?new=1`)
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('groups.newSession')}>
      <div className="flex flex-col gap-4">
        <div>
          <span className="label">{t('groups.whoCame')}</span>
          <div className="flex flex-wrap gap-2">
            {group.members.map((m) => {
              const on = came.includes(m.id)
              return (
                <Chip key={m.id} active={on} onClick={() => setCame(on ? came.filter((x) => x !== m.id) : [...came, m.id])}>
                  {on && <Check size={14} strokeWidth={3} />}
                  {m.name}
                </Chip>
              )
            })}
          </div>
        </div>
        <div>
          <span className="label">{t('groups.sessionTotal')}</span>
          <MoneyInput big label={t('groups.sessionTotal')} value={total} onChange={setTotal} />
          <p className="hint mt-1">
            {fmtRM(tpl.pricePerHourSen)} × {tpl.hours} {t('groups.hoursEach')}
          </p>
        </div>
        <Toggle checked={byHours} onChange={setByHours} label={t('groups.byHours')} />
        {byHours && (
          <ul className="flex flex-col gap-2">
            {group.members
              .filter((m) => came.includes(m.id))
              .map((m) => {
                const h = hours[m.id] ?? tpl.hours
                return (
                  <li key={m.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2">
                    <Avatar name={m.name} />
                    <span className="flex-1 font-semibold">{m.name}</span>
                    <button type="button" aria-label="-" className="grid h-10 w-10 place-items-center rounded-full border border-line font-bold" onClick={() => setHours({ ...hours, [m.id]: Math.max(0.5, h - 0.5) })}>
                      −
                    </button>
                    <span className="w-14 text-center font-mono font-bold">
                      {h} {t('groups.hoursEach')}
                    </span>
                    <button type="button" aria-label="+" className="grid h-10 w-10 place-items-center rounded-full border border-line font-bold" onClick={() => setHours({ ...hours, [m.id]: h + 0.5 })}>
                      +
                    </button>
                  </li>
                )
              })}
          </ul>
        )}
        <Button block disabled={came.length < 2 || total <= 0} onClick={create}>
          {t('groups.createSession')} — {fmtRM(total)}
        </Button>
      </div>
    </Sheet>
  )
}

export function GroupDetail() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { groups, splits } = useStore()
  const { t, lang } = useT()
  const nav = useNavigate()
  const group = groups.find((g) => g.id === id)
  const [editOpen, setEditOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(params.get('session') === '1')
  const groupSplits = useMemo(() => splits.filter((s) => s.split.groupId === id), [splits, id])
  const { balances, names } = useMemo(() => groupBalances(groupSplits), [groupSplits])
  const transfers = useMemo(() => simplifyDebts(balances), [balances])

  if (!group) {
    return (
      <div>
        <TopBar title="" back="/groups" />
        <Empty icon={SearchX} title={t('detail.notFound')} body="" action={<LinkButton to="/groups">{t('groups.title')}</LinkButton>} />
      </div>
    )
  }

  return (
    <div>
      <TopBar
        title={group.name}
        back="/groups"
        right={
          <Button variant="ghost" className="min-h-[40px] text-sm" onClick={() => setEditOpen(true)}>
            <Pencil size={16} /> {t('detail.edit')}
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {group.members.map((m) => (
          <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full bg-paper py-1 pl-1 pr-3 text-sm font-semibold">
            <Avatar name={m.name} size={26} /> {m.name}
          </span>
        ))}
      </div>

      <div className="mb-6 flex flex-col gap-3">
        {group.template && (
          <Button block onClick={() => setSessionOpen(true)} className="min-h-[56px]">
            <GroupIcon icon={group.emoji} /> {t('groups.newSession')} — {fmtRM(Math.round(group.template.pricePerHourSen * group.template.hours))}
          </Button>
        )}
        <Button variant="secondary" block onClick={() => nav(`/new?group=${group.id}`)}>
          <Plus size={18} /> {t('nav.new')}
        </Button>
      </div>

      <section className="section mb-6">
        <h2 className="text-lg font-extrabold">{t('groups.balances')}</h2>
        <p className="hint mb-3">{t('groups.balancesHint')}</p>
        {transfers.length === 0 ? (
          <p className="font-bold text-pandan">{t('groups.settled')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {transfers.map((tr, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl bg-base p-3">
                <Avatar name={names[tr.from]} size={30} />
                <span className="min-w-0 flex-1 text-sm">
                  <b>{names[tr.from]}</b> {t('groups.pays')} <b>{names[tr.to]}</b>
                </span>
                <span className="font-mono font-bold tabular-nums text-sambal">{fmtRM(tr.sen)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {groupSplits.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">{t('groups.history')}</h2>
          <div className="flex flex-col gap-2">
            {groupSplits.map((s) => {
              const st = splitStatus(s)
              return (
                <Link key={s.split.id} to={`/split/${s.split.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-3 hover:border-ink">
                  <CatBadge category={s.split.category} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{s.split.title}</p>
                    <p className="text-sm text-muted">
                      {formatDate(s.split.date, lang)} — {t('home.paidOf', { paid: st.paidCount, total: st.debtors })}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums">{fmtRM(st.totalSen)}</span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <Button
        variant="danger"
        block
        className="mt-8"
        onClick={() => {
          if (confirm(t('groups.confirmDelete'))) {
            store.deleteGroup(group.id)
            nav('/groups', { replace: true })
          }
        }}
      >
        {t('groups.delete')}
      </Button>

      {editOpen && <GroupEditor group={group} open onClose={() => setEditOpen(false)} onSaved={() => setEditOpen(false)} />}
      {sessionOpen && group.template && (
        <SessionSheet
          group={group}
          open
          onClose={() => {
            setSessionOpen(false)
            if (params.get('session')) setParams({}, { replace: true })
          }}
        />
      )}
    </div>
  )
}
