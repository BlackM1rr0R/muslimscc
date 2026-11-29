// ═══════════════════════════════════════════════════════
// /manuscript — hazırlanan mushaf səhifəsinin SXEMİ (SVG, viewBox 0 0 300 400). Şəkil aria-hidden:
// klaviatura/ekran oxuyucu yolu səhifədəki düymələrdir.
// • Qatlar addıma görə yığılır: səth → (sınaq kağızı: mürəkkəb, qələm) → sətir xətləri → yazı → təzhib → cild.
// • Quran mətni YALNIZ saytın datasından: bəsmələ (KH_AR['1:1']) və surə adı (surahName → «سورة …»).
//   Qalan sətirlər strokePath() — mücərrəd xətdir, hərf deyil.
// • Canlı varlıq yoxdur: həndəsi rozetlər, dairəvi «çiçək» ləkələri, şəmsə.
// • Hərəkət CSS-dədir (ManuscriptPage.css): bir dəfəlik, sonlu; azaldılmış hərəkətdə statik son görünüş.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { BLOCK, CUT_DRAW, HEAD, LINES, PAGE, lineGroups, strokePath } from './manuscriptData'

const GOLD = '#c9a03c', GOLD_L = '#ecd27e', LAPIS = '#1f3f8f', INKLINE = '#3b2a12', RED = '#b3261e'

// Perqamentin bir az qeyri-düz kənarı (deterministik)
const PARCH_EDGE = (() => {
  const { x, y, w, h } = PAGE
  const pts = []
  const jag = (i) => [1.6, -1.2, 2.1, -0.6, 0.9, -1.8, 1.2, -0.4][i % 8]
  for (let i = 0; i <= 10; i++) pts.push([x + (w * i) / 10, y + jag(i)])
  for (let i = 1; i <= 14; i++) pts.push([x + w + jag(i + 3), y + (h * i) / 14])
  for (let i = 9; i >= 0; i--) pts.push([x + (w * i) / 10, y + h + jag(i + 5)])
  for (let i = 13; i >= 1; i--) pts.push([x + jag(i + 1), y + (h * i) / 14])
  return 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L') + ' Z'
})()
const SPOTS = [[64, 40], [212, 62], [250, 150], [44, 220], [150, 300], [236, 352], [100, 360], [180, 30]]

function Rosette({ cx, cy, r = 5, layer }) {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315]
  return (
    <g className="ms-rosette">
      {layer >= 1 && <circle cx={cx} cy={cy} r={r} className="ms-design" />}
      {layer >= 2 && <circle cx={cx} cy={cy} r={r} fill={GOLD} className="ms-fade" />}
      {layer >= 3 && <circle cx={cx} cy={cy} r={r * 0.38} fill={RED} className="ms-fade" />}
      {layer >= 4 && <circle cx={cx} cy={cy} r={r} fill="none" stroke={INKLINE} strokeWidth=".6" className="ms-fade" />}
      {layer >= 5 && petals.map(a => (
        <circle key={a} cx={+(cx + Math.cos((a * Math.PI) / 180) * (r + 1.8)).toFixed(2)} cy={+(cy + Math.sin((a * Math.PI) / 180) * (r + 1.8)).toFixed(2)} r=".9" fill={LAPIS} className="ms-fade" />
      ))}
    </g>
  )
}

/** Sınaq kağızı (mürəkkəb və qələm addımları): romb nöqtələr (ölçü vahidi) və bir ştrix — cari rəng və kəsiklə */
function TrialScrap({ color, cut }) {
  if (!color) return null
  const a = CUT_DRAW[cut] ?? CUT_DRAW.middle
  return (
    <g className="ms-scrap ms-fade" transform="rotate(-4 232 336)">
      <rect x="186" y="300" width="92" height="70" rx="2" className="ms-scrap__paper" />
      {[0, 1, 2].map(i => (
        <rect key={i} x={204 - 4} y={312 + i * 12 - 4} width="8" height="8" fill={color} transform={`rotate(${45 + a / 3} 204 ${312 + i * 12})`} />
      ))}
      <path d={`M266 ${318 + a / 4} q-14 -10 -28 2 q-8 8 -2 18`} fill="none" stroke={color} strokeWidth={4.2 - a / 14} strokeLinecap="square" />
    </g>
  )
}

