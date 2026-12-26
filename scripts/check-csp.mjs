// ═══════════════════════════════════════════════════════
// CSP yoxlaması: index.html-dəki inline skriptlərin sha256 hash-i
// infra/nginx/security-headers.conf-dakı script-src-də olmalıdır.
// Tema skripti dəyişib hash yenilənməsə, siyasət tətbiq rejimində saytı
// qaranlıq temasız açar — CI bunu əvvəlcədən tutur.
// ═══════════════════════════════════════════════════════
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const html = readFileSync('index.html', 'utf8')
const conf = readFileSync('infra/nginx/security-headers.conf', 'utf8')
const m = /Content-Security-Policy(?:-Report-Only)? "([^"]+)"/.exec(conf)
if (!m) { console.error('✗ security-headers.conf-da CSP başlığı tapılmadı'); process.exit(1) }
const scriptSrc = (/(?:^|;\s*)script-src ([^;]+)/.exec(m[1]) || [])[1] || ''

const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter(x => !/application\/ld\+json/.test(x[1]))
const missing = inline.map(x => `'sha256-${createHash('sha256').update(x[2]).digest('base64')}'`).filter(h => !scriptSrc.includes(h))
const bad = []
if (missing.length) bad.push(`index.html inline skripti üçün hash yoxdur: ${missing.join(' ')}`)
if (/'unsafe-inline'|'unsafe-eval'/.test(scriptSrc)) bad.push("script-src-də 'unsafe-inline'/'unsafe-eval' olmamalıdır")
if (!/report-uri \/api\/csp-report/.test(m[1])) bad.push('report-uri /api/csp-report yoxdur')
if (/ on[a-z]+="/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) bad.push('index.html-də inline hadisə atributu (on…="") var — CSP bloklayar')

// Google ilə giriş (src/utils/googleSignIn.js, /login və /signup): GIS yalnız accounts.google.com/gsi/
// yolundan — domenin qalanı (və ya bütün https:) açılmasın. Hər direktivdə dəqiq mənbə olmalıdır.
const directive = (name) => ((new RegExp(`(?:^|;\\s*)${name} ([^;]+)`).exec(m[1]) || [])[1] || '').split(/\s+/)
const GSI = {
  'script-src': 'https://accounts.google.com/gsi/client',
  'frame-src': 'https://accounts.google.com/gsi/',
  'connect-src': 'https://accounts.google.com/gsi/',
  'style-src': 'https://accounts.google.com/gsi/style',
}
for (const [name, src] of Object.entries(GSI)) {
  const list = directive(name)
  if (!list.includes(src)) bad.push(`${name}-də Google ilə giriş mənbəyi yoxdur: ${src}`)
  const wide = list.filter(s => /accounts\.google\.com/.test(s) && s !== src)
  if (wide.length) bad.push(`${name}-də accounts.google.com üçün lazımsız geniş mənbə: ${wide.join(' ')}`)
}

// mosque-tv-nin öz nüsxəsi (yalnız frame-ancestors fərqlidir) — hash köhnəlsə məscid ekranı pozular
const tv = /mosque-tv\$ \{[\s\S]*?Content-Security-Policy "([^"]+)"/.exec(readFileSync('infra/nginx/muslims.cc.conf', 'utf8'))
if (!tv || tv[1] !== m[1].replace("frame-ancestors 'self'", 'frame-ancestors *')) bad.push('muslims.cc.conf-dakı mosque-tv CSP-si security-headers.conf ilə eyni deyil')

// Build olunmuş səhifələr (--dist): prerender başqa inline skript əlavə etməyib?
if (process.argv.includes('--dist')) {
  if (!existsSync('dist/index.html')) { console.error('✗ dist yoxdur'); process.exit(1) }
  const seen = new Map()
  let pages = 0
  for (const f of readdirSync('dist', { recursive: true })) {
    if (!String(f).endsWith('.html')) continue
    pages++
    for (const x of readFileSync(`dist/${f}`, 'utf8').matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/application\/(?:ld\+)?json/.test(x[1])) continue
      const h = `'sha256-${createHash('sha256').update(x[2]).digest('base64')}'`
      if (!seen.has(h)) seen.set(h, f)
    }
  }
  for (const [h, f] of seen) if (!scriptSrc.includes(h)) bad.push(`dist/${f}: siyasətdə olmayan inline skript ${h}`)
  console.log(`dist: ${pages} səhifə, ${seen.size} fərqli inline skript`)
}

if (bad.length) { for (const b of bad) console.error('✗ ' + b); process.exit(1) }
console.log(`✓ CSP: ${inline.length} inline skript hash-i siyasətdədir`)
