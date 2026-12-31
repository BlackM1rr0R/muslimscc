// ═══════════════════════════════════════════════════════
// SEO/perf qoruyucuları (2026-11-18 auditi, B4):
//   • detail.js böyük məlumatı (hədis, alim, səhabə, dərs, lüğət) statik import etmir
//   • prerender şablonu: şərhlər çıxır, yer tutucular qalır; JSON-LD — bir #website
//   • detal sxemində WebPage.url = canonical (əlavə dil → /en)
//   • nginx: /assets/ ^~, /quran/<n> 301 cədvəli generatorla sinxron, mosque-tv başlıqları
// ═══════════════════════════════════════════════════════
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { stripComments } from '../../scripts/shell-min.mjs'
import { expected as quranRedirects } from '../../scripts/gen-quran-redirects.mjs'
import { expected as hadithRedirects } from '../../scripts/gen-hadith-redirects.mjs'
import { HADITH_REDIRECTS } from '../../src/seo/hadithIds.js'
import { siteSchema } from '../../src/seo/siteSchema.js'
import { detailJsonLd } from '../../src/seo/detailData.js'
import { ALL_LANGS, LANGS, DEFAULT_LANG } from '../../src/seo/routes.js'
import { titleProblems } from '../../scripts/check-seo-dist.mjs'
import { META } from '../../src/seo/meta.js'

const read = (f) => fs.readFileSync(f, 'utf8')

