// ═══════════════════════════════════════════════════════
// Statik <body>: axtarışda ən çox soruşulan alət və bələdçi səhifələri (2026-12-26)
//
// NİYƏ: /prayerguide, /duas, /ramadan, /hijri-converter, /dhikr, /nawawi40, /history… HTML-ində yalnız bir
// cümlə var idi (məzmun JS ilə gəlirdi). Google-un 2026-12 əsas yenilənməsində (2–18 dekabr) bütün sayt
// üzrə göstərilmə ~2.5 dəfə düşdü; belə boş səhifələr saytın ümumi keyfiyyət qiymətini aşağı çəkir.
//
// QAYDA: burada YENİ dini mətn yoxdur — səhifənin öz məlumat faylları (React ilə eyni) statik yazılır.
// Hədisin tərcüməsi bu dildə yoxdursa — göstərilmir (sahibin qərarı, 2026-12-24); mənbə sətri
// «Tərcümə: HadeethEnc…» yazılmır (2026-12-26, bax /hadith-sources).
//
// makeGuideBodies(h) → { <açar>: (lang) => html }. h — seo-body.mjs-in ortaq köməkçiləri.
// ═══════════════════════════════════════════════════════
import { SEO_L } from '../src/data/guides/SeoLabels.js'
import { EVENTS as CAL_EVENTS } from '../src/data/guides/CalendarEvents.js'
import { CAT_LABELS } from '../src/data/guides/DuaCats.js'
import { DUAS_DATA } from '../src/data/duas.js'
import { DHIKRS, AFTER_PRAYER, AFTER_PRAYER_VIRTUE } from '../src/data/dhikr.js'
import { ACTIONS, PRAYERS, WUDU, WUDU_AFTER, WUDU_NOTE, ZIKR, buildSequence, refText } from '../src/data/prayerGuide.js'
import { PILLARS_TXT, PILLAR_GROUPS, RAKAT_TXT } from '../src/data/prayerPillars.js'
import { RAMADAN_GUIDE, RAMADAN_SOURCES } from '../src/data/ramadanGuide.js'
import { NAWAWI_40, NAWAWI_INTRO } from '../src/data/nawawi40.js'
import { HX, HAJJ_VIRTUES, HAJJ_DAYS, HAJJ_RITES, IHRAM_NOT, IHRAM_OK, HAJJ_TYPES } from '../src/data/guides/HajjGuideExtra.js'
import { HIFZ_GUIDE } from '../src/data/guides/HifzPage.js'
import { PROPHETS, EVENTS_SORTED } from '../src/data/islamicHistory.js'
import { LETTERS, LESSONS as ARABIC_LESSONS } from '../src/data/arabicCourse.js'
import { SOURCES as FATWA_SOURCES, TOPICS as FATWA_TOPICS, GRADES as FATWA_GRADES } from '../src/data/fatwaSources.js'
import { KIDS_DUAS, STORIES, IMAN_PILLARS, MANNERS } from '../src/data/pageGuides/KidsPage.js'
import { JAMAAT_VIRTUES, JUMUA_VIRTUES } from '../src/data/jamaatVirtues.js'
import { localizeSource } from '../src/utils/sourceNames.js'
import { HIJRI_MONTHS, HIJRI_MONTHS_AR, hijriToGregorian, gregorianToHijri, formatGregorian, formatHijri, weekdayName, addGDays } from '../src/utils/hijri.js'
import { fillYears } from '../src/seo/metaCore.js'
import { LANGS, EXTRA_LANGS } from '../src/seo/routes.js'

/** Başlıqdakı {Y} və {R} ilə eyni il (metaCore.fillYears) — cədvəl və <title> həmişə eyni ili göstərir. */
export const calendarYear = (now) => Number(fillYears('{Y}', now))
export const ramadanGYear = (now) => Number(fillYears('{R}', now))

/** Miladi ilə düşən hicri ay başlanğıcları: [{ hy, m (0–11), g }] */
export function monthStartsIn(gy) {
  const out = []
  const h0 = gregorianToHijri({ year: gy, month: 1, day: 1 })
  for (let hy = h0.year; hy <= h0.year + 2; hy++) for (let m = 1; m <= 12; m++) {
    const g = hijriToGregorian({ year: hy, month: m, day: 1 })
    if (g && g.year === gy) out.push({ hy, m: m - 1, g })
  }
  return out
}

