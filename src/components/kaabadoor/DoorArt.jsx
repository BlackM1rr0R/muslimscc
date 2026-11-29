// ═══════════════════════════════════════════════════════
// Kəbənin bugünkü qapısının SXEMATİK təsviri (h. 1399). Nisbətlər mənbədəki ölçülərdəndir
// (KD_SIZE: yerdən 222 sm, hündürlük 318 sm, en 171 sm; 1 vahid = 1 sm), bəzəklər dəqiq deyil.
// • Divar (kisvanın qara ipəyi), qızılı çərçivə, 15 ad lövhəsi, şazırvan, yer və ölçü xətləri — SVG.
// • İki tay — HTML + CSS 3D (qızılı gradiyent divar SVG-sindədir, taylar url(#…) ilə istifadə edir): açılanda yalnız transform (rotateY) dəyişir; azaldılmış hərəkətdə keçidsiz.
// • Qızılı xətlər YAZI DEYİL — mücərrəd bəzəkdir (uydurma ərəbcə yoxdur; kiswa/KiswaArt.abstractStroke).
// • Canlı varlıq yoxdur. Şəkil aria-hidden; klaviatura yolu — səhifədəki düymələrdir. Toxunma: onPick(id).
// • RTL-də güzgülənmir (dir="ltr"): bu, real qapının təsviridir.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { abstractStroke } from '../kiswa/KiswaArt'
import { KD_SIZE } from '../../data/kaabaDoor'

// Səhnə (viewBox 0 0 520 630): qapının yeri santimetrlə
const VW = 520, VH = 630
export const DOOR = { x: 175, y: 70, w: KD_SIZE.w, h: KD_SIZE.h }
export const GROUND = DOOR.y + DOOR.h + KD_SIZE.above
const LEAF_W = DOOR.w / 2
const pct = (v, of) => `${(v / of) * 100}%`

// Allahın adları yazılmış 15 dairəvi lövhə: 3 üstdə, 6 sağda, 6 solda (mənbə: GPH)
export const MEDALLIONS = [
  ...[0, 1, 2].map(i => ({ x: DOOR.x + DOOR.w * (0.25 + i * 0.25), y: DOOR.y - 30 })),
  ...[0, 1, 2, 3, 4, 5].map(i => ({ x: DOOR.x + DOOR.w + 32, y: DOOR.y + 26 + i * 53 })),
  ...[0, 1, 2, 3, 4, 5].map(i => ({ x: DOOR.x - 32, y: DOOR.y + 26 + i * 53 })),
]

