// ═══════════════════════════════════════════════════════
// Menyunun şəxsi hissəsi (SideNav) — saf məntiq + localStorage (React-sız)
//
//   nav_personal_v1 = { v: 1, p: { açar: { on, t } }, a: { açar: { on, t } }, o: [açar…], ot }
//     p — «Mənim bölmələrim» (bərkidilənlər), a — «Arxiv»; on=false — götürülüb (silinmə izi,
//     sinxronizasiyada "sonra dəyişən qalır" üçün lazımdır); o — bərkidilənlərin sırası, ot — sıranın vaxtı
//   nav_recent_v1   = { v: 1, l: [{ k, t }] } — «Son açdıqlarım», ən təzəsi əvvəl, ən çox MAX_RECENT
//
// Hər iki açar profilə aiddir (utils/profileCore → PROFILE_KEYS) və hesabla sinxronlanır
// (utils/syncMergers): bərkidilən/arxiv — açar üzrə birlik, eyni açar iki cihazda dəyişibsə —
// sonra dəyişən (t böyük); sıra — sonra dəyişdirilən; son açılanlar — açar üzrə ən təzə vaxt.
// Açarların menyuda olub-olmaması burada yoxlanmır (bu fayl naviqasiyanı import etmir —
// birləşdirici yüngül qalsın); tanınmayan açarları SideNav göstərmir.
// tests/unit/nav-personal.test.js
// ═══════════════════════════════════════════════════════
import { safeStorage } from './profileCore'

export const NAV_PREFS_KEY = 'nav_personal_v1'
export const NAV_RECENT_KEY = 'nav_recent_v1'
// Eyni vərəqdə dəyişiklik (yan panel ↔ çəkmə menyu): window hadisəsi
export const NAV_PREFS_EVENT = 'mcc-navprefs'

export const MAX_PINS = 12
export const MAX_RECENT = 8
export const SHOW_RECENT = 5
const MAX_FLAGS = 300

const KEY_RE = /^[a-z0-9][a-z0-9-]{0,47}$/i
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
const okKey = (k) => typeof k === 'string' && KEY_RE.test(k)
const okT = (t) => typeof t === 'number' && Number.isFinite(t) && t > 0

function parse(raw) {
  if (typeof raw !== 'string') return raw
  try { return JSON.parse(raw) } catch { return null }
}

/** { açar: { on, t } } — yalnız düz qeydlər; çox olsa ən təzələri qalır */
function cleanFlags(m) {
  if (!isObj(m)) return {}
  let list = Object.entries(m)
    .filter(([k, v]) => okKey(k) && isObj(v) && okT(v.t))
    .map(([k, v]) => [k, { on: v.on === true, t: Math.floor(v.t) }])
  if (list.length > MAX_FLAGS) list = list.sort((x, y) => y[1].t - x[1].t).slice(0, MAX_FLAGS)
  return Object.fromEntries(list)
}

/** Xam dəyər (sətir / obyekt / null) → həmişə tam, təmiz obyekt */
export function sanitizePrefs(raw) {
  const o = parse(raw)
  const src = isObj(o) ? o : {}
  const o2 = Array.isArray(src.o) ? [...new Set(src.o.filter(okKey))].slice(0, MAX_FLAGS) : []
  return { v: 1, p: cleanFlags(src.p), a: cleanFlags(src.a), o: o2, ot: okT(src.ot) ? Math.floor(src.ot) : 0 }
}
export const emptyPrefs = () => sanitizePrefs(null)

export const isPinned = (prefs, k) => prefs?.p?.[k]?.on === true
export const isArchived = (prefs, k) => prefs?.a?.[k]?.on === true

/** Arxivdəki açarlar (çoxluq) */
export function archivedSet(prefs) {
  return new Set(Object.keys(prefs?.a || {}).filter((k) => prefs.a[k].on))
}

