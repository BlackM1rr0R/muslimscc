// Quru sahəsi (world-atlas land-110m, saytın öz statik faylı) — bir dəfə yüklənir, AdhanWave və AdhanGlobe ortaq işlədir
import { feature } from 'topojson-client'
import landUrl from 'world-atlas/land-110m.json?url'

let landCache = null
export const loadLand = () => (landCache ||= fetch(landUrl).then(r => r.json()).then(t => feature(t, t.objects.land)).catch((e) => { landCache = null; throw e }))
