// ═══════════════════════════════════════════════════════════════════════
// Brauzer xətaları (monitorinq) — src/utils/errorReport.js göndərir
//
//   POST /api/client-error     { kind, message, source, line, col, stack, page }  → 204
//   GET  /api/admin/errors     → { since, total, dropped, items:[{ kind, message, source, line, count, first, last, pages }] }
//   Qruplar (server/siteHealth.js → /api/admin/health/errors): store.groups() — normallaşdırılmış mesaj + üst stack
//   kadrının faylı (chunk heşi atılır) üzrə barmaq izi (fingerprint): say, səhifələr, brauzer AİLƏSİ, ilk/son.
//
// Məqsəd: yeni kod canlıda brauzerdə sınanda bunu görmək (CSP hesabatları kimi).
// Saxlama: yalnız yaddaşda, açar üzrə birləşdirilir (eyni xəta min dəfə — bir sətir + say);
// ilk dəfə görüləndə loga "[client-error] …" yazılır.
// Məxfilik: IP, cookie, tam istifadəçi agenti, URL sorğu hissəsi SAXLANMIR (UA-dan yalnız brauzer ailəsi: "Chrome", "Safari"…); mesaj və stack qısaldılır,
// içindəki e-poçt / uzun rəqəm ardıcıllığı ("token") maskalanır.
// Səs-küy: brauzer genişlənmələri, "Script error." (kənar skript), ResizeObserver xəbərdarlığı.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const express = require('express')
const crypto = require('node:crypto')

const MAX_KEYS = 300
const MAX_GROUPS = 300
const str = (v, max = 300) => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max) : '')
const mask = (s) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').replace(/\b[A-Za-z0-9_-]{24,}\b/g, '<token>').replace(/\d{6,}/g, '<n>')

/** URL → yol (öz saytımız) və ya origin+yol (kənar); sorğu və fraqment atılır */
function cleanUrl(u) {
  const s = str(u, 500)
  if (!s) return ''
  try {
    const x = new URL(s, 'https://muslims.cc')
    if (!/^https?:$/.test(x.protocol)) return x.protocol
    return (x.host === 'muslims.cc' || x.host === 'www.muslims.cc' ? x.pathname : `${x.origin}${x.pathname}`).slice(0, 200)
  } catch { return s.slice(0, 120) }
}

const NOISE = /^(chrome|moz|safari(-web)?|ms-browser)-extension:|^webkit-masked-url:/i
const NOISE_MSG = /^Script error\.?$|ResizeObserver loop|^Non-Error promise rejection captured/i

/** Göndərilən bir hesabatı vahid formaya sal → obyekt | null (səs-küy və ya pozuq) */
function normalizeError(raw) {
  if (!raw || typeof raw !== 'object') return null
  const message = mask(str(raw.message, 300))
  if (!message || NOISE_MSG.test(message)) return null
  const source = cleanUrl(raw.source)
  const stackRaw = str(raw.stack, 2000)
  if (NOISE.test(source) || /(chrome|moz|safari(-web)?)-extension:\/\//i.test(stackRaw)) return null
  const stack = mask(stackRaw.split('\n').slice(0, 4).map(l => l.replace(/https?:\/\/(www\.)?muslims\.cc/g, '').replace(/\?[^\s:)]*/g, '').trim()).join('\n')).slice(0, 600)
  const kind = ['error', 'rejection', 'boundary'].includes(raw.kind) ? raw.kind : 'error'
  const n = (v) => (Number.isInteger(v) && v >= 0 && v < 1e7 ? v : 0)
  return { kind, message, source, line: n(raw.line), col: n(raw.col), stack, page: cleanUrl(raw.page) }
}