/** Bərkidilənlər görünən sıra ilə: əvvəl "o" sırası, sonra sırada olmayanlar bərkidilmə vaxtına görə */
export function pinnedList(prefs) {
  const p = prefs?.p || {}
  const on = Object.keys(p).filter((k) => p[k].on)
  const set = new Set(on)
  const head = (prefs?.o || []).filter((k) => set.has(k))
  const inHead = new Set(head)
  const tail = on.filter((k) => !inHead.has(k)).sort((x, y) => p[x].t - p[y].t || (x < y ? -1 : 1))
  return [...head, ...tail]
}

/** Bərkit / götür. Limit dolubsa (MAX_PINS) — dəyişmir (eyni obyekt qayıdır). */
export function setPinned(prefs, key, on, now = Date.now()) {
  const s = sanitizePrefs(prefs)
  if (!okKey(key) || isPinned(s, key) === Boolean(on)) return s
  const list = pinnedList(s)
  if (on && list.length >= MAX_PINS) return prefs
  s.p[key] = { on: Boolean(on), t: now }
  s.o = on ? [...list, key] : list.filter((k) => k !== key)
  s.ot = now
  return s
}

/** Arxivə at / qaytar. Arxivə atılan bərkidilmiş bölmə «Mənim bölmələrim»dən də çıxır (oxunub bitib). */
export function setArchived(prefs, key, on, now = Date.now()) {
  let s = sanitizePrefs(prefs)
  if (!okKey(key) || isArchived(s, key) === Boolean(on)) return s
  if (on && isPinned(s, key)) s = setPinned(s, key, false, now)
  s.a[key] = { on: Boolean(on), t: now }
  return s
}

/** Bərkidilmiş bölməni bir addım yuxarı (-1) / aşağı (+1) */
export function movePinned(prefs, key, dir, now = Date.now()) {
  const s = sanitizePrefs(prefs)
  const list = pinnedList(s)
  const i = list.indexOf(key)
  const j = i + (dir < 0 ? -1 : 1)
  if (i < 0 || j < 0 || j >= list.length) return s
  ;[list[i], list[j]] = [list[j], list[i]]
  s.o = list
  s.ot = now
  return s
}

/** İki { açar: { on, t } } — açar üzrə birlik, eyni açarda t böyük olan (bərabərdirsə — birinci, bu cihaz) */
function mergeFlags(L, R) {
  const out = { ...L }
  for (const [k, v] of Object.entries(R)) {
    if (!out[k] || v.t > out[k].t) out[k] = v
  }
  return cleanFlags(out)
}

/** Sinxronizasiya: bu cihaz (L) + o biri (R) */
export function mergePrefs(L, R) {
  const l = sanitizePrefs(L), r = sanitizePrefs(R)
  const late = r.ot > l.ot ? r : l
  return sanitizePrefs({ v: 1, p: mergeFlags(l.p, r.p), a: mergeFlags(l.a, r.a), o: late.o, ot: late.ot })
}

/** Boşdurmu (yazmağa / sinxronlamağa dəyməz) */
export const isEmptyPrefs = (prefs) => {
  const s = sanitizePrefs(prefs)
  return !Object.keys(s.p).length && !Object.keys(s.a).length
}

// ── Son açdıqlarım ──

export function sanitizeRecent(raw) {
  const o = parse(raw)
  const l = Array.isArray(o?.l) ? o.l : []
  const best = new Map()
  for (const x of l) {
    if (!isObj(x) || !okKey(x.k) || !okT(x.t)) continue
    const t = Math.floor(x.t)
    if (!best.has(x.k) || t > best.get(x.k)) best.set(x.k, t)
  }
  const list = [...best].map(([k, t]) => ({ k, t })).sort((a, b) => b.t - a.t).slice(0, MAX_RECENT)
  return { v: 1, l: list }
}
export const emptyRecent = () => sanitizeRecent(null)

/** Açılan bölməni siyahının başına qoy (təkrar olmur) */
export function addRecent(rec, key, now = Date.now()) {
  const s = sanitizeRecent(rec)
  if (!okKey(key)) return s
  return sanitizeRecent({ l: [{ k: key, t: now }, ...s.l.filter((x) => x.k !== key)] })
}

