// ═══════════════════════════════════════════════════════
// Namaz dualarını əzbərləmək — /prayerguide#memorize (tənbəl bölmə)
//
//   <PrayerMemorize lang="az" />
//
// • Dualar: təkbir, istiftah, istiazə, Fatihə, rüku/səcdə təsbihi, «səmiallahu»,
//   «rabbənā», iki səcdə arası dua, təşəhhüd, salavat (İbrahimiyyə), salamdan
//   əvvəlki dua. Ərəb mətni yalnız ZIKR-dəndir (data/prayerGuide.js), işarəli
//   transliterasiya — prayerTranslit.gen.js (zikrTl). Əl ilə mətn yazılmır.
// • Səviyyələr: oxu → hər 3-cü söz gizli → hər 2-ci söz gizli → hamısı gizli;
//   gizli sözə toxunanda açılır (yer dəyişmir — söz yerindədir, yalnız örtülüdür).
// • «Bildim / Çətin» → Leitner qutuları (utils/prayerMemo, 'prayer_memo_v1' —
//   profilə aid, hesab sinxronizasiyası ilə birləşir). Yaddaş mount-dan sonra
//   oxunur (prerender ilə ilk render eynidir).
// • Səs yalnız mövcud olanlarda: təkbir (takbir.wav) və Fatihə (Quran səsi).
//   Qalanlarında səs yoxdur — qeyd göstərilir (TTS / süni səs YOXDUR).
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import PrayerAudio from './PrayerAudio'
import { zikrTl } from './zikrTl'
import { PG_TEXT, ZIKR } from '../../data/prayerGuide'
import {
  INTERVALS, MAX_BOX, daysBetween, dueMemo, gradeMemo, hiddenMask, memoSummary, memoTokens,
  readMemo, suggestedLevel, todayKey, writeMemo,
} from '../../utils/prayerMemo'
import { pickUi } from '../../utils/uiText'
import '../../styles/PrayerMemorize.css'

export const MEMO_ITEMS = ['takbir', 'istiftah', 'taawwudh', 'fatiha', 'ruku', 'sami', 'rabbana', 'sujud', 'jalsa', 'tashahhud', 'salawat', 'arba']

const NAMES = {
  takbir: { az: 'Təkbir', en: 'Takbir', ru: 'Такбир', ar: 'التكبير', tr: 'Tekbir' },
  istiftah: { az: 'Açılış duası (istiftah)', en: 'Opening supplication (istiftah)', ru: 'Вступительная мольба (истифтах)', ar: 'دعاء الاستفتاح', tr: 'Sübhaneke (açılış duası)' },
  taawwudh: { az: 'İstiazə («Əuzu»)', en: 'Seeking refuge (ta‘awwudh)', ru: 'Истиаза («А‘узу»)', ar: 'الاستعاذة', tr: 'Eûzü (istiâze)' },
  fatiha: { az: 'Fatihə surəsi', en: 'Surah al-Fatiha', ru: 'Сура «Аль-Фатиха»', ar: 'سورة الفاتحة', tr: 'Fatiha suresi' },
  ruku: { az: 'Rükuda təsbih', en: 'Glorification in ruku‘', ru: 'Тасбих в поясном поклоне', ar: 'تسبيح الركوع', tr: 'Rükû tesbihi' },
  sami: { az: 'Rükudan qalxarkən', en: 'Rising from ruku‘', ru: 'При выпрямлении после поклона', ar: 'عند الرفع من الركوع', tr: 'Rükûdan doğrulurken' },
  rabbana: { az: 'Qalxandan sonra həmd', en: 'Praise after rising', ru: 'Хвала после выпрямления', ar: 'التحميد بعد الرفع', tr: 'Doğrulduktan sonra hamd' },
  sujud: { az: 'Səcdədə təsbih', en: 'Glorification in sujud', ru: 'Тасбих в земном поклоне', ar: 'تسبيح السجود', tr: 'Secde tesbihi' },
  jalsa: { az: 'İki səcdə arasında dua', en: 'Supplication between the prostrations', ru: 'Мольба между земными поклонами', ar: 'الدعاء بين السجدتين', tr: 'İki secde arasında dua' },
  tashahhud: { az: 'Təşəhhüd (ət-təhiyyat)', en: 'Tashahhud (at-tahiyyat)', ru: 'Ташаххуд (ат-тахийят)', ar: 'التشهد', tr: 'Teşehhüd (Ettehiyyatü)' },
  salawat: { az: 'Salavat (İbrahimiyyə)', en: 'Salawat (al-Ibrahimiyya)', ru: 'Салават (Ибрахимийя)', ar: 'الصلاة الإبراهيمية', tr: 'Salli-Barik duaları' },
  arba: { az: 'Salamdan əvvəl dua', en: 'Supplication before the salam', ru: 'Мольба перед салямом', ar: 'الدعاء قبل السلام', tr: 'Selamdan önce dua' },
}

