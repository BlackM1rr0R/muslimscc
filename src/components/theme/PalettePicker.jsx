import { useEffect, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { PALETTES, PALETTE_SWATCH, PALETTE_EVENT, readPalette, readOled, setPalette, setOled } from '../../utils/palette'
import Icon from '../Icon'
import '../../styles/PalettePicker.css'

// ═══════════════════════════════════════════════════════
// Rəng palitrası seçicisi + OLED qara — əlçatanlıq panelinin "Rəng və kontrast"
// bölməsində, işıqlı/tünd/sepiya seçiminin altında (panel tənbəl yüklənir).
// Seçim dərhal tətbiq olunur (utils/palette.js), növbəti açılışda isə
// index.html skripti ilk boyamadan əvvəl qoyur. Yaddaş yalnız mount-dan sonra oxunur.
// ═══════════════════════════════════════════════════════

const LABELS = {
  az: {
    group: 'Rəng palitrası', hint: 'İslam sənətindən ilhamlanıb', def: 'Zümrüd',
    // lang-ok: şəhər adı (İznik) az və tr dillərində eyni yazılır
    iznik: 'İznik', andalus: 'Əndəlus', samarkand: 'Səmərqənd', nightgold: 'Gecə qızılı',
    oled: 'Həqiqi qara (OLED)', oledSub: 'Tünd rejimdə: OLED ekranlar üçün tam qara fon',
  },
  en: {
    group: 'Colour palette', hint: 'Inspired by Islamic art', def: 'Emerald',
    iznik: 'Iznik', andalus: 'Andalus', samarkand: 'Samarkand', nightgold: 'Night gold',
    oled: 'True black (OLED)', oledSub: 'In dark mode: a pure black background for OLED screens',
  },
  ru: {
    group: 'Цветовая палитра', hint: 'По мотивам исламского искусства', def: 'Изумруд',
    iznik: 'Изник', andalus: 'Андалусия', samarkand: 'Самарканд', nightgold: 'Ночное золото',
    oled: 'Настоящий чёрный (OLED)', oledSub: 'В тёмной теме: полностью чёрный фон для OLED-экранов',
  },
  ar: {
    group: 'لوحة الألوان', hint: 'مستوحاة من الفن الإسلامي', def: 'الزمرّد',
    iznik: 'إزنيق', andalus: 'الأندلس', samarkand: 'سمرقند', nightgold: 'ذهب الليل',
    oled: 'أسود حقيقي (OLED)', oledSub: 'في الوضع الداكن: خلفية سوداء تمامًا لشاشات OLED',
  },
  tr: {
    group: 'Renk paleti', hint: 'İslam sanatından ilham alındı', def: 'Zümrüt',
    // lang-ok: şehir adı (İznik) az ve tr dillerinde aynı yazılır
    iznik: 'İznik', andalus: 'Endülüs', samarkand: 'Semerkant', nightgold: 'Gece altını',
    oled: 'Gerçek siyah (OLED)', oledSub: 'Koyu modda: OLED ekranlar için tamamen siyah arka plan',
  },
}

/** <html> hazırda tünddürmü (əlçatanlıq paneli data-theme-i birbaşa dəyişir — ona görə atributu izləyirik) */
function useHtmlDark() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const read = () => setDark(root.getAttribute('data-theme') === 'dark')
    read()
    if (typeof MutationObserver === 'undefined') return undefined
    const mo = new MutationObserver(read)
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

export default function PalettePicker() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang, 'en')
  const dark = useHtmlDark()
  const [palette, setPal] = useState('')
  const [oled, setOledState] = useState(false)

  // Seçim yalnız mount-dan sonra oxunur; başqa yerdən dəyişəndə də eyniləşir
  useEffect(() => {
    const sync = () => { setPal(readPalette()); setOledState(readOled()) }
    sync()
    window.addEventListener(PALETTE_EVENT, sync)
    return () => window.removeEventListener(PALETTE_EVENT, sync)
  }, [])

  const choose = (id) => setPal(setPalette(id))
  const flipOled = () => setOledState(setOled(!oled))
  const mode = dark ? 'dark' : 'light'

  return (
    <div className="pal" data-testid="palette-picker">
      <div className="a11y-sub-label" id="pal-label">{l.group}</div>
      <p className="pal__hint">{l.hint}</p>
      <div className="pal__grid" role="group" aria-labelledby="pal-label">
        {['', ...PALETTES].map((id) => {
          const [bg, brand, accent] = PALETTE_SWATCH[id][mode]
          const on = palette === id
          return (
            <button
              key={id || 'default'}
              type="button"
              className={`pal__btn${on ? ' is-on' : ''}`}
              aria-pressed={on}
              data-palette-id={id || 'default'}
              onClick={() => choose(id)}
            >
              <span className="pal__sw" aria-hidden="true" style={{ '--pal-bg': bg, '--pal-brand': brand, '--pal-accent': accent }}>
                {on && <Icon name="check" size={14} />}
              </span>
              <span className="pal__name">{id ? l[id] : l.def}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className={`a11y-toggle pal__oled ${oled ? 'on' : ''}`}
        role="switch"
        aria-checked={oled}
        data-testid="palette-oled"
        onClick={flipOled}
      >
        <span className="a11y-toggle-icon" aria-hidden="true"><Icon name="moon" size={18} /></span>
        <span className="a11y-toggle-text">
          <span className="a11y-toggle-label">{l.oled}</span>
          <span className="a11y-toggle-sub">{l.oledSub}</span>
        </span>
        <span className="a11y-toggle-switch"><span className="a11y-toggle-knob"></span></span>
      </button>
    </div>
  )
}
