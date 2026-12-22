// ═══════════════════════════════════════════════════════
// İnterfeys səslərini sayta qoşur (yalnız "İnterfeys səsləri" açıq olanda yüklənir — App.jsx UiSoundHost).
//   • dialoq / vərəq ([role=dialog], [role=alertdialog], <dialog open>) DOM-a düşür → 'open', çıxır → 'close'
//   • açar (role=switch, aria-pressed, checkbox, radio) klikləndi → 'toggle'
//   • forma göndərildi → 'confirm'
// Komponentlərə bir sətir də əlavə etmək lazım deyil. Səsin özü və qadağaları — utils/uiSound (playUi).
// ═══════════════════════════════════════════════════════
import { playUi } from './uiSound'

export const DIALOG_SEL = '[role="dialog"], [role="alertdialog"], dialog[open]'
const TOGGLE_SEL = '[role="switch"], [aria-pressed], input[type="checkbox"], input[type="radio"]'

/** Əlavə / silinən düyün dialoqdurmu və ya dialoq daşıyırmı (saf DOM yoxlaması) */
export function hasDialog(node) {
  if (!node || node.nodeType !== 1) return false
  try { return node.matches(DIALOG_SEL) || Boolean(node.querySelector(DIALOG_SEL)) } catch { return false }
}

let stop = null

export function startUiSoundFx(doc = document) {
  if (stop) return stop
  const mo = new MutationObserver((records) => {
    let opened = false, closed = false
    for (const r of records) {
      if (r.type === 'attributes') {
        if (r.target.nodeName === 'DIALOG') { if (r.target.open) opened = true; else closed = true }
        continue
      }
      for (const n of r.addedNodes) if (!opened && hasDialog(n)) opened = true
      for (const n of r.removedNodes) if (!closed && hasDialog(n)) closed = true
      if (opened && closed) break
    }
    // Eyni anda biri bağlanıb digəri açılıbsa (panellər arası keçid) — açılış səsi
    if (opened) playUi('open')
    else if (closed) playUi('close')
  })
  mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
  const onClick = (e) => {
    const t = e.target?.closest?.(TOGGLE_SEL)
    if (t && !t.disabled && t.getAttribute('aria-disabled') !== 'true') playUi('toggle')
  }
  const onSubmit = () => playUi('confirm')
  doc.addEventListener('click', onClick, true)
  doc.addEventListener('submit', onSubmit, true)
  stop = () => {
    mo.disconnect()
    doc.removeEventListener('click', onClick, true)
    doc.removeEventListener('submit', onSubmit, true)
    stop = null
  }
  return stop
}

export function stopUiSoundFx() { stop?.() }
