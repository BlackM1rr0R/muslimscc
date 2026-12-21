// ═══════════════════════════════════════════════════════
// Əlavə dillərin interfeys lüğətinin (src/i18n/<dil>.json) ilk render üçün kiçik hissələri (2026-12-20)
//
// NƏ: lüğət ~15 000 yazıdır (fr ~1.8 MB xam / ~650 KB gzip) və main.jsx İLK RENDER-DƏN ƏVVƏL onu
// gözləyirdi — əlavə dildə yavaş mobil şəbəkədə səhifə saniyələrlə boş qalırdı. İndi ilk render yalnız:
//   • "shell" — main.jsx-dən (statik + dinamik import) çatılan, src/pages/-dan KƏNAR modulların yazıları
//     (başlıq, menyu, footer, dok, axtarış, bildirişlər…);
//   • açılan səhifənin hissəsi — həmin səhifə modulundan çatılan modulların (başqa səhifələrə keçmədən)
//     yazıları, shell-dəkilər çıxılmaqla.
// Bütöv lüğət ilk render-dən sonra boş vaxtda gəlir (src/i18n/load.js → applyUiDictBoot); o gələnə qədər
// başqa səhifəyə keçid onu gözləyir (src/i18n/UiDictGate.jsx). Hissələr build-də /assets/ui-<dil>-*.json
// kimi yazılır (vite.config.js → uiDictPartsPlugin), prerender HTML-ə preload yazır (scripts/prerender.mjs).
//
// Yazılar scripts/extract-ui-strings.mjs-in qaydası ilə toplanır (stringsInSource) — lüğətin özü də
// ondan qurulur. Import qrafı mənbədən oxunur (espree): statik import/export … from və sabit
// sətirli import('…'). Lüğətdə olmayan yazı hissəyə düşmür.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { stringsInSource } from './extract-ui-strings.mjs'

const require = createRequire(import.meta.url)
const espree = require('espree')

const PAGE_DIR_RE = /[\\/]src[\\/]pages[\\/]/

/** Mənbə faylı → { imports: [spec], strings: [yazı] } (yaddaşda). */
function fileInfo(cache, file) {
  if (cache.has(file)) return cache.get(file)
  let info = { imports: [], strings: [] }
  try {
    const src = fs.readFileSync(file, 'utf8')
    const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } })
    const imports = []
    for (const n of ast.body) {
      if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) imports.push(n.source.value)
    }
    const walk = (n) => {
      if (!n || typeof n !== 'object') return
      if (n.type === 'ImportExpression' && n.source?.type === 'Literal' && typeof n.source.value === 'string') imports.push(n.source.value)
      for (const k of Object.keys(n)) {
        const v = n[k]
        if (Array.isArray(v)) v.forEach(walk)
        else if (v && typeof v.type === 'string') walk(v)
      }
    }
    walk(ast)
    info = { imports, strings: stringsInSource(src, ast) }
  } catch { /* oxunmayan / parse olunmayan fayl — yazısız, importsuz */ }
  cache.set(file, info)
  return info
}

const RESOLVED = new Map() // "<qovluq>|<spec>" → fayl | null (Windows-da fs çağırışları bahalıdır)
function resolveSpec(root, from, spec) {
  if (typeof spec !== 'string' || !(spec.startsWith('.') || spec.startsWith('/src/'))) return null
  const key = `${spec.startsWith('/src/') ? root : path.dirname(from)}|${spec}`
  if (RESOLVED.has(key)) return RESOLVED.get(key)
  const base = spec.startsWith('/src/') ? path.join(root, spec) : path.resolve(path.dirname(from), spec)
  let hit = null
  for (const c of [base, `${base}.js`, `${base}.jsx`, path.join(base, 'index.js'), path.join(base, 'index.jsx')]) {
    if (/\.jsx?$/.test(c) && fs.existsSync(c) && fs.statSync(c).isFile()) { hit = c; break }
  }
  RESOLVED.set(key, hit)
  return hit
}

/** entry-dən çatılan .js/.jsx faylları (statik + dinamik import); stop(f) — həmin fayla girmə. */
function reach(root, cache, entry, stop) {
  const seen = new Set()
  const stack = [entry]
  while (stack.length) {
    const f = stack.pop()
    if (seen.has(f) || (f !== entry && stop(f))) continue
    seen.add(f)
    const info = fileInfo(cache, f)
    if (!info.deps) info.deps = info.imports.map((s) => resolveSpec(root, f, s)).filter(Boolean)
    for (const r of info.deps) stack.push(r)
  }
  return seen
}

/** App.jsx: səhifə açarı → səhifə modulunun adı (QuranPage) — scripts/prerender.mjs → pageModules() ilə eyni qayda. */
export function pageModuleNames(root) {
  const src = fs.readFileSync(path.join(root, 'src', 'App.jsx'), 'utf8')
  const lazyMap = {}
  for (const m of src.matchAll(/const\s+(\w+)\s*=\s*lazy(?:Page)?\(\s*\(\)\s*=>\s*import\(\s*['"]\.\/pages\/(\w+)['"]/g)) lazyMap[m[1]] = m[2]
  const byKey = {}
  for (const m of src.matchAll(/case\s+'(\w+)':\s*return\s*<(\w+)/g)) if (lazyMap[m[2]]) byKey[m[1]] = lazyMap[m[2]]
  return byKey
}

/**
 * Bölgü planı: { shell: Set<yazı>, pages: { <Modul>: Set<yazı> } } — səhifə hissəsində shell yazıları yoxdur.
 * modules — yalnız bu səhifə modulları üçün hissə (məs. indekslənən səhifələr).
 */
export function dictPlan(root, modules) {
  const cache = new Map()
  const isPage = (f) => PAGE_DIR_RE.test(f)
  const shellFiles = reach(root, cache, path.join(root, 'src', 'main.jsx'), isPage)
  const shell = new Set()
  for (const f of shellFiles) for (const s of fileInfo(cache, f).strings) shell.add(s)
  const pages = {}
  for (const mod of modules) {
    const entry = path.join(root, 'src', 'pages', `${mod}.jsx`)
    if (!fs.existsSync(entry)) continue
    const set = new Set()
    for (const f of reach(root, cache, entry, isPage)) {
      if (shellFiles.has(f)) continue
      for (const s of fileInfo(cache, f).strings) if (!shell.has(s)) set.add(s)
    }
    pages[mod] = set
  }
  return { shell, pages }
}

/** Lüğətin plan üzrə hissələri: { shell: {…}, pages: { <Modul>: {…} } } (yalnız lüğətdə olan açarlar). */
export function splitDict(dict, plan) {
  const pick = (set) => {
    const o = {}
    for (const k of set) if (typeof dict[k] === 'string' && dict[k]) o[k] = dict[k]
    return o
  }
  const pages = {}
  for (const [mod, set] of Object.entries(plan.pages)) pages[mod] = pick(set)
  return { shell: pick(plan.shell), pages }
}
