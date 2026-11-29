// ═══════════════════════════════════════════════════════
// Hamamın SXEMATİK kəsiyi (SVG, viewBox 0 0 520 300). Ölçü və yerlər dəqiq deyil; canlı varlıq (insan) yoxdur.
// • Soldan sağa: soyunma zalı (camekân: günbəz, fənər, şadırvan — altı isidilmir) → ılıklık → sıcaklık
//   (göbək daşı, xəlvət qapıları, dar qapı) → arxada su haznəsi və ondan aşağıda külhan; döşəmə altında
//   cehennemlik (dirəkciklər), divarın içində baca. Günbəzlərdə fil gözü şüşələri.
// • lit=false: od sönük, otaqlar «isidilmir» (prerender = ilk render). lit=true: od yanır, isti hava xətti
//   «çəkilir» (stroke-dashoffset, bir dəfə), otaqların rəngi gecikmə ilə dəyişir (hammamData.HEAT_STEPS);
//   sonsuz hərəkət (alov, axın ştrixləri, tüstü) YALNIZ transform/opacity. Azaldılmış hərəkətdə statik son vəziyyət.
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { HM_ROOMS, roomState, heatDelay } from './hammamData'

export const GROUND = 236
// İsti havanın yolu: külhandan döşəmə altına (əvvəl sıcaklık, sonra ılıklık), divarın içi ilə yuxarı
export const GAS_PATHS = {
  underHot: { d: 'M440 252 H292', delay: heatDelay('underHot') },
  underWarm: { d: 'M292 252 H190', delay: heatDelay('underWarm') },
  flue: { d: 'M187 250 V128', delay: heatDelay('flue') },
}
// Otaqların daxili sahəsi (rəng dəyişən hissə)
const ROOM_SHAPES = {
  camekan: 'M20 236 V140 A81 58 0 0 1 182 140 V236 Z',
  iliklik: 'M190 236 V168 A24.5 24 0 0 1 239 168 A24.5 24 0 0 1 288 168 V236 Z',
  sicaklik: 'M296 236 V156 A60 50 0 0 1 416 156 V236 Z',
}
const ROOM_LABEL = { camekan: [101, 186], iliklik: [239, 196], sicaklik: [356, 186] }
const ROOM_DELAY = { sicaklik: heatDelay('roomHot'), iliklik: heatDelay('roomWarm'), camekan: 0 }

function Marker({ x, y, n }) {
  return (
    <g className="hm-mark">
      <circle cx={x} cy={y} r="9.5" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

function Part({ id, sel, onPick, hit, children }) {
  const hits = Array.isArray(hit) ? hit : [hit]
  return (
    <g className={`hm-part${sel === id ? ' is-on' : ''}`} data-part={id} onClick={() => onPick(id)}>
      {hits.map((h, i) => <rect key={i} {...h} className="hm-hit" />)}
      {children}
      {hits.map((h, i) => <rect key={`hl${i}`} x={h.x - 2} y={h.y - 2} width={h.width + 4} height={h.height + 4} rx="6" className="hm-hl" />)}
    </g>
  )
}

// Fil gözü: günbəz qövsünün üstündə kiçik dairələr
const EYES = [
  ...[330, 343, 356, 369, 382].map((x) => [x, 156 - 50 * Math.sqrt(Math.max(0, 1 - ((x - 356) / 60) ** 2)) + 6]),
  ...[208, 220, 258, 270].map((x) => { const cx = x < 239 ? 214.5 : 263.5; return [x, 168 - 24 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 24.5) ** 2)) + 5] }),
].map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])

