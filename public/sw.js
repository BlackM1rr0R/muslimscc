// Muslims.cc — Service Worker + Push Notifications
// Keş adı dəyişəndə köhnə keş "activate" zamanı silinir:
// v4: /favicon.svg əvvəl public/-də yox idi — köhnə keşdə onun yerinə index.html
//     saxlanılıb (şəkillər keşdən birinci verilir).
// v5: brend yenidən Muslims.cc oldu — keşdə qalmış köhnə adlı index.html
//     və site.webmanifest təmizlənsin.
// v6: keş strategiyası yenidən yazıldı (performans) — bax aşağıdakı "Fetch".
//     Köhnə v5 keşində uzun sorğulu kanal URL-ləri, audio və digər üçüncü tərəf
//     cavabları yığılırdı; yeni ad onu bir dəfəlik təmizləyir.
// SW v7 (2026-12-14): /data/ — əvvəl şəbəkə (öz keşi, hədd 100); xarici API-lər ayrıca kiçik keşdə
//     (hədd 40); səhifə keşi 150 qeydlə kəsilir; /assets/ həddi 200 → 600 (ana səhifə tək özü
//     128 chunk yükləyir — 200 iki-üç səhifədən sonra lazım olanları silirdi). Kəsmə toplu və
//     gecikməli işləyir (hər put-dan sonra yox) — SW ayrıca thread-dədir, əsas thread-ə yük yoxdur.
//     CACHE_NAME ADI DƏYİŞMİR: "Oflayn saxla" Quran paketi (OfflinePack → PAGE_CACHE) ondadır.
const CACHE_NAME = 'muslims-cc-v6'
const PAGE_CACHE_MAX = 150
// Hash-li /assets/* faylları ayrıca keşdə: məzmun dəyişəndə ad da dəyişir,
// ona görə "əvvəl keş" təhlükəsizdir. Hər deploy köhnə hash-ləri yığmasın
// deyə ölçü həddi var (ən köhnələri silinir).
const ASSET_CACHE = 'muslims-cc-assets-v6'
const ASSET_CACHE_MAX = 600
// Xarici API cavabları (aladhan, alquran, open-meteo …) — oflayn üçün son cavab, kiçik həddlə
const API_CACHE = 'muslims-cc-api-v1'
const API_CACHE_MAX = 40
// Öz /data/*.json faylları (hədis, dua, ayə seçmələri) — əvvəl şəbəkə, oflayn — keş
const DATA_CACHE = 'muslims-cc-data-v1'
const DATA_CACHE_MAX = 100
// Bildiriş məlumatı keşləri (aşağıda) — activate zamanı SİLİNMƏMƏLİDİR.
// Əvvəl activate "CACHE_NAME-dən başqa hər şeyi" silirdi: hər SW yeniləməsində
// istifadəçinin əzan bildirişi ayarları da itirdi.
// v5.7: 'qm-audio-v1' — istifadəçinin oflayn saxladığı Quran səsi (utils/quranAudio)
const AUDIO_CACHE = 'qm-audio-v1'
// 2026-11-29: istifadəçinin "Oflayn saxla" ilə yüklədiyi səhifə paketi (components/OfflinePack.jsx →
// PACK_CACHE; /prayerguide: HTML, chunk-lar, zikr və hərf səsləri). /assets/ keşi kimi kəsilmir.
const PACK_CACHE = 'muslims-cc-pack-v1'
const KEEP_CACHES = [CACHE_NAME, ASSET_CACHE, API_CACHE, DATA_CACHE, AUDIO_CACHE, PACK_CACHE, 'muslims-notif-data', 'muslims-notif-shown']

const PRECACHE_URLS = [
  '/',
  '/favicon.svg',
  '/site.webmanifest',
]

// Şəbəkə-birinci keşlənən xarici API-lər (oflayn rejimdə son cavab qalır):
// əvvəlki qayda ilə eyni — host-da "api." (aladhan, alquran, open-meteo,
// exchangerate, overpass-api) və ya "overpass" (kumi.systems güzgüsü) var
const isApiHost = (host) => host.includes('api.') || host.includes('overpass')

