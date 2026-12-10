// ═══════════════════════════════════════════════════════
// useNavPersonal — menyunun şəxsi hissəsi (bərkidilənlər, arxiv, son açılanlar) React üçün.
//
// • Prerender və ilk render-də BOŞ vəziyyət (localStorage oxunmur) — yaddaş mount-dan sonra,
//   boyamadan əvvəl (useLayoutEffect) oxunur: ekranda boş → dolu "sıçrayışı" görünmür.
// • Yan panel və çəkmə menyu eyni vərəqdə ayrı nüsxələrdir: dəyişiklik window hadisəsi ilə
//   (NAV_PREFS_EVENT), başqa vərəq / sinxronizasiya isə "storage" hadisəsi ilə gəlir.
// • Yazmazdan əvvəl yaddaşdakı ən təzə dəyər oxunur (oxu → dəyiş → yaz): başqa vərəqin
//   dəyişikliyi üzərinə yazılmır.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import {
  NAV_PREFS_KEY, NAV_RECENT_KEY, NAV_PREFS_EVENT,
  emptyPrefs, emptyRecent, readPrefs, readRecent, writePrefs, writeRecent, addRecent,
} from '../utils/navPersonal'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Eyni açar bu qədər vaxt ərzində təkrar yazılmır (yan panel + çəkmə menyu eyni anda qeyd edir)
const RECENT_DEDUP_MS = 3000

export default function useNavPersonal() {
  const [prefs, setPrefs] = useState(emptyPrefs)
  const [recent, setRecent] = useState(emptyRecent)
  const [ready, setReady] = useState(false)

  useIsoLayoutEffect(() => {
    setPrefs(readPrefs())
    setRecent(readRecent())
    setReady(true)
    const onChange = (e) => {
      const key = e?.detail?.key ?? e?.key
      // storage hadisəsində key=null — yaddaş tam təmizlənib
      if (key == null || key === NAV_PREFS_KEY) setPrefs(readPrefs())
      if (key == null || key === NAV_RECENT_KEY) setRecent(readRecent())
    }
    window.addEventListener(NAV_PREFS_EVENT, onChange)
    window.addEventListener('storage', onChange)
    return () => {
      window.removeEventListener(NAV_PREFS_EVENT, onChange)
      window.removeEventListener('storage', onChange)
    }
  }, [])

  /** fn(ən təzə prefs) → yeni prefs; dəyişməyibsə yazılmır. Nəticə qaytarılır. */
  const updatePrefs = useCallback((fn) => {
    const cur = readPrefs()
    const next = fn(cur)
    if (next && next !== cur && JSON.stringify(next) !== JSON.stringify(cur)) writePrefs(next)
    setPrefs(readPrefs())
    return next
  }, [])

  /** Açılan bölməni «Son açdıqlarım»a yaz */
  const recordRecent = useCallback((key) => {
    const cur = readRecent()
    const top = cur.l[0]
    if (top && top.k === key && Date.now() - top.t < RECENT_DEDUP_MS) return
    writeRecent(addRecent(cur, key))
  }, [])

  return { prefs, recent, ready, updatePrefs, recordRecent }
}
