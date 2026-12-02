// ═══════════════════════════════════════════════════════
// /earthen-mosques — torpaq divarın sxematik kəsiyi (SVG): özül, kərpic, palçıq, toron, suvaq, novça;
// il dövrü (çat, yağış, yeni suvaq) və gecə-gündüz istiliyi. İnsan və heyvan təsviri yoxdur. aria-hidden.
// ═══════════════════════════════════════════════════════
import { wallState } from './earthData'

const X0 = 210, BW = 54, BH = 20, GAP = 5, ROWS = 12, TOP = 64
const BOTTOM = TOP + ROWS * (BH + GAP)
const ROW_IDX = Array.from({ length: ROWS }, (_, r) => r)
// Toron dəstələri: bu sıraların arasından çıxır
const TORON_ROWS = [2, 5, 8]

function Arrow({ x, y, dx, cls }) {
  const s = Math.sign(dx)
  return <path d={`M${x} ${y} h${dx - 10 * s} m0 -7 l${10 * s} 7 l${-10 * s} 7`} className={cls} />
}

export default function EarthWall({ mode, step, t }) {
  const w = wallState(mode, step)
  const th = 14 * w.plaster
  const xR = X0 + 2 * BW + GAP
  return (
    <svg viewBox="0 0 520 420" className={`emq-svg${w.heat === 'night' ? ' is-night' : ''}`} aria-hidden="true" focusable="false" direction="ltr" data-testid="emq-svg"
      data-plaster={w.plaster} data-cracks={w.cracks ? 'yes' : 'no'} data-toron={w.toron ? 'yes' : 'no'}>
      <rect width="520" height="420" className="emq-sky" />
      {w.heat === 'day' && <circle cx="62" cy="62" r="26" className="emq-sun" />}
      {w.heat === 'night' && <path d="M72 36a28 28 0 1 0 0 52 22 22 0 1 1 0-52z" className="emq-moon" />}
      <text x="20" y="124" className="emq-label">{t.outside}</text>
      <text x="500" y="124" textAnchor="end" className="emq-label">{t.inside}</text>
      <rect y={BOTTOM + 34} width="520" height={420 - BOTTOM - 34} className="emq-ground" />
      {/* Özül (yüksəldilmiş meydança) */}
      <rect x="120" y={BOTTOM} width="400" height="34" className="emq-base" />
      {/* Suvaq (arxa qat): kərpiclərin ətrafında, üstü dairəvi sivri */}
      {w.plaster > 0 && (
        <path d={`M${X0 - th} ${BOTTOM} V${TOP + 6} Q${X0 - th} ${TOP - 12} ${X0 + 16} ${TOP - 22} Q${(X0 + xR) / 2} ${TOP - 34 - 14 * w.plaster} ${xR - 16} ${TOP - 22} Q${xR + th} ${TOP - 12} ${xR + th} ${TOP + 6} V${BOTTOM} Z`} className="emq-plaster" />
      )}
      {w.mortar && <rect x={X0} y={TOP} width={xR - X0} height={BOTTOM - TOP} className="emq-mortar" />}
      {w.brick && ROW_IDX.map(r => {
        const y = TOP + r * (BH + GAP)
        const off = r % 2
        return off
          ? <g key={r}><rect x={X0} y={y} width={BW / 2 - GAP / 2} height={BH} rx="3" className="emq-brick" /><rect x={X0 + BW / 2 + GAP / 2} y={y} width={BW} height={BH} rx="3" className="emq-brick" /><rect x={X0 + BW * 1.5 + GAP * 1.5} y={y} width={BW / 2 - GAP / 2} height={BH} rx="3" className="emq-brick" /></g>
          : <g key={r}><rect x={X0} y={y} width={BW} height={BH} rx="3" className="emq-brick" /><rect x={X0 + BW + GAP} y={y} width={BW} height={BH} rx="3" className="emq-brick" /></g>
      })}
      {/* Dam tirləri (içəridə) */}
      {w.brick && mode !== 'build' && [0, 1].map(k => <rect key={k} x={xR - 20} y={TOP + 4 + k * 14} width={520 - xR + 20} height="9" className={k ? 'emq-roof' : 'emq-wood'} />)}
      {/* Toron */}
      {w.toron && TORON_ROWS.map(r => {
        const y = TOP + r * (BH + GAP) + BH - 3
        return <g key={r} data-testid="emq-toron">{[0, 6, 12].map(d => <line key={d} x1={X0 - 66 + d / 2} x2={X0 + 70 - d} y1={y + d - 4} y2={y + d - 4} className="emq-wood-l" />)}</g>
      })}
      {/* Novça */}
      {w.gutter && <path d={`M${X0 + 10} ${TOP - 6} L${X0 - 84} ${TOP + 6} v9 L${X0 + 10} ${TOP + 4} Z`} className="emq-gutter" data-testid="emq-gutter" />}
      {/* Çatlar */}
      {w.cracks && <path d={`M${X0 - 6} 150 l6 14 -8 12 7 16 M${X0 - 4} 250 l7 12 -9 14 6 18 M${xR + 4} 180 l-6 14 7 14`} className="emq-crack" />}
      {/* Yağış */}
      {w.rain && Array.from({ length: 16 }, (_, k) => <line key={k} x1={14 + (k % 8) * 24 + (k > 7 ? 12 : 0)} y1={20 + (k > 7 ? 70 : 0)} x2={8 + (k % 8) * 24 + (k > 7 ? 12 : 0)} y2={40 + (k > 7 ? 70 : 0)} className="emq-rain" />)}
      {w.rain && <path d={`M${X0 - 88} ${TOP + 12} q-14 40 -16 ${BOTTOM - TOP - 20}`} className="emq-water" />}
      {/* Suvaq çuxuru */}
      {w.pit && <g><ellipse cx="62" cy={BOTTOM + 40} rx="52" ry="13" className="emq-pit" /><text x="62" y={BOTTOM + 74} textAnchor="middle" className="emq-label">{t.pit}</text></g>}
      {/* İstilik */}
      {w.heat === 'day' && [170, 230, 290].map(y => <Arrow key={y} x={96} y={y} dx={80} cls="emq-heat" />)}
      {w.heat === 'night' && [170, 230, 290].map(y => <g key={y}><Arrow x={X0 - 22} y={y} dx={-70} cls="emq-heat emq-heat--weak" /><Arrow x={xR + 22} y={y} dx={70} cls="emq-heat" /></g>)}
    </svg>
  )
}
