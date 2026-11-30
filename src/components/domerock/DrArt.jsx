// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — plan və kəsik (SVG). Həndəsə drGeom.js-dədir (Creswell-in təhlili), burada yalnız çəkilir.
// • Laylar addım sırası ilə görünür (is-on); keçid yalnız opacity/stroke-dashoffset ilə, azaldılmış hərəkətdə yoxdur.
// • Canlı varlıq yoxdur: həndəsə, qaya, bitki naxışı (yazı qurşağında sadə yarpaqlar).
// • Mətnlər yalnız rəqəmdir (R = 11,15 m) — SVG dir="ltr"; ad və izahlar HTML paneldədir.
// ═══════════════════════════════════════════════════════
import {
  CRESWELL, TDV_DIM, construction, crossedSquares, prolongedSides, bigSquares, supports, doors, ngon, polar,
  PLAN_VB, SEC_VB, polyPath, segPath, px, pt, rockPath, spt, domeProfile, SS,
} from './drGeom'

const C = construction()
const SQ = crossedSquares(C.R)
const LINES = prolongedSides(C.R)
const BIG = bigSquares(C.R)
const SUP = supports(C.R)
const DOORS = doors(C.R)
const OCT1 = ngon(8, C.r1, 22.5)
const OCT2 = ngon(8, C.r2, 22.5)
const OCT2_IN = ngon(8, C.r2 - TDV_DIM.wallT / Math.cos(Math.PI / 8), 22.5)
const ROCK = rockPath()

/** Onluq ayırıcı dilə görə (Intl-siz — prerender = ilk render) */
export const fmtM = (n, lang) => {
  const s = n.toFixed(2)
  return ['az', 'ru', 'tr'].includes(lang) ? s.replace('.', ',') : s
}

const L = ({ on, ghost, children, id }) => (
  <g className={`dr-l${on ? ' is-on' : ''}${ghost ? ' is-ghost' : ''}`} data-layer={id} aria-hidden={on ? undefined : 'true'}>{children}</g>
)

function Pier({ p, size, deg = 0 }) {
  const h = px(size / 2)
  return <rect className="dr-pier" x={-h} y={-h} width={h * 2} height={h * 2} transform={`translate(${pt(p).replace(' ', ',')}) rotate(${deg})`} />
}

