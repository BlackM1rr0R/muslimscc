// Kiçik pəncərə (popup.html) və geniş görünüş (today.html) — eyni məzmun, fərqli ölçü (body.popup / body.wide).
import SITE from 'virtual:site-data'
import { citySlug, countryName, prayerCity, PRAYER_LABELS } from '../../src/seo/prayerCity.js'
import { formatGregorian, formatHijri, gregorianToHijri, weekdayName } from '../../src/utils/hijri.js'
import { ayahOfDay, countdown, dateIn, resolvePlace, schedule, writeSettings } from './logic.js'
import { applyPrefs, h, store } from './shared.js'
import { citySelect, placeTitle } from './place.js'

const root = document.getElementById('app')
const isPopup = document.body.classList.contains('popup')
// Popup-un içində sayt açılmır — keçidlər yeni vərəqdə; geniş görünüşdə adi keçid
const target = isPopup ? { target: '_blank', rel: 'noopener' } : {}
const dayKey = (g) => `${g.year}-${g.month}-${g.day}`
let timer = 0
let unsaved = null   // yaddaş bağlıdırsa, seçilən şəhər bu pəncərə açıq olduqca işləsin

/** Saytın ünvanı (az — prefikssiz). İzləmə parametri yoxdur. */
const siteUrl = (path, lang) => SITE.origin + (lang === 'az' ? '' : `/${lang}`) + path

/** Şəhərin öz səhifəsi varsa ora, yoxsa ümumi /prayer */
function prayerPath(place) {
  const slug = place?.city && citySlug(place.city)
  return slug && prayerCity(slug) ? `${SITE.pages.prayer}/${slug}` : SITE.pages.prayer
}

function chooser({ s, lang, t }) {
  return h('section', { class: 'card', 'aria-labelledby': 'choose-h' },
    h('h2', { id: 'choose-h', text: t('chooseCity') }),
    h('p', { class: 'muted', text: t('chooseCityLead') }),
    h('div', {}, h('label', { for: 'city', text: t('city') }),
      citySelect({
        lang, t,
        onPick: (id) => {
          const next = { ...s, place: { id } }
          unsaved = writeSettings(store, next) ? null : next.place
          render()
          document.getElementById('next-h')?.focus()
        },
      })),
    h('p', {}, h('a', { href: 'options.html', ...target, text: t('otherPlace') })))
}

function nextCard(next, clock, lang, t) {
  return h('section', { class: 'card next', 'aria-labelledby': 'next-h' },
    h('h2', { id: 'next-h', tabindex: '-1', text: t('nextPrayer') }),
    h('p', { class: 'next-name' },
      h('strong', { text: PRAYER_LABELS[next.key][lang] }), ' ',
      h('bdi', { class: 'num', text: next.time }),
      next.dayOffset === 1 && h('small', { text: ` · ${t('tomorrow')}` })),
    h('p', {}, h('span', { class: 'muted', text: t('timeLeft') }), ' ', clock))
}

function timesCard(rows, next, lang, t) {
  return h('section', { class: 'card times', 'aria-labelledby': 'times-h' },
    h('h2', { id: 'times-h', text: t('todayTimes') }),
    h('ul', {}, ...rows.map((r) => h('li', { 'data-key': r.key, 'aria-current': r.at !== null && r.at === next.at && 'true' },
      h('span', { text: PRAYER_LABELS[r.key][lang] }), h('bdi', { class: 'num', text: r.time || '—' })))))
}

function ayahCard(g, lang, t) {
  const a = ayahOfDay(SITE.ayahs, g)
  const quote = a.t[lang]   // ərəbcə interfeysdə tərcümə yoxdur
  return h('section', { class: 'card ayah', 'aria-labelledby': 'ayah-h' },
    h('h2', { id: 'ayah-h', text: t('dailyAyah') }),
    h('p', { class: 'arabic', lang: 'ar', dir: 'rtl', text: a.ar }),
    quote && h('blockquote', { text: quote }),
    h('p', { class: 'muted' },
      `${SITE.quranWord[lang]} `, h('bdi', { text: a.ref }),
      quote && ` · ${t('translation')}: ${SITE.translators[lang]}`),
    h('p', {}, h('a', { href: siteUrl(a.path, lang), ...target, text: t('readOnSite') })))
}

function footer(place, lang, t) {
  const link = (path, label) => h('li', {}, h('a', { href: siteUrl(path, lang), ...target, text: t(label) }))
  const { quran, hadith, duas, qibla } = SITE.pages
  return h('footer', {},
    h('nav', { 'aria-label': t('openOnSite') }, h('ul', {},
      link(prayerPath(place), 'linkPrayer'), link(quran, 'linkQuran'), link(hadith, 'linkHadith'), link(duas, 'linkDuas'), link(qibla, 'linkQibla'))),
    h('p', { class: 'tools' },
      isPopup && h('a', { href: 'today.html', ...target, text: t('fullView') }),
      h('a', { href: 'options.html', ...target, text: t('settings') })))
}

function render() {
  clearInterval(timer)
  const prefs = applyPrefs()
  const { s, lang, t } = prefs
  document.title = t('pageTitle')
  const now = Date.now()
  const place = resolvePlace(s.place || unsaved, s.asr)
  const plan = place && schedule(place, now)
  const g = plan ? plan.today : dateIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now)
  const country = !isPopup && place?.city ? countryName(place.city, lang) : ''

  const header = h('header', {},
    h('img', { src: 'icons/icon-48.png', width: 32, height: 32, alt: '' }),
    h('div', { class: 'head-text' },
      h('h1', { text: place ? placeTitle(place, lang, t) : 'Muslims.cc' }),
      country && h('p', { class: 'muted', text: country })),
    h('div', { class: 'dates' },
      h('p', { class: 'hijri', text: formatHijri(gregorianToHijri(g), lang) }),
      h('p', { class: 'muted', text: `${weekdayName(g, lang)}, ${formatGregorian(g, lang)}` })))

  const next = plan?.next
  const clock = next && h('span', { class: 'count', role: 'timer', dir: 'ltr', text: countdown(next.at - now) })
  const main = h('main', {},
    !place && chooser(prefs),
    place && !next && h('section', { class: 'card' }, h('p', { text: t('noTimes') })),
    next && nextCard(next, clock, lang, t),
    next && timesCard(plan.rows, next, lang, t),
    ayahCard(g, lang, t))
  root.replaceChildren(header, main, footer(place, lang, t))
  if (!next) return

  // Hər saniyə yalnız sayğacın mətni dəyişir; vaxt girəndə və ya gün dəyişəndə səhifə yenidən qurulur.
  // İstifadəçi keçidlərin üzərindədirsə (fokus) yenidən qurma gözləyir — fokus itməsin.
  let minute = Math.floor(now / 60000)
  let stale = false
  timer = setInterval(() => {
    const n = Date.now()
    if (Math.floor(n / 60000) !== minute) {
      minute = Math.floor(n / 60000)
      stale ||= dayKey(dateIn(place.tz, n)) !== dayKey(g)
    }
    stale ||= n >= next.at
    if (stale && !root.contains(document.activeElement)) render()
    else clock.textContent = countdown(next.at - n)
  }, 1000)
}

render()
// Ayarlar başqa vərəqdə dəyişəndə açıq qalan geniş görünüş də yenilənsin
addEventListener('storage', render)
