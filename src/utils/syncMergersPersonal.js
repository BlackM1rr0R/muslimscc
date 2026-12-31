// ═══════════════════════════════════════════════════════
// Şəxsi məlumatın birləşdiriciləri (2-ci dəstə) — utils/syncMergers MERGERS-ə qoşulur
//
// Bu açarlar artıq sinxronlanırdı (utils/userBackup — qadağan siyahısında deyil), amma
// birləşdiricisi yox idi: iki cihaz eyni açarı dəyişəndə (hər iki cihazda Quran oxumaq,
// iki cihazda hifz) avtomatik sinxronizasiya DAYANIRDI — "ziddiyyət", istifadəçi seçməli idi.
//   • sevimlilər (ulduzlar) — 3 tərəfli çoxluq
//   (oxu yeri vaxt damğası ilə — quran_bookmark, muslim_cc_hadith_last — syncMergers-in özündədir)
//   • irəliləyiş (hifz, hədis kartları, dərslər, ərəb dili, test rekordları, Quran statistikası,
//     qəza, oruc qeydləri, azkar) — sahə üzrə: sayğaclar toplanır, rekordlar max, çoxluqlar birləşir
// Vaxt damğası olmayan oxu yerləri və oxu ayarları — PERSONAL_PREFERENCE_KEYS (cihaz tərcihi:
// avtomatik yolda bu cihazınkı, yeni cihaz hesaba qoşulanda — hesabdakı).
//
// Dövri idxal yoxdur: köməkçilər (json, mergeSet3 …) syncMergers-dən parametr kimi gəlir.
// tests/unit/sync-mergers-personal.test.js
// ═══════════════════════════════════════════════════════
import { normQada, PRAYERS } from './qada'

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const int0 = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0 }

/** Tək dəyər 3 tərəfli: bir tərəf dəyişibsə o, hər ikisi — bu cihazınkı */
const scalar3 = (l, r, b) => (same(l, r) ? l : same(l, b) ? r : l)

/** Delta sayğac (azala da bilər — qəza borcu): baza + hər iki cihazın dəyişikliyi, ≥ 0 */
export function delta3(l, r, b) {
  return Math.max(0, int0(l) + int0(r) - int0(b))
}

/** Oxu ayarları və vaxt damğasız oxu yerləri — cihaz tərcihi (ziddiyyət yox) */
export const PERSONAL_PREFERENCE_KEYS = [
  // son oxunan yer (vaxt damğası yoxdur)
  'mushaf_last_page', 'nawawi40_last_v1', 'hisn_last_v1', 'hadithlib_last_v1', 'hajjguide:last',
  // Quran / hədis oxu ayarları
  'quran_translation', 'quran_tafsir', 'quran_tafsir_compare', 'quran_font_scale', 'quran_parallel',
  'quran_compare', 'quran_atmos', 'quran_breath', 'quran_candle', 'mushaf_prefs', 'mushaf_recite_auto', 'mushaf_page_sound',
  'hadithlib_tr_v1', 'hadeethenc_clang_v1', 'nawawi40_fs_v1', 'learn:fontScale', 'qm_paper_prefs',
  // namaz vaxtları və görünüş
  'muslim_cc_selected_city', 'muslim_cc_custom_city', 'muslim_cc_recent_cities', 'muslim_cc_ptheme',
  'muslim_cc_notif_prefs', 'muslim_cc_a11y_prefs_v2', 'muslim_cc_sounds', 'muslim_cc_ui_sounds',
  // «Oxuduqca toxunan xalça»nın boya seçimi (utils/quranCarpet → PALETTE_KEY)
  'quran_carpet_palette',
]

/**
 * → { açar: birləşdirici } — h: { json, idSet, mergeSet3, mergeMap3, mergeCounter, CONFLICT }
 * (utils/syncMergers). Birləşdirici: (local, remote, base) → sətir | undefined | CONFLICT
 */
