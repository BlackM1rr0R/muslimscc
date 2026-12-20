// ═══════════════════════════════════════════════════════
// "Yeniliklər" Atom axını — build zamanı (prerender.mjs çağırır) dist/feeds/whats-new-<dil>.xml, 5 əsas dil.
// Mənbə: src/data/whatsNew.js (tarix, marşrut) + src/components/whatsnew/whatsNewText.js (başlıq, bir cümlə).
// Dini mətn YOXDUR — yalnız funksiyaların təsviri. Ən yeni 40 sətir. Keçidlər dil prefiksi ilə (pathFor).
// Elanların axını serverdədir (server/content.js → /api/feed/announcements.xml) — admin onları canlı dəyişir.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { SITE, pathFor } from '../src/seo/routes.js'
import { WHATS_NEW } from '../src/data/whatsNew.js'
import { WHATS_NEW_TEXT } from '../src/components/whatsnew/whatsNewText.js'
import { FEED_LANGS, feedLinksFor, whatsNewFeedPath } from '../src/seo/feeds.js'

const MAX_ENTRIES = 40

const xmlEsc = (s) => String(s)
  // XML 1.0-da icazəsiz idarə simvolları atılır
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))

const pick = (o, lang) => (o && typeof o === 'object' ? (o[lang] || o.en || '') : '')

/** Bir dil üçün Atom XML (saf funksiya; tests/unit/feeds.test.js) */
export function buildWhatsNewAtom(lang, { items = WHATS_NEW, texts = WHATS_NEW_TEXT } = {}) {
  const l = FEED_LANGS.includes(lang) ? lang : 'en'
  const page = SITE + pathFor('whatsnew', l)
  const title = feedLinksFor('whatsnew', l)[0].title
  const rows = items
    .filter((x) => x && texts[x.id] && /^\d{4}-\d{2}-\d{2}$/.test(x.date))
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, MAX_ENTRIES)
  const updated = rows.length ? `${rows[0].date}T00:00:00Z` : '2026-01-01T00:00:00Z'
  const entry = (x) => {
    const t = texts[x.id]
    const href = SITE + pathFor(x.key, l)
    return [
      '  <entry>',
      // id dildən asılı deyil (eyni yenilik) + dil etiketi — oxuyucu təkrarı tanısın
      `    <id>${xmlEsc(`${SITE}/whats-new#${x.id}`)}</id>`,
      `    <title>${xmlEsc(pick(t.t, l))}</title>`,
      `    <link rel="alternate" type="text/html" href="${xmlEsc(href)}"/>`,
      `    <published>${x.date}T00:00:00Z</published>`,
      `    <updated>${x.date}T00:00:00Z</updated>`,
      `    <summary type="text">${xmlEsc(pick(t.d, l))}</summary>`,
      '  </entry>',
    ].join('\n')
  }
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${l}">`,
    `  <id>${xmlEsc(page)}</id>`,
    `  <title>${xmlEsc(title)}</title>`,
    `  <link rel="self" type="application/atom+xml" href="${xmlEsc(SITE + whatsNewFeedPath(l))}"/>`,
    `  <link rel="alternate" type="text/html" href="${xmlEsc(page)}"/>`,
    `  <updated>${updated}</updated>`,
    '  <author><name>Muslims.cc</name></author>',
    ...rows.map(entry),
    '</feed>',
    '',
  ].join('\n')
}

/** dist/feeds/whats-new-<dil>.xml (5 fayl) */
export function writeWhatsNewFeeds(dist) {
  const dir = path.join(dist, 'feeds')
  fs.mkdirSync(dir, { recursive: true })
  for (const l of FEED_LANGS) fs.writeFileSync(path.join(dist, whatsNewFeedPath(l)), buildWhatsNewAtom(l), 'utf8')
  return FEED_LANGS.length
}
