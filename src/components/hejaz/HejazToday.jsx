// ═══════════════════════════════════════════════════════
// /hejaz-railway — «Bu gün nə qalıb»: siyahı düymələri (aria-pressed) və kart (aria-live).
// • Prerender = ilk render: birinci yer (Mədinə muzeyi).
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import HjSources from './HjSources'
import { HJ_TODAY, srcList } from './hejazData'

export default function HejazToday({ t }) {
  const [sel, setSel] = useState(HJ_TODAY[0].id)
  const ex = HJ_TODAY.find(e => e.id === sel)
  const et = t.today[sel]
  return (
    <div className="hj-ex" data-testid="hj-today">
      <ol className="hj-ex__list">
        {HJ_TODAY.map((e, i) => (
          <li key={e.id}>
            <button type="button" className="hj-chip" aria-pressed={sel === e.id} aria-controls="hj-today-card"
              onClick={() => setSel(e.id)} data-testid="hj-place" data-place={e.id}>
              <span className="hj-chip__n" aria-hidden="true">{i + 1}</span>
              <span>{t.today[e.id].name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div id="hj-today-card" className="ui-card hj-panel" data-testid="hj-today-card" data-place={sel}>
        <div aria-live="polite">
          <h3 className="hj-panel__h">{et.name}</h3>
          <dl className="hj-dl">
            <div><dt>{t.placeLabel}</dt><dd>{et.place}</dd></div>
          </dl>
          <p>{et.text}</p>
        </div>
        <HjSources items={srcList(ex.src)} title={t.sources} />
      </div>
    </div>
  )
}
