// Hədislərin ərəb mətni göstərilən Buxari / Müslim nömrəsində OLDUĞU KİMİ varmı (hadith-api ərəb nəşri, normallaşdırılmış
// alt sətir: hərəkələr, əlif / hə / ya formaları, durğu işarələri atılır — scripts/build-hadith-grades.mjs → norm ilə eyni).
//   • Ramazan seriyası (server/instagramRamadanSeries.js) — hər hədis MÜTLƏQ keçməlidir.
//   • Bütün hadiths.js (saytda göstərilənlər): keçməyənlər KNOWN siyahısındadır — sonrakı content-review üçün (2026-12-10:
//     788 nömrəli Buxari / Müslim istinadından 326-sı). Yeni uyğunsuzluq testi yıxır; düzəldilən id siyahıdan silinməlidir.
//   • Fəsil + nömrə istinadları ("Buxari, İman 3") burada yoxlanmır.
// Keş: node_modules/.cache/hadith-grades/ara-{bukhari,muslim}.json (scripts/build-hadith-grades.mjs yükləyir) — yoxdursa test buraxılır.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { HADITHS, TEXT_UNVERIFIED_IDS } from '../../src/data/hadiths.js'

const require = createRequire(import.meta.url)
const CACHE = path.resolve('node_modules/.cache/hadith-grades')
const have = ['bukhari', 'muslim'].every((b) => fs.existsSync(path.join(CACHE, `ara-${b}.json`)))