/** Miladi ilə düşən mübarək günlər (ay başlanğıcları və ağ günlərsiz), tarix sırası ilə. */
export function eventsIn(gy) {
  const out = []
  const h0 = gregorianToHijri({ year: gy, month: 1, day: 1 })
  for (let hy = h0.year; hy <= h0.year + 2; hy++) for (const e of CAL_EVENTS) {
    if (e.bid || (e.type === 'month' && !(e.month === 0 && e.day === 1))) continue
    const g = hijriToGregorian({ year: hy, month: e.month + 1, day: e.day })
    if (g && g.year === gy) out.push({ e, hy, g })
  }
  const n = ({ g }) => g.month * 100 + g.day
  return out.sort((a, b) => n(a) - n(b))
}

/** Miladi ilin (ilk) Ramazanı: { hy, start, end, eid } */
export function ramadanOf(gy) {
  const h0 = gregorianToHijri({ year: gy, month: 1, day: 1 })
  for (let hy = h0.year; hy <= h0.year + 1; hy++) {
    const start = hijriToGregorian({ year: hy, month: 9, day: 1 })
    const eid = hijriToGregorian({ year: hy, month: 10, day: 1 })
    if (start?.year === gy && eid) return { hy, start, end: addGDays(eid, -1), eid }
  }
  return null
}

