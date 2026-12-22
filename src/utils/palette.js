// ═══════════════════════════════════════════════════════
// Rəng palitrası (İznik, Əndəlus, Səmərqənd, Gecə qızılı) və OLED qara — kiçik, React-sız modul
//
// • Palitra html[data-palette="<id>"], OLED html[data-oled] atributudur; rənglər
//   src/styles/palettes.css-dədir (globals.css tokenlərini yenidən təyin edir).
// • İlk boyamadan ƏVVƏL atributları index.html-in tema skripti qoyur — eyni açarlar
//   (aşağıda); biri dəyişsə, o biri də dəyişməlidir (skriptin CSP hash-i ilə birgə).
// • Cihaz tərcihidir (sinxronda ziddiyyət sayılmır — utils/syncMergers PREFERENCE_KEYS).
// ═══════════════════════════════════════════════════════

export const PALETTE_KEY = 'muslim_cc_palette'
export const OLED_KEY = 'muslim_cc_oled'
/** Palitra dəyişəndə (başqa komponentlər — seçici, tema düyməsi — eyniləşsin) */
export const PALETTE_EVENT = 'qm-palette-change'

export const PALETTES = ['iznik', 'andalus', 'samarkand', 'nightgold']

/** Önizləmə nümunələri (seçicidəki dairələr): [fon, brend, vurğu] — palettes.css ilə eyni */
export const PALETTE_SWATCH = {
  '':        { light: ['#f7f5ef', '#0f5a47', '#a57a22'], dark: ['#0a1016', '#5fc8a5', '#d8b46a'] },
  iznik:     { light: ['#f3f7fa', '#1b4fa0', '#0d8086'], dark: ['#07121c', '#5fd0d6', '#8fb0ff'] },
  andalus:   { light: ['#f7efe2', '#a13d1c', '#a86f14'], dark: ['#140d09', '#f0936b', '#e2b052'] },
  samarkand: { light: ['#f2f4fa', '#1e3a9a', '#a87c1c'], dark: ['#0a1030', '#9db2ff', '#e6c46a'] },
  nightgold: { light: ['#f8f5ec', '#1c2b5a', '#a17818'], dark: ['#050a18', '#e5c26b', '#e5c26b'] },
}

const valid = (id) => (PALETTES.includes(id) ? id : '')

function store() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null } catch { return null }
}

/** Saxlanmış palitra ('' — standart zümrüd) */
export function readPalette() {
  try { return valid(store()?.getItem(PALETTE_KEY) || '') } catch { return '' }
}

/** OLED qara açıqdırmı */
export function readOled() {
  try { return store()?.getItem(OLED_KEY) === '1' } catch { return false }
}

/** Atributları <html>-ə qoy (yaddaşa yazmadan) */
export function applyLook({ palette = readPalette(), oled = readOled() } = {}, root = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!root) return
  const id = valid(palette)
  if (id) root.setAttribute('data-palette', id)
  else root.removeAttribute('data-palette')
  if (oled) root.setAttribute('data-oled', '')
  else root.removeAttribute('data-oled')
  syncThemeColor(root)
}

function save(key, value) {
  try {
    const s = store()
    if (!s) return
    if (value) s.setItem(key, value)
    else s.removeItem(key)
  } catch { /* yaddaş bağlıdır — seçim bu sessiyada qalır */ }
}

function announce() {
  try { window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: { palette: readPalette(), oled: readOled() } })) } catch { /* */ }
}

/** Palitranı seç ('' — standart), saxla və tətbiq et */
export function setPalette(id) {
  const v = valid(id)
  save(PALETTE_KEY, v)
  applyLook({ palette: v, oled: readOled() })
  announce()
  return v
}

/** OLED qaranı aç/bağla (yalnız tünd rejimdə görünür — CSS [data-theme="dark"][data-oled]) */
export function setOled(on) {
  save(OLED_KEY, on ? '1' : '')
  applyLook({ palette: readPalette(), oled: Boolean(on) })
  announce()
  return Boolean(on)
}

/**
 * Brauzer zolağının rəngi (meta theme-color) — səhifə fonu (--surface-0).
 * Palitra/OLED yoxdursa əvvəlki sabitlər (index.html skripti ilə EYNİ); varsa — hesablanmış token.
 */
export function themeColorFor(dark, root = typeof document !== 'undefined' ? document.documentElement : null) {
  const base = dark ? '#0a1016' : '#f7f5ef'
  if (!root || (!root.hasAttribute('data-palette') && !root.hasAttribute('data-oled'))) return base
  try {
    const v = getComputedStyle(root).getPropertyValue('--surface-0').trim()
    return /^#[0-9a-f]{3,8}$/i.test(v) || /^rgb/i.test(v) ? v : base
  } catch { return base }
}

export function syncThemeColor(root = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!root) return
  const dark = root.getAttribute('data-theme') === 'dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColorFor(dark, root))
}
