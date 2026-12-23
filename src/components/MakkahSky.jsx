// ═══════════════════════════════════════════════════════
// MakkahSky (v7.4) — «Məkkənin üstündə səma — indi» (/qibla → «Səmada», #makkah-sky)
//
// • Kəbənin üstündəki göy bu an: Günəş, Ay (fazası ilə), parlaq ulduzlar (data/brightStars + sky.json —
//   SkyPlanetarium-un eyni faylı, eyni mənşə). Zenit mərkəzdə, üfüq kənarda, şimal yuxarıda.
// • Məkkə vaxtı (UTC+3), Məkkədə növbəti namaz — saytın öz hesabı, Ümmül-Qura (utils/makkahSky).
// • Kəbənin kölgəsi indi: Günəşin hündürlüyü və azimutundan (utils/rasdQibla → shadowAt), yuxarıdan
//   sxematik Kəbə üzərində. Günəş batıbsa — Ay və ulduzlar.
// • Yeniləmə 20 s-dən bir, yalnız bölmə ekranda və vərəq görünəndə; sonsuz animasiya yoxdur
//   (ulduzların sakit parıltısı «hərəkəti azalt»da söndürülür).
// • İlk render boşdur (prerender ilə eyni) — vaxt yalnız mount-dan sonra oxunur.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { pickUi, txt, uiDictLang } from '../utils/uiText'
import { fmtNum } from '../utils/localeFormat'
import { horizontal, moonEcliptic, toEquatorial } from '../utils/lunar'
import { moonPhase, litPath } from '../utils/moonPhase'
import { sunHorizontal } from '../utils/rasdQibla'
import { starHorizontal, domeXY } from '../utils/starQibla'
import { makkahClock, nextMakkahPrayer, kaabaShadow, kaabaBase, convexHull, KAABA } from '../utils/makkahSky'
import { formatBearing } from '../utils/qiblaMini'
import { BRIGHT_STARS } from '../data/brightStars'
import { MOON_NAMES } from './moonNames'
import { PRAYER_NAMES } from '../hooks/usePrayerTimes'
import '../styles/MakkahSky.css'

// Əlavə dillərdə kiçik hərfli tək sözlər lüğətə düşmür — lüğətdəki «North-east», «Tomorrow» açarları ilə tərcümə
const cap = (w) => w[0].toUpperCase() + w.slice(1)
const extraPoints = (pts) => (uiDictLang() ? pts.map((p) => txt(cap(p))) : pts)

