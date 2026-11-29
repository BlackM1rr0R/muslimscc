// ═══════════════════════════════════════════════════════
// Karvansaranın SXEMATİK planları (SVG, viewBox 0 0 360 300). Miqyas dəqiq deyil; canlı varlıq yoxdur.
// • seljuk — Selcuqlu «sultan hanı» (Aksaray Sultan Han əsasında): baş qapı aşağıda, açıq həyət (yay),
//   ortada köşk məscid, yanlarda tağlı tövlələr, girişə görə sağ küncdə kiçik hamam (şərti), arxada
//   örtülü zal (qış) — orta nef və günbəz açıqlığı. Həyət zaldan enlidir (TDV).
// • safavid — Səfəvi dörd eyvanlı plan: düzbucaqlı həyət, otaqlar halqası, 4 böyük eyvan, dairəvi künc qüllələri,
//   baş qapı, həyətdə su (şərti yer).
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════

function Marker({ x, y, n }) {
  return (
    <g className="cv-mark">
      <circle cx={x} cy={y} r="9.5" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

const range = (a, b, step) => { if (!(step > 0)) return [a]; const out = []; for (let v = a; v <= b + 1e-6; v += step) out.push(+v.toFixed(2)); return out }

// Hissə: toxunma sahə(lər)i + vurğu çərçivəsi (hit — bir və ya bir neçə düzbucaqlı)
function Part({ id, sel, onPick, hit, children }) {
  const hits = Array.isArray(hit) ? hit : [hit]
  return (
    <g className={`cv-part${sel === id ? ' is-on' : ''}`} data-part={id} onClick={() => onPick(id)}>
      {hits.map((h, i) => <rect key={i} {...h} className="cv-hit" />)}
      {children}
      {hits.map((h, i) => <rect key={`hl${i}`} x={h.x - 2} y={h.y - 2} width={h.width + 4} height={h.height + 4} rx="6" className="cv-hl" />)}
    </g>
  )
}

function Seljuk({ sel, onPick, num }) {
  const piers = (x0, x1, y0, y1, dx, dy) => range(x0, x1, dx).flatMap(x => range(y0, y1, dy).map(y => <rect key={`${x}-${y}`} x={x - 2.5} y={y - 2.5} width="5" height="5" className="cv-pier" />))
  return (
    <>
      {/* Xarici divarlar: zal (dar) və həyət hissəsi (enli); dayaq qüllələri */}
      <path d="M90 18 H270 V108 H322 V272 H38 V108 H90 Z" className="cv-wall" />
      {[[38, 150], [38, 210], [322, 150], [322, 210], [90, 60], [270, 60], [130, 18], [230, 18]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 5} y={y - 5} width="10" height="10" rx="2" className="cv-buttress" />
      ))}
      {[[38, 272], [322, 272], [38, 108], [322, 108], [90, 18], [270, 18]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" className="cv-buttress" />)}

      {/* 6. Örtülü zal — qış hissəsi: beş nef, orta nefdə günbəz və açıqlıq */}
      <Part id="hall" sel={sel} onPick={onPick} hit={{ x: 96, y: 24, width: 168, height: 80 }}>
        <rect x="98" y="26" width="164" height="76" className="cv-roofed" />
        <rect x="164" y="26" width="32" height="76" className="cv-nave" />
        {piers(131, 229, 38, 90, 32.7, 13)}
        <circle cx="180" cy="62" r="13" className="cv-dome" />
        <circle cx="180" cy="62" r="4" className="cv-oculus" />
      </Part>
      {/* Zala aparan ikinci tağ */}
      <rect x="168" y="102" width="24" height="12" rx="2" className="cv-portal" />

      {/* 2. Açıq həyət — yay hissəsi */}
      <Part id="court" sel={sel} onPick={onPick} hit={{ x: 94, y: 116, width: 172, height: 148 }}>
        <rect x="94" y="116" width="172" height="148" className="cv-open" />
      </Part>

      {/* 4. Tövlələr və otaqlar — həyətin iki yanında tağlı qalereyalar */}
      <Part id="stables" sel={sel} onPick={onPick} hit={[{ x: 44, y: 114, width: 46, height: 152 }, { x: 270, y: 114, width: 46, height: 108 }]}>
        <rect x="44" y="114" width="46" height="152" className="cv-roofed" />
        <rect x="270" y="114" width="46" height="108" className="cv-roofed" />
        {piers(67, 67, 126, 254, 0, 16)}
        {piers(293, 293, 126, 214, 0, 16)}
        {range(126, 254, 16).map(y => <path key={`l${y}`} d={`M90 ${y} h-6`} className="cv-line" />)}
        {range(126, 214, 16).map(y => <path key={`r${y}`} d={`M270 ${y} h6`} className="cv-line" />)}
      </Part>

      {/* 5. Kiçik hamam — girişə görə sağ künc (şərti yer): dörd kiçik otaq */}
      <Part id="bath" sel={sel} onPick={onPick} hit={{ x: 270, y: 224, width: 46, height: 42 }}>
        <rect x="270" y="224" width="46" height="42" className="cv-bath" />
        <path d="M293 224 V266 M270 245 H316" className="cv-line" />
        {[[281.5, 234.5], [304.5, 234.5], [281.5, 255.5], [304.5, 255.5]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" className="cv-dome cv-dome--sm" />)}
      </Part>

      {/* 3. Köşk məscid — həyətin ortasında, dörd tağ üstündə */}
      <Part id="mosque" sel={sel} onPick={onPick} hit={{ x: 158, y: 168, width: 44, height: 44 }}>
        <rect x="160" y="170" width="40" height="40" className="cv-kiosk" />
        <path d="M160 170 L200 210 M200 170 L160 210" className="cv-line" />
        <path d="M172 170 a8 6 0 0 1 16 0 M172 210 a8 6 0 0 0 16 0 M160 182 a6 8 0 0 0 0 16 M200 182 a6 8 0 0 1 0 16" className="cv-line" />
      </Part>

      {/* 1. Baş qapı — ön divardan çıxan portal */}
      <Part id="gate" sel={sel} onPick={onPick} hit={{ x: 150, y: 262, width: 60, height: 32 }}>
        <rect x="152" y="264" width="56" height="26" rx="2" className="cv-portal" />
        <rect x="170" y="268" width="20" height="22" className="cv-opening" />
        <path d="M156 268 h12 M192 268 h12" className="cv-line" />
      </Part>

      <g className="cv-marks">
        <Marker x={136} y={284} n={num('gate')} />
        <Marker x={118} y={140} n={num('court')} />
        <Marker x={214} y={176} n={num('mosque')} />
        <Marker x={67} y={200} n={num('stables')} />
        <Marker x={293} y={245} n={num('bath')} />
        <Marker x={116} y={40} n={num('hall')} />
      </g>
    </>
  )
}

function Safavid({ sel, onPick, num }) {
  const cells = []
  // Otaqlar halqası: yuxarı/aşağı (x boyunca) və sol/sağ (y boyunca) bölmələr; eyvan yerləri boş qalır
  for (const x of range(78, 262, 26)) {
    if (Math.abs(x + 13 - 180) > 26) { cells.push(<rect key={`t${x}`} x={x} y="34" width="26" height="30" className="cv-cell" />); cells.push(<rect key={`b${x}`} x={x} y="236" width="26" height="30" className="cv-cell" />) }
  }
  for (const y of range(68, 206, 26)) {
    if (Math.abs(y + 13 - 150) > 26) { cells.push(<rect key={`l${y}`} x="44" y={y} width="30" height="26" className="cv-cell" />); cells.push(<rect key={`r${y}`} x="286" y={y} width="30" height="26" className="cv-cell" />) }
  }
  return (
    <>
      <rect x="40" y="30" width="280" height="240" className="cv-wall" />

      {/* 4. Otaqlar və bölmələr */}
      <Part id="rooms" sel={sel} onPick={onPick} hit={[{ x: 44, y: 34, width: 272, height: 30 }, { x: 44, y: 236, width: 272, height: 30 }, { x: 44, y: 64, width: 30, height: 172 }, { x: 286, y: 64, width: 30, height: 172 }]}>
        <g>{cells}</g>
      </Part>

      {/* 2. Düzbucaqlı həyət */}
      <Part id="court" sel={sel} onPick={onPick} hit={{ x: 76, y: 66, width: 208, height: 168 }}>
        <rect x="74" y="64" width="212" height="172" className="cv-open" />
        {range(84, 266, 26).map(x => <path key={`a${x}`} d={`M${x} 64 v5 M${x} 236 v-5`} className="cv-line" />)}
      </Part>

      {/* 3. Dörd eyvan — hər tərəfin ortasında böyük eyvan */}
      <Part id="iwan" sel={sel} onPick={onPick} hit={[{ x: 154, y: 34, width: 52, height: 34 }, { x: 154, y: 232, width: 52, height: 34 }, { x: 44, y: 124, width: 34, height: 52 }, { x: 282, y: 124, width: 34, height: 52 }]}>
        <rect x="154" y="34" width="52" height="34" className="cv-iwan" />
        <rect x="154" y="232" width="52" height="34" className="cv-iwan" />
        <rect x="44" y="124" width="34" height="52" className="cv-iwan" />
        <rect x="282" y="124" width="34" height="52" className="cv-iwan" />
      </Part>

      {/* 6. Su — həyətdə çeşmə/quyu (şərti yer) */}
      <Part id="water" sel={sel} onPick={onPick} hit={{ x: 164, y: 134, width: 32, height: 32 }}>
        <path d="M173 136 H187 L194 143 V157 L187 164 H173 L166 157 V143 Z" className="cv-basin" />
        <circle cx="180" cy="150" r="7" className="cv-water" />
      </Part>

      {/* 5. Künc qüllələri */}
      <Part id="towers" sel={sel} onPick={onPick} hit={[[40, 30], [320, 30], [40, 270], [320, 270]].map(([x, y]) => ({ x: x - 14, y: y - 14, width: 28, height: 28 }))}>
        {[[40, 30], [320, 30], [40, 270], [320, 270]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="13" className="cv-tower" />)}
      </Part>

      {/* 1. Baş qapı — cənub eyvanının önündə çıxıntılı portal */}
      <Part id="portal" sel={sel} onPick={onPick} hit={{ x: 146, y: 266, width: 68, height: 26 }}>
        <rect x="148" y="266" width="64" height="24" rx="2" className="cv-portal" />
        <rect x="170" y="264" width="20" height="26" className="cv-opening" />
      </Part>

      <g className="cv-marks">
        <Marker x={128} y={282} n={num('portal')} />
        <Marker x={118} y={100} n={num('court')} />
        <Marker x={180} y={51} n={num('iwan')} />
        <Marker x={104} y={49} n={num('rooms')} />
        <Marker x={40} y={30} n={num('towers')} />
        <Marker x={212} y={150} n={num('water')} />
      </g>
    </>
  )
}

export default function PlanArt({ variant, sel, onPick, order }) {
  const num = (id) => order.indexOf(id) + 1
  return (
    <svg viewBox="0 0 360 300" className={`cv-plan cv-plan--${variant}`} aria-hidden="true" focusable="false" data-testid="cv-plan-svg" data-variant={variant}>
      <rect width="360" height="300" className="cv-ground" />
      {variant === 'safavid'
        ? <Safavid sel={sel} onPick={onPick} num={num} />
        : <Seljuk sel={sel} onPick={onPick} num={num} />}
    </svg>
  )
}
