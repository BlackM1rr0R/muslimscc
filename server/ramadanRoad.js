// "Ramazana 30 gün" — /road-to-ramadan yolunun gündəlik xatırlatması (saf köməkçilər, şəbəkə və sirr yoxdur)
//
// • Susmaya görə SÖNÜLÜ: yalnız abunəlikdə prefs.road === true olanlara (server/server.js → prayerTick).
// • Gündə ən çoxu BİR bildiriş: şəhərin yerli saatı ilə 10:00-da (09:00 — Cümə, 20:00 — oruc/tutulma xatırlatması).
// • Yalnız Ramazandan 30 … 1 gün əvvəl; qalan bütün günlərdə roadForDay null qaytarır.
// • Məzmun səhifədəki ilə eynidir: instagram-ramadan-data.js (Ümmül-Qura tarixləri + 90 günlük yolun addımları,
//   scripts/build-instagram-data.mjs yaradır). Bildirişdə yalnız "Ramazana N gün qaldı" və addımın ADI var —
//   ayə, hədis, dua və ya hökm mətni YOXDUR.
// tests/unit/server-ramadan-road.test.js
'use strict'

const { LANGS } = require('./prayer-utils')
const RDATA = require('./instagram-ramadan-data')

const ROAD_HHMM = '10:00'
const STAGE_DAYS = 30
const DAY_MS = 864e5

/** Abunəlikdəki seçim: yalnız açıq-aydın true olanda göndərilir. */
const normRoad = (v) => v === true
const isDueNow = (hhmm) => hhmm === ROAD_HHMM

/** 'YYYY-MM-DD' (server.js → nowIn().dateKey) → { year, daysLeft, kind } | null (30 günlük mərhələdən kənar) */
function roadForDay(dateKey) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || '')) ? Date.parse(`${dateKey}T00:00:00Z`) : NaN
  if (!Number.isFinite(day)) return null
  const y = RDATA.years.find((x) => x.s > dateKey)
  if (!y) return null
  const daysLeft = Math.round((Date.parse(`${y.s}T00:00:00Z`) - day) / DAY_MS)
  if (daysLeft < 1 || daysLeft > STAGE_DAYS) return null
  // plan[0] — Ramazana 90 gün qalmış, sonuncu — 1 gün
  const kind = RDATA.kinds[y.plan[RDATA.roadDays - daysLeft]]
  return kind && RDATA.steps[kind] ? { year: y.y, daysLeft, kind } : null
}

/** deliver üçün mesaj | null */
function buildRoadMessage(lang, road, dateKey, icons = {}) {
  if (!road) return null
  const L = LANGS.includes(lang) ? lang : 'az'
  const title = RDATA.daysLeft[L][road.daysLeft - 1]
  const step = RDATA.steps[road.kind] && RDATA.steps[road.kind].title[L]
  if (!title || !step) return null
  const tag = `ramadan-road-${dateKey}`
  const url = `${L === 'az' ? '' : `/${L}`}/road-to-ramadan`
  return {
    notification: { title, body: `${RDATA.labels[L].today}: ${step}` },
    data: { kind: 'reminder', reminder: 'road', date: dateKey, tag, url },
    webpush: { headers: { TTL: '28800' }, notification: { ...icons, tag }, link: url },   // 8 saat: axşama çatmırsa mənasızdır
  }
}

module.exports = { ROAD_HHMM, STAGE_DAYS, normRoad, isDueNow, roadForDay, buildRoadMessage }
