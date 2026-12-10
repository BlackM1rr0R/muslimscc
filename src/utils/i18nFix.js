// ═══════════════════════════════════════════════════════
// "Tərcüməni düzəlt" — 44 əlavə dildə ziyarətçinin interfeys tərcüməsi təklifi
//
// • openI18nFix() — seçim rejimini açır ("qm-i18n-fix" hadisəsi; I18nFixHost dinləyir).
//   Düymə: PageHelp (ⓘ) — yalnız əlavə dilin lüğəti yüklənəndə görünür.
// • Ekrandakı yazı → ingiliscə açar: yüklənmiş lüğətin (uiText.js → uiDictData) TƏRSİ.
//   Komponentlər ingiliscə yazını lüğətdən götürüb olduğu kimi göstərir (pickUi / txt / __uiReg),
//   ona görə ekrandakı mətn lüğət dəyərinə hərfi bərabərdirsə açar etibarlıdır.
//   Etibarlı xəritə OLMAYAN hallar — seçilmir (yalnız xəritələnən yazı təklif olunur):
//     – şablonla qurulan yazılar ("27 days left" ← "{0} days left"): rəqəm daxil olub, dəyər hərfi deyil;
//     – bir neçə lüğət yazısının birləşməsi (bir elementdə iki ayrı yazı);
//     – lüğətdə olmayan mətn: Quran, hədis, dua, dərs mətnləri, admin məzmunu, istifadəçi mətni.
//   Eyni tərcümə bir neçə ingiliscə açara aiddirsə — istifadəçi hansını nəzərdə tutduğunu seçir.
// • Server də yoxlayır (server/i18nSuggest.js): açar HƏMİN dilin lüğətində olmalıdır.
// tests/unit/i18n-fix.test.js
// ═══════════════════════════════════════════════════════

import { checkText, keyAllowed } from './i18nCheck'

export const I18N_FIX_EVENT = 'qm-i18n-fix'

/** Seçim rejimini aç */
export function openI18nFix() {
  try { window.dispatchEvent(new CustomEvent(I18N_FIX_EVENT)) } catch { /* köhnə brauzer */ }
}

/** Ekrandakı / lüğətdəki mətni tutuşdurmaq üçün: NFC, boşluqlar (NBSP daxil) bir boşluğa, kənarlar kəsilir */
export function normText(s) {
  if (typeof s !== 'string') return ''
  return s.normalize('NFC').replace(/[\s  ]+/g, ' ').trim()
}

/** lüğət → Map(normText(tərcümə) → [ingiliscə açar, …]) */
export function buildReverse(dict) {
  const rev = new Map()
  if (!dict) return rev
  for (const [k, v] of Object.entries(dict)) {
    if (typeof v !== 'string' || !v || !keyAllowed(k) || /\{\d+\}/.test(k)) continue
    const n = normText(v)
    if (!n || !/\p{L}/u.test(n)) continue
    const list = rev.get(n)
    if (list) list.push(k)
    else rev.set(n, [k])
  }
  return rev
}

const MAX_SCAN = 600
const UP = 6

/** Elementin öz mətn düyünləri (uşaq elementlər olmadan) */
function ownText(el) {
  let s = ''
  for (const n of el.childNodes || []) if (n.nodeType === 3) s += n.nodeValue
  return s
}

/**
 * Toxunulan elementdən yuxarı (ən çox UP addım) lüğətdə olan mətni axtar.
 * Qaytarır: { el, keys, shown } | null. skip(el) → true — bu element (və yuxarısı) nəzərə alınmır.
 */
export function findTarget(start, rev, skip = () => false) {
  let el = start && start.nodeType === 3 ? start.parentElement : start
  for (let i = 0; el && i < UP; i++, el = el.parentElement) {
    if (skip(el)) return null
    const tag = String(el.tagName || '').toLowerCase()
    if (tag === 'body' || tag === 'html' || tag === 'main') return null
    const cands = [ownText(el)]
    const full = el.textContent || ''
    if (full.length <= MAX_SCAN) cands.push(full)
    if (el.getAttribute) for (const a of ['aria-label', 'title', 'placeholder', 'alt']) cands.push(el.getAttribute(a) || '')
    if ((tag === 'input') && /^(button|submit|reset)$/i.test(el.type || '')) cands.push(el.value || '')
    for (const c of cands) {
      const shown = normText(c)
      if (!shown) continue
      const keys = rev.get(shown)
      if (keys && keys.length) return { el, keys: [...keys], shown }
    }
    // Böyük konteynerdə dayan: yuxarıdakı bloklar artıq bir yazı deyil
    if (full.length > MAX_SCAN) return null
  }
  return null
}

export const placeholdersOf = (key) => [...new Set(String(key).match(/\{\w+\}/g) || [])]

/** Klient yoxlaması — server ilə EYNİ qaydalar (src/utils/i18nCheck.js ≡ server/i18nCheck.js) → xəta kodu | '' */
export function checkSuggestion(key, text, current) {
  const s = normText(text)
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return 'empty'
  if (current != null && s === normText(current)) return 'unchanged'
  const r = checkText(key, String(text))
  if (!r.error) return ''
  return r.error === 'bad_text' ? 'empty' : r.error
}
