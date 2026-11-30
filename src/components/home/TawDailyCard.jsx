// ═══════════════════════════════════════════════════════
// Ana səhifə, Tövhid bölməsi — «Bu günün şərti»: «Lə iləhə illəllah»ın 8 şərtindən biri, yerli tarixə görə
// hər gün növbəti (utils/dailySunnah.js → itemForDate; eyni gün — həmişə eyni şərt).
// • Mətnlər TƏKRARLANMIR: şərtin adı/izahı — tawheed/tawheedText.js (TW_T), ərəbcə ad və dəlil ayə —
//   tawheed/tawheedData.js (TW_CONDS), ayənin Osmani mətni — data/tawheedAyahs.gen.js (TW_AR), tərcümə —
//   /data/tawheed-ayah/<dil>.json (tawheed/TwAyahs.jsx → useTwTranslation, /tawheed ilə eyni fayl).
// • Bu fayl ayrıca tənbəl chunk-dır (HomeSections → lazy): ana səhifənin ilk yükü ağırlaşmır.
// • Prerender-ə təhlükəsiz: tarix yalnız mount-dan SONRA oxunur (useEffect); ondan əvvəl və tərcümə
//   gələnə qədər eyni hündürlükdə yer tutucu (.hp-twd--ph) görünür — tarixdən asılı statik HTML yoxdur.
// • Keçid: /tawheed#tw-cond-<id> (CondCards həmin kartın ayəsini açır).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { TW_T } from '../tawheed/tawheedText'
import { TW_CONDS, expandRange } from '../tawheed/tawheedData'
import { TW_AR } from '../../data/tawheedAyahs.gen'
import { useTwTranslation } from '../tawheed/TwAyahs'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { itemForDate } from '../../utils/dailySunnah'
import { pathFor } from '../../seo/routes'
import { pickUi } from '../../utils/uiText'

const L = {
  title: { az: 'Bu günün şərti', en: 'Today’s condition', ru: 'Условие дня', ar: 'شرط اليوم', tr: 'Günün şartı' },
  of: { az: '«Lə iləhə illəllah»ın şərtləri', en: 'The conditions of La ilaha illallah', ru: 'Условия «Ля иляха илляллах»', ar: 'شروط لا إله إلا الله', tr: '«Lâ ilâhe illallah»ın şartları' },
  more: { az: 'Bütün şərtlər — Tövhid səhifəsində', en: 'All the conditions — on the Tawheed page', ru: 'Все условия — на странице «Таухид»', ar: 'كل الشروط في صفحة التوحيد', tr: 'Tüm şartlar — Tevhid sayfasında' },
}

/** Bu günün şərti (yerli tarix) — saf funksiya, testlər üçün */
export function condForDate(date = new Date()) {
  return itemForDate(TW_CONDS, date)
}

export default function TawDailyCard({ lang }) {
  const navigate = useNavigate()
  const [cond, setCond] = useState(null)
  useEffect(() => { setCond(condForDate(new Date())) }, [])
  const { tr, err } = useTwTranslation(lang)
  const pick = (o) => pickUi(o, lang, 'en')
  const ready = cond && (lang === 'ar' || tr || err)
  if (!ready) return <div className="hp-twd hp-twd--ph" aria-hidden="true" data-testid="hp-twd-ph" />

  const t = pickUi(TW_T, lang, 'en')
  const ct = t.conds[cond.id]
  const n = TW_CONDS.indexOf(cond) + 1
  const refs = expandRange(cond.ref)
  const href = `${pathFor('tawheed', lang)}#tw-cond-${cond.id}`
  const num = (x) => (lang === 'ar' ? arNum(x) : String(x))
  return (
    <article className="hp-twd" data-testid="hp-twd" data-cond={cond.id} aria-labelledby="hp-twd-h">
      <header className="hp-twd__top">
        <p className="hp-twd__ey"><Icon name="calendar" size={16} /> <span id="hp-twd-h">{pick(L.title)}</span></p>
        <p className="hp-twd__of"><span>{pick(L.of)}</span> <b className="hp-twd__n" dir="ltr">{num(n)} / {num(TW_CONDS.length)}</b></p>
      </header>
      <h3 className="hp-twd__h">
        <span className="hp-twd__ar" lang="ar" dir="rtl">{cond.ar}</span>
        {lang !== 'ar' && <span className="hp-twd__nm">{ct.name} <small>· <i>{cond.tl}</i></small></span>}
      </h3>
      <p className="hp-twd__text">{ct.text}</p>
      <figure className="hp-twd__ayah" data-range={cond.ref}>
        <p className="hp-twd__a-ar" lang="ar" dir="rtl">
          {refs.map(r => <span key={r}>{TW_AR[r]} ﴿{arNum(r.split(':')[1])}﴾{' '}</span>)}
        </p>
        {lang !== 'ar' && tr && <p className="hp-twd__a-tr">{refs.map(r => tr.tr?.[r]).join(' ')}</p>}
        <figcaption className="hp-twd__a-ref">— <bdi>{rangeLabel(cond.ref, lang)}</bdi>{lang !== 'ar' && tr ? <> · <span>{t.trOf(tr.by)}</span></> : null}</figcaption>
      </figure>
      <a className="ui-link hp-twd__more" href={href} data-testid="hp-twd-link"
        onClick={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); navigate(href) } }}>
        {pick(L.more)} <Icon name="chevron" size={16} className="ui-link__arrow ui-flip-rtl" />
      </a>
    </article>
  )
}
