// ═══════════════════════════════════════════════════════
// SealMake — /seal → «Əl ilə düzəldin»: möhürdən 3D çap (STL), lazer (SVG) və tikmə sxemi (PNG / çap)
//
//   <SealMake params={sealParams(name)} lang="az" />   (SealPage tənbəl yükləyir, yalnız mount-dan sonra)
//
// • Hesab — utils/sealMake.js (STL, lazer SVG) və utils/sealStitch.js (sxem); hamısı brauzerdə, heç nə göndərilmir.
// • Tikmə sxemi canvas-da çəkilir (xana rəngi + simvol, 10-luq qalın xətlər, mərkəz işarələri); əfsanə — HTML cədvəl
//   (ekran oxuyucu üçün də). PNG-də əfsanə şəklin altına çəkilir. Çap: yalnız sxem vərəqi (html.sm-printing).
// • Ad dəyişəndə sxem 400 ms sonra yenilənir (yazarkən hər hərfdə hesablanmasın).
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { saveBlob, preopenWindow } from '../../utils/quoteCard'
import { sealStl, laserSvg, DIAMETERS, MAKE_DEFAULTS } from '../../utils/sealMake'
import { sealStitch, girihStitch, STITCH_SIZES, finishedCm } from '../../utils/sealStitch'
import { MAKE_T, THREAD_NAMES } from './makeText'
import '../../styles/SealMake.css'

const lumOf = (hex) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const inkFor = (hex) => (lumOf(hex) > 0.22 ? '#000000' : '#ffffff')

// Simvol (canvas) — r: yarım ölçü
function drawSymbol(ctx, kind, cx, cy, r, ink) {
  ctx.save()
  ctx.fillStyle = ink; ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1, r * 0.28)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath()
  if (kind === 'dot') { ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.fill() }
  else if (kind === 'ring') { ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke() }
  else if (kind === 'square') { ctx.rect(cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2); ctx.stroke() }
  else if (kind === 'triangle') { ctx.moveTo(cx, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.55); ctx.lineTo(cx - r * 0.7, cy + r * 0.55); ctx.closePath(); ctx.fill() }
  else if (kind === 'cross') { ctx.moveTo(cx - r * 0.6, cy - r * 0.6); ctx.lineTo(cx + r * 0.6, cy + r * 0.6); ctx.moveTo(cx + r * 0.6, cy - r * 0.6); ctx.lineTo(cx - r * 0.6, cy + r * 0.6); ctx.stroke() }
  else if (kind === 'diamond') { ctx.moveTo(cx, cy - r * 0.72); ctx.lineTo(cx + r * 0.72, cy); ctx.lineTo(cx, cy + r * 0.72); ctx.lineTo(cx - r * 0.72, cy); ctx.closePath(); ctx.stroke() }
  ctx.restore()
}

