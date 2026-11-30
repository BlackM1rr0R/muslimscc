// ═══════════════════════════════════════════════════════
// Hərf açarı — işarəli transliterasiyadakı çətin hərflər (5 dil)
//
// • <TranslitKeyButton open onToggle lang /> — «?» düyməsi (aria-expanded)
// • <TranslitKeyPanel open lang /> — açılan panel: hər hərf, işarəsi, qısa
//   tələffüz izahı və səs düyməsi (public/audio/arabic/<id>.wav — ərəb kursu
//   ilə eyni fayllar, lisenziyası arabicCourseCredits.js-də). Həmzənin (ء)
//   ayrıca səs faylı yoxdur — düymə göstərilmir.
// • «Məxrəc» keçidi — ərəb kursunda həmin hərfin ağız/boğaz kəsiyi
//   (/learn-arabic#makhraj-<hərf id>, MakhrajSection). Həmzə kursda ayrıca
//   hərf deyil — keçid yoxdur.
// • İşarələr çeviricinin öz cədvəlindəndir (PRAYER_TRANSLIT_MARKS) — mətnlə
//   həmişə üst-üstə düşür. ru-da işarəli yazılış yoxdur: yalnız qeyd görünür.
// • Panel bağlıdır (prerender ilə ilk render eynidir); dialoq deyil, açılıb-
//   bağlanan bölmədir — fokus düymədə qalır.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import { pathFor } from '../../seo/routes'
import { letterAudioUrl, useCourseAudio } from '../arabic/useCourseAudio'
import { translitMarks } from './zikrTl'
import { pickUi } from '../../utils/uiText'

export const TL_KEY_ID = 'pg-tlkey'

const TXT = {
  az: {
    key: 'Hərf açarı', title: 'Çətin hərflər və işarələri',
    play: (l) => `${l} hərfini dinlə`, mkh: 'Məxrəc', mkhLabel: (l) => `Məxrəc: ${l} hərfi — ağız və boğaz kəsiyi`, long: 'uzun sait', double: 'qoşa hərf — şəddə (iki dəfə tələffüz)',
    note: 'Transliterasiya yalnız köməkçidir: ərəb səslərinin bəzisini latın hərfi tam vermir. Düzgün tələffüzü «Dinlə» düyməsi ilə qulaqdan və mümkünsə bir müəllimdən öyrənin.',
  },
  en: {
    key: 'Letter key', title: 'Hard letters and their marks',
    play: (l) => `Listen to the letter ${l}`, mkh: 'Makhraj', mkhLabel: (l) => `Makhraj: the letter ${l} — mouth and throat diagram`, long: 'long vowel', double: 'doubled letter — shadda (pronounced twice)',
    note: 'Transliteration is only an aid: some Arabic sounds cannot be fully shown in Latin letters. Learn the correct pronunciation by listening (the "Listen" button) and, if you can, from a teacher.',
  },
  ru: {
    key: 'Ключ к буквам', title: 'Трудные буквы и их знаки',
    play: (l) => `Послушать букву ${l}`, mkh: 'Махрадж', mkhLabel: (l) => `Махрадж: буква ${l} — разрез рта и гортани`, long: 'долгий гласный', double: 'удвоенная буква — шадда (произносится дважды)',
    note: 'Транслитерация — лишь подспорье: некоторые арабские звуки нельзя точно передать буквами. Правильному произношению учитесь на слух (кнопка «Слушать») и, по возможности, у учителя.',
  },
  ar: {
    key: 'مفتاح الحروف', title: 'الحروف الصعبة وعلاماتها',
    play: (l) => `استمع إلى حرف ${l}`, mkh: 'المخرج', mkhLabel: (l) => `المخرج: حرف ${l} — مقطع الفم والحلق`, long: 'حرف مدّ', double: 'حرف مشدّد',
    note: 'الكتابة بالحروف اللاتينية مُعينة فقط، وبعض الأصوات العربية لا تُنقل بها تمامًا؛ تعلّم النطق الصحيح بالاستماع ومن معلّم إن أمكن.',
  },
  tr: {
    key: 'Harf anahtarı', title: 'Zor harfler ve işaretleri',
    play: (l) => `${l} harfini dinle`, mkh: 'Mahreç', mkhLabel: (l) => `Mahreç: ${l} harfi — ağız ve boğaz kesiti`, long: 'uzun ünlü', double: 'çift harf — şedde (iki kez okunur)',
    note: 'Transliterasyon yalnızca bir yardımcıdır: bazı Arap sesleri Latin harfleriyle tam gösterilemez. Doğru telaffuzu "Dinle" düğmesiyle dinleyerek ve mümkünse bir hocadan öğrenin.',
  },
}

