// Ayarlar səhifəsi: dəyişiklik dərhal yazılır, nəticə role="status" sətrində deyilir.
import { normPlace, parseCoord, placeFromCoords, resolvePlace, writeSettings } from './logic.js'
import { applyPrefs, h, store } from './shared.js'
import { citySelect, placeTitle } from './place.js'

const LANG_NAMES = { az: 'Azərbaycanca', en: 'English', ru: 'Русский', tr: 'Türkçe', ar: 'العربية' }
const root = document.getElementById('app')
const live = document.getElementById('status')
const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

const say = (key) => { live.textContent = applyPrefs().t(key) }

/** Yaz, səhifəni yenilə, fokusu eyni elementə qaytar */
function save(patch, focusId) {
  const ok = writeSettings(store, { ...applyPrefs().s, ...patch })
  render()
  document.getElementById(focusId)?.focus()
  say(ok ? 'saved' : 'notSaved')
}

const radios = (name, legend, value, options) => h('fieldset', {}, h('legend', { text: legend }),
  ...options.map(([v, label, lang]) => h('label', { class: 'radio' },
    h('input', { type: 'radio', name, id: `${name}-${v}`, checked: v === value, onchange: () => save({ [name]: v }, `${name}-${v}`) }),
    h('span', { text: label, lang }))))

function locate(btn) {
  const fail = () => { btn.disabled = false; btn.focus(); say('locateFailed') }
  if (!navigator.geolocation) { fail(); return }
  btn.disabled = true
  say('locating')
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => save({ place: placeFromCoords(coords.latitude, coords.longitude, browserTz) }, 'locate'),
    fail, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 })
}

function manualForm(t, place) {
  const own = place && !place.id ? place : null
  const all = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []
  const zones = [...new Set([browserTz, own?.tz || browserTz, ...all])].sort()
  const field = (id, label, value, attrs) => h('div', {}, h('label', { for: id, text: t(label) }), h('input', { id, value, autocomplete: 'off', ...attrs }))
  const tz = h('select', { id: 'tz' }, ...zones.map((z) => h('option', { value: z, text: z.replace(/_/g, ' ') })))
  tz.value = own?.tz || browserTz
  const error = h('p', { id: 'coords-error', class: 'error', hidden: true, text: t('badCoords') })

  const submit = (e) => {
    e.preventDefault()
    const [name, latEl, lngEl] = ['place-name', 'lat', 'lng'].map((id) => document.getElementById(id))
    const lat = parseCoord(latEl.value, 90)
    const lng = parseCoord(lngEl.value, 180)
    const bad = lat === null ? latEl : lng === null ? lngEl : null
    for (const el of [latEl, lngEl]) {
      if (el === bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'coords-error') }
      else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby') }
    }
    error.hidden = !bad
    if (bad) bad.focus()
    else save({ place: normPlace({ lat, lng, tz: tz.value, name: name.value }) }, 'save-place')
  }

  return h('details', { open: Boolean(own) }, h('summary', { text: t('manual') }),
    h('form', { novalidate: true, onsubmit: submit },
      field('place-name', 'placeName', own?.name, { maxlength: 60 }),
      h('div', { class: 'row' },
        field('lat', 'latitude', own?.lat, { dir: 'ltr', placeholder: '40.395' }),
        field('lng', 'longitude', own?.lng, { dir: 'ltr', placeholder: '49.882' })),
      error,
      h('div', {}, h('label', { for: 'tz', text: t('timezone') }), tz),
      h('button', { type: 'submit', id: 'save-place', text: t('savePlace') })))
}

function render() {
  const { s, lang, t } = applyPrefs()
  document.title = `${t('settings')} · Muslims.cc`
  const place = resolvePlace(s.place)
  root.replaceChildren(
    h('header', {}, h('img', { src: 'icons/icon-48.png', width: 32, height: 32, alt: '' }), h('h1', { text: t('settings') })),
    h('main', {},
      h('section', { class: 'card', 'aria-labelledby': 'place-h' },
        h('h2', { id: 'place-h', text: t('place') }),
        h('p', { id: 'current-place' }, `${t('currentPlace')}: `, h('strong', { text: place ? placeTitle(place, lang, t) : t('noPlace') })),
        h('div', {}, h('label', { for: 'city', text: t('city') }), citySelect({ lang, t, value: s.place?.id, onPick: (id) => save({ place: { id } }, 'city') })),
        h('p', { class: 'muted', text: t('chooseCityLead') }),
        h('h3', { text: t('otherPlace') }),
        h('p', {}, h('button', { type: 'button', id: 'locate', class: 'secondary', text: t('locate'), onclick: (e) => locate(e.currentTarget) })),
        h('p', { class: 'muted', text: t('locateNote') }),
        manualForm(t, s.place)),
      h('section', { class: 'card', 'aria-label': t('settings') },
        radios('lang', t('language'), s.lang, [['auto', t('languageAuto')], ...Object.entries(LANG_NAMES).map(([k, v]) => [k, v, k])]),
        radios('theme', t('theme'), s.theme, [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]]),
        radios('asr', t('asr'), s.asr, [[1, t('asrStandard')], [2, t('asrHanafi')]])),
      h('section', { class: 'card about', 'aria-labelledby': 'about-h' },
        h('h2', { id: 'about-h', text: t('about') }),
        h('p', { text: t('privacyNote') }),
        h('p', { text: t('calcNote') }),
        h('p', { text: t('hijriNote') }),
        h('p', {}, h('a', { href: 'today.html', text: t('fullView') })))))
}

render()
