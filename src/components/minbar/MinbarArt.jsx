// ═══════════════════════════════════════════════════════
// Minbərin SXEMATİK yandan görünüşü (SVG, viewBox 0 0 420 300; miqyassız, canlı varlıq yoxdur).
// • form: nabawi (iki pillə + oturacaq, TDV təsviri ilə), kutubiyya (doqquz pillə, nal tağlı məhəccər,
//   arxalıq), ottoman (qapı, kafəsli məhəccər, yan lövhə, köşk altı keçid, köşk və külah).
// • k — nişançının pilləsi (0 — minbərin önü). Nişançı insan deyil: işıq nöqtəsi (transform keçidi;
//   azaldılmış hərəkətdə ani). sel — seçilmiş hissə (kəsik xətlə vurğulanır); toxunma → onPick(id).
// • Şəkil aria-hidden: klaviatura yolu səhifədəki düymələrdir, vəziyyət role=status ilə elan olunur.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { FLOOR, GEOM, stepPoint, stairPath, flankPath, railLine } from './minbarGeom'

function Star8({ cx, cy, r, className }) {
  const sq = (rot) => {
    const p = [0, 1, 2, 3].map(i => {
      const a = rot + i * Math.PI / 2
      return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
    })
    return `M${p.join(' L')} Z`
  }
  return <path d={`${sq(0)} ${sq(Math.PI / 4)}`} className={className} />
}

function Hl({ x, y, w, h }) {
  return <rect x={x} y={y} width={w} height={h} rx="6" className="mb-hl" />
}

function Ottoman({ cls, pick, uid }) {
  const n = 9, g = GEOM.ottoman
  const x1 = g.x0 + n * g.run, yTop = FLOOR - n * g.rise
  const rail = railLine('ottoman', n, 44)
  const band = `M${g.x0} ${FLOOR - g.rise} L${x1} ${yTop} L${rail.x1} ${rail.y1} L${rail.x0} ${rail.y0} Z`
  return (
    <>
      {/* Yan lövhə — ortada kafəsli göbək */}
      <g className={cls('panel')} data-part="panel" onClick={pick('panel')}>
        <path d={stairPath('ottoman', n)} className="mb-marble" />
        <path d={flankPath('ottoman', n)} className="mb-flank" />
        <circle cx="236" cy="226" r="24" className="mb-medallion" />
        <g clipPath={`url(#md${uid})`}><rect x="200" y="190" width="72" height="72" fill={`url(#lat${uid})`} /></g>
        <Star8 cx={236} cy={226} r={11} className="mb-star" />
        <Hl x={g.x0 + 30} y={170} w={x1 - g.x0 - 30} h={FLOOR - 166} />
      </g>
      {/* Məhəccər — kafəs şəbəkəsi */}
      <g className={cls('rail')} data-part="rail" onClick={pick('rail')}>
        <path d={band} fill={`url(#lat${uid})`} className="mb-railband" />
        <path d={`M${rail.x0} ${rail.y0} L${rail.x1} ${rail.y1}`} className="mb-railtop" />
        <path d={band} className="mb-hit" />
        <Hl x={g.x0 - 4} y={rail.y1 - 6} w={x1 - g.x0 + 8} h={rail.y0 - rail.y1 + 30} />
      </g>
      {/* Qapı — müqərnəsli tac, palmet sırası, pərdə */}
      <g className={cls('door')} data-part="door" onClick={pick('door')}>
        <rect x={g.x0 - 30} y="150" width="30" height={FLOOR - 150} className="mb-marble" />
        <rect x={g.x0 - 24} y="160" width="18" height={FLOOR - 160} className="mb-curtain" />
        {[0, 1, 2].map(i => <path key={i} d={`M${g.x0 - 31 + i * 10} 150 q5 -9 10 0`} className="mb-muq" />)}
        <rect x={g.x0 - 33} y="132" width="36" height="12" className="mb-marble" />
        {[0, 1, 2, 3].map(i => <path key={i} d={`M${g.x0 - 32 + i * 9} 132 q4.5 -12 9 0`} className="mb-palmette" />)}
        <Hl x={g.x0 - 38} y={114} w={44} h={FLOOR - 110} />
      </g>
      {/* Köşk altı keçid */}
      <g className={cls('passage')} data-part="passage" onClick={pick('passage')}>
        <rect x={x1} y={yTop} width="54" height={FLOOR - yTop} className="mb-marble" />
        <path d={`M${x1 + 9} ${FLOOR} V214 A19 19 0 0 1 ${x1 + 27} 190 A19 19 0 0 1 ${x1 + 45} 214 V${FLOOR} Z`} className="mb-opening" />
        <Hl x={x1 - 4} y={yTop + 4} w={62} h={FLOOR - yTop - 2} />
      </g>
      {/* Köşk, külah və alem */}
      <g className={cls('kiosk')} data-part="kiosk" onClick={pick('kiosk')}>
        <rect x={x1 + 1} y="84" width="7" height={yTop - 84} className="mb-marble" />
        <rect x={x1 + 46} y="84" width="7" height={yTop - 84} className="mb-marble" />
        <path d={`M${x1 + 8} ${yTop - 22} A19 19 0 0 1 ${x1 + 27} 98 A19 19 0 0 1 ${x1 + 46} ${yTop - 22}`} className="mb-line" />
        <path d={`M${x1 - 4} 84 H${x1 + 58} L${x1 + 27} 24 Z`} className="mb-cap" />
        <path d={`M${x1 + 6} 76 L${x1 + 27} 34 M${x1 + 48} 76 L${x1 + 27} 34`} className="mb-line" />
        <path d={`M${x1 + 27} 24 V8`} className="mb-line" />
        <circle cx={x1 + 27} cy="18" r="3" className="mb-finial" />
        <circle cx={x1 + 27} cy="11" r="2.2" className="mb-finial" />
        <Hl x={x1 - 8} y={4} w={70} h={yTop - 2} />
      </g>
    </>
  )
}

