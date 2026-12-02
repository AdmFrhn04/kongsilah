import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function useQrDataUrl(text: string | null | undefined, size = 640): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    if (!text) {
      setUrl(null)
      return
    }
    QRCode.toDataURL(text, { width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1C2B4A', light: '#FFFFFF' } })
      .then((u) => alive && setUrl(u))
      .catch(() => alive && setUrl(null))
    return () => {
      alive = false
    }
  }, [text, size])
  return url
}

export function QR({ text, label }: { text: string; label: string }) {
  const url = useQrDataUrl(text)
  return (
    <div className="mx-auto aspect-square w-full max-w-[260px] rounded-2xl bg-white p-2">
      {url ? <img src={url} alt={label} className="h-full w-full" /> : <div className="h-full w-full animate-pulse rounded-xl bg-line" />}
    </div>
  )
}
