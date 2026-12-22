// ═══════════════════════════════════════════════════════
// Klaviatura qısayolları — siyahı (pəncərə üçün) və qlobal "g sonra X" ardıcıllığı.
//
// SHORTCUT_GROUPS saytda HƏQİQƏTƏN işləyən qısayollardır (mənbə faylı yanında yazılıb).
// Yeni qısayol əlavə edəndə buraya da yaz — tests/unit/shortcuts.test.js ardıcıllıq
// açarlarının bir-birinə və brauzer qısayollarına toxunmadığını yoxlayır.
// Pəncərə: components/KeyboardShortcuts.jsx ("?" — Header.jsx).
// ═══════════════════════════════════════════════════════

// "g" + hərf → bölmə (route açarı, seo/routes.js). Modifikatorsuz tək hərflər —
// ekran oxuyucuları "virtual kursor" rejimində düymələri özləri tutur, brauzerin
// öz qısayolları isə Ctrl/Alt/⌘ ilədir; yazı sahəsində heç vaxt işləmir.
export const GO_KEYS = { q: 'quran', p: 'prayer', h: 'hadith' }
export const SEQ_TIMEOUT_MS = 1200
// Pəncərəni başqa yerdən açmaq (Əlçatanlıq paneli, səhifə köməkçisi) — Header.jsx dinləyir
export const OPEN_SHORTCUTS_EVENT = 'qm-open-shortcuts'
export function openShortcuts() {
  try { window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT)) } catch { /* */ }
}

/**
 * Qruplar: id — mətnin açarı (KeyboardShortcuts.jsx), items: { keys: [[...ardıcıl düymələr]], id }
 * keys — alternativlər siyahısı; hər alternativ ardıcıl basılan düymələrdir.
 */
export const SHORTCUT_GROUPS = [
  {
    id: 'global',
    items: [
      { id: 'search', keys: [['Mod', 'K'], ['/']] },                 // Header.jsx
      { id: 'help', keys: [['?']] },                                 // Header.jsx
      { id: 'goQuran', keys: [['G', 'Q']] },                         // Header.jsx (bu fayl)
      { id: 'goPrayer', keys: [['G', 'P']] },
      { id: 'goHadith', keys: [['G', 'H']] },
      { id: 'close', keys: [['Esc']] },                              // dialoqlar, menyular
    ],
  },
  {
    id: 'nav',
    items: [
      { id: 'navMove', keys: [['↑'], ['↓'], ['Home'], ['End']] },    // SideNav.jsx, FloatingDock.jsx
      { id: 'navMenu', keys: [['Shift', 'F10']] },                   // SideNav.jsx (sətir menyusu)
    ],
  },
  {
    id: 'quran',
    items: [
      { id: 'play', keys: [['Space']] },                             // QuranPlayer.jsx
      { id: 'ayah', keys: [['←'], ['→']] },                          // QuranPlayer.jsx (RTL-də güzgü)
      { id: 'jump', keys: [['G']] },                                 // QuranPage.jsx (surə açıq ikən)
      { id: 'zen', keys: [['Space'], ['←'], ['→'], ['Esc']] },       // QuranZen.jsx
    ],
  },
  {
    id: 'mushaf',
    items: [
      { id: 'mushafPages', keys: [['←'], ['→']] },                   // MushafPage.jsx, ReadRoom.jsx
    ],
  },
  {
    id: 'reading',
    items: [
      { id: 'readerNav', keys: [['←'], ['→']] },                     // ReaderDialog.jsx, NamesPage.jsx
      { id: 'flip', keys: [['Space'], ['Enter']] },                  // NamesPage.jsx (kart)
    ],
  },
  {
    id: 'tawaf',
    items: [
      { id: 'tawafStep', keys: [['→'], ['↑']] },                      // hajj/TawafSim.jsx
      { id: 'tawafBack', keys: [['←'], ['↓']] },
      { id: 'tawafLap', keys: [['Enter'], ['Space']] },
    ],
  },
]

/** Yazı sahəsidir? (input, textarea, select, contenteditable) */
export function isTypingTarget(t) {
  if (!t || t.nodeType !== 1) return false
  return Boolean(t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/**
 * Düymənin latın hərfi: əvvəl e.key (Dvorak və s. düzülüşlər düzgün işləsin), latın deyilsə
 * fiziki düymə e.code (ərəb, rus düzülüşündə "g" düyməsi "ل" / "п" yazır).
 */
export function latinKey(key, code) {
  const k = String(key || '')
  if (/^[a-z]$/i.test(k)) return k.toLowerCase()
  if (k.length !== 1) return ''
  const m = /^Key([A-Z])$/.exec(String(code || ''))
  return m ? m[1].toLowerCase() : ''
}

/** "?" — ərəb düzülüşündə Shift+/ "؟" yazır */
export const isHelpKey = (key) => key === '?' || key === '؟'

/**
 * "g sonra X" ardıcıllığının vəziyyət maşını (saf).
 * step(state, ev) → { state, go } — go: route açarı və ya null.
 * ev: { key, code, ctrl, meta, alt, typing, dialog, at }
 */
export function seqStep(state, ev) {
  const none = { state: null, go: null }
  if (ev.ctrl || ev.meta || ev.alt || ev.typing || ev.dialog) return none
  const k = latinKey(ev.key, ev.code)
  if (state && ev.at - state.at <= SEQ_TIMEOUT_MS && Object.hasOwn(GO_KEYS, k)) {
    return { state: null, go: GO_KEYS[k] }
  }
  if (k === 'g') return { state: { at: ev.at }, go: null }
  return none
}

/** "Mod" düyməsi — Mac-da ⌘, digərlərində Ctrl */
export const modLabel = (isMac) => (isMac ? '⌘' : 'Ctrl')
