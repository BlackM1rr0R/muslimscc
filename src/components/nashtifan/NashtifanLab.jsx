// ═══════════════════════════════════════════════════════
// /nashtifan — interaktiv dəyirman: küləyin istiqaməti (8), gücü (km/saat), girişdəki həsir.
// • Prerender = ilk render: şimaldan 35 km/saat, həsir açıq. Azaldılmış hərəkət mount-dan sonra (useReduced).
// • Status (role=status) hər dəyişiklikdə bir cümlədir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import NashtifanArt from './NashtifanArt'
import CraftSources from '../craft/CraftSources'
import { useReduced } from '../../motion/reduced.js'
import { DIRS, MATS, MAX_WIND, NS_SRC, stateFor } from './nashtifanModel'

export default function NashtifanLab({ t }) {
  const reduced = useReduced('decor')
  const [dir, setDir] = useState('n')
  const [speed, setSpeed] = useState(35)
  const [mat, setMat] = useState('open')
  const wind = { dir, speed, mat }
  return (
    <figure className="ui-card crf-stage" data-testid="nst-lab">
      <div className="crf-controls">
        <div className="crf-group" role="group" aria-labelledby="nst-dir-l">
          <span id="nst-dir-l" className="crf-group__l"><Icon name="wind" size={16} /> {t.dirLabel}</span>
          <div className="crf-seg">
            {DIRS.map(d => (
              <button key={d} type="button" className="crf-opt" aria-pressed={dir === d} onClick={() => setDir(d)} data-testid="nst-dir" data-dir={d}>{t.dirs[d]}</button>
            ))}
          </div>
        </div>
        <label className="crf-range">
          <span className="crf-group__l">{t.speedLabel}: <b className="ui-num" data-testid="nst-speed-v">{t.speed(speed)}</b></span>
          <input type="range" min="0" max={MAX_WIND} step="5" value={speed} aria-valuetext={t.speed(speed)} onChange={(e) => setSpeed(Number(e.target.value))} data-testid="nst-speed" />
        </label>
        <div className="crf-group" role="group" aria-labelledby="nst-mat-l">
          <span id="nst-mat-l" className="crf-group__l">{t.matLabel}</span>
          <div className="crf-seg">
            {MATS.map(m => (
              <button key={m} type="button" className="crf-opt" aria-pressed={mat === m} onClick={() => setMat(m)} data-testid="nst-mat-opt" data-mat={m}>{t.mats[m]}</button>
            ))}
          </div>
        </div>
      </div>
      <NashtifanArt wind={wind} reduced={reduced} t={t} />
      <p className="crf-status" role="status" data-testid="nst-status">{t.status[stateFor(wind)]}</p>
      <CraftSources items={[NS_SRC.nasa, NS_SRC.asbad]} title={t.sources} />
      <figcaption className="crf-cap">
        <span className="ui-sr-only">{t.artLabel}. </span>
        <small>{t.schematic}</small>
        {reduced && <small data-testid="nst-reduced">{t.reduced}</small>}
      </figcaption>
    </figure>
  )
}
