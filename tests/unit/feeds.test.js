// Atom axınları: "Yeniliklər" (scripts/feeds.mjs, build zamanı) + head keçidləri (src/seo/feeds.js)
import { describe, it, expect } from 'vitest'
import { buildWhatsNewAtom } from '../../scripts/feeds.mjs'
import { feedLinksFor, whatsNewFeedPath, announcementsFeedPath, FEED_LANGS } from '../../src/seo/feeds.js'
import { WHATS_NEW } from '../../src/data/whatsNew.js'

describe('feedLinksFor', () => {
  it('yalnız whatsnew və announcements; əlavə dil → en', () => {
    expect(feedLinksFor('home', 'az')).toEqual([])
    expect(feedLinksFor('whatsnew', 'ru')).toEqual([{ rel: 'alternate', type: 'application/atom+xml', title: 'Muslims.cc — Что нового', href: 'https://muslims.cc/feeds/whats-new-ru.xml' }])
    expect(feedLinksFor('announcements', 'de')[0].href).toBe('https://muslims.cc/api/feed/announcements.xml?lang=en')
    expect(whatsNewFeedPath('xx')).toBe('/feeds/whats-new-en.xml')
    expect(announcementsFeedPath('ar')).toBe('/api/feed/announcements.xml?lang=ar')
    for (const l of FEED_LANGS) expect(feedLinksFor('whatsnew', l)[0].title).toMatch(/^Muslims\.cc — /)
  })
})

describe('buildWhatsNewAtom', () => {
  it('real məlumat: etibarlı Atom, ən yeni birinci, ≤40, dil prefiksli keçidlər', () => {
    for (const l of FEED_LANGS) {
      const x = buildWhatsNewAtom(l)
      expect(x.startsWith('<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"')).toBe(true)
      expect(x).toContain(`xml:lang="${l}"`)
      expect(x).toContain(`href="https://muslims.cc/feeds/whats-new-${l}.xml"`)
      const n = (x.match(/<entry>/g) || []).length
      expect(n).toBeGreaterThan(0)
      expect(n).toBeLessThanOrEqual(40)
      const dates = [...x.matchAll(/<published>(\d{4}-\d{2}-\d{2})T/g)].map((m) => m[1])
      expect(dates).toEqual([...dates].sort().reverse())
      if (l !== 'az') expect(x).toMatch(new RegExp(`href="https://muslims\\.cc/${l}/`))
    }
    expect(WHATS_NEW.length).toBeGreaterThan(0)
  })
  it('qaçırma + idarə simvolları atılır; mətni olmayan / tarixi səhv sətir buraxılır', () => {
    const items = [
      { id: 'a', key: 'home', date: '2026-12-01' },
      { id: 'b', key: 'home', date: 'bad' },
      { id: 'c', key: 'home', date: '2026-12-02' },
    ]
    const texts = { a: { t: { en: 'A & <b>' }, d: { en: 'x\u0001y "q"' } }, b: { t: { en: 'B' }, d: { en: '' } } }
    const x = buildWhatsNewAtom('en', { items, texts })
    expect((x.match(/<entry>/g) || []).length).toBe(1)
    expect(x).toContain('<title>A &amp; &lt;b&gt;</title>')
    expect(x).toContain('<summary type="text">xy &quot;q&quot;</summary>')
    expect(x).toContain('<updated>2026-12-01T00:00:00Z</updated>')
  })
})
