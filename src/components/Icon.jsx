// ═══════════════════════════════════════════════════════
// Icon — saytın vahid XƏTTİ ikon dəsti (dizayn sistemi v2)
//
// Niyə: əvvəl bölmələr emoji ilə göstərilirdi (📖 🕐 🤲 …) — hər
// əməliyyat sistemində fərqli görünür, rəngi tokenə tabe olmur, qaranlıq
// rejimdə "ləkə" kimi qalırdı. Bu ikonlar 24×24 şəbəkədə, eyni xətt
// qalınlığında (1.75), rəngi currentColor-dan alır — tünd rejim və
// RTL avtomatikdir. Heç bir kitabxana yoxdur (bundle-a ~6 KB).
//
// İstifadə:
//   <Icon name="quran" />                 — 20px, aria-hidden
//   <Icon name="arrow" size={16} className="ui-flip-rtl" />
//   <Icon name={item.key} fallback={item.icon} />  — ikon yoxdursa emoji
//
// Adlar: src/data/navigation.js-dəki HƏR marşrut açarı + ümumi ikonlar
// (arrow, search, pin, sun, moon, bell, sunrise, sunset, sunLow …).
// Yeni ikon əlavə edəndə: 24×24, fill yox, yalnız stroke; DESIGN.md-yə yaz.
// ═══════════════════════════════════════════════════════

import { Children, Fragment, cloneElement, isValidElement } from 'react'

