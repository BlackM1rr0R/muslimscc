// ═══════════════════════════════════════════════════════
// Cihazlar arası sinxronizasiya — klient (server: server/sync.js)
//
// Axın:
//   enable()          → yeni bərpa kodu + bu cihazın məlumatı şifrəli göndərilir
//   fetchRemote(code) → kodla serverdəki bloku gətir və aç (bərpadan ƏVVƏL göstərmək üçün)
//   link(code, remote)→ gətirilmiş məlumatı bu cihaza yaz, kodu yadda saxla
//   push()            → bu cihazın məlumatını göndər (versiya yoxlaması ilə)
//   pull()            → serverdəkini gətir və bu cihaza yaz
//   unlink()          → bu cihazda kodu unut (serverdəki blok qalır)
//   removeRemote()    → serverdəki şifrəli nüsxəni sil + bu cihazda unut
//   adoptCode(code,v) → kodu bu cihazda qeyd et (məlumat YAZMADAN) — hesab axını (utils/accountSync)
//   setAccount(uid)   → bu cihazın sinxronizasiyası hesaba bağlıdır ("acct"; çıxışda soruşulur)
//
// Ziddiyyət: hər blokun versiyası var. push() bildiyi versiyanı göndərir; başqa
// cihaz arada yeniləyibsə server 409 qaytarır → { conflict: true } — istifadəçiyə
// "əvvəlcə gətirin" deyilir (heç bir cihazın məlumatı səssizcə itmir).
// Kod yalnız bu cihazın localStorage-indədir (ehtiyat nüsxə faylına DÜŞMÜR).
// Hər uğurlu göndərmə / gətirmə / qoşulmadan sonra blokun açıq məlumatı "baza" kimi
// IndexedDB-də saxlanılır (utils/syncBase) — avtomatik rejim 409-da 3 tərəfli birləşdirir
// (utils/autoSync → utils/syncMerge). Unutmada baza da silinir.
// İtən cavab: PUT-dan əvvəl göndərilən blokun heşi "pend" kimi yazılır (cavab gələndə silinir).
// Vərəq bağlanarkən (visibilitychange → push) PUT serverə çatıb cavab itərsə, növbəti 409-da
// serverdəki blokun heşi pend-ə bərabərdirsə — o, bu cihazın öz göndərməsidir: baza odur,
// birləşmə serverdəkinə bərabərdirsə yeni PUT edilmir (tests/unit/auto-sync-lost-response.test.js).
// ═══════════════════════════════════════════════════════
import { apiFetch, ApiError } from '../api/http'
import { deriveKeys, generateCode, normalizeCode, encryptText, decryptText } from './syncCrypto'
import { collectBackup, parseBackup, restoreBackup } from './userBackup'
import { setBase, clearBase } from './syncBase'

export const SYNC_KEY = 'muslim_cc_sync'
const MAX_BLOB = 900 * 1024

export function readSync() {
  try {
    const v = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null')
    return v && normalizeCode(v.code) ? v : null
  } catch { return null }
}
function writeSync(v) { try { localStorage.setItem(SYNC_KEY, JSON.stringify(v)) } catch { /* */ } }

const path = (id) => `/api/sync/${id}`

async function upload(code, version) {
  const { id, key } = await deriveKeys(code)
  const backup = collectBackup()
  const blob = await encryptText(key, JSON.stringify(backup))
  if (blob.length > MAX_BLOB) throw new Error('too_big')
  const hash = hashData(backup.data)
  // Göndərilən blokun heşi — cavab itərsə (vərəq bağlanır, şəbəkə kəsilir) PUT serverə çatmış ola
  // bilər; növbəti 409-da serverdəki blok elə budursa, o, bu cihazın öz göndərməsidir (autoSync).
  const prevPend = readSync()?.pend
  setPend(code, hash)
  try {
    const r = await apiFetch(path(id), { method: 'PUT', body: { blob, version } })
    await setBase(code, r.version, backup.data)
    return { version: r.version, updatedAt: r.updatedAt, count: backup.count, hash }
  } catch (e) {
    // cavab gəldi — server BU bloku qəbul etməyib; əvvəlki cavabsız göndərmə (varsa) hələ naməlumdur
    if (e instanceof ApiError) setPend(code, prevPend || null)
    if (e instanceof ApiError && e.status === 409) return { conflict: true, version: e.body?.version ?? null }
    throw e
  }
}

/** Cavabı gözlənilən göndərmənin heşi (sync.pend) — null: sil */
function setPend(code, hash) {
  const s = readSync()
  if (!s || s.code !== code) return
  const next = { ...s }
  if (hash) next.pend = hash
  else delete next.pend
  writeSync(next)
}

/** Sinxronizasiyanı aç: yeni kod, ilk göndəriş. Qaytarır: { code } */
export async function enable() {
  const code = generateCode()
  const r = await upload(code, 0)
  if (r.conflict) throw new Error('conflict')   // praktik olaraq mümkün deyil (yeni təsadüfi kod)
  writeSync({ code, version: r.version, syncedAt: new Date().toISOString(), auto: true, hash: r.hash })
  return { code }
}

