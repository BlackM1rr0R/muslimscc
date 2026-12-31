// ═══════════════════════════════════════════════════════
// OurFilms (2026-12-31) — /videos: öz YouTube filmlərimiz mövzuya görə bir yerdə (GET /api/videos/map)
//
// • Yeni yüklənən film özü əlavə olunur; bloklanmış / gizli videoları server siyahıya salmır.
// • Mövzu yalnız bildiyimiz sahələrdən çıxır (utils/siteVideos → filmTopic). Boş mövzunun düyməsi göstərilmir.
// • Pleyer basanda açılır (SiteVideo → Item). onState(count | null): kitabxana boşdursa səhifə "video yoxdur" yazmasın.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { FILM_TOPICS, filmTopic, loadSiteVideos, siteVideosNow } from '../../utils/siteVideos'
import { Item, T as VIDEO_T } from './SiteVideo'
import '../../styles/OurFilms.css'

const T = {
  az: { title: 'Bizim filmlər', lead: 'Muslims.cc-nin öz videoları: animasiyalı xəritələr, ayələr və təfsir. Mətnlər mənbədən olduğu kimi götürülüb, səs və yazılar ingiliscədir.', topics: 'Mövzu', all: 'Hamısı', more: 'Daha çox göstər', seerah: 'Siyər xəritələri', prophets: 'Peyğəmbərlər və tarix', themes: 'Mövzu üzrə ayələr', ayah: 'Ayə və tilavət' },
  en: { title: 'Our films', lead: 'Muslims.cc’s own videos: animated maps, ayahs and tafsir. The texts are taken from the sources word for word; voice and captions are in English.', topics: 'Topic', all: 'All', more: 'Show more', seerah: 'Seerah maps', prophets: 'Prophets and history', themes: 'Ayahs by theme', ayah: 'Ayah and recitation' },
  ru: { title: 'Наши фильмы', lead: 'Собственные видео Muslims.cc: анимированные карты, аяты и тафсир. Тексты взяты из источников дословно; озвучка и субтитры на английском.', topics: 'Тема', all: 'Все', more: 'Показать ещё', seerah: 'Карты сиры', prophets: 'Пророки и история', themes: 'Аяты по темам', ayah: 'Аят и чтение' },
  ar: { title: 'أفلامنا', lead: 'مقاطع Muslims.cc الخاصة: خرائط متحركة وآيات وتفسير. النصوص منقولة من المصادر حرفيًا، والصوت والكتابة بالإنجليزية.', topics: 'الموضوع', all: 'الكل', more: 'عرض المزيد', seerah: 'خرائط السيرة', prophets: 'الأنبياء والتاريخ', themes: 'آيات حسب الموضوع', ayah: 'آية وتلاوة' },
  tr: { title: 'Filmlerimiz', lead: 'Muslims.cc’nin kendi videoları: animasyonlu haritalar, ayetler ve tefsir. Metinler kaynaklardan kelimesi kelimesine alınmıştır; ses ve yazılar İngilizcedir.', topics: 'Konu', all: 'Tümü', more: 'Daha fazla göster', seerah: 'Siyer haritaları', prophets: 'Peygamberler ve tarih', themes: 'Konulara göre ayetler', ayah: 'Ayet ve tilavet' },
}
const STEP = 9

export default function OurFilms({ lang = 'az', onState }) {
  const t = pickUi(T, lang)
  const watch = pickUi(VIDEO_T, lang).watch
  const [list, setList] = useState(() => siteVideosNow())
  const [topic, setTopic] = useState('all')
  const [count, setCount] = useState(STEP)
  useEffect(() => {
    let alive = true
    loadSiteVideos().then((v) => { if (alive) { setList(v); onState?.(v.length) } })
    return () => { alive = false }
  }, [onState])
  const films = useMemo(() => [...(list || [])].sort((a, b) => String(b.day).localeCompare(String(a.day)) || (a.kind === 'long' ? -1 : 1)), [list])
  const topics = useMemo(() => FILM_TOPICS.filter((k) => films.some((v) => filmTopic(v) === k)), [films])
  if (list && !films.length) return null
  const shown = topic === 'all' ? films : films.filter((v) => filmTopic(v) === topic)
  const pick = (k) => { setTopic(k); setCount(STEP) }
  return (
    <section className={`of${list ? '' : ' is-loading'}`} aria-labelledby="of-h" data-testid="our-films">
      <div className="ui-section-head of__head">
        <h2 id="of-h" className="ui-title ui-title--sm">{t.title}</h2>
        <p className="ui-lead">{t.lead}</p>
      </div>
      {topics.length > 1 && (
        <div className="of__topics" role="group" aria-label={t.topics}>
          {['all', ...topics].map((k) => <button key={k} type="button" className="ui-chip" aria-pressed={topic === k} onClick={() => pick(k)}>{t[k]}</button>)}
        </div>
      )}
      <div className="of__grid">{shown.slice(0, count).map((v) => <Item key={v.id} v={v} watch={watch} />)}</div>
      {shown.length > count && (
        <button type="button" className="ui-btn ui-btn--secondary of__more" onClick={() => setCount((n) => n + STEP)}><Icon name="videos" className="ui-btn__icon" />{t.more}</button>
      )}
    </section>
  )
}
