// ═══════════════════════════════════════════════════════
// QuranAudioHost — Quran səsinin tətbiq səviyyəsindəki yeri (App.jsx, BİR dəfə, səhifələrdən kənarda)
//
// • Mühərrik (QuranAudioEngine) QuranPage tərəfindən qeyd olunur (utils/quranAudioStore) və burada
//   mount olunur — səhifə dəyişəndə <audio> elementləri yaşayır, qiraət davam edir. Mühərrikin
//   kodu QuranPage chunk-ındadır; bu fayl əsas paketdə çox kiçikdir.
// • Mini-pleyer (QuranMiniPlayer) — tənbəl chunk, yalnız dinləmə sessiyası olanda və tam pleyer
//   ekranda olmayanda (oxuyucudan kənarda) yüklənir. Admin və məscid ekranında göstərilmir.
// • İlk render (prerender ilə eyni) — heç nə: mühərrik yoxdur, sessiya yoxdur.
// ═══════════════════════════════════════════════════════
import { Suspense, lazy, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { parsePath } from '../../seo/routes'
import { withChunkRetry } from '../../utils/chunkRetry'
import { subscribe, getEngine, getBinding, getPlayer, getNull, pillVisible } from '../../utils/quranAudioStore'

const QuranMiniPlayer = lazy(withChunkRetry(() => import('./QuranMiniPlayer')))
const BARE = new Set(['admin', 'mosquetv'])

export default function QuranAudioHost() {
  const Engine = useSyncExternalStore(subscribe, getEngine, getNull)
  const binding = useSyncExternalStore(subscribe, getBinding, getNull)
  const player = useSyncExternalStore(subscribe, getPlayer, getNull)
  const { pathname } = useLocation()
  const { key } = parsePath(pathname)
  const onQuran = key === 'quran'
  const show = pillVisible({ player, binding, onQuran, bare: BARE.has(key) })
  return (
    <>
      {Engine ? <Engine binding={binding} onReader={onQuran} /> : null}
      {show ? <Suspense fallback={null}><QuranMiniPlayer player={player} /></Suspense> : null}
    </>
  )
}
