// ═══════════════════════════════════════════════════════
// Dinləmə oxuyucudan kənarda bitəndə — mini-pleyerin yerində "Surənin sonu" kartı
// (QuranAudioHost tənbəl yükləyir). Bağla / növbəti surə → siqnal təmizlənir (utils/quranAudioStore).
// Kart görünəndə fokus dəyişmir (istifadəçi başqa işdədir); Escape kartı bağlayır.
// ═══════════════════════════════════════════════════════
import { useEffect } from 'react'
import { useLang } from '../../contexts/LangContext'
import { surahLabel } from '../hifz/surahLabel'
import { clearFinished } from '../../utils/quranAudioStore'
import SurahFinishCard from './SurahFinishCard'

export default function SurahFinishFloat({ surah }) {
  const { lang, siteLang } = useLang()
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      // Yalnız fokus kartın içindədirsə — başqa dialoqların Escape-inə qarışmasın
      if (document.activeElement?.closest?.('[data-testid="surah-finish-float"]')) clearFinished()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const close = () => {
    clearFinished()
    try { document.getElementById('qm-main')?.focus({ preventScroll: true }) } catch { /* */ }
  }
  return (
    <SurahFinishCard variant="float" surah={surah} lang={lang} siteLang={siteLang || lang}
      title={surahLabel(surah, lang) || String(surah)} nextTitle={surah < 114 ? surahLabel(surah + 1, lang) : ''}
      onNext={null} onClose={close} onNavigate={clearFinished} />
  )
}
