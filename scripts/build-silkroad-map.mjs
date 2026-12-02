#!/usr/bin/env node
// /silk-road — sxematik sahil xətti: world-atlas land-110m (Natural Earth, ictimai mülkiyyət) → kiçik SVG yolu.
// node scripts/build-silkroad-map.mjs → src/components/silkroad/silkMap.gen.js (əl ilə dəyişmə).
// Proyeksiya silkData.js-dəki proj ilə eynidir (bərabər məsafəli, standart paralel 36°).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { geoPath, geoTransform, geoClipRectangle } from 'd3-geo'
import { feature } from 'topojson-client'
import { MAP } from '../src/components/silkroad/silkGeo.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const topo = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/world-atlas/land-110m.json'), 'utf8'))
const land = feature(topo, topo.objects.land)
const proj = geoTransform({ point(x, y) { this.stream.point((x - MAP.lon0) * MAP.kx, (MAP.lat1 - y) * MAP.ky) } })
const clip = geoClipRectangle(-4, -4, MAP.w + 4, MAP.h + 4)
const stream = { stream: (s) => proj.stream(clip(s)) }
const d = geoPath(stream).digits(1)(land)
const out = `// AVTOMATİK YARADILIB: node scripts/build-silkroad-map.mjs (əl ilə dəyişmə). Mənbə: world-atlas land-110m (Natural Earth).\nexport const SILK_LAND = '${d}'\n`
fs.writeFileSync(path.join(ROOT, 'src/components/silkroad/silkMap.gen.js'), out)
console.log(`silkMap.gen.js: ${out.length} bayt`)
