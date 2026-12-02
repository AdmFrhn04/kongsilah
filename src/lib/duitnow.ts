import jsQR from 'jsqr'

export interface TLV {
  id: string
  value: string
}

/** CRC-16/CCITT-FALSE as used by EMVCo merchant QR (tag 63). */
export function crc16(str: string): string {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function parseTLV(payload: string): TLV[] | null {
  const out: TLV[] = []
  let i = 0
  while (i < payload.length) {
    const id = payload.slice(i, i + 2)
    const len = Number(payload.slice(i + 2, i + 4))
    if (!/^\d{2}$/.test(id) || !Number.isInteger(len) || i + 4 + len > payload.length) return null
    out.push({ id, value: payload.slice(i + 4, i + 4 + len) })
    i += 4 + len
  }
  return out
}

/** Is this an EMVCo-style payment QR (DuitNow etc.)? */
export function isEmvQr(payload: string): boolean {
  const t = parseTLV(payload)
  return !!t && t[0]?.id === '00' && t.some((x) => x.id === '63')
}

const enc = (t: TLV) => t.id + String(t.value.length).padStart(2, '0') + t.value

/**
 * Return a copy of the QR payload with the amount pre-filled (tag 54) and marked dynamic (tag 01 = 12).
 * Returns null if the payload isn't an EMV QR. Bank apps may still refuse it, so the UI keeps the original as fallback.
 */
export function withAmount(payload: string, sen: number): string | null {
  if (!isEmvQr(payload) || sen <= 0) return null
  const tags = parseTLV(payload)!.filter((t) => t.id !== '63' && t.id !== '54')
  const poi = tags.find((t) => t.id === '01')
  if (poi) poi.value = '12'
  else tags.splice(1, 0, { id: '01', value: '12' })
  tags.push({ id: '54', value: (sen / 100).toFixed(2) })
  tags.sort((a, b) => Number(a.id) - Number(b.id))
  const body = tags.map(enc).join('') + '6304'
  return body + crc16(body)
}

/** Read a QR code from an uploaded screenshot/photo. */
export async function decodeQrFile(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    // try full size then a downscaled copy (jsQR struggles with huge images)
    for (const scale of [1, 0.5, 0.25]) {
      const w = Math.round(img.naturalWidth * scale)
      const h = Math.round(img.naturalHeight * scale)
      if (w < 100) break
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(img, 0, 0, w, h)
      const data = ctx.getImageData(0, 0, w, h)
      const r = jsQR(data.data, w, h, { inversionAttempts: 'attemptBoth' })
      if (r?.data) return r.data
    }
    return null
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}
