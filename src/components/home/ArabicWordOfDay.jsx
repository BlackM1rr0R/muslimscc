// ═══════════════════════════════════════════════════════
// Ana səhifə — «Günün Quran sözü» (H1 bölməsi 'arabicword'; DeferRender ilə ekrana yaxınlaşanda)
//
// Söz Quranda ən çox işlənən 100 lemmadan biridir (data/quranWords.js — Quranic Arabic Corpus
// morfologiyası; mənalar həmin faylın 5 dilli sahəsindəndir — yeni məna yazılmır).
// Göstərilən: ərəbcə lemma, mənası, söz növü, Quranda neçə dəfə işləndiyi, ilk keçdiyi ayə (oxuyucuya
// keçid), kökü (/quran-roots?root=…) və 100 sözün hamısı (/learn-arabic#vocab).
// Gün cihazın yerli tarixinə görə mount-dan SONRA seçilir (utils/wordOfDay) — prerender və ilk render
// eyni yer tutucudur, gün build-dən sonra dəyişsə də mətn uyğunsuzluğu olmur.
// Bölməni istifadəçi «Ana səhifəni fərdiləşdir»-də gizlədə bilər (utils/homeLayout → HOME_SECTIONS).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { QURAN_WORDS } from '../../data/quranWords'
import { wordOfDay, parseRef } from '../../utils/wordOfDay'
import '../../styles/ArabicWordOfDay.css'

const T = {
  az: {
    ey: 'Ərəb dili', title: 'Günün Quran sözü', sub: 'Quranda ən çox işlənən 100 sözdən biri — hər gün yenisi.',
    count: (n) => `Quranda ${n} dəfə`, first: 'İlk dəfə', root: 'Kök', noRoot: 'Kökü yoxdur', all: '100 sözün hamısı',
    cat: { noun: 'isim', verb: 'fel', particle: 'ədat' },
    src: 'Saylar: Quranic Arabic Corpus morfologiyası (Lids Universiteti).',
  },
  en: {
    ey: 'Arabic', title: 'Quran word of the day', sub: 'One of the 100 most frequent words in the Quran — a new one every day.',
    count: (n) => (n === 1 ? 'Once in the Quran' : `${n} times in the Quran`), first: 'First occurrence', root: 'Root', noRoot: 'No root', all: 'All 100 words',
    cat: { noun: 'noun', verb: 'verb', particle: 'particle' },
    src: 'Counts: Quranic Arabic Corpus morphology (University of Leeds).',
  },
  ru: {
    ey: 'Арабский язык', title: 'Слово Корана дня', sub: 'Одно из 100 самых частых слов Корана — каждый день новое.',
    count: (n) => `${n} раз в Коране`, first: 'Впервые', root: 'Корень', noRoot: 'Без корня', all: 'Все 100 слов',
    cat: { noun: 'имя', verb: 'глагол', particle: 'частица' },
    // lang-ok[Quranic,Arabic,Corpus]: mənbənin adı
    src: 'Подсчёт: морфология Quranic Arabic Corpus (Университет Лидса).',
  },
  ar: {
    ey: 'العربية', title: 'كلمة اليوم من القرآن', sub: 'إحدى أكثر مئة كلمة ورودًا في القرآن — كلمة جديدة كل يوم.',
    count: (n) => `${n} مرة في القرآن`, first: 'أول ورود', root: 'الجذر', noRoot: 'بلا جذر', all: 'الكلمات المئة كلها',
    cat: { noun: 'اسم', verb: 'فعل', particle: 'حرف' },
    // lang-ok[Quranic,Arabic,Corpus]: mənbənin adı
    src: 'الأعداد: الصرف في Quranic Arabic Corpus (جامعة ليدز).',
  },
  tr: {
    ey: 'Arapça', title: 'Günün Kur’an kelimesi', sub: 'Kur’an’da en sık geçen 100 kelimeden biri — her gün yenisi.',
    count: (n) => `Kur’an’da ${n} kez`, first: 'İlk geçtiği yer', root: 'Kök', noRoot: 'Kökü yok', all: '100 kelimenin hepsi',
    cat: { noun: 'isim', verb: 'fiil', particle: 'edat' },
    // lang-ok[Quranic,Arabic,Corpus]: mənbənin adı
    src: 'Sayılar: Quranic Arabic Corpus morfolojisi (Leeds Üniversitesi).',
  },
}

export default function ArabicWordOfDay() {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(T, lang, 'en')
  // null — mount-dan əvvəl (prerender ilə eyni yer tutucu)
  const [w, setW] = useState(null)
  useEffect(() => { setW(wordOfDay(QURAN_WORDS)) }, [])

  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const ref = w ? parseRef(w.ref) : null
  const ayahHref = ref ? `${pathFor('quran', lang, ref.s)}?a=${ref.a}` : ''
  const rootHref = w?.root ? `${pathFor('quranroots', lang)}?root=${encodeURIComponent(w.root)}` : ''
  const allHref = `${pathFor('arabic', lang)}#vocab`

  return (
    <section className="ui-section ui-section--tight awd" aria-labelledby="awd-ttl" data-testid="home-arabic-word">
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="awd-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.sub}</p>
        </div>
        {!w ? (
          <div className="ui-card awd__card awd__card--sk" aria-hidden="true"><span className="ui-skeleton awd__sk" /></div>
        ) : (
          <article className="ui-card awd__card" data-testid="awd-card" data-word={w.r}>
            <p className="awd__ar ui-arabic" lang="ar" dir="rtl">{w.ar}</p>
            <div className="awd__body">
              <p className="awd__m" data-testid="awd-meaning">{pickUi(w.m, lang, 'en')}</p>
              <ul className="awd__facts">
                <li><span className="ui-chip awd__cat">{t.cat[w.cat] || w.cat}</span></li>
                <li className="ui-num" data-testid="awd-count">{t.count(w.n)}</li>
              </ul>
              <ul className="awd__links">
                {ayahHref && (
                  <li>
                    <a className="ui-link" href={ayahHref} onClick={go(ayahHref)} data-testid="awd-ayah">
                      <Icon name="quran" size={16} /> {t.first}: <span className="ui-num" dir="ltr">{w.ref}</span> <Icon name="arrow" size={13} className="ui-flip-rtl" />
                    </a>
                  </li>
                )}
                <li>
                  {rootHref ? (
                    <a className="ui-link" href={rootHref} onClick={go(rootHref)} data-testid="awd-root">
                      <Icon name="quranroots" size={16} /> {t.root}: <span className="ui-arabic" lang="ar" dir="rtl">{[...w.root].join(' ')}</span> <Icon name="arrow" size={13} className="ui-flip-rtl" />
                    </a>
                  ) : <span className="awd__muted"><Icon name="quranroots" size={16} /> {t.noRoot}</span>}
                </li>
                <li>
                  <a className="ui-link" href={allHref} onClick={go(allHref)} data-testid="awd-all">
                    <Icon name="arabic" size={16} /> {t.all} <Icon name="arrow" size={13} className="ui-flip-rtl" />
                  </a>
                </li>
              </ul>
              <p className="awd__src">{t.src}</p>
            </div>
          </article>
        )}
      </div>
    </section>
  )
}