const T = {
  az: {
    ey: 'Məkkə', title: 'Məkkənin üstündə səma — indi', lead: 'Kəbənin üstündəki göy bu an: Günəş, Ay və parlaq ulduzlar, Məkkə vaxtı, növbəti namaz və Kəbənin kölgəsi hara düşür.',
    time: 'Məkkə vaxtı', next: 'Məkkədə növbəti namaz', inHM: (h, m) => (h ? `${h} saat ${m} dəq sonra` : `${m} dəq sonra`), tomorrow: 'sabah',
    sun: 'Günəş', sunAlt: 'Günəşin hündürlüyü', moon: 'Ay', lit: (p) => `${p}% işıqlı`, below: 'üfüqün altında',
    shadow: 'Kəbənin kölgəsi', shadowTxt: (m, d) => `Kölgə divarlardan ~${m} m uzanır, istiqaməti ${d}.`, overhead: 'Günəş demək olar ki, düz başın üstündədir — Kəbənin kölgəsi yox kimidir.',
    long: 'Günəş üfüqə yaxındır — kölgə çox uzundur.', night: 'Məkkədə Günəş üfüqün altındadır — indi kölgə yoxdur. Kəbənin üstündə Ay və ulduzlar var.', sunrise: (hm) => `Məkkədə günəşin çıxması: ${hm}`,
    fig: 'Kəbənin üstündəki göy: zenit mərkəzdə, üfüq kənarda, şimal yuxarıda', figK: 'Yuxarıdan baxış: Kəbə (sxematik) və kölgəsi', kaaba: 'Kəbə',
    method: 'Vaxtlar: saytın öz hesabı, Ümmül-Qura metodu (sübh 18.5°, işa — məğribdən 90 dəqiqə sonra, Ramazanda 120). Kəbənin ölçüləri təxminidir.',
    points: ['şimal', 'şimal-şərq', 'şərq', 'cənub-şərq', 'cənub', 'cənub-qərb', 'qərb', 'şimal-qərb'], dirs: ['Şm', 'Ş', 'C', 'Q'],
  },
  en: {
    ey: 'Makkah', title: 'The sky over Makkah right now', lead: 'The sky above the Kaaba at this moment: the sun, the moon and the bright stars, Makkah time, the next prayer and where the Kaaba’s shadow falls.',
    time: 'Makkah time', next: 'Next prayer in Makkah', inHM: (h, m) => (h ? `in ${h} h ${m} min` : `in ${m} min`), tomorrow: 'tomorrow',
    sun: 'Sun', sunAlt: 'Sun’s altitude', moon: 'Moon', lit: (p) => `${p}% lit`, below: 'below the horizon',
    shadow: 'The Kaaba’s shadow', shadowTxt: (m, d) => `The shadow reaches about ${m} m beyond the walls, towards ${d}.`, overhead: 'The sun is almost straight overhead — the Kaaba casts almost no shadow.',
    long: 'The sun is low — the shadow is very long.', night: 'The sun is below the horizon in Makkah — there is no shadow now. The moon and the stars are above the Kaaba.', sunrise: (hm) => `Sunrise in Makkah: ${hm}`,
    fig: 'The sky above the Kaaba: zenith in the centre, horizon at the edge, north at the top', figK: 'View from above: the Kaaba (schematic) and its shadow', kaaba: 'Kaaba',
    method: 'Times: the site’s own calculation, Umm al-Qura method (Fajr 18.5°, Isha 90 minutes after Maghrib, 120 in Ramadan). The Kaaba’s dimensions are approximate.',
    points: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], dirs: ['N', 'E', 'S', 'W'],
  },
  ru: {
    ey: 'Мекка', title: 'Небо над Меккой сейчас', lead: 'Небо над Каабой в эту минуту: Солнце, Луна и яркие звёзды, время Мекки, ближайший намаз и куда падает тень Каабы.',
    time: 'Время Мекки', next: 'Ближайший намаз в Мекке', inHM: (h, m) => (h ? `через ${h} ч ${m} мин` : `через ${m} мин`), tomorrow: 'завтра',
    sun: 'Солнце', sunAlt: 'Высота Солнца', moon: 'Луна', lit: (p) => `освещено ${p}%`, below: 'под горизонтом',
    shadow: 'Тень Каабы', shadowTxt: (m, d) => `Тень выходит за стены примерно на ${m} м, направление — ${d}.`, overhead: 'Солнце почти прямо над головой — Кааба почти не отбрасывает тени.',
    long: 'Солнце низко — тень очень длинная.', night: 'В Мекке Солнце под горизонтом — тени сейчас нет. Над Каабой Луна и звёзды.', sunrise: (hm) => `Восход в Мекке: ${hm}`,
    fig: 'Небо над Каабой: зенит в центре, горизонт по краю, север сверху', figK: 'Вид сверху: Кааба (схематично) и её тень', kaaba: 'Кааба',
    method: 'Время: собственный расчёт сайта, метод Умм аль-Кура (фаджр 18,5°, иша через 90 минут после магриба, в Рамадан — 120). Размеры Каабы приблизительные.',
    points: ['север', 'северо-восток', 'восток', 'юго-восток', 'юг', 'юго-запад', 'запад', 'северо-запад'], dirs: ['С', 'В', 'Ю', 'З'],
  },
  tr: {
    ey: 'Mekke', title: 'Şu an Mekke’nin üstündeki gökyüzü', lead: 'Kâbe’nin üstündeki gök şu an: Güneş, Ay ve parlak yıldızlar, Mekke saati, sıradaki namaz ve Kâbe’nin gölgesinin nereye düştüğü.',
    time: 'Mekke saati', next: 'Mekke’de sıradaki namaz', inHM: (h, m) => (h ? `${h} sa ${m} dk sonra` : `${m} dk sonra`), tomorrow: 'yarın',
    sun: 'Güneş', sunAlt: 'Güneş’in yüksekliği', moon: 'Ay', lit: (p) => `%${p} aydınlık`, below: 'ufkun altında',
    shadow: 'Kâbe’nin gölgesi', shadowTxt: (m, d) => `Gölge duvarlardan yaklaşık ${m} m uzanıyor, yönü ${d}.`, overhead: 'Güneş neredeyse tam tepede — Kâbe’nin gölgesi yok gibi.',
    long: 'Güneş alçakta — gölge çok uzun.', night: 'Mekke’de Güneş ufkun altında — şu an gölge yok. Kâbe’nin üstünde Ay ve yıldızlar var.', sunrise: (hm) => `Mekke’de güneşin doğuşu: ${hm}`,
    fig: 'Kâbe’nin üstündeki gök: başucu ortada, ufuk kenarda, kuzey yukarıda', figK: 'Yukarıdan görünüm: Kâbe (şematik) ve gölgesi', kaaba: 'Kâbe',
    method: 'Vakitler: sitenin kendi hesabı, Ümmü’l-Kurâ yöntemi (sabah 18,5°, yatsı akşamdan 90 dakika sonra, Ramazan’da 120). Kâbe’nin ölçüleri yaklaşıktır.',
    points: ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'], dirs: ['K', 'D', 'G', 'B'],
  },
  ar: {
    ey: 'مكة المكرمة', title: 'سماء مكة الآن', lead: 'السماء فوق الكعبة في هذه اللحظة: الشمس والقمر والنجوم اللامعة، وتوقيت مكة، والصلاة القادمة، وأين يقع ظل الكعبة.',
    time: 'توقيت مكة', next: 'الصلاة القادمة في مكة', inHM: (h, m) => (h ? `بعد ${h} س ${m} د` : `بعد ${m} د`), tomorrow: 'غدًا',
    sun: 'الشمس', sunAlt: 'ارتفاع الشمس', moon: 'القمر', lit: (p) => `مضاء ${p}%`, below: 'تحت الأفق',
    shadow: 'ظل الكعبة', shadowTxt: (m, d) => `يمتد الظل نحو ${m} م خارج الجدران باتجاه ${d}.`, overhead: 'الشمس تكاد تكون فوق الرأس تمامًا — لا يكاد للكعبة ظل.',
    long: 'الشمس منخفضة — الظل طويل جدًا.', night: 'الشمس تحت الأفق في مكة — لا ظل الآن. فوق الكعبة القمر والنجوم.', sunrise: (hm) => `الشروق في مكة: ${hm}`,
    fig: 'السماء فوق الكعبة: سمت الرأس في الوسط والأفق عند الحافة والشمال في الأعلى', figK: 'منظر من الأعلى: الكعبة (تخطيطي) وظلها', kaaba: 'الكعبة',
    method: 'الأوقات: حساب الموقع نفسه بطريقة أم القرى (الفجر 18.5°، العشاء بعد المغرب بـ90 دقيقة، وفي رمضان 120). أبعاد الكعبة تقريبية.',
    points: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'], dirs: ['ش', 'شر', 'ج', 'غ'],
  },
}

