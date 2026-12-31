// ═══════════════════════════════════════════════════════
// Ortaq e2e fikstürü:
//   • xarici API-ləri sabit cavabla əvəzləyir (deterministik testlər)
//   • öz API-mizi (/api/content, /api/singletons, /api/push, /api/admin) susmaya
//     görə "boş" cavabla əvəzləyir — dev serverin /api proksisi canlı sayta
//     getməsin, preview-da 404 konsol xətası olmasın. Testlər öz page.route-ları
//     ilə bunu əvəz edə bilər (Playwright-da SONRA qeyd olunan marşrut birinci işləyir).
//   • konsol xətalarını və [i18n] xəbərdarlıqlarını toplayır — hər test
//     sonunda `consoleProblems` boş olmalıdır (bax: expectCleanConsole)
// ═══════════════════════════════════════════════════════
import { test as base, expect } from '@playwright/test'
import { computeTimes } from '../../src/utils/prayCalc.js'

// Azərbaycan şəhərlərinin vaxtları aladhan-dan deyil, yerli hesabdan gəlir
// (Əbu Bəkr məscidinin cədvəli — src/utils/prayCalc.js). Testlər gözlənilən
// vaxtı eyni funksiya ilə hesablayır.
// OSM kafeli əvəzinə (1×1, #e5e3df)
export const STUB_TILE_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWN4+vg+AAVYAqgnQV0dAAAAAElFTkSuQmCC', 'base64')
export const BAKU = { lat: 40.3953, lng: 49.8822 }
export const SHEKI = { lat: 41.1919, lng: 47.1706 }
/** Bakı vaxtı ilə verilən anın (susmaya görə — indi) təqvim günü üçün vaxtlar. */
export function azTimes(at = new Date(), loc = BAKU) {
  const p = {}
  for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at)) p[x.type] = x.value
  return computeTimes({ year: +p.year, month: +p.month, day: +p.day }, loc.lat, loc.lng, 4)
}

// aladhan.com /timings cavabının bizə lazım olan hissəsi
const TIMINGS = {
  code: 200,
  status: 'OK',
  data: {
    timings: { Fajr: '05:32', Sunrise: '07:01', Dhuhr: '12:29', Asr: '15:24', Sunset: '17:51', Maghrib: '17:51', Isha: '19:10' },
    date: {
      readable: '27 Oct 2026',
      gregorian: { date: '27-10-2026', day: '27', month: { number: 10, en: 'October' }, year: '2026', weekday: { en: 'Tuesday' } },
      hijri: { date: '15-05-1448', day: '15', month: { number: 5, en: 'Jumādá al-ūlá', ar: 'جُمادى الأولى' }, year: '1448' },
    },
    meta: { timezone: 'Asia/Baku', method: { id: 13 } },
  },
}

// quran.com text_uthmani_tajweed — 1:2 (verbatim cavab)
export const TAJWEED_1_2 = 'ٱلْحَمْدُ لِلَّهِ رَبِّ <tajweed class=ham_wasl>ٱ</tajweed>لْعَ<tajweed class=madda_normal>ـٰ</tajweed>لَم<tajweed class=madda_permissible>ِي</tajweed>نَ <span class=end>٢</span>'

// alquran.cloud — Fatihə (qısa, hər nəşr üçün eyni forma)
function ayahs(n) {
  return Array.from({ length: n }, (_, i) => ({ number: i + 1, numberInSurah: i + 1, text: `[test ayə ${i + 1}]`, juz: 1, page: 1 }))
}
function surahEdition(identifier, type) {
  return {
    number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', englishNameTranslation: 'The Opening',
    numberOfAyahs: 7, revelationType: 'Meccan', ayahs: ayahs(7),
    edition: { identifier, language: identifier.split('.')[0], type, format: 'text' },
  }
}

// Brauzerin özü-özünə yaratdığı, saytın xətası olmayan səs-küy
const IGNORED = [
  /favicon/i,
  /googleapis\.com|gstatic/i,   // Google xidmətləri (GIS, YouTube önizləmələri) testdə əlçatmaz ola bilər
  /Failed to load resource.*(fonts\.g|aladhan|alquran|everyayah|islamic\.network|hadeethenc|quranenc|jsdelivr|githubusercontent)/i,
  /service ?worker/i,
  /\[vite\]/i,
  // Öz API-mizin GÖZLƏNİLƏN 4xx cavabları — brauzer onları "Failed to load resource" kimi yazır, UI özü göstərir:
  //   401 girişsiz /me, yanlış şifrə, admin 2FA kodu · 403 rol / nümayəndə deyil · 404 naməlum ləqəb, köhnə keçid,
  //   olmayan otaq · 406/409 toqquşma. Hesab marşrutlarında (auth, personal, admin users/2fa) həm də 400:
  //   yanlış şifrə / kod (server/users.js, security.js → wrong_password, invalid_code) — UI özü göstərir.
  // Qalanı gizlədilmir: 429, 5xx və tutulmamış sorğunun 599-u konsol xətası olaraq qalır.
  //   hesab (server/users.js, security.js) · D (read-together, family, hifz-tests) · I (challenges, classes, cal-feed)
  //   · K (profile, u, dua-wall, mosque-rep, mosques, weekly) · qrup otaqları (groups)
  /Failed to load resource: the server responded with a status of 40[0-9]\b.*\/api\/(auth\/|personal\/|admin\/(users|role-audit|2fa|summary))/i,
  /Failed to load resource: the server responded with a status of 40[13469]\b.*\/api\/(read-together|quiz-rooms|family|hifz-tests|challenges|classes|cal-feed|profile|u|dua-wall|mosque-rep|mosques|weekly|groups|dua-friend|fajr-buddy|mosque-suggestions|hajj-journey|trust-box)(\/|\?|$)/i,
  // İcma lövhələri: gözlənilən 401 (girişsiz), 404 (köhnə gizli keçid), 409 (dolu / arxiv)
  /Failed to load resource: the server responded with a status of 40[1349]\b.*\/api\/(prayer-rooms|janaza|volunteers)(\/|\?|$)/i,
]

// Öz API-miz: yerli preview (127.0.0.1 / localhost) və ya VITE_API_URL (https://muslims.cc — AI çatı) üzərində /api/…
// Xarici hostların /api/ yolları (hadeethenc.com/api, api.quran.com/api/v4) bura AİD DEYİL.
const isOwnApi = (u) => u.pathname.startsWith('/api/') &&
  (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === 'muslims.cc' || u.hostname.endsWith('.muslims.cc'))

