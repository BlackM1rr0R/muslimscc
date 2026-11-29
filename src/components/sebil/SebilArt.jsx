// ═══════════════════════════════════════════════════════
// Səbilin SXEMATİK kəsiyi (SVG, viewBox 0 0 480 300). Ölçü və yerlər dəqiq deyil; canlı varlıq yoxdur.
// • Suyun yolu: maksem (1) → su yolu (2) → sarnıc (3) → səbilçinin otağı/hovuz (4) → barmaqlıqlı pəncərə (5)
//   və çeşmə (6); kitabə (7) — mücərrəd bəzək (uydurma yazı yoxdur).
// • flow=false: su yoxdur (prerender = ilk render). flow=true: su xətləri «çəkilir» (stroke-dashoffset, bir dəfə),
//   sarnıc dolur (transform), sonra axın ştrixləri sonsuz hərəkət edir — YALNIZ transform (check-motion).
//   Azaldılmış hərəkətdə hamısı statik son vəziyyətdir (CSS).
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { abstractStroke } from '../kiswa/KiswaArt'

export const GROUND = 196
// Su xətləri: { d, delay (san) } — sıra suyun yoluna uyğundur
export const WATER_PATHS = {
  inlet: { d: 'M0 163 H40', delay: 0 },
  channel: { d: `M60 176 V222 H262 V240`, delay: 0.5 },
  riser: { d: 'M325 262 V186', delay: 2.4 },
  tap: { d: 'M318 190 H262 V160 H240', delay: 3 },
  stream: { d: 'M238 166 V186', delay: 3.6 },
}