/** Kodla serverdəki məlumatı gətir və aç. Qaytarır: { code, version, updatedAt, backup } */
export async function fetchRemote(input) {
  const code = normalizeCode(input)
  if (!code) throw new Error('bad_code')
  const { id, key } = await deriveKeys(code)
  let r
  try { r = await apiFetch(path(id), { headers: { 'Cache-Control': 'no-store' } }) } catch (e) {
    if (e instanceof ApiError && e.status === 404) throw new Error('not_found')
    throw e
  }
  let text
  try { text = await decryptText(key, r.blob) } catch { throw new Error('decrypt') }
  const parsed = parseBackup(text)
  // Boş blok (məlumatsız cihazdan açılmış sinxronizasiya) — xəta deyil, sadəcə qeyd yoxdur
  const backup = parsed.ok ? parsed.backup : parsed.code === 'empty' ? { createdAt: null, count: 0, data: {} } : null
  if (!backup) throw new Error('decrypt')
  return { code, version: r.version, updatedAt: r.updatedAt, backup }
}

/** fetchRemote nəticəsini bu cihaza yaz və kodu yadda saxla */
export function link(remote) {
  const prev = readSync()
  restoreBackup(remote.backup)
  // Avtomatik rejim: yeni qoşulmada açıq, mövcud qoşulmada əvvəlki seçim saxlanır
  const same = prev && prev.code === remote.code
  const auto = same ? prev.auto !== false : true
  const acct = same && prev.acct ? { acct: prev.acct } : {}
  writeSync({ code: remote.code, version: remote.version, syncedAt: new Date().toISOString(), auto, hash: dataHash(), ...acct })
  return setBase(remote.code, remote.version, remote.backup.data)
}

/**
 * Bu cihazın məlumatı serverdəki bloku (remote — fetchRemote nəticəsi) artıq özündə birləşdirib
 * (utils/autoSync 409 yolu, hesab axını): versiya və baza ona keçir, yerli dəyişiklik "göndərilməmiş"
 * qalır (heş toxunulmur) — növbəti push() bu versiyadan davam edir.
 */
export async function rebase(remote) {
  const s = readSync()
  if (!s || s.code !== remote.code) return
  const next = { ...s, version: remote.version }
  delete next.pend                      // gözlənilən göndərmə artıq bu bloka daxildir
  writeSync(next)
  await setBase(remote.code, remote.version, remote.backup.data)
}

/**
 * Kodu bu cihazda qeyd et — məlumata TOXUNMADAN (hesab axını özü birləşdirib yazır).
 * version — serverdəki blokun versiyası (blok yoxdursa 0); hash — hazırkı məlumat.
 */
export function adoptCode(code, version, { acct, auto = true } = {}) {
  const norm = normalizeCode(code)
  if (!norm) throw new Error('bad_code')
  writeSync({ code: norm, version: Number(version) || 0, syncedAt: new Date().toISOString(), auto, hash: dataHash(), ...(acct ? { acct } : {}) })
}
/** Bu cihazın sinxronizasiyası hesaba bağlıdır (null — bağ kəsilir, kod qalır) */
export function setAccount(uid) {
  const s = readSync()
  if (!s) return
  const next = { ...s }
  if (uid) next.acct = uid
  else delete next.acct
  writeSync(next)
}

/** Bu cihazın məlumatını göndər. Qaytarır: { ok } | { conflict } */
export async function push() {
  const s = readSync()
  if (!s) throw new Error('not_linked')
  const r = await upload(s.code, s.version)
  if (r.conflict) return { conflict: true }
  const next = { ...(readSync() || s), version: r.version, syncedAt: new Date().toISOString(), hash: r.hash }
  delete next.pend
  writeSync(next)
  return { ok: true, count: r.count }
}

/** Serverdəkini gətir və bu cihaza yaz (səhifə sonra yenilənməlidir) */
export async function pull() {
  const s = readSync()
  if (!s) throw new Error('not_linked')
  const remote = await fetchRemote(s.code)
  link(remote)
  return { ok: true, count: remote.backup.count }
}

/**
 * Bu cihazın sinxronlanan məlumatının heşi (FNV-1a, açarlar sıralı) — avtomatik rejim
 * yerli dəyişikliyi bununla tanıyır (utils/autoSync).
 */
export function dataHash(storage = globalThis.localStorage) {
  return hashData(collectBackup(storage).data)
}
/** collectBackup().data xəritəsinin heşi (göndərilən blokun özündən — göndərmə arasında yazılan dəyişiklik itmir) */
export function hashData(data) {
  let h = 0x811c9dc5
  for (const k of Object.keys(data).sort()) {
    const str = `${k}\u0001${data[k]}\u0002`
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 }
  }
  return h.toString(36)
}
/** Hazırkı məlumatı "sinxronlanmış" kimi qeyd et */
export function markSynced() { const s = readSync(); if (s) writeSync({ ...s, hash: dataHash() }) }
/** Avtomatik sinxronizasiyanı aç / söndür */
export function setAuto(on) { const s = readSync(); if (s) writeSync({ ...s, auto: !!on, hash: s.hash ?? dataHash() }) }

export function unlink() { try { localStorage.removeItem(SYNC_KEY) } catch { /* */ } clearBase() }

/** Serverdəki nüsxəni sil (geri qaytarılmaz) və bu cihazda kodu unut */
export async function removeRemote() {
  const s = readSync()
  if (!s) throw new Error('not_linked')
  const { id } = await deriveKeys(s.code)
  await apiFetch(path(id), { method: 'DELETE' })
  unlink()
}
