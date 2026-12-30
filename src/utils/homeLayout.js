// ═══════════════════════════════════════════════════════
// Şəxsi ana səhifə (H1) — bölmələrin və "Bu gün" panelinin kartlarının sırası / görünməsi.
// Saf məntiq + localStorage (React-sız). Açar profilə aiddir (utils/profileCore → PROFILE_KEYS),
// hesabla sinxronlanır (utils/syncMergers → home_layout_v1).
//
//   home_layout_v1 = { v: 1, s: { o: [id…], h: [id…] }, c: { o: [id…], h: [id…] } }
//     s — ana səhifənin bölmələri (HOME_SECTIONS), c — "Bu gün" panelinin kartları (TODAY_CELLS)
//     o — sıra (yalnız tanınan id-lər), h — gizlədilənlər
//
// Yeni bölmə əlavə olunanda köhnə yadda saxlanmış sıra pozulmur: tanınmayan id atılır,
// sırada olmayan yeni id ÖZ susmaya görə yerinə (əvvəlki qonşusundan sonra) əlavə olunur.
// Prerender-də (və yaddaş boşdursa) susmaya görə sıra — main.jsx createRoot işlədir (hidrasiya
// yoxdur), ona görə sıra ilk render-də sinxron oxunur: "yanıb-sönmə" və sıçrayış olmur.
// tests/unit/home-layout.test.js
// ═══════════════════════════════════════════════════════

export const LAYOUT_KEY = 'home_layout_v1'
export const LAYOUT_EVENT = 'mcc-homelayout'

// Hero-dan aşağıdakı bölmələr (admin məzmunu və CTA həmişə sonda — sabit)
// 'tawheed' ən yuxarıda (2026-11-29, sahibin qərarı): sayta yeni girən ilk Tövhidi görsün;
// öz sırasını saxlamış istifadəçilərdə sıra dəyişmir (applyOrder)
// 'now' — "İndi sizin üçün" (components/home/NowForYou): günün vaxtına uyğun təkliflər
// 'stories' (Günün hekayələri) çıxarıldı (2026-12-11): eyni dördlük ən yuxarıdakı «Günün oxusu» blokundadır
// (components/home/DailyRead); köhnə saxlanmış sıradakı 'stories' id-si sanitizeLayout-da atılır
// 'collections' — mövzu topluları (components/home/HomeCollections, 2026-12-17): Ramazan, Siyər, Həcc…
// 'arabicword' — «Günün Quran sözü» (components/home/ArabicWordOfDay, 2026-12-20): toplulardan sonra
// 'onthisday' — «Tarixdə bu gün» hicri təqvimlə (components/onthisday/OnThisDayCard, 2026-12-23)
// 2026-12-30 (sahibin istəyi): telefonda ana səhifə ~22 ekran idi → əsas bölmələr yuxarı ('quick' 2-ci), qalanı susmaya
// görə GİZLİDİR (DEFAULT_HIDDEN) — silinmir, «Ana səhifəni fərdiləşdir»-də bir toxunuşla açılır və öz səhifələrində qalır.
// 'tadabbur' — günün təddəbür sualı (əvvəl sabit bölmə idi)
export const HOME_SECTIONS = ['tawheed', 'quick', 'now', 'today', 'myday', 'wird', 'start', 'daystory', 'collections', 'arabicword', 'onthisday', 'tadabbur', 'feats', 'names']
export const DEFAULT_HIDDEN = ['arabicword', 'onthisday', 'tadabbur', 'feats', 'names']
// 2026-12-30-dan əvvəlki susmaya görə sıra: yalnız kartları dəyişmiş istifadəçidə bölmələr bu sırada saxlanıb — yeni susmaya keçir
const OLD_DEFAULT = ['tawheed', 'now', 'today', 'myday', 'wird', 'quick', 'collections', 'arabicword', 'onthisday', 'daystory', 'start', 'feats', 'names']
// B «Günəş yolu relsi»: ana səhifənin dayanacaqları (hero — Sübh; bölmələr görünən sıraya görə qalanlara bölünür)
export const SUN_STOPS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
// "Bu gün" panelinin kartları. 'hadith' və 'ayah' (2026-12-11) «Günün oxusu» blokuna köçdü —
// səhifədə günün hədisinin / ayəsinin iki nüsxəsi olmasın; köhnə saxlanmış id-lər atılır
export const TODAY_CELLS = ['cont', 'date']

const uniq = (a) => [...new Set(a)]
const known = (list, all) => uniq((Array.isArray(list) ? list : []).filter((x) => typeof x === 'string' && all.includes(x)))