describe('detail.js — tənbəl məlumat', () => {
  it('hədis/alim/səhabə/dərs/lüğət məlumatını statik import etmir (hər surə səhifəsinə ~440 KB br idi)', () => {
    const src = read('src/seo/detail.js')
    const imports = [...src.matchAll(/^import\s[^;]*?from\s+'([^']+)'/gm)].map(m => m[1])
    const heavy = imports.filter(p => /data\/(hadiths|hadithGrades|sahaba|scholars|glossary|lessons\/)|utils\/(sourceNames|hadithGrade)/.test(p))
    expect(heavy).toEqual([])
    expect(src).not.toMatch(/import\(/)
  })

  it('Seo.jsx detail.js-i yalnız detailLoaders.js ilə yükləyir (məlumat növə görə)', () => {
    const seo = read('src/seo/Seo.jsx')
    expect(seo).not.toMatch(/import\(['"]\.\/detail\.js['"]\)/)
    expect(seo).toMatch(/loadDetail\(page\)/)
    const loaders = read('src/seo/detailLoaders.js')
    for (const k of ['hadith', 'sahaba', 'scholars', 'learn', 'glossary']) expect(loaders).toMatch(new RegExp(`\\b${k}: \\(\\) =>`))
  })
})

describe('prerender şablonu (index.html × ~45k səhifə)', () => {
  const html = read('index.html')
  const out = stripComments(html)

  it('şərhlər çıxır, SEO:HEAD və PERF:PRELOAD qalır, boş sətir qalmır', () => {
    expect(out).toContain('<!--SEO:HEAD-->')
    expect(out).toContain('<!--PERF:PRELOAD-->')
    expect(out.match(/<!--/g)).toHaveLength(2)
    expect(out).not.toMatch(/\n[ \t]*\n/)
    // inline tema skripti toxunulmaz qalır (CSP hash-i — scripts/check-csp.mjs)
    const script = (s) => /<script>([\s\S]*?)<\/script>/.exec(s)[1]
    expect(script(out)).toBe(script(html))
    expect(html.length - out.length).toBeGreaterThan(3000)
  })

  it('statik JSON-LD, SearchAction, meta keywords və köhnə "5 dildə" yoxdur', () => {
    expect(html).not.toMatch(/application\/ld\+json/)
    expect(html).not.toMatch(/SearchAction/)
    expect(html).not.toMatch(/name="keywords"/)
    expect(html).not.toMatch(/\b5 dildə/)
    expect(META.home.ar.d).not.toMatch(/بخمس لغات/)
  })

  it('sayt sxemi: bir WebSite (#website), 50 dil, SearchAction yox, WebApplication', () => {
    for (const lang of ['az', 'en', 'ar', 'de']) {
      const g = siteSchema(lang)['@graph']
      const sites = g.filter(n => n['@type'] === 'WebSite')
      expect(sites).toHaveLength(1)
      expect(sites[0]['@id']).toBe('https://muslims.cc/#website')
      expect(sites[0].inLanguage).toEqual(ALL_LANGS)
      expect(ALL_LANGS).toHaveLength(50)
      expect(JSON.stringify(g)).not.toMatch(/SearchAction|potentialAction/)
      expect(g.filter(n => n['@type'] === 'WebApplication')).toHaveLength(1)
    }
  })

  it('detal sxemi: WebPage.url = canonical (əlavə dildə əsas-məzmunlu detal → /en)', () => {
    expect(detailJsonLd('prayer', 'de', 'london').url).toBe('https://muslims.cc/en/prayer/london')
    expect(detailJsonLd('hadith', 'de', '1').url).toBe('https://muslims.cc/en/hadith/1')
    // Quran hər dildə öz kanonikidir
    expect(detailJsonLd('quran', 'de', 1).url).toBe('https://muslims.cc/de/quran/1-al-faatiha')
  })
})

describe('nginx (infra/nginx/muslims.cc.conf)', () => {
  const conf = read('infra/nginx/muslims.cc.conf')

  it('/assets/ — ^~ prefiks (şəkil/şrift regex-i 1 illik keşi 30 günə endirməsin)', () => {
    expect(conf).toMatch(/location \^~ \/assets\/ \{\s*add_header Cache-Control "public, max-age=31536000, immutable";/)
    expect(conf).not.toMatch(/location \/assets\/ \{/)
  })

  it('/assets/ — tək Cache-Control başlığı (expires + add_header ikisini birdən göndərirdi)', () => {
    const block = /location \^~ \/assets\/ \{([\s\S]*?)\n {4}\}/.exec(conf)[1]
    expect(block).not.toMatch(/\bexpires\b/)
    expect(block.match(/Cache-Control/g)).toHaveLength(1)
  })

  it('site.webmanifest — application/manifest+json; /index.html → 301 /', () => {
    const mf = /location = \/site\.webmanifest \{([\s\S]*?)\n {4}\}/.exec(conf)[1]
    expect(mf).toMatch(/types \{ \}\s*default_type application\/manifest\+json;/)
    expect(mf).toMatch(/Cache-Control "no-cache, must-revalidate"/)
    expect(conf).toMatch(/location = \/index\.html \{\s*return 301 \/\$is_args\$args;\s*\}/)
  })

  it("CSP frame-src 'self' (/widget önizləməsi /mosque-tv-ni iframe-də göstərir)", () => {
    const shared = /Content-Security-Policy "([^"]+)"/.exec(read('infra/nginx/security-headers.conf'))[1]
    expect(shared).toMatch(/(?:^|; )frame-src 'self' /)
  })

  it('/quran/<n> → 301 cədvəli generatorla sinxrondur (node scripts/gen-quran-redirects.mjs)', () => {
    const e = quranRedirects()
    expect(e.current.nginx).toBe(e.nginx)
    expect(e.current.ht).toBe(e.ht)
    expect(conf).toMatch(/^map \$quran_n \$quran_slug \{$/m)
    expect(conf).toContain('    36 36-yaseen;')
    // {n} olan regex dırnaqda olmalıdır
    expect(conf).toMatch(/location ~ "\^\/\(\?<quran_pre>[^"]+\{0,2\}\)\$" \{/)
  })

  it('/hadith/<id> → 301 cədvəli generatorla sinxrondur (node scripts/gen-hadith-redirects.mjs)', () => {
    const e = hadithRedirects()
    expect(e.current.nginx).toBe(e.nginx)
    expect(e.current.ht).toBe(e.ht)
    expect(conf).toMatch(/^map \$hadith_n \$hadith_to \{$/m)
    // Birləşdirilmiş → saxlanılan id, gizlədilmiş → /hadith siyahısı ("-")
    const [merged, target] = Object.entries(HADITH_REDIRECTS).find(([, to]) => to)
    const removed = Object.entries(HADITH_REDIRECTS).find(([, to]) => !to)[0]
    expect(conf).toContain(`    ${merged} ${target};`)
    expect(conf).toContain(`    ${removed} -;`)
    expect(conf).toMatch(/location ~ "\^\/\(\?<hadith_pre>[^"]+hadith\/\(\?<hadith_n>\[0-9\]\{1,4\}\)\$" \{/)
    const ht = read('public/.htaccess')
    expect(ht).toContain(`RewriteRule ^((?:[a-z]{2}/)?)hadith/${merged}$ /$1hadith/${target} [R=301,L]`)
    expect(ht).toContain(`RewriteRule ^((?:[a-z]{2}/)?)hadith/${removed}$ /$1hadith [R=301,L]`)
  })

  it('mosque-tv: X-Frame-Options yoxdur, COOP və tətbiq olunan CSP (frame-ancestors *) var', () => {
    const block = /location ~ \^\/\(\?:\(\?:en\|ru\|ar\|tr\)\/\)\?mosque-tv\$ \{([\s\S]*?)\n {4}\}/.exec(conf)[1]
    expect(block).not.toMatch(/X-Frame-Options|include /)
    expect(block).toMatch(/Cross-Origin-Opener-Policy "same-origin-allow-popups" always;/)
    const shared = /Content-Security-Policy "([^"]+)"/.exec(read('infra/nginx/security-headers.conf'))[1]
    const own = /Content-Security-Policy "([^"]+)"/.exec(block)[1]
    expect(block.match(/Content-Security-Policy/g)).toHaveLength(1)   // ikinci başlıq kəsişmə yaradardı
    expect(own).toBe(shared.replace("frame-ancestors 'self'", 'frame-ancestors *'))
  })

  it('SSE axınları: limit_conn (IP başına 8)', () => {
    expect(conf).toMatch(/^limit_conn_zone \$binary_remote_addr zone=sse_per_ip:10m;$/m)
    for (const loc of ['location = /api/khatm/live {', 'location ~ "^/api/read-together/[a-z0-9]{10}/events$" {']) {
      const i = conf.indexOf(loc)
      expect(i, loc).toBeGreaterThan(-1)
      expect(conf.slice(i, conf.indexOf('\n    }', i))).toMatch(/limit_conn\s+sse_per_ip 8;/)
    }
    // Canlı kviz: bütün sinif bir Wi-Fi-dadır — ayrı zona, geniş hədd
    expect(conf).toMatch(/^limit_conn_zone \$binary_remote_addr zone=quiz_sse_per_ip:10m;$/m)
    const q = conf.indexOf('location ~ "^/api/quiz-rooms/[a-z0-9]{10}/events$" {')
    expect(q).toBeGreaterThan(-1)
    expect(conf.slice(q, conf.indexOf('\n    }', q))).toMatch(/limit_conn\s+quiz_sse_per_ip 200;/)
  })
})

describe('dilə görə 404 (prerender → <dil>/404.html)', () => {
  const conf = read('infra/nginx/muslims.cc.conf')
  const base = LANGS.filter(l => l !== DEFAULT_LANG)
  it('prerender əsas dillərin 404-ünü yazır', () => {
    const pre = read('scripts/prerender.mjs')
    expect(pre).toMatch(/const NOT_FOUND_LANGS = LANGS\.filter\(l => l !== DEFAULT_LANG\)/)
    expect(pre).toMatch(/path\.join\(DIST, l, '404\.html'\), renderPage\(template, NOT_FOUND, l\)/)
  })
  it('nginx: map həmin dilləri <dil>/404.html-ə yönəldir, error_page dəyişənlə, 404 səhifələri internal', () => {
    const map = /^map \$uri \$not_found_page \{([\s\S]*?)^\}/m.exec(conf)[1]
    expect(map).toMatch(/default\s+\/404\.html;/)
    const langs = /~\^\/\(([a-z|]+)\)\/ \/\$1\/404\.html;/.exec(map)[1].split('|')
    expect(langs.sort()).toEqual([...base].sort())
    expect(conf).toMatch(/^ {4}error_page 404 \$not_found_page;$/m)
    const loc = /location ~ \^\/\(\?:\(\?:([a-z|]+)\)\/\)\?404\\\.html\$ \{\s*internal;/.exec(conf)
    expect(loc, '404 location').toBeTruthy()
    expect(loc[1].split('|').sort()).toEqual([...base].sort())
  })
  it('Apache güzgüsü: hər dil üçün ErrorDocument, birbaşa /<dil>/404.html → 404', () => {
    const ht = read('public/.htaccess')
    for (const l of base) expect(ht).toContain(`<If "%{REQUEST_URI} =~ m#^/${l}/#">\n  ErrorDocument 404 /${l}/404.html\n</If>`)
    expect(ht).toContain(`RewriteRule ^(?:(?:${base.join('|')})/)?404\\.html$ - [R=404,L]`)
  })
})

describe('robots.txt — dil prefiksli /admin', () => {
  // Google qaydası: "*" — istənilən simvollar, sonda "$" — ünvanın sonu; ən uzun uyğun qayda qalib gəlir
  const star = read('public/robots.txt').split(/^User-agent: \*\s*$/m)[1].split(/^User-agent:/m)[0]   // yalnız "*" qrupu
  const rules = star.split(/\r?\n/).map(l => /^Disallow: (\S+)/.exec(l)?.[1]).filter(Boolean)
  const toRe = (r) => {
    const end = r.endsWith('$')
    const body = (end ? r.slice(0, -1) : r).split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')
    return new RegExp('^' + body + (end ? '$' : ''))
  }
  const blocked = (p) => rules.some(r => toRe(r).test(p))
  it('bütün dillərin /<dil>/admin və /<dil>/adminlogin ünvanları bağlıdır', () => {
    for (const l of ALL_LANGS.filter(x => x !== DEFAULT_LANG)) {
      for (const p of [`/${l}/admin`, `/${l}/adminlogin`, `/${l}/admin/x`]) expect(blocked(p), p).toBe(true)
    }
    expect(blocked('/admin')).toBe(true)
  })
  it('adminContent chunk-ı və adi səhifələr açıqdır (Googlebot JS-i yükləyə bilsin)', () => {
    for (const p of ['/assets/adminContent-AbC123.js', '/assets/admin-x.css', '/en/quran', '/en/administration-of-zakat']) expect(blocked(p), p).toBe(false)
  })
})

describe('check-seo-dist — <title> zibili', () => {
  it('RLM (U+200F) və hədis dırnaqları (&quot;) xətadır, təmiz başlıq keçir', () => {
    expect(titleProblems('«الدِّينُ النَّصِيحَةُ \u200f&quot;\u200f قُلْنَا…» — Muslim 55')).toHaveLength(2)
    expect(titleProblems('Sahih Muslim 55 &quot;x&quot;')).toEqual(['title-da dırnaq (&quot;) var'])
    expect(titleProblems('Səhih Muslim 55 &#8207; x')).toEqual(['title-da U+200F (RLM) var'])
    expect(titleProblems('«Din nəsihətdir» — Muslim 55 | Muslims.cc')).toEqual([])
  })
})
