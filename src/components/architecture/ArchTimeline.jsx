// ═══════════════════════════════════════════════════════
// /architecture — zaman xətti: əsr oxu (600 … 2000), hər səhifə öz tarixində (data/architecture.timelineLayout).
// • Siyahı sıralı <ol>-dur (ekran oxuyucusu üçün xronoloji), görünüşdə — mütləq mövqe (--x, --lane).
// • Telefonda üfüqi sürüşür (ox enli qalır, etiketlər sıxılmır). Elementə gələndə xəritədəki yer işıqlanır.
// • Ox həmişə soldan sağa (LTR) — illər artır; mətnlər ərəbcədə də öz istiqamətindədir.
// ═══════════════════════════════════════════════════════
import PageLink from '../PageLink'
import Icon from '../Icon'
import { navLabel } from '../../data/navigation'
import { ARCH_PLACES, centuryTicks } from '../../data/architecture'
import { pickUi } from '../../utils/uiText'

export default function ArchTimeline({ t, lang, layout, setPage, onHi }) {
  const ticks = centuryTicks()
  return (
    <div className="arc-tl" dir="ltr" tabIndex={0} role="region" aria-label={t.timelineTitle} style={{ '--lanes': layout.lanes }}>
      <div className="arc-tl__track">
        <ol className="arc-tl__axis" aria-hidden="true">
          {ticks.map(c => <li key={c.year} style={{ '--x': `${c.x}%` }}><span>{c.year}</span></li>)}
        </ol>
        <ol className="arc-tl__items" data-testid="arc-timeline">
          {layout.items.map(it => (
            <li key={it.page} className={`arc-tl__item arc-tl__item--${it.cat}`} style={{ '--x': `${it.x}%`, '--lane': it.lane }}>
              <PageLink to={it.page} setPage={setPage} className="arc-tl__link" dir="auto"
                onMouseEnter={() => onHi(it.page)} onMouseLeave={() => onHi(null)} onFocus={() => onHi(it.page)} onBlur={() => onHi(null)}>
                <span className="arc-tl__year" dir="ltr">{it.when}</span>
                <span className="arc-tl__name"><Icon name={it.page} size={16} /> {navLabel(it.page, lang)}</span>
                <span className="arc-tl__place">{pickUi(ARCH_PLACES[it.place].name, lang, 'en')}</span>
              </PageLink>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
