// ═══════════════════════════════════════════════════════
// Yer seçimi xəritəsi: nişan ortada SABİTDİR, xəritə onun altında sürüşür
//
// • Kafellər və riyaziyyat HaramMap ilə eynidir (utils/haramScale, tile.openstreetmap.org, 256 px, yalnız görünənlər;
//   əvvəlcədən yükləmə yoxdur — OSM kafel siyasəti). Atribusiya həmişə görünür. CSP: img-src https:.
// • Çəkmək → sürüşdürmə; toxunuş → toxunulan nöqtə ortaya gəlir (çəkmədən alternativ); klaviatura: oxlar, + / −.
// • Ölçü mount-dan sonra bilinir → prerender-də yalnız boş çərçivə. Xəritə həmişə LTR-dir.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { lonLatToWorld, worldToLonLat, visibleTiles, TILE } from '../../utils/haramScale'
import Icon from '../Icon'
import './LocationMap.css'

const Z_MIN = 3
const Z_MAX = 19
const STEP = 40
const tileUrl = (t) => `https://tile.openstreetmap.org/${t.z}/${t.x}/${t.y}.png`

/** value = { lat, lng, z }; onChange(value) — istifadəçi tərpədəndə. t = { label, hint, zoomIn, zoomOut } */
export default function LocationMap({ value, onChange, t }) {
  const boxRef = useRef(null)
  const drag = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const set = () => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) })
    set()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = size
  const { lat, lng, z } = value
  const c = lonLatToWorld(lng, lat, z)
  const moveTo = (x, y) => { const p = worldToLonLat(x, y, z); onChange({ lat: p.lat, lng: p.lon, z }) }
  const zoom = (d) => { const n = Math.max(Z_MIN, Math.min(Z_MAX, z + d)); if (n !== z) onChange({ lat, lng, z: n }) }

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    if (e.target.closest?.('a, button')) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, c, moved: false }
    try { boxRef.current.setPointerCapture(e.pointerId) } catch { /* köhnə brauzer */ }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    moveTo(d.c.x - dx, d.c.y - dy)
  }
  const onPointerUp = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (d.moved || e.type === 'pointercancel') return
    const r = boxRef.current.getBoundingClientRect()
    moveTo(d.c.x + (e.clientX - r.left - w / 2), d.c.y + (e.clientY - r.top - h / 2))
  }
  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return
    const m = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key]
    if (m) moveTo(c.x + (e.shiftKey ? m[0] / 8 : m[0]), c.y + (e.shiftKey ? m[1] / 8 : m[1]))
    else if (e.key === '+' || e.key === '=') zoom(1)
    else if (e.key === '-') zoom(-1)
    else return
    e.preventDefault()
  }

  return (
    <div className="lmap" dir="ltr">
      <div className="lmap__box" ref={boxRef} tabIndex={0} role="application" aria-label={`${t.label}. ${t.hint}`} data-testid="lmap" data-z={z}
        data-lat={lat.toFixed(5)} data-lng={lng.toFixed(5)}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown}>
        {w > 0 && (
          <div className="lmap__tiles" aria-hidden="true">
            {visibleTiles(lng, lat, z, w, h).map((tl) => (
              <img key={`${tl.z}/${tl.x}/${tl.y}/${tl.left > 0 ? 1 : 0}`} className="lmap__tile" src={tileUrl(tl)} alt="" width={TILE} height={TILE} draggable="false" decoding="async"
                style={{ transform: `translate(${tl.left}px, ${tl.top}px)` }} />
            ))}
          </div>
        )}
        <svg className="lmap__pin" viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">
          <path d="M16 41C16 41 30 26 30 15.5A14 14 0 0 0 2 15.5C2 26 16 41 16 41Z" /><circle cx="16" cy="15.5" r="5" />
        </svg>
      </div>
      <div className="lmap__bar">
        <a className="lmap__attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
        <span className="lmap__zoom">
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => zoom(-1)} disabled={z <= Z_MIN} aria-label={t.zoomOut} data-testid="lmap-out"><Icon name="minus" size={18} /></button>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => zoom(1)} disabled={z >= Z_MAX} aria-label={t.zoomIn} data-testid="lmap-in"><Icon name="plus" size={18} /></button>
        </span>
      </div>
    </div>
  )
}
