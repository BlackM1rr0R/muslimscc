// AI model zənciri — OpenRouter-ə sorğu, əsas model bağlananda ehtiyat modelə keçid.
// NİYƏ: 2026-12-də google/gemini-2.5-flash OpenRouter-dən çıxarıldı (404) və AI köməkçi tam dayandı.
// Şəbəkə funksiyası (fetchFn) kənardan verilir → tests/unit/ai-models.test.js
'use strict'

const ai = require('./ai-utils')

// gemini-3.5-flash-lite — köhnə 2.5-flash ilə eyni qiymət; ehtiyatlar ondan ucuzdur
const DEFAULT_MODEL = 'google/gemini-3.5-flash-lite'
const FALLBACK_MODELS = [DEFAULT_MODEL, 'google/gemini-3.1-flash-lite', 'google/gemini-2.5-flash-lite']
const DEAD_MS = 3600e3

/** Uğursuz cavabın səbəbi: auth | credit | model | busy | request */
function failReason(status, text = '') {
  if (status === 401 || status === 403) return 'auth'
  if (status === 402) return 'credit'
  if (status === 404 || (status === 400 && /(not a valid model|model (id )?.*(not found|does not exist|unavailable)|no endpoints)/i.test(text))) return 'model'
  if (status === 408 || status === 429 || status >= 500) return 'busy'
  return 'request'
}

function createModelClient({ url, key, model, fallbacks = FALLBACK_MODELS, reasoning = '', maxTokens, fetchFn = (...a) => fetch(...a), now = Date.now, log = console.error }) {
  const chain = [...new Set([model || DEFAULT_MODEL, ...fallbacks])]
  const dead = new Map()   // model → nə vaxta qədər ötürülür
  let metas = new Map()
  let last = { ok: null, reason: '', at: 0 }

  /** /models siyahısı: reasoning imkanları; siyahıda olmayan model əvvəlcədən ötürülür */
  function setCatalog(list) {
    if (!Array.isArray(list) || !list.length) return
    metas = new Map(list.map((m) => [m.id, m.reasoning || { mandatory: false }]))
    for (const m of chain) if (metas.has(m)) dead.delete(m); else dead.set(m, now() + 6 * DEAD_MS)
  }
  const usable = () => {
    const live = chain.filter((m) => !(dead.get(m) > now()))
    return live.length ? live : chain
  }

  async function call(messages, stream, signal) {
    const send = (m, r) => fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key, 'HTTP-Referer': 'https://muslims.cc', 'X-Title': 'Muslims.cc' },
      body: JSON.stringify(ai.buildOpenRouterBody({ model: m, messages, stream, reasoning: r, maxTokens })),
      signal,
    })
    let fail = { status: 503, text: '', reason: 'busy' }
    for (const m of usable()) {
      const r1 = ai.pickReasoning(m, metas.get(m) || null, reasoning)
      let r = await send(m, r1)
      let text = r.ok ? '' : await r.text().catch(() => '')
      // reasoning parametrinə 400 — bir dəfə onsuz təkrar
      if (r.status === 400 && r1 && failReason(400, text) !== 'model') {
        r = await send(m, undefined)
        text = r.ok ? '' : await r.text().catch(() => '')
      }
      if (r.ok) { last = { ok: true, reason: '', at: now() }; return r }
      fail = { status: r.status, text, reason: failReason(r.status, text) }
      log('AI error:', m, r.status, text.slice(0, 300))
      if (fail.reason === 'model') dead.set(m, now() + DEAD_MS)
      else if (fail.reason !== 'busy') break   // açar / balans / sorğu problemi başqa modellə həll olunmur
    }
    last = { ok: false, reason: fail.reason, at: now() }
    const e = new Error(`AI ${fail.status}: ${fail.text.slice(0, 200)}`)
    e.reason = fail.reason
    throw e
  }

  return { call, setCatalog, current: () => usable()[0], meta: (m) => metas.get(m) || null, status: () => ({ ok: last.ok, reason: last.reason }) }
}

module.exports = { DEFAULT_MODEL, FALLBACK_MODELS, failReason, createModelClient }
