// ═══════════════════════════════════════════════════════
// Axtarışda heç nə tapılmayan sorğu — anonim mayak (server/searchMisses.js)
//
// POST /api/q { q: <normallaşdırılmış sorğu>, l: <interfeys dili> } — başqa heç nə. Kuki, ID, yaddaş yoxdur.
// Göndərilmə şərtləri ziyarət statistikası ilə EYNİDİR (src/api/analytics.js → statsDisabled): DNT / Global
// Privacy Control, avtomat brauzer, iframe, localhost və idarə panelində göndərilmir.
// Şəxsi ola bilən sorğu (e-poçt, sayt, uzun rəqəm, uzun cümlə) brauzerdən ÇIXMIR; server eyni qaydanı yenidən yoxlayır.
// Nə vaxt çağırılır: GlobalSearch.jsx — yazı dayanıb, bütün mənbələr oxunub, nəticə 0-dır və hərf səhvi deyil.
// ═══════════════════════════════════════════════════════
import { statsDisabled } from './analytics'
import { normalize } from '../utils/search'

const ENDPOINT = '/api/q'
const MAX_CHARS = 48
const MAX_WORDS = 6
const MAX_PER_LOAD = 10   // bir açılışda ən çox bu qədər fərqli sorğu

/** Şəxsi məlumat ola bilər? (server/searchMisses.js → isPersonal ilə eyni; tests/unit/search-miss.test.js yoxlayır) */
export function isPersonal(raw) {
  const s = String(raw || '').normalize('NFKC')
  if (/@|:\/\/|\bwww\b|\bhttps?\b/i.test(s)) return true
  if (/[^\s.]\.[^\s.]{2,}/u.test(s)) return true
  if (/\b(gmail|hotmail|outlook|yahoo|icloud|yandex|mailru)\b/i.test(s)) return true
  if ((s.match(/\p{Nd}/gu) || []).length >= 5) return true
  return s.split(/\s+/).some((w) => [...w].length >= 6 && /\p{L}/u.test(w) && (w.match(/\p{Nd}/gu) || []).length >= 2)
}

/** Yazılan sorğu → göndərilən mətn | null (göndərilmir). Yoxlama XAM mətndə: normalize "@" və nöqtəni silir. */
export function missQuery(raw) {
  if (isPersonal(raw)) return null
  const q = normalize(raw)
  if ([...q].length > MAX_CHARS || q.split(' ').length > MAX_WORDS) return null
  const letters = (q.match(/\p{L}/gu) || []).length
  return letters >= (/[\u3040-\u30ff\u3400-\u9fff]/u.test(q) ? 2 : 3) ? q : null
}

const sent = new Set()   // yalnız yaddaşda: eyni sorğu bir açılışda bir dəfə

export function reportSearchMiss(raw, lang) {
  if (statsDisabled(window.location?.pathname)) return false
  const q = missQuery(raw)
  const id = `${lang} ${q}`
  if (!q || sent.has(id) || sent.size >= MAX_PER_LOAD) return false
  sent.add(id)
  const body = JSON.stringify({ q, l: lang })
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, body)) return true
  } catch { /* fetch ilə yoxla */ }
  try {
    fetch(ENDPOINT, { method: 'POST', body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=UTF-8' } }).catch(() => {})
  } catch { /* səssiz */ }
  return true
}
