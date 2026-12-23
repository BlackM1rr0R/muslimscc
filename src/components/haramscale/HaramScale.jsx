// ═══════════════════════════════════════════════════════
// /haram-scale — interaktiv hissə: yer seçimi, xəritə, idarə düymələri, ölçülər.
// • Prerender və ilk render: hazır yer (Bakı) və sabit ölçü; namaz şəhəri və kafel seçimi mount-dan sonra oxunur.
// • Klaviatura: daşımaq — 4 düymə (50 m), çevirmək — sürgü (oxlar 1°, PageUp/Down 10°), zum düymələri.
// • Status aria-live ilə (boş role="alert" yoxdur). Kafel seçimi bu cihazda yadda qalır (safeStorage, profilə bağlı deyil).
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react'
import OUTLINE from '../../data/haramOutline.json'
import Icon from '../Icon'
import HaramMap, { Z_MIN, Z_MAX } from './HaramMap'
import { HS_PRESETS, HS_DEFAULT } from './haramPresets'
import { fitView, offsetLonLat, ringsBBox, outlineStats, pitchesFor, PITCH_AREA } from '../../utils/haramScale'
import { getPrayerLocation, searchCities } from '../../utils/prayerLocation'
import { safeStorage } from '../../utils/profileCore'
import { fmtNum } from '../../utils/localeFormat'
import { pickUi } from '../../utils/uiText'

const TILES_KEY = 'muslim_cc_haram_tiles'
const HARAM = OUTLINE.shapes.haram.rings
const STATS = outlineStats(HARAM)
const STEP = 50
const INIT_SIZE = { w: 0, h: 0 }

const pitchRound = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)

