// ═══════════════════════════════════════════════════════
// Təcvid rejimi (/quran oxuyucusu) — TƏNBƏL hissə: məlumat sorğusu, rəng açarı, stillər
//
//   import('./Tajweed') → { default: TajweedLegend, fetchTajweed }
//
// • Məlumat: quran.com API v4 `uthmani_tajweed` (surə üzrə, oxuyucu açanda; əsas paketdə yoxdur).
//   Təhlil — utils/tajweed.js (hərflər və rənglər eyni nəşrdən, rənglər əllə verilmir).
// • Rənglər mənbənin (quran.com / Tanzil) adət etdiyi çalarlardır, kontrast üçün tündləşdirilib
//   (açıq fonda ≥ 3.6:1, qaranlıqda ≥ 6:1 — Quran mətni iri yazıdır). Stillər: styles/Tajweed.css
// ═══════════════════════════════════════════════════════
import { TAJWEED_RULES, tajweedRows, tajweedUrl } from '../../utils/tajweed'
import { pickUi } from '../../utils/uiText'
import '../../styles/Tajweed.css'

const TIMEOUT = 15000

/** Surənin təcvid seqmentləri (uzunluq = total; pozuq ayə → null) */
export async function fetchTajweed(surah, total, signal) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
  const onAbort = () => ctrl.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const r = await fetch(tajweedUrl(surah), { signal: ctrl.signal })
    if (!r.ok) throw new Error(`tajweed-${r.status}`)
    const d = await r.json()
    return tajweedRows(surah, d?.verses, total)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

// Qaydaların adları (mənbənin öz legendinə uyğun: mədd növləri hərəkə sayı ilə)
const RULE_NAMES = {
  az: {
    ham_wasl: 'Həmzətül-vasl', laam_shamsiyah: 'Şəmsi lam', slnt: 'Oxunmayan hərf',
    madda_normal: 'Təbii mədd (2 hərəkə)', madda_permissible: 'Caiz mədd (2, 4 və ya 6)', madda_obligatory: 'Vacib mədd (4–5)', madda_necessary: 'Lazım mədd (6)',
    qalaqah: 'Qalqələ', ghunnah: 'Ğunnə', ikhafa: 'İxfa', ikhafa_shafawi: 'Şəfəvi ixfa', iqlab: 'İqlab',
    idgham_ghunnah: 'Ğunnəli idğam', idgham_wo_ghunnah: 'Ğunnəsiz idğam', idgham_shafawi: 'Şəfəvi idğam',
    idgham_mutajanisayn: 'Mütəcanis idğam', idgham_mutaqaribayn: 'Mütəqarib idğam',
  },
  en: {
    ham_wasl: 'Hamzat al-wasl', laam_shamsiyah: 'Lam shamsiyyah', slnt: 'Silent letter',
    madda_normal: 'Normal prolongation (2 counts)', madda_permissible: 'Permissible prolongation (2, 4 or 6)', madda_obligatory: 'Obligatory prolongation (4–5)', madda_necessary: 'Necessary prolongation (6)',
    qalaqah: 'Qalqalah', ghunnah: 'Ghunnah', ikhafa: 'Ikhfa', ikhafa_shafawi: 'Ikhfa shafawi', iqlab: 'Iqlab',
    idgham_ghunnah: 'Idgham with ghunnah', idgham_wo_ghunnah: 'Idgham without ghunnah', idgham_shafawi: 'Idgham shafawi',
    idgham_mutajanisayn: 'Idgham mutajanisayn', idgham_mutaqaribayn: 'Idgham mutaqaribayn',
  },
  ru: {
    ham_wasl: 'Хамзат аль-васль', laam_shamsiyah: 'Солнечная лям', slnt: 'Непроизносимая буква',
    madda_normal: 'Естественное удлинение (2 хараката)', madda_permissible: 'Допустимое удлинение (2, 4 или 6)', madda_obligatory: 'Обязательное удлинение (4–5)', madda_necessary: 'Необходимое удлинение (6)',
    qalaqah: 'Калькаля', ghunnah: 'Гунна', ikhafa: 'Ихфа', ikhafa_shafawi: 'Ихфа шафави', iqlab: 'Икляб',
    idgham_ghunnah: 'Идгам с гунной', idgham_wo_ghunnah: 'Идгам без гунны', idgham_shafawi: 'Идгам шафави',
    idgham_mutajanisayn: 'Идгам мутаджанисайн', idgham_mutaqaribayn: 'Идгам мутакарибайн',
  },
  ar: {
    ham_wasl: 'همزة الوصل', laam_shamsiyah: 'اللام الشمسية', slnt: 'حرف لا يُنطق',
    madda_normal: 'مد طبيعي (حركتان)', madda_permissible: 'مد جائز (2 أو 4 أو 6)', madda_obligatory: 'مد واجب (4–5)', madda_necessary: 'مد لازم (6)',
    qalaqah: 'قلقلة', ghunnah: 'غنة', ikhafa: 'إخفاء', ikhafa_shafawi: 'إخفاء شفوي', iqlab: 'إقلاب',
    idgham_ghunnah: 'إدغام بغنة', idgham_wo_ghunnah: 'إدغام بلا غنة', idgham_shafawi: 'إدغام شفوي',
    idgham_mutajanisayn: 'إدغام متجانسين', idgham_mutaqaribayn: 'إدغام متقاربين',
  },
  tr: {
    ham_wasl: 'Hemze-i vasl', laam_shamsiyah: 'Şemsî lâm', slnt: 'Okunmayan harf',
    madda_normal: 'Med-i tabiî (2 hareke)', madda_permissible: 'Med-i câiz (2, 4 veya 6)', madda_obligatory: 'Med-i vâcib (4–5)', madda_necessary: 'Med-i lâzım (6)',
    qalaqah: 'Kalkale', ghunnah: 'Gunne', ikhafa: 'İhfâ', ikhafa_shafawi: 'İhfâ-i şefevî', iqlab: 'İklâb',
    idgham_ghunnah: 'Gunneli idgam', idgham_wo_ghunnah: 'Gunnesiz idgam', idgham_shafawi: 'İdgam-ı şefevî',
    idgham_mutajanisayn: 'İdgam-ı mütecaniseyn', idgham_mutaqaribayn: 'İdgam-ı mütekaribeyn',
  },
}