function Book({ folded, labels }) {
  const X = 100, Y = 52, W = 178, H = 280
  return (
    <g className="ms-book ms-fade">
      {/* Arxa qapağın davamı: sərtab (ön kənar) və miqləb (üçbucaq) — açıq vəziyyətdə solda düz yatır */}
      <g className={`ms-flap${folded ? ' is-folded' : ''}`}>
        <path d={`M${X - 12} ${Y + 40} L22 ${Y + H / 2} L${X - 12} ${Y + H - 40} Z`} className="ms-leather" />
        <path d={`M${X - 20} ${Y + 64} L44 ${Y + H / 2} L${X - 20} ${Y + H - 64} Z`} fill="none" stroke={GOLD} strokeWidth="1.2" />
        <circle cx={X - 34} cy={Y + H / 2} r="7" fill="none" stroke={GOLD} strokeWidth="1.2" />
        <text x={44} y={Y + H - 50} className="ms-label" textAnchor="middle">{labels?.mikleb}</text>
      </g>
      <rect x={X - 12} y={Y} width="12" height={H} rx="2" className="ms-leather ms-leather--edge" />
      <text x={X - 6} y={Y + H + 18} className="ms-label" textAnchor="middle">{labels?.sertab}</text>
      {/* Ön qapaq: dəri, naxış basılmış haşiyə, künc parçaları, şəmsə */}
      <rect x={X} y={Y} width={W} height={H} rx="3" className="ms-leather" />
      <rect x={X + W} y={Y + 2} width="7" height={H - 4} rx="2" className="ms-leather ms-leather--spine" />
      <rect x={X + 10} y={Y + 10} width={W - 20} height={H - 20} fill="none" stroke={GOLD} strokeWidth="1.2" />
      <rect x={X + 15} y={Y + 15} width={W - 30} height={H - 30} fill="none" stroke={GOLD} strokeWidth=".6" />
      {[[X + 15, Y + 15, 1, 1], [X + W - 15, Y + 15, -1, 1], [X + 15, Y + H - 15, 1, -1], [X + W - 15, Y + H - 15, -1, -1]].map(([cx, cy, sx, sy], i) => (
        <path key={i} d={`M${cx} ${cy + sy * 30} Q${cx + sx * 6} ${cy + sy * 6} ${cx + sx * 30} ${cy}`} fill="none" stroke={GOLD} strokeWidth="1.2" />
      ))}
      <g className="ms-semse">
        <ellipse cx={X + W / 2} cy={Y + H / 2} rx="36" ry="58" fill={GOLD} opacity=".18" />
        <ellipse cx={X + W / 2} cy={Y + H / 2} rx="36" ry="58" fill="none" stroke={GOLD} strokeWidth="1.4" />
        <ellipse cx={X + W / 2} cy={Y + H / 2} rx="24" ry="42" fill="none" stroke={GOLD} strokeWidth=".8" />
        {[-1, 1].map(s => <path key={s} d={`M${X + W / 2} ${Y + H / 2 + s * 58} v${s * 14}`} stroke={GOLD} strokeWidth="1.4" />)}
      </g>
      <text x={X + W / 2} y={Y + H / 2 + 4} className="ms-label ms-label--on" textAnchor="middle">{labels?.semse}</text>
    </g>
  )
}

/**
 * step — 0…6; surface — 'paper' | 'parchment'; trialColor — sınaq rəngi (mürəkkəb addımı);
 * write — { color, from? }; cut; pass — yazı addımında görünən qat sayı (1…3); illum — təzhib qatları (1…5);
 * folded — cild qapağı; basmala, heading — saytın datasından mətn; labels — cild hissələrinin adları.
 */
