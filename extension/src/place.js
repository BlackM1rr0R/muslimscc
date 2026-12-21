// Şəhər seçimi və yerin görünən adı.
// Adi <select>: klaviatura, ekran oxuyucu və hərflə tapma brauzerin özündəndir.
import { COUNTRY_NAMES, PRAYER_CITIES } from '../../src/data/prayerCities.js'
import { cityName } from '../../src/seo/prayerCity.js'
import { h } from './shared.js'

export const placeTitle = (place, lang, t) => (place.city ? cityName(place.city, lang) : place.name || t('myPlace'))

export function citySelect({ lang, t, value, onPick }) {
  const byCountry = new Map()
  for (const c of PRAYER_CITIES) byCountry.set(c.country, [...(byCountry.get(c.country) || []), c])
  const { compare } = new Intl.Collator(lang)
  const groups = [...byCountry].map(([code, list]) => h('optgroup', { label: COUNTRY_NAMES[code][lang] },
    ...list.map((c) => [c.id, cityName(c, lang)]).sort((a, b) => compare(a[1], b[1]))
      .map(([id, name]) => h('option', { value: id, text: name }))))
  const sel = h('select', { id: 'city', onchange: (e) => e.target.value && onPick(e.target.value) },
    h('option', { value: '', text: t('pickFromList') }), ...groups)
  sel.value = value || ''
  return sel
}
