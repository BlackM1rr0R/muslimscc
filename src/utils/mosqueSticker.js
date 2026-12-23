// ═══════════════════════════════════════════════════════
// Məscid stikeri (NFC / QR) — saf hissələr. UI: components/mosque/MosqueSticker.jsx (nümayəndə paneli),
// qarşılama zolağı: components/mosque/MosqueWelcome.jsx (/mosque-tv?m=<id>&src=nfc|qr).
//
// • Stiker ünvanı: /<dil>/mosque-tv?m=<id>&city=<şəhər>&src=nfc|qr — məscidin ekranı (iqamə, elanlar
//   server/mosqueRep.js → /api/mosques/:id/live). city — namaz vaxtları məscidin şəhəri üçün olsun
//   (ziyarətçinin öz şəhəri yox). src yalnız qarşılama zolağı üçündür: serverə getmir, sayılmır,
//   oxunandan sonra ünvandan silinir. canonical sorğusuz yazılır (seo/seoApply.js → urlFor).
// • Web NFC: yalnız Android Chrome, HTTPS, istifadəçi jesti. makeReadOnly YOXDUR — geri qaytarılmır.
// • Vəziyyət maşını: checking → unsupported | idle → waiting → written | error (cancel → idle).
// tests/unit/mosque-sticker.test.js
// ═══════════════════════════════════════════════════════
import { pathFor } from '../seo/routes'

export const STICKER_SOURCES = ['nfc', 'qr']
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/
const CITY_RE = /^[A-Za-z0-9 _.'-]{1,64}$/   // 'New York', 'Saint Petersburg'

/** Stikerin ünvanı (mütləq). Yanlış məscid id-si → '' */
export function stickerUrl({ origin, lang, mosqueId, city, src }) {
  if (!ID_RE.test(String(mosqueId || ''))) return ''
  const sp = new URLSearchParams()
  sp.set('m', mosqueId)
  if (city && CITY_RE.test(city)) sp.set('city', city)
  if (STICKER_SOURCES.includes(src)) sp.set('src', src)
  return `${String(origin || '').replace(/\/+$/, '')}${pathFor('mosquetv', lang)}?${sp.toString()}`
}

/** Ünvandakı stiker mənbəyi: 'nfc' | 'qr' | null */
export function parseStickerSrc(search) {
  const sp = search instanceof URLSearchParams ? search : new URLSearchParams(String(search ?? '').replace(/^\?/, ''))
  const v = sp.get('src')
  return STICKER_SOURCES.includes(v) ? v : null
}

/** src parametri silinmiş sorğu ('?…' və ya '') — qalan ayarlar olduğu kimi qalır */
export function withoutSrc(search) {
  const sp = new URLSearchParams(String(search ?? '').replace(/^\?/, ''))
  if (!sp.has('src')) return String(search ?? '')
  sp.delete('src')
  const qs = sp.toString().replace(/%2C/gi, ',').replace(/%3A/gi, ':')
  return qs ? `?${qs}` : ''
}

/** Bu brauzer NFC stikerə yaza bilərmi: 'ok' | 'none' (NDEFReader yalnız təhlükəsiz kontekstdə olur) */
export function nfcSupport(win = globalThis) {
  if (!win || typeof win.NDEFReader !== 'function') return 'none'
  if (win.isSecureContext === false) return 'none'
  return 'ok'
}

/**
 * Web NFC xətası → növ: denied (icazə yoxdur), off (NFC söndürülüb / əlçatmaz), incompatible (stiker uyğun
 * deyil və ya cihazda NFC yoxdur), io (stiker telefondan uzaqlaşdı), aborted (ləğv), other.
 */
export function nfcErrorKind(err) {
  switch (err && err.name) {
    case 'NotAllowedError': return 'denied'
    case 'NotReadableError': return 'off'
    case 'NotSupportedError': return 'incompatible'
    case 'NetworkError': return 'io'
    case 'AbortError': return 'aborted'
    default: return 'other'
  }
}

/** İlk vəziyyət: 'checking' — dəstək mount-dan sonra yoxlanır (prerender / ilk render eyni qalsın) */
export const NFC_INITIAL = Object.freeze({ s: 'checking', err: null })

/** Vəziyyət maşını (SAF). Hadisələr: detect { support }, start, done, fail { kind }, cancel, reset */
export function nfcReducer(state, action) {
  const type = action && action.type
  if (state.s === 'checking') {
    if (type !== 'detect') return state
    return { s: action.support === 'ok' ? 'idle' : 'unsupported', err: null }
  }
  if (state.s === 'unsupported') return state
  switch (type) {
    case 'start': return state.s === 'waiting' ? state : { s: 'waiting', err: null }
    case 'done': return state.s === 'waiting' ? { s: 'written', err: null } : state
    case 'fail':
      if (state.s !== 'waiting') return state
      return action.kind === 'aborted' ? { s: 'idle', err: null } : { s: 'error', err: action.kind || 'other' }
    case 'cancel': return state.s === 'waiting' ? { s: 'idle', err: null } : state
    case 'reset': return { s: 'idle', err: null }
    default: return state
  }
}

/** Ünvanı stikerə yaz — tək URL qeydi; overwrite (susmaya görə), makeReadOnly YOX */
export async function writeSticker(url, { NDEF = globalThis.NDEFReader, signal } = {}) {
  if (typeof NDEF !== 'function') { const e = new Error('Web NFC is not available'); e.name = 'NotSupportedError'; throw e }
  const writer = new NDEF()
  await writer.write({ records: [{ recordType: 'url', data: url }] }, { overwrite: true, signal })
}
