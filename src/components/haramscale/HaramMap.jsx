// ═══════════════════════════════════════════════════════
// /haram-scale — əl ilə yazılmış kiçik «slippy map» (Leaflet yoxdur) + konturun SVG qatı.
// • Kafellər: tile.openstreetmap.org, 256 px, tam zum. Yalnız görünən kafellər yüklənir, əvvəlcədən
//   yükləmə (prefetch) yoxdur — OSM kafel siyasəti (operations.osmfoundation.org/policies/tiles).
//   Atribusiya «© OpenStreetMap contributors» həmişə görünür (kafellər söndürüləndə də — kontur OSM-dəndir).
// • Kontur Kəbənin yerində (anchor) metr→piksel miqyası ilə çəkilir (utils/haramScale: metresPerPixel).
// • Göstərici: fonu çəkmək → xəritə sürüşür; kontur → kontur daşınır; dəyirmi tutacaq → çevrilir.
//   Klaviatura alternativi xəritədən kənardadır (HaramScale.jsx: düymələr, sürgü).
// • Prerender = ilk render: ölçü bilinmir → yalnız boş çərçivə; kafellər və kontur mount-dan sonra.
// • Xəritə həmişə LTR-dir (ərəbcədə güzgülənmir).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import OUTLINE from '../../data/haramOutline.json'
import { lonLatToWorld, worldToLonLat, metresPerPixel, visibleTiles, ringToPath, niceScale, TILE } from '../../utils/haramScale'

export const Z_MIN = 12
export const Z_MAX = 19
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors'
const tileUrl = (t) => `https://tile.openstreetmap.org/${t.z}/${t.x}/${t.y}.png`

const HARAM = OUTLINE.shapes.haram.rings
const MATAF = OUTLINE.shapes.mataf.rings
const KAABA = OUTLINE.shapes.kaaba.rings
// Tutacaq Kəbədən konturun şimal ucuna qədər + bir az (dönməmiş halda konturun üstündə, ekranın içində qalır)
const NORTH = Math.max(...HARAM.flat().map(([, y]) => y))

