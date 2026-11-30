// ═══════════════════════════════════════════════════════
// OfflinePack — "Oflayn saxla": Quranın 114 surəsi (cari dildə) + Hisnul-Müslim (/quran)
//
//   <OfflinePack lang="az" surahUrl={(n) => 'https://api.alquran.cloud/v1/surah/…'} />
//   <OfflinePack pack="prayer" lang="az" />   — namaz təlimatı (/prayerguide), aşağıda
//
// • Cavablar brauzer keşinə ("muslims-cc-v6" — public/sw.js-in səhifə keşi) eyni URL ilə
//   yazılır; service worker şəbəkə olmayanda onları caches.match ilə verir.
// • Eyni anda 2 sorğu (429-da gözləyib təkrar), irəliləyiş zolağı, ləğv etmək olur; nəticə və tarix localStorage-da.
// • Yalnız istifadəçi düyməni basanda yüklənir (~ 8–12 MB). Stillər: src/styles/OfflinePack.css
// • pack="prayer" (2026-11-29): /prayerguide səhifəsi (HTML + onun JS/CSS/şrift chunk-ları), zikr
//   səsləri (public/audio/prayer), transliterasiya açarının hərf səsləri (public/audio/arabic),
//   Fatihə və İxlasın mənası (alquran.cloud, cari dil) və qiraəti (əl-Əfasi, verses.quran.com).
//   Hamıya əvvəlcədən keşlənmir (precache ölçüsü) — yalnız düyməyə basan istifadəçiyə (~3 MB).
//   Fayllar ayrıca "muslims-cc-pack-v1" keşindədir (public/sw.js → KEEP_CACHES): /assets/ keşi
//   200 fayla qədər kəsilir, oflayn səhifənin chunk-ları ordan silinməsin. Qiraət — qm-audio-v1
//   (SW onu Range ilə verir, OfflineAudio ilə eyni keş).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import Icon from './Icon'
import '../styles/OfflinePack.css'
import { pickUi } from '../utils/uiText'
import { PAGE_CACHE, packUrls, prayerJobs, prunePack } from '../utils/offlinePacks'

// URL siyahıları utils/offlinePacks.js-dədir (React-sız, tests/unit/offline-pack.test.js)
export { PAGE_CACHE, PACK_CACHE, packUrls } from '../utils/offlinePacks'
const KEY = 'muslim_cc_offline_pack_v1'
// Cihaza aiddir (keş cihazdadır) — PROFILE_KEYS-ə düşmür, sinxronlanmır
const PRAYER_KEY = 'muslim_cc_offline_prayer_v1'
const T = {
  az: { title: 'Oflayn saxla', lead: 'Quranın bütün surələrini (ərəbcə + tərcümə) və Hisnul-Müslimi bu cihaza yükləyin — internet olmayanda da açılacaq.', btn: 'Yüklə (~10 MB)', again: 'Yenilə', stop: 'Dayandır', done: (d) => `Saxlanıb · ${d}`, part: (a, b) => `${a} / ${b} hissə`, err: (n) => `${n} hissə yüklənmədi — internet bərpa olanda «Yenilə»yə basın.`, noCache: 'Bu brauzer oflayn yaddaşı dəstəkləmir.' },
  en: { title: 'Save for offline', lead: 'Download every surah (Arabic + translation) and Hisn al-Muslim to this device — they will open without internet.', btn: 'Download (~10 MB)', again: 'Refresh', stop: 'Stop', done: (d) => `Saved · ${d}`, part: (a, b) => `${a} / ${b} parts`, err: (n) => `${n} parts failed — press “Refresh” when you are back online.`, noCache: 'This browser does not support offline storage.' },
  ru: { title: 'Сохранить офлайн', lead: 'Загрузите все суры (арабский + перевод) и «Хисн аль-муслим» на это устройство — они откроются без интернета.', btn: 'Загрузить (~10 МБ)', again: 'Обновить', stop: 'Остановить', done: (d) => `Сохранено · ${d}`, part: (a, b) => `${a} / ${b} частей`, err: (n) => `Не загружено частей: ${n} — нажмите «Обновить», когда появится интернет.`, noCache: 'Этот браузер не поддерживает офлайн-хранилище.' },
  tr: { title: 'Çevrimdışı kaydet', lead: 'Tüm sureleri (Arapça + meal) ve Hısnu’l-Müslim’i bu cihaza indirin — internet olmadan da açılır.', btn: 'İndir (~10 MB)', again: 'Yenile', stop: 'Durdur', done: (d) => `Kaydedildi · ${d}`, part: (a, b) => `${a} / ${b} parça`, err: (n) => `${n} parça indirilemedi — internet gelince «Yenile»ye basın.`, noCache: 'Bu tarayıcı çevrimdışı depolamayı desteklemiyor.' },
  ar: { title: 'احفظ للاستخدام دون إنترنت', lead: 'نزّل كل السور (العربية + التفسير) وحصن المسلم على هذا الجهاز لتفتح دون اتصال.', btn: 'نزّل (~10 ميغابايت)', again: 'حدّث', stop: 'أوقف', done: (d) => `محفوظ · ${d}`, part: (a, b) => `${a} / ${b} جزء`, err: (n) => `تعذّر تنزيل ${n} جزء — اضغط «حدّث» عند عودة الاتصال.`, noCache: 'هذا المتصفح لا يدعم التخزين دون اتصال.' },
}

function readState(key = KEY) { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }

