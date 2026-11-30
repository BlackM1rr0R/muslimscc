// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — «İslam və iman: ayrı gələndə / birlikdə gələndə» (IslamQA 148793, 49023; Dürər 2623).
// İki düymə (aria-pressed). Sxem: ayrı — bir dairə «İslam = İman»; birlikdə — iman dairəsi İslamın
// içində kiçilir (zahir / batin). Hərəkət: yalnız transform/opacity, sonlu; azaldılmış hərəkətdə yoxdur.
// İzah panelləri üst-üstə (grid-area 1/1) — rejim dəyişəndə hündürlük sabitdir; seçimin başlığı ayrıca aria-live sətrində oxunur.
// Prerender = ilk render: «birlikdə» (Cəbrayıl hədisindəki işlənmə).
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import TwSources from '../tawheed/TwSources'
import { DlAyahRange } from './DlAyahs'
import { HadithLinks } from './DlLinks'
import { DL_RELATION, srcList } from './deenData'

const MODES = ['together', 'apart']

export default function RelationToggle({ t, lang, tr, err }) {
  const [mode, setMode] = useState('together')
  const s = t.relSvg
  return (
    <div className="dl-rel" data-testid="dl-rel" data-mode={mode}>
      <div className="dl-rel__top">
        <svg className="dl-rel__svg" viewBox="0 0 240 200" aria-hidden="true" focusable="false">
          <circle className="dl-rel__outer" cx="120" cy="100" r="90" />
          <circle className="dl-rel__inner" cx="120" cy="100" r="90" />
          <g className="dl-rel__lbl dl-rel__lbl--both"><text x="120" y="106" textAnchor="middle">{s.both}</text></g>
          <g className="dl-rel__lbl dl-rel__lbl--pair">
            <text x="120" y="36" textAnchor="middle">{s.outer}</text>
            <text x="120" y="54" textAnchor="middle" className="dl-rel__sub">{s.zahir}</text>
            <text x="120" y="136" textAnchor="middle">{s.inner}</text>
            <text x="120" y="154" textAnchor="middle" className="dl-rel__sub">{s.batin}</text>
          </g>
        </svg>
        <div className="dl-rel__seg" role="group" aria-label={t.relLabel}>
          {MODES.map(m => (
            <button key={m} type="button" className={`ui-chip dl-rel__btn${mode === m ? ' is-on' : ''}`}
              data-testid="dl-rel-btn" data-mode={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {t.relModes[m].btn}
            </button>
          ))}
        </div>
      </div>
      <p className="ui-sr-only" aria-live="polite" data-testid="dl-rel-status">{t.relModes[mode].h}</p>
      <div className="dl-rel__panels">
        {MODES.map(m => {
          const on = m === mode
          const d = DL_RELATION[m]
          return (
            <div key={m} className="ui-card dl-rel__panel" data-testid="dl-rel-panel" data-mode={m} data-on={on ? 'true' : 'false'}
              aria-hidden={on ? undefined : 'true'}>
              <h3 className="dl-rel__h">{t.relModes[m].h}</h3>
              <p>{t.relModes[m].text}</p>
              <div className="dl-ayahs">{d.refs.map(r => <DlAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}</div>
              <HadithLinks ids={d.hadith} lang={lang} t={t} />
              <TwSources items={srcList(d.src)} title={t.sources} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