// ── Install ──
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  )
  self.skipWaiting()
})

// ── Activate ──
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => !KEEP_CACHES.includes(n)).map((n) => caches.delete(n)))
    ).then(() => Promise.all(Object.keys(LIMITS).map(trimCache))).then(() => {
      // Navigation preload: SW oyanarkən HTML sorğusu PARALEL başlayır —
      // təkrar ziyarətdə SW-nin işə düşmə gecikməsi (mobildə 50–300 ms) aradan qalxır
      if (self.registration.navigationPreload) {
        return self.registration.navigationPreload.enable().catch(() => {})
      }
    }).then(() => {
      // Periodic Sync qeydiyyatı (Android Chrome — arxa plan yoxlama)
      if (self.registration.periodicSync) {
        return self.registration.periodicSync.register('check-prayer-times', {
          minInterval: 60 * 1000 // hər 1 dəqiqə (brauzer özü tənzimləyir, min 12 saat ola bilər)
        }).catch(() => {})
      }
    })
  )
  self.clients.claim()
  startPeriodicCheck()
})

// ── Periodic Background Sync (Android — ekran bağlı olsa belə) ──
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'check-prayer-times') {
    e.waitUntil(checkAndNotify())
  }
  // Keşdəki namaz vaxtlarını təzələ (səhifə qeydə alır — src/utils/prayerRefresh.js; dəstəklənməyəndə heç gəlmir)
  if (e.tag === 'mcc-prayer-refresh') {
    e.waitUntil(refreshPrayerTimes())
  }
})

// ── Namaz vaxtlarının arxa planda təzələnməsi (Periodic Background Sync) ──
// Şablon 'muslims-notif-data' keşindədir (activate onu silmir): { template, tz }.
// Yalnız aladhan ünvanı qəbul olunur; bu gün, sabah və birisi gün (şəhərin saat qurşağında)
// API_CACHE-ə yazılır — səhifə internetsiz açılanda networkFirst həmin cavabı tapır.
const REFRESH_PREFIX = 'https://api.aladhan.com/v1/timings/{date}?'
const REFRESH_KEY = '/pt-refresh'
const validRefreshTemplate = (t) => typeof t === 'string' && t.length < 600 && t.startsWith(REFRESH_PREFIX) && t.split('{date}').length === 2

