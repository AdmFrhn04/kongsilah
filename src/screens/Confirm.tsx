import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { Check, HelpCircle } from 'lucide-react'
import { useT } from '../i18n'
import { store } from '../lib/store'
import { LinkButton } from '../components/ui'

export function Confirm() {
  const { id = '', pid = '' } = useParams()
  const { t } = useT()
  const ran = useRef(false)
  const [result, setResult] = useState<'ok' | 'already' | 'not-found' | null>(null)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const r = store.markPaidFromLink(id, pid)
    setResult(r)
    if (r === 'ok' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
  }, [id, pid])

  const saved = store.get().splits.find((s) => s.split.id === id)
  const name = saved?.split.people.find((p) => p.id === pid)?.name ?? ''

  if (!result) return null
  return (
    <div className="mx-auto flex min-h-screen max-w-[480px] flex-col items-start justify-center gap-4 px-6">
      <div className={`grid h-20 w-20 place-items-center rounded-full text-4xl ${result === 'not-found' ? 'bg-line' : 'bg-pandan text-white'}`} aria-hidden>
        {result === 'not-found' ? <HelpCircle size={40} /> : <Check size={40} strokeWidth={3} />}
      </div>
      <h1 className="text-2xl font-extrabold leading-tight">
        {result === 'ok' ? t('confirm.ok', { name }) : result === 'already' ? t('confirm.already', { name }) : t('confirm.notFound')}
      </h1>
      {result === 'not-found' && <p className="hint">{t('confirm.notFoundBody')}</p>}
      <div className="flex gap-3">
        {saved && <LinkButton to={`/split/${id}`}>{t('confirm.view')}</LinkButton>}
        <LinkButton to="/" variant="secondary">
          {t('confirm.home')}
        </LinkButton>
      </div>
    </div>
  )
}
