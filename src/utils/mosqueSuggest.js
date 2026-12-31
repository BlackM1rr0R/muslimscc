// ═══════════════════════════════════════════════════════
// Məscid təklifi — saf köməkçilər (components/mosque/SuggestMosque, pages/MosqueFinderPage)
//   mergeSuggested(osm, items, lat, lon) — təsdiqlənmiş təklifləri axtarış nəticəsinə qoşur (yalnız brauzerdə:
//                                          istifadəçinin yeri bizim serverə getmir)
//   streetQuery(q, lat, lng)             — Overpass: xəritənin mərkəzinə yaxın küçə
//   nearMosqueQuery(lat, lng)            — Overpass: nöqtənin yanında artıq xəritədə olan məscid
// tests/unit/mosque-suggest-client.test.js
// ═══════════════════════════════════════════════════════
import { haversine } from './osmQuery'

export const SEARCH_KM = 10
export const SAME_M = 75          // server/mosqueSuggest.js → DUP_M
export const MIN_ZOOM = 16        // bundan uzaq zumda nöqtə dəqiq deyil — göndərilmir

/** OSM nəticəsi + təsdiqlənmiş təkliflər: 10 km içində, OSM məscidinin 75 m-liyində təkrarlanmır, məsafə sırası ilə */
export function mergeSuggested(osm, items, lat, lon) {
  const extra = []
  for (const s of Array.isArray(items) ? items : []) {
    if (!s || !Number.isFinite(s.lat) || !Number.isFinite(s.lng)) continue
    const distance = haversine(lat, lon, s.lat, s.lng)
    if (distance > SEARCH_KM) continue
    if (osm.some((m) => haversine(m.lat, m.lon, s.lat, s.lng) * 1000 <= SAME_M)) continue
    extra.push({ id: `s${s.id}`, name: s.name, lat: s.lat, lon: s.lng, distance, suggested: true, address: s.address || '', notes: s.notes || '' })
  }
  return extra.length ? [...osm, ...extra].sort((a, b) => a.distance - b.distance) : osm
}

/** İstifadəçi mətni → Overpass regex-i: hərf / rəqəm / boşluqdan başqa hər simvol "." olur (dırnaq və qaçış yeridilə bilməz) */
export const overpassText = (q) => String(q || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')

const num = (v) => Number(v).toFixed(5)
export function streetQuery(q, lat, lng) {
  const s = overpassText(q)
  if (s.replace(/[. ]/g, '').length < 3) return ''
  return `[out:json][timeout:15];way["highway"]["name"~"${s}",i](around:15000,${num(lat)},${num(lng)});out tags center 20;`
}
export const nearMosqueQuery = (lat, lng) =>
  `[out:json][timeout:10];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${SAME_M},${num(lat)},${num(lng)});out tags center 3;`

/** Küçə bir neçə hissədən (way) ibarətdir — eyni ad bir dəfə */
export function streetResults(data, limit = 6) {
  const seen = new Set(), out = []
  for (const el of data?.elements || []) {
    const name = el.tags?.name, lat = el.center?.lat ?? el.lat, lng = el.center?.lon ?? el.lon
    if (!name || seen.has(name) || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
    seen.add(name)
    out.push({ id: `w${el.id}`, name, lat, lng })
    if (out.length >= limit) break
  }
  return out
}
