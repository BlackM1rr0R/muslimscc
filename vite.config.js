import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import { pathToFileURL } from 'url'
import { execFileSync } from 'child_process'
// Əlavə dillərin interfeys lüğəti — 5 dilli obyektlərin qeydiyyatı (src/utils/uiText.js)
import uiDictPlugin from './scripts/vite-ui-dict-plugin.mjs'
import { buildAssetLinks } from './scripts/assetlinks.mjs'

// ── PERFORMANS: "virtual:daily-pools/<dil>" ──
// NƏ: ana səhifənin "Günün xatırlatmaları" zolağı (DailyReminderBar) üçün
// hovuzlar build zamanı src/data/quotes.js + duas.js-dən hesablanır
// (src/utils/dailyPools.js) və hər dil üçün ayrıca kiçik JSON modulu kimi verilir
// (yalnız ərəbcə, mənbə və HƏMIN dilin tərcüməsi — localizeDailyPools).
// NİYƏ: əvvəl zolaq ana səhifədə bütöv quotes (~56 KB gzip) + duas (~16 KB
// gzip) chunk-larını yükləyirdi; sonra 4 dilli hovuz modulu ~38 KB gzip idi;
// indi cari dil ~15–17 KB (ar ~8 KB). Yükləyici: src/utils/dailyPoolsStore.js.
// Chunk adı "daily-pools-<dil>". Data faylları DƏYİŞMİR. Dev-də fayl dəyişəndə
// modullar yenidən qurulur.
const DAILY_POOLS_PREFIX = 'virtual:daily-pools/'
const DAILY_POOL_LANGS = ['az', 'en', 'ru', 'tr', 'ar'] // = src/utils/dailyPools.js → POOL_LANGS
function dailyPoolsPlugin() {
  const files = ['src/data/quotes.js', 'src/data/duas.js', 'src/utils/dailyPools.js'].map(f => path.resolve(f))
  // Node ESM keşini aşmaq üçün sorğu sətri (dev-də dəyişiklik görünsün)
  const load = (f) => import(pathToFileURL(f).href + '?t=' + Date.now())
  let cache = null // bir build-də hovuzlar bir dəfə hesablanır (5 dil modulu üçün)
  return {
    name: 'muslims-daily-pools',
    buildStart() { cache = null },
    resolveId(id) {
      if (!id.startsWith(DAILY_POOLS_PREFIX)) return null
      return DAILY_POOL_LANGS.includes(id.slice(DAILY_POOLS_PREFIX.length)) ? '\0' + id + '.js' : null
    },
    async load(id) {
      if (!id.startsWith('\0' + DAILY_POOLS_PREFIX)) return null
      const lang = id.slice(1 + DAILY_POOLS_PREFIX.length, -3)
      files.forEach(f => this.addWatchFile(f))
      if (!cache) {
        const [{ QUOTES }, { DUAS_DATA }, { buildDailyPools, localizeDailyPools }] = await Promise.all(files.map(load))
        // Hədisin AI tərcüməsi (HE yoxdursa, etiketlə) — src/data/hadithMt/<dil>.json
        const MT = Object.fromEntries(['az', 'en', 'ru', 'tr'].map((l) => {
          const f = path.resolve('src/data/hadithMt', `${l}.json`)
          return [l, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}]
        }))
        cache = { pools: buildDailyPools(QUOTES, DUAS_DATA, MT), localizeDailyPools }
      }
      return Object.entries(cache.localizeDailyPools(cache.pools, lang))
        .map(([k, v]) => `export const ${k} = JSON.parse(${JSON.stringify(JSON.stringify(v))})`)
        .join('\n')
    },
    handleHotUpdate({ file, server }) {
      if (!files.includes(path.resolve(file))) return
      cache = null
      for (const l of DAILY_POOL_LANGS) {
        const mod = server.moduleGraph.getModuleById('\0' + DAILY_POOLS_PREFIX + l + '.js')
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
    },
  }
}

