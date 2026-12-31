// Dialoqda Tab dövrü: fokus sonuncudan birinciyə (Shift+Tab — əksinə) qayıdır, arxadakı səhifəyə çıxmır.
//   <div role="dialog" ref={root} onKeyDown={(e) => trapTab(e, root.current)}>
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function trapTab(e, root) {
  if (e.key !== 'Tab' || !root) return
  const els = [...root.querySelectorAll(FOCUSABLE)]
  if (!els.length) return
  const first = els[0], last = els[els.length - 1], cur = document.activeElement
  if (e.shiftKey ? cur === first || !els.includes(cur) : cur === last) {
    e.preventDefault()
    ;(e.shiftKey ? last : first).focus()
  }
}
