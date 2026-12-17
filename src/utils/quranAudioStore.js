// ═══════════════════════════════════════════════════════
// Quran səsinin tətbiq səviyyəsindəki anbarı (əsas paketdədir — çox kiçik, asılılığı yoxdur)
//
// Niyə: səs mühərriki (useQuranPlayer — components/QuranPlayer.jsx) əvvəl QuranPage-in
// İÇİNDƏ idi; /quran-dan çıxanda səhifə söküldü, <audio> elementləri dayandı. İndi:
//   • QuranPage mühərrik komponentini (QuranAudioEngine) bura QEYD EDİR (registerEngine);
//     App-dəki QuranAudioHost onu bir dəfə, səhifələrdən kənarda mount edir — səhifə
//     dəyişəndə qiraət davam edir. Mühərrikin kodu QuranPage chunk-ındadır (əsas paketə düşmür).
//   • Mühərrik hər render-də pleyerin vəziyyətini dərc edir (publishPlayer); QuranPage və
//     mini-pleyer onu useSyncExternalStore ilə oxuyur.
//   • Oxuyucu açıqdırsa QuranPage öz bağlarını verir (bindReader): açıq surə, ayələr,
//     cari ayəyə sürüşdürmə, növbəti surəni açma, kilid ekranı başlığı. Səhifə gedəndə — unbindReader.
// ═══════════════════════════════════════════════════════

let state = { engine: null, player: null, binding: null, finished: null }
const subs = new Set()
const emit = () => { for (const fn of [...subs]) fn() }

export function subscribe(fn) {
  subs.add(fn)
  return () => { subs.delete(fn) }
}
export const getEngine = () => state.engine
export const getPlayer = () => state.player
export const getBinding = () => state.binding
export const getNull = () => null
export const getFinished = () => state.finished

// ── Surə dinlənib bitdi (avtomatik "növbəti surə" sönülüdür) ──
// Mühərrik son ayədən sonra { surah, at } dərc edir; oxuyucu (QuranPage) "bitirdiniz" kartını göstərir,
// oxuyucudan kənarda QuranAudioHost həmin kartı mini-pleyerin yerində göstərir. Yeni dinləmə
// başlayanda, kart bağlananda və ya oxuyucu onu "götürəndə" təmizlənir.
export function markSurahFinished(surah) {
  const s = Number(surah)
  if (!Number.isInteger(s) || s < 1 || s > 114) return
  state = { ...state, finished: { surah: s, at: Date.now() } }
  emit()
}
export function clearFinished() {
  if (!state.finished) return
  state = { ...state, finished: null }
  emit()
}

/** Mühərrik komponenti (bir dəfə) */
export function registerEngine(engine) {
  if (!engine || state.engine === engine) return
  state = { ...state, engine }
  emit()
}
/** Mühərrikin cari vəziyyəti (eyni obyekt — heç nə dəyişmir) */
export function publishPlayer(player) {
  if (state.player === player) return
  // Yeni dinləmə başladı — köhnə "bitdi" kartı artıq lazım deyil
  const finished = state.finished && hasSession(player) ? null : state.finished
  state = { ...state, player, finished }
  emit()
}

const sameBinding = (a, b) => {
  if (a === b) return true
  if (!a || !b) return false
  for (const k of Object.keys(b)) if (a[k] !== b[k]) return false
  return Object.keys(a).length === Object.keys(b).length
}
/** Oxuyucunun bağları: { id, surah, verses, onFollow, onSurahEnd, mediaTitle } */
export function bindReader(binding) {
  if (sameBinding(state.binding, binding)) return
  state = { ...state, binding }
  emit()
}
/** Yalnız öz bağını götürür (yeni oxuyucu artıq bağlanıbsa — toxunmur) */
export function unbindReader(id) {
  if (!state.binding || state.binding.id !== id) return
  state = { ...state, binding: null }
  emit()
}

// ── Saf qaydalar (tests/unit/quran-miniplayer.test.js) ──
const LIVE = new Set(['playing', 'loading', 'paused', 'error'])
/** Dinləmə "sessiyası" varmı (oxuyur və ya fasilədədir; bağlanıbsa — yox) */
export const hasSession = (p) => Boolean(p && p.surah && p.current != null && LIVE.has(p.status))

/**
 * Mini-pleyer görünürmü: sessiya var VƏ tam pleyer ekranda deyil
 * (Quran oxuyucusu açıqdır — onda tam pleyer oradadır). bare — admin / məscid ekranı.
 */
export function pillVisible({ player, binding, onQuran, bare = false }) {
  if (bare || !hasSession(player)) return false
  return !(onQuran && binding && binding.surah != null)
}

/**
 * "Surənin sonu" üzən kartı görünürmü: dinləmə bitib, yeni sessiya yoxdur və həmin surənin
 * oxuyucusu ekranda deyil (orada kart surənin altındadır).
 */
export function finishVisible({ finished, player, binding, onQuran, bare = false }) {
  if (bare || !finished || hasSession(player)) return false
  return !(onQuran && binding && binding.surah === finished.surah)
}

/** Surə üzrə irəliləyiş 0…1: (ayə − 1 + ayənin oxunan hissəsi) / ayə sayı */
export function surahProgress(ayah, total, frac = 0) {
  if (!(total > 0) || !(ayah >= 1)) return 0
  const f = Number.isFinite(frac) ? Math.min(1, Math.max(0, frac)) : 0
  return Math.min(1, Math.max(0, (Math.min(ayah, total) - 1 + f) / total))
}
