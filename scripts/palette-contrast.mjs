#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Rəng palitralarının kontrast cədvəli (WCAG 2.1 AA)
//
//   node scripts/palette-contrast.mjs   — cədvəli çap et; AA-dan aşağı cüt varsa exit 1
//
// Tokenlər CSS-in özündən oxunur (ikinci mənbə yoxdur): globals.css (:root + qaranlıq),
// AccessibilityWidget.css (sepiya), palettes.css (palitralar + OLED). var(--x) istinadları
// həll olunur. Yoxlanan cütlər — mətn tokenləri səthlərdə (≥ 4.5), brend/vurğu mətni (≥ 4.5),
// düymə fonunda mətn (≥ 4.5), bəzək vurğusu (≥ 3, qeyri-mətn).
// tests/unit/palette.test.js eyni cədvəli yoxlayır.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

export const PALETTE_IDS = ['iznik', 'andalus', 'samarkand', 'nightgold']

/** CSS-dəki bütün `selector { … }` bloklarından xüsusi xassələr: [{ sel, props }] (iç-içə bloklar atlanır) */
function blocks(css) {
  const out = []
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const props = {}
    for (const p of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props[p[1]] = p[2].trim()
    out.push({ sel: m[1].split(';').pop().trim(), props })
  }
  return out
}
const pick = (list, sel) => Object.assign({}, ...list.filter((b) => b.sel === sel).map((b) => b.props))

export function loadThemes() {
  const g = blocks(read('src/styles/globals.css'))
  const a = blocks(read('src/styles/AccessibilityWidget.css'))
  const p = blocks(read('src/styles/palettes.css'))
  const root = pick(g, ':root')
  const dark = { ...root, ...pick(g, '[data-theme="dark"]') }
  const oled = pick(p, 'html[data-theme="dark"][data-oled]')
  const themes = {
    light: root,
    dark,
    sepia: { ...root, ...pick(a, 'html[data-theme="sepia"]') },
    'dark+oled': { ...dark, ...oled },
  }
  for (const id of PALETTE_IDS) {
    const lp = pick(p, `html[data-palette="${id}"]:not([data-theme="dark"]):not([data-theme="sepia"])`)
    const dp = pick(p, `html[data-theme="dark"][data-palette="${id}"]`)
    if (!Object.keys(lp).length || !Object.keys(dp).length) throw new Error(`palettes.css: "${id}" blokları tapılmadı`)
    themes[`${id}`] = { ...root, ...lp }
    themes[`${id}+dark`] = { ...dark, ...dp }
    themes[`${id}+dark+oled`] = { ...dark, ...dp, ...oled }
  }
  return themes
}

/** var(--x) zəncirini həll et → #rrggbb (rəng deyilsə null) */
export function resolve(vars, name, depth = 0) {
  let v = vars[name]
  if (v == null || depth > 10) return null
  const ref = /^var\((--[\w-]+)(?:\s*,[^)]*)?\)$/.exec(v)
  if (ref) return resolve(vars, ref[1], depth + 1)
  v = v.toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(v)) v = '#' + [...v.slice(1)].map((c) => c + c).join('')
  return /^#[0-9a-f]{6}$/.test(v) ? v : null
}

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
export function luminance(hex) {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// [ön plan, fon, minimum]
const TEXT = ['--text-strong', '--text-body', '--text-secondary', '--text-tertiary']
const SURF = ['--surface-0', '--surface-1', '--surface-2', '--surface-raised']
export const PAIRS = [
  ...TEXT.flatMap((t) => SURF.map((s) => [t, s, 4.5])),
  ['--text-secondary', '--surface-3', 4.5],
  ['--brand', '--surface-0', 4.5], ['--brand', '--surface-1', 4.5], ['--brand', '--surface-2', 4.5],
  ['--brand-hover', '--surface-1', 4.5],
  ['--on-brand', '--brand', 4.5], ['--on-brand', '--brand-hover', 4.5],
  ['--accent-text', '--surface-0', 4.5], ['--accent-text', '--surface-1', 4.5], ['--accent-text', '--surface-2', 4.5],
  ['--on-accent', '--accent-fill', 4.5],
  ['--accent', '--surface-0', 3], ['--accent', '--surface-1', 3],
  ['--text-on-inverse', '--surface-inverse', 4.5],
]

/** → [{ theme, fg, bg, ratio, min, ok }] */
export function contrastTable(themes = loadThemes()) {
  const rows = []
  for (const [theme, vars] of Object.entries(themes)) {
    for (const [fg, bg, min] of PAIRS) {
      const a = resolve(vars, fg), b = resolve(vars, bg)
      if (!a || !b) { rows.push({ theme, fg, bg, ratio: 0, min, ok: false, missing: true }); continue }
      const ratio = contrast(a, b)
      rows.push({ theme, fg, bg, ratio: Math.round(ratio * 100) / 100, min, ok: ratio >= min })
    }
  }
  return rows
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = contrastTable()
  const byTheme = {}
  for (const r of rows) (byTheme[r.theme] ||= []).push(r)
  for (const [t, list] of Object.entries(byTheme)) {
    const worst = list.reduce((w, r) => (r.ratio / r.min < w.ratio / w.min ? r : w))
    console.log(`${t.padEnd(22)} min ${worst.ratio.toFixed(2)}:1 (${worst.fg} / ${worst.bg})`)
  }
  const bad = rows.filter((r) => !r.ok)
  if (bad.length) {
    console.error('\n✗ AA-dan aşağı:')
    for (const r of bad) console.error(`  ${r.theme}: ${r.fg} / ${r.bg} = ${r.missing ? 'tapılmadı' : r.ratio + ':1'} (< ${r.min})`)
    process.exit(1)
  }
  console.log(`\n✓ ${rows.length} cüt, hamısı WCAG AA`)
}
