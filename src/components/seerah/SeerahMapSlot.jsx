// ═══════════════════════════════════════════════════════
// /seerah hadisə kartında interaktiv xəritə: önizləmə düyməsi + açılanda panel.
// • Bədr, Uhud, Xəndək — BattleMap (3D relyef). Hicrət — saytdakı HijraJourney3D (İslam tarixi səhifəsi ilə eyni
//   komponent, yeni xəritə çəkilməyib).
// • Heç nə qabaqcadan yüklənmir: önizləmə şəkli lazy, kod və relyef yalnız düyməyə basanda.
// • Açılanda fokus panelin başlığına, bağlananda düyməyə qayıdır.
// ═══════════════════════════════════════════════════════
import { Component, Suspense, lazy, useEffect, useRef } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { reducedMotion } from '../kiswa/useArtPlay'
import { MAP_T } from './mapText'
import { SEERAH_MAP_IDS, thumbUrl } from './mapData'

const BattleMap = lazy(() => import('./BattleMap'))
const HijraJourney3D = lazy(() => import('../media/HijraJourney3D'))

export const hasMap = (eventId) => eventId === 'hijrah' || SEERAH_MAP_IDS.includes(eventId)

export function SeerahMapButton({ id, lang, open, onToggle, btnRef }) {
  const t = pickUi(MAP_T, lang, 'en')
  const thumb = SEERAH_MAP_IDS.includes(id)
  return (
    <button type="button" ref={btnRef} className={`srm-open${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls={open ? `srm-panel-${id}` : undefined}
      onClick={onToggle} data-testid={`seerah-map-open-${id}`}>
      {thumb && !open && <img src={thumbUrl(id)} alt="" width="640" height="400" loading="lazy" decoding="async" />}
      <span className="srm-open__row">
        <Icon name={open ? 'close' : 'compass'} size={20} />
        <span className="srm-open__txt"><strong>{open ? t.close : t.open}</strong>{!open && <small>{t.openSub}</small>}</span>
        {!open && <Icon name="chevronDown" size={18} />}
      </span>
    </button>
  )
}

// Chunk yüklənməsə (köhnə versiya, şəbəkə) səhifə sınmasın
class Guard extends Component {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  render() { return this.state.err ? <p className="srm-panel__wait" role="status">{this.props.text}</p> : this.props.children }
}

export function SeerahMapPanel({ id, lang }) {
  const t = pickUi(MAP_T, lang, 'en')
  const box = useRef(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [])
  return (
    <div id={`srm-panel-${id}`} ref={box} className={`srm-panel${id === 'hijrah' ? ' srm-panel--hijrah' : ''}`} tabIndex={-1} role="group" aria-label={t.region} data-testid="srm-panel">
      <Guard text={t.loadMapErr}>
        <Suspense fallback={<p className="srm-panel__wait" role="status">{t.loading}</p>}>
          {id === 'hijrah' ? <HijraJourney3D lang={lang} /> : <BattleMap id={id} lang={lang} />}
        </Suspense>
      </Guard>
    </div>
  )
}