// ── PERFORMANS: "virtual:hadiths/<dil>" ──
// NƏ: hər dil üçün ayrıca hədis modulu (yalnız həmin dilin təkrarsız siyahısı +
// ərəbcə + mənbə + id + kateqoriya, alias cədvəli, birləşmə açarlarının həşi).
// Təkrarsızlaşdırma (bütün dillərin mətnindən asılıdır) BUILD ZAMANI
// src/utils/uniqueHadiths.js → buildHadithLangData() ilə hesablanır.
// NİYƏ: /hadith və axtarış əvvəl bütöv hadiths.js-i (~1.2 MB xam / ~400 KB
// gzip, 5 dil) yükləyib təkrarsızlaşdırmanı brauzerdə hesablayırdı; indi
// yalnız cari dil (ölçülüb: az/en/tr ~123 KB, ru ~135 KB, ar ~67 KB gzip). src/data/hadiths.js DƏYİŞMİR və qalır
// (Instagram skripti, mobil tətbiq, admin toxum paneli onu birbaşa oxuyur).
// Yükləyici: src/utils/hadithData.js. Chunk adı "hadiths-<dil>" (prerender
// /<dil>/hadith HTML-inə həmin chunk üçün modulepreload yazır).
const HADITH_PREFIX = 'virtual:hadiths/'
const HADITH_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// + "virtual:hadiths/keys" — admin hədisləri ilə birləşmə üçün açar həşləri (dildən asılı
// deyil, ~31 KB gzip; yalnız /hadith-də ilk boyamadan sonra yüklənir)
// 2026-12-22: dil modulu HİSSƏLƏRƏ bölünür (utils/uniqueHadiths.js → splitHadithLangData):
//   "virtual:hadiths/<dil>-head" — ilk ekran (ilk 24 sətir + say + alias + qısa xülasə, ~15–20 KB gzip)
//   "virtual:hadiths/<dil>-<k>"  — qalan sətirlər, k = 1..HADITH_PARTS (hər biri ~35–40 KB gzip)
// Yükləyici src/utils/hadithData.js (statik import() çağırışları; Vite hər modul üçün ayrıca chunk yaradır,
// ad "hadiths-<dil>-head" / "hadiths-<dil>-<k>").
// Hissə sayı uniqueHadiths.js-dəki HADITH_PARTS-dır — burada da yazılıb (build zamanı yoxlanılır:
// fərqlidirsə build dayanır; tests/unit/hadith-split.test.js də yoxlayır).
const HADITH_PARTS_N = 6
const HADITH_MODS = [...HADITH_LANGS.flatMap(l => [`${l}-head`, ...Array.from({ length: HADITH_PARTS_N }, (_, k) => `${l}-${k + 1}`)]), 'keys']
function hadithLangPlugin() {
  const files = ['src/data/hadiths.js', 'src/utils/uniqueHadiths.js', 'src/data/hadithGrades.js', 'src/utils/hadithGrade.js'].map(f => path.resolve(f))
  const load = (f) => import(pathToFileURL(f).href + '?t=' + Date.now())
  let cache = null // hadiths.js + qurucular — bir build-də bütün modullar üçün bir dəfə yüklənir
  return {
    name: 'muslims-hadith-langs',
    buildStart() { cache = null },
    resolveId(id) {
      if (!id.startsWith(HADITH_PREFIX)) return null
      const mod = id.slice(HADITH_PREFIX.length)
      return HADITH_MODS.includes(mod) ? '\0' + id + '.js' : null
    },
    async load(id) {
      if (!id.startsWith('\0' + HADITH_PREFIX)) return null
      const mod = id.slice(1 + HADITH_PREFIX.length, -3)
      files.forEach(f => this.addWatchFile(f))
      if (!cache) {
        const [{ HADITHS, HADITH_MERGED }, { buildHadithLangData, buildHadithMergeKeys, splitHadithLangData, HADITH_PARTS }, { SUNAN_GRADES }] = await Promise.all(files.slice(0, 3).map(load))
        if (HADITH_PARTS !== HADITH_PARTS_N) throw new Error(`HADITH_PARTS (${HADITH_PARTS}) ≠ vite.config.js HADITH_PARTS_N (${HADITH_PARTS_N})`)
        cache = { HADITHS, HADITH_MERGED, buildHadithLangData, buildHadithMergeKeys, splitHadithLangData, SUNAN_GRADES, split: new Map() }
      }
      // JSON.parse böyük obyekt literalından tez parse olunur (V8 tövsiyəsi)
      const out = (data) => `export default JSON.parse(${JSON.stringify(JSON.stringify(data))})`
      if (mod === 'keys') return out(cache.buildHadithMergeKeys(cache.HADITHS))
      const [lang, part] = mod.split('-')
      // AI tərcüməsi (HE olmayan hədislər, etiketlə göstərilir) — src/data/hadithMt/<dil>.json (scripts/build-hadith-mt.mjs)
      const mtFile = path.resolve('src/data/hadithMt', `${lang}.json`)
      const hasMt = fs.existsSync(mtFile)
      if (hasMt) this.addWatchFile(mtFile)
      if (!cache.split.has(lang)) {
        const mt = hasMt ? JSON.parse(fs.readFileSync(mtFile, 'utf8')) : {}
        cache.split.set(lang, cache.splitHadithLangData(cache.buildHadithLangData(cache.HADITHS, lang, cache.SUNAN_GRADES, cache.HADITH_MERGED, mt), undefined, undefined, lang === 'ar' ? null : lang))
      }
      const sp = cache.split.get(lang)
      return out(part === 'head' ? sp.head : sp.parts[Number(part) - 1])
    },
    // /hadith/<id> → hədisin hissəsi: { <dil>: { <id>: k } } (yalnız k ≥ 1). Prerender həmin hissəni HTML-də
    // aşağı prioritetlə preload edir (scripts/prerender.mjs) — baş gələnə qədər gözləmədən. .vite/ — nginx vermir.
    generateBundle() {
      if (!cache?.split) return
      const parts = {}
      for (const [lang, sp] of cache.split) {
        const m = {}
        sp.parts.forEach((rows, k) => rows.forEach(r => { m[r.id] = k + 1 }))
        parts[lang] = m
      }
      this.emitFile({ type: 'asset', fileName: '.vite/hadith-parts.json', source: JSON.stringify(parts) })
    },
    handleHotUpdate({ file, server }) {
      if (!files.includes(path.resolve(file)) && !path.resolve(file).startsWith(path.resolve('src/data/hadithMt'))) return
      cache = null
      for (const l of HADITH_MODS) {
        const mod = server.moduleGraph.getModuleById('\0' + HADITH_PREFIX + l + '.js')
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
    },
  }
}

// ── PERFORMANS (v5.4): "virtual:nawawi-home/<dil>" ──
// NƏ: ana səhifənin "Günün hədisi" kartı (components/home/HomeToday.jsx) üçün
// 42 hədisin yalnız kartda görünən sahələri, YALNIZ bir dildə: n, ar, başlıq,
// mətn, mənbə, ilk fayda. NİYƏ: əvvəl bütöv src/data/nawawi40.js (5 dil +
// bütün faydalar, ~300 KB xam / ~93 KB gzip) yüklənirdi — yavaş mobil
// şəbəkədə ana səhifənin ən ağır chunk-ı idi (ölçülüb). nawawi40.js DƏYİŞMİR.
const NAWAWI_PREFIX = 'virtual:nawawi-home/'
function nawawiHomePlugin() {
  const file = path.resolve('src/data/nawawi40.js')
  return {
    name: 'muslims-nawawi-home',
    resolveId(id) {
      if (!id.startsWith(NAWAWI_PREFIX)) return null
      return HADITH_LANGS.includes(id.slice(NAWAWI_PREFIX.length)) ? '\0' + id + '.js' : null
    },
    async load(id) {
      if (!id.startsWith('\0' + NAWAWI_PREFIX)) return null
      const lang = id.slice(1 + NAWAWI_PREFIX.length, -3)
      this.addWatchFile(file)
      const { NAWAWI_40 } = await import(pathToFileURL(file).href + '?t=' + Date.now())
      // Tərcümə, başlıq, fayda — HadeethEnc (nawawi40.js): dildə yoxdursa İNGİLİSCƏYƏ DÜŞÜLMÜR (yalnız ərəbcə + "tərcümə
      // yoxdur"); başlıq yoxdursa ərəbcə başlıq. he — HadeethEnc id (kartda HeCredit). Mənbə sətri bizimdir (5 dil).
      const own = (o) => (o ? o[lang] : undefined)
      const list = NAWAWI_40.map(h => {
        const b = own(h.benefits)
        return { n: h.n, he: h.he, ar: h.ar, title: own(h.title) || h.title?.ar, text: lang === 'ar' ? undefined : own(h.text), src: h.src?.[lang] ?? h.src?.en, benefit: Array.isArray(b) ? b[0] : undefined }
      })
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(list))})`
    },
  }
}

// ── PERFORMANS (2026-12-20): "virtual:seo-meta/<dil>" ──
// NƏ: src/seo/meta.js-in (bütün səhifələrin title/description mətnləri, 5 dil + əlavə dillərin Quran
// siyahısı; ~249 KB xam / ~82 KB gzip) brauzerə YALNIZ cari dilin hazır seçilmiş dəyərləri gedir:
// { <açar>: { t, d } } — pickMeta(key, dil)-in nəticəsi (FALLBACK zənciri build-də tətbiq olunub).
// "intl" — əsas 5 dildən başqa dillərin ÖZ mətnləri ({ quran: { id: {t,d}, … } }); əlavə dil = en + intl.
// NİYƏ: hər səhifə ~3 s sonra seoApply chunk-ı ilə bütöv meta.js-i yükləyirdi (SPA naviqasiyası üçün),
// GlobalSearch / PageHelp / açıq profil də onu birbaşa import edirdi. Yükləyici: src/seo/metaStore.js;
// seçicilər src/seo/metaCore.js-dədir (meta.js də onları işlədir — Node/prerender nəticəsi DƏYİŞMİR).
// Chunk adı "seo-meta-<dil>".
const SEO_META_PREFIX = 'virtual:seo-meta/'
const SEO_META_MODS = ['az', 'en', 'ru', 'tr', 'ar', 'intl']
function seoMetaPlugin() {
  const file = path.resolve('src/seo/meta.js')
  const deps = ['src/seo/meta.js', 'src/seo/metaCore.js', 'src/seo/intlMeta.js', 'src/config/brand.js'].map(f => path.resolve(f))
  let cache = null
  return {
    name: 'muslims-seo-meta',
    buildStart() { cache = null },
    resolveId(id) {
      if (!id.startsWith(SEO_META_PREFIX)) return null
      return SEO_META_MODS.includes(id.slice(SEO_META_PREFIX.length)) ? '\0' + id + '.js' : null
    },
    async load(id) {
      if (!id.startsWith('\0' + SEO_META_PREFIX)) return null
      const lang = id.slice(1 + SEO_META_PREFIX.length, -3)
      deps.forEach(f => this.addWatchFile(f))
      if (!cache) {
        const [m, core] = await Promise.all([file, path.resolve('src/seo/metaCore.js')].map(f => import(pathToFileURL(f).href + '?t=' + Date.now())))
        cache = { META: m.META, pickMeta: m.pickMeta, langTable: core.langTable }
      }
      const out = cache.langTable(cache.META, cache.pickMeta, lang)
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(out))})`
    },
    handleHotUpdate({ file: f, server }) {
      if (!deps.includes(path.resolve(f))) return
      cache = null
      for (const l of SEO_META_MODS) {
        const mod = server.moduleGraph.getModuleById('\0' + SEO_META_PREFIX + l + '.js')
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
    },
  }
}

