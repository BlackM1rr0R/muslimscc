// ═══════════════════════════════════════════════════════
// Daxili keçid önbaxışının kartı (2026-12-22) — LinkPreviewHost-un tənbəl chunk-ı (ilk hover / fokus / uzun basış).
//   ayə  — components/quote/content → fetchAyah (alquran.cloud — QuranPage ilə eyni mənbə; sessionStorage keşi);
//          tərcümə: əsas dildə VERSE_EDITIONS, əlavə dildə QuranPage-in nəşri (EXTRA_LANGS[dil].quran), yoxdursa ingiliscə.
//   hədis — utils/hadithData → loadHadithRow (baş + yalnız lazımi hissə; yeni şəbəkə API-si yoxdur). Ərəb mətni —
//          saytdakı matn (isnadsız, splitHadithAr); tərcümə — hadithTr: HadeethEnc istinadı ilə, AI tərcüməsi etiketlə.
// Mətn qısaldılmır (HadeethEnc lisenziyası) — uzun mətn CSS ilə görünüşdə kəsilir (line-clamp).
// Hərəkəti azalt (sistem / sayt paneli) — kart animasiyasız, dərhal görünür.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { pickUi } from '../utils/uiText'
import { fetchAyah } from './quote/content'
import { loadHadithRow } from '../utils/hadithData'
import { splitHadithAr, dropMatnMarkers } from '../utils/hadithMatn'
import { hadithTr, mtLabel, mtLabelLang } from '../utils/hadithMt'
import { HE_CREDIT } from '../utils/heCredit'
import { localizeSource } from '../utils/sourceNames'
import { stripTranslationNotes } from '../utils/quranText'
import { EXTRA_LANGS } from '../seo/langs'
import { placeCard } from '../utils/linkPreview'
import { isReduced } from '../motion/reduced'
import '../styles/LinkPreview.css'

export const T = {
  az: { ayah: 'Ayə', hadith: 'Hədis', loading: 'Yüklənir…', error: 'Önbaxış yüklənmədi' },
  en: { ayah: 'Ayah', hadith: 'Hadith', loading: 'Loading…', error: 'Preview unavailable' },
  ru: { ayah: 'Аят', hadith: 'Хадис', loading: 'Загрузка…', error: 'Предпросмотр недоступен' },
  tr: { ayah: 'Ayet', hadith: 'Hadis', loading: 'Yükleniyor…', error: 'Önizleme yüklenemedi' },
  ar: { ayah: 'آية', hadith: 'حديث', loading: 'جارٍ التحميل…', error: 'تعذّر عرض المعاينة' },
}

/** Ayənin tərcümə nəşri və onun dili: əsas dil — '' (fetchAyah özü seçir); əlavə dil — QuranPage-in nəşri, yoxdursa en. */
export function ayahEdition(lang) {
  if (['az', 'en', 'ru', 'tr', 'ar'].includes(lang)) return { edition: '', trLang: lang }
  const ed = EXTRA_LANGS[lang]?.quran
  return ed ? { edition: ed, trLang: lang } : { edition: 'en.asad', trLang: 'en' }
}

/** Hədəfin məlumatı → { ar, ref, tr, trLang, note } (Promise). Tapılmasa — null. */
export async function loadPreview(target, lang, signal) {
  if (target.kind === 'ayah') {
    const { edition, trLang } = ayahEdition(lang)
    const d = await fetchAyah(target.s, target.a, lang, signal, edition)
    const text = lang === 'ar' ? '' : (EXTRA_LANGS[lang]?.notes ? stripTranslationNotes(d.text) : d.text)
    return { ar: d.ar, ref: d.ref, tr: text, trLang, note: '' }
  }
  const row = await loadHadithRow(lang, target.id)
  if (!row) return null
  const p = splitHadithAr(String(row.ar || ''), row.m, row.id)
  const tr = hadithTr(row, lang)
  const note = !tr ? '' : tr.kind === 'he' ? pickUi(HE_CREDIT, lang, 'en').by : mtLabel(tr.lang)
  return {
    ar: dropMatnMarkers(p.matn) || dropMatnMarkers(row.ar),
    ref: localizeSource(row.source, lang),
    tr: tr ? tr.text : '', trLang: tr ? tr.lang : lang, note, noteLang: tr && tr.kind === 'mt' ? mtLabelLang(tr.lang) : undefined,
  }
}

export default function LinkPreviewCard({ id, lang, target, rect, mode }) {
  const t = pickUi(T, lang, 'en')
  const [st, setSt] = useState({ status: 'loading', data: null })

  useEffect(() => {
    const ctrl = new AbortController()
    loadPreview(target, lang, ctrl.signal)
      .then((data) => { if (!ctrl.signal.aborted) setSt(data ? { status: 'ok', data } : { status: 'error', data: null }) })
      .catch(() => { if (!ctrl.signal.aborted) setSt({ status: 'error', data: null }) })
    return () => ctrl.abort()
  }, [target, lang])

  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  const pos = placeCard(rect, window.innerWidth, window.innerHeight, { rtl })
  const instant = isReduced()
  const d = st.data
  return (
    <div id={id} role="tooltip" data-testid="link-preview" data-mode={mode} aria-busy={st.status === 'loading' || undefined}
      className={`lp${instant ? ' lp--instant' : ''}${pos.bottom != null ? ' lp--above' : ''}`} style={pos}>
      <p className="lp__kind">
        {target.kind === 'ayah' ? t.ayah : t.hadith}
        {d?.ref ? <span className="lp__ref"> · {d.ref}</span> : null}
      </p>
      {st.status === 'loading' && <p className="lp__status">{t.loading}</p>}
      {st.status === 'error' && <p className="lp__status">{t.error}</p>}
      {d && (
        <>
          <p className={`lp__ar ui-arabic${target.kind === 'ayah' ? ' lp__ar--quran' : ''}`} lang="ar" dir="rtl" data-testid="link-preview-ar">{d.ar}</p>
          {d.tr && <p className="lp__tr" lang={d.trLang} dir="auto" data-testid="link-preview-tr">{d.tr}</p>}
          {d.note && <p className="lp__note" lang={d.noteLang}>{d.note}</p>}
        </>
      )}
    </div>
  )
}