// Qarşılaşdırılan qruplar: hərf, səs faylı, qısa izah
const GROUPS = [
  [
    { ch: 'ح', audio: 'ha', hint: { az: 'boğazın ortasından, güclü «h»', en: 'strong, breathy h from the middle of the throat', ru: 'сильный «х» из середины горла', ar: 'من وسط الحلق', tr: 'boğazın ortasından, güçlü «h»' } },
    { ch: 'ه', audio: 'ha2', hint: { az: 'yüngül «h»', en: 'light h', ru: 'лёгкий «х»', ar: 'من أقصى الحلق، خفيفة', tr: 'hafif «h»' } },
  ],
  [
    { ch: 'ص', audio: 'sad', hint: { az: 'qalın «s»', en: 'heavy s', ru: 'твёрдый «с»', ar: 'مفخَّمة', tr: 'kalın «s»' } },
    { ch: 'س', audio: 'sin', hint: { az: 'adi «s»', en: 'plain s', ru: 'обычный «с»', ar: 'مرقَّقة', tr: 'normal «s»' } },
  ],
  [
    { ch: 'ض', audio: 'dad', hint: { az: 'qalın «d»', en: 'heavy d', ru: 'твёрдый «д»', ar: 'مفخَّمة', tr: 'kalın «d»' } },
    { ch: 'ظ', audio: 'za2', hint: { az: 'qalın, dil dişlərin arasında', en: 'heavy, tongue between the teeth', ru: 'твёрдый, язык между зубами', ar: 'مفخَّمة، بين الأسنان', tr: 'kalın, dil dişlerin arasında' } },
    // lang-ok[this]: ingiliscə nümunə söz — tələffüz müqayisəsi
    { ch: 'ذ', audio: 'dhal', hint: { az: 'dil dişlərin arasında (ingiliscə «this»)', en: 'tongue between the teeth, as in "this"', ru: 'язык между зубами, как в англ. «this»', ar: 'بين الأسنان، مرقَّقة', tr: 'dil dişlerin arasında (İngilizce «this»)' } },
    { ch: 'ز', audio: 'zay', hint: { az: 'adi «z»', en: 'plain z', ru: 'обычный «з»', ar: 'صفير، مرقَّقة', tr: 'normal «z»' } },
  ],
  [
    { ch: 'ط', audio: 'ta2', hint: { az: 'qalın «t»', en: 'heavy t', ru: 'твёрдый «т»', ar: 'مفخَّمة', tr: 'kalın «t»' } },
    { ch: 'ت', audio: 'ta', hint: { az: 'adi «t»', en: 'plain t', ru: 'обычный «т»', ar: 'مرقَّقة', tr: 'normal «t»' } },
    // lang-ok[think]: ingiliscə nümunə söz — tələffüz müqayisəsi
    { ch: 'ث', audio: 'tha', hint: { az: 'dil dişlərin arasında (ingiliscə «think»)', en: 'tongue between the teeth, as in "think"', ru: 'язык между зубами, как в англ. «think»', ar: 'بين الأسنان، مهموسة', tr: 'dil dişlerin arasında (İngilizce «think»)' } },
  ],
  [
    { ch: 'ع', audio: 'ayn', hint: { az: 'boğazın ortasından gələn səs', en: 'voiced sound from the middle of the throat', ru: 'звонкий звук из середины горла', ar: 'من وسط الحلق، مجهورة', tr: 'boğazın ortasından gelen ses' } },
    { ch: 'ء', audio: null, hint: { az: 'qısa boğaz kəsiyi (həmzə)', en: 'short catch in the throat (hamza)', ru: 'короткая смычка в горле (хамза)', ar: 'الهمزة، من أقصى الحلق', tr: 'kısa boğaz kesmesi (hemze)' } },
  ],
  [
    { ch: 'ق', audio: 'qaf', hint: { az: 'dilin kökü ilə, dərindən', en: 'deep k from the back of the tongue', ru: 'глубокий «к» корнем языка', ar: 'من أقصى اللسان', tr: 'dilin kökünden, derinden' } },
    { ch: 'ك', audio: 'kaf', hint: { az: 'adi «k»', en: 'plain k', ru: 'обычный «к»', ar: 'مرقَّقة', tr: 'normal «k»' } },
  ],
  [
    { ch: 'غ', audio: 'ghayn', hint: { az: 'azərbaycanca «ğ» kimi', en: 'like a French r', ru: 'грассирующий «г»', ar: 'من أدنى الحلق، مجهورة', tr: 'gırtlaktan «ğ»' } },
    { ch: 'خ', audio: 'kha', hint: { az: 'azərbaycanca «x» kimi', en: 'like ch in "Bach"', ru: 'как русское «х»', ar: 'من أدنى الحلق، مهموسة', tr: 'gırtlaktan, hırıltılı «h»' } },
  ],
]

