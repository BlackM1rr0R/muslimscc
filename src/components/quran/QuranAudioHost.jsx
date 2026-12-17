// ═══════════════════════════════════════════════════════
// QuranAudioHost — Quran səsinin tətbiq səviyyəsindəki yeri (App.jsx, BİR dəfə, səhifələrdən kənarda)
//
// • Mühərrik (QuranAudioEngine) QuranPage tərəfindən qeyd olunur (utils/quranAudioStore) və burada
//   mount olunur — səhifə dəyişəndə <audio> elementləri yaşayır, qiraət davam edir. Mühərrikin
//   kodu QuranPage chunk-ındadır; bu fayl əsas paketdə çox kiçikdir.
// • Mini-pleyer (QuranMiniPlayer) — tənbəl chunk, yalnız dinləmə sessiyası olanda və tam pleyer
//   ekranda olmayanda (oxuyucudan kənarda) yüklənir. Admin və məscid ekranında göstərilmir.
// • Dinləmə oxuyucudan kənarda (və ya başqa surənin oxuyucusunda) sona çatanda mini-pleyerin
//   yerində "Surənin sonu" kartı (SurahFinishFloat — tənbəl chunk); bağlananda / yeni dinləmədə gedir.
// • İlk render (prerender ilə eyni) — heç nə: mühərrik yoxdur, sessiya yoxdur.
// ═══════════════════════════════════════════════════════
import { Suspense, lazy, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { parsePath } from '../../seo/routes'
import { withChunkRetry } from '../../utils/chunkRetry'
import { subscribe, getEngine, getBinding, getPlayer, getNull, getFinished, pillVisible, finishVisible } from '../../utils/quranAudioStore'

const QuranMiniPlayer = lazy(withChunkRetry(() => import('./QuranMiniPlayer')))
const SurahFinishFloat = lazy(withChunkRetry(() => import('./SurahFinishFloat')))
const BARE = new Set(['admin', 'mosquetv'])

export default function QuranAudioHost() {
  const Engine = useSyncExternalStore(subscribe, getEngine, getNull)
  const binding = useSyncExternalStore(subscribe, getBinding, getNull)
  const player = useSyncExternalStore(subscribe, getPlayer, getNull)
  const finished = useSyncExternalStore(subscribe, getFinished, getNull)
  const { pathname } = useLocation()
  const { key } = parsePath(pathname)
  const onQuran = key === 'quran'
  const show = pillVisible({ player, binding, onQuran, bare: BARE.has(key) })
  const showFinish = !show && finishVisible({ finished, player, binding, onQuran, bare: BARE.has(key) })
  return (
    <>
      {Engine ? <Engine binding={binding} onReader={onQuran} /> : null}
      {show ? <Suspense fallback={null}><QuranMiniPlayer player={player} /></Suspense> : null}
      {showFinish ? <Suspense fallback={null}><SurahFinishFloat surah={finished.surah} /></Suspense> : null}
    </>
  )
}
