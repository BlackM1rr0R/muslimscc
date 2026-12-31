// ═══════════════════════════════════════════════════════
// EidCardButton — təbrik kartına giriş (İmsakiyyə və Təqvim səhifələri)
//
// • Bayramdan ƏVVƏL də görünür: Ramazanın 25-dən və Zülhiccənin 1-dən (utils/eid → eidCardOf);
//   qalan vaxt heç nə göstərmir. Tarix yalnız mount-dan sonra oxunur — prerender = ilk render.
// • Kart və təkbir EidMode ilə EYNİ pəncərədədir (EidCardDialog). Sınaq: ?eid=fitr | ?eid=adha
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { eidCardToday } from '../../utils/eid'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { EID_T } from './eidText'
import { useEidDialog } from './useEidDialog'
import '../../styles/EidHome.css'

export default function EidCardButton({ className = '' }) {
  const { lang } = useLang()
  const t = pickUi(EID_T, lang)
  const [eid, setEid] = useState(null)
  useEffect(() => { setEid(eidCardToday()) }, [])
  const { btnRef, show, dialog } = useEidDialog(eid)
  if (!eid) return null
  return (
    <>
      <button type="button" ref={btnRef} className={`ui-card ui-card--interactive eid-cta ${className}`.trim()} onClick={show}
        aria-haspopup="dialog" data-testid="eid-cta" data-eid={eid.kind}>
        <Icon name="gift" size={20} className="eid-cta__icon" />
        <span><b>{t.card}</b> <small>{t[eid.kind]}</small></span>
        <Icon name="arrow" size={16} className="eid-cta__go ui-flip-rtl" />
      </button>
      {dialog}
    </>
  )
}