const R = 130
const TICK_MS = 20000
const KMAX = 34            // kölgə diaqramında maksimum göstərilən uzunluq (m)
const starName = (s, lang) => (lang === 'ar' ? (s.ar || s.name.en) : lang === 'ru' ? (s.name.ru || s.name.en) : s.name.en)
/** Adlı ulduzlar: mövqe, radius və (yer varsa) ad — yazılar bir-birinin, Günəşin və Ayın üstünə düşmür */
function starLabels(named, lang, bodies) {
  const boxes = bodies.filter(Boolean).map(b => [b.x - 12, b.y - 12, 60, 24])
  const hit = (x, y, w) => boxes.some(([bx, by, bw, bh]) => x < bx + bw && x + w > bx && y - 9 < by + bh && y + 3 > by)
  return [...named].sort((a, b) => a.s.mag - b.s.mag).map(({ s, alt, az }) => {
    const p = domeXY(alt, az, 0, R), r = Math.max(1.3, 3.6 - s.mag)
    let label = null
    if (s.mag < 0.6 && alt > 6) {
      const name = starName(s, lang), x = p.x + r + 3, y = p.y + 3, w = name.length * 5.6
      if (!hit(x, y, w)) { label = name; boxes.push([x, y - 9, w, 12]) }
    }
    return { s, p, r, label }
  })
}
let skyJson = null         // sky.json bir dəfə (SkyPlanetarium ilə eyni fayl; brauzer keşi)