const P = {
  // ── Bölmələr (navigation.js açarları) ──
  home: <><path d="M3.5 10.2 12 3.5l8.5 6.7" /><path d="M5.5 8.8V20h4.5v-5.5h4V20h4.5V8.8" /></>,
  prayer: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  jamaat: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" /><path d="M21.5 20v-1a5 5 0 0 0-3.5-4.8" /></>,
  announcements: <><path d="m3.5 11 15-5v12l-15-4z" /><path d="M11.5 16.4a3 3 0 0 1-5.8-1.5" /><path d="M21 9.5v5" /></>,
  donate: <path d="M12 20.5s-8.5-4.9-8.5-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.5c0 6.1-8.5 11-8.5 11z" />,
  quran: <><path d="M12 7.5c-1.6-1.6-4.3-2.5-8.5-2.5v13c4.2 0 6.9.9 8.5 2.5" /><path d="M12 7.5c1.6-1.6 4.3-2.5 8.5-2.5v13c-4.2 0-6.9.9-8.5 2.5z" /></>,
  hifz: <><path d="M5 19.5V5a2.5 2.5 0 0 1 2.5-2.5H19v15H7.5A2.5 2.5 0 0 0 5 20a2.5 2.5 0 0 0 2.5 2H19" /><path d="M10 2.5v7l2.5-1.8L15 9.5v-7" /></>,
  qurangame: <><rect x="2.5" y="6.5" width="19" height="11" rx="5.5" /><path d="M7 12h4M9 10v4" /><path d="M15.5 10.8h.01M17.5 13.2h.01" strokeWidth="2.4" /></>,
  analytics: <><path d="M4 4v16h16" /><path d="M8.5 16v-4M12.5 16V8M16.5 16v-6" /></>,
  hadith: <><path d="M18.5 16.5v-11a2 2 0 0 0-2-2h-12" /><path d="M8 20.5h11a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0v-13a2 2 0 1 0-4 0v2h4" /><path d="M10 8h5M10 11.5h5" /></>,
  sahaba: <><circle cx="12" cy="9" r="5.5" /><path d="m8.6 13.4-1.1 7.6 4.5-2.4 4.5 2.4-1.1-7.6" /></>,
  // Sələf alimləri (/scholars): əlyazma vərəqi + qələm
  scholars: <><path d="M14 3.5H6.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6.5" /><path d="M8 9h4M8 12.5h5.5M8 16h7" /><path d="M19.6 3.4a1.4 1.4 0 0 1 2 2l-5 5-2.6.6.6-2.6z" /></>,
  // Dərslər (/learn): açıq kitab + əlfəcin
  learn: <><path d="M12 6.5c-1.8-1.6-4.6-2.3-8.5-2v13c3.9-.3 6.7.4 8.5 2 1.8-1.6 4.6-2.3 8.5-2v-13c-3.9-.3-6.7.4-8.5 2z" /><path d="M12 6.5v13" /><path d="M15.5 4.6v5l1.5-1 1.5 1V4.4" /></>,
  hisn: <><path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10V5.6z" /><path d="M9 11.5h6M9 14.5h4" /><path d="M12 6.8v2" /></>,
  namecalligraphy: <><path d="M14.5 3.5 20.5 9.5 11 19l-6.5 1.5L6 14z" /><path d="M6 14l4 4" /><circle cx="13.2" cy="10.8" r="1.6" /><path d="M3.5 20.5l4.2-4.2" /></>,
  // Həndəsi möhür (/seal): dairə içində iki kvadratdan səkkizguşəli xatəm, mərkəzdə nöqtə
  seal: <><circle cx="12" cy="12" r="9.5" /><path d="M7.4 7.4h9.2v9.2H7.4z" /><path d="M12 5.5 18.5 12 12 18.5 5.5 12z" /><circle cx="12" cy="12" r="1.2" /></>,
  // Sonsuz naxış: iç-içə üç səkkizguşəli kontur — kiçildikcə dərinə
  infinitepattern: <><path d="M12 2.2L14.37 6.27L18.93 5.07L17.73 9.63L21.8 12L17.73 14.37L18.93 18.93L14.37 17.73L12 21.8L9.63 17.73L5.07 18.93L6.27 14.37L2.2 12L6.27 9.63L5.07 5.07L9.63 6.27z" /><path d="M13.91 7.38L14.26 9.74L16.62 10.09L15.2 12L16.62 13.91L14.26 14.26L13.91 16.62L12 15.2L10.09 16.62L9.74 14.26L7.38 13.91L8.8 12L7.38 10.09L9.74 9.74L10.09 7.38L12 8.8z" /><circle cx="12" cy="12" r="1" /></>,
  nawawi40: <><path d="M6 3.5h9.5l3 3v14H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5z" /><path d="M15.5 3.5v3h3" /><path d="M8.5 15.5v-5l2 3 2-3v5M14.5 10.5v5" /></>,
  inheritance: <><path d="M12 3.5v17M7 20.5h10" /><path d="M4.5 7.5h15" /><path d="m6.5 7.5-3 6.5a3 3 0 0 0 6 0zM17.5 7.5l-3 6.5a3 3 0 0 0 6 0z" /></>,
  qada: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4v3.5H8" /><path d="m9 12.5 2 2 4-4" /></>,
  hijri: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /><path d="M13.5 12.5a3 3 0 1 0 2 5.2 3.6 3.6 0 0 1-2-5.2z" /></>,
  mushaf: <><path d="M4 5.5c2.7-.7 5.4-.4 8 1.3 2.6-1.7 5.3-2 8-1.3v13c-2.7-.7-5.4-.4-8 1.3-2.6-1.7-5.3-2-8-1.3z" /><path d="M12 6.8v13" /><path d="M6.5 9.5h3M6.5 12.5h3M14.5 9.5h3M14.5 12.5h3" /></>,
  // Ümmətin canlı xətmi — dünya (dairə + meridian qövsləri) içində açıq Quran
  khatm: <><path d="M5.2 16.5A8.5 8.5 0 1 1 18.8 16.5" /><path d="M3.6 10.5h16.8M12 3.5c-1.9 1.9-3 4.2-3.3 6.6M12 3.5c1.9 1.9 3 4.2 3.3 6.6" /><path d="M6 14.2c2-.6 4-.3 6 1 2-1.3 4-1.6 6-1v6c-2-.6-4-.3-6 1-2-1.3-4-1.6-6-1z" /><path d="M12 15.2v6" /></>,
  quranwords:<><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>,
  quranroots:<><path d="M12 21v-8" /><path d="M12 13c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5zM12 15.5c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" /><path d="M8.5 21h7" /></>,
  mosquetv: <><rect x="2.5" y="4" width="19" height="13" rx="2" /><path d="M8 21h8M12 17v4" /><path d="M9 13v-2.5a3 3 0 0 1 6 0V13M7.5 13h9" /></>,
  widget: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><path d="M17 13.5v7M13.5 17h7" /></>,
  group: <><circle cx="8" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M2.5 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" /><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2.8 0 5 2.2 5 5" /></>,
  muhasabah: <><path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v15a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5A1.5 1.5 0 0 1 6 3.5z" /><path d="m8 9 1.5 1.5L12 8M8 14.5l1.5 1.5L12 13.5M14 9.5h2M14 15h2" /></>,
  halalcheck: <><path d="M4.5 8.5h15l-1.4 10a2 2 0 0 1-2 1.7H7.9a2 2 0 0 1-2-1.7z" /><path d="M8.5 8.5 10 4M15.5 8.5 14 4" /><path d="m9 14 2 2 4-4" /></>,
  history: <><path d="M5.5 21.5h13M5.5 2.5h13" /><path d="M7 2.5v3.6a2 2 0 0 0 .6 1.4L12 12l4.4-4.5a2 2 0 0 0 .6-1.4V2.5" /><path d="M17 21.5v-3.6a2 2 0 0 0-.6-1.4L12 12l-4.4 4.5a2 2 0 0 0-.6 1.4v3.6" /></>,
  // Sinus rübü: dörddəbir dairə, şəbəkə xətləri və mərkəzdən ip
  sinequadrant: <><path d="M4 20V4a16 16 0 0 1 16 16z" /><path d="M9 20v-9.2M14 20v-5.4M4 15h9.2M4 10h5.6" /><path d="m4 20 11-8" /></>,
  // Usturlab: asma halqası, disk, üfüq qövsü və fırlanan xətkeş
  astrolabe: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 6V3.5" /><circle cx="12" cy="2.6" r=".9" /><path d="M5.2 15.5a7.2 7.2 0 0 0 13.6 0" /><path d="m8.5 18 7-9" /><circle cx="12" cy="13.5" r="1" /></>,
  // Qulaqlıq (qulaqlıq düyməsi ilə zikr)
  headphones: <><path d="M4 17v-4a8 8 0 0 1 16 0v4" /><path d="M4 15.5h3v5H5.5A1.5 1.5 0 0 1 4 19zM20 15.5h-3v5h1.5A1.5 1.5 0 0 0 20 19z" /></>,
  // Azan qulaqlıqda: qulaqlıq və içində kiçik günbəz
  spatialadhan: <><path d="M4 17v-4a8 8 0 0 1 16 0v4" /><path d="M4 15.5h3v5H5.5A1.5 1.5 0 0 1 4 19zM20 15.5h-3v5h1.5A1.5 1.5 0 0 0 20 19z" /><path d="M9.5 15.5v-1.3a2.5 2.5 0 0 1 5 0v1.3M12 11.7v-1.5" /></>,
  // Qum saatı: çərçivə, iki qab, aşağıda qum
  // Ərəbcə söz-saat: söz şəbəkəsi (sətirlər) və küncdə kiçik saat
  arabicclock: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M7 8h2.5M12 8h5M7 12h4M13.5 12H17M7 16h3" /><circle cx="15.5" cy="16" r="2" /><path d="M15.5 15v1h.8" /></>,
  hourglass: <><path d="M6 3h12M6 21h12" /><path d="M7.5 3v3.5c0 2.5 3.5 3.8 3.5 5.5s-3.5 3-3.5 5.5V21M16.5 3v3.5c0 2.5-3.5 3.8-3.5 5.5s3.5 3 3.5 5.5V21" /><path d="M9.5 18.5 12 16l2.5 2.5M9.8 6.5h4.4" /></>,
  // Qumda yazı: əyri iz, çubuq və qum ləpələri
  sandwriting: <><path d="M4 12.5c2-3 4-3 5 0s3 3 4.5 0" /><path d="m13.5 12.5 6-8" /><path d="M3.5 17.5c2-1 4-1 6 0s4 1 6 0 3.5-1 5 0M3.5 21c2-1 4-1 6 0s4 1 6 0 3.5-1 5 0" /></>,
  // Dənizin dərinliyi: su səthi və aşağı enən, sönən xətlər
  seadepth: <><path d="M3.5 5c2-1.4 4-1.4 6 0s4 1.4 6 0 3.5-1.4 5 0" /><path d="M12 9v9M9 15l3 3 3-3" /><path d="M6 9.5v4M18 9.5v4" /><path d="M5 21h14" /></>,
  // Kvadrat kufi: kvadrat çərçivə içində bucaqlı həndəsi yazı xətləri
  squarekufic: <><rect x="3.5" y="3.5" width="17" height="17" rx="1" /><path d="M7 7v10h10V7h-6v6h2V9" /></>,
  // Günbəzin akustikası: günbəz və səs dalğaları
  adhanreach: <><path d="M6 20.5V10l1.5-2 1.5 2v10.5" /><path d="M5 10h4" /><path d="M7.5 8V5.5" /><path d="M3.5 20.5h17" /><path d="M12 9.5a4 4 0 0 1 0 5" /><path d="M14.5 7.5a7 7 0 0 1 0 9" /><path d="M17 5.5a10 10 0 0 1 0 13" /></>,
  muqarnas: <><path d="M3.5 20.5h17" /><path d="M4.5 20.5V9.5a7.5 7.5 0 0 1 15 0v11" /><path d="M7.5 20.5v-6a4.5 4.5 0 0 1 9 0v6" /><path d="M4.5 12.5h3M16.5 12.5h3M10 9.5a2 2 0 0 1 4 0" /></>,
  sebil: <><path d="M4 20.5h16" /><path d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5" /><path d="M9 20.5v-5.5h6v5.5" /><path d="M12 6.5V3.5" /><path d="M12 11.2s-1.6 1.7-1.6 2.7a1.6 1.6 0 0 0 3.2 0c0-1-1.6-2.7-1.6-2.7z" /></>,
  manuscript: <><path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z" /><path d="M8.5 8.5h6M8.5 11.5h6M8.5 14.5h4" /><path d="M17.5 9 21 5.5" /><path d="m19.5 4 1.5 1.5" /></>,
  bimaristan: <><path d="M3 20.5h18" /><path d="M4.5 20.5V10.5h15v10" /><path d="M8 10.5a4 4 0 0 1 8 0" /><path d="M12 6.5V4" /><path d="M10 20.5v-3.5a2 2 0 0 1 4 0v3.5" /><path d="M7 13.5h1.5M15.5 13.5H17" /></>,
  baytalhikma: <><path d="M12 8.5c-2.2-1.5-5.2-1.9-8-1.4v11.5c2.8-.5 5.8-.1 8 1.4 2.2-1.5 5.2-1.9 8-1.4V7.1c-2.8-.5-5.8-.1-8 1.4z" /><path d="M12 8.5v11.5" /><path d="M6.5 4.5c3.2-1.8 7.8-1.8 11 0" /><path d="M16 3.6l1.5.9-1.1 1.3" /></>,
  zamzam: <><path d="M4.5 9h15" /><path d="M7 9v11h10V9" /><path d="M7 15h10" /><path d="M12 13V3.5" /><path d="M9.5 6 12 3.5 14.5 6" /></>,
  mosquelamp: <><path d="M12 2.5v2.5M9 8.5 12 5l3 3.5" /><path d="M8 8.5h8l-1.6 3.2c2.6.9 4.1 2.8 4.1 4.8 0 2.4-2.6 3.8-6.5 3.8s-6.5-1.4-6.5-3.8c0-2 1.5-3.9 4.1-4.8z" /><path d="m10 20.3-.6 1.2h5.2l-.6-1.2" /><path d="M12 14.2s-1 1-1 1.7a1 1 0 0 0 2 0c0-.7-1-1.7-1-1.7z" /></>,
  charbagh: <><rect x="3.5" y="3.5" width="17" height="17" rx="1.5" /><path d="M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6" /><circle cx="12" cy="12" r="2.5" /></>,
  caravanserai: <><path d="M3.5 20.5h17" /><path d="M5 20.5V8.5h14v12" /><path d="M5 8.5V6h2v2.5M17 8.5V6h2v2.5" /><path d="M9.5 20.5v-4.5a2.5 2.5 0 0 1 5 0v4.5" /><path d="M8 11.5h1.5M14.5 11.5H16" /></>,
  // Kainatdan Kəbəyə: kiçilən halqalar və ortada kub; Kordova: ikiqat tağlar; dairəvi şəhər: halqalar və dörd yol; günbəzin altı: dilimlər
  universetokaaba: <><circle cx="12" cy="12" r="9" /><path d="M6.5 6.5c3-2.6 8-2.6 11 0M6.5 17.5c3 2.6 8 2.6 11 0" /><path d="M9 10.5 12 9l3 1.5v4L12 16l-3-1.5z" /></>,
  cordoba: <><path d="M3 20.5h18" /><path d="M5 20.5v-6M12 20.5v-6M19 20.5v-6" /><path d="M5 14.5c-1-3.2.6-5.5 3.5-5.5s4.5 2.3 3.5 5.500c-1-3.2.6-5.5 3.5-5.500s4.5 2.3 3.5 5.5" /><path d="M5 9a3.5 3.5 0 0 1 7 0 3.5 3.5 0 0 1 7 0" /></>,
  roundcity: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="1.5" /><path d="m5.6 5.6 2.5 2.500M18.4 5.600l-2.5 2.500M5.6 18.400l2.5-2.500M18.4 18.400l-2.5-2.5" /></>,
  underdome: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /><path d="M12 3v6.500M12 14.500V21M3 12h6.500M14.5 12H21M5.6 5.600l4.6 4.600M13.8 13.800l4.6 4.600M18.4 5.600l-4.6 4.600M10.2 13.800l-4.6 4.6" /></>,
  // Badgir (/badgir): ev, üstündə açıqlıqlı qüllə, soldan külək xətləri
  badgir: <><path d="M3.5 20.5h17" /><path d="M5 20.5v-7h6.5" /><path d="M11.5 20.5V5.5h6v15" /><path d="M10.5 5.5h8" /><path d="M13.5 8v3M15.5 8v3" /><path d="M2.5 8.5h6M4 11h4" /></>,
  // Su saatı (/water-clock): çən, üzgəc və damla; Nəştifan (/nashtifan): dik oxlu çarx və daş; Mostar (/mostar-bridge): tağ və açar daş
  waterclock: <><path d="M4.5 4v13h8V4" /><path d="M4.5 9h8" /><circle cx="8.5" cy="9" r="2" /><path d="M8.5 7V3h8.5" /><circle cx="18" cy="5" r="2.5" /><path d="M8.5 19.5v1.5M15 20.5h6M16 20.5v-3h4v3" /></>,
  nashtifan: <><path d="M3 21h18" /><path d="M5 21V4.5M19 21V4.5M4 4.5h16M5 13h14" /><path d="M12 3v14" /><path d="M8 6.5v4.5M16 6.5v4.5M8 8.7h8" /><path d="M9 17h6v1.8H9z" /></>,
  mostarbridge: <><path d="M2.5 20.5v-7L12 6l9.5 7.5v7" /><path d="M5.5 20.5a6.5 8 0 0 1 13 0" /><path d="m11 9.8.4 2.8h1.2l.4-2.8" /><path d="M2.5 20.5h3M18.5 20.5h3" /></>,
  // Hicaz dəmir yolu (/hejaz-railway): parovoz və rels
  hejazrailway: <><path d="M2.5 21h19" /><path d="M4 17.5V11h9v6.5" /><path d="M13 17.5V7.5h5.5v10" /><path d="M3 17.5h17" /><path d="M6.5 11V8M5.5 8h2" /><circle cx="7.5" cy="19" r="1.5" /><circle cx="16" cy="19" r="1.5" /></>,
  // Uluğbəy: yerdən qalxan qövs və şüa; İpək yolu: əyri yol və dayanacaqlar; Məkkə o zaman/indi: bölünmüş kadr və Kəbə; torpaq məscid: qüllələr və toronlar
  ulughbeg: <><path d="M3 20.5h18" /><path d="M4.5 4.5v9a12 12 0 0 0 12 7" /><path d="m4.5 4.5 9 14.3" /><circle cx="4.5" cy="4.5" r="1.3" /><path d="M17 4.5v2M17 10.5v2M13 8.5h2M19 8.5h2" /><circle cx="17" cy="8.5" r="1.5" /></>,
  silkroad: <><path d="M4 18c3.5 0 2.5-6 6-6s2.5 4 5.5 4 2-9 4.5-9" /><circle cx="4" cy="18" r="1.5" /><circle cx="10" cy="12" r="1.5" /><circle cx="20" cy="7" r="1.5" /><path d="M3.5 8.5a2.5 2.5 0 0 1 5 0" /></>,
  // Məscidül-Haram şəhərin üstündə (/haram-scale): xəritə toru üstündə qırıq kontur, ortada Kəbə kvadratı
  haramscale: <><path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" /><path d="M9 4.5v13M15 6.5v13" /><path d="M7 9.5h9.5v6H7z" strokeDasharray="2 1.6" /><path d="M11 11.5h2v2h-2z" /></>,
  makkahthennow: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M12 4v16" /><path d="M8 12.5h8V17H8z" /><path d="m6 8 1.5-1.5M18 8l-1.5-1.5" /></>,
  earthenmosques: <><path d="M3 20.5h18" /><path d="M5 20.5V11l1.5-3L8 11v9.5M10.5 20.5V8L12 4.5 13.5 8v12.5M16 20.5V11l1.5-3 1.5 3v9.5" /><path d="M8 13h2.5M13.5 13H16M4 14.5h1M19 14.5h1M4 17h1M19 17h1" /></>,
  hammam: <><path d="M3.5 20.5h17" /><path d="M5 20.5v-6a7 7 0 0 1 14 0v6" /><circle cx="9.5" cy="11" r=".6" /><circle cx="12" cy="9.8" r=".6" /><circle cx="14.5" cy="11" r=".6" /><path d="M9 4.5c-.8-.9.8-1.6 0-2.5M12 4.5c-.8-.9.8-1.6 0-2.5M15 4.5c-.8-.9.8-1.6 0-2.5" /></>,
  // Memarlıq vitrini (/architecture): tağlı portal, üstündə günbəz və kiçik minarə
  architecture: <><path d="M3 20.5h18" /><path d="M5 20.5v-8h14v8" /><path d="M9.5 20.5v-4a2.5 2.5 0 0 1 5 0v4" /><path d="M7 12.5a5 5 0 0 1 10 0" /><path d="M12 7.5V5.5" /><path d="M20 20.5V9l.75-1.5L21.5 9" /></>,
  mihrab: <><path d="M4 20.5h16" /><path d="M5.5 20.5V4.5h13v16" /><path d="M8.5 20.5V12a3.5 3.5 0 0 1 7 0v8.5" /><path d="M12 8.5V7" /></>,
  // Tövhid (/tawheed): dairə içində tək dik xətt — «bir» (canlı təsviri yoxdur)
  tawheed: <><circle cx="12" cy="12" r="8.5" /><path d="M12 6.5v11" /><path d="M9.5 17.5h5" /></>,
  // İslam, İman, İhsan (/islam-iman-ihsan): altda toxunan üç iç-içə dairə — dinin üç mərtəbəsi
  deenlevels: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="15" r="6" /><circle cx="12" cy="18" r="3" /></>,
  minbar: <><path d="M3.5 20.5h17" /><path d="M5 20.5v-3h3v-3h3v-3h3v-3h3v12" /><path d="M14 8.5v-3h3v3" /><path d="M15.5 5.5V3" /></>,
  domeoftherock: <><path d="M3.5 20.5h17" /><path d="M5 20.5v-6l2-1.5h10l2 1.5v6" /><path d="M8.5 13v-2h7v2" /><path d="M8.5 11a3.5 3.5 0 0 1 7 0" /><path d="M12 7.5v-2" /><path d="M10.5 20.5v-3h3v3" /></>,
  nabawiexpansion: <><path d="M3.5 3.5h17v17h-17z" /><path d="M8 20.5V9h12.5" /><path d="M12.5 20.5V14h8" /><circle cx="16.5" cy="17.25" r="1" /></>,
  kaabadoor: <><rect x="4" y="3.5" width="16" height="17" rx="1" /><path d="M8 20.5v-11a4 4 0 0 1 8 0v11" /><path d="M12 9.5v11" /><circle cx="10.6" cy="14.5" r=".6" /><circle cx="13.4" cy="14.5" r=".6" /></>,
  domeacoustics: <><path d="M3.5 20.5h17" /><path d="M5 20.5v-6h14v6" /><path d="M5 14.5a7 7 0 0 1 14 0" /><path d="M12 7.5V5" /><path d="M9.5 17.5a3.5 3.5 0 0 1 5 0" /></>,
  // Siyər: qatlanmış xəritə üzərində iki nöqtə arasında yol
  seerah: <><path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5z" /><path d="M9 4v13.5M15 6.5V20" /><circle cx="6.2" cy="14.6" r="1.1" /><path d="M7.2 13.6c1.8-1.6 3.4-2 5.2-1.6s3.2-.6 4-2.4" strokeDasharray="1.6 1.6" /></>,
  glossary: <><path d="m4.5 8 5.5 5.5" /><path d="m3.5 14 6-6 2-3" /><path d="M2.5 5h11M7.5 2.5h1" /><path d="m21.5 21.5-4.5-10-4.5 10M14 18h6" /></>,
  // v3.2 yeni bölmələr
  hadithbooks: <><path d="M3.5 5.5h5v15h-5z" /><path d="M8.5 7.5h5v13h-5z" /><path d="m14.6 7.9 4.4-1.2 3 12.9-4.4 1.2z" /><path d="M5.5 9h1M10.5 11h1" /></>,
  hadeethenc: <><path d="M5 3.5h11l3.5 3.5v13.5H5z" /><path d="M16 3.5V7h3.5" /><circle cx="11" cy="13" r="3" /><path d="m13.2 15.2 2.3 2.3" /></>,
  // Hədislərin mənbələri: sənəd və mənbə siyahısı (nöqtə + sətir)
  hadithsources: <><path d="M6 3.5h8.5L18 7v13.5H6z" /><path d="M14.5 3.5V7H18" /><circle cx="9.25" cy="11.5" r="1" /><circle cx="9.25" cy="16" r="1" /><path d="M11.75 11.5H15M11.75 16H15" /></>,
  fatwa: <><path d="M12 3.5 4.5 7v1.5h15V7z" /><path d="M6.5 10.5v6M10 10.5v6M14 10.5v6M17.5 10.5v6" /><path d="M4 19.5h16" /></>,
  books: <><path d="M4.5 3.5v17M8.5 6.5v14M12.5 5.5v15" /><path d="m16 6.5 4 13.5" /></>,
  videos: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="m10 9.2 5 2.8-5 2.8z" /></>,
  prayerguide: <><path d="M21.5 9.5 12 4.5 2.5 9.5 12 14.5z" /><path d="M6.5 11.8V16c3 2.7 8 2.7 11 0v-4.2" /><path d="M21.5 9.5V15" /></>,
  qibla: <><circle cx="12" cy="12" r="8.5" /><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2z" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /><path d="M14 13.5a2.5 2.5 0 1 0 1.5 4.5 2.2 2.2 0 0 1-1.5-4.5z" /></>,
  // Namaz izləyicisi (/prayer-tracker) — dairə içində ✓
  tracker: <><circle cx="12" cy="12" r="8.5" /><path d="m8.4 12.2 2.5 2.5 4.9-5" /></>,
  dailytracker: <><path d="m3.5 7 1.8 1.8 3.2-3.3M3.5 16.5l1.8 1.8 3.2-3.3" /><path d="M12.5 7h8M12.5 12h8M12.5 17h8" /></>,
  duas: <><path d="M12.5 3.5a7 7 0 1 0 8 8 5.5 5.5 0 1 1-8-8z" /><path d="m18 3 .7 1.6 1.6.7-1.6.7L18 7.6l-.7-1.6-1.6-.7 1.6-.7z" /></>,
  dhikr: <><circle cx="12" cy="4.2" r="1.6" /><circle cx="16.6" cy="6.1" r="1.6" /><circle cx="18.5" cy="10.6" r="1.6" /><circle cx="16.6" cy="15.1" r="1.6" /><circle cx="7.4" cy="15.1" r="1.6" /><circle cx="5.5" cy="10.6" r="1.6" /><circle cx="7.4" cy="6.1" r="1.6" /><path d="M12 16.5v3M10.3 21.5h3.4" /></>,
  names: <><path d="M6.5 6.5h11v11h-11z" /><path d="M12 4.2 19.8 12 12 19.8 4.2 12z" /></>,
  duajournal: <><path d="M13.5 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-7" /><path d="M2.5 7h3M2.5 12h3M2.5 17h3" /><path d="M20.9 5.6a1.5 1.5 0 0 0-2.1-2.1l-5.1 5.1-.8 2.9 2.9-.8z" /></>,
  hajjguide: <><path d="M4 7.2 12 3.5l8 3.7v9.6l-8 3.7-8-3.7z" /><path d="M4 7.2 12 11l8-3.8M12 11v9.5" /><path d="m4 10.3 8 3.8 8-3.8" /></>,
  holyplaces: <><path d="M2.5 21h19" /><path d="M6.5 21v-6.5a5.5 5.5 0 0 1 11 0V21" /><path d="M12 9V6.5M12 4.2v.3" /><path d="M10.2 21v-2.7a1.8 1.8 0 0 1 3.6 0V21" /><path d="M3.5 21v-9M20.5 21v-9" /></>,
  mosques: <><path d="M19.5 10.2c0 5.6-7.5 11.3-7.5 11.3S4.5 15.8 4.5 10.2a7.5 7.5 0 0 1 15 0z" /><circle cx="12" cy="10" r="2.8" /></>,
  zakat: <><circle cx="9" cy="9" r="6" /><path d="M18.1 10.4a6 6 0 1 1-7.7 7.7" /><path d="M7.5 7h1.5v4" /><path d="m16.7 13.9.7.7-2.8 2.8" /></>,
  // C dəstəsi: məna ilə axtarış (kitab + böyüdücü), yeni müsəlmanın yolu (dolanan yol), sədəqeyi-cariyə (ağac)
  quranmeaning: <><path d="M11 6.6C9.5 5.3 7 4.6 3.5 4.6v12.5c3.5 0 6 .7 7.5 2" /><path d="M11 6.6c1.2-1 3-1.6 5.5-1.9V8" /><circle cx="16.5" cy="14" r="3.5" /><path d="m19 16.5 2.5 2.5" /></>,
  // Kisva: örtülü kub, üçdə iki hündürlükdə kəmər, qapı pərdəsi
  kiswa: <><path d="M4 7.5 12 4l8 3.5v10L12 21l-8-3.5z" /><path d="M12 11v10M4 7.5l8 3.5 8-3.5" /><path d="M4 11.2l8 3.5 8-3.5" /><path d="M14.6 15.4v4.4l2.8-1.2v-4.4z" /></>,
  // Hilyə: lövhə — yuxarıda başmaqam, ortada göbək və hilal, altda ətək
  hilye: <><rect x="5" y="2.5" width="14" height="19" rx="1.5" /><path d="M7.5 6h9" /><circle cx="12" cy="12" r="2.6" /><path d="M8.4 10.6a4 4 0 1 0 7.2 0" /><path d="M8 17.5h8M9.5 19.5h5" /></>,
  // Nazil olma sırası: iki kart yerini dəyişir (mushaf ⇄ nazil olma)
  // Quran necə toplandı: bükülmüş tumar (suhuf) üzərində yazı sətirləri
  // Rabbanā duaları: şüşə küp (tıxac + içində qatlanmış kağız)
  rabbana: <><path d="M9 4.5h6M9.5 4.5v2.3c0 .6-.4 1-1 1.4C6.6 9.4 5.5 11.2 5.5 14v3.5a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3V14c0-2.8-1.1-4.6-3-5.8-.6-.4-1-.8-1-1.4V4.5" /><path d="m9.5 13.2 4.6-1.2.9 3.4-4.6 1.2z" /><path d="m9.95 14.9 4.6-1.2" /></>,
  quranhistory: <><path d="M7 3.5h11.5a2 2 0 0 1 2 2v1.5h-4" /><path d="M16.5 5.5v13a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V17h11" /><path d="M7 3.5a2 2 0 0 0-2 2V17" /><path d="M8.5 8.5h5M8.5 11.5h5M8.5 14.5h3" /></>,
  // Quranda peyğəmbərlər — müxtəlif ölçülü dairələr (sahə = say)
  // Quranda adı keçən yerlər (/quran-places): açıq kitabın üstündə yer nişanı
  quranplaces: <><path d="M12 14c-1.4-1-3.6-1.5-7.5-1.5v7c3.9 0 6.1.5 7.5 1.5" /><path d="M12 14c1.4-1 3.6-1.5 7.5-1.5v7c-3.9 0-6.1.5-7.5 1.5z" /><path d="M15.5 6.5c0 2.5-3.5 5.5-3.5 5.5s-3.5-3-3.5-5.5a3.5 3.5 0 0 1 7 0z" /><circle cx="12" cy="6.5" r="1.1" /></>,
  quranprophets: <><circle cx="9" cy="10" r="5.5" /><circle cx="17" cy="15.5" r="3.5" /><circle cx="16.5" cy="6" r="2.5" /><circle cx="8" cy="19" r="2" /></>,
  revelationorder: <><rect x="3.5" y="4" width="6" height="6" rx="1.2" /><rect x="14.5" y="14" width="6" height="6" rx="1.2" /><path d="M9.5 7H14a3 3 0 0 1 3 3v1.5" /><path d="m15 9.8 2 2 2-2" /><path d="M14.5 17H10a3 3 0 0 1-3-3v-1.5" /><path d="m9 14.2-2-2-2 2" /></>,
  newmuslim: <><path d="M4.5 20.5c0-3.8 3.5-4.6 6.5-5.8s6-3 6-7.2" /><circle cx="17" cy="5" r="2" /><path d="M3 20.5h3.5" /><path d="M9 12.2h.01M14 17.2h.01" strokeWidth="2.4" /></>,
  // Yolda rejimi (sükan), Quranla diqqət seansı (açıq kitab üstündə halqa-taymer)
  onroad: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2.2" /><path d="M3.8 10.5c2.6-.9 5.3-1.3 8.2-1.3s5.6.4 8.2 1.3" /><path d="M10.4 13.6 7.6 20M13.6 13.6l2.8 6.4" /></>,
  focus: <><path d="M12 20.5c-1.6-1.2-4.3-2-8.5-2V8c4.2 0 6.9.8 8.5 2 1.6-1.2 4.3-2 8.5-2v10.5c-4.2 0-6.9.8-8.5 2z" /><path d="M12 10v10.5" /><circle cx="12" cy="4.6" r="2.6" /><path d="M12 3.4v1.2l.8.6" /></>,
  // R1: yatmazdan əvvəl sünnə (yataq + hilal), səhər oyanışı (üfüqdən çıxan günəş + yuxarı ox)
  bedtime: <><path d="M3 20.5v-7h18v7" /><path d="M3 17h18" /><path d="M6 13.5v-1.8A1.7 1.7 0 0 1 7.7 10h3.1a1.7 1.7 0 0 1 1.7 1.7v1.8" /><path d="M20.5 7.4A3.8 3.8 0 0 1 15.6 2.5a3.8 3.8 0 1 0 4.9 4.9z" /></>,
  waking: <><path d="M2.5 20h19" /><path d="M6.5 20a5.5 5.5 0 0 1 11 0" /><path d="M3.6 16.2h1.8M18.6 16.2h1.8M5.8 11.4l1.3 1.3M18.2 11.4l-1.3 1.3" /><path d="M12 11.5V3M9 6l3-3 3 3" /></>,
  jariyah: <><path d="M12 21.5v-7" /><path d="M12 14.5c-3.6 0-6-2.3-6-5.2A5.4 5.4 0 0 1 12 4a5.4 5.4 0 0 1 6 5.3c0 2.9-2.4 5.2-6 5.2z" /><path d="M8.5 21.5h7" /><path d="m12 11.6-2-2M12 13l2.2-2.2" /></>,
  // P2: körpə (beşik + hilal), vəfat (torpaq + hilal), nikah (əqd sənədi + iki şahid xətti) — canlı təsviri yoxdur
  newborn: <><path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z" /><path d="m8 18.6-1.5 2.4M16 18.6l1.5 2.4" /><path d="M15 2.8a3.6 3.6 0 1 0 4.6 4.6A2.9 2.9 0 0 1 15 2.8z" /></>,
  bereavement: <><path d="M3 20.5h18" /><path d="M6 20.5a6 6 0 0 1 12 0" /><path d="M12.5 3.5a3.8 3.8 0 1 0 4.8 4.8 3 3 0 0 1-4.8-4.8z" /></>,
  nikahprep: <><path d="M6 3h8.5L18 6.5V21H6z" /><path d="M14.5 3v3.5H18" /><path d="M9 10h6M9 13.5h6" /><path d="M9 17.5h2.2M12.8 17.5H15" /></>,
  // R2: xəstəni ziyarət (ürək + nəbz xətti), ailə halqası (açıq kitab + dairəvi oturuş nöqtələri) — canlı təsviri yoxdur
  sickvisit: <><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" /><path d="M6 12.5h3l1.5-2.5 2 4 1.5-1.5H18" /></>,
  // Ramazana hazırlıq yolu (hilala gedən dolanan yol), son 10 gecə (hilal + ulduzlar)
  ramadanprep: <><path d="M3.5 21c0-3.6 3.6-4.6 6.6-5.8s5.4-2.7 5.9-6" /><path d="M21 7.6A3.6 3.6 0 0 1 16.4 3a3.6 3.6 0 1 0 4.6 4.6z" /><path d="M3 21h3M8.6 15.2h.01M13.4 12.6h.01" strokeWidth="2.4" /></>,
  lastten: <><path d="M13.5 3.6a8.4 8.4 0 1 0 6.9 12.9 6.9 6.9 0 0 1-6.9-12.9z" /><path d="M19 3v3.6M17.2 4.8h3.6" /><path d="M21 10.5h.01M16.5 9.5h.01" strokeWidth="2.4" /></>,
  halaqa: <><path d="M12 9.5c-1.5-1-3.5-1.5-6-1.5v8c2.5 0 4.5.5 6 1.5 1.5-1 3.5-1.5 6-1.5V8c-2.5 0-4.5.5-6 1.5z" /><path d="M12 9.5v8" /><circle cx="12" cy="3.5" r="1.2" /><circle cx="4" cy="5.5" r="1.2" /><circle cx="20" cy="5.5" r="1.2" /><circle cx="4" cy="20.5" r="1.2" /><circle cx="20" cy="20.5" r="1.2" /></>,
  // P1: borc dəftəri (kitab + sətirlər), qadın təqvimi (təqvim + damla), sadə rejim (iri "A"), şəri ölçülər (ölçü qabı)
  debts: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v18" /><path d="M12 8h4M12 12h4M12 16h2.5" /></>,
  haid: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M12 12.6c1.3 1.5 2 2.6 2 3.4a2 2 0 0 1-4 0c0-.8.7-1.9 2-3.4z" /></>,
  simple: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 16.5 12 7l4 9.5M9.4 13.2h5.2" /></>,
  // P3: gizli dua dostu (iki açıq əl + ulduz), Həcc izləyicisi (Kəbə + mərhələ nöqtələri), qəbir xəritəsi (nişan + daş)
  duafriend: <><path d="M4 20.5v-6.2a2 2 0 0 1 4 0V18" /><path d="M20 20.5v-6.2a2 2 0 0 0-4 0V18" /><path d="M8 18h8" /><path d="m12 3.5 1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3z" /></>,
  // Sübh yoldaşı: üfüqdə doğan günəş, iki nəfər
  fajrbuddy: <><path d="M3 13h18" /><path d="M8 13a4 4 0 0 1 8 0" /><path d="M12 3.5v2.5M5.2 6.2l1.6 1.6M18.8 6.2l-1.6 1.6" /><circle cx="8" cy="17" r="1.6" /><circle cx="16" cy="17" r="1.6" /><path d="M5 21.2a3 3 0 0 1 6 0M13 21.2a3 3 0 0 1 6 0" /></>,
  hajjtracker: <><path d="M6 6.5 12 4l6 2.5v7L12 16l-6-2.5z" /><path d="M6 9l6 2.5L18 9" /><circle cx="4.5" cy="20" r="1.3" /><circle cx="12" cy="20" r="1.3" /><circle cx="19.5" cy="20" r="1.3" /><path d="M5.8 20h4.9M13.3 20h4.9" /></>,
  // R3: səyyahın dəsti (çamadan + qiblə oxu), 'Mənim ilim' kitabı (kitab + 8 guşəli ulduz)
  travelkit: <><rect x="3.5" y="7.5" width="17" height="12.5" rx="2" /><path d="M9 7.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2.5" /><path d="M12 17.5v-6M9.8 13.7 12 11.5l2.2 2.2" /></>,
  trustbox: <><rect x="3.5" y="8" width="17" height="12.5" rx="2" /><path d="M3.5 12.5h17" /><path d="M7.5 8V6.5A2.5 2.5 0 0 1 10 4h4a2.5 2.5 0 0 1 2.5 2.5V8" /><rect x="10.25" y="11" width="3.5" height="4" rx="1" /></>,
  // «Mənim irəliləyişim»: yarımçıq halqa + işarə (irəliləyiş, sıralama yox)
  myprogress: <><path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5" /><path d="M12 3.5a8.5 8.5 0 0 0-8.5 8.5" opacity=".35" /><path d="M8.6 12.3l2.3 2.3 4.6-4.7" /></>,
  yearbook: <><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" /><path d="M12 6.6l1 1.9 2-.5-.5 2 1.9 1-1.9 1 .5 2-2-.5-1 1.9-1-1.9-2 .5.5-2-1.9-1 1.9-1-.5-2 2 .5z" /></>,
  gravevisit: <><path d="M12 13.5s-4.5-4-4.5-7.2a4.5 4.5 0 0 1 9 0c0 3.2-4.5 7.2-4.5 7.2z" /><circle cx="12" cy="6.4" r="1.5" /><path d="M8.5 21v-3.5a3.5 3.5 0 0 1 7 0V21" /><path d="M5 21h14" /></>,
  // İcma lövhələri: namaz otağı (otaq + mehrab tağı), cənazə elanı (örtülü tabut + ayaqlar), könüllülər (insan + artı)
  prayerrooms: <><rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M8.5 20.5v-6a3.5 3.5 0 0 1 7 0v6" /><path d="M12 6.5v2.5" /></>,
  janaza: <><path d="M3.5 15h17" /><path d="M6 15c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M6.5 15v4.5M17.5 15v4.5" /><path d="M12 4v3" /></>,
  volunteers: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20.5v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" /><path d="M18.5 6.5v6M15.5 9.5h6" /></>,
  units: <><path d="M5 4h12l-1.2 15.2A2 2 0 0 1 13.8 21H8.2a2 2 0 0 1-2-1.8z" /><path d="M17 7h2.5v5h-2.9" /><path d="M8 9h3M8 12.5h4M8 16h3" /></>,
  // Yeniliklər (/whats-new): dördguşəli parıltı + iki kiçik qığılcım; tur: yol nişanı (dirək + iki lövhə)
  whatsnew: <><path d="M10 4.5c.5 3.6 2.9 6 6.5 6.5-3.6.5-6 2.9-6.5 6.5-.5-3.6-2.9-6-6.5-6.5 3.6-.5 6-2.9 6.5-6.5z" /><path d="M18 3v3M16.5 4.5h3" /><path d="M18.5 16.5v3M17 18h3" /></>,
  tour: <><path d="M12 21.5V2.5" /><path d="M12 4.5h6.5l2 2-2 2H12" /><path d="M12 11.5H5.5l-2 2 2 2H12" /></>,
  charity: <><path d="M5 2.5v19l2-1 2 1 2-1 2 1 2-1 2 1 2-1v-19l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" /><path d="M12 15s-3.3-1.9-3.3-4.2A1.8 1.8 0 0 1 12 9.9a1.8 1.8 0 0 1 3.3.9C15.3 13.1 12 15 12 15z" /></>,
  aichat: <><path d="M10 14.5a2 2 0 0 0-1.4-1.4L3 11.6a.5.5 0 0 1 0-1L8.6 9A2 2 0 0 0 10 7.6L11.5 2a.5.5 0 0 1 1 0L14 7.6A2 2 0 0 0 15.4 9l5.6 1.5a.5.5 0 0 1 0 1L15.4 13a2 2 0 0 0-1.4 1.4L12.5 20a.5.5 0 0 1-1 0z" /><path d="M19.5 15.5v4M21.5 17.5h-4" /></>,
  quiz: <><circle cx="12" cy="12" r="8.5" /><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.6-2.6 2.6" /><path d="M12 16.6h.01" strokeWidth="2.4" /></>,
  quotes: <><path d="M10 11.5H5.5V6.5H10v5.5a5 5 0 0 1-4.5 5" /><path d="M19.5 11.5H15V6.5h4.5v5.5a5 5 0 0 1-4.5 5" /></>,
  // Uşaqlar: oyuncaq kublar (2026-11-24) — əvvəlki gülən üz "canlı varlıq təsviri yoxdur" qaydasına zidd idi
  kids: <><rect x="3.5" y="12.5" width="8" height="8" rx="1.5" /><rect x="12.5" y="12.5" width="8" height="8" rx="1.5" /><rect x="8" y="3.5" width="8" height="8" rx="1.5" /><path d="M12 5.8v3.4" /></>,
  // Ərəb kursu: "ب" hərfinin cizgisi — çanaq + alt nöqtə
  arabic: <><path d="M3.5 9.5c0 4.6 3.2 6.5 8.5 6.5s8.5-1.9 8.5-6.5" /><path d="M12 20.2h.01" strokeWidth="2.8" /></>,
  about: <><circle cx="12" cy="12" r="8.5" /><path d="M12 16.5V11.5" /><path d="M12 8h.01" strokeWidth="2.4" /></>,

  // ── Ümumi ──
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  pin: <><path d="M18.5 10c0 5-6.5 11-6.5 11S5.5 15 5.5 10a6.5 6.5 0 0 1 13 0z" /><circle cx="12" cy="10" r="2.3" /></>,
  bell: <><path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15 6 8.5" /><path d="M10.3 20.5a1.9 1.9 0 0 0 3.4 0" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sunrise: <><path d="M12 2.5v5M8.5 5 12 1.8 15.5 5" /><path d="m5 10.9 1.4 1.4M2.5 18h2M19.5 18h2M19 10.9l-1.4 1.4" /><path d="M21.5 21.5h-19" /><path d="M16 18a4 4 0 0 0-8 0" /></>,
  sunLow: <><circle cx="12" cy="12" r="4" /><path d="M12 4.5h.01M19.5 12h.01M12 19.5h.01M4.5 12h.01M17.3 6.7h.01M17.3 17.3h.01M6.7 17.3h.01M6.7 6.7h.01" strokeWidth="2.6" /></>,
  sunset: <><path d="M12 9.5v-7M8.5 6 12 9.5 15.5 6" /><path d="m5 10.9 1.4 1.4M2.5 18h2M19.5 18h2M19 10.9l-1.4 1.4" /><path d="M21.5 21.5h-19" /><path d="M16 18a4 4 0 0 0-8 0" /></>,
  shield: <path d="M12 21.5s7.5-3.5 7.5-9.5V5.5L12 2.5l-7.5 3V12c0 6 7.5 9.5 7.5 9.5z" />,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" strokeWidth="2.4" /></>,
  youtube: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10.2 9.2 4.8 2.8-4.8 2.8z" /></>,
  // TikTok: musiqi notu şəklində "d" (xətti, 24 tor)
  tiktok: <><path d="M13.5 3.5v11.25a3.75 3.75 0 1 1-3.75-3.75" /><path d="M13.5 3.5c.4 2.6 2.3 4.5 5 4.75" /></>,

  // ── İnterfeys (üzən panellər, dialoqlar, bildirişlər — 2-ci mərhələ) ──
  // Tam ekran: dörd küncə açılan oxlar
  expand: <><path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5" /><path d="m4 4 5 5M20 4l-5 5M4 20l5-5M20 20l-5-5" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  download: <><path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5" /><path d="M4.5 16.5v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2" /></>,
  share: <><path d="M12 14.5V3.5M8 7l4-4 4 4" /><path d="M8.5 10.5h-2a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2" /></>,
  addSquare: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M12 8.5v7M8.5 12h7" /></>,
  phone: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  a11y: <><circle cx="12" cy="4.6" r="1.8" /><path d="M5 8.5c2.3.7 4.6 1 7 1s4.7-.3 7-1" /><path d="M12 9.5v4.5M12 14l-3 6.5M12 14l3 6.5" /></>,
  type: <><path d="M4 19.5 8.5 6l4.5 13.5M5.6 15h5.8" /><path d="M19.5 19.5v-6.2a2.8 2.8 0 0 0-5.3-1.2M19.5 16.3c-3.5-.6-5.4.4-5.4 1.8 0 1.6 2.6 2 5.4-.4" /></>,
  heading: <path d="M6 4.5v15M18 4.5v15M6 12h12" />,
  lineHeight: <><path d="M3.5 7 6 4.5 8.5 7M3.5 17 6 19.5 8.5 17M6 4.5v15" /><path d="M12 6.5h8.5M12 12h8.5M12 17.5h8.5" /></>,
  letterSpacing: <><path d="M3 15 7 4.5 11 15M4.4 11.5h5.2" /><path d="M13.5 4.5h7.5M17.2 4.5V15" /><path d="M5 19.5h14M7 17.5l-2 2 2 2M17 17.5l2 2-2 2" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  contrast: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none" /></>,
  palette: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.6 1.9-1.6h2.1a3.5 3.5 0 0 0 3.5-3.5C20 6.8 16.4 3.5 12 3.5z" /><path d="M7.6 11.5h.01M9.6 7.6h.01M14.2 7.2h.01" strokeWidth="2.6" /></>,
  drop: <path d="M12 3.2S5.5 10 5.5 14.3a6.5 6.5 0 0 0 13 0C18.5 10 12 3.2 12 3.2z" />,
  cloudRain: <><path d="M7 15.5a4.5 4.5 0 1 1 1.2-8.85A5.5 5.5 0 0 1 18.6 9a3.3 3.3 0 0 1-.6 6.5H7z" /><path d="M8.5 18.5 7.5 21M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5" /></>,
  wind: <><path d="M3 8.5h10.5a2.5 2.5 0 1 0-2.5-2.5" /><path d="M3 12.5h15.5a2.5 2.5 0 1 1-2.5 2.5" /><path d="M3 16.5h7" /></>,
  waves: <><path d="M2.5 9c1.6 0 1.6-1.5 3.2-1.5S7.3 9 8.9 9s1.6-1.5 3.1-1.5S13.6 9 15.2 9s1.6-1.5 3.1-1.5S19.9 9 21.5 9" /><path d="M2.5 14c1.6 0 1.6-1.5 3.2-1.5S7.3 14 8.9 14s1.6-1.5 3.1-1.5 1.6 1.5 3.2 1.5 1.6-1.5 3.1-1.5S19.9 14 21.5 14" /><path d="M2.5 19c1.6 0 1.6-1.5 3.2-1.5S7.3 19 8.9 19s1.6-1.5 3.1-1.5 1.6 1.5 3.2 1.5 1.6-1.5 3.1-1.5S19.9 19 21.5 19" /></>,
  pause: <><circle cx="12" cy="12" r="8.5" /><path d="M10 9v6M14 9v6" /></>,
  play: <><circle cx="12" cy="12" r="8.5" /><path d="m10.2 8.8 4.8 3.2-4.8 3.2z" /></>,
  stop: <><circle cx="12" cy="12" r="8.5" /><rect x="9" y="9" width="6" height="6" rx="1" /></>,
  cursor: <path d="m5 3.5 13.5 6.2-5.8 1.6-1.9 6.2z" />,
  touch: <><path d="M9.5 11.5V5a1.5 1.5 0 0 1 3 0v5.5" /><path d="M12.5 10V8.5a1.5 1.5 0 0 1 3 0V11M15.5 10.5a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5h-.6a6 6 0 0 1-4.4-1.9L4 16.3a1.6 1.6 0 0 1 2.3-2.2l3.2 2.4" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></>,
  ruler: <><rect x="2.5" y="8" width="19" height="8" rx="1.5" /><path d="M6.5 8v3M10.5 8v4M14.5 8v3M18.5 8v4" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3.2-3.2a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3.2 3.2a4 4 0 0 0 5.7 5.7l1-1" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="m20.5 16-4.5-4.5-8.5 8" /></>,
  volume: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.2 6.3a8.3 8.3 0 0 1 0 11.4" /></>,
  // Şam (gecə oxusu — CandleLight): alov + şam gövdəsi + altlıq
  candle: <><path d="M12 2.8c1.6 1.8 2.3 3.1 2.3 4.3a2.3 2.3 0 0 1-4.6 0c0-1.2.7-2.5 2.3-4.3z" /><path d="M12 9.4v1.1" /><rect x="9" y="10.5" width="6" height="8.5" rx="1" /><path d="M6 21h12" /></>,
  // Vərəq çevrilir (mushafda vərəq səsi): açıq səhifə + qalxan künc
  pageTurn: <><path d="M5.5 3.5h9l4 4v13h-13z" /><path d="M14.5 3.5v4h4" /><path d="M8.5 12.5c1.8-.8 3.7-.8 5.5 0M8.5 16c1.2-.5 2.5-.5 3.7 0" /></>,
  // Tam ekran (kinetik ayə görünüşü)
  film: <><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M7.5 4v16M16.5 4v16M3.5 9h4M3.5 15h4M16.5 9h4M16.5 15h4" /></>,
  leaf: <><path d="M5 19c0-8.5 5-13.5 14.5-14 .3 9.3-4.5 14.5-12.5 14.5z" /><path d="M5 19.5c2.5-4.5 5.5-7.5 9-9.5" /></>,
  bolt: <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" />,
  refresh: <><path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9" /><path d="M18.5 3v4.2h-4.2M5.5 21v-4.2h4.2" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 16.5v-5M12 8h.01" /></>,
  alert: <><path d="M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4M12 17h.01" /></>,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  sparkle: <path d="M12 3.5c.6 4.4 4.1 7.9 8.5 8.5-4.4.6-7.9 4.1-8.5 8.5-.6-4.4-4.1-7.9-8.5-8.5 4.4-.6 7.9-4.1 8.5-8.5z" />,
  send: <><path d="M20.5 3.5 10.5 13.5" /><path d="m20.5 3.5-6.5 17-3.5-7-7-3.5z" /></>,
  // Redaktə (qələm) — eyni xətt qalınlığı, 24×24 şəbəkə
  edit: <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>,
  trash: <><path d="M4 6.5h16M9.5 6.5V4.5h5v2" /><path d="m6 6.5 1 13a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-13" /><path d="M10 11v6M14 11v6" /></>,
  bellOff: <><path d="M8.7 4.1A6 6 0 0 1 18 8.5c0 3 .5 5 1.2 6.4M17 17H3.5S6 15 6 8.5" /><path d="M10.3 20.5a1.9 1.9 0 0 0 3.4 0" /><path d="m3 3 18 18" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2V16h5v-.1c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" /></>,
  // Klaviatura (qısayollar pəncərəsi — KeyboardShortcuts.jsx)
  keyboard: <><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M6.5 14h.01M17.5 14h.01M9.5 14h5" strokeWidth="2" /></>,
  list: <path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01" />,
  // Paralel tərcümə: yan-yana sütunlar
  columns: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9.2 4.5v15M14.8 4.5v15" /></>,
  flask: <><path d="M9.5 3.5h5M10 3.5v6L4.8 18.2a1.5 1.5 0 0 0 1.3 2.3h11.8a1.5 1.5 0 0 0 1.3-2.3L14 9.5v-6" /><path d="M7.5 14.5h9" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2z" /></>,
  // Təsadüfi hədis: zər (yuvarlaq künclü kvadrat + 5 nöqtə)
  dice: <><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" strokeWidth="2.6" /></>,
  ramadan: <><path d="M19 14.8A7.5 7.5 0 0 1 9.2 5a7.5 7.5 0 1 0 9.8 9.8z" /><path d="m17.5 3 .6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" /></>,
  moonStar: <><path d="M19 14.8A7.5 7.5 0 0 1 9.2 5a7.5 7.5 0 1 0 9.8 9.8z" /><path d="m17.5 3 .6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" /></>,
  // Ad etiketi + xətt cizgisi (əvvəl insan silueti idi — sənətdə canlı təsviri yoxdur)
  babynames: <><path d="M4.5 7h11l4.5 5-4.5 5h-11A1.5 1.5 0 0 1 3 15.5v-7A1.5 1.5 0 0 1 4.5 7z" /><circle cx="15.5" cy="12" r="1" /><path d="M6 13.4c1.1-1.8 2.1-1.8 2.7 0s1.7 1.6 2.8-.6" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  // İstifadəçi hesabı (/login, /account): passkey açarı, məktub, kilid, çıxış, cihaz
  key: <><circle cx="8" cy="15" r="4" /><path d="m10.8 12.2 8.7-8.7M16.5 6.5l2.5 2.5M14 9l2 2" /></>,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m3.8 7 8.2 6 8.2-6" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  logout: <><path d="M14 4.5H7a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5h7" /><path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" /></>,
  device: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5" /></>,
  copy: <><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  // R2: çap (printer) — ailə halqasının çap görünüşü
  print: <><path d="M7 8.5V3.5h10v5" /><rect x="3.5" y="8.5" width="17" height="8" rx="2" /><path d="M7 14h10v6.5H7z" /><path d="M17 11.5h.01" /></>,
  // /seal → «Əl ilə düzəldin»: 3D çap (izometrik kub) və tikmə sxemi (xanalı parça + xaç tikişləri)
  cube: <><path d="M12 2.8 20 7.2v9.6L12 21.2 4 16.8V7.2z" /><path d="M4 7.2 12 11.6l8-4.4M12 11.6v9.6" /></>,
  crossStitch: <><rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M7.5 7.5l3 3M10.5 7.5l-3 3M13.5 13.5l3 3M16.5 13.5l-3 3M13.5 7.5l3 3M16.5 7.5l-3 3" /></>,
  // Məscid stikeri (components/mosque/MosqueSticker): təmassız dalğalar (NFC) və QR kod
  nfc: <><path d="M5.5 10.5v3" /><path d="M9 8a6 6 0 0 1 0 8" /><path d="M12.5 5.5a9.5 9.5 0 0 1 0 13" /><path d="M16 3a13 13 0 0 1 0 18" /></>,
  qr: <><rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2" /><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2" /><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" /><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 20.5h1.5M20.5 14v1.5" /></>,
  external: <><path d="M14 4.5h5.5V10M19.5 4.5 11 13" /><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></>,
  // Şəkil içində şəkil — böyük çərçivə, sağ aşağıda kiçik pəncərə (PiP geri sayım)
  pip: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><rect x="12" y="11.5" width="6.5" height="5" rx="1.2" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  enter: <><path d="M19.5 5v6a3 3 0 0 1-3 3H5" /><path d="m9 10-4 4 4 4" /></>,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronUp: <path d="m6 15 6-6 6 6" />,
  gift: <><rect x="3.5" y="8" width="17" height="4.5" rx="1" /><path d="M5 12.5v8h14v-8M12 8v12.5" /><path d="M12 8S10.5 3.5 8 4.2C6 4.8 7 8 12 8zM12 8s1.5-4.5 4-3.8C18 4.8 17 8 12 8z" /></>,
  megaphone: <><path d="m3.5 11 15-5v12l-15-4z" /><path d="M11.5 16.4a3 3 0 0 1-5.8-1.5" /><path d="M21 9.5v5" /></>,
  // Menyu sətrinin əməliyyatları (SideNav): bərkit, arxivə at, arxivdən qaytar, "⋯"
  pushpin: <><path d="M9 4h6l-1 5.5 3.5 3.5h-11L10 9.5z" /><path d="M12 13v7" /></>,
  archiveBox: <><rect x="3.5" y="4.5" width="17" height="4.5" rx="1" /><path d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9" /><path d="M10 13h4" /></>,
  unarchive: <><rect x="3.5" y="4.5" width="17" height="4.5" rx="1" /><path d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9" /><path d="M12 18v-6M9.5 14.5 12 12l2.5 2.5" /></>,
  moreH: <><circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" /></>,
}