/** Plan: step — 0…8, lines — konstruksiya xətləri görünsün */
export function DrPlan({ step, lines, lang, unit, label, north }) {
  const m = (n) => `${fmtM(n, lang)} ${unit}`
  const showLines = lines
  return (
    <svg className="dr-svg dr-plan" viewBox={PLAN_VB} role="img" aria-label={label} dir="ltr" data-testid="dr-plan">
      <rect className="dr-bg" x="-178" y="-178" width="356" height="356" rx="14" />
      {/* şimal oxu */}
      <g className="dr-north" transform="translate(150,-150)" aria-hidden="true">
        <path d="M0 -14L6 4L0 0L-6 4Z" /><text y="18" textAnchor="middle">{north}</text>
      </g>

      {/* 5 — xarici divar (TDV: 1,30 m), 4 qapı */}
      <L id="outer" on={step >= 4}>
        <path className="dr-wall" d={`${polyPath(OCT2)}${polyPath([...OCT2_IN].reverse())}`} fillRule="evenodd" />
        {DOORS.map(d => {
          const [x, y] = d.p
          const vert = d.id === 'e' || d.id === 'w'
          const w = px(2.8), t = px(2.2)
          return <rect key={d.id} className="dr-door" x={px(x) - (vert ? t / 2 : w / 2)} y={px(y) - (vert ? w / 2 : t / 2)} width={vert ? t : w} height={vert ? w : t} />
        })}
      </L>

      {/* 1 — qaya və mağara (sxematik) */}
      <L id="rock" on>
        <path className="dr-rock" d={ROCK} />
        <rect className="dr-cave" x={px(1.5)} y={px(0.6)} width={px(TDV_DIM.cave)} height={px(TDV_DIM.cave)} rx="3" />
      </L>

      {/* 8 — kasnaq və günbəz (planda yuxarıdan, şəffaf) */}
      <L id="dome" on={step >= 7}>
        <circle className="dr-domefill" r={px(TDV_DIM.domeD / 2)} />
        {Array.from({ length: 16 }, (_, k) => {
          const [x1, y1] = polar(TDV_DIM.domeD / 2 - 0.2, k * 22.5 + 11.25), [x2, y2] = polar(TDV_DIM.domeD / 2 - 2.2, k * 22.5 + 11.25)
          return <line key={k} className="dr-win" x1={px(x1)} y1={px(y1)} x2={px(x2)} y2={px(y2)} />
        })}
        {Array.from({ length: 8 }, (_, k) => {
          const [x, y] = polar(TDV_DIM.domeD / 2 - 2.6, k * 45)
          return <line key={k} className="dr-rib" x1="0" y1="0" x2={px(x)} y2={px(y)} />
        })}
      </L>

      {/* 6 — orta səkkizbucaq arkadası: 8 dayaq + 16 sütun */}
      <L id="arcade" on={step >= 5}>
        <path className="dr-arcline" d={polyPath(OCT1)} />
        {SUP.arcade.map((s, i) => s.kind === 'pier'
          ? <Pier key={i} p={s.p} size={2.2} deg={22.5 + Math.floor(i / 3) * 45} />
          : <circle key={i} className="dr-col" cx={px(s.p[0])} cy={px(s.p[1])} r={px(0.45)} />)}
      </L>

      {/* 9 — yazı qurşağı (arkadanın hər iki üzü) və bitki naxışı */}
      <L id="inscription" on={step >= 8}>
        <path className="dr-band" d={polyPath(ngon(8, C.r1 + 1.1, 22.5))} />
        <path className="dr-band" d={polyPath(ngon(8, C.r1 - 1.1, 22.5))} />
        {OCT1.map((p, i) => {
          const q = OCT1[(i + 1) % 8]
          return [0.2, 0.4, 0.6, 0.8].map(f => {
            const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f
            const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI
            return <path key={`${i}-${f}`} className="dr-leaf" transform={`translate(${px(x)},${px(y)}) rotate(${ang})`} d="M-5 0Q0 -5 5 0Q0 5 -5 0Z" />
          })
        })}
      </L>

      {/* 7 — rotonda: 4 dayaq + 12 sütun */}
      <L id="rotunda" on={step >= 6}>
        {SUP.rotunda.map(s => s.kind === 'pier'
          ? <Pier key={s.deg} p={s.p} size={2.4} deg={s.deg} />
          : <circle key={s.deg} className="dr-col" cx={px(s.p[0])} cy={px(s.p[1])} r={px(0.45)} />)}
      </L>

      {/* Konstruksiya xətləri */}
      <g className={`dr-cons${showLines ? '' : ' is-hidden'}`} data-testid="dr-cons" data-shown={showLines ? 'on' : 'off'}>
        <L id="circle" on={step >= 1} ghost={step > 1}>
          <circle className="dr-c dr-c--main" r={px(C.R)} pathLength="1" />
          <line className="dr-dim" x1="0" y1="0" x2={px(C.R)} y2="0" />
          <text className="dr-t" x={px(C.R / 2)} y="-6" textAnchor="middle">R</text>
        </L>
        <L id="squares" on={step >= 2} ghost={step > 2}>
          <path className="dr-sq" d={polyPath(SQ.a)} pathLength="1" />
          <path className="dr-sq dr-sq--b" d={polyPath(SQ.b)} pathLength="1" />
        </L>
        <L id="octagon" on={step >= 3} ghost={step > 3}>
          {LINES.map(l => <path key={l.theta} className="dr-ext" d={segPath(l.from, l.to)} pathLength="1" />)}
          <path className="dr-oct" d={polyPath(OCT1)} pathLength="1" />
          {OCT1.map((p, i) => <circle key={i} className="dr-node" cx={px(p[0])} cy={px(p[1])} r="3.2" />)}
          <line className="dr-dim" x1="0" y1="0" x2={px(OCT1[7][0])} y2={px(OCT1[7][1])} />
          <text className="dr-t" x={px(OCT1[7][0]) * 0.62 + 6} y={px(OCT1[7][1]) * 0.62} textAnchor="start">R′</text>
        </L>
        <L id="big" on={step >= 4} ghost={step > 4}>
          <path className="dr-sq" d={polyPath(BIG.a)} pathLength="1" />
          <path className="dr-sq dr-sq--b" d={polyPath(BIG.b)} pathLength="1" />
          <circle className="dr-c" r={px(C.r2)} pathLength="1" />
          <line className="dr-dim" x1="0" y1="0" x2={px(polar(C.r2, 112.5)[0])} y2={px(polar(C.r2, 112.5)[1])} />
          <text className="dr-t" x={px(polar(C.r2, 112.5)[0]) * 0.55 - 6} y={px(polar(C.r2, 112.5)[1]) * 0.55} textAnchor="end">R″</text>
        </L>
      </g>

      {/* Ölçü yazısı (cari addım) */}
      <g className="dr-readout" aria-hidden="true">
        {step === 1 && <text x="-170" y="168">R = {m(CRESWELL.R)}</text>}
        {step === 3 && <text x="-170" y="168">R′ = {m(C.r1)} · AB = {m(C.ab)}</text>}
        {step === 4 && <text x="-170" y="168">R″ = {m(C.r2)} · DE = {m(C.de)}</text>}
        {step === 7 && <text x="-170" y="168">⌀ {m(TDV_DIM.domeD)}</text>}
      </g>
    </svg>
  )
}

