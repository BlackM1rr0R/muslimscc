#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════
// Instagram avtoposteri — xidmət əmrləri (server/instagram.js, docs/INSTAGRAM.md)
//
//   Konteynerdə (serverdə, root):
//     cd /opt/muslimscc
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js status
//         — konfiqurasiya, növbəti yuva, son dərclər (token çap olunmur)
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js token-info
//         — hesab adı, IG_USER_ID uyğunluğu, 24 saatlıq dərc kvotası, token mənbəyi / bitmə tarixi (token çap olunmur)
//     TAG=$(cat .current_tag) docker compose exec -T api node scripts/instagram.js preview 0 --format story > card.jpg
//         — yuvanın kartı (JPEG stdout-a və ya --out faylına), caption stderr-ə. Dərc ETMİR, bazaya yazmır.
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js check-glyphs [--render]
//         — bütün hovuzların ərəb mətni (99 ayə — alquran.cloud, 99 ad, dualar, hədislər): şriftdə olmayan simvol / yetim
//           hərəkə (◌) varsa siyahı; həmin elementlər dərcdə avtomatik atlanır. Əvvəlcə fontconfig yoxlaması (hər ailə
//           adı ayrı üzə düşürmü). --render — hər elementin kartı da çəkilir (yavaş). Bazaya toxunmur.
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js carousel-preview --date 2026-11-27 --dir /tmp/car
//         — həftəlik karuselin kartları (üz, elementlər, bağlanış) qovluğa, caption + alt_text-lər stdout-a. Dərc ETMİR.
//     TAG=$(cat .current_tag) docker compose exec -T api node scripts/instagram.js ramadan-preview [--date YYYY-MM-DD] > story.jpg
//         — Ramazan geri sayımı story-si (yalnız Ramazana 90 … 1 gün qalan günlər). Dərc ETMİR, bazaya yazmır.
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js ramadan-series-preview --year 1448 --dir /tmp/rs [--lang az] [--no-render]
//         — Ramazan seriyasının (IG_RAMADAN_SERIES) BÜTÜN günləri: tarix, gün, element, mənbə, caption stdout-a; kartlar qovluğa
//           (<tarix>-rseries-feed.jpg). Dərc ETMİR, bazaya yazmır. Lokal: node server/scripts/instagram.js ramadan-series-preview …
//     TAG=$(cat .current_tag) docker compose exec api node scripts/instagram.js publish-now --slot 1 --yes
//         — bu günün 1-ci yuvasını İNDİ dərc et (gündə yuva başına bir dəfə; IG_ENABLED=1 lazımdır)
//
//   Lokal önizləmə (şəbəkə: yalnız ayə üçün alquran.cloud):
//     node server/scripts/instagram.js preview 1 --format feed --lang az --date 2026-11-25 --out card.jpg
//
// DB yolu: env DB_PATH (susmaya görə /data/muslims.db — server.js ilə eyni). preview bazaya toxunmur (yaddaşdakı baza).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { createInstagram, LANGS } = require('../instagram')

const USAGE = 'İstifadə:\n' +
  '  node scripts/instagram.js status\n' +
  '  node scripts/instagram.js token-info\n' +
  '  node scripts/instagram.js preview <yuva 0-5> [--format feed|story] [--lang az|en|ru|tr|ar] [--date YYYY-MM-DD] [--out fayl.jpg]\n' +
  '  node scripts/instagram.js carousel-preview [--date YYYY-MM-DD] --dir <qovluq>\n' +
  '  node scripts/instagram.js ramadan-preview [--date YYYY-MM-DD] [--lang az|en|ru|tr|ar] [--out fayl.jpg]\n' +
  '  node scripts/instagram.js ramadan-series-preview [--year <hicri il>] [--dir <qovluq>] [--lang az|en|ru|tr|ar] [--no-render]\n' +
  '  node scripts/instagram.js publish-now --slot <0-5> --yes\n' +
  '  node scripts/instagram.js check-glyphs [--render]'

function parse(argv) {
  const o = { _: [], flags: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--yes') o.flags.add('yes')
    else if (a === '--render') o.flags.add('render')
    else if (a === '--no-render') o.flags.add('no-render')
    else if (/^--(format|lang|date|out|slot|dir|year)$/.test(a)) o[a.slice(2)] = argv[++i]
    else if (a.startsWith('--')) throw new Error(`Naməlum seçim: ${a}`)
    else o._.push(a)
  }
  return o
}

