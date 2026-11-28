// ═══════════════════════════════════════════════════════
// Osmanlı hilyə lövhəsinin SXEMİ (HTML + SVG). Quruluş — TDV İslâm Ansiklopedisi «Hilye».
// • Başmaqamda bəsmələ (Fatihə 1:1) və ayə zolağında Ənbiya 21:107 — saytın Quran mətnindən (gen.js).
// • Göbəkdəki mətn ŞƏKİLDƏ YAZI DEYİL — boz mücərrəd xətlər (hədis mətni göstərilmir).
// • Künclərdə dörd xəlifənin adı (ərəbcə ad). Ətək — sadə xətlər, qoltuqlar — həndəsi bəzək. Canlı varlıq yoxdur.
// • Yığılma: hissələr bir-bir görünür (CSS, bir dəfə); azaldılmış hərəkətdə statik, tam yığılmış.
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { KH_AR } from '../../data/kiswaHilyeAyahs.gen'
import { HL_CALIPHS } from '../../data/kiswaHilye'

// Göbəyin boz «sətirləri»: dairənin içində, sözlər kimi boşluqlarla (yazı deyil)
const R = 70, CX = 100, CY = 96
export const GOBEK_LINES = (() => {
  const out = []
  for (let y = CY - R + 14, k = 0; y <= CY + R - 12; y += 9, k++) {
    const half = Math.sqrt(R * R - (y - CY) ** 2) - 9
    if (half < 10) continue
    const a = CX - half, b = CX + half
    // 2–3 «söz» qrupu, boşluqların yeri sətirdən sətirə dəyişir
    const cuts = k % 3 === 0 ? [0.38, 0.45] : k % 3 === 1 ? [0.22, 0.28, 0.62, 0.68] : [0.55, 0.61]
    const pts = [0, ...cuts, 1]
    for (let i = 0; i < pts.length; i += 2) {
      out.push({ x1: +(a + (b - a) * pts[i]).toFixed(1), x2: +(a + (b - a) * pts[i + 1]).toFixed(1), y })
    }
  }
  return out
})()

function Star() {
  // səkkizguşəli həndəsi ulduz (bəzək)
  return (
    <svg viewBox="0 0 40 40" className="hl-star" focusable="false">
      <rect x="10" y="10" width="20" height="20" />
      <rect x="10" y="10" width="20" height="20" transform="rotate(45 20 20)" />
      <circle cx="20" cy="20" r="4" />
    </svg>
  )
}

export default function HilyeArt({ sel, onPick, caliphNames }) {
  const on = (id) => (sel === id ? ' is-on' : '')
  const onClick = (e) => {
    const el = e.target.closest?.('[data-part]')
    if (el) onPick(el.getAttribute('data-part'))
  }
  return (
    <div className="hl-art" aria-hidden="true" onClick={onClick}>
      <div className={`hl-p hl-pervaz${on('pervaz')}`} data-part="pervaz" style={{ '--d': 0 }}>
        <div className="hl-pervaz-in">
          <div className={`hl-p hl-basmakam${on('basmakam')}`} data-part="basmakam" style={{ '--d': 1 }}>
            <p className="hl-basmala" lang="ar" dir="rtl">{KH_AR['1:1']}</p>
          </div>

          <div className="hl-mid">
            <svg viewBox="0 0 200 200" className="hl-disc" focusable="false">
              <defs>
                <mask id="hl-crescent-mask">
                  <rect width="200" height="200" fill="#000" />
                  <circle cx="100" cy="106" r="94" fill="#fff" />
                  <circle cx="100" cy="94" r="84" fill="#000" />
                </mask>
              </defs>
              <g className={`hl-p hl-gobek${on('gobek')}`} data-part="gobek" style={{ '--d': 2 }}>
                <circle cx={CX} cy={CY} r={R + 4} className="hl-gobek__bg" />
                <circle cx={CX} cy={CY} r={R + 4} className="hl-gobek__ring" />
                {GOBEK_LINES.map((l, i) => (
                  <line key={i} x1={l.x1} x2={l.x2} y1={l.y} y2={l.y} pathLength="1" className="hl-line" style={{ '--i': i }} />
                ))}
              </g>
              <g className={`hl-p hl-hilal${on('hilal')}`} data-part="hilal" style={{ '--d': 3 }}>
                <rect width="200" height="200" mask="url(#hl-crescent-mask)" className="hl-hilal__fill" />
              </g>
            </svg>
            {HL_CALIPHS.map((c, i) => (
              <div key={c.id} className={`hl-p hl-caliph hl-caliph--${i}${on('halife')}`} data-part="halife" style={{ '--d': 4 + i * 0.35 }}
                title={caliphNames?.[c.id]}>
                <span lang="ar" dir="rtl">{c.ar}</span>
              </div>
            ))}
          </div>

          <div className={`hl-p hl-ayet${on('ayet')}`} data-part="ayet" style={{ '--d': 6 }}>
            <p lang="ar" dir="rtl">{KH_AR['21:107']}</p>
          </div>

          <div className="hl-bottom">
            <div className={`hl-p hl-koltuk${on('koltuk')}`} data-part="koltuk" style={{ '--d': 7.5 }}><Star /></div>
            <div className={`hl-p hl-etek${on('etek')}`} data-part="etek" style={{ '--d': 7 }}>
              <svg viewBox="0 0 120 40" focusable="false">
                {[10, 20, 30].map((y, i) => <line key={y} x1={14 + i * 8} x2={106 - i * 8} y1={y} y2={y} className="hl-line hl-line--etek" pathLength="1" style={{ '--i': i }} />)}
              </svg>
            </div>
            <div className={`hl-p hl-koltuk${on('koltuk')}`} data-part="koltuk" style={{ '--d': 7.5 }}><Star /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