function Marker({ x, y, n }) {
  return (
    <g className="kd-mark">
      <circle cx={x} cy={y} r="10" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

/** Bir tay (side: 'l' | 'r'). Bəzək hər iki tayda simmetrikdir; qıfıl sol tayın daxili kənarındadır. */
function Leaf({ side, uid, cls, pick, num }) {
  const W = LEAF_W, H = DOOR.h
  const inner = side === 'l' ? W : 0 // iki tayın birləşdiyi kənar
  const cx = W / 2
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="kd-leaf__svg" preserveAspectRatio="none" focusable="false">
      {/* Tay — fon və çərçivə */}
      <g className={cls('leaves')} data-part="leaves" onClick={pick('leaves')}>
        <rect x="0" y="0" width={W} height={H} fill={`url(#g${uid})`} />
        <rect x="4" y="4" width={W - 8} height={H - 8} className="kd-line" />
        <rect x="9" y="9" width={W - 18} height={H - 18} className="kd-line kd-thin" />
        <path d={abstractStroke(12, W - 24, 264, 10, side === 'l' ? 1 : 3)} className="kd-line kd-script" />
      </g>
      {/* Tağ — yuxarı küncdə */}
      <g className={cls('arch')} data-part="arch" onClick={pick('arch')}>
        <rect x="9" y="9" width={W - 18} height="52" className="kd-hit" />
        <path d={side === 'l' ? `M14 58 V30 Q14 14 ${W - 14} 14` : `M${W - 14} 58 V30 Q${W - 14} 14 14 14`} className="kd-line kd-bold" />
        <circle cx={side === 'l' ? 34 : W - 34} cy="38" r="9" className="kd-line" />
      </g>
      {/* «Günəş» panel + halqa */}
      <g className={cls('suns')} data-part="suns" onClick={pick('suns')}>
        <rect x="9" y="66" width={W - 18} height="72" className="kd-hit" />
        <circle cx={cx} cy="100" r="24" className="kd-line kd-bold" />
        <circle cx={cx} cy="100" r="14" className="kd-line" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          return <path key={i} d={`M${(cx + Math.cos(a) * 26).toFixed(1)} ${(100 + Math.sin(a) * 26).toFixed(1)} L${(cx + Math.cos(a) * 32).toFixed(1)} ${(100 + Math.sin(a) * 32).toFixed(1)}`} className="kd-line kd-thin" />
        })}
        <circle cx={inner === 0 ? 16 : W - 16} cy="132" r="5" className="kd-line kd-bold" />
      </g>
      {/* Qapıdakı ayələr — günəş panellərinin altında yazı zolağı (mücərrəd) */}
      <g className={cls('ayahs')} data-part="ayahs" onClick={pick('ayahs')}>
        <rect x="9" y="140" width={W - 18} height="22" className="kd-hit" />
        <rect x="12" y="143" width={W - 24} height="16" rx="2" className="kd-line kd-thin" />
        <path d={abstractStroke(14, W - 28, 144, 13, side === 'l' ? 2 : 4)} className="kd-line kd-script" />
      </g>
      {/* Qıfıl — sol tayın daxili kənarında (tayların birləşdiyi yer) */}
      {side === 'l' && (
        <g className={cls('lock')} data-part="lock" onClick={pick('lock')}>
          <rect x={W - 26} y="164" width="26" height="46" className="kd-hit" />
          <rect x={W - 20} y="170" width="18" height="34" rx="3" className="kd-line kd-bold kd-lockbody" />
          <circle cx={W - 11} cy="182" r="3" className="kd-line" />
          <path d={`M${W - 11} 185 v8`} className="kd-line" />
        </g>
      )}
      {/* Fatihə diskləri + tarix qeydi */}
      <g className={cls('fatiha')} data-part="fatiha" onClick={pick('fatiha')}>
        <rect x="9" y="214" width={W - 18} height="64" className="kd-hit" />
        <circle cx={cx} cy="236" r="18" className="kd-line kd-bold" />
        <path d={abstractStroke(cx - 12, 24, 226, 14, side === 'l' ? 0 : 2)} className="kd-line kd-script" />
        <rect x="16" y="260" width={W - 32} height="8" rx="1.5" className="kd-line kd-thin" />
      </g>
      {/* Astana və taxta əsas */}
      <g className={cls('sill')} data-part="sill" onClick={pick('sill')}>
        <rect x="0" y={H - 26} width={W} height="26" className="kd-hit" />
        <rect x="0" y={H - 14} width={W} height="14" className="kd-sillbar" />
        <path d={`M0 ${H - 15} H${W}`} className="kd-line" />
      </g>
      {side === 'l'
        ? <>
            <Marker x={16} y={92} n={num('leaves')} />
            <Marker x={W - 34} y={182} n={num('lock')} />
            <Marker x={16} y={236} n={num('fatiha')} />
          </>
        : <>
            <Marker x={W - 16} y={36} n={num('arch')} />
            <Marker x={W - 16} y={100} n={num('suns')} />
            <Marker x={W - 16} y={151} n={num('ayahs')} />
            <Marker x={W - 16} y={H - 40} n={num('sill')} />
          </>}
    </svg>
  )
}