const ruDays = (n) => {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return `через ${n} день`
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `через ${n} дня`
  return `через ${n} дней`
}
const arDays = (n) => (n === 2 ? 'بعد يومين' : n >= 3 && n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`)

const TXT = {
  az: {
    ey: 'Əzbər', title: 'Namaz dualarını əzbərləyin', lead: 'Duanı oxuyun, sonra sözləri tədricən gizlədin və yaddaşdan deyin. Gizli sözə toxunsanız açılır. Sonda özünüzü qiymətləndirin — dua lazım olan gün yenidən qarşınıza çıxacaq.',
    list: 'Dualar və irəliləyiş', levels: 'Gizlətmə səviyyəsi', level: ['Oxu', 'Hər 3-cü söz', 'Hər 2-ci söz', 'Hamısı gizli'],
    reveal: (n) => `Gizli söz ${n} — göstər`, revealAll: 'Hamısını göstər', meaning: 'Mənası',
    know: 'Bildim', hard: 'Çətin', new: 'Başlanmayıb', dueToday: 'Bu gün təkrar', learned: 'Əzbərlənib',
    inDays: (n) => (n === 1 ? 'sabah' : `${n} gün sonra`), box: (b) => `Qutu ${b + 1}/${MAX_BOX + 1}`,
    due: (n) => (n === 0 ? 'Bu gün təkrar yoxdur' : `Bu gün təkrar: ${n}`), learnedOf: (n, all) => `Əzbərlənib: ${n}/${all}`,
    savedOk: (when) => `Saxlanıldı — növbəti təkrar ${when}.`, savedHard: 'Saxlanıldı — bu dua bu gün yenidən gələcək.',
    nextIs: (name) => `Növbəti: ${name}.`, allDone: 'Bu günlük təkrarlar bitdi.',
    how: `«Bildim» duanı növbəti qutuya keçirir və təkrar getdikcə seyrəlir (${INTERVALS.join(', ')} gün). «Çətin» onu birinci qutuya qaytarır — bu gün yenidən.`,
    store: 'İrəliləyiş bu cihazda saxlanılır; hesabınızda sinxronizasiya açıqdırsa, digər cihazlarınıza da keçir.',
    noRec: 'Bu duanın səs yazısı hələ yoxdur. Hazırda yalnız təkbirin və Fatihənin səsi var.',
  },
  en: {
    ey: 'Memorize', title: 'Memorize the prayer supplications', lead: 'Read the supplication, then hide the words step by step and say it from memory. Tap a hidden word to reveal it. Then grade yourself — the supplication comes back on the day it is due.',
    list: 'Supplications and progress', levels: 'Hiding level', level: ['Read', 'Every 3rd word', 'Every 2nd word', 'All hidden'],
    reveal: (n) => `Hidden word ${n} — show`, revealAll: 'Show all', meaning: 'Meaning',
    know: 'I knew it', hard: 'Hard', new: 'Not started', dueToday: 'Due today', learned: 'Memorized',
    inDays: (n) => (n === 1 ? 'tomorrow' : `in ${n} days`), box: (b) => `Box ${b + 1}/${MAX_BOX + 1}`,
    due: (n) => (n === 0 ? 'Nothing due today' : n === 1 ? '1 review due today' : `${n} reviews due today`), learnedOf: (n, all) => `Memorized: ${n}/${all}`,
    savedOk: (when) => `Saved — next review ${when}.`, savedHard: 'Saved — this supplication comes back today.',
    nextIs: (name) => `Next: ${name}.`, allDone: 'Today’s reviews are done.',
    how: `“I knew it” moves the supplication to the next box and the reviews get further apart (${INTERVALS.join(', ')} days). “Hard” sends it back to the first box — again today.`,
    store: 'Progress is saved on this device; if sync is on in your account, it also reaches your other devices.',
    noRec: 'There is no recording of this supplication yet. For now only the takbir and al-Fatiha have audio.',
  },
  ru: {
    ey: 'Заучивание', title: 'Выучите мольбы намаза', lead: 'Прочитайте мольбу, затем постепенно скрывайте слова и произносите по памяти. Коснитесь скрытого слова — оно откроется. В конце оцените себя — мольба вернётся в нужный день.',
    list: 'Мольбы и прогресс', levels: 'Уровень скрытия', level: ['Чтение', 'Каждое 3-е слово', 'Каждое 2-е слово', 'Всё скрыто'],
    reveal: (n) => `Скрытое слово ${n} — показать`, revealAll: 'Показать всё', meaning: 'Значение',
    know: 'Знаю', hard: 'Трудно', new: 'Не начато', dueToday: 'Повторить сегодня', learned: 'Выучено',
    inDays: (n) => (n === 1 ? 'завтра' : ruDays(n)), box: (b) => `Ящик ${b + 1}/${MAX_BOX + 1}`,
    due: (n) => (n === 0 ? 'Сегодня повторять нечего' : `Повторить сегодня: ${n}`), learnedOf: (n, all) => `Выучено: ${n}/${all}`,
    savedOk: (when) => `Сохранено — следующее повторение ${when}.`, savedHard: 'Сохранено — эта мольба вернётся сегодня.',
    nextIs: (name) => `Далее: ${name}.`, allDone: 'Повторения на сегодня закончены.',
    how: `«Знаю» переносит мольбу в следующий ящик, и повторения становятся реже (${INTERVALS.join(', ')} дн.). «Трудно» возвращает её в первый ящик — снова сегодня.`,
    store: 'Прогресс хранится на этом устройстве; если в аккаунте включена синхронизация, он попадёт и на другие ваши устройства.',
    noRec: 'Записи этой мольбы пока нет. Сейчас звук есть только у такбира и «Аль-Фатихи».',
  },
  ar: {
    ey: 'الحفظ', title: 'احفظ أذكار الصلاة', lead: 'اقرأ الذكر، ثم أخفِ الكلمات شيئًا فشيئًا وقله من حفظك. المس الكلمة المخفية لتظهر. ثم قيّم نفسك — يعود إليك الذكر في يوم مراجعته.',
    list: 'الأذكار والتقدّم', levels: 'مستوى الإخفاء', level: ['قراءة', 'كل كلمة ثالثة', 'كل كلمة ثانية', 'الكل مخفي'],
    reveal: (n) => `الكلمة المخفية ${n} — أظهر`, revealAll: 'أظهر الكل', meaning: 'المعنى',
    know: 'حفظته', hard: 'صعب', new: 'لم يبدأ', dueToday: 'مراجعة اليوم', learned: 'محفوظ',
    inDays: (n) => (n === 1 ? 'غدًا' : arDays(n)), box: (b) => `الصندوق ${b + 1}/${MAX_BOX + 1}`,
    due: (n) => (n === 0 ? 'لا مراجعة اليوم' : `مراجعة اليوم: ${n}`), learnedOf: (n, all) => `المحفوظ: ${n}/${all}`,
    savedOk: (when) => `حُفظ — المراجعة التالية ${when}.`, savedHard: 'حُفظ — يعود هذا الذكر اليوم.',
    nextIs: (name) => `التالي: ${name}.`, allDone: 'انتهت مراجعات اليوم.',
    how: `«حفظته» ينقل الذكر إلى الصندوق التالي وتتباعد المراجعة (${INTERVALS.join('، ')} يومًا). «صعب» يعيده إلى الصندوق الأول — اليوم مرة أخرى.`,
    store: 'يُحفظ التقدّم على هذا الجهاز؛ وإن كانت المزامنة مفعّلة في حسابك وصل إلى أجهزتك الأخرى.',
    noRec: 'لا يوجد تسجيل صوتي لهذا الذكر بعد. الصوت متاح الآن للتكبير والفاتحة فقط.',
  },
  tr: {
    ey: 'Ezber', title: 'Namaz dualarını ezberleyin', lead: 'Duayı okuyun, sonra kelimeleri adım adım gizleyip ezberden söyleyin. Gizli kelimeye dokunursanız açılır. Sonunda kendinizi değerlendirin — dua tekrar günü geldiğinde yeniden karşınıza çıkar.',
    list: 'Dualar ve ilerleme', levels: 'Gizleme seviyesi', level: ['Oku', 'Her 3. kelime', 'Her 2. kelime', 'Hepsi gizli'],
    reveal: (n) => `Gizli kelime ${n} — göster`, revealAll: 'Hepsini göster', meaning: 'Anlamı',
    know: 'Bildim', hard: 'Zor', new: 'Başlanmadı', dueToday: 'Bugün tekrar', learned: 'Ezberlendi',
    inDays: (n) => (n === 1 ? 'yarın' : `${n} gün sonra`), box: (b) => `Kutu ${b + 1}/${MAX_BOX + 1}`,
    due: (n) => (n === 0 ? 'Bugün tekrar yok' : `Bugün tekrar: ${n}`), learnedOf: (n, all) => `Ezberlendi: ${n}/${all}`,
    savedOk: (when) => `Kaydedildi — sonraki tekrar ${when}.`, savedHard: 'Kaydedildi — bu dua bugün yeniden gelecek.',
    nextIs: (name) => `Sıradaki: ${name}.`, allDone: 'Bugünkü tekrarlar bitti.',
    how: `«Bildim» duayı sonraki kutuya taşır ve tekrarlar seyrekleşir (${INTERVALS.join(', ')} gün). «Zor» onu ilk kutuya döndürür — bugün yeniden.`,
    store: 'İlerleme bu cihazda saklanır; hesabınızda senkronizasyon açıksa diğer cihazlarınıza da geçer.',
    noRec: 'Bu duanın ses kaydı henüz yok. Şimdilik yalnızca tekbirin ve Fatiha’nın sesi var.',
  },
}

const hasAudio = (z) => !!z?.audio

// Sözlər: gizli/açıq; gizli söz yerindədir (örtülü), toxunanda açılır
function Words({ tokens, level, revealed, onToggle, arabic, t, offset = 0 }) {
  const wordIdx = []
  tokens.forEach((x, i) => { if (x.word) wordIdx.push(i) })
  const mask = hiddenMask(wordIdx.length, level)
  const hiddenAt = new Map(wordIdx.map((ti, wi) => [ti, mask[wi] ? wi : -1]))
  let hiddenN = 0
  return tokens.map((x, i) => {
    const wi = hiddenAt.get(i)
    if (wi === undefined) return <span key={i} className="pmz-sep" aria-hidden={arabic ? 'true' : undefined}>{x.text} </span>
    if (wi < 0) return <span key={i}>{x.text} </span>
    hiddenN++
    const id = offset + wi
    const shown = revealed.has(id)
    return (
      <span key={i}>
        <button type="button" className={`pmz-gap ${shown ? 'is-shown' : ''}`} aria-pressed={shown}
          aria-label={shown ? undefined : t.reveal(hiddenN)} onClick={() => onToggle(id)} data-memo-gap="">
          <span aria-hidden={shown ? undefined : 'true'}>{x.text}</span>
        </button>{' '}
      </span>
    )
  })
}

export default function PrayerMemorize({ lang = 'az' }) {
  const t = pickUi(TXT, lang, 'en')
  const pg = pickUi(PG_TEXT, lang, 'en')
  const [memo, setMemo] = useState(null)        // null — hələ oxunmayıb (prerender / ilk render)
  const [today, setToday] = useState('')
  const [sel, setSel] = useState(MEMO_ITEMS[0])
  const [level, setLevel] = useState(0)
  const [revealed, setRevealed] = useState(() => new Set())
  const [status, setStatus] = useState('')
  const cardRef = useRef(null)

  // Yaddaş yalnız mount-dan sonra; ilk açılışda bu günün ilk təkrarı seçilir
  useEffect(() => {
    const m = readMemo()
    const d = todayKey()
    const first = dueMemo(MEMO_ITEMS, m, d)[0] || MEMO_ITEMS[0]
    setMemo(m); setToday(d); setSel(first); setLevel(suggestedLevel(m[first]))
  }, [])

  const state = memo || {}
  const z = ZIKR[sel]
  const arTokens = useMemo(() => memoTokens(z.ar), [z])
  const tl = lang === 'ar' ? '' : zikrTl(sel, lang)
  const tlTokens = useMemo(() => memoTokens(tl, { arabic: false }), [tl])
  const arWordN = arTokens.filter(x => x.word).length
  const tlWordN = tlTokens.filter(x => x.word).length
  const anyHidden = level > 0
  const allShown = anyHidden && revealed.size >= hiddenMask(arWordN, level).filter(Boolean).length + hiddenMask(tlWordN, level).filter(Boolean).length
  const sum = memo ? memoSummary(MEMO_ITEMS, state, today) : null

  const choose = (id, lv) => {
    setSel(id); setLevel(lv ?? suggestedLevel(state[id])); setRevealed(new Set())
  }
  // Siyahıdan seçəndə: kart ekranın yuxarısında qalıbsa (telefonda kart siyahıdan yuxarıdadır) ora sürüşdür
  const pickFromList = (id) => {
    choose(id)
    const el = cardRef.current
    if (!el || el.getBoundingClientRect().top >= 0) return
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }
  const onToggle = (id) => setRevealed(r => { const n = new Set(r); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const revealAll = () => {
    const ids = new Set()
    hiddenMask(arWordN, level).forEach((h, i) => { if (h) ids.add(i) })
    hiddenMask(tlWordN, level).forEach((h, i) => { if (h) ids.add(10000 + i) })
    setRevealed(ids)
  }

  const whenLabel = (st) => {
    if (!st) return t.new
    const n = today ? daysBetween(today, st.due) : 0
    return n <= 0 ? t.dueToday : t.inDays(n)
  }

  const answer = (ok) => {
    const d = today || todayKey()
    const next = gradeMemo(state, sel, ok, d)
    writeMemo(next)
    setMemo(next)
    const saved = ok ? t.savedOk(whenLabel(next[sel])) : t.savedHard
    const queue = dueMemo(MEMO_ITEMS, next, d).filter(id => id !== sel)
    if (queue.length) {
      const n = queue[0]
      choose(n, suggestedLevel(next[n]))
      setStatus(`${saved} ${t.nextIs(pickUi(NAMES[n], lang, 'en'))}`)
    } else {
      setRevealed(new Set())
      setStatus(`${saved} ${ok ? t.allDone : ''}`.trim())
    }
  }

  return (
    <section className="ui-section ui-section--tight pmz" aria-labelledby="pmz-title" data-testid="prayer-memorize">
      <div className="ui-container pg-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="pmz-title" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.lead}</p>
        </div>

        <div className="pmz-grid">
          {/* İrəliləyiş: hər dua — qutu və növbəti təkrar */}
          <div className="pmz-side">
            <h3 className="pmz-h3">{t.list}</h3>
            <p className="pmz-sum ui-num" data-testid="memo-summary">
              {sum ? <>{t.due(sum.due + (MEMO_ITEMS.length - sum.started))} · {t.learnedOf(sum.learned, sum.total)}</> : ' '}
            </p>
            <ol className="pmz-list">
              {MEMO_ITEMS.map(id => {
                const st = state[id]
                const learned = !!st && st.b >= 3
                return (
                  <li key={id}>
                    <button type="button" className={`pmz-item ${sel === id ? 'is-on' : ''}`} aria-pressed={sel === id} onClick={() => pickFromList(id)} data-memo={id}>
                      <span className="pmz-item-name">{pickUi(NAMES[id], lang, 'en')}</span>
                      <span className="pmz-item-meta">
                        <span className="pmz-boxes" aria-hidden="true">
                          {Array.from({ length: MAX_BOX + 1 }, (_, i) => <i key={i} className={st && i <= st.b ? 'is-on' : ''} />)}
                        </span>
                        <span className="pmz-when" data-testid="memo-when">
                          {memo ? (st ? `${t.box(st.b)} · ${whenLabel(st)}` : t.new) : ' '}
                        </span>
                        {learned && <span className="pmz-ok"><Icon name="check" size={14} strokeWidth={2.4} /><span className="ui-sr-only">{t.learned}</span></span>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <p className="pmz-how"><Icon name="info" size={14} /> <span>{t.how}</span></p>
            <p className="pmz-how">{t.store}</p>
          </div>

          {/* Kart: seçilmiş dua */}
          <article className="pmz-card ui-card" ref={cardRef} aria-labelledby="pmz-card-title" data-memo-card={sel}>
            <h3 id="pmz-card-title" className="pmz-card-title">{pickUi(NAMES[sel], lang, 'en')}</h3>
            <div className="pmz-levels" role="group" aria-label={t.levels}>
              {t.level.map((lb, i) => (
                <button key={i} type="button" className="pmz-level" aria-pressed={level === i}
                  onClick={() => { setLevel(i); setRevealed(new Set()) }}>{lb}</button>
              ))}
            </div>

            <p className="pmz-ar ui-arabic" lang="ar" dir="rtl" data-testid="memo-ar">
              <Words tokens={arTokens} level={level} revealed={revealed} onToggle={onToggle} arabic t={t} />
            </p>
            {tl && (
              <p className="pmz-tl" data-testid="memo-tl">
                <Words tokens={tlTokens} level={level} revealed={revealed} onToggle={onToggle} arabic={false} t={t} offset={10000} />
              </p>
            )}
            {anyHidden && (
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm pmz-revealall" onClick={revealAll} disabled={allShown}>
                <Icon name="eye" size={16} className="ui-btn__icon" /> {t.revealAll}
              </button>
            )}
            <p className="pmz-mean"><span className="pg-label">{t.meaning}</span> {pickUi(z.mean, lang, 'en')}</p>

            <div className="pmz-meta">
              {z.repeat > 1 && <span className="ui-badge ui-badge--brand">{pg.times(z.repeat)}</span>}
              {hasAudio(z) ? <PrayerAudio zikr={z} t={pg} /> : <p className="pmz-norec" data-testid="memo-norec"><Icon name="volume" size={14} /> {t.noRec}</p>}
            </div>

            <div className="pmz-grade">
              <button type="button" className="ui-btn ui-btn--secondary" onClick={() => answer(false)} disabled={!memo}>
                <Icon name="refresh" className="ui-btn__icon" /> {t.hard}
              </button>
              <button type="button" className="ui-btn ui-btn--primary" onClick={() => answer(true)} disabled={!memo}>
                <Icon name="check" className="ui-btn__icon" /> {t.know}
              </button>
            </div>
            <p className="pmz-status" role="status" aria-live="polite">{status}</p>
          </article>
        </div>
      </div>
    </section>
  )
}
