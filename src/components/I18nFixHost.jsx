// ═══════════════════════════════════════════════════════
// I18nFixHost — "Tərcüməni düzəlt" seçim rejiminin qlobal hostu (App.jsx, hər səhifədə)
// "qm-i18n-fix" hadisəsi (utils/i18nFix → openI18nFix; düymə PageHelp-dədir) rejimi açır.
// Yalnız əlavə dilin lüğəti yüklənibsə; özü (I18nFix) tənbəl chunk-dır. Prerender = ilk render: heç nə.
// Səhifə dəyişəndə rejim bağlanır.
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { I18N_FIX_EVENT } from '../utils/i18nFix'
import { uiDictLang } from '../utils/uiText'

const NONE = { default: () => null }
const I18nFix = lazy(() => import('./I18nFix').catch(() => NONE))

export default function I18nFixHost({ page }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => { if (uiDictLang()) setOpen(true) }
    window.addEventListener(I18N_FIX_EVENT, on)
    return () => window.removeEventListener(I18N_FIX_EVENT, on)
  }, [])
  useEffect(() => { setOpen(false) }, [page])
  const close = useCallback(() => setOpen(false), [])
  if (!open) return null
  return (
    <Suspense fallback={null}>
      <I18nFix onClose={close} />
    </Suspense>
  )
}
