#!/usr/bin/env node
// /haram-scale — Məscidül-Haramın, Kəbənin və Mətafın konturu OpenStreetMap-dən (ODbL).
// Bir dəfə işlədilir: node scripts/build-haram-outline.mjs [--save cavab.json | --from cavab.json]
//   → src/data/haramOutline.json (əl ilə dəyişmə).
// Overpass API-dən (overpass-api.de) relation/way həndəsəsi alınır, xarici halqa yolların uclarından
// birləşdirilir, Douglas–Peucker ilə sadələşdirilir (dözümlülük metrlə), sahə yerli müstəvidə hesablanır.
// Kontur əl ilə çəkilmir: OSM-də dəyişiklik olsa, skripti yenidən işlət.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ringAreaM2, toLocalMetres, simplifyRing } from '../src/utils/haramScale.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'src/data/haramOutline.json')
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']

// OSM obyektləri (2026-12-23 yoxlanılıb):
//   relation 11321727 — المسجد الحرام, amenity=place_of_worship; 3 xarici halqa (əsas bina + şimaldakı genişlənmələr), açıq meydanlar daxil deyil
//   relation 12792656 — المطاف (Mətaf), place=square; xarici halqası way 925374566
//   way 103914569     — الكعبة (Kəbə), building=religious
const SRC = [
  { key: 'haram', type: 'relation', id: 11321727, tol: 1.5 },
  { key: 'mataf', type: 'relation', id: 12792656, tol: 0.5 },
  { key: 'kaaba', type: 'way', id: 103914569, tol: 0 },
]

const query = `[out:json][timeout:90];(${SRC.map(s => `${s.type}(${s.id});`).join('')});out geom meta;`
// Server doludursa (502/504) eksponensial gözləmə ilə təkrar; --from <fayl> — əvvəl saxlanmış cavab
let json = null
const fromIdx = process.argv.indexOf('--from')
if (fromIdx > 0) json = JSON.parse(fs.readFileSync(process.argv[fromIdx + 1], 'utf8'))
const saveIdx = process.argv.indexOf('--save')
for (let attempt = 0, wait = 5000; !json && attempt < 6; attempt++, wait *= 2) {
  const url = ENDPOINTS[attempt % ENDPOINTS.length]
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'muslimscc-build/1.0' },
    body: 'data=' + encodeURIComponent(query),
  }).catch(() => null)
  const text = res?.ok ? await res.text() : ''
  try { json = JSON.parse(text); break } catch { /* aşağıda təkrar */ }
  console.error(`Overpass cavab vermədi (${url}, ${res?.status}); ${wait / 1000} s sonra təkrar`)
  await new Promise(r => setTimeout(r, wait))
}
if (!json) process.exit(1)
if (saveIdx > 0) fs.writeFileSync(process.argv[saveIdx + 1], JSON.stringify(json))
const byId = new Map(json.elements.map(e => [`${e.type}/${e.id}`, e]))

const key = (p) => `${p.lat.toFixed(7)},${p.lon.toFixed(7)}`
// Yol parçalarını uclarından birləşdirib qapalı halqalar düzəlt
function stitch(ways) {
  const rest = ways.map(w => w.slice())
  const rings = []
  while (rest.length) {
    let ring = rest.shift()
    let guard = 0
    while (key(ring[0]) !== key(ring[ring.length - 1]) && guard++ < 10000) {
      const end = key(ring[ring.length - 1])
      const i = rest.findIndex(w => key(w[0]) === end || key(w[w.length - 1]) === end)
      if (i < 0) throw new Error('halqa bağlanmır')
      let w = rest.splice(i, 1)[0]
      if (key(w[0]) !== end) w = w.slice().reverse()
      ring = ring.concat(w.slice(1))
    }
    rings.push(ring)
  }
  return rings
}

const out = {
  source: {
    note: 'Contours from OpenStreetMap, fetched via the Overpass API and simplified (Douglas–Peucker). Do not edit by hand: run node scripts/build-haram-outline.mjs.',
    attribution: '© OpenStreetMap contributors',
    licence: 'ODbL 1.0 — https://opendatacommons.org/licenses/odbl/1-0/',
    copyright: 'https://www.openstreetmap.org/copyright',
    fetched: new Date().toISOString().slice(0, 10),
    osmBase: json.osm3s?.timestamp_osm_base || null,
    elements: [],
  },
  ref: null,
  shapes: {},
}

for (const s of SRC) {
  const el = byId.get(`${s.type}/${s.id}`)
  if (!el) throw new Error(`${s.type}/${s.id} tapılmadı`)
  // Multipolygon: BÜTÜN xarici halqalar saxlanılır (Məscidül-Haram OSM-də 3 ayrı bina hissəsidir).
  // Daxili halqalar (Mətafın içindəki Kəbə, Hicr) çıxılmır — Mətaf burada həyətin xarici konturudur.
  const rings = s.type === 'way' ? [el.geometry]
    : stitch(el.members.filter(m => m.type === 'way' && m.role === 'outer').map(m => m.geometry))
  out.source.elements.push({ key: s.key, type: s.type, id: s.id, version: el.version, timestamp: el.timestamp, name: el.tags?.name, nameEn: el.tags?.['name:en'], url: `https://www.openstreetmap.org/${s.type}/${s.id}` })
  out.shapes[s.key] = { ll: rings.map(r => r.map(p => [p.lon, p.lat])), tol: s.tol }
}

// İstinad nöqtəsi — Kəbə konturunun orta nöqtəsi (bütün formalar ondan metrlə)
const kr = out.shapes.kaaba.ll[0].slice(0, -1)
const ref = [kr.reduce((a, p) => a + p[0], 0) / kr.length, kr.reduce((a, p) => a + p[1], 0) / kr.length]
out.ref = { lon: +ref[0].toFixed(7), lat: +ref[1].toFixed(7) }

for (const s of SRC) {
  const sh = out.shapes[s.key]
  const ringsM = sh.ll.map(r => toLocalMetres(r, out.ref))
  ringsM.sort((a, b) => Math.abs(ringAreaM2(b)) - Math.abs(ringAreaM2(a)))
  const simp = ringsM.map(r => (sh.tol ? simplifyRing(r, sh.tol) : r))
  out.shapes[s.key] = {
    // Halqalar: [şərq, şimal] metrlə, istinad nöqtəsindən; qapalı deyil (son = ilk nöqtə təkrarlanmır)
    rings: simp.map(r => r.slice(0, -1).map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])),
    // Sahə sadələşdirmədən ƏVVƏLKİ (OSM-dəki tam) konturdan
    areaM2: Math.round(ringsM.reduce((a, r) => a + Math.abs(ringAreaM2(r)), 0)),
    points: { raw: ringsM.reduce((a, r) => a + r.length - 1, 0), simplified: simp.reduce((a, r) => a + r.length - 1, 0) },
    toleranceM: sh.tol,
  }
}

fs.writeFileSync(OUT, JSON.stringify(out) + '\n')
console.log(`haramOutline.json: ${fs.statSync(OUT).size} bayt`, Object.fromEntries(Object.entries(out.shapes).map(([k, v]) => [k, `${v.areaM2} m², ${v.rings.length} halqa, ${v.points.simplified} nöqtə`])))
