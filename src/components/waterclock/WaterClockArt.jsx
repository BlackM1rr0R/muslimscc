// ═══════════════════════════════════════════════════════
// Qala saatının SXEMATİK mexanizmi (SVG, viewBox 0 0 560 500). Canlı fiqur yoxdur: qapılarda yalnız dayaq,
// kürənin yolu birbaşa kanaldır. Üzgəcin yolu = arabanın yolu = diskin yarım çevrəsi (TRAVEL), disk 180°·d dönür.
// Şəkil aria-hidden; eyni məlumat status mətnində və «Mexanizmin hissələri» siyahısındadır.
// ═══════════════════════════════════════════════════════
import { G, HOURS, TRAVEL, WHEEL_HOURS, outletDy } from './waterClockModel'

// Nömrələr WC_PARTS sırası ilədir; üzgəcin nömrəsi (2) üzgəclə birlikdə enir
const MARKS = [[24, 72], [98, 0], [22, 372], [176, 378], [474, 78], [150, 150], [526, 330], [344, 474]]

const TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 + (i % 2 ? 5 : 0)) * Math.PI / 180
  const p = (r) => `${(146 + r * Math.cos(a)).toFixed(1)} ${(400 + r * Math.sin(a)).toFixed(1)}`
  return `M${p(15)} L${p(20)}`
}).join(' ')

