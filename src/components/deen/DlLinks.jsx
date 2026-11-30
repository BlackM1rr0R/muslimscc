// /islam-iman-ihsan — kiçik ortaq hissələr: hədis istinadları (yalnız nömrə → saytın hədis kitabxanası)
// və lüğət düymələri. Hədis mətni/mənası burada yoxdur.
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import { DL_HADITH } from './deenData'
import { pathFor } from '../../seo/routes'
import { localizeSource } from '../../utils/sourceNames'

export function useGo() {
  const navigate = useNavigate()
  return (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
}

export function HadithLinks({ ids, lang, t, label }) {
  const go = useGo()
  const lib = pathFor('hadithbooks', lang)
  return (
    <p className="dl-hadith">
      <span>{label || t.clbl.hadith}:</span>{' '}
      {ids.map(id => {
        const h = DL_HADITH[id]
        const href = `${lib}#${h.book}/${h.sec}/${h.n}`
        return (
          <a key={id} href={href} onClick={go(href)} className="dl-hlink" data-testid="dl-hadith-link">
            <Icon name="hadithbooks" size={14} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
          </a>
        )
      })}
    </p>
  )
}

export function GlossChips({ ids, lang, t }) {
  const go = useGo()
  return (
    <p className="dl-gloss">
      <span className="dl-gloss__lbl">{t.lvl.gloss}:</span>
      {ids.map(g => {
        const href = pathFor('glossary', lang, g)
        return <a key={g} href={href} onClick={go(href)} className="ui-chip dl-chip" data-testid="dl-gloss-link">{t.gloss[g]}</a>
      })}
    </p>
  )
}