export default function HaramMap({ t, center, z, anchor, rot, layers, tiles, size, onSize, onPan, onAnchor, onRot, onDragEnd, fmt }) {
  const boxRef = useRef(null)
  const drag = useRef(null)
  const [ready, setReady] = useState(false)

  // Ölçü: ResizeObserver (layout oxuması yalnız ölçü dəyişəndə)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const set = () => onSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) })
    set()
    setReady(true)
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onSize])

  const { w, h } = size
  const cw = lonLatToWorld(center.lon, center.lat, z)
  const aw = lonLatToWorld(anchor.lon, anchor.lat, z)
  const ax = aw.x - cw.x + w / 2
  const ay = aw.y - cw.y + h / 2
  const mpp = metresPerPixel(anchor.lat, z)
  const scale = niceScale(metresPerPixel(center.lat, z), Math.min(140, w * 0.35))
  const handleR = NORTH / mpp + 18
  const a = (rot * Math.PI) / 180
  const hx = ax + Math.sin(a) * handleR
  const hy = ay - Math.cos(a) * handleR

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const mode = e.target.closest?.('[data-drag]')?.getAttribute('data-drag') || 'pan'
    drag.current = { id: e.pointerId, mode, x: e.clientX, y: e.clientY, cw, aw, moved: false, rect: boxRef.current.getBoundingClientRect() }
    try { boxRef.current.setPointerCapture(e.pointerId) } catch { /* köhnə brauzer */ }
    e.preventDefault()
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 3) return
    d.moved = true
    if (d.mode === 'pan') onPan(worldToLonLat(d.cw.x - dx, d.cw.y - dy, z))
    else if (d.mode === 'outline') onAnchor(worldToLonLat(d.aw.x + dx, d.aw.y + dy, z))
    else if (d.mode === 'handle') {
      const p = { x: e.clientX - d.rect.left, y: e.clientY - d.rect.top }
      const deg = (Math.atan2(p.x - ax, -(p.y - ay)) * 180) / Math.PI
      onRot(Math.round((deg + 360) % 360))
    }
  }
  const onPointerUp = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    try { boxRef.current.releasePointerCapture(e.pointerId) } catch { /* artıq buraxılıb */ }
    if (d.moved) onDragEnd(d.mode)
  }

  // 100 m tor (kafelsiz rejim): xəritə ilə birlikdə sürüşür
  const gridPx = 100 / metresPerPixel(center.lat, z)
  const gx = (((w / 2 - cw.x) % gridPx) + gridPx) % gridPx
  const gy = (((h / 2 - cw.y) % gridPx) + gridPx) % gridPx

  return (
    <div className={`hs-map${tiles ? '' : ' hs-map--grid'}`} ref={boxRef} dir="ltr" data-testid="hs-map" data-z={z}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      role="group" aria-label={t.mapLabel}>
      {ready && w > 0 && (
        <>
          {tiles ? (
            <div className="hs-tiles" aria-hidden="true">
              {visibleTiles(center.lon, center.lat, z, w, h).map(tl => (
                <img key={`${tl.z}/${tl.x}/${tl.y}`} className="hs-tile" src={tileUrl(tl)} alt="" width={TILE} height={TILE}
                  draggable="false" decoding="async" style={{ transform: `translate(${tl.left}px, ${tl.top}px)` }} data-testid="hs-tile" />
              ))}
            </div>
          ) : (
            <svg className="hs-grid" width={w} height={h} aria-hidden="true">
              <defs>
                <pattern id="hs-grid-p" width={gridPx} height={gridPx} patternUnits="userSpaceOnUse" patternTransform={`translate(${gx.toFixed(1)} ${gy.toFixed(1)})`}>
                  <path d={`M ${gridPx} 0 L 0 0 0 ${gridPx}`} fill="none" />
                </pattern>
              </defs>
              <rect width={w} height={h} fill="url(#hs-grid-p)" />
            </svg>
          )}
          <svg className="hs-overlay" width={w} height={h} aria-hidden="true">
            <g className="hs-outline" data-drag="outline" data-testid="hs-outline">
              <path className="hs-haram" d={HARAM.map(r => ringToPath(r, ax, ay, mpp, rot)).join('')} />
              {layers.mataf && <path className="hs-mataf" d={MATAF.map(r => ringToPath(r, ax, ay, mpp, rot)).join('')} data-testid="hs-mataf" />}
              {layers.kaaba && <path className="hs-kaaba" d={KAABA.map(r => ringToPath(r, ax, ay, mpp, rot)).join('')} data-testid="hs-kaaba" />}
              {layers.kaaba && kaabaDot(ax, ay, mpp)}
            </g>
            <line className="hs-handle-line" x1={ax} y1={ay} x2={hx} y2={hy} />
            <g data-drag="handle" className="hs-handle" data-testid="hs-handle">
              <circle cx={hx} cy={hy} r="22" className="hs-handle__hit" />
              <circle cx={hx} cy={hy} r="11" className="hs-handle__dot" />
              <path d={`M ${hx - 5} ${hy + 1} a 5 5 0 1 1 5 5`} className="hs-handle__ic" />
            </g>
          </svg>
          <div className="hs-scale" aria-hidden="true" data-testid="hs-scale" data-m={scale.m}>
            <span className="hs-scale__bar" style={{ width: `${Math.round(scale.px)}px` }} />
            <span className="hs-scale__l">{fmt(scale.m)}</span>
          </div>
          {!tiles && <span className="hs-gridnote">{t.gridNote}</span>}
        </>
      )}
      <a className="hs-attrib" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" data-testid="hs-attrib"
        onPointerDown={e => e.stopPropagation()}>
        <bdi lang="en">{OSM_ATTRIBUTION}</bdi>
      </a>
    </div>
  )
}

// Kəbə çox kiçikdirsə (uzaq zum) — onun yerində nöqtə, görünsün
function kaabaDot(ax, ay, mpp) {
  return 12 / mpp < 4 ? <circle cx={ax} cy={ay} r="3" className="hs-kaaba-dot" /> : null
}
