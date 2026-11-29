// ═══════════════════════════════════════════════════════
// /minbar — «Kündəkari: mismarsız və yapışqansız» (TDV «Kündekârî»; Met — Məmlük minbər qapıları).
// • Lövhə: səkkizbucaq və kvadrat parçalar, çıtalar arasında; lif istiqaməti ştrixlə göstərilir
//   (qonşu parçalarda əks). «Hissələrə ayır» — parçalar mərkəzdən uzaqlaşır (transform keçidi).
// • «Rütubət»: bütöv taxta əyilir, kündəkari lövhədə parçalar azca genişlənir, lövhə düz qalır
//   (iki hazır forma arasında opacity/transform keçidi; azaldılmış hərəkətdə ani).
// • Prerender = ilk render: yığılmış, quru. Status role=status ilə; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useId, useMemo, useState } from 'react'
import Icon from '../Icon'
import MbSources from './MbSources'
import { kundekariPieces, explodeOffset, PANEL } from './minbarGeom'
import { MB_IMITATIONS, srcList } from './minbarData'

const STRIP = [0, 1, 2, 3, 4].map(i => ({ id: i, x: 166 + i * 25, grain: i % 2 ? -45 : 45 }))

export default function Kundekari({ t }) {
  const uid = useId().replace(/:/g, '')
  const pieces = useMemo(() => kundekariPieces(), [])
  const [open, setOpen] = useState(false)
  const [humid, setHumid] = useState(false)
  const status = open ? t.kStatusOpen : humid ? t.kStatusHumid : t.kStatusDry
  const fillOf = (p) => (p.kind === 'sq' ? `url(#g0${uid})` : p.grain > 0 ? `url(#gp${uid})` : `url(#gm${uid})`)
  return (
    <div className="mb-k" data-testid="mb-kundekari" data-open={open ? 'on' : 'off'} data-humid={humid ? 'on' : 'off'}>
      <figure className="ui-card mb-k__fig">
        <div className="mb-k__controls">
          <button type="button" className={`ui-btn ${open ? 'ui-btn--secondary' : 'ui-btn--primary'} mb-k__btn`} aria-pressed={open}
            onClick={() => setOpen(o => !o)} data-testid="mb-k-open">
            <Icon name={open ? 'columns' : 'sparkle'} size={18} /> {open ? t.kAssemble : t.kExplode}
          </button>
          <button type="button" className="ui-btn ui-btn--secondary mb-k__btn" aria-pressed={humid}
            onClick={() => setHumid(h => !h)} data-testid="mb-k-humid">
            <Icon name="drop" size={18} /> {humid ? t.kDry : t.kHumid}
          </button>
        </div>
        <svg viewBox={`-24 -24 ${PANEL.w + 48} ${PANEL.h + 48}`} className={`mb-k__svg${open ? ' is-open' : ''}`} aria-hidden="true" focusable="false" data-testid="mb-k-panel">
          <defs>
            {[['gp', 45], ['gm', -45], ['g0', 0]].map(([k, a]) => (
              <pattern key={k} id={`${k}${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={`rotate(${a})`}>
                <rect width="6" height="6" className={`mb-k__wood${k === 'g0' ? ' mb-k__wood--light' : ''}`} />
                <path d="M0 3 H6" className="mb-k__grain" />
              </pattern>
            ))}
          </defs>
          <rect x="0" y="0" width={PANEL.w} height={PANEL.h} className="mb-k__frame" />
          {pieces.map(p => {
            const [dx, dy] = open ? explodeOffset(p) : [0, 0]
            return (
              <g key={p.id} className="mb-k__piece" style={{ transform: `translate(${dx}px, ${dy}px)` }} data-piece={p.kind}>
                <path d={p.d} fill={fillOf(p)} className="mb-k__shape" />
                {p.kind === 'oct' && <circle cx={p.cx} cy={p.cy} r="9" className="mb-k__rosette" />}
              </g>
            )
          })}
        </svg>
        <svg viewBox="0 0 300 110" className={`mb-k__cmp${humid ? ' is-humid' : ''}`} aria-hidden="true" focusable="false" data-testid="mb-k-compare">
          <defs>
            <pattern id={`gs${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" className="mb-k__wood" /><path d="M0 3 H6" className="mb-k__grain" />
            </pattern>
          </defs>
          <path d="M10 46 H140 V64 H10 Z" fill={`url(#gs${uid})`} className="mb-k__board mb-k__board--flat" />
          <path d="M10 36 Q75 62 140 36 V54 Q75 80 10 54 Z" fill={`url(#gs${uid})`} className="mb-k__board mb-k__board--warp" />
          <rect x="160" y="44" width="130" height="22" className="mb-k__frame" />
          {STRIP.map(s => (
            <rect key={s.id} x={s.x} y="47" width="20" height="16" fill={`url(#${s.grain > 0 ? 'gp' : 'gm'}${uid})`} className="mb-k__chip" />
          ))}
        </svg>
        <div className="mb-k__labels" aria-hidden="true"><span>{t.kSolid}</span><span>{t.kPanel}</span></div>
        <p className="mb-status" role="status" data-testid="mb-k-status">{status}</p>
        <figcaption className="mb-stage__cap"><span className="ui-sr-only">{t.kArtLabel}. </span><small>{t.kSchematic}</small></figcaption>
      </figure>
      <div className="mb-k__side">
        <div className="ui-card mb-panel">
          <p>{t.kText}</p>
          <p className="mb-panel__note">{t.kMet}</p>
          <MbSources items={srcList(['tdvKundekari', 'metDoors'])} title={t.sources} />
        </div>
        <h3 className="mb-sub">{t.kTypesTitle}</h3>
        <ol className="mb-types" data-testid="mb-k-types">
          {MB_IMITATIONS.map(({ id }) => (
            <li key={id} className="ui-card mb-type" data-type={id}>
              <h4 className="mb-type__h">{t.kTypes[id].name}</h4>
              <p>{t.kTypes[id].text}</p>
            </li>
          ))}
        </ol>
        <p className="mb-note">{t.kTypesNote}</p>
        <MbSources items={srcList(['tdvKundekari'])} title={t.sources} />
      </div>
    </div>
  )
}
