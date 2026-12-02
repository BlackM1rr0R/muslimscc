// ═══════════════════════════════════════════════════════
// SeaDescent — okeanın işıq zonalarından eniş (/sea-depth)
//
// • Yapışqan səhnə (aria-hidden) + adi axındakı zona kartları (mətn həmişə DOM-dadır: JS-siz də oxunur).
// • Sürüşmə yalnız blok ekranda olanda dinlənir (IntersectionObserver); kadrda BİR ölçü oxunur, sonra yalnız
//   opacity/transform və sayğacın mətni yazılır (React render yox). Render yalnız zona dəyişəndə.
// • Azaldılmış hərəkət: səhnə yerində qalmır — hər zona öz sabit rəngi ilə (CSS), dinləyici yoxdur.
// • Canlı varlıq yoxdur: su səthi, işıq zolaqları, qaranlıq.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { SEA_ZONES, depthAt, zoneIndexAt, lightAt, fmtMeters, srcList } from './seaDepthData'
import { useReduced } from '../../motion/reduced.js'
import Sources from './SeaSources'

export default function SeaDescent({ t, lang }) {
  const reduced = useReduced()
  const rootRef = useRef(null)
  const numRef = useRef(null)
  const darkRef = useRef(null)
  const lightRef = useRef(null)
  const surfRef = useRef(null)
  const markRef = useRef(null)
  const [zone, setZone] = useState(0)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (reduced || !root || typeof IntersectionObserver === 'undefined') return undefined
    let raf = 0
    let live = false
    const paint = () => {
      raf = 0
      const r = root.getBoundingClientRect()
      const vh = window.innerHeight
      const p = r.height > 0 ? Math.min(1, Math.max(0, (vh / 2 - r.top) / r.height)) : 0
      const d = depthAt(p)
      const l = lightAt(d)
      if (numRef.current) numRef.current.textContent = t.meters(fmtMeters(d, lang))
      if (darkRef.current) darkRef.current.style.opacity = (1 - l).toFixed(3)
      if (lightRef.current) lightRef.current.style.opacity = (l * 0.8).toFixed(3)
      if (surfRef.current) surfRef.current.style.transform = `translate3d(0, ${(-p * 480).toFixed(1)}%, 0)`
      if (markRef.current) markRef.current.style.transform = `translate3d(0, ${(p * 100).toFixed(2)}cqh, 0)`
      setZone(zoneIndexAt(d))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === live) return
      live = e.isIntersecting
      setOn(live)
      if (live) {
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onScroll)
        onScroll()
      } else {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onScroll)
      }
    })
    io.observe(root)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduced, t, lang])

  const z = SEA_ZONES[zone]
  const rangeOf = (x) => t.range(fmtMeters(x.from, lang), fmtMeters(x.to, lang))

  return (
    <div ref={rootRef} className="sd-descent" data-testid="sea-descent" data-zone={z.id}>
      <div className="sd-stage" aria-hidden="true">
        <div className="sd-water" />
        <div ref={lightRef} className="sd-rays"><i /><i /><i /><i /></div>
        <svg ref={surfRef} className="sd-surface" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0 60Q75 30 150 60T300 60T450 60T600 60T750 60T900 60T1050 60T1200 60V0H0Z" />
        </svg>
        <div ref={darkRef} className="sd-dark" />
        <div className="sd-hud" dir="ltr">
          <div className="sd-gauge"><i ref={markRef} /></div>
          <p className="sd-hud__box" dir="auto">
            <span>{t.depth}</span>
            <b ref={numRef} className="ui-num" data-testid="sd-depth">{t.meters(fmtMeters(0, lang))}</b>
            <small>{t.zones[z.id].name}</small>
          </p>
        </div>
      </div>
      {/* Zona dəyişəndə bir dəfə elan olunur (sayğacın özü yox) */}
      <p className="ui-sr-only" role="status" aria-live="polite" data-testid="sd-status">{on ? t.zoneNow(t.zones[z.id].name, rangeOf(z)) : ''}</p>
      <ol className="sd-zones" data-testid="sd-zones">
        {SEA_ZONES.map(x => (
          <li key={x.id} className={`sd-zone sd-zone--${x.id}`} data-zone={x.id}>
            <div className="sd-card">
              <h3 className="sd-card__h">{t.zones[x.id].name}</h3>
              <p className="sd-card__range ui-num"><bdi>{rangeOf(x)}</bdi></p>
              <p>{t.zones[x.id].text}</p>
              <Sources items={srcList(x.src)} title={t.sources} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
