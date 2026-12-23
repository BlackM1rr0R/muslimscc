// ═══════════════════════════════════════════════════════
// Ərəbcə söz-saat — vaxtın müasir ədəbi ərəbcə (fusha) deyilişi (/arabic-clock)
//
// SXEM (ərəb dili dərsliklərində ən geniş yayılan — məs. «Al-Kitaab», Mədinə kitabları):
//   • Saat — qadın cinsli sıra sayı: الساعة الواحدة … الساعة الثانية عشرة (12 saatlıq dövr;
//     gecə yarısı və günorta — الثانية عشرة).
//   • Dəqiqə 5-lik pillə ilə, AŞAĞI yuvarlaqlaşdırılır (4:17 → 4:15); artıq 0–4 dəqiqə
//     şəbəkənin altında nöqtə ilə göstərilir (söz-saatlarda adət olduğu kimi).
//       :00  الساعة الرابعة
//       :05  الساعة الرابعة وخمس دقائق
//       :10  الساعة الرابعة وعشر دقائق
//       :15  الساعة الرابعة والربع
//       :20  الساعة الرابعة والثلث
//       :25  الساعة الرابعة والنصف إلا خمس دقائق
//       :30  الساعة الرابعة والنصف
//       :35  الساعة الرابعة والنصف وخمس دقائق
//       :40  الساعة الخامسة إلا ثلثًا        (növbəti saat)
//       :45  الساعة الخامسة إلا ربعًا
//       :50  الساعة الخامسة إلا عشر دقائق
//       :55  الساعة الخامسة إلا خمس دقائق
//   • إلا-dan sonra müstəsna mənsubdur: ثلثًا، ربعًا (tənvin fəthə yazılır); خمس/عشر دقائق — 3–10
//     sayı qadın cinsli sayılana kişi formasında (دقيقة → خمس دقائق).
//   • Transliterasiya pauza formasındadır (sonluq hərəkələri oxunmur), ərəb mətni hərəkəsizdir.
// Şəbəkədəki sözlər oxu sırasındadır: hər ifadənin sözləri şəbəkədə soldan-sağa yox,
// ərəbcə oxu sırası ilə (sağdan sola) ardıcıl gəlir — tests/unit/arabic-word-clock.test.js yoxlayır.
// Dini mətn yoxdur.
// ═══════════════════════════════════════════════════════

/** Şəbəkə: 24 söz, 6 sətir × 4 (RTL). id — sabit açar, lat — transliterasiya */
export const AWC_TOKENS = [
  { id: 'saa', ar: 'الساعة', lat: 'as-sāʿa' },
  { id: 'h1', ar: 'الواحدة', lat: 'al-wāḥida' },
  { id: 'h2', ar: 'الثانية', lat: 'ath-thāniya' },
  { id: 'h3', ar: 'الثالثة', lat: 'ath-thālitha' },
  { id: 'h4', ar: 'الرابعة', lat: 'ar-rābiʿa' },
  { id: 'h5', ar: 'الخامسة', lat: 'al-khāmisa' },
  { id: 'h6', ar: 'السادسة', lat: 'as-sādisa' },
  { id: 'h7', ar: 'السابعة', lat: 'as-sābiʿa' },
  { id: 'h8', ar: 'الثامنة', lat: 'ath-thāmina' },
  { id: 'h9', ar: 'التاسعة', lat: 'at-tāsiʿa' },
  { id: 'h10', ar: 'العاشرة', lat: 'al-ʿāshira' },
  { id: 'had', ar: 'الحادية', lat: 'al-ḥādiya' },
  { id: 'ashra', ar: 'عشرة', lat: 'ʿashra' },
  { id: 'wrub', ar: 'والربع', lat: 'wa-r-rubʿ' },
  { id: 'wthulth', ar: 'والثلث', lat: 'wa-th-thulth' },
  { id: 'wnisf', ar: 'والنصف', lat: 'wa-n-niṣf' },
  { id: 'wkhams', ar: 'وخمس', lat: 'wa-khams' },
  { id: 'washr', ar: 'وعشر', lat: 'wa-ʿashr' },
  { id: 'illa', ar: 'إلا', lat: 'illā' },
  { id: 'thulthan', ar: 'ثلثًا', lat: 'thulthan' },
  { id: 'rubAn', ar: 'ربعًا', lat: 'rubʿan' },
  { id: 'khams', ar: 'خمس', lat: 'khams' },
  { id: 'ashr', ar: 'عشر', lat: 'ʿashr' },
  { id: 'daqaiq', ar: 'دقائق', lat: 'daqāʾiq' },
]
export const AWC_BY_ID = Object.fromEntries(AWC_TOKENS.map(t => [t.id, t]))