const iso = (t) => (t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '—')

function openDb(memory) {
  if (memory) {
    const { DatabaseSync } = require('node:sqlite')
    return new DatabaseSync(':memory:')
  }
  return require('../db').openDb(process.env.DB_PATH || '/data/muslims.db')
}

async function main() {
  let o
  try { o = parse(process.argv.slice(2)) } catch (e) { console.error(e.message + '\n' + USAGE); return 2 }
  const cmd = o._[0]
  if (!['status', 'token-info', 'preview', 'carousel-preview', 'ramadan-preview', 'ramadan-series-preview', 'publish-now', 'check-glyphs'].includes(cmd)) { console.error(USAGE); return 2 }
  if (cmd === 'check-glyphs') return checkGlyphs(o.flags.has('render'))
  const memory = cmd === 'preview' || cmd === 'carousel-preview' || cmd === 'ramadan-preview' || cmd === 'ramadan-series-preview'
  const db = openDb(memory)
  const ig = createInstagram({ db, env: process.env, publicOrigin: process.env.PUBLIC_ORIGIN || 'https://muslims.cc' })
  try {
    if (cmd === 'status') {
      const s = ig.status()
      console.log(`Vəziyyət: ${s.enabled ? 'AÇIQ' : `sönülü (${s.reason})`} · dil ${s.lang} · story ${s.stories ? 'bəli' : 'xeyr'} · ${s.host} · ${s.timezone}`)
      console.log(`Yuvalar: ${s.slots.map((x, i) => `${i}) ${x.time} ${x.kind}`).join('  ')}`)
      if (s.next) console.log(`Növbəti: ${s.next.date} ${s.next.time} (${s.next.kind})`)
      if (s.token) console.log(`Token: ${s.token.source}${s.token.refreshedAt ? ` · yenilənib ${iso(s.token.refreshedAt)}` : ''}${s.token.expiresAt ? ` · bitir ${iso(s.token.expiresAt)}` : ''}`)
      if (s.carousel) console.log(`Karusel: ${s.carousel.enabled ? 'açıq' : 'sönülü (IG_CAROUSEL=1)'} · həftə günü ${s.carousel.day} ${s.carousel.time}${s.carousel.next ? ` · növbəti ${s.carousel.next.date} (${s.carousel.next.theme})` : ''}`)
      if (s.ramadan) {
        const r = s.ramadan
        const st = r.active ? `aktiv · Ramazana ${r.daysLeft} gün (${r.start}) · addım: ${r.step ? r.step.kind : '?'}`
          : r.phase === 'early' ? `gözləyir · yol ${r.opensOn} açılır` : r.phase === 'ramadan' ? `Ramazandadır (${r.day}-ci gün) — sönülü` : 'məlumat yoxdur'
        console.log(`Ramazan story-si: ${r.enabled ? `açıq ${r.time}` : 'sönülü (IG_RAMADAN=0)'} · ${st}${r.post ? ` · bu gün: ${r.post.status}` : ''}`)
      }
      if (s.growth) console.log(`alt_text: ${s.growth.altText ? 'bəli' : 'xeyr'} · məkan (IG_LOCATION_ID): ${s.growth.location ? 'bəli' : 'xeyr'} · heşteq ≤ ${s.growth.hashtagsMax}`)
      if (s.insights) console.log(`Insights: ${s.insights.enabled ? (s.insights.state || 'hələ yığılmayıb') : 'sönülü'}${s.insights.checkedAt ? ` · ${iso(s.insights.checkedAt)}` : ''}${s.insights.byKind.length ? ` · ${s.insights.byKind.map((r) => `${r.kind}/${r.format}: reach ${r.reach}, saved ${r.saved}, shares ${r.shares} (${r.posts})`).join('; ')}` : ''}`)
      console.log('Son dərclər:')
      if (!s.posts.length) console.log('  (yoxdur)')
      for (const p of s.posts) console.log(`  ${p.day} ${p.slot} ${p.format.padEnd(5)} ${p.kind.padEnd(6)} ${String(p.status).padEnd(9)} ${p.item || ''} ${p.ig_media_id || ''}${p.error ? ` — ${p.error}` : ''}`)
      return 0
    }
    if (cmd === 'token-info') {
      const t = await ig.tokenInfo()
      if (t.error && !t.host) { console.error(`Sönülüdür: ${t.error}`); return 1 }
      console.log(`Host: ${t.host} ${t.version} · token: ${t.source}${t.refreshedAt ? ` (yenilənib ${iso(t.refreshedAt)})` : ''}${t.expiresAt ? ` · bitir ${iso(t.expiresAt)}` : ''}`)
      if (t.error) { console.error(`Xəta: ${t.error}`); return 1 }
      console.log(`Hesab: @${t.username || '?'}${t.accountType ? ` (${t.accountType})` : ''} · IG_USER_ID uyğundur: ${t.userIdMatches ? 'bəli' : 'XEYR'}`)
      if (t.quota) console.log(`24 saatlıq dərc kvotası: ${t.quota.usage}${t.quota.total ? ` / ${t.quota.total}` : ''}`)
      return 0
    }
    if (cmd === 'preview') {
      const slot = Number(o._[1])
      const format = o.format || 'feed'
      if (!Number.isInteger(slot) || slot < 0 || slot > 5 || !['feed', 'story'].includes(format)) { console.error(USAGE); return 2 }
      if (o.lang && !LANGS.includes(o.lang)) { console.error(USAGE); return 2 }
      if (o.date && !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) { console.error(USAGE); return 2 }
      const p = await ig.preview(slot, { format, date: o.date || null, lang: o.lang || undefined })
      if (!p) { console.error('Sığan element tapılmadı'); return 1 }
      if (o.out) fs.writeFileSync(o.out, p.jpeg)
      else if (process.stdout.isTTY) { console.error('JPEG terminala yazılmır — --out fayl.jpg və ya "> fayl.jpg"'); return 2 } else process.stdout.write(p.jpeg)
      console.error(`${p.kind} · ${p.item} · ${p.jpeg.length} bayt${o.out ? ` → ${o.out}` : ''}\n--- caption ---\n${p.caption}`)
      return 0
    }
    if (cmd === 'carousel-preview') {
      if (!o.dir || (o.date && !/^\d{4}-\d{2}-\d{2}$/.test(o.date))) { console.error(USAGE); return 2 }
      const date = o.date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date())
      const p = await ig.prepareCarousel(date)
      if (!p) { console.error('Karusel üçün kifayət qədər sığan element tapılmadı'); return 1 }
      fs.mkdirSync(o.dir, { recursive: true })
      p.cards.forEach((buf, i) => fs.writeFileSync(path.join(o.dir, `carousel-${i}.jpg`), buf))
      console.log(`${date} · mövzu: ${p.theme} · ${p.items.length} element · ${p.cards.length} kart → ${o.dir}`)
      console.log(`--- caption ---\n${p.caption}\n--- alt_text ---\n${p.alts.map((a, i) => `${i}: ${a}`).join('\n')}`)
      return 0
    }
    if (cmd === 'ramadan-preview') {
      if ((o.date && !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) || (o.lang && !LANGS.includes(o.lang))) { console.error(USAGE); return 2 }
      const date = o.date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date())
      const p = await ig.prepareRamadan(date, o.lang ? { lang: o.lang } : {})
      if (!p) { console.error(`${date}: Ramazan story-si yoxdur (yol yalnız Ramazana 90 … 1 gün qalanda aktivdir)`); return 1 }
      if (o.out) fs.writeFileSync(o.out, p.jpeg)
      else if (process.stdout.isTTY) { console.error('JPEG terminala yazılmır — --out fayl.jpg və ya "> fayl.jpg"'); return 2 } else process.stdout.write(p.jpeg)
      console.error(`${date} · ${p.content.key} · ${p.content.headline} · ${p.content.stepTitle} · ${p.jpeg.length} bayt${o.out ? ` → ${o.out}` : ''}`)
      return 0
    }
    if (cmd === 'ramadan-series-preview') return seriesPreview(ig, o)
    if (cmd === 'publish-now') {
      const slot = Number(o.slot)
      if (!Number.isInteger(slot) || !o.flags.has('yes')) { console.error('Təsdiq lazımdır: --slot <N> --yes'); return 2 }
      const r = await ig.publishNow(slot)
      if (r.error) { console.error(`Dərc olunmadı: ${r.error}`); return 1 }
      for (const [f, v] of Object.entries(r.results)) console.log(`${f}: ${v}`)
      return Object.values(r.results).every((v) => v !== 'failed') ? 0 : 1
    }
  } finally {
    try { db.close() } catch { /* */ }
  }
  return 0
}

