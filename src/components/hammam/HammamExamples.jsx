// ═══════════════════════════════════════════════════════
// /hammam — tanınmış hamamlar: siyahı düymələri (aria-pressed) və kart (aria-live).
// • Prerender = ilk render: birinci nümunə (Çemberlitaş). İl yoxdursa (mənbələr fərqli verir) — «tarix fərqlidir».
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import HmSources from './HmSources'
import { HM_EXAMPLES, srcList } from './hammamData'

export default function HammamExamples({ t }) {
  const [sel, setSel] = useState(HM_EXAMPLES[0].id)
  const ex = HM_EXAMPLES.find(e => e.id === sel)
  const et = t.examples[sel]
  return (
    <div className="hm-ex" data-testid="hm-examples">
      <ol className="hm-ex__list">
        {HM_EXAMPLES.map((e, i) => (
          <li key={e.id}>
            <button type="button" className="hm-chip" aria-pressed={sel === e.id} aria-controls="hm-ex-card"
              onClick={() => setSel(e.id)} data-testid="hm-example" data-example={e.id}>
              <span className="hm-chip__n" aria-hidden="true">{i + 1}</span>
              <span>{t.examples[e.id].name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div id="hm-ex-card" className="ui-card hm-panel" data-testid="hm-example-card" data-example={sel}>
        <div aria-live="polite">
          <h3 className="hm-panel__h">{et.name}</h3>
          <dl className="hm-dl">
            <div><dt>{t.yearLabel}</dt><dd className="ui-num">{ex.years || t.noDate}</dd></div>
            <div><dt>{t.founderLabel}</dt><dd>{et.founder}</dd></div>
            <div><dt>{t.placeLabel}</dt><dd>{et.place}</dd></div>
          </dl>
          <p>{et.text}</p>
          {et.note && <p className="hm-panel__note">{et.note}</p>}
        </div>
        <HmSources items={srcList(ex.src)} title={t.sources} />
      </div>
    </div>
  )
}