/** Saat (1–12) → şəbəkə sözləri. 11 = الحادية عشرة, 12 = الثانية عشرة */
export const HOUR_IDS = {
  1: ['h1'], 2: ['h2'], 3: ['h3'], 4: ['h4'], 5: ['h5'], 6: ['h6'],
  7: ['h7'], 8: ['h8'], 9: ['h9'], 10: ['h10'], 11: ['had', 'ashra'], 12: ['h2', 'ashra'],
}

/** 5 dəqiqəlik pillə (0–11) → dəqiqə sözləri və növbəti saata keçid */
export const SLOTS = [
  { ids: [], next: false },                           // :00
  { ids: ['wkhams', 'daqaiq'], next: false },         // :05 وخمس دقائق
  { ids: ['washr', 'daqaiq'], next: false },          // :10 وعشر دقائق
  { ids: ['wrub'], next: false },                     // :15 والربع
  { ids: ['wthulth'], next: false },                  // :20 والثلث
  { ids: ['wnisf', 'illa', 'khams', 'daqaiq'], next: false }, // :25 والنصف إلا خمس دقائق
  { ids: ['wnisf'], next: false },                    // :30 والنصف
  { ids: ['wnisf', 'wkhams', 'daqaiq'], next: false }, // :35 والنصف وخمس دقائق
  { ids: ['illa', 'thulthan'], next: true },          // :40 إلا ثلثًا
  { ids: ['illa', 'rubAn'], next: true },             // :45 إلا ربعًا
  { ids: ['illa', 'ashr', 'daqaiq'], next: true },    // :50 إلا عشر دقائق
  { ids: ['illa', 'khams', 'daqaiq'], next: true },   // :55 إلا خمس دقائق
]

/** 0–23 saat → 12 saatlıq (0 → 12, 13 → 1) */
export const to12 = (h) => ((((h % 12) + 12) % 12) || 12)

/**
 * Vaxtın ərəbcə deyilişi.
 * @param {number} h24 0–23
 * @param {number} min 0–59
 * @returns {{ slot:number, hour:number, base:number, dots:number, ids:string[], ar:string, lat:string }}
 *   hour — deyilən saat (1–12; :40-dan sonra növbəti saat), base — rəqəmlə olan saat (1–12)
 */
export function arabicTime(h24, min) {
  const m = Math.max(0, Math.min(59, Math.floor(Number(min) || 0)))
  const slot = Math.floor(m / 5)
  const s = SLOTS[slot]
  const base = to12(Math.floor(Number(h24) || 0))
  const hour = s.next ? (base % 12) + 1 : base
  const ids = ['saa', ...HOUR_IDS[hour], ...s.ids]
  return {
    slot, hour, base, dots: m % 5, ids,
    ar: ids.map(id => AWC_BY_ID[id].ar).join(' '),
    lat: ids.map(id => AWC_BY_ID[id].lat).join(' '),
  }
}

// Şəhərin saat qurşağında saat/dəqiqə/saniyə — formatlayıcı hər qurşaq üçün bir dəfə yaradılır
const fmts = new Map()
export function clockParts(tz, epoch = Date.now()) {
  let f = fmts.get(tz || '')
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    } catch {
      f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    }
    fmts.set(tz || '', f)
  }
  const p = {}
  for (const x of f.formatToParts(new Date(epoch))) p[x.type] = x.value
  return { h: Number(p.hour) % 24, m: Number(p.minute), s: Number(p.second) }
}

/** Qalan vaxt rəqəmlə: 1:05:09 və ya 5:09 (cəm forması lazım deyil) */
export function fmtLeft(ms) {
  const t = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60
  const p2 = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${p2(m)}:${p2(s)}` : `${m}:${p2(s)}`
}