/** Ramazan seriyasının bütün günləri (dry-run): plan + seçilən element + caption; kartlar --dir qovluğuna. Dərc etmir. */
async function seriesPreview(ig, o) {
  const RS = require('../instagramRamadanSeries')
  if ((o.lang && !LANGS.includes(o.lang)) || (o.year && !/^\d{4}$/.test(o.year))) { console.error(USAGE); return 2 }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date())
  const year = o.year ? Number(o.year) : (RS.DATA.years.find((y) => y.e >= today) || {}).y
  const plan = RS.seriesPlan(year)
  if (!plan.length) { console.error(`Hicri il ${o.year || '?'} məlumat faylında yoxdur`); return 1 }
  const render = !o.flags.has('no-render') && o.dir
  if (render) fs.mkdirSync(o.dir, { recursive: true })
  console.log(`Ramazan ${year}: ${plan[0].start} … ${plan[0].end} (${plan[0].days} gün; Ümmül-Qura hesabı — gözlənilən, hilalın görülməsinə bağlıdır) · ${plan.length} post`)
  let bad = 0
  for (const d of plan) {
    const p = await ig.prepareRamadanSeries(d.date, o.lang ? { lang: o.lang } : {})
    if (!p) { bad++; console.log(`\n=== ${d.date} ${d.phase} ${d.n} · ${RS.itemKey(d.item)} — SIĞAN ELEMENT YOXDUR`); continue }
    if (render) fs.writeFileSync(path.join(o.dir, `${d.date}-rseries-feed.jpg`), p.jpeg)
    console.log(`\n=== ${d.date} · ${p.content.title} · ${p.key} · ${p.content.key}${p.primary ? '' : ` (ehtiyat; plan: ${RS.itemKey(d.item)})`} · ${p.content.ref}`)
    console.log(p.caption)
  }
  console.log(`\n${plan.length - bad}/${plan.length} gün hazırdır${render ? ` → ${o.dir}` : ''}`)
  return bad ? 1 : 0
}

