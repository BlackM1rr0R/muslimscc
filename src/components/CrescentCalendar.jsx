// ═══════════════════════════════════════════════════════
// CrescentCalendar — «Hilal təqvimi»: növbəti 3 hicri ayın başlanğıcı (/calendar)
//
//   <CrescentCalendar lang="az" />
//
// • Hər birləşmədən (təzə aydan) sonrakı 3 axşamda hilalın sizin şəhərdə və Məkkədə görünmə zonası —
//   utils/crescentCalendar → utils/crescentVis (Odeh 2004; xəritə ilə EYNİ hesab, yeni iddia yoxdur).
// • Hesab mount-dan sonra, növbəti kadrda (tarix və şəhər cihazdandır; prerender — yer tutucu).
// • Proqnozdur: ru’yəti əvəz etmir, elanı yerli qurum verir — bu qeyd həmişə görünür.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from './Icon'
import { pickUi } from '../utils/uiText'
import { crescentMonths, firstNakedEye, MAKKAH } from '../utils/crescentCalendar'
import { getPrayerLocation } from '../utils/prayerLocation'
import { G_MONTHS, G_MONTHS_SHORT, WEEKDAYS_SHORT, HIJRI_MONTHS } from '../utils/hijri'
import '../styles/CrescentCalendar.css'

const T = {
  az: {
    ey: 'Astronomik proqnoz', title: 'Hilal təqvimi: növbəti 3 ay', lead: 'Hər hicri ayın əvvəlində — təzə aydan sonrakı üç axşamda hilalın sizin şəhərdə və Məkkədə görünmə ehtimalı.',
    conj: 'Birləşmə (təzə ay)', eve: 'axşamı', city: 'Sizin şəhər', makkah: 'Məkkə', calc: 'Hesablanır…',
    // lang-ok[teleskopla,Odeh]: alimin adı (mənbə), «teleskop» az sözüdür
    zA: 'gözlə görünür', zB: 'durbinlə, bəlkə gözlə də', zC: 'yalnız durbin/teleskopla', zD: 'görünmür',
    first: (d) => `Sizin şəhərdə gözlə ilk dəfə: ${d}`, none: 'İlk üç axşamda sizin şəhərdə gözlə görünmür',
    // lang-ok[teleskopla,Odeh]: alimin adı (mənbə), «teleskop» az sözüdür
    note: 'Astronomik proqnozdur (Odeh meyarı, 2004). Hilalın görülməsini (ru’yət) əvəz etmir — ayın başlanğıcını yerli dini qurum elan edir.',
    tz: 'Vaxt — sizin şəhərin saatı ilə',
  },
  en: {
    ey: 'Astronomical prediction', title: 'Crescent calendar: the next 3 months', lead: 'At the start of each Hijri month — how likely the crescent is to be seen in your city and in Makkah on the three evenings after the new moon.',
    conj: 'Conjunction (new moon)', eve: 'evening', city: 'Your city', makkah: 'Makkah', calc: 'Calculating…',
    zA: 'visible to the naked eye', zB: 'with optics, perhaps by eye', zC: 'only with binoculars/telescope', zD: 'not visible',
    first: (d) => `First naked-eye evening in your city: ${d}`, none: 'Not visible to the naked eye in your city on the first three evenings',
    note: 'An astronomical forecast (Odeh criterion, 2004). It does not replace sighting the crescent (ru’yah) — the local religious authority announces the start of the month.',
    tz: 'Times are in your city’s time zone',
  },
  ru: {
    ey: 'Астрономический прогноз', title: 'Календарь молодого месяца: 3 месяца вперёд', lead: 'В начале каждого месяца хиджры — вероятность увидеть молодой месяц в вашем городе и в Мекке в три вечера после новолуния.',
    conj: 'Соединение (новолуние)', eve: 'вечер', city: 'Ваш город', makkah: 'Мекка', calc: 'Расчёт…',
    zA: 'виден невооружённым глазом', zB: 'в оптику, возможно и глазом', zC: 'только в бинокль/телескоп', zD: 'не виден',
    first: (d) => `Впервые невооружённым глазом в вашем городе: ${d}`, none: 'В первые три вечера в вашем городе невооружённым глазом не виден',
    note: 'Астрономический прогноз (критерий Одеха, 2004). Не заменяет наблюдение месяца (ру’ят) — начало месяца объявляет местное духовное управление.',
    tz: 'Время — по часовому поясу вашего города',
  },
  ar: {
    ey: 'توقّع فلكي', title: 'تقويم الهلال: الأشهر الثلاثة القادمة', lead: 'في بداية كل شهر هجري — احتمال رؤية الهلال في مدينتك وفي مكة في الأمسيات الثلاث بعد الاقتران.',
    conj: 'الاقتران (المحاق)', eve: 'مساء', city: 'مدينتك', makkah: 'مكة', calc: 'جارٍ الحساب…',
    zA: 'يُرى بالعين المجردة', zB: 'بالمنظار، وربما بالعين', zC: 'بالمنظار/التلسكوب فقط', zD: 'لا يُرى',
    first: (d) => `أول مساء يُرى فيه بالعين في مدينتك: ${d}`, none: 'لا يُرى بالعين في مدينتك في الأمسيات الثلاث الأولى',
    note: 'توقّع فلكي (معيار عودة، 2004). لا يغني عن رؤية الهلال — والجهة الدينية المحلية هي التي تعلن بداية الشهر.',
    tz: 'الأوقات بتوقيت مدينتك',
  },
  tr: {
    ey: 'Astronomik tahmin', title: 'Hilal takvimi: önümüzdeki 3 ay', lead: 'Her hicri ayın başında — yeni aydan sonraki üç akşam hilalin şehrinizde ve Mekke’de görülme ihtimali.',
    conj: 'İçtimâ (yeni ay)', eve: 'akşamı', city: 'Şehriniz', makkah: 'Mekke', calc: 'Hesaplanıyor…',
    zA: 'çıplak gözle görünür', zB: 'dürbünle, belki gözle de', zC: 'yalnızca dürbün/teleskopla', zD: 'görünmez',
    first: (d) => `Şehrinizde çıplak gözle ilk akşam: ${d}`, none: 'İlk üç akşam şehrinizde çıplak gözle görünmüyor',
    note: 'Astronomik tahmindir (Odeh kriteri, 2004). Hilalin görülmesinin (rü’yet) yerini tutmaz — ayın başlangıcını yerel dinî kurum ilan eder.',
    tz: 'Saatler şehrinizin saat dilimine göre',
  },
}
const ZONE_I = { A: 0, B: 1, C: 2, D: 3 }

