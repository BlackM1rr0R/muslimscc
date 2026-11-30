// ═══════════════════════════════════════════════════════
// /hejaz-railway — SXEMATİK xəritə (SVG): dənizlər, Dəməşq → Mədinə xətti, stansiyalar, Hayfa qolu, tikilməmiş
// Məkkə hissəsi (qırıq xətt) və qatar işarəsi. Canlı varlıq (insan, heyvan) yoxdur — yalnız xətt və qatar.
// • year — seçilmiş tikinti ili: o ilə qədər çəkilən hissə bütöv, qalanı solğun qırıq xətt.
// • trainRef — qatarın <g> elementi; animasiya zamanı transform birbaşa DOM-da dəyişir (React yenidən çəkmir).
//   trainP — sabit vəziyyət (prerender = 0, Dəməşq).
// • Toxunma: stansiyaya klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import {
  MAP, proj, SEAS, HJ_STATIONS, LINE_PTS, HAIFA, MAKKAH, builtIndex, haifaBuilt, pointAt, ptsD,
} from './hejazData'

const poly = (ll) => `${ll.map((p, i) => `${i ? 'L' : 'M'}${proj(p).join(' ')}`).join(' ')} Z`
const DERAA = proj(HJ_STATIONS[1].ll)
const MEDINA = proj(HJ_STATIONS[HJ_STATIONS.length - 1].ll)
const HAIFA_XY = proj(HAIFA)
const MAKKAH_XY = proj(MAKKAH)

export function Train() {
  return (
    <g className="hj-train__body">
      <circle r="13" className="hj-train__halo" />
      <rect x="-10" y="-7" width="20" height="9" rx="2" />
      <rect x="-7" y="-11" width="3" height="4" />
      <rect x="3" y="-11" width="7" height="4" rx="1" />
      <circle cx="-6" cy="3.5" r="2.2" className="hj-train__wheel" />
      <circle cx="0" cy="3.5" r="2.2" className="hj-train__wheel" />
      <circle cx="6" cy="3.5" r="2.2" className="hj-train__wheel" />
    </g>
  )
}

export default function HejazMap({ year, sel, onPick, trainRef, trainP, passed, t }) {
  const bi = builtIndex(year)
  const built = LINE_PTS.slice(0, bi + 1)
  const future = LINE_PTS.slice(bi)
  const tp = pointAt(trainP)
  return (
    <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="hj-svg" aria-hidden="true" focusable="false" direction="ltr" data-testid="hj-svg">
      <rect width={MAP.w} height={MAP.h} className="hj-land" />
      {Object.entries(SEAS).map(([k, ll]) => <path key={k} d={poly(ll)} className="hj-sea" />)}
      <text x={proj([33.1, 33.72])[0]} y={proj([33.1, 33.72])[1]} className="hj-sea__label">{t.seas.med}</text>
      <text x={proj([35.7, 25.4])[0]} y={proj([35.7, 25.4])[1]} className="hj-sea__label" transform={`rotate(-48 ${proj([35.7, 25.4]).join(' ')})`}>{t.seas.red}</text>

      {/* Tikilməmiş Məkkə hissəsi (planlaşdırılıb) */}
      <path d={ptsD([MEDINA, MAKKAH_XY])} className="hj-line hj-line--planned" data-testid="hj-makkah" />
      <circle cx={MAKKAH_XY[0]} cy={MAKKAH_XY[1]} r="4" className="hj-place" />
      <text x={MAKKAH_XY[0] - 8} y={MAKKAH_XY[1] + 4} textAnchor="end" className="hj-place__label">{t.places.makkah}</text>

      {/* Hayfa qolu */}
      <path d={ptsD([DERAA, HAIFA_XY])} className={`hj-line hj-line--branch${haifaBuilt(year) ? '' : ' is-future'}`} data-testid="hj-haifa" data-built={haifaBuilt(year) ? 'yes' : 'no'} />
      <circle cx={HAIFA_XY[0]} cy={HAIFA_XY[1]} r="3.5" className="hj-place" />
      <text x={HAIFA_XY[0] - 7} y={HAIFA_XY[1] - 6} textAnchor="end" className="hj-place__label">{t.places.haifa}</text>

      {/* Əsas xətt: çəkilmiş və hələ çəkilməmiş hissə */}
      {future.length > 1 && <path d={ptsD(future)} className="hj-line hj-line--future" />}
      {built.length > 1 && <path key={year} d={ptsD(built)} pathLength="1" className="hj-line hj-line--built" data-testid="hj-built" />}
      {built.length > 1 && <path d={ptsD(built)} className="hj-line hj-line--ties" />}

      {/* Stansiyalar */}
      {HJ_STATIONS.map((s, i) => {
        const [x, y] = proj(s.ll)
        const on = i <= bi
        const lx = s.side === 'start' ? x - 9 : x + 9
        const ly = y + 4 + (s.dy || 0)
        // Toxunma sahəsi nöqtədən yazıya qədər uzanır (yazının tərəfinə) — yaxın stansiyalar (Mədain-Saleh/əl-Üla) üst-üstə düşmür
        const hx = s.side === 'start' ? x - 96 : x - 6
        return (
          <g key={s.id} className={`hj-st${on ? ' is-built' : ''}${sel === s.id ? ' is-on' : ''}${passed >= i ? ' is-passed' : ''}${s.major ? '' : ' is-minor'}`}
            data-station={s.id} onClick={() => onPick(s.id)}>
            <rect x={hx} y={ly - 14} width="102" height="20" rx="6" className="hj-hit" />
            <circle cx={x} cy={y} r={s.major ? 5.5 : 4} className="hj-st__dot" />
            <circle cx={x} cy={y} r="10" className="hj-st__ring" />
            <text x={lx} y={ly} textAnchor={s.side === 'start' ? 'end' : 'start'} className="hj-st__label">{t.stations[s.id].name}</text>
          </g>
        )
      })}

      {/* Qatar */}
      <g ref={trainRef} className="hj-train" transform={`translate(${tp.x} ${tp.y})`} data-testid="hj-train">
        <Train />
      </g>
    </svg>
  )
}