// ── PERFORMANS (2026-12-20): əlavə dillərin lüğətinin ilk render hissələri ──
// NƏ: hər lüğət (src/i18n/<dil>.json — DƏYİŞMİR, bütöv chunk kimi qalır) üçün əlavə olaraq kiçik JSON-lar:
// /assets/ui-<dil>-shell-*.json (qabıq) və /assets/ui-<dil>-<Səhifə>-*.json (indekslənən hər səhifə modulu).
// Bölgü qaydası: scripts/ui-dict-split.mjs. Siyahı .vite/ui-dict.json-dadır (nginx nöqtəli qovluğu vermir) —
// scripts/prerender.mjs hər əlavə dil səhifəsinə həmin iki fayl üçün preload yazır, bütöv lüğəti yox.
// NİYƏ: main.jsx ilk render-dən əvvəl bütöv lüğəti gözləyirdi (~650 KB gzip); indi ~30–55 KB.
// İndekslənməyən səhifələr (hesab, admin…) hissəsizdir — orada əvvəlki kimi bütöv lüğət gözlənilir.
function uiDictPartsPlugin() {
  return {
    name: 'muslims-ui-dict-parts',
    apply: 'build',
    async generateBundle() {
      const imp = (f) => import(pathToFileURL(path.resolve(f)).href + '?t=' + Date.now())
      const [{ dictPlan, splitDict, pageModuleNames }, { NOINDEX_KEYS }] = await Promise.all([imp('scripts/ui-dict-split.mjs'), imp('src/seo/routes.js')])
      const byKey = pageModuleNames(process.cwd())
      const modules = [...new Set(Object.entries(byKey).filter(([k]) => !NOINDEX_KEYS.has(k)).map(([, m]) => m))].sort()
      const plan = dictPlan(process.cwd(), new Set(modules))
      const langs = {}
      for (const f of fs.readdirSync(path.resolve('src/i18n')).filter((x) => /^[a-z][a-z]\.json$/.test(x)).sort()) {
        const lang = f.slice(0, 2)
        const parts = splitDict(JSON.parse(fs.readFileSync(path.resolve('src/i18n', f), 'utf8')), plan)
        const emit = (name, obj) => this.getFileName(this.emitFile({ type: 'asset', name: `ui-${lang}-${name}.json`, source: JSON.stringify(obj) }))
        langs[lang] = { shell: emit('shell', parts.shell), pages: {} }
        for (const [m, o] of Object.entries(parts.pages)) if (Object.keys(o).length) langs[lang].pages[m] = emit(m, o)
      }
      this.emitFile({ type: 'asset', fileName: '.vite/ui-dict.json', source: JSON.stringify({ modules, langs }) })
    },
  }
}