/** Bütün hovuzların ərəb mətni şriftlə düzgün çəkilə bilərmi (instagramCard.contentIssues). */
async function checkGlyphs(withRender) {
  const card = require('../instagramCard')
  const dailyAyah = require('../daily-ayah')
  const LIST = require('../daily-hadith-data')
  const DATA = require('../instagram-data')
  const ig = require('../instagram')
  const self = await card.fontSelfTest()
  console.log(`fontconfig: ${self.ok ? 'OK — hər ailə ayrı üzdür' : 'XƏTA'} ${JSON.stringify(self.distinct)}`)
  const items = []
  for (const n of DATA.names) items.push(ig.nameContent('az', n, ''))
  for (const d of DATA.duas) items.push(ig.duaContent('az', d, ''))
  for (const h of LIST) items.push(ig.hadithContent('az', h, ''))
  let fetchFail = 0
  for (const ref of dailyAyah.AYAH_REFS) {
    const pick = { ...dailyAyah.parseRef(ref), ref }
    const parts = []
    for (let a = pick.a; a <= pick.to; a++) {
      try {
        const r = await fetch(dailyAyah.ayahApiUrl(pick.s, a), { signal: AbortSignal.timeout(15000) })
        parts.push(r.ok ? dailyAyah.parseAyahResponse(await r.json(), pick.s, a) : null)
      } catch { parts.push(null) }
    }
    const data = dailyAyah.mergeAyahParts(parts)
    if (!data) { fetchFail++; console.log(`  ayah:${ref} — alquran.cloud cavab vermədi (yoxlanmadı)`); continue }
    items.push(ig.ayahContent('az', pick, data, ''))
  }
  const bad = []
  let rendered = 0, unfit = 0
  for (const c of items.filter(Boolean)) {
    const issues = card.contentIssues(c)
    if (issues.length) { bad.push(c.key); console.log(`  ATLANIR ${c.key}: ${issues.join(', ')}`); continue }
    if (withRender) {
      const ok = await card.renderCard(c, { format: 'story', lang: 'az' })
      rendered++
      if (!ok) unfit++
    }
  }
  console.log(`Yoxlandı: ${items.filter(Boolean).length} element · atlanan: ${bad.length}${fetchFail ? ` · yoxlanmayan ayə: ${fetchFail}` : ''}` +
    (withRender ? ` · çəkildi: ${rendered} (story-yə sığmayan: ${unfit})` : ''))
  return self.ok && !fetchFail ? 0 : 1
}

main().then((code) => process.exit(code), (e) => { console.error('Xəta:', e && e.message); process.exit(1) })