/** UA → yalnız brauzer ailəsi (versiya, OS, cihaz saxlanmır) */
function uaFamily(ua) {
  const s = typeof ua === 'string' ? ua.slice(0, 400) : ''
  if (!s) return 'Other'
  if (/bot|crawl|spider|headless|lighthouse|slurp|preview/i.test(s)) return 'Bot'
  if (/\bEdg(e|A|iOS)?\//.test(s)) return 'Edge'
  if (/\bOPR\/|\bOpera\b/.test(s)) return 'Opera'
  if (/SamsungBrowser\//.test(s)) return 'Samsung Internet'
  if (/YaBrowser\//.test(s)) return 'Yandex'
  if (/Firefox\/|FxiOS\//.test(s)) return 'Firefox'
  if (/CriOS\/|Chrome\/|Chromium\//.test(s)) return 'Chrome'
  if (/Safari\//.test(s) && /Version\//.test(s)) return 'Safari'
  return 'Other'
}

// Vite chunk adı "QuranReader-AbC12_x9.js" → "QuranReader-*.js" (hər build-də heş dəyişir — qrup dəyişməsin)
const unhash = (s) => s.replace(/([\w.-]+)-[A-Za-z0-9_-]{8}(\.(?:m?js|css))\b/g, '$1-*$2')

/** Mesajı qrup üçün normallaşdır: URL, rəqəm, heş, uzun dırnaqlı mətn → yer tutucu; qısa identifikatorlar QALIR ('useRef') */
function normMessage(msg) {
  return unhash(String(msg || ''))
    .replace(/https?:\/\/[^\s'")]+/g, '<url>')
    .replace(/\b0x[0-9a-f]+\b/gi, '<n>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<id>')
    .replace(/(['"`])((?:(?!\1).){41,}|(?:(?!\1)[^\n])*\s(?:(?!\1)[^\n])*)\1/g, '$1…$1')
    .replace(/\d+(?:\.\d+)?/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

/** Stack-in ilk kadrının faylı (heşsiz, sətir/sütunsuz): "/assets/QuranReader-*.js"; kadr yoxdursa source */
function topFrame(stack, source) {
  for (const line of String(stack || '').split('\n')) {
    // Chrome: "at fn (/assets/a.js:3:9)" / "at /assets/a.js:3:9"; Firefox/Safari: "fn@/assets/a.js:3:9"
    const m = /^\s*at\s+(?:.*?\()?(.+?):\d+:\d+\)?\s*$/.exec(line) || /^[^@\s]*@(.+?):\d+:\d+\s*$/.exec(line.trim())
    if (m) return unhash(m[1].replace(/\?.*$/, '')).slice(0, 160)
  }
  return source ? unhash(source).slice(0, 160) : ''
}

/** Normallaşdırılmış hesabat → { fp, norm, frame } — fp 16 hex (sha1) */
function fingerprint(e) {
  const norm = normMessage(e.message)
  const frame = topFrame(e.stack, e.source)
  const fp = crypto.createHash('sha1').update(`${e.kind}|${norm}|${frame}`).digest('hex').slice(0, 16)
  return { fp, norm, frame }
}

function bump(map, key, max) {
  if (!key) return
  if (map.has(key)) map.set(key, map.get(key) + 1)
  else if (map.size < max) map.set(key, 1)
}

function createStore({ log = console.log, now = () => Date.now() } = {}) {
  const items = new Map()
  const groups = new Map()
  const since = now()
  let total = 0, dropped = 0, groupsDropped = 0
  function addGroup(e, t, browser) {
    const { fp, norm, frame } = fingerprint(e)
    let g = groups.get(fp)
    if (!g) {
      if (groups.size >= MAX_GROUPS) { groupsDropped++; return }
      g = { fp, kind: e.kind, message: e.message, norm, frame, source: e.source, line: e.line, stack: e.stack, count: 0, first: t, last: t, pages: new Map(), browsers: new Map() }
      groups.set(fp, g)
    }
    g.count++; g.last = t
    bump(g.pages, e.page, 10)
    bump(g.browsers, browser, 8)
  }
  return {
    since,
    add(e, meta = {}) {
      total++
      const key = `${e.kind}|${e.message}|${e.source}|${e.line}`
      const t = now()
      addGroup(e, t, typeof meta.browser === 'string' ? meta.browser : '')
      const cur = items.get(key)
      if (cur) {
        cur.count++; cur.last = t
        if (e.page && cur.pages.length < 5 && !cur.pages.includes(e.page)) cur.pages.push(e.page)
        return
      }
      if (items.size >= MAX_KEYS) { dropped++; return }
      items.set(key, { kind: e.kind, message: e.message, source: e.source, line: e.line, col: e.col, stack: e.stack, pages: e.page ? [e.page] : [], count: 1, first: t, last: t })
      log(`[client-error] yeni: ${e.kind} · ${e.message}${e.source ? ` (${e.source}:${e.line})` : ''}${e.page ? ` səhifə: ${e.page}` : ''}`)
    },
    snapshot() {
      const list = [...items.values()].sort((a, b) => b.last - a.last)
        .map(x => ({ ...x, first: new Date(x.first).toISOString(), last: new Date(x.last).toISOString() }))
      return { since: new Date(since).toISOString(), total, dropped, items: list }
    },
    /** Qruplar (xam, ms vaxtlarla): [{ fp, kind, message, norm, frame, source, line, stack, count, first, last, pages:[{path,count}], browsers:[{name,count}] }] */
    groups() {
      const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])
      return {
        since, total, dropped: groupsDropped,
        list: [...groups.values()].map((g) => ({
          ...g,
          pages: top(g.pages).map(([path, count]) => ({ path, count })),
          browsers: top(g.browsers).map(([name, count]) => ({ name, count })),
        })),
      }
    },
  }
}

function createClientErrorRouter({ requireAdmin, store = createStore() } = {}) {
  const r = express.Router()
  // sendBeacon text/plain göndərir — hər ikisi qəbul olunur
  const parse = express.json({ limit: '8kb', type: ['application/json', 'text/plain'] })
  r.post('/client-error', parse, (req, res) => {
    const body = req.body
    const list = Array.isArray(body) ? body.slice(0, 10) : [body]
    const browser = uaFamily(req.headers['user-agent'])
    for (const x of list) { const e = normalizeError(x); if (e) store.add(e, { browser }) }
    res.status(204).end()
  })
  if (requireAdmin) r.get('/admin/errors', requireAdmin, (req, res) => res.json(store.snapshot()))
  // server/siteHealth.js qruplara buradan baxır (eyni yaddaş)
  r.store = store
  return r
}

module.exports = { createClientErrorRouter, createStore, normalizeError, cleanUrl, uaFamily, normMessage, topFrame, fingerprint }