export function makeGuideBodies({ esc, shell, crumbs, facts, lessonBlock, pick, shortName, descFor, brandName, pathFor, cityList }) {
  const L = (k, lang) => pick(SEO_L[k], lang)
  const fmt = (s, y) => s.replaceAll('{Y}', y)
  const page = (key, lang, inner) => shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName(key, lang) }]) +
    `<header><h1>${esc(shortName(key, lang))}</h1><p class="seo-static__lead">${esc(descFor(key, lang))}</p></header>${inner}`)
  const h2 = (t) => (t ? `<h2>${esc(t)}</h2>` : '')
  const para = (t) => (t ? `<p>${esc(t)}</p>` : '')
  const arP = (t) => (t ? `<p class="ui-arabic" lang="ar" dir="rtl">${esc(t)}</p>` : '')
  const cite = (t) => (t ? `<cite>— ${esc(t)}</cite>` : '')
  const quote = (ar, lines, src) => `<blockquote class="seo-static__quote">${arP(ar)}${lines.filter(Boolean).map(para).join('')}${cite(src)}</blockquote>`
  const table = (head, rows) => `<table class="seo-static__table"><thead><tr>${head.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>` +
    `<tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`
  const sections = (list, lang) => list.map(s => `<section>${h2(pick(s.title, lang))}${(s.blocks || []).map(b => lessonBlock(b, lang)).join('')}</section>`).join('')
  // Əlavə dildə tarix və hicri ay adları brauzerin/Node-un öz lokalından (Intl) — lüğətdə ay adları yoxdur
  const loc = (lang) => ({ uz: 'uz-Cyrl-UZ', bs: 'bs-Latn-BA' })[lang] || String(EXTRA_LANGS[lang]?.locale || lang).replace('_', '-')
  const utc = (g) => new Date(Date.UTC(g.year, g.month - 1, g.day, 12))
  const intl = (g, lang, o) => new Intl.DateTimeFormat([loc(lang), 'en-GB'], { timeZone: 'UTC', ...o }).format(utc(g))
  const HIJRI = { calendar: 'islamic-umalqura', day: 'numeric', month: 'long', year: 'numeric' }
  const base = (lang) => LANGS.includes(lang)
  const hijriText = (h, g, lang) => (base(lang) ? formatHijri(h, lang) : intl(g, lang, HIJRI))
  const monthName = (m, g, lang) => (base(lang) ? pick(HIJRI_MONTHS, lang)[m] : intl(g, lang, { calendar: 'islamic-umalqura', month: 'long' }))
  const noAr = (lang, v) => (lang === 'ar' ? '' : v)

  // ── Namaz ──
  const zikr = (id, lang) => {
    const z = ZIKR[id]
    return z ? quote(z.ar, lang === 'ar' ? [] : [pick(z.tl, lang), pick(z.mean, lang)], '') : ''
  }
  const refs = (list, lang) => (list || []).map(r => refText(r, lang)).filter(Boolean).join(' · ')
  const step = (a, lang) => `<li><strong>${esc(pick(a.name, lang))}</strong> ${esc(pick(a.do, lang))}${a.note ? ` ${esc(pick(a.note, lang))}` : ''}` +
    `${(a.say || []).map(id => zikr(id, lang)).join('')}${refs(a.refs, lang) ? `<p>${cite(refs(a.refs, lang))}</p>` : ''}</li>`

  function prayerguide(lang) {
    const seen = new Set()
    const seq = [...buildSequence(2), ...buildSequence(4)].filter(s => !seen.has(s.id) && seen.add(s.id))
    return page('prayerguide', lang,
      `<section>${h2(L('rakats', lang))}${table([shortName('prayer', lang), pick(RAKAT_TXT.chart, lang)], PRAYERS.map(p => [pick(p.name, lang), String(p.rakats)]))}${para(pick(RAKAT_TXT.note, lang))}</section>` +
      `<section>${h2(L('wudu', lang))}<ol>${WUDU.map(w => step(w, lang)).join('')}</ol>${para(pick(WUDU_NOTE.text, lang))}<h3>${esc(L('after', lang))}</h3>${WUDU_AFTER.say.map(id => zikr(id, lang)).join('')}</section>` +
      `<section>${h2(L('steps', lang))}<ol>${seq.map(s => step(ACTIONS[s.id], lang)).join('')}</ol></section>` +
      `<section>${h2(pick(PILLARS_TXT.title, lang))}${para(pick(PILLARS_TXT.lead, lang))}${PILLAR_GROUPS.map(g =>
        `<h3>${esc(pick(g.name, lang))} (${g.count})</h3>${para(pick(g.rule, lang))}<ol>${g.items.map(i => `<li>${esc(pick(i, lang))}</li>`).join('')}</ol>`).join('')}<p>${esc(pick(PILLARS_TXT.source, lang))}</p></section>`)
  }

  // ── Dualar, zikrlər ──
  const trOf = (d, lang) => noAr(lang, d[lang] || d.en)
  function duas(lang) {
    const cats = Object.keys(CAT_LABELS).filter(c => c !== 'All')
    return page('duas', lang, cats.map(c => {
      const list = DUAS_DATA.filter(d => d.cat === c)
      return list.length ? `<section>${h2(pick(CAT_LABELS[c], lang))}${list.map(d => quote(d.ar, [noAr(lang, d.translit), trOf(d, lang)], localizeSource(d.source, lang))).join('')}</section>` : ''
    }).join(''))
  }
  function dhikr(lang) {
    return page('dhikr', lang,
      `<section>${h2(L('afterPrayer', lang))}${para(pick(AFTER_PRAYER_VIRTUE, lang))}${AFTER_PRAYER.map(d =>
        quote(d.arabic, [noAr(lang, `${d[lang] || d.en} — ${d.count}×`), noAr(lang, pick(d.meaning, lang))], localizeSource(d.source, lang))).join('')}</section>` +
      `<section>${h2(L('dhikrs', lang))}${DHIKRS.map(d => quote(d.arabic, [noAr(lang, d[lang] || d.en), pick(d.virtue, lang)], localizeSource(d.source, lang))).join('')}</section>`)
  }

  // ── Təqvim, Ramazan, çevirici ──
  const dateCell = (g, lang) => (base(lang) ? `${formatGregorian(g, lang)}, ${weekdayName(g, lang)}` : intl(g, lang, { calendar: 'gregory', dateStyle: 'full' }))
  /** /calendar-ın əvvəlinə: ayların başlanğıcı və mübarək günlər (guideBody qalanını yazır). */
  function calendarTables(lang, now) {
    const y = calendarYear(now)
    return `<section>${h2(fmt(L('eventsTitle', lang), y))}${table([L('day', lang), L('gregorian', lang), L('hijri', lang)],
      eventsIn(y).map(({ e, hy, g }) => [pick(e, lang), dateCell(g, lang), hijriText({ year: hy, month: e.month + 1, day: e.day }, g, lang)]))}</section>` +
      `<section>${h2(fmt(L('monthsTitle', lang), y))}${table([L('month', lang), L('gregorian', lang)],
        monthStartsIn(y).map(({ hy, m, g }) => [`${monthName(m, g, lang)} ${hy}`, dateCell(g, lang)]))}${para(L('umq', lang))}</section>`
  }
  function hijri(lang, now) {
    const y = calendarYear(now)
    const years = Array.from({ length: y - 1950 + 6 }, (_, i) => y + 5 - i)
    return page('hijri', lang,
      `<section>${h2(L('monthNames', lang))}<ol>${HIJRI_MONTHS_AR.map((ar, i) => `<li>${lang === 'ar' ? '' : `${esc(monthName(i, hijriToGregorian({ year: 1448, month: i + 1, day: 1 }), lang))} — `}<span class="ui-arabic" lang="ar" dir="rtl">${esc(ar)}</span></li>`).join('')}</ol></section>` +
      `<section>${h2(L('yearsTitle', lang))}${table([L('year', lang), L('hijri', lang)], years.map(g => { const d = { year: g, month: 1, day: 1 }; return [String(g), hijriText(gregorianToHijri(d), d, lang)] }))}${para(L('umq', lang))}</section>`)
  }
  function ramadan(lang, now) {
    const y = ramadanGYear(now)
    const r = ramadanOf(y)
    return page('ramadan', lang,
      (r ? `<section>${h2(fmt(L('ramWhen', lang), y))}${facts([[L('ramFirst', lang), dateCell(r.start, lang)], [L('ramLast', lang), dateCell(r.end, lang)], [L('eid', lang), dateCell(r.eid, lang)]])}${para(L('umq', lang))}</section>` : '') +
      `<section>${h2(L('cities', lang))}<ul class="seo-static__list">${cityList(lang)}</ul></section>` +
      sections(RAMADAN_GUIDE, lang) +
      `${h2(L('sources', lang))}<ul>${RAMADAN_SOURCES.map(s => `<li><a href="${esc(s.url)}" rel="noopener nofollow">${esc(pick(s.label, lang))}</a></li>`).join('')}</ul>`)
  }

  // ── Hədis: Nəvəvinin qırxı, camaat ──
  function nawawi40(lang) {
    const list = NAWAWI_40.filter(h => lang === 'ar' || h.text?.[lang])
    return page('nawawi40', lang, para(pick(NAWAWI_INTRO, lang)) + list.map(h =>
      `<section id="n${h.n}"><h2>${h.n}. ${esc(h.title?.[lang] || '')}</h2>${quote(h.ar, [noAr(lang, h.text?.[lang])], [pick(h.src, lang), h.grade?.[lang]].filter(Boolean).join(' '))}` +
      `${h.benefits?.[lang]?.length ? `<ul>${h.benefits[lang].map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</section>`).join(''))
  }
  const hadithQuote = (h, lang) => {
    const tr = h.text?.[lang] || h.mt?.[lang]
    return lang === 'ar' || tr ? quote(h.ar, [noAr(lang, tr)], localizeSource(h.source, lang)) : ''
  }
  const jamaat = (lang) => page('jamaat', lang, [...JAMAAT_VIRTUES, ...JUMUA_VIRTUES].map(h => hadithQuote(h, lang)).join(''))

  // ── Həcc, hifz, tarix, ərəb dili, fətva, uşaqlar ──
  function hajjguide(lang) {
    const kind = (k) => pick(HX[k], lang)
    return page('hajjguide', lang,
      `<section>${h2(pick(HX.daysTitle, lang))}${para(pick(HX.daysLead, lang))}<ol>${HAJJ_DAYS.map(d => `<li><strong>${esc(pick(d.when, lang))} — ${esc(pick(d.title, lang))}</strong> ${esc(pick(d.text, lang))}</li>`).join('')}</ol></section>` +
      `<section>${h2(pick(HX.ritesTitle, lang))}${para(pick(HX.ritesLead, lang))}<ul>${HAJJ_RITES.map(r => `<li>${esc(pick(r.name, lang))} — ${esc(pick(r.when, lang))}${kind(r.kind) ? ` (${esc(kind(r.kind))})` : ''}</li>`).join('')}</ul></section>` +
      `<section>${h2(pick(HX.typesTitle, lang))}${para(pick(HX.typesLead, lang))}${table(['typeCol', 'ihramCol', 'hadyCol'].map(k => pick(HX[k], lang)), HAJJ_TYPES.map(t => [pick(t.name, lang), pick(t.ihram, lang), pick(t.hady, lang)]))}</section>` +
      `<section>${h2(pick(HX.ihramTitle, lang))}${para(pick(HX.ihramLead, lang))}${[['notAllowed', IHRAM_NOT], ['allowed', IHRAM_OK]].map(([k, list]) => `<h3>${esc(pick(HX[k], lang))}</h3><ul>${list.map(x => `<li>${esc(pick(x, lang))}</li>`).join('')}</ul>`).join('')}</section>` +
      h2(pick(HX.virtueTitle, lang)) +
      HAJJ_VIRTUES.map(v => quote(v.ar, [noAr(lang, pick(v.text, lang))], pick(v.src, lang))).join(''))
  }
  function hifz(lang) {
    const m = HIFZ_GUIDE.method
    return page('hifz', lang, `${h2(pick(m.title, lang))}${para(pick(m.lead, lang))}<ol>${m.steps.map(s => `<li><strong>${esc(pick(s.title, lang))}</strong> ${esc(pick(s.text, lang))}</li>`).join('')}</ol>` +
      m.quotes.map(q => quote(q.ar, [noAr(lang, pick(q.text, lang))], pick(q.src, lang) || q.ref || '')).join(''))
  }
  function history(lang) {
    return page('history', lang,
      `<section>${h2(L('prophets', lang))}${PROPHETS.map(p => `<h3>${p.num}. ${esc(pick(p.name, lang))}${lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(p.arabic)}</span>`}</h3>${para(pick(p.desc, lang))}${para(pick(p.keyFact, lang))}`).join('')}</section>` +
      `<section>${h2(L('timeline', lang))}<ol>${EVENTS_SORTED.map(e => `<li><strong>${esc(pick(e.year, lang))} — ${esc(pick(e.title, lang))}</strong> ${esc(pick(e.desc, lang))}</li>`).join('')}</ol></section>`)
  }
  function arabic(lang) {
    return page('arabic', lang,
      `<ol>${ARABIC_LESSONS.map(x => `<li><strong>${esc(pick(x.title, lang))}</strong> — ${esc(pick(x.desc, lang))}</li>`).join('')}</ol>` +
      `<ul class="seo-static__list">${LETTERS.map(x => `<li><span class="ui-arabic" lang="ar" dir="rtl">${esc(x.ch)}</span> ${esc(pick(x.name, lang))} (${esc(x.tl)}) — <span class="ui-arabic" lang="ar" dir="rtl">${esc([x.forms.initial, x.forms.medial, x.forms.final].join(' · '))}</span></li>`).join('')}</ul>`)
  }
  function fatwa(lang) {
    return page('fatwa', lang,
      `<ul>${FATWA_SOURCES.map(s => `<li><a href="${esc(s.url)}" rel="noopener nofollow">${esc(pick(s.name, lang))}</a>${s.scholar ? ` — ${esc(pick(s.scholar, lang))}` : ''}${s.desc ? `. ${esc(pick(s.desc, lang))}` : ''}</li>`).join('')}</ul>` +
      `<p>${FATWA_TOPICS.map(t => esc(pick(t.label, lang))).join(' · ')}</p>` +
      `<dl class="seo-static__facts">${FATWA_GRADES.map(g => `<div><dt>${esc(pick(g.label, lang))}</dt><dd>${esc(pick(g.def, lang))}</dd></div>`).join('')}</dl>`)
  }
  function kids(lang) {
    const item = (x) => `<h3>${esc(pick(x.title, lang))}</h3>${para(pick(x.text, lang))}`
    return page('kids', lang, IMAN_PILLARS.map(item).join('') +
      STORIES.map(s => `<h2>${esc(pick(s.name, lang))}: ${esc(pick(s.title, lang))}</h2>${para(pick(s.text, lang))}${s.src ? `<p>${cite(pick(s.src, lang))}</p>` : ''}`).join('') +
      KIDS_DUAS.map(d => `<h3>${esc(pick(d.title, lang))}</h3>${quote(d.ar, [pick(d.text, lang)], pick(d.src, lang))}`).join('') +
      `<ul>${MANNERS.map(m => `<li>${esc(pick(m.text, lang))} — ${esc(pick(m.why, lang))} ${cite(pick(m.src, lang))}</li>`).join('')}</ul>`)
  }

  return { bodies: { prayerguide, duas, dhikr, hijri, ramadan, nawawi40, jamaat, hajjguide, hifz, history, arabic, fatwa, kids }, calendarTables }
}