export default function CrescentCalendar({ lang = 'az' }) {
  const t = pickUi(T, lang, 'en')
  const [state, setState] = useState(null)   // null — hesablanır; { months, loc }
  useEffect(() => {
    let loc = null
    try { loc = getPrayerLocation() } catch { /* şəhər seçilməyib */ }
    // Ağır olmasa da əsas axını saxlamasın — növbəti kadrdan sonra
    const id = setTimeout(() => {
      const points = { m: MAKKAH }
      if (loc && Number.isFinite(+loc.lat) && Number.isFinite(+loc.lng)) points.c = { lat: +loc.lat, lng: +loc.lng }
      try { setState({ months: crescentMonths(points, Date.now(), 3), loc }) } catch { setState({ months: [], loc }) }
    }, 30)
    return () => clearTimeout(id)
  }, [])

  const tz = state?.loc?.tz
  const comma = lang === 'ar' ? '،' : ','
  const fmtDay = (ms) => { const d = new Date(ms + 12 * 3600000); return `${pickUi(WEEKDAYS_SHORT, lang)[d.getUTCDay()]}${comma} ${d.getUTCDate()} ${pickUi(G_MONTHS_SHORT, lang)[d.getUTCMonth()]}` }
  // Birləşmə anı şəhərin saat qurşağında (ICU-da bəzi dillərdə ay adı yoxdur — adlar utils/hijri-dən)
  const fmtConj = (ms) => {
    try {
      const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      const o = {}; for (const x of f.formatToParts(new Date(ms))) o[x.type] = x.value
      return `${Number(o.day)} ${pickUi(G_MONTHS, lang)[Number(o.month) - 1]}${comma} ${o.hour}:${o.minute}`
    } catch { return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') }
  }
  const cityName = state?.loc ? (state.loc.city?.[lang] || state.loc.city?.en || t.city) : t.city
  const hasCity = Boolean(state?.months?.[0]?.evenings?.[0]?.z?.c)
  const cols = [hasCity && ['c', cityName], ['m', t.makkah]].filter(Boolean)

  return (
    <section className="ui-section ui-section--tight ccal" aria-labelledby="ccal-ttl" data-testid="crescent-calendar">
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="ccal-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.lead}</p>
        </div>
        <p className="ui-callout ui-callout--note ccal__note" data-testid="ccal-note"><Icon name="info" /> <span>{t.note}</span></p>
        {!state ? (
          <p className="ccal__calc" role="status">{t.calc}</p>
        ) : (
          <ol className="ccal__list">
            {state.months.map((mo) => {
              const fi = hasCity ? firstNakedEye(mo, 'c') : -1
              return (
                <li key={mo.conj} className="ui-card ccal__month" data-testid="ccal-month">
                  <h3 className="ccal__h">
                    <span>{pickUi(HIJRI_MONTHS, lang)[mo.hijri.month - 1]}</span> <span className="ui-num">{mo.hijri.year}</span>
                  </h3>
                  <p className="ccal__conj"><Icon name="moon" size={16} /> {t.conj}: <b className="ui-num">{fmtConj(mo.conj)}</b></p>
                  <table className="ccal__table">
                    <thead>
                      <tr>
                        <td />
                        {cols.map(([id, label]) => <th key={id} scope="col">{label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {mo.evenings.map((e) => (
                        <tr key={e.day}>
                          <th scope="row">{fmtDay(e.day)} {t.eve}</th>
                          {cols.map(([id]) => {
                            const z = e.z[id]?.zone || 'D'
                            return (
                              <td key={id}>
                                <span className={`ccal__zone is-${z}`} data-zone={z}><i aria-hidden="true" data-i={ZONE_I[z]} /> {t[`z${z}`].replace('/', '/\u200b')}</span>
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {hasCity && (
                    <p className="ccal__first" data-testid="ccal-first">{fi >= 0 ? t.first(`${fmtDay(mo.evenings[fi].day)} ${t.eve}`) : t.none}</p>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        {hasCity && <p className="ccal__tz">{t.tz}</p>}
      </div>
    </section>
  )
}
