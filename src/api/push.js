// ═══════════════════════════════════════════════════════════
// PUSH BİLDİRİŞLƏRİ — standart Web Push (VAPID)
// (server/push.js; docs/SERVER-OPS.md)
//
// Axın: /sw.js (saytın YEGANƏ service worker-i, push-u o göstərir) →
// pushManager.subscribe({ userVisibleOnly, applicationServerKey: serverin
// açıq VAPID açarı }) → POST /api/push/subscribe { subscription, lang, loc,
// prefs, userAgent }. Serverdə abunəlik endpoint ünvanı ilə tanınır; onu
// bilən öz abunəliyini dəyişə (PATCH /api/push/subscription) və silə
// (POST /api/push/unsubscribe) bilər. Endpoint lokalda da saxlanır.
//
// `prefs.checkin` yalnız "Qıldınızmı?" push-unu açır/söndürür — namaz
// qeydləri (qıldım/qəza/heyz) serverə HEÇ VAXT getmir, yalnız cihazda qalır.
// `loc` istifadəçinin seçdiyi namaz yeridir (utils/prayerLocation.js) — server
// hər istifadəçiyə ÖZ şəhərinin azan vaxtında push göndərir.
//
// Hənəfi əsri (utils/madhab): serverə son göndərilən əsr əmsalı ASR_SENT_KEY-də
// saxlanılır (yalnız bu cihaz — ehtiyat nüsxəyə və sinxronizasiyaya düşmür).
// Məzhəb hansı yolla dəyişirsə dəyişsin (bu cihaz, başqa vərəq, hesab
// sinxronizasiyası) və hər açılışda — watchPushAsr() fərqi görüb abunəliyin
// loc-unu yeniləyir (PATCH). Fərq yoxdursa — sorğu yoxdur.
// ═══════════════════════════════════════════════════════════
import { apiFetch, ApiError } from './http'
import { getPrayerLocation } from '../utils/prayerLocation'
import { currentAsrFactor, MADHAB_EVENT, MADHAB_KEY } from '../utils/madhab'

export const ENDPOINT_KEY = 'muslim_cc_push_endpoint'
/** Serverdəki abunəliyə son göndərilən əsr əmsalı ('1' | '2') — yalnız bu cihaz */
export const ASR_SENT_KEY = 'muslim_cc_push_asr'
/** Serverə son göndərilən «son açılış günü» (YYYY-MM-DD) — yalnız prefs.back açıq olanda; yalnız bu cihaz */
export const SEEN_SENT_KEY = 'muslim_cc_push_seen'
// Köhnə bildiriş açarı (əvvəlki push sisteminin tokeni) — heç nə oxumur, açılışda silinir
export const OLD_PUSH_KEY = 'muslim_cc_fcm_token'
const LANG_KEY = 'muslim_cc_lang'
const PREFS_KEY = 'muslim_cc_notif_prefs'

function readLS(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function writeLS(key, v) {
  try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v) } catch { /* yaddaş bağlıdır */ }
}

// ─── Brauzer dəstəkləyirmi? ───
// iOS-da PushManager yalnız ana ekrana əlavə olunmuş PWA-da var.
export async function isPushSupported() {
  if (typeof window === 'undefined') return false
  return 'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window
}

// ─── Cari icazə statusu ───
export function getPermissionStatus() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission // 'default' | 'granted' | 'denied'
}

// ─── Serverin açıq VAPID açarı (bir dəfə soruşulur) ───
let vapidPromise = null
function urlB64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}
function getVapidKey() {
  if (!vapidPromise) {
    vapidPromise = apiFetch('/api/push/vapid-public-key').then((r) => {
      if (!r || typeof r.key !== 'string' || !r.key) throw new Error('no-vapid-key')
      return urlB64ToBytes(r.key)
    })
    vapidPromise.catch(() => { vapidPromise = null })   // növbəti cəhddə yenidən
  }
  return vapidPromise
}

/** Abunəliyin açarı bizim VAPID açarıdırmı? Bilinmirsə null. */
function sameKey(sub, key) {
  const k = sub && sub.options && sub.options.applicationServerKey
  if (!k) return null
  const a = new Uint8Array(k)
  return a.length === key.length && a.every((v, i) => v === key[i])
}