/**
 * Brend işarəsi — əvvəlki "☽" simvolunun yerinə (şriftdən asılı idi).
 * Zümrüd kafel + qum rəngli xatəm (8 guşəli ulduz) + mərkəzdə nöqtə.
 * Rəngləri CSS verir (.qm-mark-tile, .qm-mark-star, .qm-mark-dot —
 * Header.css); hər iki rejimdə eyni brend rəngləridir.
 */
export function BrandMark({ size = 34, className = '' }) {
  return (
    <svg className={`qm-mark ${className}`} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect className="qm-mark-tile" width="32" height="32" rx="9" />
      <path className="qm-mark-star" d="M9.4 9.4h13.2v13.2H9.4zM16 6.7 25.3 16 16 25.3 6.7 16z" />
      <circle className="qm-mark-dot" cx="16" cy="16" r="2.1" />
    </svg>
  )
}

/** Ad üçün ikon varmı? (məs. emoji ehtiyatına düşmək üçün) */
export function hasIcon(name) {
  return Object.prototype.hasOwnProperty.call(P, name)
}

// "Çəkiliş" rejimi (İkon A, 2026-11-24): hər xəttə pathLength="1" — CSS stroke-dasharray: 1 ilə
// ikon qələm kimi özünü çəkə bilsin (ui.css → .ic-draw). Yalnız draw prop-u olanda (keşlənir).
const drawCache = new Map()
function withLen(node) {
  if (!isValidElement(node)) return node
  if (node.type === Fragment) return cloneElement(node, null, Children.map(node.props.children, withLen))
  return cloneElement(node, { pathLength: 1 })
}

export default function Icon({ name, size = 20, strokeWidth = 1.75, className, fallback = null, title, draw = false }) {
  let body = P[name]
  if (!body) return fallback
  if (draw) {
    if (!drawCache.has(name)) drawCache.set(name, withLen(body))
    body = drawCache.get(name)
  }
  return (
    <svg
      className={draw ? `ic-draw${className ? ` ${className}` : ''}` : className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {body}
    </svg>
  )
}