export default function ManuscriptArt({ step, surface, trialColor, write, cut, pass = 3, illum = 5, folded, basmala, heading, labels }) {
  const uid = useId().replace(/:/g, '')
  const book = step >= 6
  const showPass = step === 4 ? pass : 3
  const layer = step === 5 ? illum : 5
  const sw = { straight: 2.5, middle: 2.1, oblique: 1.7 }[cut] || 2.1
  const ox = write?.from ? { '--from': write.from, '--to': write.color } : null
  const { x0, x1 } = BLOCK
  return (
    <svg viewBox="0 0 300 400" className="ms-svg" aria-hidden="true" focusable="false" data-surface={surface} data-step={step}>
      <defs>
        <linearGradient id={`p${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7efdc" /><stop offset=".55" stopColor="#f1e6cc" /><stop offset="1" stopColor="#e9dcbd" />
        </linearGradient>
        <linearGradient id={`r${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ecd9ae" /><stop offset=".5" stopColor="#e3cc98" /><stop offset="1" stopColor="#d7bd86" />
        </linearGradient>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GOLD_L} /><stop offset=".55" stopColor={GOLD} /><stop offset="1" stopColor="#9d7a26" />
        </linearGradient>
      </defs>

      {!book && (
        <g className="ms-page">
          {/* 1. Səth */}
          {surface === 'parchment'
            ? <g key="parch" className="ms-fade"><path d={PARCH_EDGE} fill={`url(#r${uid})`} className="ms-sheet" />
                {SPOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.1 : 1.8} className="ms-spot" />)}</g>
            : <g key="paper" className="ms-fade"><rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx="2" fill={`url(#p${uid})`} className="ms-sheet" />
                <path d={`M${PAGE.x + 20} ${PAGE.y + 30} L${PAGE.x + 120} ${PAGE.y + 8}`} className="ms-sheen" /></g>}

          {/* 2–3. Sınaq kağızı */}
          {(step === 1 || step === 2) && <TrialScrap color={trialColor} cut={cut} />}

          {/* 4. Sətir xətləri (mıstar) */}
          {step >= 3 && (
            <g className="ms-rules">
              {LINES.map((y, i) => <path key={y} d={`M${x0} ${y} H${x1}`} pathLength="1" className="ms-rule" style={{ '--i': i }} />)}
            </g>
          )}

          {/* 5. Yazı: bəsmələ (saytın mətni) + mücərrəd sətirlər; hərəkələr; qırmızı işarələr */}
          {step >= 4 && (
            <g className={`ms-writing${ox ? ' is-ox' : ''}`} style={ox || undefined}>
              <text x={(x0 + x1) / 2} y={LINES[0] - 3} textAnchor="middle" direction="rtl" lang="ar" className="ms-basmala" fill={write?.color}>{basmala}</text>
              {LINES.slice(1).map((y, k) => {
                const i = k + 1
                const { groups } = lineGroups(i)
                return groups.map((g, j) => (
                  <path key={`${i}-${j}`} d={strokePath(g.b, g.a, y - 2, i + j)} pathLength="1" fill="none" stroke={write?.color} strokeWidth={sw}
                    strokeLinecap="round" strokeLinejoin="round" className="ms-stroke" style={{ '--i': i * 0.6 + j * 0.2 }} />
                ))
              })}
              {showPass >= 2 && LINES.slice(1).map((y, k) => (
                <g key={`h${y}`} className="ms-fade">
                  {[0.14, 0.37, 0.61, 0.85].map((f, j) => {
                    const x = x1 - (x1 - x0) * f + ((k + j) % 3) * 3
                    return <path key={j} d={`M${x.toFixed(1)} ${y - 14 + (j % 2)} l-3.4 1.6`} stroke={write?.color} strokeWidth=".9" strokeLinecap="round" />
                  })}
                </g>
              ))}
              {showPass >= 3 && LINES.slice(1).map((y, k) => (k % 3 === 1 ? <circle key={`m${y}`} cx={x0 + 24 + (k % 4) * 30} cy={y - 16} r="1.4" fill={RED} className="ms-fade" /> : null))}
            </g>
          )}

          {/* 6. Təzhib: başlıq lövhəsi, haşiyə (cetvel), dayanaq rozetləri, haşiyə medalyonu */}
          {step >= 5 && (
            <g className="ms-illum">
              {layer >= 5 && <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} fill={LAPIS} className="ms-fade" />}
              {layer >= 1 && <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} className="ms-design" />}
              {layer >= 1 && <rect x={x0 - 8} y={HEAD.y - 6} width={x1 - x0 + 16} height={LINES[LINES.length - 1] - HEAD.y + 18} className="ms-design" />}
              {layer >= 2 && (
                <g className="ms-fade">
                  <rect x={x0 - 8} y={HEAD.y - 6} width={x1 - x0 + 16} height={LINES[LINES.length - 1] - HEAD.y + 18} fill="none" stroke={`url(#g${uid})`} strokeWidth="2.2" />
                  <rect x={x0 - 5} y={HEAD.y - 3} width={x1 - x0 + 10} height={LINES[LINES.length - 1] - HEAD.y + 12} fill="none" stroke={GOLD} strokeWidth=".7" />
                  <rect x={HEAD.x + 28} y={HEAD.y + 6} width={HEAD.w - 56} height={HEAD.h - 12} rx={(HEAD.h - 12) / 2} fill={`url(#g${uid})`} />
                  <path d={`M${HEAD.x + 44} ${HEAD.y + 9} H${HEAD.x + 110}`} className="ms-burnish" />
                </g>
              )}
              {layer >= 3 && [HEAD.x + 13, HEAD.x + HEAD.w - 13].map(cx => (
                <g key={cx} className="ms-fade">
                  {[0, 90, 180, 270].map(a => <circle key={a} cx={+(cx + Math.cos((a * Math.PI) / 180) * 5).toFixed(2)} cy={+(HEAD.y + HEAD.h / 2 + Math.sin((a * Math.PI) / 180) * 5).toFixed(2)} r="3.6" fill={a % 180 ? '#d9534f' : '#e9b8b0'} />)}
                  <circle cx={cx} cy={HEAD.y + HEAD.h / 2} r="2.2" fill={GOLD_L} />
                </g>
              ))}
              {layer >= 4 && (
                <g className="ms-fade" fill="none" stroke={INKLINE} strokeWidth=".6">
                  <rect x={HEAD.x + 28} y={HEAD.y + 6} width={HEAD.w - 56} height={HEAD.h - 12} rx={(HEAD.h - 12) / 2} />
                  <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} />
                </g>
              )}
              {layer >= 2 && <text x={HEAD.x + HEAD.w / 2} y={HEAD.y + HEAD.h / 2 + 5} textAnchor="middle" direction="rtl" lang="ar" className="ms-heading ms-fade">{heading}</text>}
              {LINES.slice(1).map((y, k) => {
                const { stop } = lineGroups(k + 1)
                return stop ? <Rosette key={`r${y}`} cx={stop} cy={y - 4} r={4.2} layer={layer} /> : null
              })}
              {/* haşiyədə (kənarda) medalyon */}
              <Rosette cx={38} cy={LINES[5]} r={8} layer={layer} />
            </g>
          )}
        </g>
      )}

      {book && <Book folded={folded} labels={labels} />}
    </svg>
  )
}
