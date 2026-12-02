// ═══════════════════════════════════════════════════════
// /makkah-then-now — «Məkkə: o zaman və indi» — şəkillər (atribusiya), mənbələr və nişanlar.
// Şəkillər: scripts/fetch-makkah-photos.mjs (Wikimedia Commons, lisenziya səhifədə yoxlanıb) → public/images/places/.
// • 1889: «Bilder aus Mekka» (Leiden, Brill, 1889), III lövhə. Commons: «Public domain»; Konqres Kitabxanasının
//   nüsxəsinin səhifəsində «No known restrictions on publication» və foto əs-Seyid Əbdülğəffara aid edilir (K. Sui).
//   Nəşr edən K. Snouk Hürqronye 1936-da vəfat edib. Tanınan üz yoxdur.
// • 2012: saytda olan «masjid-al-haram» gecə fotosu (Wurzelgnohm, CC0, 28.02.2012) — data/imageCredits.js; ayrıca fayl yoxdur,
//   kadr CSS ilə kəsilir (NOW_CROP). Yuxarıdan görünüş; insanlar uzaqda, seçilmir.
// • İki kadr EYNİ nöqtədən çəkilməyib: kəsim elədir ki, Kəbə hər ikisində eyni yerdədir (FOCUS).
// Yaşıl günbəz və qəbir şəkli YOXDUR.
// ═══════════════════════════════════════════════════════
import { MTN_CREDITS } from './mtnCredits.gen.js'
import { IMAGE_CREDITS } from '../../data/imageCredits.js'

export const MTN_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Mescid-i Harâm', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mescid-i-haram' },
  loc: { label: 'Wikimedia Commons / Library of Congress — Zweite Ansicht der Stadt Mekka (Plate III)', lang: 'de', url: 'https://commons.wikimedia.org/wiki/File:Zweite_Ansicht_der_Stadt_Mekka_%C3%BCber_die_nordwestliche_(rechts)_und_die_s%C3%BCdwestliche_Seite_(links)_der_Moschee_hinaus_LCCN2012648181.jpg' },
  wSnouck: { label: 'Wikipedia — Christiaan Snouck Hurgronje', lang: 'en', url: 'https://en.wikipedia.org/wiki/Christiaan_Snouck_Hurgronje' },
  wSadiq: { label: 'Wikipedia — Muhammad Sadiq (photographer)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Muhammad_Sadiq_(photographer)' },
  wHaram: { label: 'Wikipedia — Masjid al-Haram', lang: 'en', url: 'https://en.wikipedia.org/wiki/Masjid_al-Haram' },
}
export const srcList = (ids) => ids.map(id => MTN_SRC[id]).filter(Boolean)

export const MTN_PHOTOS = {
  then: { ...MTN_CREDITS['makkah-1889'] },
  now: { ...IMAGE_CREDITS['masjid-al-haram'], year: '2012' },
}
export const imgUrl = (key, w) => `/images/places/${key}-${w}.webp`

// 2012 fotosunun (1600×1067) 4:3 kəsimi: sol, üst, en (px) — Kəbə (846, 691) FOCUS nöqtəsinə düşür
export const NOW_KAABA = [846, 691]
export const NOW_CROP = { left: 476, top: 223, width: 1120 }
export const nowStyle = () => ({
  width: `${(1600 / NOW_CROP.width * 100).toFixed(3)}%`, left: `${(-NOW_CROP.left / NOW_CROP.width * 100).toFixed(3)}%`,
  top: `${(-NOW_CROP.top / (NOW_CROP.width * 0.75) * 100).toFixed(3)}%`,
})

/** Kəbənin kadrdakı yeri (hər iki şəkildə), faizlə */
export const FOCUS = { x: 33, y: 55.7 }

// 1889 kadrında nişanlar (faizlə) — nə axtarmaq lazımdır
export const MTN_MARKS = [
  { id: 'kaaba', x: 33, y: 55.7, src: ['tdv'] },
  { id: 'arcade', x: 16, y: 48, src: ['tdv', 'wHaram'] },
  { id: 'pavilions', x: 46.5, y: 54, src: ['tdv'] },
  { id: 'houses', x: 45, y: 73, src: ['loc', 'tdv'] },
]

export const MTN_CHANGES = [
  { id: 'area', src: ['tdv'] },
  { id: 'masaa', src: ['tdv'] },
  { id: 'fahd', src: ['tdv'] },
  { id: 'pavilions', src: ['tdv'] },
  { id: 'zamzam', src: ['tdv'] },
]
export const MTN_PHOTO_FACTS = [
  { id: 'plate', src: ['loc', 'wSnouck'] },
  { id: 'author', src: ['loc'] },
  { id: 'first', src: ['wSadiq'] },
]
