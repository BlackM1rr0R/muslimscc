// ═══════════════════════════════════════════════════════════════════════
// Məzmun API-si — SQLite-da saxlanılan ictimai məzmun (docs/SERVER-OPS.md)
//
// İctimai (oxuma):
//   GET  /api/content/version                 → { version, collections:{ad: ms} }
//   GET  /api/content/:collection             → [{ id, ...data }]  (createdAt desc)
//   GET  /api/content/:collection/:id         → { id, ...data } | 404
//   GET  /api/singletons/:id                  → { id, ...data } | null  (daily|hero|settings)
//   GET  /api/feed/announcements.xml?lang=    → Atom axını (aktiv elanlar, yalnız həmin dildə; ≤ 30)
// Admin (sessiya cookie-si, server/auth.js):
//   POST   /api/admin/content/:collection           addDoc   → 201 { id, ...data }
//   POST   /api/admin/content/:collection/batch     { items:[...] } (≤200) → 201 { ids }
//   PUT    /api/admin/content/:collection/:id       setDoc (tam əvəz, createdAt qorunur)
//   PATCH  /api/admin/content/:collection/:id       updateDoc (üst səviyyə birləşmə) | 404
//   DELETE /api/admin/content/:collection/:id       → { ok } | 404
//   PUT    /api/admin/singletons/:id                setSingleDoc
//
// Cavab forması: { id, ...data }; vaxtlar (createdAt, updatedAt)
// millisaniyə (rəqəm) olur —
// klient kodu (AnnouncementsPage toMillis, AnnouncementSection) rəqəmi qəbul edir.
// Realtime (onSnapshot) yoxdur: klient yükləmədə + fokusda soruşur; ETag sayəsində
// dəyişməyibsə 304 (gövdəsiz) qayıdır, /version isə ən ucuz yoxlamadır.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')

// İcazəli kolleksiyalar — başqa kolleksiya adı qəbul edilmir
const PUBLIC_COLLECTIONS = ['videos', 'books', 'hadiths', 'duas', 'quotes', 'announcements', 'events', 'places']
const SINGLETONS = ['daily', 'hero', 'settings']
const SINGLETON_COLLECTION = 'singletons'

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/
const MAX_DOC_BYTES = 256 * 1024     // bir sənəd (bizdə məzmun kiçikdir)
const MAX_DEPTH = 12
const MAX_KEYS = 2000
const MAX_BATCH = 200
// Klientin yaza bilməyəcəyi sahələr (server özü qoyur)
const RESERVED = ['id', 'createdAt', 'updatedAt']

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null)

/**
 * Sənəd məlumatını yoxla. Uğurlu olsa { ok:true, data } (ehtiyat sahələr
 * çıxarılmış surət), əks halda { ok:false, error }.
 */
function validateDocData(input) {
  if (!isPlainObject(input)) return { ok: false, error: 'Body must be a JSON object' }
  let keys = 0
  const walk = (v, depth) => {
    if (depth > MAX_DEPTH) throw new Error('Too deeply nested')
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return
    if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('Invalid number'); return }
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return }
    if (isPlainObject(v)) {
      for (const k of Object.keys(v)) {
        if (++keys > MAX_KEYS) throw new Error('Too many fields')
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw new Error('Invalid field name')
        if (k.length > 200) throw new Error('Field name too long')
        walk(v[k], depth + 1)
      }
      return
    }
    throw new Error('Unsupported value')
  }
  try { walk(input, 0) } catch (e) { return { ok: false, error: e.message } }
  const data = {}
  for (const [k, v] of Object.entries(input)) if (!RESERVED.includes(k)) data[k] = v
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_DOC_BYTES) return { ok: false, error: 'Document too large' }
  return { ok: true, data }
}

const etagOf = (body) => 'W/"' + crypto.createHash('sha1').update(body).digest('base64url') + '"'

/** JSON cavabı ETag ilə: If-None-Match uyğundursa 304. */
function sendCached(req, res, value) {
  const body = JSON.stringify(value)
  const tag = etagOf(body)
  // no-cache: brauzer saxlaya bilər, amma hər dəfə ETag ilə yoxlatmalıdır
  res.set({ 'Cache-Control': 'no-cache', ETag: tag, 'Content-Type': 'application/json; charset=utf-8' })
  const inm = req.headers['if-none-match']
  if (inm && inm.split(',').map((s) => s.trim()).includes(tag)) return res.status(304).end()
  return res.send(body)
}