function Kutubiyya({ cls, pick, uid }) {
  const n = 9, g = GEOM.kutubiyya
  const x1 = g.x0 + n * g.run, yTop = FLOOR - n * g.rise
  const rail = railLine('kutubiyya', n, 32)
  const stars = [[150, 246], [196, 246], [242, 246], [196, 206], [242, 206], [242, 166], [284, 206], [284, 166], [284, 246]]
  return (
    <>
      <g className={cls('flank')} data-part="flank" onClick={pick('flank')}>
        <path d={stairPath('kutubiyya', n)} className="mb-wood" />
        <path d={flankPath('kutubiyya', n)} className="mb-flank mb-flank--wood" />
        <g clipPath={`url(#kf${uid})`}>
          {stars.map(([x, y]) => <Star8 key={`${x}-${y}`} cx={x} cy={y} r={15} className="mb-star mb-star--inlay" />)}
          {stars.map(([x, y]) => <circle key={`c${x}-${y}`} cx={x} cy={y} r="5" className="mb-inlay" />)}
        </g>
        <Hl x={g.x0 + 40} y={150} w={x1 - g.x0 - 40} h={FLOOR - 146} />
      </g>
      {/* Pillələr — önlərində nal tağlı arkada (yandan görünmür, rəngli zolaqla işarə) */}
      <g className={cls('risers')} data-part="risers" onClick={pick('risers')}>
        {Array.from({ length: n }, (_, i) => (
          <path key={i} d={`M${g.x0 + i * g.run} ${FLOOR - (i + 1) * g.rise} h${g.run}`} className="mb-tread" />
        ))}
        <path d={`M${g.x0} ${FLOOR - g.rise} L${x1} ${yTop} L${x1} ${yTop + 8} L${g.x0} ${FLOOR - g.rise + 8} Z`} className="mb-hit" />
        <Hl x={g.x0 - 4} y={yTop - 6} w={x1 - g.x0 + 8} h={FLOOR - yTop - 10} />
      </g>
      {/* Məhəccərin üstündəki kufi yazı zolağı — mücərrəd */}
      <g className={cls('woods')} data-part="woods" onClick={pick('woods')}>
        <path d={`M${rail.x0} ${rail.y0} L${rail.x1} ${rail.y1} L${rail.x1} ${rail.y1 + 7} L${rail.x0} ${rail.y0 + 7} Z`} className="mb-kufic" />
        <path d={`M${rail.x0} ${rail.y0 + 7} L${g.x0} ${FLOOR - g.rise} M${rail.x1} ${rail.y1 + 7} L${x1} ${yTop}`} className="mb-line" />
        <path d={`M${rail.x0} ${rail.y0 + 3.5} L${rail.x1} ${rail.y1 + 3.5}`} className="mb-kufic__dots" />
        <Hl x={g.x0 - 4} y={rail.y1 - 6} w={x1 - g.x0 + 8} h={rail.y0 - rail.y1 + 22} />
      </g>
      {/* Aşağıdakı hündür məhəccər: nal tağlı açıqlıq, künclərdə konusvari topuzlar */}
      <g className={cls('base')} data-part="base" onClick={pick('base')}>
        <rect x={g.x0 - 6} y={FLOOR - 120} width="30" height="120" className="mb-wood mb-wood--dark" />
        <path d={`M${g.x0 + 1} ${FLOOR - 12} V${FLOOR - 70} A9 9 0 1 1 ${g.x0 + 17} ${FLOOR - 70} V${FLOOR - 12} Z`} className="mb-opening" />
        <path d={`M${g.x0 - 6} ${FLOOR - 120} l3 -12 l3 12 M${g.x0 + 18} ${FLOOR - 120} l3 -12 l3 12`} className="mb-knob" />
        <Hl x={g.x0 - 11} y={FLOOR - 138} w={40} h={136} />
      </g>
      {/* Yuxarı: qısa məhəccər və arxalıq (Kordovada düzəldildiyini bildirən yazı) */}
      <g className={cls('top')} data-part="top" onClick={pick('top')}>
        <rect x={x1 - 26} y={yTop - 44} width="26" height="44" className="mb-wood mb-wood--dark" />
        <path d={`M${x1 - 20} ${yTop - 4} V${yTop - 26} A7 7 0 1 1 ${x1 - 6} ${yTop - 26} V${yTop - 4} Z`} className="mb-opening" />
        <rect x={x1} y={yTop - 86} width="16" height="86" className="mb-wood" />
        <rect x={x1 + 2} y={yTop - 84} width="12" height="10" className="mb-kufic" />
        <rect x={x1} y={yTop} width="16" height={FLOOR - yTop} className="mb-wood" />
        <Hl x={x1 - 31} y={yTop - 92} w={52} h={98} />
      </g>
    </>
  )
}

