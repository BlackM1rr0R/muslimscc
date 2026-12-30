// ═══════════════════════════════════════════════════════
// Boş HTML-li səhifələrin statik mətni — səhifənin ÖZ React komponentindən (2026-12-26)
//
// NİYƏ: /new-muslim, /inheritance, /holyplaces, /books… mətni JSX-in içindədir, HTML-də isə yalnız <title> var idi.
// Google JS-i gec, Bing/Yandex/AI axtarışları isə zəif və ya heç işlətmir — bu səhifələri boş görürdülər.
//
// NECƏ: komponent build zamanı serverdə (react-dom/server) bir dəfə çəkilir, HTML-dən yalnız MƏTN götürülür:
// başlıq, abzas, siyahı, cədvəl, keçid. Düymə, forma, ikon, gizli hissə atılır. Yəni robot istifadəçinin
// gördüyü mətni görür, ayrıca mətn yazılmır və köhnəlmir.
//
// renderStaticPages({ langs }) → Map('<açar>:<dil>' → html)
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { LANGS, pathFor } from '../src/seo/routes.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** açar → komponent faylı (App.jsx-dəki switch ilə eyni) */
export function pageFiles(app = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8')) {
  const file = Object.fromEntries([...app.matchAll(/const (\w+)\s*=\s*lazy\w*\(\s*\(\)\s*=>\s*import\('\.\/(pages\/\w+)'\)/g)].map((m) => [m[1], m[2]]))
  return Object.fromEntries([...app.matchAll(/case '(\w+)':\s*return <(\w+)([^>]*)/g)].filter((m) => file[m[2]])
    .map((m) => [m[1], { file: file[m[2]], view: /view="(\w+)"/.exec(m[3])?.[1] }]))
}

/** Serverdə çəkilə bilməyənlər: brauzer obyektlərinə render zamanı müraciət edir; home / hadith-in öz statik bloku var */
export const SSR_SKIP = new Set(['home', 'hadith', 'mosquetv', 'analytics'])

// ── React çıxışının sadə ağacı (çıxış həmişə düzgün qurulmuş HTML-dir) ──
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
function parse(html) {
  const root = { tag: '', attrs: '', kids: [] }
  const st = [root]
  const re = /<!--[\s\S]*?-->|<(script|style|template)\b[\s\S]*?<\/\1>|<\/([a-zA-Z][\w-]*)>|<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g
  for (let m; (m = re.exec(html));) {
    if (m[6] != null) st.at(-1).kids.push(m[6])
    else if (m[2]) { const i = st.findLastIndex((n) => n.tag === m[2]); if (i > 0) st.length = i }
    else if (m[3]) {
      const n = { tag: m[3], attrs: m[4] || '', kids: [] }
      st.at(-1).kids.push(n)
      if (!VOID.has(n.tag) && !m[5]) st.push(n)
    }
  }
  return root
}
const attr = (n, k) => new RegExp(`\\s${k}="([^"]*)"`).exec(n.attrs)?.[1]
const has = (n, k) => new RegExp(`\\s${k}(?=[\\s=]|$)`).test(n.attrs)

const DROP = new Set(['svg', 'canvas', 'input', 'textarea', 'select', 'option', 'label', 'nav', 'audio', 'video', 'iframe', 'img', 'picture', 'dialog', 'h1', 'hr', 'progress', 'meter', 'output', 'datalist', 'kbd'])
const BLOCK = new Set(['div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'p', 'figure', 'figcaption', 'form', 'fieldset', 'legend', 'details', 'summary', 'address', 'dl', 'dt', 'dd', 'blockquote', 'br'])
const HEAD = /^h[2-6]$/
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

function dropped(n, inHead) {
  if (n.tag === 'button') return !inHead
  return DROP.has(n.tag) || attr(n, 'aria-hidden') === 'true' || has(n, 'hidden') || /^(dialog|status|alert|img|toolbar|tablist|progressbar|group|radiogroup|timer)$/.test(attr(n, 'role') || '') ||
    /(^|\s)(sr-only|visually-hidden|ui-sr|ui-skeleton)(\s|$)/.test(attr(n, 'class') || '') || has(n, 'data-no-static')
}

// Bu cihazın boş vəziyyəti ("0 qalan", "0%", "—", "Yüklənir…", "Daxil ol") — robota mənasızdır
const LOADING = /^(Yüklənir|Loading|Загрузка|Загружается|جارٍ التحميل|جار التحميل|Yükleniyor)[\s.…]*$/
const junk = (h) => { const t = strip(h); return !/\p{L}{2}/u.test(t) || LOADING.test(t) || /^(0|—)( |$|%)/.test(t) || /^0 ?\/ ?\d/.test(t) }

/** Ağac → sadə semantik HTML */
export function toStatic(html) {
  const out = []
  const inline = (n, inHead) => n.kids.map((k) => {
    if (typeof k === 'string') return k
    if (dropped(k, inHead)) return ' '
    const inner = inline(k, inHead)
    if (!strip(inner)) return ' '
    if (k.tag === 'a') { const h = attr(k, 'href'); if (/^\/(\w\w\/)?login/.test(h || '')) return ' '; return h && /^(\/|https:\/\/)/.test(h) ? `<a href="${h}">${inner.trim()}</a>` : inner }
    if (attr(k, 'lang') === 'ar') return `<span lang="ar" dir="rtl">${inner.trim()}</span>`
    if (['strong', 'b', 'em', 'cite', 'time', 'q', 'sup', 'sub', 'small'].includes(k.tag)) return ` <${k.tag}>${inner.trim()}</${k.tag}> `
    // Yanaşı elementlər ("Farz" + "2") bir-birinə yapışmasın
    return k.tag === 'span' && k.kids.length === 1 && strip(inner).length === 1 ? inner : ` ${inner} `
  }).join('')
  const tidy = (h) => h.replace(/\s+/g, ' ').replace(/ ([,.;:!?)»”])/g, '$1').trim()
  const isBlock = (k) => typeof k !== 'string' && (BLOCK.has(k.tag) || HEAD.test(k.tag) || ['ul', 'ol', 'table'].includes(k.tag) || k.kids.some(isBlock))
  const walk = (n, push) => {
    let run = ''
    const flush = () => { const t = tidy(run); run = ''; if (/[\p{L}\p{N}]/u.test(strip(t))) push(`<p>${t}</p>`) }
    for (const k of n.kids) {
      if (typeof k === 'string') { run += k; continue }
      if (dropped(k)) { run += ' '; continue }
      if (!isBlock(k)) { run += inline({ kids: [k] }); continue }
      flush()
      if (HEAD.test(k.tag)) {
        const t = tidy(inline(k, true).replace(/<(?!\/?(span lang="ar" dir="rtl"|span)>)[^>]+>/g, ''))
        if (strip(t)) push(`<${k.tag === 'h2' ? 'h2' : 'h3'}>${t}</${k.tag === 'h2' ? 'h2' : 'h3'}>`)
      } else if (k.tag === 'ul' || k.tag === 'ol') {
        const li = k.kids.filter((x) => typeof x !== 'string' && !dropped(x)).map((x) => {
          const parts = []; walk({ kids: x.kids }, (h) => { if (!LOADING.test(strip(h))) parts.push(h) })
          return parts.length === 1 ? parts[0].replace(/^<p>([\s\S]*)<\/p>$/, '$1') : parts.join('')
        }).filter((h) => strip(h) && !junk(h))
        if (li.length) push(`<${k.tag}>${li.map((h) => `<li>${h}</li>`).join('')}</${k.tag}>`)
      } else if (k.tag === 'table') {
        const rows = []
        const find = (x) => { for (const c of x.kids) if (typeof c !== 'string') { if (c.tag === 'tr') rows.push(c); else find(c) } }
        find(k)
        const body = rows.map((r) => r.kids.filter((c) => c.tag === 'td' || c.tag === 'th').map((c) => `<${c.tag}>${tidy(inline(c))}</${c.tag}>`).join('')).filter((r) => strip(r))
        if (body.length) push(`<table class="seo-static__table"><tbody>${body.map((r) => `<tr>${r}</tr>`).join('')}</tbody></table>`)
      } else if (k.tag === 'blockquote') {
        const parts = []; walk(k, (h) => parts.push(h))
        if (parts.length) push(`<blockquote class="seo-static__quote">${parts.join('')}</blockquote>`)
      } else walk(k, push)
    }
    flush()
  }
  walk(parse(html), (h) => out.push(h))
  // Məzmunu qalmamış başlıq (altındakı hər şey düymə/forma idi) və təkrar abzas atılır
  const kept = []
  for (const h of out) if (h !== kept.at(-1) && !junk(h)) kept.push(h)
  // İlk qısa sətir — səhifənin bölmə adı (başlığın üstündəki kiçik yazı), iz sətrində onsuz da var
  if (/^<p>[^<.!?]{1,40}<\/p>$/.test(kept[0] || '')) kept.shift()
  return kept.filter((h, i) => !(/^<h[23]>/.test(h) && (i === kept.length - 1 || /^<h2>/.test(kept[i + 1])))).join('')
}

/**
 * Əlavə dildə tərcüməsi olmayan hissə interfeysdə ingiliscə qalır (ayə / hədis tərcüməsi, bəzi uzun mətnlər).
 * Statik mətndə belə abzas atılır; içində belə abzas olan sitat bütöv atılır (tərcüməsiz hədis göstərilmir).
 */
export function dropEnglish(html, en) {
  const texts = (h) => [...h.matchAll(/<(p|h2|h3|td|th|li|cite|small)>((?:(?!<\/?(?:p|h2|h3|td|th|li|ul|ol)\b)[\s\S])*)<\/\1>/g)].map((m) => strip(m[2]))
  const known = new Set(texts(en).filter((t) => t.length > 25))
  const isEn = (h) => known.has(strip(h))
  let s = html.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g, (m, inner) => (texts(inner).some((t) => known.has(t)) ? '' : m))
  s = s.replace(/<(p|h2|h3|li)>((?:(?!<\/?(?:p|h2|h3|li|ul|ol)\b)[\s\S])*)<\/\1>/g, (m, _t, inner) => (isEn(inner) ? '' : m))
  for (let prev; prev !== s;) { prev = s; s = s.replace(/<(li|ul|ol|blockquote)[^>]*><\/\1>/g, '').replace(/<h[23]>[^<]*<\/h[23]>(?=<h2>|<\/li>|$)/g, '') }
  return s
}

export async function renderStaticPages({ langs, dictFor = () => null, keys, log = () => {} }) {
  const { createServer, loadConfigFromFile } = await import('vite')
  const { createElement: h, Suspense } = await import('react')
  const { renderToPipeableStream } = await import('react-dom/server')
  const { Writable } = await import('node:stream')
  const { StaticRouter } = await import('react-router-dom')
  // vite.config.js-dəki react alias-ı brauzer üçündür; serverdə react Node-un özündən gəlir (tək nüsxə)
  const { config } = await loadConfigFromFile({ command: 'serve', mode: 'production' }, path.join(ROOT, 'vite.config.js'))
  // React-in "useLayoutEffect serverdə işləmir" xəbərdarlıqları — build jurnalını doldurmasın
  const ce = console.error
  console.error = (m, ...a) => { if (!/^Warning:/.test(String(m))) ce(m, ...a) }
  // react-router-dom 7: Node-da ESM girişi "module-sync" şərtindədir; onsuz Vite CJS faylını götürür və named import-lar düşür
  const vite = await createServer({ ...config, configFile: false, resolve: {}, root: ROOT, logLevel: 'error', appType: 'custom', ssr: { resolve: { externalConditions: ['module-sync'] } }, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } })
  const out = new Map()
  try {
    const files = pageFiles()
    keys = (keys || Object.keys(files)).filter((k) => files[k] && !SSR_SKIP.has(k))
    const ui = await vite.ssrLoadModule('/src/utils/uiText.js')
    const { LangProvider } = await vite.ssrLoadModule('/src/contexts/LangContext.jsx')
    const mods = await Promise.all(keys.map(async (k) => {
      try { const m = await vite.ssrLoadModule(`/src/${files[k].file}.jsx`); return [k, m.default || m[files[k].file.split('/')[1]]] } catch (e) { log(`ssr-pages: ${k} yüklənmədi — ${e.message}`); return [k, null] }
    }))
    for (const lang of langs) {
      ui.setUiDict(lang, dictFor(lang))
      for (const [key, Page] of mods) {
        if (!Page) continue
        const html = await new Promise((resolve) => {
          let buf = ''
          const sink = new Writable({ write(c, _e, cb) { buf += c; cb() }, final(cb) { resolve(buf); cb() } })
          let err = null
          const s = renderToPipeableStream(
            h(StaticRouter, { location: pathFor(key, lang) }, h(LangProvider, null, h(Suspense, { fallback: null }, h(Page, { setPage: () => {}, ...(files[key].view ? { view: files[key].view } : {}) })))),
            { onAllReady: () => { if (err) resolve(''); else s.pipe(sink) }, onShellError: () => resolve(''), onError: (e) => { err = e; log(`ssr-pages: ${lang}/${key} — ${e.message}`) } })
          setTimeout(() => s.abort(), 15000).unref()
        })
        const text = html && toStatic(html)
        if (text) out.set(`${key}:${lang}`, LANGS.includes(lang) ? text : dropEnglish(text, out.get(`${key}:en`) || ''))
      }
    }
  } finally { console.error = ce; await vite.close() }
  return out
}