// ─── Elanların Atom axını (GET /api/feed/announcements.xml?lang=) ─────
// Yalnız aktiv elanlar, YALNIZ həmin dildə yazılmış mətn (AnnouncementsPage.pickLang qaydası — başqa dil
// sızmır), ən yenisi əvvəl, ≤ 30. Mətn XML-escape olunur; keçid yalnız https / sayt daxili yol.
const FEED_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const FEED_MAX = 30
const FEED_TITLE = { az: 'Muslims.cc — Elanlar', en: 'Muslims.cc — Announcements', ru: 'Muslims.cc — Объявления', tr: 'Muslims.cc — Duyurular', ar: 'Muslims.cc — الإعلانات' }
const xmlEsc = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
const feedText = (v, lang) => {
  const x = typeof v === 'string' ? v : (v && typeof v === 'object' ? v[lang] : '')
  return typeof x === 'string' ? x.trim().slice(0, 4000) : ''
}
const feedMs = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : (Number.isFinite(Date.parse(v)) ? Date.parse(v) : 0))

/** Elan sənədləri → Atom XML (saf funksiya; tests/unit/server-content.test.js) */
function announcementsAtom(docs, lang, origin = 'https://muslims.cc') {
  const l = FEED_LANGS.includes(lang) ? lang : 'az'
  const pre = l === 'az' ? '' : `/${l}`
  const page = `${origin}${pre}/announcements`
  const self = `${origin}/api/feed/announcements.xml?lang=${l}`
  const safeLink = (u) => {
    if (typeof u !== 'string' || u.length > 500) return null
    if (/^\/(?!\/)[^\s<>"']*$/.test(u)) return origin + u
    try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password ? x.href : null } catch { return null }
  }
  const items = (Array.isArray(docs) ? docs : [])
    .filter((a) => a && a.active !== false)
    .map((a) => ({ id: String(a.id || ''), title: feedText(a.title, l), body: feedText(a.message, l), ms: feedMs(a.updatedAt) || feedMs(a.createdAt), created: feedMs(a.createdAt), link: safeLink(a.link) }))
    .filter((a) => a.id && (a.title || a.body))
    .sort((a, b) => b.created - a.created)
    .slice(0, FEED_MAX)
  const updated = new Date(items.reduce((m, a) => Math.max(m, a.ms), 0) || Date.UTC(2026, 0, 1)).toISOString()
  const entry = (a) => [
    '  <entry>',
    `    <id>${xmlEsc(`${origin}/announcements#${a.id}`)}</id>`,
    `    <title>${xmlEsc(a.title || a.body.slice(0, 80))}</title>`,
    `    <link rel="alternate" type="text/html" href="${xmlEsc(a.link || page)}"/>`,
    `    <published>${new Date(a.created || a.ms).toISOString()}</published>`,
    `    <updated>${new Date(a.ms || a.created).toISOString()}</updated>`,
    a.body ? `    <content type="text">${xmlEsc(a.body)}</content>` : '',
    '  </entry>',
  ].filter(Boolean).join('\n')
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${l}">`,
    `  <id>${xmlEsc(page)}</id>`,
    `  <title>${xmlEsc(FEED_TITLE[l])}</title>`,
    `  <link rel="self" type="application/atom+xml" href="${xmlEsc(self)}"/>`,
    `  <link rel="alternate" type="text/html" href="${xmlEsc(page)}"/>`,
    `  <updated>${updated}</updated>`,
    '  <author><name>Muslims.cc</name></author>',
    ...items.map(entry),
    '</feed>',
    '',
  ].join('\n')
}