function Nabawi({ cls, pick }) {
  const n = 3, g = GEOM.nabawi
  const x1 = g.x0 + n * g.run, yTop = FLOOR - n * g.rise
  return (
    <>
      {/* Əvvəl — xurma kötüyü (bitki; sxematik) */}
      <g className={cls('trunk')} data-part="trunk" onClick={pick('trunk')}>
        <rect x="64" y="150" width="16" height={FLOOR - 150} rx="3" className="mb-trunk" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M64 ${160 + i * 12} q8 5 16 0`} className="mb-trunk__ring" />)}
        <Hl x={56} y={142} w={32} h={FLOOR - 138} />
      </g>
      <g className={cls('steps')} data-part="steps" onClick={pick('steps')}>
        <path d={stairPath('nabawi', 2)} className="mb-wood mb-wood--plain" />
        <Hl x={g.x0 - 4} y={FLOOR - 2 * g.rise - 6} w={2 * g.run + 8} h={2 * g.rise + 4} />
      </g>
      <g className={cls('caliphs')} data-part="caliphs" onClick={pick('caliphs')}>
        <path d={`M${g.x0 + g.run} ${FLOOR - 2 * g.rise} h${g.run}`} className="mb-tread mb-tread--mark" />
        <path d={`M${g.x0} ${FLOOR - g.rise} h${g.run}`} className="mb-tread mb-tread--mark" />
        <path d={`M${g.x0} ${FLOOR - g.rise} V${FLOOR - g.rise - 6} H${g.x0 + 2 * g.run} V${FLOOR - 2 * g.rise}`} className="mb-hit" />
        <Hl x={g.x0 - 6} y={FLOOR - 2 * g.rise - 10} w={2 * g.run + 12} h={g.rise + 12} />
      </g>
      {/* Oturacaq (məq'əd) və ön küncündə topuzlu dikmə */}
      <g className={cls('seat')} data-part="seat" onClick={pick('seat')}>
        <rect x={g.x0 + 2 * g.run} y={yTop} width={g.run} height={FLOOR - yTop} className="mb-wood mb-wood--plain" />
        <rect x={g.x0 + 2 * g.run + 2} y={yTop - 26} width="5" height="26" className="mb-wood mb-wood--plain" />
        <circle cx={g.x0 + 2 * g.run + 4.5} cy={yTop - 29} r="4.5" className="mb-wood mb-wood--plain" />
        <rect x={x1 - 6} y={yTop - 26} width="5" height="26" className="mb-wood mb-wood--plain mb-ghost" />
        <circle cx={x1 - 3.5} cy={yTop - 29} r="4.5" className="mb-wood mb-wood--plain mb-ghost" />
        <Hl x={g.x0 + 2 * g.run - 6} y={yTop - 40} w={g.run + 12} h={FLOOR - yTop + 38} />
      </g>
    </>
  )
}

export default function MinbarArt({ form, k, sel, onPick }) {
  const uid = useId().replace(/:/g, '')
  const cls = (id) => `mb-part${sel === id ? ' is-on' : ''}`
  const pick = (id) => () => onPick(id)
  const [mx, my] = stepPoint(form, k)
  const Form = form === 'ottoman' ? Ottoman : form === 'kutubiyya' ? Kutubiyya : Nabawi
  const gk = GEOM.kutubiyya
  return (
    <svg viewBox="0 0 420 300" className={`mb-svg mb-svg--${form}`} aria-hidden="true" focusable="false"
      data-testid="mb-svg" data-form={form} data-k={k}>
      <defs>
        <pattern id={`lat${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0 L10 10 M10 0 L0 10" className="mb-lattice" />
        </pattern>
        <clipPath id={`md${uid}`}><circle cx="236" cy="226" r="23" /></clipPath>
        <clipPath id={`kf${uid}`}><path d={flankPath('kutubiyya', 9)} /></clipPath>
      </defs>
      <rect x="0" y="0" width="420" height={FLOOR} className="mb-bg" />
      <rect x="0" y={FLOOR} width="420" height={300 - FLOOR} className="mb-floor" />
      <path d={`M0 ${FLOOR} H420`} className="mb-floorline" />
      <Form cls={cls} pick={pick} uid={uid} />
      {form === 'kutubiyya' && <path d={`M${gk.x0} ${FLOOR} H${gk.x0 + 9 * gk.run}`} className="mb-floorline" />}
      {/* Nişançı — işıq nöqtəsi (insan deyil) */}
      <g className="mb-marker" style={{ transform: `translate(${mx}px, ${my}px)` }} data-testid="mb-marker">
        <circle r="11" className="mb-marker__halo" />
        <path d="M0 -7 L5 0 L0 7 L-5 0 Z" className="mb-marker__dot" />
      </g>
    </svg>
  )
}