/** Saxlanmış sıra + susmaya görə sıra → tam sıra (yeni id-lər öz yerinə) */
export function applyOrder(saved, defaults) {
  const out = known(saved, defaults)
  if (!out.length) return [...defaults]
  defaults.forEach((id, i) => {
    if (out.includes(id)) return
    // susmaya görə sırada özündən əvvəlki ən yaxın, sırada olan qonşudan sonra
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const k = out.indexOf(defaults[j])
      if (k >= 0) { at = k + 1; break }
    }
    out.splice(at, 0, id)
  })
  return out
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])

function cleanPart(p, defaults, hidden = []) {
  // Saxlanmış hissə yoxdursa — susmaya görə (gizlilər daxil); varsa istifadəçinin seçimi olduğu kimi qalır
  if (!p || !Array.isArray(p.o)) return { o: applyOrder(p?.o, defaults), h: p && Array.isArray(p.h) ? known(p.h, defaults) : [...hidden] }
  return { o: applyOrder(p.o, defaults), h: known(p.h, defaults) }
}
const oldDefault = (p) => Array.isArray(p?.o) && same(p.o, OLD_DEFAULT) && !(Array.isArray(p.h) && p.h.length)

/** Xam dəyər (sətir / obyekt) → təmiz layout (həmişə tam) */
export function sanitizeLayout(raw) {
  let o = raw
  if (typeof raw === 'string') { try { o = JSON.parse(raw) } catch { o = null } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}
  return { v: 1, s: cleanPart(oldDefault(o.s) ? null : o.s, HOME_SECTIONS, DEFAULT_HIDDEN), c: cleanPart(o.c, TODAY_CELLS) }
}

export const defaultLayout = () => sanitizeLayout(null)

/** Layout susmaya görə ilə eynidirmi (yazmağa ehtiyac yoxdur) */
export function isDefault(layout) {
  const l = sanitizeLayout(layout)
  return same(l.s.o, HOME_SECTIONS) && same([...l.s.h].sort(), [...DEFAULT_HIDDEN].sort()) && same(l.c.o, TODAY_CELLS) && !l.c.h.length
}

/** Görünən id-lər, sıra ilə */
export const visibleIds = (part) => part.o.filter((id) => !part.h.includes(id))

/** part ('s' | 'c') daxilində id-ni bir addım yuxarı (-1) / aşağı (+1) */
export function moveItem(layout, part, id, dir) {
  const l = sanitizeLayout(layout)
  const o = [...l[part].o]
  const i = o.indexOf(id)
  const j = i + (dir < 0 ? -1 : 1)
  if (i < 0 || j < 0 || j >= o.length) return l
  ;[o[i], o[j]] = [o[j], o[i]]
  return { ...l, [part]: { ...l[part], o } }
}

/** Sürüşdürüb buraxmaq: id-ni `to` indeksinə qoy */
export function moveTo(layout, part, id, to) {
  const l = sanitizeLayout(layout)
  const o = l[part].o.filter((x) => x !== id)
  if (o.length === l[part].o.length) return l
  o.splice(Math.max(0, Math.min(o.length, to)), 0, id)
  return { ...l, [part]: { ...l[part], o } }
}

export function setHidden(layout, part, id, hidden) {
  const l = sanitizeLayout(layout)
  const h = l[part].h.filter((x) => x !== id)
  if (hidden) h.push(id)
  return sanitizeLayout({ ...l, [part]: { ...l[part], h } })
}

const ls = () => { try { return globalThis.localStorage } catch { return null } }

export function readLayout(storage = ls()) {
  try { return sanitizeLayout(storage?.getItem(LAYOUT_KEY)) } catch { return defaultLayout() }
}

/** Yaz (susmaya görə ilə eynidirsə — açar silinir); hadisə göndərilir */
export function saveLayout(layout, storage = ls()) {
  const l = sanitizeLayout(layout)
  try {
    if (isDefault(l)) storage?.removeItem(LAYOUT_KEY)
    else storage?.setItem(LAYOUT_KEY, JSON.stringify(l))
  } catch { /* yaddaş bağlıdır — yalnız bu səhifədə qalır */ }
  try { window.dispatchEvent(new CustomEvent(LAYOUT_EVENT)) } catch { /* SSR */ }
  return l
}

/**
 * Sinxronizasiya birləşdiricisi (utils/syncMergers): hissə (s, c) üzrə 3 tərəfli —
 * yalnız bir cihaz dəyişibsə onunku; hər ikisi fərqli dəyişibsə — bu cihazınkı (tərcihdir, ziddiyyət deyil).
 */
export function mergeLayout(L, R, B) {
  const l = sanitizeLayout(L), r = sanitizeLayout(R), b = B === undefined ? null : sanitizeLayout(B)
  const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y)
  const pick = (k) => (eq(l[k], r[k]) ? l[k] : b && eq(l[k], b[k]) ? r[k] : l[k])
  return { v: 1, s: pick('s'), c: pick('c') }
}