function useVisibleClock(ref) {
  const [now, setNow] = useState(null)
  useEffect(() => {
    let inView = true, timer = 0
    const tick = () => setNow(Date.now())
    const run = () => {
      clearInterval(timer); timer = 0
      if (inView && document.visibilityState === 'visible') { tick(); timer = setInterval(tick, TICK_MS) }
    }
    run()
    const onVis = () => run()
    document.addEventListener('visibilitychange', onVis)
    let io = null
    if (ref.current && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v !== inView) { inView = v; run() } })
      io.observe(ref.current)
    }
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); io?.disconnect() }
  }, [ref])
  return now
}

function KaabaDiagram({ sh, sunAz, t }) {
  // 1 vahid = 1 m; y yuxarı şimal (SVG-də y əksinə)
  let hull = null
  if (sh) {
    const k = sh.lengthM > KMAX ? KMAX / sh.lengthM : 1
    const L = sh.lengthM * k, a = (sh.dir * Math.PI) / 180
    hull = convexHull([...sh.base, ...sh.base.map(([x, y]) => [x + Math.sin(a) * L, y + Math.cos(a) * L])])
  }
  const P = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${(-y).toFixed(2)}`).join(' ')
  const base = sh?.base || KAABA_BASE
  const inner = base.map(([x, y]) => [x * 0.78, y * 0.78])
  const sunPt = sunAz != null ? [Math.sin((sunAz * Math.PI) / 180) * 44, -Math.cos((sunAz * Math.PI) / 180) * 44] : null
  return (
    <figure className="mks__kaaba">
      <svg viewBox="-52 -52 104 104" role="img" aria-label={t.figK} data-testid="mks-kaaba">
        <circle r="48" className="mks__mataf" />
        <circle r="36" className="mks__mataf-ring" />
        <text x="0" y="-40" textAnchor="middle" className="mks__kdir">{t.dirs[0]}</text>
        {hull && <polygon points={P(hull)} className="mks__shadow" data-testid="mks-shadow" />}
        <polygon points={P(base)} className="mks__cube" />
        <polygon points={P(inner)} className="mks__band" />
        {sunPt && <circle cx={sunPt[0]} cy={sunPt[1]} r="4" className="mks__ksun" />}
      </svg>
      <figcaption className="mks__cap">{t.figK}</figcaption>
    </figure>
  )
}
const KAABA_BASE = kaabaBase()

export default function MakkahSky({ lang = 'az' }) {
  const t = pickUi(T, lang, 'en')
  const box = useRef(null)
  const now = useVisibleClock(box)
  const [stars, setStars] = useState(null)
  useEffect(() => {
    let live = true
    if (!skyJson) skyJson = fetch('/data/sky/sky.json').then(r => (r.ok ? r.json() : null)).catch(() => null)
    skyJson.then(d => { if (live && d?.stars) setStars(d.stars.filter(s => s[2] <= 4)) })
    return () => { live = false }
  }, [])

  // Dəqiqəyə yuvarlaq — göy dəqiqədə bir dəfə yenidən hesablanır
  const minute = now == null ? null : Math.floor(now / 60000) * 60000
  const sky = useMemo(() => {
    if (minute == null) return null
    const { lat, lng } = KAABA
    const sun = sunHorizontal(minute, lat, lng)
    const m = moonEcliptic(minute)
    const me = toEquatorial(m.lon, m.lat, minute)
    const moon = horizontal(me.ra, me.dec, minute, lat, lng)
    const ph = moonPhase(new Date(minute))
    const named = BRIGHT_STARS.map(s => ({ s, ...starHorizontal(s, minute, lat, lng) })).filter(x => x.alt > 0)
    const bg = stars ? stars.map(([ra, dec, mag]) => ({ ...horizontal(ra, dec, minute, lat, lng), mag })).filter(x => x.alt > 0) : []
    return { sun, moon, ph, named, bg, shadow: kaabaShadow(minute), next: nextMakkahPrayer(minute) }
  }, [minute, stars])

  if (now == null || !sky) {
    return <section className="mks ui-card mks--wait" id="makkah-sky" ref={box} aria-labelledby="mks-title" data-testid="makkah-sky"><h2 id="mks-title" className="ui-title ui-title--sm">{t.title}</h2></section>
  }

  const clock = makkahClock(now)
  const left = Math.max(0, sky.next.ms - now)
  const lh = Math.floor(left / 3600000), lm = Math.floor(left / 60000) % 60
  const { sun, moon, ph, shadow } = sky
  // Göyün rəngi: gündüz → alacakaranlıq → gecə; ulduzlar Günəş −6°-dən aşağı görünür
  const phase = sun.alt > 0 ? 'day' : sun.alt > -12 ? 'dusk' : 'night'
  const starK = Math.max(0, Math.min(1, (-sun.alt - 4) / 10))
  const sunP = sun.alt > -1 ? domeXY(sun.alt, sun.az, 0, R) : null
  const moonP = moon.alt > -1 ? domeXY(moon.alt, moon.az, 0, R) : null
  const lp = litPath(ph.phase, 9)
  const pct = Math.round(ph.illumination * 100)
  const fmtM = (m) => fmtNum(m < 10 ? Math.round(m * 10) / 10 : Math.round(m), lang, { maximumFractionDigits: 1 })

  return (
    <section className={`mks ui-card is-${phase}`} id="makkah-sky" ref={box} aria-labelledby="mks-title" data-testid="makkah-sky" data-phase={phase}>
      <div className="mks__head">
        <span className="ui-eyebrow">{t.ey}</span>
        <h2 id="mks-title" className="ui-title ui-title--sm">{t.title}</h2>
        <p className="ui-lead">{t.lead}</p>
      </div>
      <div className="mks__grid">
        <figure className="mks__dome">
          <svg viewBox={`${-R - 26} ${-R - 26} ${2 * R + 52} ${2 * R + 52}`} role="img" aria-label={t.fig} data-testid="mks-dome">
            <defs>
              <radialGradient id="mks-sky" cx="50%" cy="50%" r="50%">
                <stop offset="0%" className="mks__sky0" />
                <stop offset="100%" className="mks__sky1" />
              </radialGradient>
            </defs>
            <circle r={R} fill="url(#mks-sky)" className="mks__sky" />
            <circle r={R * (2 / 3)} className="mks__ring" />
            <circle r={R / 3} className="mks__ring" />
            {t.dirs.map((c, i) => { const p = domeXY(0, i * 90, 0, R + 14); return <text key={c} x={p.x} y={p.y} className="mks__card" textAnchor="middle" dominantBaseline="middle">{c}</text> })}
            {starK > 0 && (
              <g className="mks__stars" style={{ opacity: starK }}>
                {sky.bg.map((s, i) => { const p = domeXY(s.alt, s.az, 0, R); return <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={Math.max(0.5, (4.4 - s.mag) * 0.45).toFixed(2)} className="mks__bg" /> })}
                {starLabels(sky.named, lang, [sunP, moonP]).map(({ s, p, r, label }) => (
                  <g key={s.id} data-testid="mks-star">
                    <circle cx={p.x} cy={p.y} r={r} className="mks__star" style={{ '--d': `${(s.mag + 2) * 0.7}s` }} />
                    {label && <text x={p.x + r + 3} y={p.y + 3} className="mks__lbl">{label}</text>}
                  </g>
                ))}
              </g>
            )}
            {/* Zenit — Kəbənin düz üstü */}
            <g className="mks__zen"><rect x="-4" y="-4" width="8" height="8" rx="1" /><text y="17" textAnchor="middle">{t.kaaba}</text></g>
            {moonP && (
              <g transform={`translate(${moonP.x.toFixed(1)} ${moonP.y.toFixed(1)})`} data-testid="mks-moon">
                <circle r="9" className="mks__moon-dark" />
                <path d={lp.d} className="mks__moon-lit" transform={lp.mirror ? 'scale(-1 1)' : undefined} />
                <text x="13" y="4" className="mks__lbl">{t.moon}</text>
              </g>
            )}
            {sunP && (
              <g transform={`translate(${sunP.x.toFixed(1)} ${sunP.y.toFixed(1)})`} data-testid="mks-sun">
                <circle r="11" className="mks__sun" />
                <text x="15" y="4" className="mks__lbl mks__lbl--sun">{t.sun}</text>
              </g>
            )}
          </svg>
          <figcaption className="mks__cap">{t.fig}</figcaption>
        </figure>

        <div className="mks__side">
          <dl className="mks__facts">
            <div className="mks__fact mks__fact--time">
              <dt>{t.time}</dt>
              <dd className="ui-num" data-testid="mks-time"><bdi dir="ltr">{clock.hm}</bdi> <small>UTC+3</small></dd>
            </div>
            <div className="mks__fact">
              <dt>{t.next}</dt>
              <dd data-testid="mks-next"><b>{pickUi(PRAYER_NAMES[sky.next.key], lang, 'en')}</b> <bdi dir="ltr" className="ui-num">{sky.next.hm}</bdi>{sky.next.tomorrow ? ` (${uiDictLang() ? txt('Tomorrow') : t.tomorrow})` : ''} <small className="ui-num">· {t.inHM(lh, lm)}</small></dd>
            </div>
            <div className="mks__fact">
              <dt>{t.sunAlt}</dt>
              <dd className="ui-num"><Icon name={sun.alt > 0 ? 'sun' : 'sunset'} size={15} /> {sun.alt > 0 ? <bdi dir="ltr">{`${Math.round(sun.alt)}°`}</bdi> : t.below}</dd>
            </div>
            <div className="mks__fact">
              <dt>{t.moon}</dt>
              <dd data-testid="mks-moon-txt"><Icon name="moon" size={15} /> {pickUi(MOON_NAMES, lang, 'en')[ph.key]} · <span className="ui-num">{t.lit(pct)}</span>{moon.alt <= 0 ? ` · ${t.below}` : ''}</dd>
            </div>
          </dl>

          <div className="mks__shadow-box">
            <h3 className="mks__h3">{t.shadow}</h3>
            <KaabaDiagram sh={shadow} sunAz={sun.alt > 0 ? sun.az : null} t={t} />
            <p className="mks__shadow-txt" data-testid="mks-shadow-txt">
              {!shadow ? t.night
                : shadow.lengthM < 0.4 ? t.overhead
                  : t.shadowTxt(fmtM(shadow.lengthM), formatBearing(shadow.dir, extraPoints(t.points)))}
            </p>
            {shadow && shadow.alt < 10 && <p className="mks__note">{t.long}</p>}
            {!shadow && sky.next.times?.sunrise && <p className="mks__note">{t.sunrise(sky.next.times.sunrise)}</p>}
          </div>
        </div>
      </div>
      <p className="mks__note"><Icon name="info" size={14} /> {t.method}</p>
    </section>
  )
}
