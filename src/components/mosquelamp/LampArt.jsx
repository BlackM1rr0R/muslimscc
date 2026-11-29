// ═══════════════════════════════════════════════════════
// /mosque-lamp — lampanın SVG şəkli. Həndəsə: lampGeom.js (saf). Canlı varlıq yoxdur: yalnız
// mücərrəd yazıya bənzər xətlər, hörgü, yarpaq nöqtələri və emir nişanları (salfet, arbalet, qalxan, qılınc).
// • Qatlar addımla açılır (CSS sinifləri: has-gold, has-enamel, is-fired, is-kiln, is-lit) — yalnız opacity/transform.
// • İşıq: radial qradiyentli ləkələr divarda və döşəmədə (opacity), alovun titrəməsi — transform (sonsuz,
//   yalnız hərəkətə icazə varsa). Azaldılmış hərəkətdə — statik yanmış vəziyyət.
// • Rənglər CSS dəyişənlərindədir (MosqueLampPage.css) — açıq və tünd mövzu.
// ═══════════════════════════════════════════════════════
import {
  VIEW, CX, RIM_Y, BASE_Y, FLOOR_Y, HOOK, LOOPS, ROUNDELS, NECK_BAND, BODY_BAND, NECK_SCRIPT, LOW_SCRIPT,
  STRAPS, LEAVES, OIL_Y, FLAME, lampPath, lightSpots, layersFor, radiusAt,
} from './lampGeom'

const LAMP = lampPath()
const SPOTS = lightSpots()

// Nişanlar: mərkəzi (0,0), radius 1 vahidində çəkilir, sonra miqyaslanır (funksiya — JSX modul səviyyəsində yaranmır)
export const BLAZON_SHAPES = {
  // Aqbuğa: qırmızı fonda ağ romb (salfet)
  napkin: () => (
    <>
      <circle r="1" className="ml-b-red" />
      <path d="M0 -.62 L.42 0 L0 .62 L-.42 0 Z" className="ml-b-white" />
    </>
  ),
  // Aydəkin: qırmızı qalxanda iki qızıl arbalet (kürək-kürəyə)
  crossbows: () => (
    <>
      <circle r="1" className="ml-b-white" />
      <path d="M-.62 -.55 H.62 V.05 Q.62 .62 0 .82 Q-.62 .62 -.62 .05 Z" className="ml-b-red" />
      <path d="M-.12 -.38 Q-.5 0 -.12 .42 M.12 -.38 Q.5 0 .12 .42 M-.12 0 H-.5 M.12 0 H.5" className="ml-b-goldline" />
    </>
  ),
  // əl-Mehmandar: ağ dairə, qırmızı zolaq, zolağın üstündə qızıl qalxan
  shield: () => (
    <>
      <circle r="1" className="ml-b-white" />
      <rect x="-1" y="-.24" width="2" height=".48" className="ml-b-red" />
      <path d="M-.26 -.34 H.26 V.04 Q.26 .32 0 .42 Q-.26 .32 -.26 .04 Z" className="ml-b-gold" />
    </>
  ),
  // Qicilis: qılınc (rəngləri sxematik)
  sword: () => (
    <>
      <circle r="1" className="ml-b-red" />
      <path d="M0 -.72 L.08 -.6 V.28 H-.08 V-.6 Z" className="ml-b-white" />
      <path d="M-.32 .28 H.32 M0 .28 V.62" className="ml-b-goldline" />
    </>
  ),
}

function Roundel({ r, blazon }) {
  return (
    <g transform={`translate(${r.x} ${r.y}) scale(${r.sx} 1)`} className="ml-roundel">
      <g transform={`scale(${r.r})`}>{(BLAZON_SHAPES[blazon] || BLAZON_SHAPES.napkin)()}</g>
    </g>
  )
}

