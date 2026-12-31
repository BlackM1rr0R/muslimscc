// Bayram pəncərəsini açan düymə üçün ortaq vəziyyət: tənbəl yüklənən pəncərə, bağlananda fokus düyməyə qayıdır.
//   const { btnRef, open, show, dialog } = useEidDialog(eid)
import { lazy, Suspense, useCallback, useRef, useState } from 'react'

const EidCardDialog = lazy(() => import('./EidCardDialog'))

export function useEidDialog(eid) {
  const btnRef = useRef(null)
  const [open, setOpen] = useState(false)
  const show = useCallback(() => setOpen(true), [])
  const hide = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => btnRef.current?.focus())
  }, [])
  const dialog = open && eid ? <Suspense fallback={null}><EidCardDialog eid={eid} onClose={hide} /></Suspense> : null
  return { btnRef, open, show, dialog }
}
