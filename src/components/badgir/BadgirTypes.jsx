// ═══════════════════════════════════════════════════════
// /badgir — növlər: yuxarıdan görünüş (bir, dörd, səkkiz tərəfli). Düymələrin özü plan şəklidir (aria-hidden),
// adı mətnlə; seçilən növün izahı paneldə (aria-live). Prerender = ilk render: «dörd tərəfli».
// Plan həndəsəsi: badgirData.planEdges (saf funksiya, vitest).
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import BgSources from './BgSources'
import { BG_TYPES, planEdges, srcList } from './badgirData'

function Plan({ sides }) {
  const p = planEdges(sides)
  return (
    <svg viewBox="0 0 120 120" className="bg-plan" aria-hidden="true" focusable="false">
      {p.parts.map((l, i) => <line key={`p${i}`} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} className="bg-plan__part" />)}
      {p.walls.map((l, i) => <line key={`w${i}`} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} className="bg-plan__wall" />)}
      {sides === 1 && <path d="M60 4 V16 M55 11 L60 17 L65 11" className="bg-plan__wind" />}
    </svg>
  )
}

export default function BadgirTypes({ t }) {
  const [sel, setSel] = useState('four')
  const ty = BG_TYPES.find(x => x.id === sel)
  return (
    <div className="bg-types" data-testid="bg-types">
      <ul className="bg-types__list">
        {BG_TYPES.map(x => (
          <li key={x.id}>
            <button type="button" className="bg-type" aria-pressed={sel === x.id} aria-controls="bg-type-card"
              onClick={() => setSel(x.id)} data-testid="bg-type" data-type={x.id}>
              <Plan sides={x.sides} />
              <span>{t.types[x.id].name}</span>
            </button>
          </li>
        ))}
      </ul>
      <div id="bg-type-card" className="ui-card bg-panel" data-testid="bg-type-card" data-type={sel}>
        <div aria-live="polite">
          <h3 className="bg-panel__h">{t.types[sel].name}</h3>
          <p className="bg-panel__step ui-num">{t.typeSides(ty.sides)}</p>
          <p>{t.types[sel].text}</p>
        </div>
        <BgSources items={srcList(ty.src)} title={t.sources} />
      </div>
    </div>
  )
}
