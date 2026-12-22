// ═══════════════════════════════════════════════════════
// Hind-Pakistan (IndoPak) yazısı (/quran oxuyucusu) — TƏNBƏL hissə: şrift + stillər + qeyd
//
//   import('./IndoPak') → { default: IndoPakNote }
//
// • Məlumat: public/data/quran-indopak/<n>.json (utils/quranScript.js → fetchIndopak), surə üzrə,
//   yalnız oxucu "IndoPak" seçəndə. Şrift (DigitalKhatt IndoPak, OFL 1.1) styles/IndoPak.css-dədir —
//   bu modul yüklənməyincə brauzer onu heç istəmir.
// • Mətnin mənbəyi və lisenziyası: public/data/quran-indopak/SOURCE.txt, /licenses səhifəsi.
// • Vəziyyət sətri aria-live (boş role="alert" yoxdur).
// ═══════════════════════════════════════════════════════
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import '../../styles/IndoPak.css'

const L = {
  az: {
    loading: 'Hind-Pakistan yazısı yüklənir…',
    failed: 'Hind-Pakistan yazısı yüklənmədi — Osmani yazısı göstərilir.', retry: 'Yenidən cəhd et',
    fatiha: 'Bu Hind-Pakistan mushafında Fatihənin ayələri fərqli nömrələnib (Bəsmələ ayə sayılmır), ona görə Fatihə Osmani yazısında göstərilir.',
    views: 'Təcvid rəngləri, sözbəsöz dinləmə və söz menyusu Osmani yazısı ilə işləyir.',
    tajweed: 'Təcvid rəngləri açıq olduğu üçün ayələr Osmani yazısındadır.',
    source: 'Mətn və şrift: DigitalKhatt IndoPak (mətn — CC BY 4.0, şrift — OFL 1.1). Hərflər dəyişdirilməyib.',
  },
  en: {
    loading: 'Loading the IndoPak script…',
    failed: 'The IndoPak script could not be loaded — showing the Uthmani script.', retry: 'Try again',
    fatiha: 'In this IndoPak mushaf the verses of Al-Fatiha are numbered differently (the Basmala is not counted as a verse), so Al-Fatiha is shown in the Uthmani script.',
    views: 'Tajweed colours, word-by-word listening and the word menu use the Uthmani script.',
    tajweed: 'Tajweed colours are on, so the verses are shown in the Uthmani script.',
    source: 'Text and font: DigitalKhatt IndoPak (text CC BY 4.0, font OFL 1.1). The letters are unchanged.',
  },
  ru: {
    loading: 'Загрузка индо-пакистанского письма…',
    failed: 'Не удалось загрузить индо-пакистанское письмо — показано письмо Усмани.', retry: 'Повторить',
    fatiha: 'В этом индо-пакистанском мусхафе аяты суры «Аль-Фатиха» пронумерованы иначе (басмала не считается аятом), поэтому «Аль-Фатиха» показана письмом Усмани.',
    views: 'Цвета таджвида, прослушивание по словам и меню слова работают с письмом Усмани.',
    tajweed: 'Включены цвета таджвида, поэтому аяты показаны письмом Усмани.',
    source: 'Текст и шрифт: DigitalKhatt IndoPak (текст — CC BY 4.0, шрифт — OFL 1.1). Буквы не изменены.', // lang-ok[DigitalKhatt,IndoPak]: ad (brend)
  },
  ar: {
    loading: 'جارٍ تحميل الرسم الهندي الباكستاني…',
    failed: 'تعذّر تحميل الرسم الهندي الباكستاني — يُعرض الرسم العثماني.', retry: 'أعد المحاولة',
    fatiha: 'تختلف في هذا المصحف الهندي الباكستاني أرقام آيات الفاتحة (فالبسملة لا تُعدّ آية)، لذا تُعرض الفاتحة بالرسم العثماني.',
    views: 'ألوان التجويد والاستماع كلمةً كلمة وقائمة الكلمة تعمل بالرسم العثماني.',
    tajweed: 'ألوان التجويد مفعّلة، لذا تُعرض الآيات بالرسم العثماني.',
    source: 'النص والخط: DigitalKhatt IndoPak (النص CC BY 4.0، والخط OFL 1.1). لم تُغيَّر الحروف.', // lang-ok[DigitalKhatt,IndoPak]: ad (brend)
  },
  tr: {
    loading: 'Hint-Pakistan yazısı yükleniyor…',
    failed: 'Hint-Pakistan yazısı yüklenemedi — Osmanî yazı gösteriliyor.', retry: 'Tekrar dene',
    fatiha: 'Bu Hint-Pakistan mushafında Fâtiha’nın ayetleri farklı numaralanmıştır (Besmele ayet sayılmaz), bu yüzden Fâtiha Osmanî yazıyla gösterilir.',
    views: 'Tecvid renkleri, kelime kelime dinleme ve kelime menüsü Osmanî yazıyla çalışır.',
    tajweed: 'Tecvid renkleri açık olduğu için ayetler Osmanî yazıyla gösteriliyor.',
    source: 'Metin ve yazı tipi: DigitalKhatt IndoPak (metin CC BY 4.0, yazı tipi OFL 1.1). Harfler değiştirilmemiştir.',
  },
}

const SRC_URL = 'https://qul.tarteel.ai/resources/quran-script/digital-khatt-indopak-script-ayah-by-ayah'

/**
 * Seçicinin altındakı qeyd: vəziyyət (yüklənir / xəta), Fatihə və təcvid qeydi, Osmani ilə işləyən
 * görünüşlər, mənbə. status: 'loading' | 'ok' | 'error' | 'unsupported' | 'tajweed'
 */
export default function IndoPakNote({ lang, status, onRetry }) {
  const t = pickUi(L, lang, 'en')
  return (
    <div className="ip-note" data-testid="indopak-note">
      <p className="ip-note__status" aria-live="polite">
        {status === 'loading' ? <span>{t.loading}</span>
          : status === 'error' ? (
            <span className="ip-note__error">
              <Icon name="alert" size={14} />{t.failed}{' '}
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onRetry}>{t.retry}</button>
            </span>
          ) : status === 'unsupported' ? <span>{t.fatiha}</span>
          : status === 'tajweed' ? <span>{t.tajweed}</span>
          : null}
      </p>
      <ul className="ip-note__list">
        <li><Icon name="info" size={14} /><span>{t.views}</span></li>
        <li><Icon name="link" size={14} /><span><a href={SRC_URL} target="_blank" rel="noopener noreferrer">{t.source}</a></span></li>
      </ul>
    </div>
  )
}