export default function WaterClockArt({ d, hour, open, day, valve }) {
  const surf = +(G.tank.full + TRAVEL * d).toFixed(1)
  const cartX = +(G.track.x + TRAVEL * d).toFixed(1)
  const weightY = +(G.track.y + 14 + TRAVEL * (1 - d)).toFixed(1)
  const flowing = open && d < 1
  const oy = 400 + outletDy(day)
  const wheelOn = WHEEL_HOURS.includes(hour)
  const chamber = valve ? 52 : +(16 + 24 * Math.sqrt(Math.max(0, 1 - d))).toFixed(1)
  const { tank, pulley, disc, door, track } = G
  return (
    <svg viewBox="0 0 560 500" className="crf-svg wck-svg" aria-hidden="true" focusable="false" direction="ltr" data-testid="wck-svg">
      {/* Çən, su, üzgəc */}
      <rect x={tank.x} y={surf} width={tank.w} height={+(tank.bottom - surf).toFixed(1)} className="wck-water" data-testid="wck-level" />
      <path d={`M${tank.x} ${tank.top} V${tank.bottom} H${tank.x + tank.w} V${tank.top}`} className="wck-copper" />
      <path d={`M${tank.x} 136 H${tank.x + tank.w} M${tank.x} 200 H${tank.x + tank.w} M${tank.x} 264 H${tank.x + tank.w}`} className="wck-seam" />
      <path d={`M74 ${surf - 14} V${pulley.y} a10 10 0 0 1 10 -10 H${disc.x}`} className="wck-rope" />
      <circle cx={pulley.x} cy={pulley.y} r="7" className="wck-pulley" />
      <g transform={`translate(74 ${surf})`} data-testid="wck-float">
        <path d="M0 -14 C20 -14 26 -4 26 2 C26 14 10 20 0 22 C-10 20 -26 14 -26 2 C-26 -4 -20 -14 0 -14 Z" className="wck-float" />
        <path d="M-26 2 H26" className="wck-seam" />
      </g>

      {/* Kran, klapan kamerası, tənzimləyici */}
      <path d="M68 330 V346 M80 330 V346" className="wck-copper" />
      <rect x="62" y="333" width="24" height="5" className={`wck-tap${open ? ' is-open' : ''}`} />
      <rect x="36" y={418 - chamber} width="82" height={chamber} className="wck-water" />
      <path d="M36 350 H58 M90 350 H118 M36 350 V420 H118 V350" className="wck-copper" />
      {valve && <path d={`M74 ${flowing ? 352 : 347} L88 368 Q74 376 60 368 Z`} className="wck-plug" data-testid="wck-plug" />}
      {flowing && <path d="M74 340 V352" className="wck-stream" />}
      <path d="M118 408 H130" className="wck-pipe" />
      <circle cx="146" cy="400" r="20" className="wck-regulator" />
      <path d={TICKS} className="wck-seam" />
      <circle cx="146" cy={oy} r="4" className="wck-onyx" data-testid="wck-outlet" />
      {flowing && <path d={`M150 ${oy} Q178 ${oy} 180 440`} className="wck-stream" />}

      {/* Boşqab, üç gözlü nov, təkər */}
      <path d="M160 438 Q162 448 172 448 H198 L214 453" className="wck-copper" />
      <path d="M212 450 V466 H286 V450 M237 450 V466 M262 450 V466 M286 463 H300" className="wck-copper" />
      {wheelOn && <path d="M300 463 Q316 462 318 472" className="wck-stream" />}
      <g transform="translate(308 478)">
        <g key={wheelOn ? hour : 0} className={`wck-wheel${wheelOn ? ' is-on' : ''}`} data-testid="wck-wheel" data-on={wheelOn ? 'yes' : 'no'}>
          <circle r="15" className="wck-rim" />
          {[0, 45, 90, 135].map(a => <path key={a} d="M-15 0 H15" transform={`rotate(${a})`} className="wck-seam" />)}
        </g>
      </g>

      {/* Disk: 180°·d, üst hissəsi sola, alt hissəsi sağa */}
      <circle cx={disc.x} cy={disc.y} r={disc.r} className="wck-disc" />
      <g transform={`rotate(${(-180 * d).toFixed(1)} ${disc.x} ${disc.y})`} data-testid="wck-disc">
        <path d={`M${disc.x - disc.r} ${disc.y} A${disc.r} ${disc.r} 0 0 1 ${disc.x + disc.r} ${disc.y} Q${disc.x} ${disc.y - 34} ${disc.x - disc.r} ${disc.y} Z`} className="wck-crescent" />
        <path d={`M${disc.x} ${disc.y} V${disc.y - disc.r}`} className="wck-seam" />
      </g>
      <circle cx={disc.x} cy={disc.y} r="5" className="wck-pulley" />

      {/* Araba, ip, qurğuşun çəki */}
      <path d={`M166 ${weightY} V${track.y + 10} a10 10 0 0 1 10 -10 H${disc.x}`} className="wck-rope" />
      <rect x="160" y={weightY} width="12" height="18" rx="2" className="wck-lead" />
      <path d={`M174 184 H${track.x + TRAVEL + 8}`} className="wck-seam" />
      <g transform={`translate(${cartX} 0)`} data-testid="wck-cart">
        <path d="M-9 165 H7 V178 H-9 Z" className="wck-cart" />
        <circle cx="-5" cy="181" r="3" className="wck-pulley" /><circle cx="4" cy="181" r="3" className="wck-pulley" />
        <path d="M0 178 V192" className="wck-arm" />
      </g>

      {/* On iki qapı, kürə yuvaları */}
      {Array.from({ length: HOURS }, (_, i) => {
        const x = track.x + i * door.w, isOpen = i < hour
        return (
          <g key={i} className={`wck-door${isOpen ? ' is-open' : ''}`} data-testid="wck-door" data-open={isOpen ? 'yes' : 'no'}>
            <circle cx={x + door.w / 2} cy="192" r="3.2" className="wck-ball wck-ball--rest" />
            <rect x={x + 1.5} y={door.y} width={door.w - 3} height="16" rx="1" className="wck-door__u" />
            <rect x={x + 1.5} y={door.y + 18} width={door.w - 3} height="16" rx="1" className="wck-door__l" />
          </g>
        )
      })}

      {/* Kanal və sinc */}
      <path d="M176 240 L456 258 V330" className="wck-channel" />
      <path d="M446 338 H506 L498 384 H454 Z" className="wck-vase" />
      <path d="M452 350 Q476 342 500 350" className="wck-cymbal" />
      {hour > 0 && (
        <g key={hour} data-testid="wck-strike" data-hour={hour}>
          <circle r="4" className="wck-ball wck-ball--run" style={{ '--bx': `${track.x + (hour - 0.5) * door.w}px` }} />
          <circle cx="476" cy="346" r="14" className="wck-ring" />
          <circle cx="476" cy="346" r="14" className="wck-ring wck-ring--2" />
        </g>
      )}

      {MARKS.map(([x, y], i) => (
        <g key={i} className="crf-mark" transform={`translate(${x} ${i === 1 ? surf + 4 : y})`}>
          <circle r="10" /><text textAnchor="middle" y="4.2">{i + 1}</text>
        </g>
      ))}
    </svg>
  )
}