/**
 * Tutulmamış öz API sorğusunu 599 ilə cavablandır və siyahıya yaz. Səhifənin İLK route-u olmalıdır
 * (ən aşağı prioritet). `page` fikstürü bunu özü edir; spec-in özü açdığı ikinci səhifə
 * (browser.newContext → newPage) üçün də çağırın — yoxsa onun sorğuları vite preview proksisi ilə canlı sayta gedir.
 * problems — massiv və ya onu qaytaran funksiya (konsol problemlərinə də yazılır).
 * Qaytarır: sorğuların siyahısı (testin sonunda boş olmalıdır).
 */
export async function blockUnmockedApi(p, problems = null) {
  const unmocked = []
  await p.route(isOwnApi, (route) => {
    const req = route.request()
    const msg = `unmocked API: ${req.method()} ${new URL(req.url()).pathname}`
    unmocked.push(msg)
    const sink = typeof problems === 'function' ? problems() : problems
    if (sink) sink.push(msg)
    return route.fulfill({ status: 599, json: { error: 'unmocked in e2e', code: 'unmocked' } })
  })
  return unmocked
}

// Saxta Google Identity Services (src/utils/googleSignIn.js-in işlətdiyi hissə)
const GIS_STUB = `(() => {
  let cfg = null
  window.google = { accounts: { id: {
    initialize(c) { cfg = c },
    renderButton(el, opts) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = 'Google'
      b.setAttribute('data-gis-stub', (opts && opts.text) || '')
      b.setAttribute('data-gis-locale', (opts && opts.locale) || '')
      b.style.cssText = 'min-height:44px;padding:0 24px;border-radius:22px;border:1px solid #747775;background:#fff;color:#1f1f1f;font:500 14px sans-serif'
      b.onclick = () => cfg && cfg.callback({ credential: 'test-google-credential', select_by: 'btn' })
      el.appendChild(b)
    },
    prompt() {}, cancel() {}, disableAutoSelect() {},
  } } }
})()`

// page → həmin testin consoleProblems siyahısı (fikstürlər arasında dövr olmadan)
const problemsOf = new WeakMap()

