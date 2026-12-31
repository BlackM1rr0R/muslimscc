// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri — ortaq sabitlər (yüngül: səhifənin özü və build skripti də işlədir)
// Relyef faylları: scripts/build-seerah-maps.mjs → public/images/seerah-map/, public/data/seerah-map/
// ═══════════════════════════════════════════════════════
export const SEERAH_MAP_IDS = ['badr', 'uhud', 'khandaq']
// Relyefi verən film xəritəsi (scripts/film/maps/<id>.js)
export const FILM_OF = { badr: 'l3-123', uhud: 'l3-121', khandaq: 'l33-9' }
// Hündürlük cədvəli: 3600×2250 dünya vahidi üçün 181×113 nöqtə (addım 20)
export const GRID = { nx: 181, ny: 113 }
export const HMIN = -0.2, HMAX = 1.6
export const reliefUrl = (id) => `/images/seerah-map/${id}.webp`
export const thumbUrl = (id) => `/images/seerah-map/${id}-sm.webp`
export const heightUrl = (id) => `/data/seerah-map/${id}-h.json`
