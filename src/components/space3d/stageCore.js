// ═══════════════════════════════════════════════════════
// space3d/stageCore — /universe-to-kaaba, /cordoba-mosque, /round-city-baghdad, /under-the-dome üçün ortaq
// three.js səhnə nüvəsi (Kaaba3D / SeerahTunnel3D ilə eyni hədlər):
// • pikselRatio: telefonda ≤ 1.5, kompüterdə ≤ 2; powerPreference 'low-power'.
// • Kadr yalnız lazım olanda (onFrame true qaytaranda) — statik görünüşdə GPU işləmir.
// • Ekrandan çıxanda və vərəq gizlənəndə dayanır; dispose hər şeyi təmizləyir; kontekst itəndə onLost.
// • WebGL yoxdursa WebGLRenderer xəta atır — Stage3D.jsx SVG-də qalır.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'

export const isCoarse = () => { try { return window.matchMedia('(pointer: coarse)').matches } catch { return false } }
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

export function disposeScene(scene) {
  scene.traverse(o => {
    o.geometry?.dispose?.()
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    mats.forEach(m => { m.map?.dispose?.(); m.dispose?.() })
    if (o.isInstancedMesh) o.dispose()
  })
}

/** onFrame(dt) → true: növbəti kadr da lazımdır. onResize(w, h). */
export function makeStage(host, { onFrame, onResize, onLost, tone = true }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(isCoarse() ? 1.5 : 2, window.devicePixelRatio || 1))
  if (tone) renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const el = renderer.domElement
  el.setAttribute('aria-hidden', 'true')
  Object.assign(el.style, { width: '100%', height: '100%', display: 'block' })
  host.appendChild(el)
  let raf = 0, visible = true, last = 0, dead = false
  const loop = (now) => {
    raf = 0
    if (dead || !visible || document.hidden) return
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    if (onFrame(dt)) raf = requestAnimationFrame(loop); else last = 0
  }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop) }
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    onResize(w, h); kick()
  }
  const ro = new ResizeObserver(resize); ro.observe(host)
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = 0; kick() } }, { threshold: 0.01 })
  io.observe(host)
  const onVis = () => { last = 0; kick() }
  document.addEventListener('visibilitychange', onVis)
  const lost = (e) => { e.preventDefault(); onLost?.() }
  el.addEventListener('webglcontextlost', lost)
  resize()
  return {
    renderer, el, kick,
    dispose() {
      dead = true
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      el.removeEventListener('webglcontextlost', lost)
      renderer.dispose(); el.remove()
    },
  }
}

/** Sürüşdürmə: onDrag(dx, dy) piksellə. Dinləyicilər dispose() ilə silinir. */
export function dragOn(el, onDrag) {
  let d = null
  const down = (e) => { d = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId) }
  const move = (e) => {
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.x = e.clientX; d.y = e.clientY
    onDrag(dx, dy)
  }
  const up = () => { d = null }
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  return () => {
    el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
  }
}