const L = {
  az: {
    key: 'Rəng açarı',
    note: 'Təcvid rejimində ayələr quran.com-un təcvid nəşrinin öz mətni ilə göstərilir — yazılışı standart mətndən bəzi yerlərdə bir qədər fərqlənir. Rənglər həmin nəşrin öz işarələməsidir.',
    source: 'Mənbə', loading: 'Təcvid rəngləri yüklənir…',
    failed: 'Təcvid rəngləri yüklənmədi — standart mətn göstərilir.', retry: 'Yenidən cəhd et',
  },
  en: {
    key: 'Colour key',
    note: 'In tajweed mode the verses are shown in the text of quran.com’s tajweed edition — its spelling differs slightly from the standard text in a few places. The colours are that edition’s own markup.',
    source: 'Source', loading: 'Loading tajweed colours…',
    failed: 'Tajweed colours could not be loaded — showing the standard text.', retry: 'Try again',
  },
  ru: {
    key: 'Обозначения цветов',
    note: 'В режиме таджвида аяты показаны текстом таджвид-издания quran.com — его написание местами немного отличается от стандартного текста. Цвета — разметка самого этого издания.',
    source: 'Источник', loading: 'Загрузка цветов таджвида…',
    failed: 'Не удалось загрузить цвета таджвида — показан стандартный текст.', retry: 'Повторить',
  },
  ar: {
    key: 'دليل الألوان',
    note: 'في وضع التجويد تُعرض الآيات بنص طبعة التجويد في quran.com، ويختلف رسمها في مواضع قليلة اختلافًا يسيرًا عن النص المعتاد. والألوان من ترميز تلك الطبعة نفسها.',
    source: 'المصدر', loading: 'جارٍ تحميل ألوان التجويد…',
    failed: 'تعذّر تحميل ألوان التجويد — يُعرض النص المعتاد.', retry: 'أعد المحاولة',
  },
  tr: {
    key: 'Renk anahtarı',
    note: 'Tecvid modunda ayetler quran.com’un tecvid baskısının kendi metniyle gösterilir — imlası standart metinden birkaç yerde biraz farklıdır. Renkler o baskının kendi işaretlemesidir.',
    source: 'Kaynak', loading: 'Tecvid renkleri yükleniyor…',
    failed: 'Tecvid renkleri yüklenemedi — standart metin gösteriliyor.', retry: 'Tekrar dene',
  },
}

/**
 * Rəng açarı + mənbə + vəziyyət. status: 'loading' | 'ok' | 'error'
 * Vəziyyət sətri aria-live (boş role="alert" yoxdur).
 */
export default function TajweedLegend({ lang, status, onRetry }) {
  const t = pickUi(L, lang, 'en')
  const names = pickUi(RULE_NAMES, lang, 'en')
  return (
    <section className="tj-legend" aria-label={t.key} data-testid="tajweed-legend">
      <p className="tj-legend__status" aria-live="polite">
        {status === 'loading' ? <span className="tj-legend__loading">{t.loading}</span>
          : status === 'error' ? (
            <span className="tj-legend__error">
              {t.failed}{' '}
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onRetry}>{t.retry}</button>
            </span>
          ) : null}
      </p>
      <details className="tj-legend__box">
        <summary className="tj-legend__sum">{t.key}</summary>
        <ul className="tj-legend__list">
          {TAJWEED_RULES.map(k => (
            <li key={k} className="tj-legend__item">
              <span className={`tj-legend__sw tj-${k}`} aria-hidden="true" />
              <span>{names[k]}</span>
            </li>
          ))}
        </ul>
        <p className="tj-legend__note">
          {t.note}{' '}
          {t.source}: <a href="https://quran.com" target="_blank" rel="noopener noreferrer">quran.com</a> (API v4, text_uthmani_tajweed)
        </p>
      </details>
    </section>
  )
}