export default function HammamArt({ sel, onPick, order, lit, t }) {
  const uid = useId().replace(/:/g, '')
  const num = (id) => order.indexOf(id) + 1
  return (
    <svg viewBox="0 0 520 300" className={`hm-svg${lit ? ' is-lit' : ''}`} aria-hidden="true" focusable="false" direction="ltr" data-testid="hm-svg">
      <defs>
        <clipPath id={`hy${uid}`}><rect x="190" y="240" width="250" height="22" /></clipPath>
      </defs>
      <rect width="520" height={GROUND} className="hm-sky" />
      <rect y={GROUND} width="520" height={300 - GROUND} className="hm-earth" />

      {/* Gün işığı — fil gözlərindən düşən zəif şüalar (statik) */}
      <g className="hm-rays">
        {EYES.map(([x, y], i) => <path key={i} d={`M${x} ${y} L${x - 6} ${y + 46} H${x + 6} Z`} />)}
        <path d="M101 86 L88 150 H114 Z" />
      </g>

      {/* Otaqlar: daxili sahə (istiyə görə rəng), divarlar və günbəzlər */}
      {HM_ROOMS.map(r => (
        <path key={r.id} d={ROOM_SHAPES[r.id]} className={`hm-room hm-room--${roomState(r.id, lit)}`} style={{ '--d': ROOM_DELAY[r.id] }} data-room={r.id} data-state={roomState(r.id, lit)} />
      ))}
      <path d={`M14 ${GROUND} V140 A87 62 0 0 1 188 140 V${GROUND}`} className="hm-wall" />
      <path d={`M188 ${GROUND} V168 A25.5 26 0 0 1 239 168 A25.5 26 0 0 1 290 168 V${GROUND}`} className="hm-wall" />
      <path d={`M294 ${GROUND} V156 A62 52 0 0 1 418 156 V${GROUND}`} className="hm-wall" />
      {/* Soyunma zalının fənəri, pəncərələri, səkiləri və şadırvanı */}
      <path d="M92 84 V74 H110 V84 Z M90 74 A11 8 0 0 1 112 74 Z" className="hm-lantern" />
      <rect x="34" y="160" width="10" height="20" rx="5" className="hm-window" />
      <rect x="158" y="160" width="10" height="20" rx="5" className="hm-window" />
      <path d="M20 224 H46 V236 M182 224 H156 V236" className="hm-bench" />
      <path d="M84 228 H118 L114 236 H88 Z" className="hm-basin" />
      <path d="M101 228 V214 M101 214 q-6 4 -8 12 M101 214 q6 4 8 12" className="hm-jet" />
      {/* Ilıklıq: daş səki; sıcaklık: göbək daşı, xəlvət qapıları, kurna */}
      <path d="M196 226 H230 V236" className="hm-bench" />
      <path d="M328 224 H384 V236 H328 Z" className="hm-stone" />
      <path d="M302 236 V212 A7 7 0 0 1 316 212 V236 M396 236 V212 A7 7 0 0 1 410 212 V236" className="hm-door" />
      <rect x="289" y="206" width="9" height="30" className="hm-door hm-door--low" />
      <path d="M404 214 H416 V224 H404 Z" className="hm-basin" />

      {/* 7. Soyunma zalı */}
      <Part id="camekan" sel={sel} onPick={onPick} hit={{ x: 18, y: 82, width: 166, height: 152 }} />
      {/* 6. Ilıq otaq */}
      <Part id="iliklik" sel={sel} onPick={onPick} hit={{ x: 192, y: 150, width: 94, height: 84 }} />
      {/* 5. İsti otaq */}
      <Part id="sicaklik" sel={sel} onPick={onPick} hit={{ x: 298, y: 132, width: 116, height: 102 }} />

      {/* 8. Fil gözü — günbəzlərdəki şüşələr */}
      <Part id="filgozu" sel={sel} onPick={onPick} hit={[{ x: 322, y: 100, width: 68, height: 26 }, { x: 200, y: 140, width: 78, height: 18 }]}>
        {EYES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" className="hm-eye" />)}
      </Part>

      {/* 3. Döşəmə altı — cehennemlik: kərpic dirəkciklər üstündə döşəmə */}
      <Part id="cehennemlik" sel={sel} onPick={onPick} hit={{ x: 188, y: 238, width: 232, height: 26 }}>
        <rect x="188" y="238" width="232" height="24" className="hm-hypo" />
        {Array.from({ length: 16 }, (_, i) => 196 + i * 14.4).map(x => <rect key={x} x={x} y="244" width="5" height="18" className="hm-pier" />)}
        <path d={`M186 ${GROUND + 1} H420`} className="hm-floor" />
      </Part>

      {/* 2. Su haznəsi (qazan) və kurnaya gedən boru */}
      <Part id="hazne" sel={sel} onPick={onPick} hit={{ x: 422, y: 148, width: 68, height: 52 }}>
        <rect x="424" y="150" width="64" height="48" rx="6" className="hm-tank" />
        <rect x="428" y="166" width="56" height="28" rx="3" className="hm-tankwater" style={{ '--d': heatDelay('tank') }} />
        <path d="M424 188 H412 V214" className="hm-pipe" />
      </Part>

      {/* 1. Külhan — ocaq (buxar otaqlarından aşağıda) */}
      <Part id="kulhan" sel={sel} onPick={onPick} hit={{ x: 422, y: 200, width: 68, height: 72 }}>
        <path d="M424 200 H488 V272 H424 Z" className="hm-furnace" />
        <path d="M420 244 H424 V262 H420 Z" className="hm-hypo" />
        <path d="M436 266 H476" className="hm-grate" />
        <g className="hm-fire" style={{ '--d': heatDelay('flame') }}>
          <path d="M456 264 C444 256 448 244 452 236 C454 244 458 246 458 240 C464 246 468 256 456 264 Z" className="hm-flame" />
          <path d="M456 264 C451 259 452 252 455 247 C457 252 460 256 456 264 Z" className="hm-flame hm-flame--in" />
        </g>
      </Part>

      {/* 4. Baca — divarın içində kanal (döşəmə altının sonu) və külhanın bacası */}
      <Part id="baca" sel={sel} onPick={onPick} hit={[{ x: 180, y: 118, width: 14, height: 118 }, { x: 490, y: 64, width: 16, height: 140 }]}>
        <rect x="183" y="120" width="8" height="118" className="hm-flue" />
        <rect x="492" y="66" width="12" height="136" className="hm-flue" />
        <path d="M488 196 H492" className="hm-pipe" />
      </Part>

      {/* İsti hava: bir dəfə «çəkilən» xətlər + sonsuz axın ştrixləri (transform) */}
      <g className="hm-gas">
        {Object.entries(GAS_PATHS).map(([k, g]) => (
          <path key={k} d={g.d} pathLength="1" className="hm-gline" style={{ '--d': g.delay }} data-g={k} />
        ))}
      </g>
      <g clipPath={`url(#hy${uid})`}>
        <g className="hm-run hm-run--x" style={{ '--d': heatDelay('underWarm') }}>
          <path d="M150 252 H460" className="hm-dash" />
        </g>
      </g>
      {/* Tüstü — bacalardan qalxan mücərrəd dairələr */}
      {[[187, 118], [498, 62]].map(([x, y], i) => (
        <g key={i} className="hm-smoke" style={{ '--d': heatDelay('smoke') + i * 0.3 }}>
          <circle cx={x} cy={y} r="4" /><circle cx={x + 3} cy={y - 8} r="3" />
        </g>
      ))}

      {/* Otaq adları və istilik yazısı (sxemdə; ekran oxucusu üçün eyni məlumat status və paneldədir) */}
      {HM_ROOMS.map(r => {
        const [x, y] = ROOM_LABEL[r.id]
        const s = roomState(r.id, lit)
        return (
          <g key={r.id} className={`hm-label hm-label--${s}`} style={{ '--d': ROOM_DELAY[r.id] }}>
            <text x={x} y={y} textAnchor="middle" className="hm-label__name">{t.rooms[r.id]}</text>
            <text x={x} y={y + 14} textAnchor="middle" className="hm-label__state" data-testid="hm-room-state" data-room={r.id}>{t.heat[s]}</text>
          </g>
        )
      })}

      <g className="hm-marks">
        <Marker x={456} y={216} n={num('kulhan')} />
        <Marker x={456} y={140} n={num('hazne')} />
        <Marker x={240} y={276} n={num('cehennemlik')} />
        <Marker x={170} y={126} n={num('baca')} />
        <Marker x={356} y={214} n={num('sicaklik')} />
        <Marker x={272} y={224} n={num('iliklik')} />
        <Marker x={60} y={204} n={num('camekan')} />
        <Marker x={398} y={110} n={num('filgozu')} />
      </g>
    </svg>
  )
}