/** Sinxronizasiya: açar üzrə ən təzə vaxt, ən təzələr əvvəl */
export function mergeRecent(L, R) {
  return sanitizeRecent({ l: [...sanitizeRecent(L).l, ...sanitizeRecent(R).l] })
}

/** Göstəriləcək son açılanlar: exclude (cari səhifə, bərkidilənlər…) çıxılır, ən çox limit */
export function recentKeys(rec, exclude = new Set(), limit = SHOW_RECENT) {
  return sanitizeRecent(rec).l.map((x) => x.k).filter((k) => !exclude.has(k)).slice(0, limit)
}

// ── localStorage (try/catch; SSR-də storage yoxdur → boş) ──

function read(key, storage) {
  try { return storage?.getItem(key) ?? null } catch { return null }
}
function write(key, value, storage) {
  try {
    if (value == null) storage?.removeItem(key)
    else storage?.setItem(key, value)
  } catch { /* gizli rejim / yaddaş dolub — sadəcə yadda saxlamırıq */ }
  try { window.dispatchEvent(new CustomEvent(NAV_PREFS_EVENT, { detail: { key } })) } catch { /* SSR / köhnə brauzer */ }
}

export const readPrefs = (storage = safeStorage()) => sanitizePrefs(read(NAV_PREFS_KEY, storage))
export const readRecent = (storage = safeStorage()) => sanitizeRecent(read(NAV_RECENT_KEY, storage))

export function writePrefs(prefs, storage = safeStorage()) {
  write(NAV_PREFS_KEY, isEmptyPrefs(prefs) ? null : JSON.stringify(sanitizePrefs(prefs)), storage)
}
export function writeRecent(rec, storage = safeStorage()) {
  const s = sanitizeRecent(rec)
  write(NAV_RECENT_KEY, s.l.length ? JSON.stringify(s) : null, storage)
}

// ── Menyu süzgəci ──
// utils/search.js → normalize() ilə eyni qaydalar (həmin fayl böyük məlumat modullarını çəkir,
// ona görə yan panelin ilk yüklənən chunk-ına salınmır): kiçik hərf, İ/I → i,
// az/tr: ə→e, ı→i, ş→s, ç→c, ğ→g, ö→o, ü→u; ru: ё→е; ərəb: hərəkələr silinir, əlif/yə/tə-mərbuta
// formaları birləşir; apostroflar silinir, qalan durğu işarələri boşluq olur.
const FOLD_MAP = {
  'ə': 'e', 'ǝ': 'e', 'ı': 'i', 'ё': 'е',
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه', 'ک': 'ك',
}
const APOS = /['’‘`´ʼʾʿʻ′]/g
const MARKS = /[̀-ًͯ-ٰٟـۖ-ۭ]/g

export function foldText(s) {
  if (s == null) return ''
  return String(s)
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/[əǝıёأإآٱىیئؤةک]/g, (c) => FOLD_MAP[c])
    .normalize('NFD')
    .replace(MARKS, '')
    .replace(APOS, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * Süzgəc indeksi: [{ key, hay }] — hay: bütün dillərdəki adlar (+ açar) bir sətirdə, normallaşdırılmış.
 * items — [{ key, label: { az, en, … } | sətir }]; bir dəfə qurulur (dil dəyişəndə yenidən).
 */
export function buildFilterIndex(items) {
  return items.map((it) => {
    const labels = typeof it.label === 'string' ? [it.label] : Object.values(it.label || {})
    return { key: it.key, hay: ` ${foldText([...labels, it.key].join(' '))}` }
  })
}

/** Sorğuya uyğun açarlar (indeksin sırası ilə): hər söz hansısa sözün əvvəlində/içində tapılmalıdır */
export function filterKeys(index, query) {
  const words = foldText(query).split(' ').filter(Boolean)
  if (!words.length) return []
  return index.filter((x) => words.every((w) => x.hay.includes(w))).map((x) => x.key)
}