const norm = (s) => String(s || '').replace(/[\u064B-\u0670\u065F\u06D6-\u06ED\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim()

// 2026-12-10: mətni göstərilən nömrədə hərfi tapılmayan hədislər (dəyişdirilməyib — sonrakı yoxlama üçün)
const KNOWN = new Set([
  7, 34, 38, 40, 41, 43, 52, 58, 70, 71, 72, 73, 74, 77, 86, 88, 99, 103, 108, 113,
  117, 124, 125, 127, 128, 129, 131, 139, 140, 142, 144, 145, 146, 153, 154, 155, 157, 159, 161, 168,
  174, 178, 182, 184, 186, 196, 198, 203, 209, 213, 216, 218, 221, 234, 238, 247, 252, 257, 258, 267,
  268, 278, 282, 284, 289, 292, 300, 306, 307, 314, 318, 332, 333, 335, 344, 346, 347, 348, 351, 352,
  354, 361, 368, 369, 375, 377, 387, 391, 393, 399, 405, 407, 411, 415, 433, 436, 439, 440, 446, 460,
  463, 468, 480, 481, 485, 494, 502, 505, 511, 515, 529, 532, 536, 547, 549, 556, 560, 569, 570, 571,
  579, 588, 591, 592, 594, 600, 605, 614, 619, 623, 624, 627, 629, 631, 633, 635, 640, 645, 664, 675,
  683, 685, 686, 687, 688, 691, 697, 701, 703, 705, 707, 721, 727, 728, 732, 733, 736, 742, 745, 747,
  751, 754, 764, 766, 775, 776, 777, 784, 785, 789, 790, 791, 793, 795, 797, 804, 805, 807, 809, 811,
  812, 817, 819, 836, 838, 841, 847, 852, 861, 862, 867, 868, 870, 876, 882, 895, 897, 905, 914, 915,
  922, 923, 933, 940, 942, 945, 950, 954, 955, 957, 960, 963, 968, 974, 987, 988, 989, 992, 994, 1001,
  1003, 1007, 1011, 1026, 1029, 1030, 1031, 1035, 1038, 1041, 1042, 1045, 1046, 1047, 1053, 1061, 1065, 1072, 1076, 1079,
  1080, 1085, 1087, 1089, 1090, 1091, 1094, 1113, 1114, 1115, 1119, 1125, 1128, 1132, 1133, 1135, 1139, 1141, 1147, 1164,
  1165, 1166, 1170, 1171, 1175, 1176, 1195, 1198, 1201, 1204, 1206, 1208, 1214, 1229, 1235, 1241, 1255, 1257, 1259, 1270,
  1274, 1276, 1277, 1285, 1300, 1303, 1307, 1308, 1318, 1330, 1331, 1352, 1355, 1356, 1361, 1364, 1368, 1372, 1373, 1390,
  1391, 1393, 1397, 1399, 1400, 1402, 1420, 1422, 1429, 1430, 1433, 1439, 1443, 1448, 1453, 1454, 1460, 1462, 1465, 1469,
  1477, 1478, 1481, 1492, 1495, 1909,
])

function index() {
  const load = (b) => JSON.parse(fs.readFileSync(path.join(CACHE, `ara-${b}.json`), 'utf8')).hadiths
  const B = new Map(), M = new Map()
  for (const x of load('bukhari')) B.set(x.hadithnumber, `${B.get(x.hadithnumber) || ''} ${norm(x.text)}`)
  for (const x of load('muslim')) { const k = Math.floor(x.arabicnumber); M.set(k, `${M.get(k) || ''} ${norm(x.text)}`) }
  return { B, M }
}
const refsOf = (src) => [...String(src).matchAll(/(Buxari|Muslim|Müslim)\s+(\d+)\b/g)].map(([, b, n]) => ({ b: b === 'Buxari' ? 'B' : 'M', n: Number(n) }))
const verbatim = (I, h) => refsOf(h.source).some(({ b, n }) => (I[b].get(n) || '').includes(norm(h.ar)))

describe.skipIf(!have)('hədis mətni nömrədə hərfi (hadith-api keşi)', () => {
  const I = have ? index() : null
  const byId = new Map(HADITHS.az.map((h) => [h.id, h]))

  it('Ramazan seriyasının bütün hədisləri göstərilən nömrədə hərfi var', () => {
    const RS = require('../../server/instagramRamadanSeries.js')
    const ids = RS.allItems().filter((x) => x.kind === 'hadith').map((x) => x.id)
    expect(ids.length).toBeGreaterThan(5)
    for (const id of ids) {
      const h = byId.get(id)
      expect(h, `hadith ${id} saytda göstərilmir`).toBeTruthy()
      expect(refsOf(h.source).length, `${id} ${h.source}`).toBeGreaterThan(0)
      expect(verbatim(I, h), `${id} ${h.source}: ${h.ar}`).toBe(true)
    }
  })

  it('düzəldilmiş istinadlar (2026-12-10) tutuşur; gizlədilənlər saytda yoxdur', () => {
    for (const [id, src] of [[63, 'Buxari 7492'], [846, 'Buxari 6669'], [544, 'Muslim 1151'], [666, 'Buxari 7492'], [1337, 'Muslim 1155']]) {
      expect(byId.get(id).source).toBe(src)
      expect(verbatim(I, byId.get(id)), String(id)).toBe(true)
    }
    for (const id of [64, 236, 237, 451, 813, 1442]) {
      expect(TEXT_UNVERIFIED_IDS.has(id)).toBe(true)
      for (const l of ['az', 'en', 'ru', 'tr', 'ar']) expect(HADITHS[l].some((h) => h.id === id), `${l} ${id}`).toBe(false)
    }
    const daily = require('../../server/daily-hadith-data.js')
    for (const id of TEXT_UNVERIFIED_IDS) expect(daily.some((h) => h.id === id), `daily ${id}`).toBe(false)
  })

  it('bütün hadiths.js: yeni uyğunsuzluq yoxdur (köhnələri KNOWN-da, sonrakı yoxlama üçün)', () => {
    const fail = []
    let total = 0
    for (const h of HADITHS.az) {
      if (!refsOf(h.source).length) continue
      total++
      if (!verbatim(I, h)) fail.push(h.id)
    }
    expect(total).toBeGreaterThan(700)
    expect(fail.filter((id) => !KNOWN.has(id)), 'yeni uyğunsuzluq').toEqual([])
  })
})
