// ═══════════════════════════════════════════════════════
// Menyu sətirlərinin "aktiv" vəziyyəti (SideNav) — React-dan kənar kiçik anbar.
//
// Yan panel yüngül qalsın deyə əməliyyat düymələri (bərkit, arxivə at, ↑/↓) YALNIZ aktiv
// sətirdə render olunur: siçanın üstündə olduğu, klaviatura fokusundakı və açılmış
// ("⋯" / uzun basma / Shift+F10) sətir. Hər sətir useSyncExternalStore ilə yalnız ÖZ
// bayrağına abunədir: siçan sətirdən sətrə keçəndə SideNav və digər 128 sətir render
// olunmur — yalnız əvvəlki və yeni sətir (CI-də ağır səhifələrdə vaxt aşımı, 2026-12).
//
//   flags(row) → 0 | ACTIVE | ACTIVE+OPEN
// tests/unit/nav-personal.test.js
// ═══════════════════════════════════════════════════════

export const ACTIVE = 1
export const OPEN = 2

export function createRowStore() {
  let hover = null
  let focus = null
  let open = null
  let focusReq = null
  const subs = new Set()
  const emit = () => { for (const f of subs) f() }
  const set = (fn) => { if (fn()) emit() }
  return {
    subscribe(f) { subs.add(f); return () => { subs.delete(f) } },
    flags(row) {
      if (row == null) return 0
      return (row === hover || row === focus || row === open ? ACTIVE : 0) | (row === open ? OPEN : 0)
    },
    setHover(row) { set(() => { if (row === hover) return false; hover = row; return true }) },
    setFocus(row) { set(() => { if (row === focus) return false; focus = row; return true }) },
    /** Sətrin əməliyyatlarını aç / bağla (null); focusFirst — açılan kimi birinci düyməyə fokus */
    setOpen(row, focusFirst = false) {
      focusReq = row && focusFirst ? row : null
      set(() => { if (row === open) return false; open = row; return true })
    },
    getOpen: () => open,
    /** Sətir açılandan sonra fokus istənilibmi (bir dəfə) */
    takeFocus(row) {
      if (row == null || focusReq !== row) return false
      focusReq = null
      return true
    },
    size: () => subs.size,
  }
}
