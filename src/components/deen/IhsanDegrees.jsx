// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — ihsanın iki dərəcəsi (IslamQA 49023): pillə kimi — altda muraqəbə (əsas),
// üstdə müşahidə (yuxarı). Ayələr «Üç əsas» risaləsindən (26:217–220, 10:61) — «göstər» ilə açılır.
// Prerender = ilk render: ayələr bağlı.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import { DlAyahRange } from './DlAyahs'
import { DL_IHSAN } from './deenData'

export default function IhsanDegrees({ t, lang, tr, err }) {
  const [open, setOpen] = useState(false)
  // Yuxarı dərəcə üstdə — vizual pillə; DOM sırası da eynidir (oxuyucu üçün də «yuxarıdan aşağı»)
  return (
    <ol className="dl-steps" data-testid="dl-ihsan">
      {DL_IHSAN.map((d, i) => {
        const dt = t.degrees[d.id]
        const pid = `dl-ihsan-ayah-${d.id}`
        return (
          <li key={d.id} className={`ui-card dl-step dl-step--${i === 0 ? 'up' : 'base'}`} data-testid="dl-degree" data-degree={d.id}>
            <p className="dl-step__lvl">
              <Icon name={i === 0 ? 'sparkle' : 'eye'} size={16} /> {i === 0 ? t.ihsanUp : t.ihsanBase}
            </p>
            <h3 className="dl-step__h">
              {dt.name} <span className="dl-step__ar ui-arabic" lang="ar" dir="rtl">{d.ar}</span>
              {lang !== 'ar' && <small className="dl-step__tl"> · <i>{d.tl}</i></small>}
            </h3>
            <p className="dl-step__text">{dt.text}</p>
            {d.refs.length > 0 && (
              <>
                <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm dl-pillar__toggle" data-testid="dl-degree-toggle"
                  aria-expanded={open} aria-controls={pid} onClick={() => setOpen(o => !o)}>
                  <Icon name={open ? 'minus' : 'quran'} size={16} className="ui-btn__icon" /> {open ? t.clbl.hide : t.clbl.show}
                </button>
                <div id={pid} hidden={!open}>
                  {open && d.refs.map(r => <DlAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
                </div>
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}