// ── PERFORMANS: dinamik import-ların preload siyahısı (__vite__mapDeps) ──
// NƏ: giriş chunk-ında (index-*.js) Vite ~130 tənbəl səhifənin hər import()-u üçün chunk + statik
// asılılıqlar + CSS siyahısı yazır (2026-11-25: cədvəldə 507 fayl, ~17 KB xam; çağırışlardakı indekslərlə
// birlikdə giriş JS-inin ~10 KB gzip-i). Giriş chunk-ı və onun STATİK asılılıqları (react, router)
// istənilən dinamik import-dan ƏVVƏL artıq yüklənib — siyahıda onlara ehtiyac yoxdur (preload köməkçisi
// onsuz da "artıq var" deyib keçirdi). Siyahının qalanı (səhifə chunk-ları, CSS) DƏYİŞMİR.
// Bu plagin vite:build-import-analysis-dən (Vite-in "post" plaginləri) ƏVVƏL işləyir.
const ALWAYS_LOADED = new Set()
function entryClosurePlugin() {
  return {
    name: 'muslims-entry-closure',
    apply: 'build',
    generateBundle(_, bundle) {
      ALWAYS_LOADED.clear()
      const walk = (f) => {
        const c = bundle[f]
        if (ALWAYS_LOADED.has(f) || !c || c.type !== 'chunk') return
        ALWAYS_LOADED.add(f)
        c.imports.forEach(walk)
      }
      for (const c of Object.values(bundle)) if (c.type === 'chunk' && c.isEntry) walk(c.fileName)
    },
  }
}

