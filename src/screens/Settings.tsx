import { useRef, useState } from 'react'
import { Camera, Download, FlaskConical, Upload } from 'lucide-react'
import { buildDemo } from '../lib/demo'
import { useT } from '../i18n'
import { decodeQrFile, isEmvQr } from '../lib/duitnow'
import { store, useStore } from '../lib/store'
import { Button, Toggle, TopBar, toast } from '../components/ui'
import { QR } from '../components/QR'

export function Settings() {
  const { profile, storageWarning, splits, groups } = useStore()
  const hasDemo = splits.some((s) => s.demo) || groups.some((g) => g.demo)
  const { t } = useT()
  const [name, setName] = useState(profile.name)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [bank, setBank] = useState(profile.bank ?? '')
  const [qrMsg, setQrMsg] = useState<string | null>(null)
  const qrRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const dirty = name !== profile.name || phone !== (profile.phone ?? '') || bank !== (profile.bank ?? '')

  async function onQr(file: File) {
    const text = await decodeQrFile(file)
    if (!text) return setQrMsg(t('settings.qrBad'))
    store.saveProfile({ qr: text })
    setQrMsg(isEmvQr(text) ? t('settings.qrOk') : t('settings.qrNotEmv'))
  }

  function exportBackup() {
    const blob = new Blob([store.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `kongsilah-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <div>
      <TopBar title={t('settings.title')} />
      {storageWarning && <p className="mb-4 rounded-xl bg-sambal/10 p-3 text-sm font-semibold text-sambal">{t('settings.storage')}</p>}

      <section className="section mb-4 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-extrabold">{t('settings.profile')}</h2>
          <p className="hint">{t('settings.profileHint')}</p>
        </div>
        <div>
          <label className="label" htmlFor="pname">
            {t('settings.name')}
          </label>
          <input id="pname" className="field" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="pphone">
            {t('settings.phone')}
          </label>
          <input id="pphone" className="field" inputMode="tel" placeholder={t('settings.phonePh')} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="pbank">
            {t('settings.bank')}
          </label>
          <input id="pbank" className="field" placeholder={t('settings.bankPh')} value={bank} maxLength={60} onChange={(e) => setBank(e.target.value)} />
        </div>
        <Button
          disabled={!dirty || !name.trim()}
          onClick={() => {
            store.saveProfile({ name: name.trim(), phone: phone.trim() || undefined, bank: bank.trim() || undefined })
            toast(t('settings.saved'))
          }}
        >
          {t('settings.save')}
        </Button>

        <div className="border-t border-line pt-4">
          <span className="label">{t('settings.qr')}</span>
          <p className="hint mb-3">{t('settings.qrHint')}</p>
          {profile.qr && <QR text={profile.qr} label="DuitNow QR" />}
          {qrMsg && <p className={`mt-2 text-sm font-semibold ${qrMsg === t('settings.qrBad') ? 'text-sambal' : 'text-pandan'}`}>{qrMsg}</p>}
          <input ref={qrRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onQr(e.target.files[0])} />
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => qrRef.current?.click()}>
              <Camera size={18} /> {profile.qr ? t('settings.qrReplace') : t('settings.qrUpload')}
            </Button>
            {profile.qr && (
              <Button
                variant="danger"
                onClick={() => {
                  store.saveProfile({ qr: undefined })
                  setQrMsg(null)
                }}
              >
                {t('settings.qrRemove')}
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="section mb-4">
        <h2 className="mb-2 text-lg font-extrabold">{t('settings.prefs')}</h2>
        <div className="flex min-h-[48px] items-center justify-between">
          <span className="font-semibold">{t('settings.lang')}</span>
          <div className="flex rounded-full border border-line p-0.5 text-sm font-bold" role="group" aria-label={t('settings.lang')}>
            {(['ms', 'en'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={profile.lang === l} onClick={() => store.saveProfile({ lang: l })} className={`rounded-full px-4 py-1.5 ${profile.lang === l ? 'bg-ink text-paper' : ''}`}>
                {l === 'ms' ? 'Bahasa Melayu' : 'English'}
              </button>
            ))}
          </div>
        </div>
        <Toggle checked={profile.dark} onChange={(v) => store.saveProfile({ dark: v })} label={t('settings.dark')} />
      </section>

      <section className="section mb-4">
        <h2 className="text-lg font-extrabold">{t('settings.data')}</h2>
        <p className="hint mb-3">{t('settings.dataHint')}</p>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={exportBackup}>
            <Download size={18} /> {t('settings.export')}
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              toast(store.importJson(await f.text()) ? t('settings.imported') : t('settings.importBad'))
              e.target.value = ''
            }}
          />
          <Button variant="secondary" onClick={() => importRef.current?.click()}>
            <Upload size={18} /> {t('settings.import')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (hasDemo) store.clearDemo()
              else store.loadDemo(buildDemo(profile.name || t('demo.me')))
              toast(hasDemo ? t('demo.cleared') : t('demo.loaded'))
            }}
          >
            <FlaskConical size={18} /> {hasDemo ? t('demo.clear') : t('demo.load')}
          </Button>
          <p className="hint">{t('demo.hint')}</p>
        </div>
      </section>

      <p className="hint px-1 pb-4">{t('settings.about')}</p>
    </div>
  )
}