export function TranslitKeyButton({ open, onToggle, lang }) {
  const t = pickUi(TXT, lang, 'en')
  return (
    <button type="button" className={`pg-tlkey-btn ${open ? 'is-open' : ''}`} aria-expanded={open} aria-controls={TL_KEY_ID} onClick={onToggle}>
      <span className="pg-tlkey-q" aria-hidden="true">?</span>
      <span>{t.key}</span>
    </button>
  )
}

export function TranslitKeyPanel({ open, lang }) {
  const t = pickUi(TXT, lang, 'en')
  const marks = translitMarks(lang)
  const { playing, play } = useCourseAudio()
  const navigate = useNavigate()
  const arabicPath = pathFor('arabic', lang)
  return (
    <div id={TL_KEY_ID} className="pg-tlkey" hidden={!open}>
      {open && (
        <>
          <p className="pg-tlkey-note"><Icon name="info" size={16} className="pg-tlkey-note-ic" /> <span>{t.note}</span></p>
          {marks && (
            <>
              <h3 className="pg-tlkey-title">{t.title}</h3>
              <ul className="pg-tlkey-groups">
                {GROUPS.map((g, gi) => (
                  <li key={gi} className="pg-tlkey-group">
                    {g.map(x => {
                      const k = `tl-${x.audio}`
                      const on = !!x.audio && playing === k
                      return (
                        <div key={x.ch} className="pg-tlkey-item">
                          <span className="pg-tlkey-ar ui-arabic" lang="ar" dir="rtl">{x.ch}</span>
                          <span className="pg-tlkey-mark">{marks[x.ch]}</span>
                          <span className="pg-tlkey-hint">
                            {pickUi(x.hint, lang, 'en')}
                            {x.audio && (() => {
                              const href = `${arabicPath}#makhraj-${x.audio}`
                              return (
                                <a className="pg-tlkey-mkh" href={href} aria-label={t.mkhLabel(x.ch)} data-letter={x.audio}
                                  onClick={(e) => { if (!isPlainClick(e)) return; e.preventDefault(); navigate(href) }}>
                                  {t.mkh}<Icon name="arrow" size={12} className="ui-flip-rtl" />
                                </a>
                              )
                            })()}
                          </span>
                          {x.audio ? (
                            <button type="button" className="pg-tlkey-play" aria-pressed={on} aria-label={t.play(x.ch)}
                              onClick={() => play(k, letterAudioUrl(x.audio))}>
                              <Icon name={on ? 'pause' : 'volume'} size={16} />
                            </button>
                          ) : <span className="pg-tlkey-play is-empty" aria-hidden="true" />}
                        </div>
                      )
                    })}
                  </li>
                ))}
              </ul>
              <p className="pg-tlkey-extra">
                <span><b>ā ī ū</b> — {t.long}</span>
                <span><b>bb, ll</b> — {t.double}</span>
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