// ── Versiya nömrəsi (ana ekrandakı tətbiqin yenilənməsi üçün) ──
// Hər build-in unikal ID-si koda (__BUILD_ID__) və dist/version.json-a yazılır.
// Açıq tətbiq vaxtaşırı version.json-u oxuyur; fərqlidirsə yeni versiya
// çıxıb — bax src/utils/appUpdate.js.
const BUILD_ID = process.env.GITHUB_SHA
  ? `${process.env.GITHUB_SHA.slice(0, 12)}-${Date.now().toString(36)}`
  : `local-${Date.now().toString(36)}`

// Admin paneli "Sayt sağlamlığı" (src/components/admin/SiteHealthManager.jsx → __BUILD_INFO__, /version.json):
// commit SHA, build vaxtı, GitHub repo (owner/name). CI-da web.Dockerfile build-args (BUILD_*), yoxdursa GITHUB_*,
// lokalda git. Yalnız admin chunk-ı istifadə edir (index.html-ə düşmür).
const gitOut = (args) => { try { return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }
const BUILD_INFO = (() => {
  const sha = [process.env.BUILD_SHA, process.env.GITHUB_SHA].find((x) => /^[0-9a-f]{40}$/.test(x || '')) || gitOut(['rev-parse', 'HEAD'])
  const remote = gitOut(['config', '--get', 'remote.origin.url'])
  const fromRemote = (/github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(remote) || [])[1] || ''
  const repo = [process.env.BUILD_REPO, process.env.GITHUB_REPOSITORY, fromRemote].find((x) => /^[\w.-]+\/[\w.-]+$/.test(x || '')) || ''
  const t = Date.parse(process.env.BUILD_TIME || '')
  return { sha: /^[0-9a-f]{40}$/.test(sha) ? sha : '', time: new Date(Number.isFinite(t) ? t : Date.now()).toISOString(), repo }
})()

function versionFilePlugin() {
  return {
    name: 'muslims-version-file',
    apply: 'build',
    generateBundle() {
      // build — appUpdate.js müqayisə edir; sha/time/repo — admin paneli (sağlamlıq)
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID, ...BUILD_INFO }) })
    },
  }
}

