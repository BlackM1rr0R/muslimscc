// ═══════════════════════════════════════════════════════
// Daxili keçid önbaxışı (2026-12-22) — saf köməkçilər (components/LinkPreviewHost + LinkPreviewCard, testlər)
//
// Ayəyə və hədisə aparan daxili keçid (məzmunun içində) üzərində siçan dayananda / klaviatura fokusunda /
// telefonda uzun basışda kiçik kart: ərəb mətni + cari dildə tərcümə. Burada yalnız ünvanın ayrışdırılması və
// kartın mövqeyi — DOM / React yoxdur.
// ═══════════════════════════════════════════════════════

// /<dil>/quran/<n>[-slug][/<ayə>][?a=<ayə>]  ·  /<dil>/hadith/<id>   (dil prefiksi olmaya da bilər — az)
const PATH_RE = /^\/(?:[a-z]{2,3}\/)?(quran|hadith)\/([^/?#]+)(?:\/(\d{1,3}))?\/?$/

/**
 * Keçidin hədəfi → { kind: 'ayah', s, a } | { kind: 'hadith', id } | null.
 * pathname / search — URL hissələri (a.pathname, a.search). Surəyə (ayəsiz) keçid önbaxış vermir.
 */
export function previewTarget(pathname, search = '') {
  const m = PATH_RE.exec(String(pathname || ''))
  if (!m) return null
  if (m[1] === 'hadith') {
    const id = decodeURIComponentSafe(m[2])
    return /^[\w-]{1,40}$/.test(id) ? { kind: 'hadith', id } : null
  }
  const sm = /^(\d{1,3})(?:-[\w-]*)?$/.exec(m[2])
  if (!sm) return null
  const s = Number(sm[1])
  const q = /(?:^|[?&])a=(\d{1,3})(?:&|$)/.exec(String(search || ''))
  const a = Number(m[3] || (q && q[1]) || 0)
  if (s < 1 || s > 114 || a < 1 || a > 286) return null
  return { kind: 'ayah', s, a }
}

function decodeURIComponentSafe(s) {
  try { return decodeURIComponent(s) } catch { return s }
}

/** Hədəfin sabit açarı (keş, eyni keçidin təkrar açılmaması). */
export const targetKey = (t) => (t ? (t.kind === 'ayah' ? `a:${t.s}:${t.a}` : `h:${t.id}`) : '')

const AR_RUN = /[\u0600-\u06ff]/g
/**
 * Bu keçid önbaxış göstərməlidirmi? Məzmunun (#qm-main) içindədir, [data-no-preview] altında deyil, cari səhifənin
 * özünə aparmır və mətni ərəb mətnini ARTIQ göstərmir (≥ 20 ərəb hərfi — məs. hədis siyahısının kartı).
 * info: { inMain, optOut, sameAsCurrent, text }
 */
export function shouldPreview({ inMain, optOut, sameAsCurrent, text }) {
  if (!inMain || optOut || sameAsCurrent) return false
  return (String(text || '').match(AR_RUN) || []).length < 20
}

/**
 * Kartın mövqeyi (position: fixed). rect — keçidin getBoundingClientRect(); vw / vh — pəncərə; rtl — sağdan hizala.
 * Altda yer azdırsa və yuxarıda çoxdursa — yuxarıda. → { left, width, top } və ya { left, width, bottom }
 */
export function placeCard(rect, vw, vh, { rtl = false, width = 360, gap = 8, minBelow = 240 } = {}) {
  const w = Math.min(width, Math.max(200, vw - 16))
  const start = rtl ? rect.right - w : rect.left
  const left = Math.round(Math.max(8, Math.min(vw - w - 8, start)))
  const below = vh - rect.bottom
  if (below >= minBelow || below >= rect.top) return { left, width: w, top: Math.round(rect.bottom + gap) }
  return { left, width: w, bottom: Math.round(vh - rect.top + gap) }
}
