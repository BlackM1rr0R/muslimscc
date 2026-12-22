// ═══════════════════════════════════════════════════════
// "Aşağı çək — yenilə" (hilal) — saf riyaziyyat + yumşaq yeniləmə reyestri.
//
// Yalnız quraşdırılmış PWA-da (display-mode: standalone) və toxunuşlu cihazda işləyir:
// orada brauzerin öz "çək-yenilə"si yoxdur. UI — components/PullToRefresh.jsx.
//
// Yumşaq yeniləmə: səhifə registerSoftRefresh(fn) ilə öz məlumatını yenidən çəkməyi
// təklif edə bilər (məs. /prayer — usePrayerTimes.reload). Ən son qeydə alınan işləyir;
// heç biri yoxdursa (və ya xəta atsa) — səhifə tam yenidən yüklənir.
// tests/unit/pull-refresh.test.js
// ═══════════════════════════════════════════════════════

export const PTR = {
  slop: 10,        // jestin istiqaməti bu məsafədən sonra müəyyən olunur (px)
  threshold: 72,   // göstəricinin bu qədər enməsi yeniləmə üçün kifayətdir (px)
  max: 120,        // göstərici bundan aşağı düşmür (px)
}

/**
 * Jestin növü: 'wait' (hələ bilinmir) | 'pull' (aşağı çəkir) | 'cancel' (yuxarı scroll / üfüqi sürüşmə)
 * Üfüqi hərəkət üstündürsə — mushaf vərəqi, karusellər və s. üçündür, çəkmə başlamır.
 */
export function classifyPull(dx, dy, slop = PTR.slop) {
  const ax = Math.abs(dx), ay = Math.abs(dy)
  if (dy < -slop) return 'cancel'
  if (ax > slop && ax >= ay) return 'cancel'
  if (dy > slop && ay > ax * 1.2) return 'pull'
  return 'wait'
}

/** Barmağın yolu (px) → göstəricinin enməsi (px): "rezin" müqaviməti, max-dan aşağı düşmür */
export function pullDistance(dy, max = PTR.max) {
  if (!(dy > 0)) return 0
  const k = max * 0.8
  return max * (1 - 1 / (1 + dy / k))
}

/** 0…1 — hilalın dolması */
export function pullProgress(d, threshold = PTR.threshold) {
  if (!(d > 0)) return 0
  return Math.min(1, d / threshold)
}

export const shouldRefresh = (d, threshold = PTR.threshold) => d >= threshold

// ── Yumşaq yeniləmə reyestri ──
const handlers = []

/** fn: () => void | Promise — səhifənin öz yeniləməsi. Qaytarır: ləğv funksiyası */
export function registerSoftRefresh(fn) {
  if (typeof fn !== 'function') return () => {}
  const entry = { fn }
  handlers.push(entry)
  return () => {
    const i = handlers.indexOf(entry)
    if (i >= 0) handlers.splice(i, 1)
  }
}

export const hasSoftRefresh = () => handlers.length > 0

/**
 * Yenilə: yumşaq (varsa) və ya tam. Qaytarır: 'soft' | 'reload'
 * reload — testlər üçün (susmaya görə location.reload)
 */
export async function runRefresh(reload = () => { try { window.location.reload() } catch { /* */ } }) {
  const top = handlers[handlers.length - 1]
  if (top) {
    try { await top.fn(); return 'soft' } catch { /* tam yeniləməyə keç */ }
  }
  reload()
  return 'reload'
}

/** Quraşdırılmış tətbiq + toxunuş ekranı (yalnız mount-dan sonra çağırılır) */
export function ptrEligible(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false
  try {
    const mm = (q) => Boolean(win.matchMedia?.(q).matches)
    const standalone = mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || win.navigator?.standalone === true
    const touch = mm('(pointer: coarse)') || (win.navigator?.maxTouchPoints || 0) > 0
    return standalone && touch
  } catch { return false }
}

// Çəkmə bu elementlərin içində başlamır: yazı sahələri, dialoqlar, mushaf səhnəsi (vərəq jesti)
const BLOCK_SEL = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="dialog"], [role="alertdialog"], dialog, [data-no-ptr], .mp-stage'

/** Toxunuş elementdən başlayırsa çəkmə olarmı (DOM — yalnız touchstart-da, scrollY = 0 olanda) */
export function canStartPull(target, doc = document) {
  const root = doc.documentElement
  if (!root) return false
  // Dialoq / panel açıqdır (sürüşmə kilidi)
  if (root.style.overflow === 'hidden' || doc.body?.style.overflow === 'hidden' || doc.body?.classList.contains('panel-open')) return false
  const el = target && target.nodeType === 1 ? target : target?.parentElement
  if (!el) return true
  if (el.closest(BLOCK_SEL)) return false
  // İçəridə öz şaquli scroll-u olan panel (söhbət, siyahı) — çəkmə onun işidir
  const view = doc.defaultView
  for (let n = el; n && n !== doc.body && n !== root; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1) {
      const oy = view?.getComputedStyle(n).overflowY
      if (oy === 'auto' || oy === 'scroll') return false
    }
  }
  return true
}