// Google Play tətbiqi (TWA): /.well-known/assetlinks.json — yalnız barmaq izi verilibsə (scripts/assetlinks.mjs)
function assetLinksPlugin() {
  return {
    name: 'muslims-assetlinks',
    apply: 'build',
    generateBundle() {
      const fingerprints = process.env.TWA_SHA256_FINGERPRINTS ?? loadEnv('production', process.cwd(), 'TWA_').TWA_SHA256_FINGERPRINTS
      const { packageId } = JSON.parse(fs.readFileSync(path.resolve('twa/twa-manifest.json'), 'utf8'))
      const source = buildAssetLinks({ packageId, fingerprints })
      if (source) this.emitFile({ type: 'asset', fileName: '.well-known/assetlinks.json', source })
    },
  }
}

const driveUpper = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase())
// Windows: proses "c:\…" qovluğunda başlayanda bəzi modul id-ləri "c:/…", bəziləri
// "C:/…" olur → eyni fayl iki modul (React, LangContext, push.js…) — sayt açılmır.
// Cari qovluq böyük disk hərfinə gətirilir (Linux/CI-ə təsiri yoxdur).
if (process.platform === 'win32' && /^[a-z]:/.test(process.cwd())) process.chdir(driveUpper(process.cwd()))

// Gizli admin ünvanı (src/seo/routes.js → __ADMIN_PATH__): mühit, yoxdursa .env.production* faylları
const ADMIN_PATH_BUILD = process.env.VITE_ADMIN_PATH || loadEnv('production', process.cwd(), 'VITE_ADMIN_PATH').VITE_ADMIN_PATH || ''

