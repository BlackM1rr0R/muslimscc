// ═══════════════════════════════════════════════════════
// /square-kufic — kvadrat kufi şəbəkə redaktoru.
// • Şəkil: tək SVG (xana = 1 vahid; kaşılar sətir «run»-ları ilə — 625 xanada da yüngül). SVG aria-hidden;
//   idarə — fokuslanan sahə (oxlar xananı seçir, Boşluq/Enter dəyişir) + aria-live status (xana və say).
// • Barmaq/siçan: pointerdown → ilk xananın əksinə rəngləyir (alət «kaşı»/«kərpic»), sürükləmə boyu davam edir.
//   Simmetriya açıqdırsa hər xana dörd dönmə mövqeyində birlikdə rənglənir.
// • Hazır nümunələr (kufiGrid.PRESETS) sxematik bərpadır — UI-də qeyd var. Şəbəkə kiçikdirsə böyüdülür.
// • İxrac: SVG (toSVG sətri) və PNG (canvas, 40 px/xana) — yalnız brauzerdə; şəbəkəyə sorğu yoxdur, saxlanmır.
// • Prerender = ilk render: 15 × 15, «Allah» nümunəsi, firuzəyi.
// ═══════════════════════════════════════════════════════
import { useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { saveBlob } from '../../utils/quoteCard'
import { KALIMA_FULL } from '../tawheed/tawheedData'
import {
  SIZES, DEFAULT_SIZE, PRESETS, PRESET_IDS, PALETTES, PALETTE_IDS, minSizeFor, placePreset, paint, rotate90, make4,
  invert, resize, emptyGrid, countFilled, isRot4, runs, toSVG,
} from './kufiGrid'

const UNDO_MAX = 60
const presetText = (id) => (id === 'shahada' ? KALIMA_FULL : PRESETS[id].text)

export default function KufiEditor({ t }) {
  const [n, setN] = useState(DEFAULT_SIZE)
  const [grid, setGrid] = useState(() => placePreset('allah', DEFAULT_SIZE))
  const [tool, setTool] = useState('tile')
  const [sym, setSym] = useState(false)
  const [pal, setPal] = useState('turquoise')
  const [preset, setPreset] = useState('allah')
  const [cur, setCur] = useState([Math.floor(DEFAULT_SIZE / 2), Math.floor(DEFAULT_SIZE / 2)])
  const [msg, setMsg] = useState('')
  const [canUndo, setCanUndo] = useState(false)
  const undo = useRef([])
  const stroke = useRef(null)
  const svg = useRef(null)

  const filled = countFilled(grid)
  const symmetric = useMemo(() => isRot4(grid, n), [grid, n])
  const tileRuns = useMemo(() => runs(grid, n), [grid, n])
  const [brick, mortar, tile] = PALETTES[pal]

  const pushUndo = () => {
    undo.current.push({ grid, n })
    if (undo.current.length > UNDO_MAX) undo.current.shift()
    setCanUndo(true)
  }
  const apply = (g, m = n, note = '') => { setGrid(g); if (m !== n) setN(m); setMsg(note) }
  const doUndo = () => {
    const prev = undo.current.pop()
    if (!prev) return
    setGrid(prev.grid); setN(prev.n); setPreset(null); setMsg('')
    setCanUndo(undo.current.length > 0)
  }

  // Barmaq / siçan
  const cellAt = (e) => {
    const r = svg.current.getBoundingClientRect()
    const c = Math.floor(((e.clientX - r.left) / r.width) * n)
    const rr = Math.floor(((e.clientY - r.top) / r.height) * n)
    return c >= 0 && rr >= 0 && c < n && rr < n ? [rr, c] : null
  }
  const onDown = (e) => {
    const cell = cellAt(e)
    if (!cell) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pushUndo()
    const val = tool === 'tile' ? 1 : 0
    stroke.current = { val, last: `${cell[0]},${cell[1]}` }
    setCur(cell); setPreset(null)
    setGrid(g => paint(g, n, cell[0], cell[1], val, sym ? 'rot4' : 'none'))
  }
  const onMove = (e) => {
    if (!stroke.current) return
    const cell = cellAt(e)
    if (!cell) return
    const key = `${cell[0]},${cell[1]}`
    if (key === stroke.current.last) return
    stroke.current.last = key
    const { val } = stroke.current
    setGrid(g => paint(g, n, cell[0], cell[1], val, sym ? 'rot4' : 'none'))
  }
  const onUp = () => { stroke.current = null }

  // Klaviatura
  const onKey = (e) => {
    const [r, c] = cur
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    if (moves[e.key]) {
      e.preventDefault()
      const nr = Math.max(0, Math.min(n - 1, r + moves[e.key][0])), nc = Math.max(0, Math.min(n - 1, c + moves[e.key][1]))
      setCur([nr, nc])
      setMsg(t.cellStatus(nr + 1, nc + 1, grid[nr * n + nc] === 1))
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      pushUndo()
      const val = grid[r * n + c] ? 0 : 1
      const g = paint(grid, n, r, c, val, sym ? 'rot4' : 'none')
      setGrid(g); setPreset(null)
      setMsg(t.cellStatus(r + 1, c + 1, val === 1))
    }
  }

  const loadPreset = (id) => {
    pushUndo()
    const m = Math.max(n, minSizeFor(id))
    const g = placePreset(id, m)
    setPreset(id)
    apply(g, m, m !== n ? t.resized(t.presets[id], m) : t.loaded(t.presets[id]))
  }
  const changeSize = (m) => {
    if (m === n) return
    pushUndo()
    setPreset(null)
    apply(resize(grid, n, m), m)
    setCur(([r, c]) => [Math.min(r, m - 1), Math.min(c, m - 1)])
  }
  const act = (fn) => { pushUndo(); setPreset(null); apply(fn(grid)) }

  // İxrac (yalnız brauzerdə)
  const fileBase = 'square-kufic-muslims-cc'
  const downloadSVG = () => {
    saveBlob(new Blob([toSVG(grid, n, pal)], { type: 'image/svg+xml' }), `${fileBase}.svg`)
    setMsg(t.saved)
  }
  const downloadPNG = () => {
    const cell = 40, S = n * cell
    const c = document.createElement('canvas')
    c.width = S; c.height = S
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = brick; ctx.fillRect(0, 0, S, S)
    ctx.fillStyle = tile
    for (const [r, c0, len] of tileRuns) ctx.fillRect(c0 * cell, r * cell, len * cell, cell)
    ctx.strokeStyle = mortar; ctx.lineWidth = 4
    ctx.beginPath()
    for (let i = 0; i <= n; i++) { ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, S); ctx.moveTo(0, i * cell); ctx.lineTo(S, i * cell) }
    ctx.stroke()
    c.toBlob(b => { if (b) { saveBlob(b, `${fileBase}.png`); setMsg(t.saved) } }, 'image/png')
  }

  // Hörgü xətləri (statik, n-dən asılı)
  const mortarPath = useMemo(() => {
    let d = ''
    for (let i = 1; i < n; i++) d += `M${i} 0V${n}M0 ${i}H${n}`
    return d
  }, [n])
  const patId = `kf-wall-${n}`

  return (
    <div className="kf-editor" data-testid="kf-editor" data-size={n} data-preset={preset || ''} data-sym={symmetric ? '1' : '0'}>
      <div className="kf-grid">
        <figure className="ui-card kf-stage">
          <div className="kf-canvas" tabIndex={0} role="group" aria-label={t.canvasLabel(n, t.tiles(filled))}
            onKeyDown={onKey} data-testid="kf-canvas" style={{ '--kf-mortar': mortar }}>
            <svg ref={svg} viewBox={`0 0 ${n} ${n}`} className="kf-svg" aria-hidden="true" focusable="false"
              shapeRendering="crispEdges" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              data-testid="kf-svg">
              <rect width={n} height={n} fill={brick} />
              <g fill={tile} className="kf-tiles">
                {tileRuns.map(([r, c, len]) => <rect key={`${r}-${c}`} x={c} y={r} width={len} height="1" />)}
              </g>
              <path d={mortarPath} className="kf-mortar" stroke={mortar} />
              <rect x={cur[1] + 0.06} y={cur[0] + 0.06} width="0.88" height="0.88" className="kf-cursor" />
            </svg>
          </div>
          <figcaption className="kf-cap">
            <span className="ui-num" data-testid="kf-count">{t.tiles(filled)}</span>
            <span data-testid="kf-symstate">{symmetric ? t.symYes : t.symNo}</span>
          </figcaption>
          <p className="kf-status" aria-live="polite" data-testid="kf-status">{msg}</p>
        </figure>

        <div className="ui-card kf-panel">
          <fieldset className="kf-chips">
            <legend>{t.presetsLabel}</legend>
            {PRESET_IDS.map(id => (
              <button key={id} type="button" className="kf-chip" aria-pressed={preset === id} onClick={() => loadPreset(id)}
                data-testid="kf-preset" data-preset={id}>
                <span className="kf-chip__ar" lang="ar" dir="rtl">{presetText(id)}</span>
                <span>{t.presets[id]}</span>
              </button>
            ))}
          </fieldset>
          <p className="kf-note" data-testid="kf-schematic"><Icon name="info" size={16} /> {t.schematic}</p>

          <div className="kf-row">
            <label className="kf-field">
              <span>{t.sizeLabel}</span>
              <select value={n} onChange={(e) => changeSize(Number(e.target.value))} data-testid="kf-size">
                {SIZES.map(s => <option key={s} value={s}>{t.sizeOpt(s)}</option>)}
              </select>
            </label>
          </div>

          <fieldset className="kf-chips">
            <legend>{t.toolLabel}</legend>
            {['tile', 'brick'].map(id => (
              <button key={id} type="button" className="kf-chip" aria-pressed={tool === id} onClick={() => setTool(id)}
                data-testid="kf-tool" data-tool={id}>
                <i className={`kf-swatch kf-swatch--${id}`} style={{ background: id === 'tile' ? tile : brick }} aria-hidden="true" />
                {t.tools[id]}
              </button>
            ))}
          </fieldset>

          <fieldset className="kf-chips">
            <legend>{t.symLabel}</legend>
            <button type="button" className="kf-chip" aria-pressed={sym} onClick={() => setSym(s => !s)} data-testid="kf-sym">
              <Icon name="refresh" size={16} /> {t.symOn}
            </button>
          </fieldset>

          <fieldset className="kf-chips">
            <legend>{t.actionsLabel}</legend>
            <button type="button" className="kf-chip" onClick={() => act(g => rotate90(g, n))} data-testid="kf-rotate">{t.rotate}</button>
            <button type="button" className="kf-chip" onClick={() => act(g => make4(g, n))} data-testid="kf-make4">{t.make4}</button>
            <button type="button" className="kf-chip" onClick={() => act(invert)} data-testid="kf-invert">{t.invert}</button>
            <button type="button" className="kf-chip" onClick={() => act(() => emptyGrid(n))} data-testid="kf-clear"><Icon name="trash" size={16} /> {t.clear}</button>
            <button type="button" className="kf-chip" onClick={doUndo} aria-disabled={!canUndo} data-testid="kf-undo">
              <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.undo}
            </button>
          </fieldset>

          <fieldset className="kf-chips">
            <legend>{t.paletteLabel}</legend>
            {PALETTE_IDS.map(id => (
              <button key={id} type="button" className="kf-chip" aria-pressed={pal === id} onClick={() => setPal(id)}
                data-testid="kf-palette" data-palette={id}>
                <i className="kf-swatch" style={{ background: PALETTES[id][2], borderColor: PALETTES[id][0] }} aria-hidden="true" />
                {t.palettes[id]}
              </button>
            ))}
          </fieldset>

          <fieldset className="kf-chips">
            <legend>{t.exportLabel}</legend>
            <button type="button" className="ui-btn ui-btn--primary kf-btn" onClick={downloadSVG} data-testid="kf-svgdl"><Icon name="download" size={16} /> {t.svg}</button>
            <button type="button" className="ui-btn ui-btn--secondary kf-btn" onClick={downloadPNG} data-testid="kf-pngdl"><Icon name="image" size={16} /> {t.png}</button>
          </fieldset>
        </div>
      </div>

      <figure className="kf-wall" aria-hidden="true">
        <figcaption>{t.wallTitle}</figcaption>
        <svg viewBox={`0 0 ${n * 3} ${n}`} className="kf-wall__svg" shapeRendering="crispEdges">
          <defs>
            <pattern id={patId} width={n} height={n} patternUnits="userSpaceOnUse">
              <rect width={n} height={n} fill={brick} />
              <g fill={tile}>{tileRuns.map(([r, c, len]) => <rect key={`${r}-${c}`} x={c} y={r} width={len} height="1" />)}</g>
              <path d={mortarPath + `M0 0H${n}M0 0V${n}`} stroke={mortar} strokeWidth="0.12" fill="none" />
            </pattern>
          </defs>
          <rect width={n * 3} height={n} fill={`url(#${patId})`} />
        </svg>
      </figure>
    </div>
  )
}
