// ═══════════════════════════════════════════════════════
// Menyunun görünüşü (SideNav: yan panel və çəkmə menyu) — yalnız bu cihaz, serverə getmir.
//
//   qm_sidenav_mode_v1  = 'full' (tam menyu — bütün qruplar açıqda); yoxdursa sadə menyu (susmaya görə)
//   qm_sidenav_disc_v1  = sadə menyuda açıq olanlar: [DISCOVER_KEY, qrup açarları…]; yoxdursa hamısı yığılıdır
//
// Sadə menyu: NAV_ESSENTIALS (data/navigation) + «Kəşf et» (eyni qruplar, əsas bölmələrsiz).
// Bərkidilənlər, son açılanlar, arxiv və süzgəc hər iki görünüşdə eynidir.
// tests/unit/nav-mode.test.js
// ═══════════════════════════════════════════════════════
export const NAV_MODE_KEY = 'qm_sidenav_mode_v1'
export const NAV_DISC_KEY = 'qm_sidenav_disc_v1'
export const NAV_MODE_EVENT = 'mcc-navmode'
export const DISCOVER_KEY = 'discover'

const ls = () => { try { return globalThis.localStorage } catch { return null } }

/** 'full' | 'simple' */
export function readNavMode(storage = ls()) {
  try { return storage?.getItem(NAV_MODE_KEY) === 'full' ? 'full' : 'simple' } catch { return 'simple' }
}

export function writeNavMode(mode, storage = ls()) {
  try {
    if (mode === 'full') storage?.setItem(NAV_MODE_KEY, 'full')
    else storage?.removeItem(NAV_MODE_KEY)
  } catch { /* yaddaş bağlıdır — yalnız bu səhifədə */ }
  // Yan panel və çəkmə menyu ayrı nüsxələrdir — hər ikisi xəbər tutsun
  try { window.dispatchEvent(new CustomEvent(NAV_MODE_EVENT, { detail: mode })) } catch { /* SSR */ }
}

/** Sadə menyuda açıq olan qruplar (tanınanlar) */
export function readDisc(known, storage = ls()) {
  try {
    const a = JSON.parse(storage?.getItem(NAV_DISC_KEY) || '[]')
    return Array.isArray(a) ? a.filter((k) => k === DISCOVER_KEY || known.includes(k)) : []
  } catch { return [] }
}
export function writeDisc(keys, storage = ls()) {
  try { storage?.setItem(NAV_DISC_KEY, JSON.stringify([...keys])) } catch { /* yaddaş bağlıdır */ }
}

/** Sadə menyuda səhifə görünsün deyə nə açılmalıdır: əsas bölmədə — heç nə; qalanında — «Kəşf et» + qrupu */
export function discFor(key, group, essentials) {
  return !group || essentials.includes(key) ? [] : [DISCOVER_KEY, group]
}