/** Sxemi (x, y) nöqtəsindən çək: xanalar, simvollar, xətlər, 10-luq nömrələr, mərkəz oxları. Qaytarır: ölçü */
function drawChart(ctx, chart, x0, y0, cell) {
  const { n, cells, colors } = chart
  const pad = Math.round(cell * 1.6)
  const size = n * cell
  const ox = x0 + pad, oy = y0 + pad
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x0, y0, size + 2 * pad, size + 2 * pad)
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v = cells[j * n + i]
      if (!v) continue
      const c = colors[v - 1]
      ctx.fillStyle = c.hex
      ctx.fillRect(ox + i * cell, oy + j * cell, cell, cell)
      drawSymbol(ctx, c.symbol, ox + (i + 0.5) * cell, oy + (j + 0.5) * cell, cell * 0.42, inkFor(c.hex))
    }
  }
  for (let k = 0; k <= n; k++) {
    const bold = k % 10 === 0 || k === n
    // 10-luq xətlər qırmızımtıl — həm açıq, həm tünd xanaların üstündə görünür
    ctx.strokeStyle = bold ? 'rgba(179,38,30,.85)' : 'rgba(0,0,0,.2)'
    ctx.lineWidth = bold ? Math.max(1.5, cell / 9) : 1
    ctx.beginPath()
    ctx.moveTo(ox + k * cell, oy); ctx.lineTo(ox + k * cell, oy + size)
    ctx.moveTo(ox, oy + k * cell); ctx.lineTo(ox + size, oy + k * cell)
    ctx.stroke()
  }
  // 10-luq nömrələr (yuxarı və sol) və mərkəz oxları (dörd tərəfdə)
  ctx.fillStyle = '#333333'
  ctx.font = `600 ${Math.max(9, Math.round(cell * 0.62))}px system-ui, sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (let k = 10; k < n; k += 10) {
    if (k === n / 2) continue                       // ortanı ox göstərir
    ctx.fillText(String(k), ox + k * cell, oy - pad * 0.45)
    ctx.fillText(String(k), ox - pad * 0.5, oy + k * cell)
  }
  const mid = (n / 2) * cell, a = pad * 0.28
  ctx.fillStyle = '#b3261e'
  for (const [px, py, dx, dy] of [[ox + mid, oy - 2, 0, -1], [ox + mid, oy + size + 2, 0, 1], [ox - 2, oy + mid, -1, 0], [ox + size + 2, oy + mid, 1, 0]]) {
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px + dx * a * 1.6 - dy * a, py + dy * a * 1.6 - dx * a)
    ctx.lineTo(px + dx * a * 1.6 + dy * a, py + dy * a * 1.6 + dx * a)
    ctx.closePath(); ctx.fill()
  }
  return size + 2 * pad
}

const cellFor = (n) => (n <= 40 ? 18 : n <= 60 ? 13 : 10)
const fmtCm = (v, lang) => (['az', 'ru', 'tr'].includes(lang) ? String(v).replace('.', ',') : String(v))

function SymbolIcon({ kind, hex }) {
  const ink = inkFor(hex)
  const sw = 2
  return (
    <svg className="sm-sym" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true" focusable="false">
      <rect x="0.5" y="0.5" width="19" height="19" rx="3" fill={hex} stroke="rgba(0,0,0,.35)" />
      {kind === 'dot' && <circle cx="10" cy="10" r="4" fill={ink} />}
      {kind === 'ring' && <circle cx="10" cy="10" r="5" fill="none" stroke={ink} strokeWidth={sw} />}
      {kind === 'square' && <rect x="5" y="5" width="10" height="10" fill="none" stroke={ink} strokeWidth={sw} />}
      {kind === 'triangle' && <path d="M10 4L16 15H4Z" fill={ink} />}
      {kind === 'cross' && <path d="M5 5L15 15M15 5L5 15" stroke={ink} strokeWidth={sw} strokeLinecap="round" />}
      {kind === 'diamond' && <path d="M10 4L16 10L10 16L4 10Z" fill="none" stroke={ink} strokeWidth={sw} />}
    </svg>
  )
}

export default function SealMake({ params, lang = 'az' }) {
  const t = pickUi(MAKE_T, lang, 'en')
  const names = pickUi(THREAD_NAMES, lang, 'en')
  const [diameter, setDiameter] = useState(MAKE_DEFAULTS.diameter)
  const [keyring, setKeyring] = useState(false)
  const [fabStatus, setFabStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [src, setSrc] = useState('seal')
  const [n, setN] = useState(60)
  const [chartParams, setChartParams] = useState(params)
  const [stStatus, setStStatus] = useState('')
  const canvas = useRef(null)

  // Ad yazılarkən sxem hər hərfdə yenidən hesablanmasın
  useEffect(() => {
    const id = setTimeout(() => setChartParams(params), 400)
    return () => clearTimeout(id)
  }, [params])

  const chart = useMemo(() => (src === 'girih' ? girihStitch(chartParams, n) : sealStitch(chartParams, n)), [chartParams, n, src])
  const total = chart.colors.reduce((s, c) => s + c.count, 0)
  const cm = fmtCm(finishedCm(n), lang)

  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext?.('2d')
    if (!ctx) return
    const cell = cellFor(n), dpr = Math.min(2, window.devicePixelRatio || 1)
    const size = n * cell + 2 * Math.round(cell * 1.6)
    cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawChart(ctx, chart, 0, 0, cell)
  }, [chart, n])

  const download = (kind) => {
    if (busy) return
    setBusy(true); setFabStatus(t.preparing)
    const win = preopenWindow()
    // Bir kadr gözlə — «hazırlanır» yazısı görünsün (STL ~0.3 s)
    setTimeout(() => {
      try {
        if (kind === 'stl') {
          const { buffer } = sealStl(params, { diameter, keyring })
          saveBlob(new Blob([buffer], { type: 'model/stl' }), `muslims-cc-seal-${diameter}mm.stl`, win)
        } else {
          const svg = laserSvg(params, { diameter, keyring })
          saveBlob(new Blob([svg], { type: 'image/svg+xml' }), `muslims-cc-seal-laser-${diameter}mm.svg`, win)
        }
        setFabStatus(t.saved)
      } catch {
        win?.close()
        setFabStatus(t.failed)
      } finally { setBusy(false) }
    }, 30)
  }

  const downloadPng = () => {
    const win = preopenWindow()
    try {
      const cell = cellFor(n) + 2
      const chartSize = n * cell + 2 * Math.round(cell * 1.6)
      const rowH = 40, head = 96
      const W = Math.max(chartSize, 640)
      const H = chartSize + head + chart.colors.length * rowH + 70
      const cv = document.createElement('canvas')
      cv.width = W; cv.height = H
      const ctx = cv.getContext('2d')
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)
      drawChart(ctx, chart, Math.round((W - chartSize) / 2), 0, cell)
      const rtl = lang === 'ar'
      ctx.direction = rtl ? 'rtl' : 'ltr'
      ctx.textAlign = rtl ? 'right' : 'left'
      ctx.textBaseline = 'middle'
      const xs = rtl ? W - 24 : 24
      let y = chartSize + 28
      ctx.fillStyle = '#111111'
      ctx.font = '700 20px system-ui, sans-serif'
      ctx.fillText(`${t.stTitle} · ${t.grid(n)}`, xs, y)
      y += 28
      ctx.font = '500 15px system-ui, sans-serif'
      ctx.fillText(t.finished(cm), xs, y)
      y += 26
      ctx.fillText(t.blank, xs, y)
      y += 18
      for (const c of chart.colors) {
        y += rowH
        const bx = rtl ? W - 24 - 28 : 24
        ctx.fillStyle = c.hex; ctx.fillRect(bx, y - 14, 28, 28)
        ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, y - 13.5, 27, 27)
        drawSymbol(ctx, c.symbol, bx + 14, y, 12, inkFor(c.hex))
        ctx.fillStyle = '#111111'
        ctx.font = '600 16px system-ui, sans-serif'
        ctx.fillText(`${names[c.ref] || c.ref} — ${c.count}`, rtl ? bx - 14 : bx + 42, y)
      }
      ctx.font = '500 13px system-ui, sans-serif'
      ctx.fillStyle = '#555555'
      ctx.fillText(`${t.total(total)} · muslims.cc`, xs, H - 24)
      cv.toBlob((blob) => {
        if (!blob) { win?.close(); setStStatus(t.failed); return }
        saveBlob(blob, `muslims-cc-cross-stitch-${src}-${n}.png`, win)
        setStStatus(t.chartSaved)
      }, 'image/png')
    } catch {
      win?.close()
      setStStatus(t.failed)
    }
  }

  const print = () => {
    const root = document.documentElement
    root.classList.add('sm-printing')
    const off = () => { root.classList.remove('sm-printing'); window.removeEventListener('afterprint', off) }
    window.addEventListener('afterprint', off)
    try { window.print() } finally { setTimeout(off, 1500) }
  }

  return (
    <div className="sm" data-testid="seal-make">
      <div className="ui-card sm__card" data-testid="seal-fab">
        <h3 className="ui-title ui-title--sm sm__h"><Icon name="cube" size={20} /> {t.fabTitle}</h3>
        <fieldset className="seal__field">
          <legend>{t.size}</legend>
          <div className="ui-segmented seal__seg" role="radiogroup" aria-label={t.size}>
            {DIAMETERS.map(d => (
              <button key={d} type="button" role="radio" aria-checked={diameter === d} className={diameter === d ? 'is-on' : ''}
                onClick={() => setDiameter(d)} data-testid={`seal-dia-${d}`}><span className="ui-num">{t.mm(d)}</span></button>
            ))}
          </div>
        </fieldset>
        <label className="sm__check">
          <input type="checkbox" checked={keyring} onChange={(e) => setKeyring(e.target.checked)} data-testid="seal-keyring" />
          <span>{t.keyring}</span>
        </label>
        <p className="sm__dims ui-num">{t.dims(diameter)}</p>
        <div className="seal__btns">
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => download('stl')} disabled={busy} data-testid="seal-stl">
            <Icon name="download" className="ui-btn__icon" /> {t.stl}
          </button>
          <button type="button" className="ui-btn ui-btn--secondary" onClick={() => download('laser')} disabled={busy} data-testid="seal-laser">
            <Icon name="download" className="ui-btn__icon" /> {t.laser}
          </button>
        </div>
        <p className="seal__status" role="status" data-testid="seal-fab-status">{fabStatus}</p>
        <p className="seal__note"><Icon name="info" size={16} /> <span>{t.stlNote}</span></p>
        <p className="seal__note"><Icon name="info" size={16} /> <span>{t.laserNote}</span></p>
      </div>

      <div className="ui-card sm__card sm__card--stitch" data-testid="seal-stitch">
        <h3 className="ui-title ui-title--sm sm__h"><Icon name="crossStitch" size={20} /> {t.stTitle}</h3>
        <p className="sm__lead">{t.stLead}</p>
        <div className="sm__opts">
          <fieldset className="seal__field">
            <legend>{t.source}</legend>
            <div className="ui-segmented seal__seg" role="radiogroup" aria-label={t.source}>
              {[['seal', t.srcSeal], ['girih', t.srcGirih]].map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={src === k} className={src === k ? 'is-on' : ''}
                  onClick={() => setSrc(k)} data-testid={`seal-st-src-${k}`}>{label}</button>
              ))}
            </div>
          </fieldset>
          <fieldset className="seal__field">
            <legend>{t.stitches}</legend>
            <div className="ui-segmented seal__seg" role="radiogroup" aria-label={t.stitches}>
              {STITCH_SIZES.map(k => (
                <button key={k} type="button" role="radio" aria-checked={n === k} className={n === k ? 'is-on' : ''}
                  onClick={() => setN(k)} data-testid={`seal-st-n-${k}`}><span className="ui-num">{t.grid(k)}</span></button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="sm-sheet" data-testid="seal-stitch-sheet">
          <h4 className="sm-sheet__title">{t.stTitle} · <span className="ui-num">{t.grid(n)}</span></h4>
          <canvas ref={canvas} className="sm-sheet__cv" role="img" aria-label={t.chartLabel(n, chart.colors.length)}
            data-testid="seal-stitch-canvas" data-n={n} data-colors={chart.colors.length} />
          <p className="sm-sheet__size ui-num" data-testid="seal-stitch-size">{t.finished(cm)}</p>
          <table className="sm-legend" data-testid="seal-stitch-legend">
            <caption>{t.legend}</caption>
            <thead><tr><th scope="col">{t.colSymbol}</th><th scope="col">{t.colThread}</th><th scope="col">{t.colCount}</th></tr></thead>
            <tbody>
              {chart.colors.map(c => (
                <tr key={c.hex} data-symbol={c.symbol}>
                  <td><SymbolIcon kind={c.symbol} hex={c.hex} /></td>
                  <td>{names[c.ref] || c.ref}</td>
                  <td className="ui-num">{c.count}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={3} className="ui-num" data-testid="seal-stitch-total">{t.total(total)}</td></tr></tfoot>
          </table>
          <p className="sm-sheet__note">{t.blank} {t.noDmc}</p>
        </div>

        <div className="seal__btns">
          <button type="button" className="ui-btn ui-btn--primary" onClick={downloadPng} data-testid="seal-stitch-png">
            <Icon name="download" className="ui-btn__icon" /> {t.png}
          </button>
          <button type="button" className="ui-btn ui-btn--secondary" onClick={print} data-testid="seal-stitch-print">
            <Icon name="print" className="ui-btn__icon" /> {t.print}
          </button>
        </div>
        <p className="seal__status" role="status" data-testid="seal-stitch-status">{stStatus}</p>
      </div>
    </div>
  )
}