export const test = base.extend({
  consoleProblems: async ({ page }, use) => {
    const problems = []
    problemsOf.set(page, problems)
    page.on('console', (msg) => {
      const t = msg.text()
      // "Failed to load resource" mesajında URL olmur — mənbəni location-dan götür
      const where = `${t} ${msg.location()?.url || ''}`
      const isI18n = t.includes('[i18n]')
      if ((msg.type() === 'error' || isI18n) && !IGNORED.some(r => r.test(where))) problems.push(`[${msg.type()}] ${t} ${msg.location()?.url || ''}`.trim())
    })
    page.on('pageerror', (err) => problems.push(`[pageerror] ${err.message}`))
    await use(problems)
  },

  page: async ({ page }, use) => {
    // CI yükünü lokalda təqlid (flaky testi tapmaq üçün): E2E_CPU_THROTTLE=4 npx playwright test … --repeat-each=10.
    // Susmaya görə sönükdür; yalnız Chromium (CDP). GitHub runner-in 4 vCPU / 4 işçisi lokal maşından xeyli yavaşdır.
    const cpuRate = Number(process.env.E2E_CPU_THROTTLE || 0)
    if (cpuRate > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpuRate })
    // Tutulmamış öz API sorğusu — İLK qeyd olunur (Playwright-da ən aşağı prioritet: aşağıdakı bütün
    // saxtalar və spec-lərin öz route-ları ondan əvvəl işləyir). Əvvəllər belə sorğu vite preview-un
    // proksisi ilə CANLI sayta gedirdi. İndi 599 alır, test sonunda uğursuz olur (yeni endpoint → saxta əlavə et).
    // consoleProblems "page"-dən asılıdır (dövr olmasın deyə) — siyahı sorğu anında götürülür
    const unmocked = await blockUnmockedApi(page, () => problemsOf.get(page))
    // Zəif cihaz rejimi (utils/liteDevice) nüvə sayından asılıdır: GitHub runner-də 4 vCPU
    // → "lite", lokalda isə yox. Testlər hər yerdə EYNİ rejimdə işləsin deyə sabitlənir.
    await page.addInitScript(() => { try { localStorage.setItem('muslim_cc_motion', 'full') } catch { /* */ } })
    // D dəstəsi: ilk gəlişdəki "turu başlat?" təklifi (components/tour/TourOffer) testlərdə çıxmasın —
    // üzən kart düymələri örtə bilər. Turun öz testi (tour-whatsnew.spec.js) bu açarı silir.
    await page.addInitScript(() => { try { if (!localStorage.getItem('qm_tour_v1')) localStorage.setItem('qm_tour_v1', '{"offered":true}') } catch { /* */ } })
    // Ana səhifənin sakit kartı (components/home/HomeNudge: «Nədən başlamaq istəyirsiniz?» / «Ötən həftəniz») —
    // başqa testlərdə bölmələri aşağı itələməsin. Öz testi (home-retention.spec.js) bu açarı silir.
    await page.addInitScript(() => { try { if (!localStorage.getItem('home_nudge_v1')) localStorage.setItem('home_nudge_v1', '{"pd":true,"w":"9999-12-31"}') } catch { /* */ } })
    await page.route(/api\.aladhan\.com\//, route => route.fulfill({ json: TIMINGS }))
    // /haram-scale: OSM xəritə kafelləri real serverə getməsin (OSM kafel siyasəti, oflayn test) — 1×1 boz PNG
    await page.route(/^https:\/\/tile\.openstreetmap\.org\//, route => route.fulfill({ contentType: 'image/png', body: STUB_TILE_PNG }))
    // v5.7: hava (components/home/WeatherDua) — standart: aydın, küləksiz (kart görünmür)
    await page.route(/api\.open-meteo\.com\/v1\/forecast/, route => route.fulfill({ json: { current: { weather_code: 0, wind_speed_10m: 5, temperature_2m: 12 } } }))
    await page.route(/api\.alquran\.cloud\/v1\/surah\/\d+\/editions\//, route => {
      const eds = decodeURIComponent(route.request().url().split('/editions/')[1].split('?')[0]).split(',')
      route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(e => surahEdition(e, e.startsWith('ar.') ? 'quran' : 'translation')) } })
    })
    // Günün ayəsi (/v1/ayah/<n>/editions/…) — real API-yə getməsin (paralel testlərdə
    // alquran.cloud sorğuları rədd edir, CORS xətası konsola düşürdü)
    await page.route(/api\.alquran\.cloud\/v1\/ayah\/\d+\/editions\//, route => {
      const eds = decodeURIComponent(route.request().url().split('/editions/')[1].split('?')[0]).split(',')
      route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(e => ({
        number: 1, numberInSurah: 1, text: '[test 1:1]', surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha' },
        edition: { identifier: e, language: e.split('.')[0], type: e.startsWith('ar.') ? 'quran' : 'translation', format: 'text' },
      })) } })
    })
    // C dəstəsi: "s:a" formasında tək ayə (components/quote/content → fetchAyah; /quran-meaning nəticələri)
    await page.route(/api\.alquran\.cloud\/v1\/ayah\/\d{1,3}:\d{1,3}\/editions\//, route => {
      const url = route.request().url()
      const ref = decodeURIComponent(url.split('/v1/ayah/')[1].split('/')[0])
      const [s, a] = ref.split(':').map(Number)
      const eds = decodeURIComponent(url.split('/editions/')[1].split('?')[0]).split(',')
      route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(e => ({
        number: s * 1000 + a, numberInSurah: a, text: `[test ${s}:${a} ${e}]`,
        surah: { number: s, name: 'سورة', englishName: `Surah ${s}` },
        edition: { identifier: e, language: e.split('.')[0], type: e.startsWith('quran') ? 'quran' : 'translation', format: 'text', name: `Test ${e}`, englishName: `Test ${e}` },
      })) } })
    })
    await page.route(/api\.alquran\.cloud\/v1\/surah(\?|$)/, route => route.fulfill({
      // 1-ci sürə real adı ilə (testlər onu adla tapıb açır), qalanları yer tutucu
      json: { code: 200, status: 'OK', data: Array.from({ length: 114 }, (_, i) => (i === 0
        ? { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', englishNameTranslation: 'The Opening', numberOfAyahs: 7, revelationType: 'Meccan' }
        : { number: i + 1, name: 'سورة', englishName: `Surah ${i + 1}`, englishNameTranslation: 'Test', numberOfAyahs: 7, revelationType: i % 3 ? 'Medinan' : 'Meccan' })) },
    }))
    // Öz API-miz (src/api/*) — susmaya görə boş məzmun: nəticə serverdəki
    // məlumatdan asılı olmasın. Formalar server/content.js ilə eynidir:
    //   /api/content/<kolleksiya> → []   /api/content/version → { version, collections }
    //   /api/singletons/<id>      → null (sənəd yoxdur — klient standartı göstərir;
    //                                server 404 verir, amma 404 konsol xətası yaradır)
    // Yalnız yolun ƏVVƏLİ /api/... (dev-də /src/api/content.js modulu da var — onu tutmamalı)
    await page.route((u) => /^\/api\/(content|singletons|push|admin)(\/|$)/.test(u.pathname), (route) => {
      const url = new URL(route.request().url())
      if (url.pathname === '/api/content/version') return route.fulfill({ json: { version: 0, collections: {} } })
      if (url.pathname.startsWith('/api/content/')) return route.fulfill({ json: url.pathname.split('/').length > 4 ? null : [] })
      if (url.pathname.startsWith('/api/singletons/')) return route.fulfill({ json: null })
      if (url.pathname === '/api/push/vapid-public-key') return route.fulfill({ status: 503, json: { error: 'Web Push not configured' } })
      if (url.pathname.startsWith('/api/push/')) return route.fulfill({ json: { ok: true } })
      // Admin: daxil olunmayıb (adminAuth.js-dəki saxta sessiya bunu əvəz edir; /api/admin/summary, /api/admin/users/:id də —
      // adminAuth.js EMPTY_SUMMARY, tests/e2e/admin-users-mail.spec.js)
      return route.fulfill({ status: 401, json: { error: 'Unauthorized' } })
    })
    // Öz YouTube videolarımız (server/youtube-videos.js, components/media/SiteVideo) — susmaya görə yoxdur (tests/e2e/site-video.spec.js öz siyahısını qoyur)
    await page.route((u) => u.pathname === '/api/videos/map', (route) => route.fulfill({ json: { videos: [] } }))
    // İstifadəçi hesabı (server/users.js) — susmaya görə DAXİL OLMAYIB. Passkey avtomatik doldurma
    // (/login) seçimləri alır; real WebAuthn testdə işləmir (rpId saxtadır) — klient səssizcə dayanır.
    // Spec-lər (tests/e2e/userAuth.js) öz saxta sessiyası ilə əvəz edir.
    await page.route((u) => u.pathname.startsWith('/api/auth/'), (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname === '/api/auth/passkey/login/options') {
        return route.fulfill({ json: { challengeId: 'c'.repeat(24), options: { challenge: 'dGVzdC1jaGFsbGVuZ2UtMDAwMDAwMDA', rpId: 'invalid.test', timeout: 300000, userVerification: 'required', allowCredentials: [] } } })
      }
      if (pathname === '/api/auth/forgot') return route.fulfill({ json: { ok: true } })
      return route.fulfill({ status: 401, json: { error: 'Unauthorized', code: 'unauthenticated' } })
    })
    // Şəxsi xatırlatmalar (server/personal.js) — susmaya görə boş; tests/e2e/personalApi.js öz saxtasını qoyur
    await page.route((u) => u.pathname === '/api/personal' || u.pathname.startsWith('/api/personal/'), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/personal/letters') return route.fulfill({ json: { letters: [], consent: false, emailVerified: true, max: 50, maxLength: 4000 } })
      if (get && pathname === '/api/personal/loved') return route.fulfill({ json: { items: [], consent: false, emailVerified: true, lovedEmail: true, share: { active: false, createdAt: null, followers: [] }, following: [], max: 50 } })
      if (get && pathname === '/api/personal/zakat') return route.fulfill({ json: { reminder: null, consent: false, emailVerified: true } })
      if (pathname === '/api/personal/push-link/status') return route.fulfill({ json: { linked: false } })
      return route.fulfill({ status: 401, json: { error: 'Unauthorized', code: 'unauthenticated' } })
    })
    // D mərhələsi (server/readTogether.js, family.js, hifzTest.js) — susmaya görə boş / girişsiz.
    // Spec-lər tests/e2e/socialApi.js ilə öz saxtasını qoyur.
    await page.route((u) => /^\/api\/(read-together|quiz-rooms|family|hifz-tests)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/family') return route.fulfill({ json: { circle: null, cards: [], share: null, consent: false, limits: {} } })
      if (get && pathname === '/api/hifz-tests') return route.fulfill({ json: { tests: [], max: 10 } })
      if (get && pathname === '/api/read-together/mine') return route.fulfill({ json: { rooms: [], max: 3 } })
      if (get && pathname === '/api/quiz-rooms/mine') return route.fulfill({ json: { rooms: [] } })
      if (pathname === '/api/quiz-rooms/join') return route.fulfill({ status: 404, json: { error: 'bad_code', code: 'bad_code' } })
      // Girişsiz keçidlər (yoxlayan, qonaq) — serverdə olmayan token → 404 (real serverin cavabı)
      if (pathname === '/api/hifz-tests/open' || pathname === '/api/hifz-tests/submit') return route.fulfill({ status: 404, json: { error: 'Invalid link', code: 'invalid_token' } })
      if (pathname === '/api/read-together/join') return route.fulfill({ status: 404, json: { error: 'invalid_invite', code: 'invalid_invite' } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // I mərhələsi (server/challenges.js, classes.js, calFeed.js, familyRamadan.js) — susmaya görə boş / girişsiz.
    // tests/e2e/togetherApi.js öz saxtasını qoyur. /api/family/ramadan — Ramazan mövsümü bağlı, dairə yoxdur.
    await page.route((u) => /^\/api\/(challenges|classes|cal-feed|family\/ramadan)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/challenges') return route.fulfill({ json: { challenges: [], limits: {} } })
      if (get && pathname === '/api/classes') return route.fulfill({ json: { teaching: [], learning: [], limits: {} } })
      if (get && pathname === '/api/cal-feed') return route.fulfill({ json: { enabled: false, cats: null, lang: null, createdAt: null, available: [] } })
      if (get && pathname === '/api/family/ramadan') return route.fulfill({ json: { season: { open: false, hyear: 1448, start: '2027-02-08', end: '2027-03-09', phase: null }, circle: null } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // K mərhələsi (server/publicProfile.js, duaWall.js, mosqueRep.js, weekly.js) — susmaya görə boş / bağlı.
    // tests/e2e/vK-community.spec.js öz saxtasını qoyur.
    await page.route((u) => /^\/api\/(profile|u|dua-wall|mosque-rep|mosques|weekly)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/profile/public') return route.fulfill({ json: { profile: null, limits: {} } })
      if (get && pathname === '/api/weekly') return route.fulfill({ json: { prefs: null, emailVerified: true, stats: [], nextReport: null } })
      if (get && pathname === '/api/dua-wall') return route.fulfill({ json: { items: [], next: null } })
      if (get && pathname === '/api/mosques/verified') return route.fulfill({ json: { mosques: {} } })
      if (get && pathname === '/api/mosque-rep') return route.fulfill({ status: 403, json: { error: 'No mosque', code: 'no_mosque' } })
      if (get && /^\/api\/(u|mosques)\//.test(pathname)) return route.fulfill({ status: 404, json: { error: 'Not found', code: 'not_found' } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // Əmanət qutusu (server/trustBox.js) — susmaya görə qutu yoxdur; gizli keçid → 404. tests/e2e/trust-box.spec.js öz saxtasını qoyur.
    await page.route((u) => /^\/api\/trust-box(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      if (route.request().method() === 'GET' && pathname === '/api/trust-box') return route.fulfill({ json: { box: null, maxBlob: 262144 } })
      if (pathname === '/api/trust-box/open') return route.fulfill({ status: 404, json: { error: 'Invalid link', code: 'invalid_token' } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // Sübh yoldaşı (server/fajrBuddy.js) — susmaya görə cüt yoxdur; məscid təklifləri (server/mosqueSuggest.js) — boş siyahı
    await page.route((u) => /^\/api\/(fajr-buddy|mosque-suggestions)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/fajr-buddy') return route.fulfill({ json: { status: 'none', verified: true, push: false, delayMin: 20 } })
      if (get && pathname === '/api/mosque-suggestions') return route.fulfill({ json: { items: [] } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // P3 (server/duaFriend.js, hajjJourney.js) — susmaya görə qoşulmayıb / səfər yoxdur; gizli keçid → 404
    await page.route((u) => /^\/api\/(dua-friend|hajj-journey)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/dua-friend') return route.fulfill({ json: { joined: false, verified: true, pair: null, inbox: [], roundDays: 30 } })
      if (get && pathname === '/api/hajj-journey') return route.fulfill({ json: { journey: null, stages: {}, inCircle: false } })
      if (get && pathname === '/api/hajj-journey/family') return route.fulfill({ json: { inCircle: false, journeys: [] } })
      if (pathname === '/api/hajj-journey/view') return route.fulfill({ status: 404, json: { error: 'Invalid link', code: 'invalid_token' } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // İcma lövhələri (server/prayerRooms.js, janaza.js, volunteers.js) — susmaya görə boş siyahılar; gizli cənazə keçidi → 404.
    // tests/e2e/community-boards-*.spec.js öz saxtasını qoyur.
    await page.route((u) => /^\/api\/(prayer-rooms|janaza|volunteers)(\/|$)/.test(u.pathname), (route) => {
      const { pathname } = new URL(route.request().url())
      const get = route.request().method() === 'GET'
      if (get && pathname === '/api/prayer-rooms') return route.fulfill({ json: { items: [], cities: [], types: [] } })
      if (get && pathname === '/api/janaza/public') return route.fulfill({ json: { items: [] } })
      if (pathname === '/api/janaza/view') return route.fulfill({ status: 404, json: { error: 'Invalid link', code: 'invalid_token' } })
      if (get && pathname === '/api/volunteers') return route.fulfill({ json: { items: [], mosques: [] } })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // Ümmətin Canlı Xətmi (server/globalKhatm.js) — susmaya görə boş dövr; ictimai SSE bir "hello" göndərib
    // bağlanır (retry çox böyükdür — yenidən qoşulmur). tests/e2e/khatm.spec.js öz saxtasını qoyur.
    await page.route((u) => u.pathname.startsWith('/api/khatm/'), (route) => {
      const { pathname } = new URL(route.request().url())
      const empty = { roundNo: 1, startedAt: Date.UTC(2026, 10, 1), bits: '', readCount: 0, active: 0, total: 604 }
      if (pathname === '/api/khatm/state') return route.fulfill({ json: empty })
      if (pathname === '/api/khatm/stats') return route.fulfill({ json: { roundNo: 1, readCount: 0, active: 0, rounds: 0 } })
      if (pathname === '/api/khatm/rounds') return route.fulfill({ json: { rounds: [], page: 1, pages: 1, total: 0, ramadan: null } })
      if (pathname === '/api/khatm/me') return route.fulfill({ json: { claim: null, rounds: [], dedications: [], loved: [], minReadMs: 40000, claimMs: 1800000 } })
      if (pathname === '/api/khatm/live') return route.fulfill({ status: 200, contentType: 'text/event-stream', body: `retry: 86400000\n\nevent: hello\ndata: ${JSON.stringify(empty)}\n\n` })
      return route.fulfill({ status: 401, json: { error: 'unauthenticated', code: 'unauthenticated' } })
    })
    // Google ilə giriş (accounts.google.com/gsi/client) — real Google-a getməsin: kiçik saxta GIS.
    // Düymə basılanda callback-ə saxta ID tokeni verir (server cavabını spec saxtalaşdırır).
    await page.route(/^https:\/\/accounts\.google\.com\/gsi\//, (route) => (route.request().url().includes('/gsi/client')
      ? route.fulfill({ contentType: 'text/javascript', body: GIS_STUB })
      : route.abort()))
    // Cihazlar arası sinxronizasiya (server/sync.js) — susmaya görə yaddaşda (hər səhifəyə ayrıca);
    // hesab sinxronizasiyası girişdən sonra blok yarada bilər. sync.spec.js / account-sync.spec.js öz serverini qoyur.
    const syncBlobs = new Map()
    await page.route((u) => /^\/api\/sync\/[^/]+$/.test(u.pathname), (route) => {
      const req = route.request()
      const id = new URL(req.url()).pathname.split('/').pop()
      const row = syncBlobs.get(id)
      if (req.method() === 'GET') return row ? route.fulfill({ json: row }) : route.fulfill({ status: 404, json: { error: 'not_found' } })
      if (req.method() === 'PUT') {
        const { blob, version = 0 } = req.postDataJSON() || {}
        const cur = row ? row.version : 0
        if (cur !== version) return route.fulfill({ status: 409, json: { version: cur } })
        syncBlobs.set(id, { blob, version: cur + 1, updatedAt: Date.now() })
        return route.fulfill({ json: { version: cur + 1, updatedAt: Date.now() } })
      }
      if (req.method() === 'DELETE') { syncBlobs.delete(id); return route.fulfill({ json: { ok: true } }) }
      return route.fulfill({ status: 405, json: {} })
    })
    // Ümmətin sayğacı (server/ummah.js) — preview-da API yoxdur; testlər öz route-u ilə əvəz edə bilər
    await page.route((u) => u.pathname === '/api/ummah', (route) => (route.request().method() === 'POST'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: { day: '2026-01-01', today: { salawat: 0, dhikr: 0, juz: 0 }, total: { salawat: 0, dhikr: 0, juz: 0 } } })))
    // v7.2: "indi zikr edənlər" xəritəsi (server/ummah.js → /api/ummah/here)
    await page.route((u) => u.pathname === '/api/ummah/here', (route) => (route.request().method() === 'POST'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: { window: 600, cells: [{ lat: 40, lng: 50, n: 3 }, { lat: 22, lng: 40, n: 12 }, { lat: -6, lng: 106, n: 5 }] } })))
    // v7.3: hilal müşahidələri (server/sightings.js → /api/sightings)
    await page.route((u) => u.pathname === '/api/sightings', (route) => (route.request().method() === 'POST'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: { date: '2026-01-01', from: '2025-12-31', to: '2026-01-02', cells: [
        { lat: 40, lng: 50, seen: 2, notSeen: 1, methods: { eye: 2, binoculars: 1, telescope: 0, camera: 0 } },
        { lat: 21, lng: 40, seen: 5, notSeen: 0, methods: { eye: 4, binoculars: 0, telescope: 1, camera: 0 } },
        { lat: -6, lng: 107, seen: 0, notSeen: 3, methods: { eye: 3, binoculars: 0, telescope: 0, camera: 0 } }] } })))
    // v6.2: Quran.com ayə sözləri / qiraət vaxtları (ReciterCompare, /quran) — canlı şəbəkəyə getməsin;
    // headless brauzerə API 404 qaytarır → konsol xətası. Spec-lər öz route-ları ilə əvəz edir.
    await page.route(/api\.quran\.com\/api\/v4\/(recitations\/\d+\/by_ayah|verses\/by_key)\//, route => route.fulfill({ json: {} }))
    // Təcvid rəngləri (utils/tajweed, oxuyucuda opt-in) — fikstür surəsi kimi 7 ayə; mətn quran.com-un 1:2 cavabıdır (verbatim)
    await page.route(/api\.quran\.com\/api\/v4\/quran\/verses\/uthmani_tajweed/, route => {
      const s = Number(new URL(route.request().url()).searchParams.get('chapter_number')) || 1
      route.fulfill({ json: { verses: Array.from({ length: 7 }, (_, i) => ({ id: i + 1, verse_key: `${s}:${i + 1}`, text_uthmani_tajweed: TAJWEED_1_2 })) } })
    })
    // Səs faylları və xarici şriftlər testdə lazım deyil
    await page.route(/\.(mp3|ogg|wav)(\?|$)/, route => route.abort())
    // v3.2: yeni xarici mənbələr (HadeethEnc, QuranEnc, hadith-api) — CI-da canlı şəbəkəyə getməsin.
    // Spec-lər öz page.route-ları ilə bunların üstünə yazır (sonra qeydə alınan qalib gəlir).
    await page.route(/hadeethenc\.com\/api\/|quranenc\.com\/api\/|cdn\.jsdelivr\.net\/gh\/fawazahmed0|raw\.githubusercontent\.com\/fawazahmed0/, route => route.abort())
    // Qrup otaqları (server/groups.js) — susmaya görə serverdə otaq yoxdur (GET → 404, UI "Otaq tapılmadı");
    // yaratma və dəyişiklik 503 (preview-da server yoxdur). group-dua.spec.js və s. öz saxtasını qoyur.
    await page.route((u) => /^\/api\/groups(\/|$)/.test(u.pathname), (route) => (route.request().method() === 'GET'
      ? route.fulfill({ status: 404, json: { error: 'not found' } })
      : route.fulfill({ status: 503, json: { error: 'unavailable' } })))
    // C dəstəsi: Quranda məna ilə axtarış (server/quranMeaning.js) — susmaya görə iki yoxlanmış istinad.
    // tests/e2e/batch-c.spec.js öz saxtasını qoyur (boş nəticə, 429 və s.)
    await page.route((u) => u.pathname === '/api/quran-meaning', (route) => route.fulfill({
      json: { results: [{ s: 2, a: 153 }, { s: 94, a: 5 }], cached: false },
    }))
    // "Səhv bildir" / AI qiymətləndirməsi (server/feedback.js → POST /api/feedback)
    await page.route((u) => u.pathname === '/api/feedback', (route) => route.fulfill({ status: 201, json: { ok: true } }))
    // "Tərcüməni düzəlt" (server/i18nSuggest.js → POST /api/i18n/suggest) — tests/e2e/i18n-fix.spec.js öz saxtasını qoyur
    await page.route((u) => u.pathname === '/api/i18n/suggest', (route) => route.fulfill({ status: 201, json: { ok: true } }))
    // Namaz vaxtları abunəliyi və vidjet (server/ics.js) — brauzer adətən yalnız linki göstərir; açılsa — boş cavab
    await page.route((u) => u.pathname === '/api/prayer.ics', (route) => route.fulfill({ contentType: 'text/calendar', body: 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//muslims.cc//e2e//EN\r\nEND:VCALENDAR\r\n' }))
    await page.route((u) => u.pathname === '/api/prayer.json', (route) => route.fulfill({ json: { days: [] } }))
    // Analitika mayakı və brauzer xəta hesabatı — klient navigator.webdriver-də göndərmir; yenə də canlıya getməsin
    await page.route((u) => u.pathname === '/api/a' || u.pathname === '/api/client-error' || u.pathname === '/api/v' || u.pathname === '/api/q', (route) => route.fulfill({ status: 204 }))
    // Sayt sürəti (server/webVitals.js → GET /api/admin/vitals) — admin statistika bölməsinin altındakı panel
    await page.route((u) => u.pathname === '/api/admin/vitals', (route) => route.fulfill({ json: { days: 28, from: '2026-01-01', to: '2026-01-28', total: {}, groups: [], thresholds: { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25] } } }))
    await use(page)
    // Test sonu: tutulmamış öz API sorğusu olmamalıdır (hər spec üçün — expectCleanConsole çağırılmasa da)
    expect(unmocked, 'tutulmamış /api sorğusu — tests/e2e/fixtures.js-ə saxta əlavə edin').toEqual([])
    // TEAM.md: boş role="alert" heç vaxt render olunmur (ekran oxuyucusu boş xəbərdarlıq elan edir; strict-mode toqquşması)
    // (vaxt həddi ilə: səhifənin əsas axını məşğuldursa — məs. saxta saat — count() bitməyə bilər; teardown asılmasın)
    const emptyAlerts = await Promise.race([
      page.locator('[role="alert"]:empty').count().catch(() => 0),
      new Promise((resolve) => setTimeout(() => resolve(0), 2000)),
    ])
    expect(emptyAlerts, 'boş [role=alert] elementi render olunub').toBe(0)
  },
})

export { expect }

/** Testin sonunda: konsolda xəta və ya əskik tərcümə xəbərdarlığı yoxdur. */
export function expectCleanConsole(problems) {
  expect(problems, 'konsolda xəta / [i18n] xəbərdarlığı olmamalıdır').toEqual([])
}

/**
 * Səhifə yüklənsin (lazy chunk-lar). "networkidle" ən çox 3 san gözlənilir:
 * Şəbəkə (xarici API-lər, gec yüklənən chunk-lar) bəzən tam "sakit" olmur —
 * limitsiz gözləmə hər testin bütün vaxtını yeyirdi.
 */
export async function settle(page) {
  await page.waitForLoadState('load').catch(() => {})
  await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {})
}

/**
 * DeferRender (components/DeferRender) içindəki bölməni tap və ekrana gətir.
 * Hədəf DOM-da yoxdursa, hələ qurulmamış İLK yer tutucunu (.defer-ph) ekranın ortasına gətirir və
 * hədəf görünənə qədər təkrarlayır. İlk yer tutucu qurulmayınca növbətisinə keçilmir — heç bir bölmə
 * atlanmır. Yer tutucu qalmayıbsa — hədəf tənbəl chunk-dadır, sadəcə gözlənilir. rAF gözləmir
 * (page.clock.install ilə də işləyir); fasilələr Node tərəfindədir.
 * NİYƏ kor sürüşmə (mouse.wheel / scrollBy dövrü) yox: settle() səhifə hələ qurularkən qayıda bilir;
 * onda ilk sürüşmə qısa səhifənin footer-inə düşür, məzmun yuxarıda böyüyəndə brauzerin scroll
 * anchoring-i footer-i yerində saxlayır → bölmə ekranın ÜSTÜNDƏ qalır və heç vaxt yüklənmir
 * (kaaba-3d, CPU ×4-də 10/10, 2026-11-25). Reload-dan sonra brauzerin sürüşmə bərpası da eyni effekti verir.
 * target — data-testid və ya Locator. Qaytarır: Locator.
 */
export async function reach(page, target, { timeout = 20_000 } = {}) {
  const loc = typeof target === 'string' ? page.getByTestId(target) : target
  await expect(async () => {
    if (await loc.count()) return
    await page.evaluate(() => {
      const ph = [...document.querySelectorAll('.defer-ph')].find((el) => el.getClientRects().length)
      ph?.scrollIntoView({ block: 'center' })
    })
    expect(await loc.count(), `${target} hələ DOM-da yoxdur`).toBeGreaterThan(0)
  }).toPass({ timeout, intervals: [100, 250, 500] })
  // scrollIntoViewIfNeeded "stable" gözləyir — yuxarıda bölmələr qurulduqca element sürüşür
  await loc.first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
  return loc
}

/**
 * Admin paneli → Təhlükəsizlik API-sinin saxtası (server/adminSecurity.js): /api/admin/audit, /api/admin/security/*.
 * fakeAdminSession-dan (tests/e2e/adminAuth.js) SONRA çağırın — sonra qeydə alınan route qalib gəlir.
 * Server qaydaları təqlid olunur: editor → 403; admin — jurnalda özü + redaktorlar, yalnız öz sessiyaları, unblock 403;
 * cari sessiya confirmCurrent-siz → 409 confirm_current. Qaytarır: state ({ requests, bodies, sessions, blocks }).
 */
export async function fakeAdminSecurityApi(page, { role = 'superadmin' } = {}) {
  const T = Date.UTC(2026, 11, 10, 9, 30)
  const me = { id: 1, email: role === 'superadmin' ? 'owner@example.com' : 'admin@example.com' }
  const entries = [
    { id: 'a3', source: 'audit', at: T, actorKind: 'admin', actorId: 11, actorRole: 'superadmin', actorEmail: 'owner@example.com', actorDeleted: false, action: 'mail.campaign', category: 'mail', targetType: 'campaign', targetId: '7', targetEmail: null, summary: { subject: 'Ramazan mübarək', recipients: 'all', recipientsCount: 120 } },
    { id: 'r9', source: 'role', at: T - 3600e3, actorKind: 'admin', actorId: 11, actorRole: 'superadmin', actorEmail: 'owner@example.com', actorDeleted: false, action: 'users.role', category: 'users', targetType: 'user', targetId: '42', targetEmail: 'zeyneb@example.com', summary: { from: 'user', to: 'editor' } },
    { id: 'a2', source: 'audit', at: T - 7200e3, actorKind: 'admin', actorId: 12, actorRole: 'admin', actorEmail: 'admin@example.com', actorDeleted: false, action: 'content.update', category: 'content', targetType: 'hadiths', targetId: 'h1', targetEmail: null, summary: { title: 'Niyyət', fields: ['title', 'text'] } },
    { id: 'a1', source: 'audit', at: T - 86400e3, actorKind: 'admin', actorId: 13, actorRole: 'editor', actorEmail: 'editor@example.com', actorDeleted: false, action: 'moderation.duaWall', category: 'moderation', targetType: 'dua', targetId: 'd5', targetEmail: null, summary: { action: 'hide' } },
  ]
  const state = {
    requests: [], bodies: [],
    sessions: [
      { id: 'aaaaaaaaaaaaaaaa', userId: me.id, email: me.email, role, device: 'Chrome · Windows', createdAt: T - 5 * 86400e3, lastSeenAt: T, ipTag: 'Qx7Lm2Pa', current: true },
      { id: 'bbbbbbbbbbbbbbbb', userId: me.id, email: me.email, role, device: 'Safari · iOS', createdAt: T - 9 * 86400e3, lastSeenAt: T - 86400e3, ipTag: null, current: false },
      ...(role === 'superadmin' ? [{ id: 'cccccccccccccccc', userId: 2, email: 'editor@example.com', role: 'editor', device: 'Firefox · Android', createdAt: T - 2 * 86400e3, lastSeenAt: T - 3600e3, ipTag: 'Zz9Yy8Xx', current: false }] : []),
    ],
    blocks: [
      { source: 'loginEmail', kind: 'account', key: 'l:abcdefghijklmnopqrstuv', attempts: 5, until: T + 600e3, label: 'z***@e***.com' },
      { source: 'loginIp', kind: 'ip', key: 'l:Qx7Lm2PaQx7Lm2PaQx7Lm2', attempts: 20, until: T + 300e3, label: 'IP #Qx7Lm2Pa', ipTag: 'Qx7Lm2Pa' },
    ],
  }
  const failures = [
    { id: 3, at: T - 60e3, account: 'n***@e***.org', known: false, ipTag: 'Qx7Lm2Pa', device: 'Chrome · Windows', method: 'password', reason: 'invalid' },
    { id: 2, at: T - 120e3, account: 'editor@example.com', known: true, ipTag: 'Zz9Yy8Xx', device: 'Firefox · Android', method: '2fa', reason: 'code' },
  ]
  await page.route((u) => u.pathname === '/api/admin/audit' || u.pathname.startsWith('/api/admin/security/'), async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const method = req.method()
    state.requests.push(`${method} ${url.pathname}${url.search}`)
    if (method !== 'GET' && !req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
    if (role === 'editor') return route.fulfill({ status: 403, json: { error: 'forbidden', code: 'forbidden' } })
    const body = method === 'GET' ? null : (req.postDataJSON() || {})
    if (body) state.bodies.push({ path: url.pathname, body })
    const p = url.pathname
    if (p === '/api/admin/audit') {
      const sp = url.searchParams
      let list = role === 'superadmin' ? entries : entries.filter((e) => e.actorId === 12 || e.actorRole === 'editor')
      if (sp.get('category')) list = list.filter((e) => e.category === sp.get('category'))
      if (sp.get('actor')) list = list.filter((e) => String(e.actorId) === sp.get('actor'))
      if (sp.get('q')) list = list.filter((e) => JSON.stringify(e).toLowerCase().includes(sp.get('q').toLowerCase()))
      const actors = [...new Map((role === 'superadmin' ? entries : entries.filter((e) => e.actorId === 12 || e.actorRole === 'editor')).map((e) => [e.actorId, { id: String(e.actorId), kind: 'admin', role: e.actorRole, email: e.actorEmail }])).values()]
      return route.fulfill({ json: { page: 1, pageSize: 50, total: list.length, entries: list, actors, categories: ['users', 'content', 'settings', 'mail', 'moderation', 'i18n', 'social', 'push', 'security', 'other'] } })
    }
    if (p === '/api/admin/security/failures') {
      const known = url.searchParams.get('known')
      const list = failures.filter((f) => !known || (known === '1') === f.known)
      return route.fulfill({ json: { page: 1, pageSize: 50, total: list.length, entries: list } })
    }
    if (p === '/api/admin/security/blocks') return route.fulfill({ json: { blocks: state.blocks, canUnblock: role === 'superadmin' } })
    if (p === '/api/admin/security/unblock') {
      if (role !== 'superadmin') return route.fulfill({ status: 403, json: { error: 'superadmin_required', code: 'superadmin_required' } })
      const i = state.blocks.findIndex((b) => b.source === body.source && b.key === body.key)
      if (i < 0) return route.fulfill({ status: 404, json: { error: 'not_blocked', code: 'not_blocked' } })
      state.blocks.splice(i, 1)
      return route.fulfill({ json: { ok: true } })
    }
    if (p === '/api/admin/security/sessions') return route.fulfill({ json: { sessions: state.sessions, scope: role === 'superadmin' ? 'all' : 'own', canRevokeOthers: role === 'superadmin', siteAccount: true } })
    if (p === '/api/admin/security/sessions/revoke') {
      const s = state.sessions.find((x) => x.id === body.id && x.userId === body.userId)
      if (!s) return route.fulfill({ status: 404, json: { error: 'not_found', code: 'not_found' } })
      if (role !== 'superadmin' && s.userId !== me.id) return route.fulfill({ status: 403, json: { error: 'superadmin_required', code: 'superadmin_required' } })
      if (s.current && body.confirmCurrent !== true) return route.fulfill({ status: 409, json: { error: 'confirm_current', code: 'confirm_current' } })
      if (s.current) return route.fulfill({ status: 200, json: { ok: true, current: true } })
      state.sessions = state.sessions.filter((x) => x !== s)
      return route.fulfill({ json: { ok: true, current: false } })
    }
    if (p === '/api/admin/security/sessions/revoke-others') {
      const n = state.sessions.filter((x) => x.userId === me.id && !x.current).length
      state.sessions = state.sessions.filter((x) => x.userId !== me.id || x.current)
      return route.fulfill({ json: { ok: true, revoked: n } })
    }
    return route.fulfill({ status: 404, json: { error: 'not_found', code: 'not_found' } })
  })
  return state
}

// ═══ Admin → "Sayt sağlamlığı" (server/siteHealth.js) — /api/admin/health/* saxtası ═══
// fakeAdminSession-dan SONRA çağırılır (sonra qeyd olunan marşrut qalib gəlir). opts:
//   speedConfigured (true) · speedPages (susmaya görə 2 səhifə) · ciState ('success') · backupState ('ok') · failStatus (false)
// Qaytarır: state ({ requests, resolved: Map<fp, boolean> }). Real yoxlama: tests/unit/server-site-health.test.js
export async function mockAdminHealth(page, opts = {}) {
  const now = Date.now()
  const ago = (ms) => new Date(now - ms).toISOString()
  const SHA = 'abcdef1234567890abcdef1234567890abcdef12'
  const state = { requests: [], resolved: new Map() }
  const trend = (base, n = 10, drop = 0) => Array.from({ length: n }, (_, i) => ({
    day: new Date(now - (n - 1 - i) * 864e5).toISOString().slice(0, 10), perf: i === n - 1 ? base - drop : base, lcp: 2000, cls: 0.02, tbt: 150,
  }))
  const pages = opts.speedPages || [
    { url: '/en/quran/36-yaseen', latest: { day: '2026-12-10', perf: 0.62, lcp: 3100, cls: 0.14, tbt: 640 }, trend: trend(0.9, 10, 0.28), regression: 28 },
    { url: '/', latest: { day: '2026-12-10', perf: 0.95, lcp: 1500, cls: 0.01, tbt: 80 }, trend: trend(0.95), regression: 0 },
  ]
  const groups = () => [
    { fp: '0123456789abcdef', kind: 'error', message: "Cannot read properties of null (reading 'useRef')", normalized: "Cannot read properties of null (reading 'useRef')", frame: '/assets/QuranReader-*.js', source: '/assets/QuranReader-AbC12_x9.js', line: 3,
      stack: 'TypeError: x\n    at Xe (/assets/QuranReader-AbC12_x9.js:3:9)', count: 12, first: ago(3 * 3600e3), last: ago(60e3),
      pages: [{ path: '/quran/36', count: 9 }, { path: '/quran/2', count: 3 }], browsers: [{ name: 'Safari', count: 10 }, { name: 'Chrome', count: 2 }], status: 'open', resolvedAt: null, sinceResolved: 0 },
    { fp: 'fedcba9876543210', kind: 'rejection', message: 'Failed to fetch', normalized: 'Failed to fetch', frame: '', source: '', line: 0, stack: '', count: 4, first: ago(2 * 864e5), last: ago(600e3),
      pages: [{ path: '/prayer', count: 4 }], browsers: [{ name: 'Firefox', count: 4 }], status: 'reopened', resolvedAt: ago(864e5), sinceResolved: 2 },
  ].map((g) => (state.resolved.has(g.fp) ? { ...g, status: state.resolved.get(g.fp) ? 'resolved' : 'open', resolvedAt: state.resolved.get(g.fp) ? ago(0) : null } : g))
  await page.route((u) => u.pathname.startsWith('/api/admin/health/'), async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname
    state.requests.push(`${req.method()} ${p}${url.search}`)
    if (req.method() !== 'GET' && !req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
    if (p === '/api/admin/health/status') {
      if (opts.failStatus) return route.fulfill({ status: 500, json: { error: 'Request failed', code: 'status_failed' } })
      return route.fulfill({ json: {
        now: ago(0),
        api: { sha: SHA, builtAt: ago(2 * 3600e3), repo: 'owner/repo', startedAt: ago(26 * 3600e3), uptimeSec: 26 * 3600 + 120, node: 'v22.12.0', memory: { rss: 120 * 1048576, heapUsed: 40 * 1048576, heapTotal: 64 * 1048576 } },
        db: { size: 52 * 1048576, wal: 4 * 1048576, shm: 32768, total: 56 * 1048576 + 32768, tables: [{ name: 'users', rows: 1520 }, { name: 'docs', rows: 380 }], tableCount: 96 },
        disk: { free: 18 * 1073741824, total: 40 * 1073741824 },
        backup: opts.backupState === 'bad'
          ? { state: 'bad', ageHours: 60, expectedHours: 24, at: ago(60 * 3600e3), size: 9 * 1048576, offsite: 'off', snapshotAt: ago(60 * 3600e3), snapshotBytes: 50 * 1048576, source: 'host' }
          : { state: 'ok', ageHours: 5, expectedHours: 24, at: ago(5 * 3600e3), size: 9 * 1048576, offsite: 'ok', snapshotAt: ago(5 * 3600e3), snapshotBytes: 50 * 1048576, source: 'host' },
      } })
    }
    if (p === '/api/admin/health/ci') {
      const st = opts.ciState || 'success'
      return route.fulfill({ json: {
        sha: url.searchParams.get('sha'), repo: 'owner/repo', state: st, reason: null,
        runs: [{ name: 'CI/CD', status: 'completed', conclusion: st === 'failure' ? 'failure' : 'success', event: 'push', url: 'https://github.com/owner/repo/actions/runs/1', createdAt: ago(3 * 3600e3) }],
        uptime: { open: 0, incidents: [{ number: 7, state: 'closed', createdAt: ago(5 * 864e5), closedAt: ago(5 * 864e5 - 1200e3), url: 'https://github.com/owner/repo/issues/7' }] },
      } })
    }
    if (p === '/api/admin/health/errors') {
      const want = url.searchParams.get('status') || 'open'
      const all = groups()
      const counts = { open: all.filter((g) => g.status === 'open').length, resolved: all.filter((g) => g.status === 'resolved').length, reopened: all.filter((g) => g.status === 'reopened').length }
      const list = all.filter((g) => want === 'all' || (want === 'open' ? g.status !== 'resolved' : g.status === 'resolved'))
      return route.fulfill({ json: { since: ago(26 * 3600e3), total: 16, dropped: 0, status: want, period: url.searchParams.get('period') || '7d', counts, groups: list } })
    }
    const m = /^\/api\/admin\/health\/errors\/([0-9a-f]{16})\/resolve$/.exec(p)
    if (m && req.method() === 'POST') {
      const body = req.postDataJSON() || {}
      state.resolved.set(m[1], body.resolved === true)
      return route.fulfill({ json: { ok: true, fp: m[1], status: body.resolved ? 'resolved' : 'open' } })
    }
    if (p === '/api/admin/health/speed') {
      const configured = opts.speedConfigured !== false
      return route.fulfill({ json: { configured, lastRunAt: configured ? ago(10 * 3600e3) : null, thresholds: { lcpMs: 2500, cls: 0.1, tbtMs: 600, perf: 0.9 }, pages: configured ? pages : [] } })
    }
    return route.fulfill({ status: 404, json: { error: 'Request failed', code: 'not_found' } })
  })
  return state
}

/** Ana səhifənin BÜTÜN bölmələri görünsün (2026-12-30-dan bir neçəsi susmaya görə gizlidir — utils/homeLayout DEFAULT_HIDDEN). goto-dan əvvəl çağırın. */
export const showAllHomeSections = (page) => page.addInitScript(() => {
  try { if (!localStorage.getItem('home_layout_v1')) localStorage.setItem('home_layout_v1', JSON.stringify({ v: 1, s: { o: [], h: [] } })) } catch { /* */ }
})

/** Yan menyunun tam görünüşü (kompüterdə süzgəc sahəsi yalnız tam menyudadır). goto-dan əvvəl çağırın. */
export const useFullMenu = (page) => page.addInitScript(() => { try { localStorage.setItem('qm_sidenav_mode_v1', 'full') } catch { /* */ } })

/** Quran oxuyucusunda «Görünüş» paneli (ölçü, yazı, təcvid, Zen, paralel…) — düymələr açıq paneldə basılır */
export async function openReaderView(page) {
  const btn = page.getByTestId('reader-view-btn')
  if (await btn.getAttribute('aria-expanded') !== 'true') await btn.click()
}

/** /quran siyahısında bağlı «Kəşf et» bölməsi (vizual kartlar yalnız açılanda yüklənir) */
export async function openQuranMore(page) {
  const more = page.getByTestId('qp-more')
  await more.scrollIntoViewIfNeeded()
  if (!await more.evaluate(el => el.open)) await more.locator(':scope > summary').click()
}