/** Kəsik: döşəmə, qaya və mağara, divar, arkada, rotonda, kasnaq, günbəz (TDV ölçüləri; sxematik) */
export function DrSection({ step, lang, unit, label }) {
  const m = (n) => `${fmtM(n, lang)} ${unit}`
  const { domeBase, domeTop, finial, wallH, wallT, domeD } = TDV_DIM
  const xw = C.a2, xa = C.a1, xr = C.R, arcH = 7.2, drumW = 1.2
  const hw = domeD / 2
  const box = (x0, y0, x1, y1, cls, key) => <path key={key} className={cls} d={`M${spt(x0, y0)}L${spt(x1, y0)}L${spt(x1, y1)}L${spt(x0, y1)}Z`} />
  const both = (fn) => [fn(1, 'r'), fn(-1, 'l')]
  return (
    <svg className="dr-svg dr-sec" viewBox={SEC_VB} role="img" aria-label={label} dir="ltr" data-testid="dr-section">
      <rect className="dr-bg" x="-160" y="-232" width="320" height="252" rx="14" />
      <path className="dr-ground" d={`M${spt(-29, 0)}L${spt(29, 0)}L${spt(29, -3.4)}L${spt(-29, -3.4)}Z`} />

      {/* qaya və altındakı mağara (sxematik hündürlük) */}
      <L id="s-rock" on>
        <path className="dr-cave" d={`M${spt(-2.2, 0)}L${spt(2.3, 0)}L${spt(2.3, -1.5)}L${spt(-2.2, -1.5)}Z`} />
        <path className="dr-rock" d={`M${spt(-8.8, 0)}Q${spt(-6, 2.3)} ${spt(-1, 1.9)}Q${spt(4, 2.6)} ${spt(8.8, 0)}Z`} />
      </L>

      {/* xarici divar (5) */}
      <L id="s-outer" on={step >= 4}>
        {both((s, k) => box(s * xw, 0, s * (xw - wallT), wallH, 'dr-wall', k))}
        {both((s, k) => <line key={k} className="dr-winline" x1={g1(s * (xw - wallT / 2))} y1={g1(-5.6)} x2={g1(s * (xw - wallT / 2))} y2={g1(-7.6)} />)}
      </L>

      {/* orta arkada (6) — dayaq/sütun və tir; hündürlük sxematik */}
      <L id="s-arcade" on={step >= 5}>
        {both((s, k) => box(s * (xa - 0.5), 0, s * (xa + 0.5), arcH, 'dr-pier', k))}
        {both((s, k) => box(s * (xa - 1.3), arcH, s * (xa + 1.3), arcH + 0.6, 'dr-beam', k))}
      </L>
      <L id="s-inscription" on={step >= 8}>
        {both((s, k) => box(s * (xa - 1.3), arcH + 0.6, s * (xa + 1.3), arcH + 1.3, 'dr-bandfill', k))}
      </L>

      {/* rotonda (7) */}
      <L id="s-rotunda" on={step >= 6}>
        {both((s, k) => box(s * (xr - 0.6), 0, s * (xr + 0.6), arcH + 1.2, 'dr-pier', k))}
      </L>

      {/* kasnaq (16 pəncərə) + günbəz (8); ətraf keçidlərin damı kasnağa söykənir */}
      <L id="s-dome" on={step >= 7}>
        {both((s, k) => <path key={k} className="dr-roof" d={`M${spt(s * (xw - wallT), wallH - 0.6)}L${spt(s * (xr + drumW), 12.2)}L${spt(s * (xr + drumW), 12.8)}L${spt(s * (xw - wallT), wallH)}Z`} />)}
        {both((s, k) => box(s * xr, arcH + 1.2, s * (xr + drumW), domeBase, 'dr-drum', k))}
        {both((s, k) => [15.2, 17.6].map(y => box(s * (xr + 0.25), y, s * (xr + drumW - 0.25), y + 1.6, 'dr-drumwin', `${k}${y}`)))}
        <path className="dr-domefill" d={domeProfile()} />
        <path className="dr-domein" d={domeProfile(0.9)} />
        <line className="dr-finial" x1="0" y1={g1(-domeTop)} x2="0" y2={g1(-(domeTop + finial))} />
        <circle className="dr-finial__ball" cx="0" cy={g1(-(domeTop + finial * 0.55))} r="2.4" />
      </L>

      {/* ölçü xətləri */}
      <g className="dr-readout" aria-hidden="true">
        {step >= 7 && <>
          <line className="dr-dim" x1={g1(-hw)} y1={g1(-domeBase + 1.4)} x2={g1(hw)} y2={g1(-domeBase + 1.4)} />
          <text x="0" y={g1(-domeBase + 3.2)} textAnchor="middle">⌀ {m(domeD)}</text>
          <text x={g1(hw + 2.2)} y={g1(-domeTop) + 4}>{m(domeTop)}</text>
          <line className="dr-dim" x1={g1(hw + 0.8)} y1={g1(-domeTop)} x2={g1(hw + 2)} y2={g1(-domeTop)} />
          <text x={g1(hw + 2.2)} y={g1(-domeBase) + 4}>{m(domeBase)}</text>
        </>}
        {step >= 4 && <text x={g1(xw - 0.6)} y={g1(-wallH) - 6} textAnchor="end">{m(wallH)}</text>}
      </g>
    </svg>
  )
}
const g1 = (n) => Math.round(n * SS * 100) / 100