function Marker({ x, y, n }) {
  return (
    <g className="sb-mark">
      <circle cx={x} cy={y} r="9.5" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

function Cup({ x, y, i }) {
  return (
    <g>
      <path d={`M${x - 6} ${y - 11} h12 l-2 11 h-8 z`} className="sb-cup" />
      <path d={`M${x - 5} ${y - 8} h10 l-1.4 7.4 h-7.2 z`} className="sb-cupw sb-drink" style={{ '--d': 4 + i * 0.3 }} />
    </g>
  )
}

export default function SebilArt({ sel, onPick, order, flow, sherbet }) {
  const uid = useId().replace(/:/g, '')
  const num = (id) => order.indexOf(id) + 1
  const pick = (id) => () => onPick(id)
  const cls = (id) => `sb-part${sel === id ? ' is-on' : ''}`
  const svgCls = `sb-svg${flow ? ' is-flow' : ''}${sherbet ? ' is-sherbet' : ''}`
  return (
    <svg viewBox="0 0 480 300" className={svgCls} aria-hidden="true" focusable="false" data-testid="sb-svg">
      <defs>
        <clipPath id={`ch${uid}`}><path d="M55 176 V227 H267 V242 H257 V217 H65 V176 Z" /></clipPath>
        <clipPath id={`rs${uid}`}><rect x="321" y="186" width="8" height="76" /></clipPath>
        <clipPath id={`st${uid}`}><rect x="234" y="164" width="8" height="24" /></clipPath>
        <clipPath id={`cs${uid}`}><rect x="240" y="232" width="180" height="50" rx="3" /></clipPath>
      </defs>

      {/* Fon: səma və torpaq */}
      <rect x="0" y="0" width="480" height={GROUND} className="sb-sky" />
      <rect x="0" y={GROUND} width="480" height={300 - GROUND} className="sb-earth" />
      <path d={`M0 ${GROUND} H480`} className="sb-ground" />

      {/* 1. Maksem — bölgü binası, mərmər sandıq və lülələr */}
      <g className={cls('maksem')} data-part="maksem" onClick={pick('maksem')}>
        <rect x="10" y="60" width="86" height={GROUND - 54} className="sb-hit" />
        <path d={`M22 ${GROUND} V100 L30 94 H74 L82 100 V${GROUND} Z`} className="sb-stone" />
        <path d="M20 100 L52 66 L84 100 Z" className="sb-roof" />
        <path d="M34 112 h36 M34 120 h36" className="sb-line" />
        <rect x="34" y="148" width="36" height="28" rx="2" className="sb-marble" />
        {[42, 52, 62].map(x => <path key={x} d={`M${x} 176 v6`} className="sb-lule" />)}
        <rect x="18" y="94" width="68" height={GROUND - 90} rx="6" className="sb-hl" />
      </g>

      {/* 2. Su yolu — torpağın altında daş boru */}
      <g className={cls('channel')} data-part="channel" onClick={pick('channel')}>
        <path d="M60 176 V222 H262 V240" className="sb-hit sb-hit--line" />
        <path d="M60 182 V222 H262 V232" className="sb-pipe" />
        <path d="M0 163 H40" className="sb-pipe" />
        <rect x="52" y="208" width="216" height="24" rx="6" className="sb-hl" />
      </g>

      {/* 3. Sarnıc — yeraltı anbar, tağlı tavan */}
      <g className={cls('cistern')} data-part="cistern" onClick={pick('cistern')}>
        <rect x="232" y="224" width="196" height="66" className="sb-hit" />
        <rect x="236" y="228" width="188" height="58" rx="4" className="sb-vault" />
        <path d="M240 240 Q262 226 284 240 Q306 226 328 240 Q350 226 372 240 Q394 226 420 240" className="sb-line" />
        <g clipPath={`url(#cs${uid})`}>
          <rect x="240" y="248" width="180" height="36" className="sb-level sb-water" />
          <g className="sb-run sb-run--x" style={{ '--d': 2.2 }}>
            <path d="M216 250 q8 -3 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" className="sb-ripple" />
          </g>
        </g>
        <rect x="232" y="224" width="196" height="66" rx="6" className="sb-hl" />
      </g>

      {/* Səbil köşkü: divarlar, saçaq, günbəz */}
      <path d={`M250 ${GROUND} V100 H410 V${GROUND} Z`} className="sb-stone" />
      <rect x="262" y="118" width="136" height={GROUND - 118} className="sb-room" />
      <path d="M236 100 H424 L414 90 H246 Z" className="sb-eave" />
      <path d="M284 90 A46 46 0 0 1 376 90 Z" className="sb-dome" />
      {/* Günbəzin təpəsində alem (Osmanlı təpəlik bəzəyi) — yalnız şaquli çubuq və kürəciklər */}
      <path d="M330 44 V26" className="sb-line" />
      <circle cx="330" cy="38" r="2.6" className="sb-finial" />
      <circle cx="330" cy="31" r="1.9" className="sb-finial" />

      {/* 7. Kitabə — saçağın altında mücərrəd «xətt» (yazı deyil) */}
      <g className={cls('inscription')} data-part="inscription" onClick={pick('inscription')}>
        <rect x="252" y="100" width="156" height="18" className="sb-hit" />
        <rect x="254" y="102" width="152" height="14" rx="1.5" className="sb-band" />
        <path d={abstractStroke(256, 148, 103, 12, 2)} className="sb-script" />
        <rect x="250" y="99" width="160" height="20" rx="4" className="sb-hl" />
      </g>

      {/* 4. Səbilçinin otağı: hovuz və sarnıcdan qalxan boru */}
      <g className={cls('room')} data-part="room" onClick={pick('room')}>
        <rect x="262" y="120" width="134" height={GROUND - 122} className="sb-hit" />
        <path d="M325 240 V186" className="sb-pipe sb-pipe--thin" />
        <path d={`M296 176 H354 V${GROUND - 2} H296 Z`} className="sb-marble" />
        <rect x="300" y="182" width="50" height="10" className="sb-level sb-drink" style={{ '--d': 2.9 }} />
        <rect x="264" y="122" width="132" height={GROUND - 124} rx="6" className="sb-hl" />
      </g>

      {/* 5. Barmaqlıqlı pəncərə və kənardakı mərmər taxça, kasalar */}
      <g className={cls('window')} data-part="window" onClick={pick('window')}>
        <rect x="394" y="124" width="56" height="64" className="sb-hit" />
        <rect x="398" y="132" width="12" height="44" className="sb-opening" />
        {[400.5, 404, 407.5].map(x => <path key={x} d={`M${x} 132 V176`} className="sb-grille" />)}
        {[143, 154, 165].map(y => <path key={y} d={`M398 ${y} H410`} className="sb-grille" />)}
        <path d="M398 176 H446 V181 H398 Z" className="sb-marble" />
        <Cup x={422} y={176} i={0} />
        <Cup x={437} y={176} i={1} />
        <rect x="394" y="126" width="56" height="60" rx="6" className="sb-hl" />
      </g>

      {/* 6. Çeşmə: kran, axan su və nov (yalaq) */}
      <g className={cls('cesme')} data-part="cesme" onClick={pick('cesme')}>
        <rect x="214" y="140" width="40" height={GROUND - 140} className="sb-hit" />
        <path d="M250 160 H236 V166" className="sb-tap" />
        <path d={`M220 184 H250 V${GROUND} H222 Z`} className="sb-marble" />
        <rect x="223" y="186" width="25" height="8" className="sb-level sb-water" style={{ '--d': 3.9 }} />
        <rect x="214" y="126" width="40" height={GROUND - 124} rx="6" className="sb-hl" />
      </g>

      {/* Su: bir dəfə «çəkilən» xətlər (son vəziyyət — tam görünür) */}
      <g className="sb-flow">
        {Object.entries(WATER_PATHS).map(([k, w]) => (
          <path key={k} d={w.d} pathLength="1" className="sb-wline sb-water-stroke" style={{ '--d': w.delay }} data-w={k} />
        ))}
        <path d="M44 176 V182" pathLength="1" className="sb-wline sb-water-stroke" style={{ '--d': 0.3 }} />
      </g>
      {/* Axın ştrixləri — yalnız hərəkətə icazə varsa, transform ilə */}
      <g clipPath={`url(#ch${uid})`}>
        <g className="sb-run sb-run--x" style={{ '--d': 1.5 }}>
          <path d="M28 222 H290" className="sb-dash" />
        </g>
      </g>
      <g clipPath={`url(#rs${uid})`}>
        <g className="sb-run sb-run--up" style={{ '--d': 2.9 }}>
          <path d="M325 286 V170" className="sb-dash" />
        </g>
      </g>
      <g clipPath={`url(#st${uid})`}>
        <g className="sb-run sb-run--down" style={{ '--d': 4.2 }}>
          <path d="M238 140 V200" className="sb-dash" />
        </g>
      </g>

      {/* Nömrələr — aşağıdakı düymələrlə eyni */}
      <g className="sb-marks">
        <Marker x={52} y={52} n={num('maksem')} />
        <Marker x={160} y={210} n={num('channel')} />
        <Marker x={406} y={240} n={num('cistern')} />
        <Marker x={280} y={140} n={num('room')} />
        <Marker x={436} y={146} n={num('window')} />
        <Marker x={222} y={146} n={num('cesme')} />
        <Marker x={426} y={80} n={num('inscription')} />
      </g>
    </svg>
  )
}