export default defineConfig({
  plugins: [uiDictPlugin(), react(), dailyPoolsPlugin(), hadithLangPlugin(), nawawiHomePlugin(), seoMetaPlugin(), uiDictPartsPlugin(), versionFilePlugin(), assetLinksPlugin(), entryClosurePlugin()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID), __ADMIN_PATH__: JSON.stringify(ADMIN_PATH_BUILD), __BUILD_INFO__: JSON.stringify(BUILD_INFO) },

  // Yalnız bir React nüsxəsi olsun deyə
  resolve: {
    dedupe: ['react', 'react-dom'],
    // Windows: cari qovluq "c:\…" (kiçik hərflə) olanda alias "c:/…/react", react-dom-un
    // öz require('react')-i isə "C:/…/react" olur → bundla React-ın İKİ nüsxəsi düşür
    // (2026-11-16: "Cannot read properties of null (reading 'useRef')"). Disk hərfi böyük.
    alias: {
      react: driveUpper(path.resolve('./node_modules/react')),
      'react-dom': driveUpper(path.resolve('./node_modules/react-dom')),
    },
  },

  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
    ],
  },

  build: {
    // PERFORMANS: .vite/manifest.json — scripts/prerender.mjs hər marşrutun HTML-inə
    // həmin səhifənin chunk-ı və CSS-i üçün preload yazmaq üçün oxuyur (bax orada).
    // Fayl nöqtəli qovluqdadır — nginx onu vermir (location ~ /\.).
    manifest: true,
    // Dinamik import-ların preload siyahısından həmişə yüklü olanlar çıxarılır (yuxarıda: entryClosurePlugin).
    // HTML-in öz modulepreload-larına (hostType 'html' — react, router) TOXUNULMUR.
    modulePreload: {
      resolveDependencies: (_file, deps, { hostType }) => (hostType === 'js' ? deps.filter((d) => !ALWAYS_LOADED.has(d)) : deps),
    },
    rollupOptions: {
      output: {
        // Vendor kitabxanalarini ayrica chunk-a cixar: bunlar nadir deyisir,
        // ona gore brauzer kesi deploy-dan deploy-a saxlanilir.
        manualChunks(id) {
          // Hədis dil modulları: sabit ad "hadiths-<dil>" (prerender preload-u tapır)
          if (id.startsWith('\0' + HADITH_PREFIX)) return 'hadiths-' + id.slice(1 + HADITH_PREFIX.length, -3)
          // Günün xatırlatmaları hovuzu — dil başına (oxunaqlı ad; "az-…js" i18n lüğəti ilə qarışmasın)
          if (id.startsWith('\0' + DAILY_POOLS_PREFIX)) return 'daily-pools-' + id.slice(1 + DAILY_POOLS_PREFIX.length, -3)
          if (id.startsWith('\0' + SEO_META_PREFIX)) return 'seo-meta-' + id.slice(1 + SEO_META_PREFIX.length, -3)
          if (!id.includes('node_modules')) return
          if (id.includes('react-router')) return 'router'
          if (id.includes('/react/') || id.includes('/react-dom/') ||
              id.includes('scheduler')) return 'react'
        },
      },
    },
    // Chunk-lar artiq bolundukden sonra xebardarliq hedd-i realdir
    chunkSizeWarningLimit: 700,
  },

  server: {
    port: 5173,
    strictPort: false,
    hmr: { overlay: true },
    // Məzmun, admin və push API-si eyni origin-də olmalıdır (admin cookie-si
    // __Host-mcc_admin SameSite=Strict-dir) — dev-də /api proksi ilə gedir.
    // Susmaya görə canlı server; lokal API üçün: VITE_DEV_API=http://localhost:3001
    proxy: {
      '/api': { target: process.env.VITE_DEV_API || 'https://muslims.cc', changeOrigin: true, secure: true },
    },
  },
})
