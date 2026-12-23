// «Tarixdə bu gün» — bir hadisənin sətri (ana səhifə kartı və /hijri-converter siyahısı ortaq işlədir)
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import { pathFor } from '../../seo/routes'
import { pickUi } from '../../utils/uiText'
import { HIJRI_SUFFIX, HIJRI_MONTHS } from '../../utils/hijri'

/** Hadisənin başlığı: alim üçün «… vəfat etdi / doğuldu», qalanları öz başlığı */
export function otdTitle(e, t, lang) {
  if (e.kind === 'died') return t.died(pickUi(e.name, lang, 'en'))
  if (e.kind === 'born') return t.born(pickUi(e.name, lang, 'en'))
  return pickUi(e.title, lang, 'en')
}

/** «676 h. (1277)» — miladi il yalnız mənbədə yazılıbsa */
export const otdYear = (e, lang) => `${e.y} ${HIJRI_SUFFIX[lang] || HIJRI_SUFFIX.en}${e.g ? ` (${e.g})` : ''}`

/** «7 Rəcəb» — gün və ay (ilsiz) */
export const otdDayMonth = (h, lang) => `${h.day} ${(HIJRI_MONTHS[lang] || HIJRI_MONTHS.en)[h.month - 1]}`

export default function OtdItem({ e, t, lang, h }) {
  const navigate = useNavigate()
  const href = pathFor(e.page, lang, e.param)
  const ago = h && e.y ? h.year - e.y : null
  return (
    <li className="otd-item" data-testid="otd-item" data-event={e.id}>
      <Icon name={e.kind === 'event' ? e.page : 'scholars'} size={20} className="otd-item__ic" />
      <div className="otd-item__body">
        <p className="otd-item__title">{otdTitle(e, t, lang)}</p>
        <p className="otd-item__meta">
          <bdi>{otdYear(e, lang)}</bdi>
          {ago > 0 && <> · {t.ago(ago)}</>}
          {e.per && <> · <em>{pickUi(e.per, lang, 'en')}</em></>}
        </p>
      </div>
      <a className="ui-link otd-item__link" href={href} onClick={(ev) => { if (isPlainClick(ev)) { ev.preventDefault(); navigate(href) } }}>
        {t.open}<span className="ui-sr-only"> — {otdTitle(e, t, lang)}</span> <Icon name="arrow" size={13} className="ui-flip-rtl" />
      </a>
    </li>
  )
}