function createContentRouter({ db, requireAdmin, onChange = () => {}, publicOrigin = 'https://muslims.cc' }) {
  const router = express.Router()
  const json = express.json({ limit: '1mb' })

  const collectionOk = (req, res, next) => {
    if (!PUBLIC_COLLECTIONS.includes(req.params.collection)) return res.status(404).json({ error: 'Unknown collection' })
    next()
  }
  const idOk = (req, res, next) => {
    if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Invalid id' })
    next()
  }
  const singletonOk = (req, res, next) => {
    if (!SINGLETONS.includes(req.params.id)) return res.status(404).json({ error: 'Unknown singleton' })
    next()
  }
  const changed = (collection, id, action, req) => {
    try { onChange({ collection, id, action, admin: req.adminUser && req.adminUser.email }) } catch { /* jurnal xətası əsas işi pozmasın */ }
  }

  // ── İctimai ──
  router.get('/content/version', (req, res) => {
    const collections = {}
    for (const c of [...PUBLIC_COLLECTIONS, SINGLETON_COLLECTION]) collections[c] = db.version(c)
    sendCached(req, res, { version: db.version(), collections })
  })

  router.get('/content/:collection', collectionOk, (req, res) => {
    sendCached(req, res, db.listDocs(req.params.collection))
  })

  router.get('/content/:collection/:id', collectionOk, idOk, (req, res) => {
    const doc = db.getDoc(req.params.collection, req.params.id)
    if (!doc) return res.status(404).json({ error: 'Not found' })
    sendCached(req, res, doc)
  })

  // Atom axını (feed oxuyucuları): dil allowlist-dən, yoxdursa az; ETag + 10 dəq keş
  router.get('/feed/announcements.xml', (req, res) => {
    const lang = FEED_LANGS.includes(req.query.lang) ? req.query.lang : 'az'
    const body = announcementsAtom(db.listDocs('announcements'), lang, publicOrigin)
    const tag = etagOf(body)
    res.set({ 'Content-Type': 'application/atom+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600', ETag: tag, 'X-Content-Type-Options': 'nosniff' })
    const inm = req.headers['if-none-match']
    if (inm && inm.split(',').map((x) => x.trim()).includes(tag)) return res.status(304).end()
    res.send(body)
  })

  router.get('/singletons/:id', singletonOk, (req, res) => {
    const doc = db.getDoc(SINGLETON_COLLECTION, req.params.id)
    // Sənəd hələ yoxdursa 200 + null (klient standartı göstərir): əvvəl 404 idi —
    // hər ziyarətçinin konsolunda "Failed to load resource" xətası çıxırdı (Lighthouse)
    sendCached(req, res, doc || null)
  })

  // ── Admin ──
  const noStore = (req, res, next) => { res.set('Cache-Control', 'no-store'); next() }

  router.post('/admin/content/:collection/batch', requireAdmin, noStore, collectionOk, json, (req, res) => {
    const items = req.body && req.body.items
    if (!Array.isArray(items) || !items.length || items.length > MAX_BATCH) {
      return res.status(400).json({ error: `items must be an array of 1-${MAX_BATCH}` })
    }
    const checked = []
    for (let i = 0; i < items.length; i++) {
      const v = validateDocData(items[i])
      if (!v.ok) return res.status(400).json({ error: `items[${i}]: ${v.error}` })
      checked.push(v.data)
    }
    const now = Date.now()
    const ids = db.tx(() => checked.map((d) => db.addDoc(req.params.collection, d, now).id))
    changed(req.params.collection, `${ids.length} sənəd`, 'batch', req)
    res.status(201).json({ ids })
  })

  router.post('/admin/content/:collection', requireAdmin, noStore, collectionOk, json, (req, res) => {
    const v = validateDocData(req.body)
    if (!v.ok) return res.status(400).json({ error: v.error })
    const doc = db.addDoc(req.params.collection, v.data)
    changed(req.params.collection, doc.id, 'create', req)
    res.status(201).json(doc)
  })

  router.put('/admin/content/:collection/:id', requireAdmin, noStore, collectionOk, idOk, json, (req, res) => {
    const v = validateDocData(req.body)
    if (!v.ok) return res.status(400).json({ error: v.error })
    const doc = db.setDoc(req.params.collection, req.params.id, v.data)
    changed(req.params.collection, req.params.id, 'set', req)
    res.json(doc)
  })

  router.patch('/admin/content/:collection/:id', requireAdmin, noStore, collectionOk, idOk, json, (req, res) => {
    const v = validateDocData(req.body)
    if (!v.ok) return res.status(400).json({ error: v.error })
    const doc = db.updateDoc(req.params.collection, req.params.id, v.data)
    if (!doc) return res.status(404).json({ error: 'Not found' })
    changed(req.params.collection, req.params.id, 'update', req)
    res.json(doc)
  })

  router.delete('/admin/content/:collection/:id', requireAdmin, noStore, collectionOk, idOk, (req, res) => {
    if (!db.deleteDoc(req.params.collection, req.params.id)) return res.status(404).json({ error: 'Not found' })
    changed(req.params.collection, req.params.id, 'delete', req)
    res.json({ ok: true })
  })

  router.put('/admin/singletons/:id', requireAdmin, noStore, singletonOk, json, (req, res) => {
    const v = validateDocData(req.body)
    if (!v.ok) return res.status(400).json({ error: v.error })
    const doc = db.setDoc(SINGLETON_COLLECTION, req.params.id, v.data)
    changed(SINGLETON_COLLECTION, req.params.id, 'set', req)
    res.json(doc)
  })

  // JSON parse xətaları (və ölçü limiti) — daxili detal olmadan
  // eslint-disable-next-line no-unused-vars
  router.use((err, req, res, next) => {
    const status = err && (err.status || err.statusCode)
    if (status === 413) return res.status(413).json({ error: 'Payload too large' })
    if (status === 400) return res.status(400).json({ error: 'Invalid JSON' })
    console.error('content error:', err && err.message)
    res.status(500).json({ error: 'Server error' })
  })

  return router
}

module.exports = {
  PUBLIC_COLLECTIONS, SINGLETONS, SINGLETON_COLLECTION, ID_RE, MAX_DOC_BYTES, MAX_BATCH,
  validateDocData, createContentRouter, etagOf, announcementsAtom, FEED_LANGS,
}