export default function DoorArt({ sel, onPick, order, open, t }) {
  const uid = useId().replace(/:/g, '')
  const num = (id) => order.indexOf(id) + 1
  const pick = (id) => (e) => { e.stopPropagation(); onPick(id) }
  const cls = (id) => `kd-part${sel === id ? ' is-on' : ''}`
  const gold = (
    <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#f3d98a" />
      <stop offset=".45" stopColor="#d4a640" />
      <stop offset=".75" stopColor="#b8862d" />
      <stop offset="1" stopColor="#8f6820" />
    </linearGradient>
  )
  return (
    <div className={`kd-scene${open ? ' is-open' : ''}`} dir="ltr" aria-hidden="true" data-open={open ? '1' : '0'}>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="kd-wall" focusable="false">
        <defs>
          {gold}
          <pattern id={`w${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 6 6 0M-1.5 1.5l3-3M4.5 7.5l3-3" className="kd-weave" />
          </pattern>
        </defs>
        {/* Divar — kisvanın qara ipəyi (pərdəsiz göstərilir; sitarə — /kiswa) */}
        <rect x="40" y="0" width={VW - 80} height={GROUND - 22} className="kd-cloth" />
        <rect x="40" y="0" width={VW - 80} height={GROUND - 22} fill={`url(#w${uid})`} />
        {/* Şazırvan və yer */}
        <path d={`M30 ${GROUND - 22} H${VW - 30} L${VW - 18} ${GROUND} H18 Z`} className="kd-shadh" />
        <path d={`M0 ${GROUND} H${VW}`} className="kd-ground" />
        {/* Qızılı çərçivə (qapının ağzı) */}
        <rect x={DOOR.x - 12} y={DOOR.y - 12} width={DOOR.w + 24} height={DOOR.h + 18} rx="2" fill={`url(#g${uid})`} className="kd-frame" />
        <rect x={DOOR.x - 6} y={DOOR.y - 6} width={DOOR.w + 12} height={DOOR.h + 6} className="kd-frame-in" />
        {/* Allahın adları — 15 dairəvi lövhə */}
        <g className={cls('names')} data-part="names" onClick={pick('names')}>
          {MEDALLIONS.map((m, i) => (
            <g key={i}>
              <circle cx={m.x} cy={m.y} r="17" className="kd-hit" />
              <circle cx={m.x} cy={m.y} r="13" className="kd-gold" />
              <circle cx={m.x} cy={m.y} r="8.5" className="kd-gold kd-thin" />
            </g>
          ))}
        </g>
        <Marker x={MEDALLIONS[0].x - 26} y={MEDALLIONS[0].y} n={num('names')} />
        {/* Ölçü xətləri (sm) */}
        <g className="kd-dim">
          <path d={`M96 ${DOOR.y + DOOR.h} V${GROUND}`} />
          <path d={`M88 ${DOOR.y + DOOR.h} h16 M88 ${GROUND} h16`} />
          <text x="104" y={(DOOR.y + DOOR.h + GROUND) / 2} dominantBaseline="middle">{t.cm(KD_SIZE.above)}</text>
          <path d={`M${VW - 54} ${DOOR.y} V${DOOR.y + DOOR.h}`} />
          <path d={`M${VW - 62} ${DOOR.y} h16 M${VW - 62} ${DOOR.y + DOOR.h} h16`} />
          <text x={VW - 60} y={DOOR.y + DOOR.h + 20} textAnchor="end">{t.cm(KD_SIZE.h)}</text>
          <path d={`M${DOOR.x} ${DOOR.y + DOOR.h + 30} H${DOOR.x + DOOR.w}`} />
          <path d={`M${DOOR.x} ${DOOR.y + DOOR.h + 22} v16 M${DOOR.x + DOOR.w} ${DOOR.y + DOOR.h + 22} v16`} />
          <text x={DOOR.x + DOOR.w / 2} y={DOOR.y + DOOR.h + 48} textAnchor="middle">{t.cm(KD_SIZE.w)}</text>
        </g>
      </svg>
      {/* Qapının ağzı: içəri (qaranlıq) + iki tay (CSS 3D) */}
      <div className="kd-aperture" style={{ left: pct(DOOR.x, VW), top: pct(DOOR.y, VH), width: pct(DOOR.w, VW), height: pct(DOOR.h, VH) }}>
        <div className="kd-inside" />
        <div className="kd-leaf kd-leaf--l"><Leaf side="l" uid={uid} cls={cls} pick={pick} num={num} /></div>
        <div className="kd-leaf kd-leaf--r"><Leaf side="r" uid={uid} cls={cls} pick={pick} num={num} /></div>
      </div>
    </div>
  )
}
