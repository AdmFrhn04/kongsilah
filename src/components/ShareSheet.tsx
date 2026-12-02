import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { computeBreakdown } from '../lib/money'
import { shareUrl, sharePath } from '../lib/link'
import { shareMessage, waLink } from '../lib/whatsapp'
import type { Split } from '../lib/types'
import { Button, Sheet, btnClass, copyText, toast } from './ui'

export function ShareSheet({ split, open, onClose }: { split: Split; open: boolean; onClose: () => void }) {
  const { t, lang } = useT()
  const url = shareUrl(split)
  const msg = shareMessage(split, computeBreakdown(split), url, lang)
  const canShare = typeof navigator !== 'undefined' && !!navigator.share
  return (
    <Sheet open={open} onClose={onClose} title={t('share.title')}>
      <p className="hint mb-5">{t('share.body')}</p>
      <div className="flex flex-col gap-3">
        <a href={waLink(undefined, msg)} target="_blank" rel="noreferrer" className={btnClass('wa', true)}>
          <span aria-hidden>💬</span> {t('share.wa')}
        </a>
        <Button
          variant="secondary"
          block
          onClick={async () => {
            if (await copyText(url)) toast(t('share.copied'))
          }}
        >
          🔗 {t('share.copy')}
        </Button>
        {canShare && (
          <Button variant="secondary" block onClick={() => navigator.share({ title: split.title, text: msg }).catch(() => {})}>
            📤 {t('share.more')}
          </Button>
        )}
        <Link to={sharePath(split).slice(1)} className="mt-1 text-center text-sm font-semibold text-muted underline underline-offset-4" onClick={onClose}>
          👀 {t('share.preview')}
        </Link>
      </div>
    </Sheet>
  )
}