export function personalMergers(h) {
  const { json, idSet, mergeSet3, mergeMap3, mergeCounter, CONFLICT } = h
  const prim = idSet((x) => (typeof x === 'object' ? JSON.stringify(x) : x))
  /** { id: rəqəm } — id üzrə 3 tərəfli, hər ikisi dəyişibsə ən böyüyü (rekord / əzbər səviyyəsi) */
  const maxMap = json((L, R, B) => mergeMap3(L, R, B, (l, r) => Math.max(Number(l) || 0, Number(r) || 0)), { ok: isObj })
  /** { id: rəqəm } — sayğac (iki cihazın artımı toplanır) */
  const countMap = (L, R, B) => {
    const Lm = isObj(L) ? L : {}, Rm = isObj(R) ? R : {}, Bm = isObj(B) ? B : null
    const out = {}
    for (const k of new Set([...Object.keys(Lm), ...Object.keys(Rm)])) {
      const v = mergeCounter(Lm[k], Rm[k], Bm ? (Bm[k] ?? 0) : undefined)
      if (v) out[k] = v
    }
    return out
  }
  const dates = (a) => (Array.isArray(a) ? a.filter((d) => typeof d === 'string' && DATE_RE.test(d)) : [])

  // Aralıqlı təkrar kartı { b, due }: iki cihazda cavablanıbsa daha tez təkrar olunan
  const soonerCard = (l, r) => {
    const ld = String(l?.due || ''), rd = String(r?.due || '')
    if (ld !== rd) return rd < ld ? r : l
    return (Number(r?.b) || 0) < (Number(l?.b) || 0) ? r : l
  }

  return {
    // ── Sevimlilər (ulduzlar) — əlavə və silinmə hər iki cihazdan ──
    hadithlib_starred_v1: prim,
    'books:favs': prim, 'glossary:favs': prim, 'learn:favs': prim,
    'names99:favs': prim, 'sahaba:favs': prim, 'scholars:favs': prim,
    hadeethenc_favs_v1: idSet((x) => String(x?.id)),
    // Öyrənilən 40 hədis (nömrələr) — çoxluq
    nawawi40_learned_v1: prim,

    // ── Hifz ──
    // { surə: 1|2 } — surə üzrə 3 tərəfli (silinmə də keçir), iki cihazda — böyük səviyyə
    hifz_progress: maxMap,
    // Aralıqlı təkrar (utils/hifzSrs): ayə üzrə 3 tərəfli — iki cihazda təkrar olunubsa sonuncu
    // (last, sonra reps); jurnal günləri — sayğac; hədəf — tək dəyər
    hifz_srs: json((L, R, B) => {
      const Bx = isObj(B) ? B : {}
      const items = mergeMap3(L.items, R.items, Bx.items, (l, r) => {
        const la = String(l?.last || ''), ra = String(r?.last || '')
        if (la !== ra) return ra > la ? r : l
        return (Number(r?.reps) || 0) > (Number(l?.reps) || 0) ? r : l
      })
      const Ll = isObj(L.log) ? L.log : {}, Rl = isObj(R.log) ? R.log : {}, Bl = isObj(Bx.log) ? Bx.log : null
      const log = {}
      for (const d of new Set([...Object.keys(Ll), ...Object.keys(Rl)])) {
        if (!DATE_RE.test(d)) continue
        const f = (k) => mergeCounter(Ll[d]?.[k], Rl[d]?.[k], Bl ? (Bl[d]?.[k] ?? 0) : undefined)
        const e = { reviews: f('reviews'), new: f('new') }
        if (e.reviews || e.new) log[d] = e
      }
      return { ...L, v: L.v ?? R.v ?? 1, items, log, goal: scalar3(L.goal, R.goal, Bx.goal) }
    }, { ok: isObj }),
    // Hədis kartları { id: { b, due } } — iki cihazda cavablanıbsa daha tez təkrar olunan (ehtiyatlı)
    hadith_srs_v1: json((L, R, B) => mergeMap3(L, R, B, soonerCard), { ok: isObj }),
    // Quran sözləri { s: kartlar, day, new: günün 5 sözü } — kartlar hədis kartları kimi; gün — sonrakı, eyni gündürsə bir seçim
    quran_words_v1: json((L, R, B) => {
      const Bx = isObj(B) ? B : {}
      const ld = String(L.day || ''), rd = String(R.day || '')
      return { s: mergeMap3(L.s || {}, R.s || {}, Bx.s || {}, soonerCard), ...(rd > ld ? { day: rd, new: R.new || [] } : { day: ld, new: L.new || [] }) }
    }, { ok: isObj }),
    // 40 hədis planı { start, done: { nömrə: gün } } — oxunan hədislər birləşir (erkən gün), başlanğıc — erkən olan
    nawawi40_plan_v1: json((L, R, B) => {
      const day = (d) => (typeof d === 'string' && DATE_RE.test(d) ? d : '')
      const l0 = day(L.start), r0 = day(R.start), b0 = isObj(B) ? day(B.start) : null
      // Yalnız bir cihazda dəyişibsə (başladı / dayandırdı) — o; ikisində də — erkən olan
      const start = l0 === b0 ? r0 : r0 === b0 ? l0 : [l0, r0].filter(Boolean).sort()[0] || ''
      return { start, done: mergeMap3(L.done || {}, R.done || {}, (isObj(B) && B.done) || {}, (l, r) => (String(r) < String(l) ? r : l)) }
    }, { ok: isObj }),

    // ── Öyrənmə ──
    // 99 ad məşqi { known: [n], best } — çoxluq + rekord
    names99_practice_v1: json((L, R, B) => {
      const Bx = isObj(B) ? B : {}
      const known = mergeSet3(L.known, R.known, Bx.known).filter((n) => Number.isInteger(n))
      const best = Math.max(Number(L.best) || 0, Number(R.best) || 0)
      return { ...L, known, best: Number.isFinite(L.best) || Number.isFinite(R.best) ? best : null }
    }, { ok: isObj }),
    // Dərslər { read: [slug], last } — oxunanlar çoxluq, son dərs tək dəyər
    learn_progress_v1: json((L, R, B) => {
      const Bx = isObj(B) ? B : {}
      const read = mergeSet3(L.read, R.read, Bx.read).filter((s) => typeof s === 'string')
      return { ...L, read, last: scalar3(L.last ?? null, R.last ?? null, Bx.last ?? null) }
    }, { ok: isObj }),
    // Ərəb dili kursu { best: { dərs: % }, last } — ən yaxşı nəticə max
    arabic_course_v1: json((L, R, B) => {
      const Bx = isObj(B) ? B : {}
      const best = mergeMap3(L.best, R.best, Bx.best, (l, r) => Math.max(Number(l) || 0, Number(r) || 0))
      return { ...L, best, last: scalar3(L.last ?? null, R.last ?? null, Bx.last ?? null) }
    }, { ok: isObj }),
    // Test rekordları { kateqoriya: xal } — max
    quiz_scores: maxMap,

    // ── Quran statistikası { reads: { surə: say }, sessions, dates: [gün] } ──
    quran_stats: json((L, R, B) => {
      const Bx = isObj(B) ? B : null
      const reads = countMap(L.reads, R.reads, Bx ? (isObj(Bx.reads) ? Bx.reads : {}) : null)
      const sessions = mergeCounter(L.sessions, R.sessions, Bx ? (Bx.sessions ?? 0) : undefined)
      const ds = [...new Set([...dates(L.dates), ...dates(R.dates)])].sort()
      return { ...L, reads, sessions, dates: ds }
    }, { ok: isObj }),

    // ── Qəza (utils/qada) — borc və qılınanlar DELTA ilə: bazadan hər iki cihazın dəyişikliyi.
    // Baza yoxdursa (yeni cihaz) cəmləmək/max götürmək yanlış olardı → ziddiyyət (istifadəçi seçir).
    muslim_cc_qada_v1: (l, r, b) => {
      if (b === undefined) return CONFLICT
      let L, R, Bq
      try { L = normQada(JSON.parse(l)); R = normQada(JSON.parse(r)); Bq = normQada(JSON.parse(b)) } catch { return CONFLICT }
      const slot = (x, y, z) => ({ owed: delta3(x.owed, y.owed, z.owed), done: delta3(x.done, y.done, z.done) })
      const prayers = {}
      for (const p of PRAYERS) prayers[p] = slot(L.prayers[p], R.prayers[p], Bq.prayers[p])
      const log = {}
      for (const d of new Set([...Object.keys(L.log), ...Object.keys(R.log)])) {
        const x = L.log[d] || {}, y = R.log[d] || {}, z = Bq.log[d] || {}
        const e = { p: delta3(x.p, y.p, z.p), f: delta3(x.f, y.f, z.f) }
        if (e.p || e.f) log[d] = e
      }
      return JSON.stringify(normQada({ v: 1, prayers, fasts: slot(L.fasts, R.fasts, Bq.fasts), goal: scalar3(L.goal, R.goal, Bq.goal), log }))
    },

    // ── Oruc və azkar ──
    // Könüllü oruclar { days: [gün] } — çoxluq (götürülməsi də keçir)
    muslim_cc_sunnah_fasts_v1: json((L, R, B) => ({
      ...L, days: mergeSet3(dates(L.days), dates(R.days), isObj(B) ? dates(B.days) : []).sort(),
    }), { ok: isObj }),
    // Ramazan orucları { il: { gün: 1|2 } } — il və gün üzrə 3 tərəfli; eyni gün fərqli — bu cihazınkı
    muslim_cc_ramadan_fasts_v1: json((L, R, B) => mergeMap3(L, R, B, (l, r, b) =>
      (isObj(l) && isObj(r) ? mergeMap3(l, r, isObj(b) ? b : {}, (x) => x) : l)), { ok: isObj }),
    // Azkar bitdi { morning: gün, evening: gün } — sahə üzrə son gün
    adhkar_done_v1: json((L, R) => {
      const out = { ...R, ...L }
      for (const k of ['morning', 'evening']) {
        const a = typeof L[k] === 'string' ? L[k] : '', c = typeof R[k] === 'string' ? R[k] : ''
        if (a || c) out[k] = a > c ? a : c
      }
      return out
    }, { ok: isObj }),
  }
}