// ── Namaz təlimatı paketi ──
const T_PRAYER = {
  az: { title: 'Oflayn saxla', lead: 'Namaz təlimatını, zikrlərin və hərflərin səsini, Fatihə və İxlasın mənasını bu cihaza yükləyin — internet olmayanda da açılacaq.', btn: 'Yüklə (~3 MB)' },
  en: { title: 'Save for offline', lead: 'Download the prayer guide, the audio of the phrases and letters, and the meaning of al-Fatiha and al-Ikhlas to this device — it will open without internet.', btn: 'Download (~3 MB)' },
  ru: { title: 'Сохранить офлайн', lead: 'Загрузите руководство по намазу, звук фраз и букв, смысл сур «аль-Фатиха» и «аль-Ихлас» на это устройство — оно откроется без интернета.', btn: 'Загрузить (~3 МБ)' },
  tr: { title: 'Çevrimdışı kaydet', lead: 'Namaz rehberini, zikirlerin ve harflerin sesini, Fatiha ile İhlas’ın mealini bu cihaza indirin — internet olmadan da açılır.', btn: 'İndir (~3 MB)' },
  ar: { title: 'احفظ للاستخدام دون إنترنت', lead: 'نزّل دليل الصلاة وأصوات الأذكار والحروف على هذا الجهاز ليفتح دون اتصال.', btn: 'نزّل (~3 ميغابايت)' },
}

export default function OfflinePack({ lang = 'az', surahUrl, pack = 'quran' }) {
  const prayer = pack === 'prayer'
  const key = prayer ? PRAYER_KEY : KEY
  const t = prayer ? { ...pickUi(T, lang), ...pickUi(T_PRAYER, lang) } : pickUi(T, lang)
  const [saved, setSaved] = useState(() => (typeof window === 'undefined' ? {} : readState(key)[lang] || null))
  const [prog, setProg] = useState(null) // { done, total, failed }
  const stopRef = useRef(false)
  const hasCache = typeof window !== 'undefined' && 'caches' in window

  const run = async () => {
    if (!hasCache || prog) return
    stopRef.current = false
    let urls
    if (prayer) {
      setProg({ done: 0, total: 1, failed: 0 })
      try { await navigator.storage?.persist?.() } catch { /* icazə verilmədi — yenə də yüklə */ }
      try { urls = await prayerJobs(lang) } catch { urls = [] }
    } else urls = packUrls(lang, surahUrl).map(url => ({ url, cache: PAGE_CACHE }))
    const opened = {}
    const cacheFor = (name) => (opened[name] ||= caches.open(name))
    let done = 0, failed = 0, next = 0
    setProg({ done, total: urls.length, failed })
    const worker = async () => {
      while (next < urls.length && !stopRef.current) {
        const { url, cache: cacheName } = urls[next++]
        const cache = await cacheFor(cacheName)
        // alquran.cloud çox sorğuda 429 qaytarır — gözləyib təkrar (3 cəhd)
        let ok = false
        for (let attempt = 0; attempt < 3 && !ok && !stopRef.current; attempt++) {
          if (attempt) await new Promise(r => setTimeout(r, 1500 * attempt))
          // Hər cəhdə 20 s: asılı qalan sorğu (zəif şəbəkə) bütün paketi dayandırmasın
          const ctrl = typeof AbortController === 'function' ? new AbortController() : null
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : 0
          try {
            const res = await fetch(url, { cache: 'no-cache', signal: ctrl?.signal })
            if (res.ok) { await cache.put(url, res); ok = true }
            else if (res.status !== 429 && res.status < 500) break
          } catch { /* şəbəkə / vaxt bitdi — təkrar */ } finally { clearTimeout(timer) }
        }
        if (!ok) failed++
        done++
        setProg({ done, total: urls.length, failed })
      }
    }
    await Promise.all([worker(), worker()])
    if (!stopRef.current) {
      if (prayer && !failed && urls.length) await prunePack(urls)
      const st = readState(key)
      st[lang] = { at: new Date().toISOString().slice(0, 10), failed }
      try { localStorage.setItem(key, JSON.stringify(st)) } catch { /* yaddaş bağlıdır */ }
      setSaved(st[lang])
    }
    setProg(null)
  }

  const titleId = prayer ? 'op-title-prayer' : 'op-title'
  const pct = prog ? Math.round((prog.done / prog.total) * 100) : 0
  return (
    <section className="ui-card op" data-testid={prayer ? 'offline-pack-prayer' : 'offline-pack'} aria-labelledby={titleId}>
      <span className="op__ic" aria-hidden="true"><Icon name={saved && !saved.failed ? 'check' : 'download'} size={22} /></span>
      <div className="op__body">
        <h2 id={titleId} className="op__title">{t.title}</h2>
        <p className="op__lead">{t.lead}</p>
        {prog && (
          <div className="op__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t.part(prog.done, prog.total)}>
            <i style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
        )}
        <p className="op__status ui-num" aria-live="polite">
          {!hasCache ? t.noCache
            : prog ? t.part(prog.done, prog.total)
            : saved ? <>{t.done(saved.at)}{saved.failed ? ` · ${t.err(saved.failed)}` : ''}</> : ''}
        </p>
      </div>
      {hasCache && (prog
        ? <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => { stopRef.current = true }}>{t.stop}</button>
        : <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={run} data-testid={prayer ? 'offline-pack-prayer-run' : 'offline-pack-run'}>
            <Icon name="download" className="ui-btn__icon" /> {saved ? t.again : t.btn}
          </button>)}
    </section>
  )
}
