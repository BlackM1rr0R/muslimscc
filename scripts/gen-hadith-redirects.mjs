// ═══════════════════════════════════════════════════════
// Köhnə hədis səhifələri → 301 (2026-12-11, hədislər yalnız hərfi mənbə ilə — scripts/build-hadith-sources.mjs)
//
//   • eyni kitab + nömrəyə birləşdirilmiş id: /hadith/<köhnə> → /hadith/<saxlanılan>
//   • gizlədilmiş id (hərfi mənbəsi tapılmadı / yoxlamaya qalıb): /hadith/<id> → /hadith (siyahı)
// NİYƏ 301, 410 yox: köhnə ünvanlar paylaşılıb və indekslənib — birləşmədə eyni məzmun yeni ünvandadır (301 düzgün
// siqnaldır); gizlədilmiş hədisin isə əvəzi yoxdur, amma oxucu üçün siyahı 404/410 səhifəsindən faydalıdır (sahibin
// seçimi). Google siyahıya yönlənən ünvanı "soft 404" sayıb indeksdən çıxarır — nəticə 410 ilə eynidir. 410 lazım
// olsa: aşağıdakı location-da `return 301 /${hadith_pre}hadith` → `return 410` (nginx error_page 410 tələb etmir).
// Cədvəl src/seo/hadithIds.js → HADITH_REDIRECTS-dəndir; brauzerdə eyni qayda src/seo/routes.js → parseCore.
//   • infra/nginx/muslims.cc.conf — "map $hadith_n $hadith_to" (http) + location (server), işarələr arasında;
//   • public/.htaccess (Apache güzgüsü).
// tests/unit/seo-perf.test.js blokların bu skriptin çıxışı ilə eyni olduğunu yoxlayır.
// İşə sal: node scripts/gen-hadith-redirects.mjs   (build-hadith-sources.mjs-dən sonra)
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { HADITH_REDIRECTS } from '../src/seo/hadithIds.js'
import { LANGS, DEFAULT_LANG } from '../src/seo/routes.js'
import { NGINX_FILE, HTACCESS_FILE, replaceBlock } from './gen-quran-redirects.mjs'

const HEAD = 'scripts/gen-hadith-redirects.mjs yaradır — əl ilə redaktə etmə'
export const MARKS = {
  map: ['# BEGIN hadith-redirects-map', '# END hadith-redirects-map'],
  loc: ['# BEGIN hadith-redirects-location', '# END hadith-redirects-location'],
  ht: ['# BEGIN hadith-redirects', '# END hadith-redirects'],
}
// Hədis səhifələri yalnız 5 əsas dildə var (routes.js → DETAILS.hadith.coreOnly); az prefiksizdir
const prefixLangs = () => LANGS.filter(l => l !== DEFAULT_LANG)
const entries = () => Object.entries(HADITH_REDIRECTS).sort((a, b) => Number(a[0]) - Number(b[0]))

export function nginxMap() {
  return [
    MARKS.map[0],
    `# (${HEAD}) köhnə /hadith/<id> → saxlanılan id ("-" — gizlədilib, siyahıya); location aşağıda, server blokunda`,
    'map $hadith_n $hadith_to {',
    '    default "";',
    ...entries().map(([id, to]) => `    ${id} ${to ? to : '-'};`),
    '}',
    MARKS.map[1],
  ].join('\n')
}

export function nginxLocation() {
  return [
    `    ${MARKS.loc[0]}`,
    `    # (${HEAD}) Birləşdirilmiş/gizlədilmiş hədis → 301; qalanı "location /" kimi (statik HTML, yoxdursa 404).`,
    '    # {n} olduğu üçün regex dırnaqdadır; adlı tutmalar map-ə ($hadith_n) ötürülür. if-in içində yalnız return (təhlükəsiz).',
    `    location ~ "^/(?<hadith_pre>(?:(?:${prefixLangs().join('|')})/)?)hadith/(?<hadith_n>[0-9]{1,4})$" {`,
    '        if ($hadith_to = "-") { return 301 /${hadith_pre}hadith$is_args$args; }',
    '        if ($hadith_to != "") { return 301 /${hadith_pre}hadith/$hadith_to$is_args$args; }',
    '        try_files $uri $uri/index.html =404;',
    '        add_header Cache-Control "no-cache, must-revalidate";',
    '        include /etc/nginx/snippets/security-headers.conf;',
    '    }',
    `    ${MARKS.loc[1]}`,
  ].join('\n')
}

export function htaccessRules() {
  return [
    `  ${MARKS.ht[0]}`,
    `  # (${HEAD}) köhnə /hadith/<id> → 301 (nginx: map $hadith_to)`,
    ...entries().map(([id, to]) => `  RewriteRule ^((?:[a-z]{2}/)?)hadith/${id}$ /$1hadith${to ? `/${to}` : ''} [R=301,L]`),
    `  ${MARKS.ht[1]}`,
  ].join('\n')
}

/** Faylların gözlənilən məzmunu (işarələr yoxdursa — quran blokunun ardından əlavə olunur). */
export function expected() {
  const nginx = fs.readFileSync(NGINX_FILE, 'utf8')
  const ht = fs.readFileSync(HTACCESS_FILE, 'utf8')
  const ensure = (text, [b, e], after, indent = '') => (text.includes(b) ? text
    : text.replace(after, `${after}\n${indent}${b}\n${indent}${e}`))
  let n = ensure(nginx, MARKS.map, '# END quran-redirects-map')
  n = ensure(n, MARKS.loc, '    # END quran-redirects-location', '    ')
  const h = ensure(ht, MARKS.ht, '  # END quran-redirects', '  ')
  return {
    nginx: replaceBlock(replaceBlock(n, MARKS.map, nginxMap()), MARKS.loc, nginxLocation()),
    ht: replaceBlock(h, MARKS.ht, htaccessRules()),
    current: { nginx, ht },
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = expected()
  fs.writeFileSync(NGINX_FILE, e.nginx)
  fs.writeFileSync(HTACCESS_FILE, e.ht)
  console.log(`✓ ${entries().length} hədis yönləndirməsi: ${path.basename(NGINX_FILE)}, ${path.basename(HTACCESS_FILE)}`)
}
