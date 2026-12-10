// ═══════════════════════════════════════════════════════════════════════
// Tərcümə təklifinin yoxlanması — ORTAQ qaydalar
//   server/i18nSuggest.js (POST + admin düzəlişi), scripts/apply-i18n-suggestions.mjs (createRequire ilə).
//   Brauzer surəti: src/utils/i18nCheck.js (ESM; API image-i yalnız server/-dən qurulur, Vite CJS oxumur) —
//   tests/unit/i18n-check-parity.test.js iki surətin eyni nəticə verdiyini yoxlayır. Dəyişsəniz — İKİSİNİ də.
//
// Lüğət mətnləri hüquqi səhifələrdə (LegalDocument.jsx) işarələmə kimi oxunur: **qalın**, [mətn](href),
// {toContact} → link hədəfi. Ona görə təklif açarın QURULUŞUNU dəyişə bilməz:
//   • yer tutucular ({0}, {toContact} …) — eyni çoxluq;
//   • "](href)" hissələri — hərfi eyni (href dəyişmir); açarda yoxdursa "[…](" ümumiyyətlə olmaz;
//   • "**" sayı eyni; HTML/entity yox; açarda keçid yoxdursa keçid yox (NFKC formada yoxlanır);
//   • ﷺ və ərəb hissəsi itmir; görünməz/idarə simvolları atılır (ZWJ/ZWNJ/LRM/RLM qalır).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const MAX_TEXT = 2000
// Təklif olunmayan açarlar: təsdiq sözü hər dildə hərfi qalır (docs/TEAM.md)
const FROZEN = new Set(['DELETE'])
// İdarə simvolları, yumşaq defis, görünməz boşluq/birləşdiricilər, bidi ləğvetmə/izolyasiya, BOM, interlinear, TAG simvolları.
// QALIR: U+200C ZWNJ, U+200D ZWJ (fars, hind yazıları), U+200E/200F LRM/RLM.
const CTRL_RE = /[\u0000-\u001F\u007F-\u009F­᠎​‪-‮⁠-⁤⁦-⁩﻿￹-￻\u{E0000}-\u{E007F}]/gu
const HTML_RE = /<\s*[a-z/!?]|&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]{1,9});/i
const LINK_RE = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|ru|io|xyz|top|info|biz|me|ly)\b/i
const ARABIC_RE = /[؀-ۿﭐ-﷿ﹰ-﻿]+/
const MD_OPEN_RE = /\[[^\]]*\]\(/

const chars = (s) => [...s].length
const sorted = (a) => [...a].sort().join('\u0001')
const placeholders = (s) => sorted(String(s).match(/\{\w+\}/g) || [])
const mdHrefs = (s) => sorted(String(s).match(/\]\([^)\s]*\)/g) || [])
const boldCount = (s) => (String(s).match(/\*\*/g) || []).length
const hasLink = (s) => LINK_RE.test(String(s).normalize('NFKC'))
const firstArabic = (s) => (String(s).match(ARABIC_RE) || [''])[0]

/** Açar ümumiyyətlə təklif oluna bilərmi (DELETE, dil kodu, yalnız yer tutucu — yox) */
function keyAllowed(k) {
  if (typeof k !== 'string' || !k || FROZEN.has(k)) return false
  if (/^[a-z]{2,3}(-[A-Za-z]{2,4})*$/.test(k)) return false
  return Boolean(k.replace(/\{[^}]*\}/g, '').replace(/[\s/·:.,–-]/g, ''))
}

/** Mətnin normallaşdırılması (yoxlamadan əvvəl) */
function cleanText(v) {
  return String(v).normalize('NFC').replace(/[\r\n\t]+/g, ' ').replace(CTRL_RE, '').replace(/ {2,}/g, ' ').trim()
}

/**
 * Açar (ingiliscə) + təklif → { text } | { error }.
 * Kodlar: bad_text, too_long, html, link, markup, placeholders, arabic.
 */
function checkText(key, v) {
  if (typeof key !== 'string' || typeof v !== 'string') return { error: 'bad_text' }
  const s = cleanText(v)
  if (!s || !/[\p{L}\p{N}]/u.test(s)) return { error: 'bad_text' }
  if (chars(s) > Math.min(MAX_TEXT, Math.max(200, chars(key) * 4))) return { error: 'too_long' }
  if (HTML_RE.test(s) || HTML_RE.test(s.normalize('NFKC'))) return { error: 'html' }
  if (hasLink(s) && !hasLink(key)) return { error: 'link' }
  if (mdHrefs(s) !== mdHrefs(key) || boldCount(s) !== boldCount(key)) return { error: 'markup' }
  if (MD_OPEN_RE.test(s) && !MD_OPEN_RE.test(key)) return { error: 'markup' }
  if (placeholders(s) !== placeholders(key)) return { error: 'placeholders' }
  if (key.includes('ﷺ') && !s.includes('ﷺ')) return { error: 'arabic' }
  const ar = firstArabic(key)
  if (ar && !s.includes(ar.slice(0, 4))) return { error: 'arabic' }
  // Açarın başındakı / sonundakı boşluq birləşdirmə üçündür (" No open reports.") — saxlanır
  return { text: /^\s*/.exec(key)[0] + s + /\s*$/.exec(key)[0] }
}

/** İki mətnin quruluş fərqi (admin nişanı): ['links' | 'bold' | 'placeholders'] */
function structureDiff(a, b) {
  const out = []
  if (mdHrefs(a) !== mdHrefs(b) || hasLink(a) !== hasLink(b)) out.push('links')
  if (boldCount(a) !== boldCount(b)) out.push('bold')
  if (placeholders(a) !== placeholders(b)) out.push('placeholders')
  return out
}

module.exports = { checkText, cleanText, keyAllowed, structureDiff, MAX_TEXT }