function dateKeyIn(tz, ms) {
  try {
    const o = {}
    for (const p of new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms))) o[p.type] = p.value
    if (o.day && o.month && o.year) return `${o.day}-${o.month}-${o.year}`
  } catch (_) { /* tanınmayan saat qurşağı — cihazın saatı */ }
  const d = new Date(ms)
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`
}

async function saveRefreshTemplate(p) {
  if (!p || !validRefreshTemplate(p.template)) return
  const cache = await caches.open('muslims-notif-data')
  await cache.put(REFRESH_KEY, new Response(JSON.stringify({ template: p.template, tz: typeof p.tz === 'string' ? p.tz.slice(0, 64) : '' })))
}

async function refreshPrayerTimes() {
  try {
    const r = await (await caches.open('muslims-notif-data')).match(REFRESH_KEY)
    if (!r) return
    const { template, tz } = await r.json()
    if (!validRefreshTemplate(template)) return
    const now = Date.now()
    const cache = await caches.open(API_CACHE)
    for (let i = 0; i < 3; i++) {
      const url = template.replace('{date}', dateKeyIn(tz, now + i * 86400000))
      try {
        const res = await fetch(url)
        if (okToCache(res)) await cache.put(url, res.clone())
      } catch (_) { /* şəbəkə yoxdur — növbəti dəfə */ }
    }
    await trimCache(API_CACHE)
  } catch (_) { /* sakit */ }
}

// ── Fetch — keş strategiyası ──
//   • /assets/* (hash-li JS, CSS, şrift, SVG) → əvvəl keş (cache-first): bir dəfə
//     yüklənən fayl bir daha şəbəkəyə getmir
//   • HTML (naviqasiya) → əvvəl şəbəkə (network-first, navigation preload ilə);
//     şəbəkə yoxdursa — keşdəki səhifə, o da yoxdursa ana səhifə
//   • digər öz faylları (ikonlar, manifest) → stale-while-revalidate
//   • /data/*.json → əvvəl şəbəkə, oflayn — keş (DATA_CACHE)
//   • namaz/Quran API-ləri → əvvəl şəbəkə, oflayn — son cavab (API_CACHE)
//   • QALAN HƏR ŞEY (üçüncü tərəf API-ləri, audio, Google, xəritə) → SW toxunmur:
//     əvvəl bunlar da keşə yazılırdı — uzun sorğulu axınlar və
//     Range (206) audio cavabları keşi şişirdir, cache.put isə xəta verirdi
const okToCache = (res) => res && res.ok && res.status === 200 && res.type !== 'opaque'

// Keş həddləri. Səhifə keşində yalnız öz origin-imizin /data/-dan kənar qeydləri kəsilir: köhnə
// "Oflayn saxla" Quran paketi (114 surə — api.alquran.cloud, /data/hisn/<dil>.json) bu keşdədir.
const LIMITS = {
  [CACHE_NAME]: { max: PAGE_CACHE_MAX, trimmable: (u) => u.origin === self.location.origin && !u.pathname.startsWith('/data/') },
  [ASSET_CACHE]: { max: ASSET_CACHE_MAX },
  [API_CACHE]: { max: API_CACHE_MAX },
  [DATA_CACHE]: { max: DATA_CACHE_MAX },
}

// Ən köhnə qeydlər silinir (cache.keys() əlavə sırası ilə; put eyni URL-i sona keçirir)
async function trimCache(cacheName) {
  const lim = LIMITS[cacheName]
  if (!lim) return
  try {
    const cache = await caches.open(cacheName)
    const keys = await cache.keys()
    const victims = lim.trimmable ? keys.filter((k) => lim.trimmable(new URL(k.url))) : keys
    for (let i = 0; i < victims.length - lim.max; i++) await cache.delete(victims[i])
  } catch (_) { /* boş */ }
}

// Toplu kəsmə: ilk açılışda 128 chunk = 128 put; hər birindən sonra keys() oxumaq əvəzinə
// son yazıdan bir neçə saniyə sonra BİR dəfə kəsilir
const TRIM_DELAY = 3000
const trimPending = {}
function scheduleTrim(cacheName) {
  if (trimPending[cacheName]) return trimPending[cacheName]
  trimPending[cacheName] = new Promise((r) => setTimeout(r, TRIM_DELAY))
    .then(() => trimCache(cacheName))
    .finally(() => { trimPending[cacheName] = null })
  return trimPending[cacheName]
}

function putInCache(cacheName, request, res) {
  if (!okToCache(res)) return
  const copy = res.clone()
  caches.open(cacheName).then((cache) => cache.put(request, copy)).then(() => scheduleTrim(cacheName)).catch(() => {})
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const res = await fetch(request)
  putInCache(ASSET_CACHE, request, res)
  return res
}

// Paylaşma hədəfi (/share?text=…, manifest share_target): paylaşılan şəxsi mətn ünvandadır —
// belə səhifə keşə YAZILMIR; oflayn olanda sorğusuz /share qabığı (varsa) verilir
const isPrivateShare = (u) => /^\/(?:[a-z]{2,3}\/)?share\/?$/.test(u.pathname) && u.search !== ''

async function networkFirstPage(e) {
  const priv = isPrivateShare(new URL(e.request.url))
  try {
    const preloaded = await e.preloadResponse
    const res = preloaded || await fetch(e.request)
    if (!priv) putInCache(CACHE_NAME, e.request, res)
    return res
  } catch (err) {
    return (await caches.match(e.request, { ignoreSearch: priv })) || (await caches.match('/')) || Response.error()
  }
}

async function networkFirst(request, cacheName) {
  try {
    const res = await fetch(request)
    putInCache(cacheName, request, res)
    return res
  } catch (err) {
    // Əvvəl öz keşi, sonra hamısı (köhnə SW v6 və Quran paketi cavabları CACHE_NAME-dədir)
    const cached = (await (await caches.open(cacheName)).match(request).catch(() => undefined)) || (await caches.match(request))
    if (cached) return cached
    throw err
  }
}

async function staleWhileRevalidate(e) {
  const cached = await caches.match(e.request)
  const network = fetch(e.request).then((res) => { putInCache(CACHE_NAME, e.request, res); return res })
  if (cached) {
    e.waitUntil(network.catch(() => {}))
    return cached
  }
  return network
}

// v5.7: oflayn saxlanmış Quran səsi. Brauzer səsi hissə-hissə (Range) istəyir —
// keşdəki tam fayldan 206 cavabı burada qurulur (Safari yalnız 206 qəbul edir).
// Keşdə yoxdursa — adi şəbəkə sorğusu.
async function offlineAudio(request, cacheName = AUDIO_CACHE) {
  try {
    const hit = await (await caches.open(cacheName)).match(request.url)
    if (hit) {
      const range = request.headers.get('range')
      if (!range) return hit
      const buf = await hit.arrayBuffer()
      const size = buf.byteLength
      const m = /bytes=(\d*)-(\d*)/.exec(range)
      let start = 0, end = size - 1
      if (m && m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), size - 1) }
      else if (m && m[2]) start = Math.max(0, size - Number(m[2]))
      if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
      return new Response(buf.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Content-Length': String(end - start + 1),
          'Accept-Ranges': 'bytes',
        },
      })
    }
  } catch (_) { /* keş əlçatmazdır — şəbəkə */ }
  return fetch(request)
}

const isPackAudio = (href) => {
  const u = new URL(href)
  return u.origin === self.location.origin && (u.pathname.startsWith('/audio/prayer/') || u.pathname.startsWith('/audio/arabic/'))
}

self.addEventListener('fetch', (e) => {
  const { request } = e

  // chrome-extension, data:, ws://, wss:// kimi sxemləri keç
  if (!request.url.startsWith('http')) return
  // POST/PUT/DELETE keş etmə
  if (request.method !== 'GET') return
  // v5.7: Quran səsi — oflayn saxlanıbsa keşdən (yuxarıda offlineAudio)
  if (request.url.startsWith('https://verses.quran.com/')) { e.respondWith(offlineAudio(request)); return }
  // 2026-11-29: namaz təlimatının zikr və hərf səsləri (öz /audio/prayer/, /audio/arabic/) —
  // "Oflayn saxla" paketi yüklənibsə keşdən (Range → 206, offlineAudio), yoxdursa adi şəbəkə sorğusu.
  // Range yoxlamasından ƏVVƏL: <audio> bu faylları Range ilə istəyir
  if (isPackAudio(request.url)) { e.respondWith(offlineAudio(request, PACK_CACHE)); return }
  // Range sorğuları (audio/video) — keşlənmir
  if (request.headers.has('range')) return

  const url = new URL(request.url)

  if (url.origin !== self.location.origin) {
    if (isApiHost(url.hostname)) e.respondWith(networkFirst(request, API_CACHE))
    return
  }

  // Öz API-miz (/api/ → AI və s.) — həmişə canlı
  if (url.pathname.startsWith('/api/')) return
  // Səs faylları (əzan) — brauzer onları hissə-hissə (Range) istəyir; keşdən
  // tam cavab vermək Safari-də oxutmanı pozur. Birbaşa şəbəkə/HTTP keşi.
  if (url.pathname.startsWith('/audio/')) return

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(cacheFirst(request))
    return
  }

  // Məlumat faylları dəyişə bilir (hash-siz ad) — köhnə keş göstərilməsin: əvvəl şəbəkə
  if (url.pathname.startsWith('/data/')) {
    e.respondWith(networkFirst(request, DATA_CACHE))
    return
  }

  if (request.mode === 'navigate' || request.destination === 'document') {
    e.respondWith(networkFirstPage(e))
    return
  }

  e.respondWith(staleWhileRevalidate(e))
})

// ── Client-dən mesaj qəbul et ──
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'PRAYER_REFRESH_SET') {
    // Yalnız öz səhifələrimizdən (eyni origin) gələn şablon
    if (!e.origin || e.origin === self.location.origin) e.waitUntil(saveRefreshTemplate(e.data.payload).catch(() => {}))
  }
  if (e.data && e.data.type === 'SCHEDULE_NOTIFICATIONS') {
    // Prayer times və settings-i IndexedDB/cache-ə yaz
    saveNotifData(e.data.payload)
  }
  if (e.data && e.data.type === 'SHOW_NOTIFICATION') {
    const { title, body, tag } = e.data.payload
    self.registration.showNotification(title, {
      body,
      icon: '/android-chrome-192x192.png?v=2',
      badge: '/badge-96x96.png?v=2',
      tag: tag || 'muslims-cc',
      vibrate: [200, 100, 200],
      requireInteraction: false,
      actions: [{ action: 'open', title: 'Aç' }],
    })
  }
})

// ── PUSH (standart Web Push, VAPID — server/push.js) ──
// SAYTIN YEGANƏ service worker-i budur (brauzer bir əhatədə yalnız BİR SW
// saxlayır). Push-u özümüz göstəririk (payload adi JSON-dur) və HƏR push-da
// bildiriş MÜTLƏQ görünür — iPhone-da Safari görünməyən push-lara görə
// abunəliyi ləğv edə bilər.
function parsePush(e) {
  let p = {}
  try { p = e.data ? e.data.json() : {} } catch {
    try { p = { notification: { body: e.data.text() } } } catch { p = {} }
  }
  const n = p.notification || {}
  const d = p.data || {}
  const url = d.url || n.click_action || '/'
  return {
    title: n.title || d.title || 'Muslims.cc',
    body: n.body || d.body || '',
    tag: n.tag || d.tag || 'muslims-cc',
    icon: n.icon || '/android-chrome-192x192.png?v=2',
    badge: n.badge || '/badge-96x96.png?v=2',
    url,
    data: d,
  }
}

// ── "Qıldınızmı?" (server/checkin.js) ──
// tag: checkin-<namaz>-<YYYY-MM-DD>. Android Chrome və masaüstündə bildirişdə
// "✅ Qıldım" / "Sonra" düymələri var; iOS-da düymə YOXDUR — toxunuş
// /prayer?checkin=… səhifəsini açır və orada "Qıldınızmı?" kartı görünür.
// "Qıldım" basılanda pəncərə açılmır: SW localStorage-a çata bilmir, ona görə
// qeyd IndexedDB-yə yazılır ('muslims-tracker' → 'pending'); sayt açılanda
// src/utils/prayerTracker.js → syncPendingCheckins() onu izləyiciyə köçürür
// (idempotent) və qeydi silir. Bu məlumat heç yerə göndərilmir.
const TRACKER_DB = 'muslims-tracker'
const TRACKER_STORE = 'pending'
const CHECKIN_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
const isCheckinTag = (tag) => /^checkin-/.test(tag || '')

function openTrackerDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(TRACKER_DB, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(TRACKER_STORE)) db.createObjectStore(TRACKER_STORE, { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function savePendingCheckin(prayer, date) {
  if (!CHECKIN_PRAYERS.includes(prayer) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false
  const db = await openTrackerDb()
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKER_STORE, 'readwrite')
      // id = gün|namaz — eyni düyməyə iki dəfə basmaq bir qeyd yaradır
      tx.objectStore(TRACKER_STORE).put({ id: `${date}|${prayer}`, date, prayer, status: 'prayed', at: Date.now() })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally { db.close() }
  return true
}

self.addEventListener('push', (e) => {
  const m = parsePush(e)
  const isAzan = m.tag.startsWith('azan-')
  const isCheckin = isCheckinTag(m.tag)
  e.waitUntil((async () => {
    await self.registration.showNotification(m.title, {
      body: m.body,
      icon: m.icon,
      badge: m.badge,
      tag: m.tag,
      // Eyni tag-lı köhnə bildirişi əvəz etsə də yenidən səs/vibrasiya versin
      renotify: true,
      // Əzan bildirişi istifadəçi baxana qədər ekranda qalsın (Android/masaüstü)
      requireInteraction: isAzan,
      silent: false,
      vibrate: isAzan ? [400, 150, 400, 150, 400, 300, 800] : [200, 100, 200],
      timestamp: Date.now(),
      data: { ...m.data, url: m.url },
      // Düymələr (mətnlər push-un data-sından — 5 dil): "Qıldınızmı?" → Qıldım / Sonra;
      // azan → Qıldım / 10 dəq sonra; "10 dəq sonra" xatırlatması → yalnız Qıldım.
      // iOS (və düyməsiz brauzerlər) — düymə yoxdur, toxunuş səhifəni açır (feature-detect).
      ...(isCheckin ? { actions: [
        { action: 'prayed', title: m.data.actPrayed || '✅ Qıldım' },
        { action: 'later', title: m.data.actLater || 'Sonra' },
      ] } : isAzan && m.data.kind === 'azan' && canActions() ? { actions: [
        { action: 'prayed', title: m.data.actPrayed || '✅ Qıldım' },
        { action: 'snooze', title: m.data.actSnooze || '⏰ 10 dəq sonra' },
      ] } : m.data.kind === 'azan-remind' && canActions() ? { actions: [
        { action: 'prayed', title: m.data.actPrayed || '✅ Qıldım' },
      ] } : m.data.kind === 'fajr-buddy' && canActions() ? { actions: [
        { action: 'fajr-up', title: m.data.actUp || 'Oyağam' },   // Sübh yoldaşı (server/fajrBuddy.js)
      ] } : {}),
    })
    // Sayt (və ya ana ekrandakı tətbiq) açıqdırsa — oraya xəbər ver:
    // səhifə əzanın səsini oxuda bilsin (bildiriş öz səsini çala bilmir)
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) w.postMessage({ type: 'PUSH', tag: m.tag, title: m.title, body: m.body, url: m.url })
  })())
})

// Brauzer push abunəliyini özü yeniləyəndə (açar dövriyyəsi) — açıq səhifə
// yenidən abunə olur, köhnə endpoint serverdən silinir (src/api/push.js → refreshPushToken)
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((wins) => wins.forEach((w) => w.postMessage({ type: 'PUSH_RESUBSCRIBE' }))))
})

/** Bildiriş düymələri dəstəklənirmi? (iOS Safari — yox; Chrome/Edge/Firefox masaüstü, Android — bəli) */
function canActions() {
  try { return typeof Notification !== 'undefined' && 'actions' in Notification.prototype && (Notification.maxActions || 0) > 0 } catch (_) { return false }
}

/** Sakit təsdiq bildirişi: səssiz, titrəməsiz, ~4 saniyədən sonra özü bağlanır */
async function quietConfirm(tag, title, url) {
  await self.registration.showNotification(title, {
    tag, silent: true, renotify: false, requireInteraction: false,
    icon: '/android-chrome-192x192.png?v=2', badge: '/badge-96x96.png?v=2',
    data: { url: url || '/prayer' },
  })
  await new Promise((r) => setTimeout(r, 4000))
  const shown = await self.registration.getNotifications({ tag })
  shown.forEach((n) => n.close())
}

// ── Notification click ──
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const nd = e.notification.data || {}
  if (isCheckinTag(e.notification.tag) && e.action === 'later') return
  // Azan → "10 dəq sonra": server 10 dəqiqə sonra bir push göndərir (bazada növbə, server/pushSnooze.js).
  // auth — abunəliyin bu brauzerdəki sirri: server yalnız sahibinin sorğusunu qəbul edir
  if (e.action === 'snooze' && nd.kind === 'azan') {
    e.waitUntil((async () => {
      let ok = false
      try {
        const sub = await self.registration.pushManager.getSubscription()
        if (sub) {
          const r = await fetch('/api/push/snooze', {
            method: 'POST', credentials: 'omit',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
            body: JSON.stringify({ endpoint: sub.endpoint, auth: (sub.toJSON().keys || {}).auth, prayer: nd.prayer, date: nd.date }),
          })
          ok = r.ok
        }
      } catch (_) { ok = false }
      // Alınmadı (oflayn, abunəlik yoxdur, namazın vaxtı bitir) — səhifəni aç ki, istifadəçi özü baxsın
      if (!ok) return clients.openWindow(nd.url || '/prayer')
      if (nd.snoozedTitle) await quietConfirm(`snoozed-${nd.prayer}`, nd.snoozedTitle, nd.url)
    })())
    return
  }
  // Sübh yoldaşı → "Oyağam": sahiblik snooze ilə eyni qayda ilə (abunəliyin auth sirri) yoxlanır
  if (e.action === 'fajr-up' && nd.kind === 'fajr-buddy') {
    e.waitUntil((async () => {
      let ok = false
      try {
        const sub = await self.registration.pushManager.getSubscription()
        if (sub) {
          const r = await fetch('/api/fajr-buddy/up-push', {
            method: 'POST', credentials: 'omit',
            headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
            body: JSON.stringify({ endpoint: sub.endpoint, auth: (sub.toJSON().keys || {}).auth }),
          })
          ok = r.ok
        }
      } catch (_) { ok = false }
      if (!ok) return clients.openWindow(nd.url || '/fajr-buddy')
      if (nd.doneTitle) await quietConfirm('fajr-buddy-done', nd.doneTitle, nd.url)
    })())
    return
  }
  const isPrayedAction = e.action === 'prayed' && (isCheckinTag(e.notification.tag) || nd.kind === 'azan' || nd.kind === 'azan-remind')
  if (isPrayedAction) {
    // Pəncərə açmadan qeyd et; açıq səhifə varsa dərhal köçürsün
    e.waitUntil((async () => {
      let ok = false
      try { ok = await savePendingCheckin(nd.prayer, nd.date) } catch (_) { ok = false }
      const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const w of wins) w.postMessage({ type: 'CHECKIN', prayer: nd.prayer, date: nd.date })
      if (!ok) return clients.openWindow(nd.url || '/prayer')   // IndexedDB yoxdur — saytda qeyd etsin
      // Sakit təsdiq: səssiz, titrəməsiz, bir neçə saniyədən sonra özü bağlanır
      if (nd.doneTitle) await quietConfirm(`checkin-done-${nd.prayer}`, nd.doneTitle, nd.url)
    })())
    return
  }
  const raw = nd.url || '/'
  let target
  try { target = new URL(raw, self.location.origin) } catch { target = new URL('/', self.location.origin) }
  if (target.origin !== self.location.origin) target = new URL('/', self.location.origin)
  // Əzan bildirişindən açılanda səhifə əzanı oxusun (klik istifadəçi jestidir)
  if ((e.notification.tag || '').startsWith('azan-')) target.searchParams.set('azan', '1')
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
          await client.focus()
          if ('navigate' in client) return client.navigate(target.href).catch(() => {})
          return
        }
      }
      return clients.openWindow(target.href)
    })
  )
})

// ── Periodic background check (hər dəqiqə) ──
let checkInterval = null

function startPeriodicCheck() {
  if (checkInterval) clearInterval(checkInterval)
  checkInterval = setInterval(() => {
    checkAndNotify()
  }, 60000) // hər 60 saniyə
}

async function checkAndNotify() {
  try {
    // Cache-dən notification data-nı oxu
    const cache = await caches.open('muslims-notif-data')
    const response = await cache.match('/notif-data')
    if (!response) return
    const data = await response.json()
    if (!data || !data.enabled) return

    const now = new Date()
    const nowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

    // Əzan notification
    if (data.prayerTimes && data.azanEnabled) {
      const prayerNames = data.prayerNames || { Fajr: 'Sübh', Dhuhr: 'Zöhr', Asr: 'Əsr', Maghrib: 'Məğrib', Isha: 'İşa' }
      for (const [key, time] of Object.entries(data.prayerTimes)) {
        if (time && time.slice(0, 5) === nowStr) {
          const notifKey = `azan-${todayKey}-${key}`
          const shown = await wasShown(notifKey)
          if (!shown) {
            await markShown(notifKey)
            self.registration.showNotification(`🕌 ${prayerNames[key] || key}`, {
              body: `${time} — Namaz vaxtı gəldi! Allahu Akbar!`,
              icon: '/android-chrome-192x192.png?v=2',
              badge: '/badge-96x96.png?v=2',
              tag: `azan-${key}`,
              vibrate: [300, 100, 300, 100, 300, 200, 500, 100, 300, 100, 300, 100, 300, 200, 500],
              requireInteraction: true,
              silent: false,
              actions: [{ action: 'open', title: 'Aç' }],
            })
          }
        }
      }
    }

    // Səhər əzkarları xatırlatması (06:30)
    if (data.morningReminder && nowStr === '06:30') {
      const notifKey = `morning-${todayKey}`
      const shown = await wasShown(notifKey)
      if (!shown) {
        await markShown(notifKey)
        self.registration.showNotification('🌅 Səhər Əzkarları', {
          body: data.morningText || 'Səhər əzkarlarını oxumağı unutma!',
          icon: '/android-chrome-192x192.png?v=2',
          tag: 'morning-adhkar',
          vibrate: [200, 100, 200],
        })
      }
    }

    // Axşam əzkarları xatırlatması (18:30)
    if (data.eveningReminder && nowStr === '18:30') {
      const notifKey = `evening-${todayKey}`
      const shown = await wasShown(notifKey)
      if (!shown) {
        await markShown(notifKey)
        self.registration.showNotification('🌆 Axşam Əzkarları', {
          body: data.eveningText || 'Axşam əzkarlarını oxumağı unutma!',
          icon: '/android-chrome-192x192.png?v=2',
          tag: 'evening-adhkar',
          vibrate: [200, 100, 200],
        })
      }
    }

    // Gündəlik hədis (09:00)
    if (data.dailyHadith && nowStr === '09:00') {
      const notifKey = `hadith-${todayKey}`
      const shown = await wasShown(notifKey)
      if (!shown) {
        await markShown(notifKey)
        self.registration.showNotification('📚 Gündəlik Hədis', {
          body: data.hadithText || 'Bugünkü hədisi oxumaq üçün aç',
          icon: '/android-chrome-192x192.png?v=2',
          tag: 'daily-hadith',
        })
      }
    }

  } catch (err) {
    // Xəta olsa sessiz keç
  }
}

async function saveNotifData(payload) {
  const cache = await caches.open('muslims-notif-data')
  await cache.put('/notif-data', new Response(JSON.stringify(payload)))
}

// Göstərilib-göstərilməyib yoxla (dublikat qarşısı)
async function wasShown(key) {
  const cache = await caches.open('muslims-notif-shown')
  const r = await cache.match(`/${key}`)
  return !!r
}

async function markShown(key) {
  const cache = await caches.open('muslims-notif-shown')
  await cache.put(`/${key}`, new Response('1'))
}

// SW aktivləşdikdə check-i başlat
startPeriodicCheck()
