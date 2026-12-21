// ═══════════════════════════════════════════════════════
// Əlavə dildə ilk açılışdan dərhal sonra başqa səhifəyə keçid — bütöv lüğət gələnə qədər gözlə
// (src/i18n/load.js → applyUiDictBoot: ilk render lüğətin yalnız açılan səhifəyə lazım olan hissələri
// ilə gedir). Vəd "atılır" — App.jsx-in səhifə Suspense-i keçid startTransition ilə getdiyi üçün KÖHNƏ
// səhifəni ekranda saxlayır, yeni səhifə yarıingiliscə görünmür. Əsas dillərdə və lüğət tam olanda — heç nə.
// ═══════════════════════════════════════════════════════
import { uiDictPending } from './load'

export default function UiDictGate({ page }) {
  const pending = uiDictPending(page)
  if (pending) throw pending
  return null
}