export default function LampArt({ step = 0, lit = false, blazon = 'napkin' }) {
  const L = layersFor(step, lit)
  const cls = ['ml-svg', L.gold && 'has-gold', L.enamel && 'has-enamel', L.fired && 'is-fired', L.kiln && 'is-kiln', L.lit && 'is-lit'].filter(Boolean).join(' ')
  const rimR = radiusAt(RIM_Y)
  return (
    <svg className={cls} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false" data-step={step}>
      <defs>
        <clipPath id="ml-clip"><path d={LAMP} /></clipPath>
        <linearGradient id="ml-glass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="ml-gs-edge" />
          <stop offset=".3" className="ml-gs-hi" />
          <stop offset=".55" className="ml-gs-mid" />
          <stop offset="1" className="ml-gs-edge" />
        </linearGradient>
        {['warm', 'blue', 'red', 'gold'].map(t => (
          <radialGradient key={t} id={`ml-g-${t}`}>
            <stop offset="0" className={`ml-st ml-st--${t}`} />
            <stop offset="1" className={`ml-st ml-st--${t} ml-st--end`} />
          </radialGradient>
        ))}
        <radialGradient id="ml-g-flame" cx=".5" cy=".7" r=".6">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".45" stopColor="#ffd35c" />
          <stop offset="1" stopColor="#ff8a1e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ml-g-kiln">
          <stop offset="0" stopColor="#ff9a3c" stopOpacity=".75" />
          <stop offset=".6" stopColor="#e2561b" stopOpacity=".35" />
          <stop offset="1" stopColor="#e2561b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Səhnə: divar, divardakı tağ (memarlıq xətti), döşəmə */}
      <rect width={VIEW.w} height={FLOOR_Y} className="ml-wall" />
      <path d={`M${CX - 150} ${FLOOR_Y} V170 Q${CX - 150} 52 ${CX} 30 Q${CX + 150} 52 ${CX + 150} 170 V${FLOOR_Y}`} className="ml-arch" />
      <path d={`M0 ${FLOOR_Y} H${VIEW.w} V${VIEW.h} H0 Z`} className="ml-floor" />
      <path d={`M0 ${FLOOR_Y} H${VIEW.w}`} className="ml-floorline" />

      {/* Gecə: yananda otaq qaralır, işıq ləkələri görünür */}
      <rect width={VIEW.w} height={VIEW.h} className="ml-night" />
      <g className="ml-spots" data-testid="ml-spots">
        {SPOTS.map(s => <ellipse key={s.id} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={`url(#ml-g-${s.tone})`} className={`ml-spot ml-spot--${s.tone}`} />)}
      </g>

      {/* Soba istisi (bişirmə addımı) */}
      <ellipse cx={CX} cy={230} rx={170} ry={180} fill="url(#ml-g-kiln)" className="ml-kiln" />

      {/* Zəncirlər: yandakılar şüşənin arxasında */}
      <g className="ml-chains">
        {LOOPS.filter(l => l.side).map(l => <path key={l.a} d={`M${l.x} ${l.y} L${HOOK.x} ${HOOK.y}`} />)}
      </g>

      {/* Lampa */}
      <g className="ml-lamp">
        <path d={LAMP} className="ml-glass" fill="url(#ml-glass)" />
        {/* İçdən gələn işıq (yananda) */}
        <g clipPath="url(#ml-clip)">
          <ellipse cx={CX} cy={FLAME.base} rx={110} ry={130} fill="url(#ml-g-warm)" className="ml-inner" />
          <path d={`M${CX - 100} ${OIL_Y} H${CX + 100} V${BASE_Y} H${CX - 100} Z`} className="ml-oil" />
        </g>

        <g clipPath="url(#ml-clip)" className="ml-deco">
          {/* 1) Mina fonu: gövdə zolağı mavi, boğazın alt zolağı qırmızı */}
          <g className="ml-enamel ml-enamel--ground">
            <rect x={CX - 110} y={BODY_BAND.y0} width="220" height={BODY_BAND.y1 - BODY_BAND.y0} className="ml-e-blue" />
            <rect x={CX - 80} y={NECK_BAND.y1 + 4} width="160" height="12" className="ml-e-red" />
            <rect x={CX - 90} y={292} width="180" height="14" className="ml-e-white" />
          </g>
          {/* 2) Qızıl konturlar */}
          <g className="ml-gold">
            <path d={NECK_SCRIPT} className="ml-g-script" pathLength="1" />
            {STRAPS.map((d, i) => <path key={i} d={d} className="ml-g-strap" pathLength="1" />)}
            {[RIM_Y + 6, NECK_BAND.y1 + 2, NECK_BAND.y1 + 18, BODY_BAND.y0, BODY_BAND.y1, 290, 308].map(y => (
              <path key={y} d={`M${CX - 110} ${y} H${CX + 110}`} className="ml-g-line" pathLength="1" />
            ))}
            {ROUNDELS.map(r => <ellipse key={r.id} cx={r.x} cy={r.y} rx={(r.r + 2.5) * r.sx} ry={r.r + 2.5} className="ml-g-rim" pathLength="1" />)}
          </g>
          {/* 3) Mina: yazıya bənzər xətlər, hörgü zolaqları (boş saxlanır — şüşə rəngi), yarpaqlar, medalyonlar */}
          <g className="ml-enamel ml-enamel--top">
            <path d={NECK_SCRIPT} className="ml-e-script" />
            <path d={LOW_SCRIPT} className="ml-e-script ml-e-script--low" />
            {STRAPS.map((d, i) => <path key={i} d={d} className="ml-e-strap" />)}
            {LEAVES.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="5" className={i % 2 ? 'ml-e-red' : 'ml-e-white'} />)}
            {ROUNDELS.map(r => <Roundel key={r.id} r={r} blazon={blazon} />)}
          </g>
        </g>

        {/* Ağız (açıq üst) və parıltı */}
        <ellipse cx={CX} cy={RIM_Y} rx={rimR} ry="8" className="ml-rim" />
        <path d={`M${CX - 40} ${RIM_Y + 18} Q${CX - 50} 150 ${CX - 30} 172 M${CX - 58} 226 Q${CX - 74} 250 ${CX - 60} 280`} className="ml-shine" />

        {/* Fitil qabı və alov */}
        <g className="ml-wick">
          <path d={`M${CX - 5} ${OIL_Y} L${CX - 3} ${FLAME.base} H${CX + 3} L${CX + 5} ${OIL_Y} Z`} className="ml-wick__holder" />
          <g className="ml-flame" data-testid="ml-flame">
            <ellipse cx={CX} cy={FLAME.base - FLAME.h * 0.45} rx="16" ry={FLAME.h} fill="url(#ml-g-flame)" className="ml-flame__glow" />
            <path d={`M${CX} ${FLAME.base - FLAME.h} C${CX + 6} ${FLAME.base - 12} ${CX + 6} ${FLAME.base - 2} ${CX} ${FLAME.base} C${CX - 6} ${FLAME.base - 2} ${CX - 6} ${FLAME.base - 12} ${CX} ${FLAME.base - FLAME.h} Z`} className="ml-flame__core" />
          </g>
        </g>

        {/* Halqalar və qabaqdakı zəncirlər */}
        {LOOPS.map(l => (
          l.side
            ? <circle key={l.a} cx={l.x} cy={l.y} r="5" className="ml-loop" />
            : <ellipse key={l.a} cx={l.x} cy={l.y} rx={5 * l.sx} ry="5" className="ml-loop" />
        ))}
        <g className="ml-chains ml-chains--front">
          {LOOPS.filter(l => !l.side).map(l => <path key={l.a} d={`M${l.x} ${l.y - 5} L${HOOK.x} ${HOOK.y}`} />)}
        </g>
      </g>
      <circle cx={HOOK.x} cy={HOOK.y} r="6" className="ml-hook" />
      <path d={`M${HOOK.x} 0 V${HOOK.y - 6}`} className="ml-hook-line" />
    </svg>
  )
}
