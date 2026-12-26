'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Animasiyalı filmlər (scripts/film) — sosial şəbəkələrin YEGANƏ məzmunu (sahibin qərarı, 2026-12-26: "əvvəlkiləri yox").
// Film öz günündə (day, Asia/Baku) bir dəfə paylaşılır: .github/workflows/film.yml hazır MP4-ü "films" buraxılışından götürüb
// ci-gate.sh "ig-reel" ilə <gün>-reel.mp4 kimi yazır; Instagram və YouTube avtomatik, TikTok — panelin "Əl ilə paylaş" bölməsi.
// Köhnə gündəlik postlara qayıtmaq: api.env-də və repo dəyişənlərində SOCIAL_FILMS_ONLY=0.
// Caption-dakı ayə tərcüməsi və təfsir cümləsi filmin öz mətnidir (test: tests/unit/films-social.test.js).
// ═══════════════════════════════════════════════════════════════════════
const FILMS = [
  {
    id: 'badr', day: '2026-12-26', ref: '3:123', asset: 'badr-short-en.mp4', coverMs: 34000,
    title: 'The Battle of Badr',
    verse: 'And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.',
    tafsir: 'This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies.',
    link: '/en/seerah', tags: ['#Islam', '#Quran', '#Seerah', '#Badr', '#IslamicHistory'],
  },
]
const DAY_RE = /^20\d\d-\d\d-\d\d$/

const isOn = (env = {}) => env.SOCIAL_FILMS_ONLY === '1'
const byRef = (ref) => FILMS.find((f) => f.ref === ref) || null
const forDay = (day) => FILMS.find((f) => f.day === day) || null
/** Bu günə qədər çıxmış filmlər, yenidən köhnəyə. */
const until = (day) => (DAY_RE.test(String(day || '')) ? FILMS.filter((f) => f.day <= day).sort((a, b) => (a.day < b.day ? 1 : -1)) : [])

function caption(film, origin = 'https://muslims.cc') {
  return [
    `${film.title} — Quran ${film.ref}`,
    `“${film.verse}”`,
    `“${film.tafsir}”\n— Tafsir Ibn Kathir (Abridged), ${film.ref}`,
    'Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy\nNarration: synthetic voice',
    `Read more: ${origin}${film.link}`,
    film.tags.join(' '),
  ].join('\n\n')
}

module.exports = { FILMS, isOn, byRef, forDay, until, caption }
