// ═══════════════════════════════════════════════════════
// /badgir — nümunələr: siyahı düymələri (aria-pressed) və kart (aria-live).
// • Prerender = ilk render: birinci nümunə (Dövlətabad). Tarix yoxdursa — «tarix göstərilmir».
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import BgSources from './BgSources'
import { BG_EXAMPLES, srcList } from './badgirData'

export default function BadgirExamples({ t }) {
  const [sel, setSel] = useState(BG_EXAMPLES[0].id)
  const ex = BG_EXAMPLES.find(e => e.id === sel)
  const et = t.examples[sel]
  return (
    <div className="bg-ex" data-testid="bg-examples">
      <ol className="bg-ex__list">
        {BG_EXAMPLES.map((e, i) => (
          <li key={e.id}>
            <button type="button" className="bg-chip" aria-pressed={sel === e.id} aria-controls="bg-ex-card"
              onClick={() => setSel(e.id)} data-testid="bg-example" data-example={e.id}>
              <span className="bg-chip__n" aria-hidden="true">{i + 1}</span>
              <span>{t.examples[e.id].name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div id="bg-ex-card" className="ui-card bg-panel" data-testid="bg-example-card" data-example={sel}>
        <div aria-live="polite">
          <h3 className="bg-panel__h">{et.name}</h3>
          <dl className="bg-dl">
            <div><dt>{t.yearLabel}</dt><dd className="ui-num">{ex.year || t.noDate}</dd></div>
            <div><dt>{t.placeLabel}</dt><dd>{et.place}</dd></div>
          </dl>
          <p>{et.text}</p>
          {et.note && <p className="bg-panel__note">{et.note}</p>}
        </div>
        <BgSources items={srcList(ex.src)} title={t.sources} />
      </div>
    </div>
  )
}