export default function HaramScale({ t, lang }) {
  const [place, setPlace] = useState({ kind: 'preset', id: HS_DEFAULT.id, lat: HS_DEFAULT.lat, lon: HS_DEFAULT.lon })
  const [anchor, setAnchor] = useState({ lon: HS_DEFAULT.lon, lat: HS_DEFAULT.lat })
  const [view, setView] = useState({ center: { lon: HS_DEFAULT.lon, lat: HS_DEFAULT.lat }, z: 15 })
  const [rot, setRot] = useState(0)
  const [layers, setLayers] = useState({ mataf: true, kaaba: true })
  const [tiles, setTiles] = useState(true)
  const [size, setSize] = useState(INIT_SIZE)
  const [mine, setMine] = useState(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [fitPending, setFitPending] = useState(true)

  const fmt = useCallback((n, opts) => fmtNum(n, lang, opts), [lang])
  const metres = useCallback((m) => t.metres(fmt(Math.round(m))), [t, fmt])

  // Mount: istifadəçinin namaz şəhəri (seçibsə — standart Bakıdırsa hazır Azadlıq meydanı qalır) və kafel seçimi
  useEffect(() => {
    const loc = getPrayerLocation()
    const lat = Number(loc?.lat), lon = Number(loc?.lng)
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      const m = { lat, lon, city: loc.city || {} }
      setMine(m)
      if (!loc.isDefault) {
        setPlace({ kind: 'mine', lat, lon })
        setAnchor({ lat, lon })
        setFitPending(true)
      }
    }
    try { if (safeStorage()?.getItem(TILES_KEY) === '0') setTiles(false) } catch { /* yaddaş bağlıdır */ }
  }, [])

  // Ölçü bilinəndə (və ya yer dəyişəndə) konturu ekrana sığdır
  useEffect(() => {
    if (!fitPending || !size.w || !size.h) return
    setView(fitView(HARAM, anchor, rot, size.w, size.h, { zMin: Z_MIN, zMax: Z_MAX }))
    setFitPending(false)
  }, [fitPending, size, anchor, rot])

  const placeName = (p) => {
    if (p.kind === 'preset') return pickUi(HS_PRESETS.find(x => x.id === p.id)?.label, lang, 'en') || ''
    if (p.kind === 'mine') return mine?.city?.[lang] || mine?.city?.en || ''
    return p.city?.label?.[lang] || p.city?.label?.en || p.city?.id || ''
  }

  const choose = (p) => {
    setPlace(p)
    setAnchor({ lat: p.lat, lon: p.lon })
    setFitPending(true)
    setStatus(t.status(placeName(p)))
  }
  const choosePreset = (x) => choose({ kind: 'preset', id: x.id, lat: x.lat, lon: x.lon })
  const chooseMine = () => mine && choose({ kind: 'mine', lat: mine.lat, lon: mine.lon })
  const chooseCity = (c) => { choose({ kind: 'city', city: c, lat: c.lat, lon: c.lng }); setQ('') }

  const results = useMemo(() => (q.trim().length >= 2 ? searchCities(q).slice(0, 6) : []), [q])

  const move = (dx, dy) => {
    setAnchor(a => offsetLonLat(a, dx, dy))
    setStatus(t.statusMoved)
  }
  const toCentre = () => {
    const b = ringsBBox(HARAM, rot)
    setAnchor(offsetLonLat(view.center, -b.cx, -b.cy))
    setStatus(t.statusMoved)
  }
  const fit = () => setFitPending(true)
  const zoom = (d) => setView(v => ({ ...v, z: Math.max(Z_MIN, Math.min(Z_MAX, v.z + d)) }))
  const setRotation = (d) => setRot(((Math.round(d) % 360) + 360) % 360)
  const toggleTiles = (on) => {
    setTiles(on)
    try { safeStorage()?.setItem(TILES_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
  }
  const onDragEnd = (mode) => {
    if (mode === 'outline') setStatus(t.statusMoved)
    else if (mode === 'handle') setStatus(t.statusRot(rot))
  }
  const onPan = useCallback((c) => setView(v => ({ ...v, center: c })), [])

  const haramArea = OUTLINE.shapes.haram.areaM2
  const matafArea = OUTLINE.shapes.mataf.areaM2
  const hp = pitchRound(pitchesFor(haramArea))
  const mp = pitchRound(pitchesFor(matafArea))
  const ha = (a) => fmt(Math.round(a / 1000) / 10, { maximumFractionDigits: 1 })

  const isOn = (p) => place.kind === p.kind && (p.kind !== 'preset' || place.id === p.id)

  return (
    <div className="hs" data-testid="hs">
      <div className="hs__place ui-card">
        <h3 className="hs__h">{t.placeTitle}</h3>
        <div className="hrt-group" role="group" aria-labelledby="hs-presets-l">
          <span id="hs-presets-l" className="hrt-group__l">{t.presetsLabel}</span>
          <div className="hrt-chips">
            {mine && (
              <button type="button" className="hrt-chip" aria-pressed={isOn({ kind: 'mine' })} onClick={chooseMine} data-testid="hs-mine">
                <Icon name="pin" size={16} /> {t.myCity(placeName({ kind: 'mine' }))}
              </button>
            )}
            {HS_PRESETS.map(x => (
              <button key={x.id} type="button" className="hrt-chip" aria-pressed={isOn({ kind: 'preset', id: x.id })}
                onClick={() => choosePreset(x)} data-testid="hs-preset" data-id={x.id}>{pickUi(x.label, lang, 'en')}</button>
            ))}
          </div>
        </div>
        <div className="hs__search">
          <label htmlFor="hs-q" className="hrt-group__l">{t.searchLabel}</label>
          <input id="hs-q" className="ui-input" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t.searchPh}
            autoComplete="off" data-testid="hs-search" />
          {q.trim().length >= 2 && (
            results.length ? (
              <ul className="hs__results" data-testid="hs-results">
                {results.map(c => (
                  <li key={c.id}>
                    <button type="button" className="hrt-chip" onClick={() => chooseCity(c)} data-testid="hs-result">{c.label?.[lang] || c.label?.en || c.id}</button>
                  </li>
                ))}
              </ul>
            ) : <p className="hs__none">{t.noResults}</p>
          )}
        </div>
      </div>

      <figure className="hs__stage ui-card">
        <HaramMap t={t} center={view.center} z={view.z} anchor={anchor} rot={rot} layers={layers} tiles={tiles}
          size={size} onSize={setSize} onPan={onPan} onAnchor={setAnchor} onRot={setRot} onDragEnd={onDragEnd} fmt={metres} />
        <figcaption className="hrt-cap">{t.how}</figcaption>
      </figure>

      <div className="hs__controls ui-card" role="group" aria-labelledby="hs-ctl-h">
        <h3 id="hs-ctl-h" className="hs__h">{t.controlsTitle}</h3>
        <div className="hs__row">
          <div className="hs__pad" role="group" aria-label={t.moveLabel} dir="ltr">
            <button type="button" className="hs__btn hs__btn--n" onClick={() => move(0, STEP)} aria-label={t.move.n} title={t.move.n} data-testid="hs-move-n"><Icon name="chevronUp" size={20} /></button>
            <button type="button" className="hs__btn hs__btn--w" onClick={() => move(-STEP, 0)} aria-label={t.move.w} title={t.move.w} data-testid="hs-move-w"><Icon name="chevronLeft" size={20} /></button>
            <button type="button" className="hs__btn hs__btn--c" onClick={toCentre} aria-label={t.toCentre} title={t.toCentre} data-testid="hs-centre"><Icon name="target" size={20} /></button>
            <button type="button" className="hs__btn hs__btn--e" onClick={() => move(STEP, 0)} aria-label={t.move.e} title={t.move.e} data-testid="hs-move-e"><Icon name="chevron" size={20} /></button>
            <button type="button" className="hs__btn hs__btn--s" onClick={() => move(0, -STEP)} aria-label={t.move.s} title={t.move.s} data-testid="hs-move-s"><Icon name="chevronDown" size={20} /></button>
          </div>
          <div className="hs__zoom" role="group" aria-label={t.mapTitle}>
            <button type="button" className="hs__btn" onClick={() => zoom(1)} disabled={view.z >= Z_MAX} aria-label={t.zoomIn} title={t.zoomIn} data-testid="hs-zoom-in"><Icon name="plus" size={20} /></button>
            <button type="button" className="hs__btn" onClick={() => zoom(-1)} disabled={view.z <= Z_MIN} aria-label={t.zoomOut} title={t.zoomOut} data-testid="hs-zoom-out"><Icon name="minus" size={20} /></button>
            <button type="button" className="hs__btn" onClick={fit} aria-label={t.fit} title={t.fit} data-testid="hs-fit"><Icon name="ruler" size={20} /></button>
          </div>
        </div>
        <div className="hs__rot">
          <label htmlFor="hs-rot" className="hrt-group__l">{t.rotLabel}: <span data-testid="hs-rot-v">{fmt(rot)}°</span></label>
          <div className="hs__rotrow">
            <input id="hs-rot" type="range" min="0" max="359" step="1" value={rot} onChange={e => setRotation(+e.target.value)}
              aria-valuetext={t.rotValue(fmt(rot))} data-testid="hs-rot" />
            <button type="button" className="hrt-chip" onClick={() => setRotation(0)} disabled={rot === 0} data-testid="hs-rot-reset">{t.rotReset}</button>
          </div>
        </div>
        <fieldset className="hs__layers">
          <legend className="hrt-group__l">{t.layersLabel}</legend>
          <label className="hs__check"><input type="checkbox" checked={layers.mataf} onChange={e => setLayers(l => ({ ...l, mataf: e.target.checked }))} data-testid="hs-layer-mataf" /> {t.layerMataf}</label>
          <label className="hs__check"><input type="checkbox" checked={layers.kaaba} onChange={e => setLayers(l => ({ ...l, kaaba: e.target.checked }))} data-testid="hs-layer-kaaba" /> {t.layerKaaba}</label>
          <label className="hs__check"><input type="checkbox" checked={tiles} onChange={e => toggleTiles(e.target.checked)} data-testid="hs-tiles" /> {t.tiles}</label>
        </fieldset>
        <p className="hs__privacy"><Icon name="shield" size={16} /> <span>{t.privacy}</span></p>
        <p className="ui-sr-only" aria-live="polite" aria-atomic="true" data-testid="hs-status">{status}</p>
      </div>

      <section className="hs__stats" aria-labelledby="hs-stats-h">
        <h3 id="hs-stats-h" className="hs__h">{t.statsTitle}</h3>
        <dl className="hs-stats" data-testid="hs-stats">
          <div className="ui-card hs-stat" data-stat="haram">
            <dt>{t.statHaram}</dt>
            <dd><b>{t.area(fmt(haramArea), ha(haramArea))}</b><span>{t.pitches(fmt(hp), hp)}</span></dd>
          </div>
          <div className="ui-card hs-stat" data-stat="mataf">
            <dt>{t.statMataf}</dt>
            <dd><b>{t.area(fmt(matafArea), ha(matafArea))}</b><span>{t.pitches(fmt(mp), mp)}</span></dd>
          </div>
          <div className="ui-card hs-stat" data-stat="span">
            <dt>{t.statSpan}</dt>
            <dd><b>{metres(STATS.span)}</b></dd>
          </div>
          <div className="ui-card hs-stat" data-stat="far">
            <dt>{t.statFar}</dt>
            <dd><b>{metres(STATS.far)}</b></dd>
          </div>
        </dl>
        <p className="hrt-cap">{t.pitchNote(fmt(PITCH_AREA))}</p>
        <p className="hrt-cap">{t.outlineNote}</p>
        <p className="hrt-cap">{t.kaabaNote}</p>
      </section>
    </div>
  )
}
