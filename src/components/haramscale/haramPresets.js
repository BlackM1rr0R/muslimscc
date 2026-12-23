// ═══════════════════════════════════════════════════════
// /haram-scale — hazır yerlər. Koordinatlar OpenStreetMap-dən (Overpass, 2026-12-23; obyektin mərkəzi),
// əl ilə təxmin edilməyib. «makkah» — konturun öz yeri (xəritə ilə üst-üstə düşməsini yoxlamaq üçün).
// ═══════════════════════════════════════════════════════
import OUTLINE from '../../data/haramOutline.json'

export const HS_PRESETS = [
  // way 1328471295 — Azadlıq Meydanı
  { id: 'baku', lat: 40.37376, lon: 49.85277, osm: 'way/1328471295',
    label: { az: 'Bakı — Azadlıq meydanı', en: 'Baku — Freedom Square', ru: 'Баку — площадь Свободы', tr: 'Bakü — Azadlık Meydanı', ar: 'باكو — ساحة الحرية' } },
  // relation 18055570 — Sultanahmet Camii
  { id: 'istanbul', lat: 41.00541, lon: 28.97665, osm: 'relation/18055570',
    label: { az: 'İstanbul — Sultanəhməd məscidi', en: 'Istanbul — Sultan Ahmed Mosque', ru: 'Стамбул — мечеть Султанахмет', tr: 'İstanbul — Sultanahmet Camii', ar: 'إسطنبول — جامع السلطان أحمد' } },
  // relation 1577673 — Красная площадь
  { id: 'moscow', lat: 55.75361, lon: 37.62061, osm: 'relation/1577673',
    label: { az: 'Moskva — Qırmızı meydan', en: 'Moscow — Red Square', ru: 'Москва — Красная площадь', tr: 'Moskova — Kızıl Meydan', ar: 'موسكو — الساحة الحمراء' } },
  // relation 3962877 — Trafalgar Square
  { id: 'london', lat: 51.50817, lon: -0.12827, osm: 'relation/3962877',
    label: { az: 'London — Trafalqar meydanı', en: 'London — Trafalgar Square', ru: 'Лондон — Трафальгарская площадь', tr: 'Londra — Trafalgar Meydanı', ar: 'لندن — ميدان الطرف الأغر' } },
  // Kəbənin öz yeri (haramOutline.json → ref): kontur xəritədəki Məscidül-Haramın üstünə düşür
  { id: 'makkah', lat: OUTLINE.ref.lat, lon: OUTLINE.ref.lon, osm: 'way/103914569',
    label: { az: 'Məkkə — əsl yerində', en: 'Makkah — in its real place', ru: 'Мекка — на своём месте', tr: 'Mekke — gerçek yerinde', ar: 'مكة — في مكانه الحقيقي' } },
]

export const HS_DEFAULT = HS_PRESETS[0]