/** Sənədə yazılan namaz yeri — yalnız serverə lazım olan sahələr. */
function locationPayload() {
  const loc = getPrayerLocation()
  // MƏXFİLİK: dəqiq GPS nöqtəsi serverə getmir — 2 onluq rəqəm (~1 km)
  // namaz vaxtı üçün kifayətdir (fərq saniyələrlə ölçülür)
  const r2 = (v) => Math.round(Number(v) * 100) / 100
  return {
    lat: r2(loc.lat),
    lng: r2(loc.lng),
    tz: loc.tz,
    method: loc.method,
    // J1: Hənəfi əsri (utils/madhab) — yalnız 2 olanda göndərilir (köhnə abunəliklər 1 sayılır)
    ...(loc.asr === 2 ? { asr: 2 } : {}),
    city: { ...loc.city },
  }
}

function currentLang() {
  return readLS(LANG_KEY) || 'az'
}

/** Cihazın yerli günü 'YYYY-MM-DD' (saat yoxdur) */
function localDay(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

/** Bildiriş ayarları (NotificationSettingsWidget ilə eyni açar) — yeni
 *  abunəlik yarananda seçimlər ona da köçsün. */
function serverPrefs() {
  let p = {}
  try { p = JSON.parse(readLS(PREFS_KEY) || '{}') || {} } catch { p = {} }
  // back — "Qaldığın yerdən davam et" (server/returnPush.js): açıqdırsa YALNIZ bugünkü gün, sönülüdürsə false
  const hour = Number.isInteger(p.ayahHour) ? p.ayahHour : 8
  // checkin — "Qıldınızmı?" xatırlatması (server/checkin.js), susmaya görə sönülü
  // fasting — sünnə orucu xatırlatması (server/fasting.js), susmaya görə sönülü
  // adhkar / jumuah — səhər-axşam zikri və Cümə xatırlatması (server/reminders.js), susmaya görə sönülü
  // back — son açılış günü (server/returnPush.js); road — "Ramazana 30 gün" (server/ramadanRoad.js), sönülü; yalnız açıq olanda göndərilir — deploy zamanı
  // hələ köhnə server cavab verirsə, naməlum açara görə bütün abunəliyi rədd etməsin
  return { azan: p.prayer !== false, checkin: p.checkin === true, fasting: p.fasting === true, adhkar: p.adhkar === true, jumuah: p.jumuah === true, eclipse: p.eclipse === true, ...(p.road === true ? { road: true } : {}), ...(p.back === true ? { back: localDay() } : {}), daily: { ayah: p.ayah === true, hadith: p.hadith === true, hour } }
}

// ─── Əsr əmsalının izlənməsi (serverə nə getdiyi) ───
let asrInFlight = null   // göndərilməkdə olan əmsal — eyni dəyər ikinci dəfə göndərilməsin
/** loc daşıyan sorğu: uğurlu olanda göndərilən əmsalı yadda saxla. */
async function trackAsr(loc, run) {
  const a = loc && loc.asr === 2 ? 2 : 1
  asrInFlight = a
  try {
    const r = await run()
    writeLS(ASR_SENT_KEY, String(a))
    return r
  } finally {
    if (asrInFlight === a) asrInFlight = null
  }
}

/**
 * Service worker + bizim açarla push abunəliyi. Mövcud abunəlik başqa
 * VAPID açarı iləndirsə və ya forceNew — ləğv edilib yenisi yaranır.
 */
async function ensureSubscription({ forceNew = false } = {}) {
  const reg = await navigator.serviceWorker.register('/sw.js')
  const key = await getVapidKey()
  let sub = await reg.pushManager.getSubscription()
  if (sub && (forceNew || sameKey(sub, key) === false)) {
    await sub.unsubscribe().catch(() => {})
    sub = null
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  return sub
}

/** Abunəliyi serverə yaz (upsert). */
async function sendSubscription(sub) {
  const loc = locationPayload()
  const prefs = serverPrefs()
  await trackAsr(loc, () => apiFetch('/api/push/subscribe', {
    method: 'POST',
    body: {
      subscription: sub.toJSON(),
      lang: currentLang(),
      loc,
      prefs,
      userAgent: String(navigator.userAgent || '').slice(0, 512),
    },
  }))
  writeLS(SEEN_SENT_KEY, prefs.back || null)
  const old = readLS(ENDPOINT_KEY)
  writeLS(ENDPOINT_KEY, sub.endpoint)
  // Brauzer abunəliyi dəyişibsə köhnə endpoint serverdə qalmasın
  if (old && old !== sub.endpoint) {
    apiFetch('/api/push/unsubscribe', { method: 'POST', body: { endpoint: old } }).catch(() => {})
  }
}

// ─── İcazə istə + abunə ol ───
export async function requestNotificationPermission() {
  if (!await isPushSupported()) return { ok: false, reason: 'unsupported' }
  try {
    await navigator.serviceWorker.register('/sw.js')
  } catch (e) {
    return { ok: false, reason: 'sw-failed', error: e.message }
  }
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, reason: 'denied' }
  try {
    const sub = await ensureSubscription()
    await sendSubscription(sub)
    return { ok: true, token: sub.endpoint }
  } catch (e) {
    const reason = e?.message === 'no-vapid-key' || (e instanceof ApiError && e.status === 503) ? 'no-vapid-key' : 'token-failed'
    return { ok: false, reason, error: e?.message }
  }
}

/** PATCH /api/push/subscription. Server abunəliyi tanımırsa (404) — yenidən abunə. */
async function patchSubscription(fields) {
  const endpoint = readLS(ENDPOINT_KEY)
  if (!endpoint) return false
  try {
    const send = () => apiFetch('/api/push/subscription', { method: 'PATCH', body: { endpoint, ...fields } })
    await (fields.loc ? trackAsr(fields.loc, send) : send())
    return true
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return refreshPushToken()
    console.warn('Push ayarı yenilənmədi:', e?.message || e)
    return false
  }
}

/** Şəhər (və ya dil) dəyişəndə: abunəlik varsa loc və lang yenilənir. */
export function updateTokenLocation() {
  return patchSubscription({ lang: currentLang(), loc: locationPayload() })
}

/** "Günün ayəsi" / "Günün hədisi" → prefs.daily = { ayah, hadith, hour } (şəhərin yerli saatı). */
export function updateTokenDaily({ ayah, hadith, hour }) {
  return patchSubscription({ prefs: { daily: { ayah: Boolean(ayah), hadith: Boolean(hadith), hour: Number(hour) } } })
}

/** Bildiriş seçimləri → prefs.azan / prefs.checkin / prefs.fasting. */
export function updateTokenPrefs(patch) {
  const prefs = {}
  if ('azan' in patch) prefs.azan = Boolean(patch.azan)
  if ('checkin' in patch) prefs.checkin = Boolean(patch.checkin)
  if ('fasting' in patch) prefs.fasting = Boolean(patch.fasting)
  if ('adhkar' in patch) prefs.adhkar = Boolean(patch.adhkar)
  if ('jumuah' in patch) prefs.jumuah = Boolean(patch.jumuah)
  if ('eclipse' in patch) prefs.eclipse = Boolean(patch.eclipse)   // v6.8: tutulma xəbərdarlığı (server/eclipse.js)
  if ('road' in patch) prefs.road = Boolean(patch.road)   // Ramazana 30 gün (server/ramadanRoad.js)
  if ('back' in patch) return sendSeen(patch.back ? localDay() : false)
  return patchSubscription({ prefs })
}

/** prefs.back → son açılış günü (və ya false) */
async function sendSeen(back) {
  const ok = await patchSubscription({ prefs: { back } })
  if (ok) writeLS(SEEN_SENT_KEY, back || null)
  return ok
}

/**
 * "Qaldığın yerdən davam et" açıqdırsa — saytın bu gün açıldığını (yalnız günü) bildir; gündə ən çoxu bir sorğu.
 * Seçim sönülüdürsə heç nə göndərilmir. → Promise<boolean> (sorğu göndərildimi)
 */
export function syncPushSeen() {
  if (typeof window === 'undefined' || !readLS(ENDPOINT_KEY)) return Promise.resolve(false)
  const back = serverPrefs().back
  // Söndürmə serverə çatmayıbsa (şəbəkə yox idi) — indi təkrar et; açar yalnız uğurda silinir
  if (!back && readLS(SEEN_SENT_KEY)) return sendSeen(false)
  if (!back || readLS(SEEN_SENT_KEY) === back) return Promise.resolve(false)
  return sendSeen(back)
}

/**
 * Məzhəbin əsr əmsalı serverə son göndəriləndən fərqlidirsə (və ya heç
 * göndərilməyibsə — abunəlik bu xüsusiyyətdən əvvəl yaranıb) — abunəliyin
 * loc-unu yenilə. Fərq yoxdursa və ya eyni dəyər indi göndərilirsə — heç nə.
 * → Promise<boolean> (sorğu göndərildimi)
 */
export function syncPushAsr() {
  if (typeof window === 'undefined' || !readLS(ENDPOINT_KEY)) return Promise.resolve(false)
  const want = currentAsrFactor()
  if (asrInFlight === want) return Promise.resolve(false)
  if (asrInFlight == null && readLS(ASR_SENT_KEY) === String(want)) return Promise.resolve(false)
  return updateTokenLocation()
}

/**
 * Məzhəbin dəyişməsini izlə: bu vərəq (mcc-madhab), başqa vərəq (storage),
 * hesab sinxronizasiyası (qm-autosync, mcc-acctsync), vərəqə qayıdış — və
 * açılışda bir dəfə yoxla. Debounce: ardıcıl hadisələr bir yoxlamaya birləşir.
 * → unsubscribe
 */
export function watchPushAsr({ delay = 1500 } = {}) {
  if (typeof window === 'undefined') return () => {}
  let t = 0
  const check = () => {
    clearTimeout(t)
    t = setTimeout(() => { syncPushAsr().then(syncPushSeen).catch(() => {}) }, delay)
  }
  const onStorage = (e) => { if (!e || !e.key || e.key === MADHAB_KEY || e.key === ENDPOINT_KEY) check() }
  const onVisible = () => { if (document.visibilityState === 'visible') check() }
  const events = [MADHAB_EVENT, 'qm-autosync', 'mcc-acctsync']
  for (const ev of events) window.addEventListener(ev, check)
  window.addEventListener('storage', onStorage)
  document.addEventListener('visibilitychange', onVisible)
  check()
  return () => {
    clearTimeout(t)
    for (const ev of events) window.removeEventListener(ev, check)
    window.removeEventListener('storage', onStorage)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** Köhnə bildiriş açarını bir dəfəlik sil (əvvəlki push sistemindən qalıb). */
export function removeOldPushKey() {
  try { if (localStorage.getItem(OLD_PUSH_KEY) != null) localStorage.removeItem(OLD_PUSH_KEY) } catch { /* yaddaş bağlıdır */ }
}

/**
 * Hər açılışda (icazə varsa): abunəliyi yoxla (brauzer onu vaxtaşırı
 * dəyişir) və serverə yenidən yaz (eyni endpoint — upsert; yeni
 * şəhər/dil/seçimlər/əsr əmsalı da gedir).
 */
export async function refreshPushToken() {
  if (typeof window === 'undefined') return false
  try {
    if (getPermissionStatus() !== 'granted' || !readLS(ENDPOINT_KEY)) return false   // abunə olmayıb / söndürüb
    if (!(await isPushSupported())) return false
    const sub = await ensureSubscription()
    await sendSubscription(sub)
    return true
  } catch (e) {
    console.warn('Push abunəliyi təzələnmədi:', e?.message || e)
    return false
  }
}

/** "Söndür": brauzer abunəliyini ləğv et və serverdən sil. */
export async function disablePush() {
  const endpoint = readLS(ENDPOINT_KEY)
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.()
    const sub = await reg?.pushManager?.getSubscription()
    if (sub) await sub.unsubscribe().catch(() => {})
  } catch { /* brauzer dəstəkləmir */ }
  if (endpoint) {
    await apiFetch('/api/push/unsubscribe', { method: 'POST', body: { endpoint } }).catch(() => {})
  }
  clearStoredToken()
}

// ─── Lokal vəziyyət ───
/** Abunəlik varmı (bu cihazın endpoint ünvanı). */
export function getStoredToken() {
  if (typeof window === 'undefined') return null
  return readLS(ENDPOINT_KEY)
}

export function clearStoredToken() {
  writeLS(ENDPOINT_KEY, null)
  writeLS(ASR_SENT_KEY, null)
  writeLS(SEEN_SENT_KEY, null)
}
