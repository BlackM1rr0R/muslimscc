// ═══════════════════════════════════════════════════════
// MuqarnasBuilder — «Müqərnəs qurucusu» (/muqarnas): plan → aşağıdan görünən tağ
//
// • Sol: plan (MuqarnasPlan) + fırça (forma və ya pillə), simmetriya, geri al.
// • Sağ: aşağıdan görünüş (MuqarnasView, canvas), «Bir də qur», baxış bucağı, dönmə, işıq, material.
// • Nümunələr: «Əlhəmra üslubunda», «İsfahan üslubunda», «Sadə pillələr» — sadələşdirilmiş
//   həndəsi rekonstruksiya (səhifədə belə yazılıb), dəqiq surət deyil.
// • Prerender = ilk render: ilkin plan sabitdir (makePreset), localStorage işlənmir.
// • Status (aria-live): yalnız istifadəçinin işə saldığı qurulma elan olunur.
// Hesab: ./muqarnasGeom.js (testlər: tests/unit/muqarnas.test.js)
// ═══════════════════════════════════════════════════════
import { useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import MuqarnasPlan, { ShapeGlyph } from './MuqarnasPlan'
import MuqarnasView from './MuqarnasView'
import { MAX_TIER, PALETTES, PRESETS, SHAPES, applyBrush, buildMesh, makePreset, stats } from './muqarnasGeom'
import { useReduced } from '../../motion/reduced.js'

const PRESET_PAL = { alhambra: 'plaster', isfahan: 'brick', rings: 'white' }
const HISTORY = 40
const TIERS = Array.from({ length: MAX_TIER }, (_, k) => k + 1)

export default function MuqarnasBuilder({ t }) {
  const reduced = useReduced()
  const [cells, setCells] = useState(() => makePreset('alhambra'))
  const [hist, setHist] = useState([])
  const [preset, setPreset] = useState('alhambra')
  const lastPreset = useRef(preset)
  if (preset) lastPreset.current = preset
  const shownPreset = preset || lastPreset.current
  const [kind, setKind] = useState('shape')
  const [shape, setShape] = useState('rh')
  const [tier, setTier] = useState(3)
  const [sym, setSym] = useState(true)
  const [palette, setPalette] = useState('plaster')
  const [view, setView] = useState({ tilt: 24, rot: 0, light: 135 })
  const [playKey, setPlayKey] = useState(0)
  const [status, setStatus] = useState('')

  const mesh = useMemo(() => buildMesh(cells), [cells])
  const st = useMemo(() => stats(cells), [cells])

  // Siçanla bir sürüşdürmə = bir «geri al» addımı (first — sürüşdürmənin ilk xanası)
  const cellsRef = useRef(cells)
  cellsRef.current = cells
  const pushed = useRef(false)

  const commit = (next, pushHist = true) => {
    if (pushHist) setHist((h) => [...h.slice(-(HISTORY - 1)), cellsRef.current])
    cellsRef.current = next
    setCells(next)
    setPreset(null)
  }
  const onApply = (i, j, drag = false, first = false) => {
    const brush = kind === 'tier' ? { kind: 'tier', t: tier } : { kind: 'shape', s: shape }
    if (first) pushed.current = false
    const next = applyBrush(cellsRef.current, i, j, brush, sym, !drag)
    if (next === cellsRef.current) return
    commit(next, !drag || !pushed.current)
    if (drag) pushed.current = true
  }
  const undo = () => {
    if (!hist.length) return
    const prev = hist[hist.length - 1]
    setHist(hist.slice(0, -1))
    cellsRef.current = prev
    setCells(prev)
    setPreset(null)
  }
  const loadPreset = (name) => {
    setHist((h) => [...h.slice(-(HISTORY - 1)), cellsRef.current])
    const next = makePreset(name)
    cellsRef.current = next
    setCells(next)
    setPreset(name)
    setPalette(PRESET_PAL[name])
    setStatus(reduced ? '' : t.building)
    setPlayKey((k) => k + 1)
  }
  const rebuild = () => {
    setStatus(reduced ? '' : t.building)
    setPlayKey((k) => k + 1)
  }
  const onDone = (announce) => { if (announce) setStatus(t.built) }
  const onRotate = (d) => setView((v) => ({ ...v, rot: Math.round((((v.rot + d + 180) % 360) + 360) % 360 - 180) }))
  const setV = (key) => (e) => setView((v) => ({ ...v, [key]: Number(e.target.value) }))

  const cellsTxt = t.cellsN(st.cells)
  const tiersTxt = t.tiersN(st.tiers)

  return (
    <div className="ui-card mq" data-testid="muqarnas">
      <div className="mq__top">
        <div className="mq__presets" role="group" aria-label={t.presets}>
          <span className="mq__lbl">{t.presets}</span>
          <div className="mq__chips">
            {PRESETS.map((p) => (
              <button key={p} type="button" className="mq-chip" aria-pressed={preset === p}
                onClick={() => loadPreset(p)} data-testid={`mq-preset-${p}`}>{t.preset[p]}</button>
            ))}
          </div>
        </div>
        {/* Plan dəyişəndə nümunənin təsviri yox olmur (solğun qalır) — yuxarıdakı hündürlük dəyişməsin, boyanan şəbəkə yerindən oynamasın */}
        {shownPreset && <p className={`mq__pdesc${preset ? '' : ' is-stale'}`} data-testid="mq-preset-desc">{t.presetDesc[shownPreset]}</p>}
        <p className="mq__note"><Icon name="info" size={16} /> <span>{t.styleNote}</span></p>
      </div>

      <div className="mq__grid">
        <section className="mq__box" aria-labelledby="mq-plan-h">
          <h2 id="mq-plan-h" className="mq__h">{t.planTitle}</h2>
          <p className="mq__help">{t.planHelp}</p>

          <div className="mq__tools">
            <div className="mq__row">
              <span className="mq__lbl" id="mq-brush-l">{t.brush}</span>
              <div className="ui-segmented mq__seg" role="group" aria-labelledby="mq-brush-l">
                <button type="button" aria-pressed={kind === 'shape'} onClick={() => setKind('shape')} data-testid="mq-brush-shape">{t.brushShape}</button>
                <button type="button" aria-pressed={kind === 'tier'} onClick={() => setKind('tier')} data-testid="mq-brush-tier">{t.brushTier}</button>
              </div>
            </div>
            {kind === 'shape' ? (
              <div className="mq__chips" role="group" aria-label={t.brushShape}>
                {SHAPES.map((s) => (
                  <button key={s} type="button" className="mq-chip mq-chip--shape" aria-pressed={shape === s}
                    onClick={() => setShape(s)} data-testid={`mq-shape-${s}`}>
                    <ShapeGlyph s={s} /> {t.shape[s]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mq__chips" role="group" aria-label={t.brushTier}>
                {TIERS.map((n) => (
                  <button key={n} type="button" className={`mq-chip mq-chip--tier mq-tier-${n}`} aria-pressed={tier === n}
                    onClick={() => setTier(n)} data-testid={`mq-tier-${n}`}>
                    <i className="mq-swatch" aria-hidden="true" /> {t.tierN(n)}
                  </button>
                ))}
              </div>
            )}
            {kind === 'shape' && shape === 'half' && <p className="mq__help mq__help--sm">{t.halfHint}</p>}
          </div>

          <MuqarnasPlan cells={cells} onApply={onApply} label={t.gridLabel} cellLabel={t.cellLabel} shapeName={t.shape} />

          <div className="mq__row mq__row--end">
            <label className="ui-check mq-check">
              <input type="checkbox" checked={sym} onChange={(e) => setSym(e.target.checked)} data-testid="mq-sym" />
              <span>{t.sym}</span>
            </label>
            <button type="button" className="ui-btn ui-btn--ghost" onClick={undo} disabled={!hist.length} data-testid="mq-undo">
              {t.undo}
            </button>
          </div>
        </section>

        <section className="mq__box" aria-labelledby="mq-view-h">
          <div className="mq__vh">
            <h2 id="mq-view-h" className="mq__h">{t.viewTitle}</h2>
            <p className="mq__stats ui-num" data-testid="mq-stats" data-cells={st.cells} data-tiers={st.tiers}>{cellsTxt} · {tiersTxt}</p>
          </div>
          <MuqarnasView mesh={mesh} view={view} palette={palette} playKey={playKey} reduced={reduced}
            label={`${t.viewLabel}: ${cellsTxt}, ${tiersTxt}`} onRotate={onRotate} onDone={onDone} />
          <div className="mq__row">
            <button type="button" className="ui-btn ui-btn--primary" onClick={rebuild} data-testid="mq-rebuild">
              <Icon name="play" size={16} /> {t.rebuild}
            </button>
            <p className="mq__status" aria-live="polite" data-testid="mq-status">{status}</p>
          </div>
          <p className="mq__help mq__help--sm">{t.dragHint}</p>

          <div className="mq__fields">
            <label className="mq-field">
              <span>{t.tilt}<b className="ui-num">{t.deg(view.tilt)}</b></span>
              <input type="range" min="0" max="40" step="1" value={view.tilt} onChange={setV('tilt')} data-testid="mq-tilt" />
            </label>
            <label className="mq-field">
              <span>{t.rotate}<b className="ui-num">{t.deg(view.rot)}</b></span>
              <input type="range" min="-180" max="180" step="1" value={view.rot} onChange={setV('rot')} data-testid="mq-rot" />
            </label>
            <label className="mq-field">
              <span>{t.light}<b className="ui-num">{t.deg(view.light)}</b></span>
              <input type="range" min="0" max="359" step="1" value={view.light} onChange={setV('light')} data-testid="mq-light" />
            </label>
          </div>

          <div className="mq__row">
            <span className="mq__lbl" id="mq-pal-l">{t.material}</span>
            <div className="ui-segmented mq__seg mq__seg--wrap" role="group" aria-labelledby="mq-pal-l">
              {PALETTES.map((p) => (
                <button key={p} type="button" aria-pressed={palette === p} onClick={() => setPalette(p)} data-testid={`mq-pal-${p}`}>{t.pal[p]}</button>
              ))}
            </div>
          </div>
          <p className="mq__help mq__help--sm">{t.model}</p>
        </section>
      </div>
    </div>
  )
}
