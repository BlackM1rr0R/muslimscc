// ═══════════════════════════════════════════════════════
// Klaviatura qısayolları pəncərəsi — "?" (yazı sahəsindən kənarda) açır (Header.jsx).
// Siyahı: utils/shortcuts.js (yalnız saytda həqiqətən işləyən qısayollar, sahəyə görə qruplanıb).
// Əlçatanlıq: role=dialog + aria-modal, başlıqla adlanır, fokus tələsi, Esc, fokus geri qayıdır.
// Tənbəl chunk — yalnız açılanda yüklənir.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../contexts/LangContext'
import Icon from './Icon'
import { useBackToClose } from '../utils/useBackToClose'
import { pickUi } from '../utils/uiText'
import { SHORTCUT_GROUPS, modLabel } from '../utils/shortcuts'
import '../styles/KeyboardShortcuts.css'

const L = {
  az: {
    title: 'Klaviatura qısayolları', lead: 'Yazı sahəsində olmayanda işləyir.', close: 'Bağla', then: 'sonra', or: 'və ya',
    pageHelp: 'Bu səhifə necə işləyir?',
    space: 'Boşluq',
    g_global: 'Hər yerdə', g_nav: 'Menyu və siyahılar', g_quran: 'Quran oxuyucusu', g_mushaf: 'Mushaf', g_reading: 'Oxu pəncərələri', g_tawaf: 'Təvaf simulyatoru',
    search: 'Axtarışı aç', help: 'Bu siyahını göstər', goQuran: 'Qurana keç', goPrayer: 'Namaz vaxtlarına keç', goHadith: 'Hədislərə keç',
    close_: 'Pəncərəni və ya menyunu bağla', navMove: 'Bəndlər arasında keç', navMenu: 'Yan paneldəki bəndin əməliyyatları',
    play: 'Qiraəti oxut və ya dayandır', ayah: 'Əvvəlki və ya növbəti ayə', jump: 'Ayəyə keç (surə açıq ikən)', zen: 'Zen rejimi: oxut, ayə, çıxış',
    mushafPages: 'Vərəqi çevir (sol — növbəti səhifə)', readerNav: 'Əvvəlki və ya növbəti', flip: 'Kartı çevir (99 ad)',
    tawafStep: 'İrəli addım', tawafBack: 'Geri addım', tawafLap: 'Dövrəni tamamla',
  },
  en: {
    title: 'Keyboard shortcuts', lead: 'They work when you are not typing in a field.', close: 'Close', then: 'then', or: 'or',
    pageHelp: 'How does this page work?',
    space: 'Space',
    g_global: 'Everywhere', g_nav: 'Menus and lists', g_quran: 'Quran reader', g_mushaf: 'Mushaf', g_reading: 'Reading windows', g_tawaf: 'Tawaf simulator',
    search: 'Open search', help: 'Show this list', goQuran: 'Go to the Quran', goPrayer: 'Go to prayer times', goHadith: 'Go to hadith',
    close_: 'Close a window or menu', navMove: 'Move between items', navMenu: 'Actions for a side panel item',
    play: 'Play or pause the recitation', ayah: 'Previous or next ayah', jump: 'Go to an ayah (when a surah is open)', zen: 'Zen mode: play, ayah, exit',
    mushafPages: 'Turn the page (left is the next page)', readerNav: 'Previous or next', flip: 'Flip a card (99 Names)',
    tawafStep: 'Step forward', tawafBack: 'Step back', tawafLap: 'Complete a circuit',
  },
  ru: {
    title: 'Сочетания клавиш', lead: 'Работают, когда вы не вводите текст в поле.', close: 'Закрыть', then: 'затем', or: 'или',
    pageHelp: 'Как работает эта страница?',
    space: 'Пробел',
    g_global: 'Везде', g_nav: 'Меню и списки', g_quran: 'Чтение Корана', g_mushaf: 'Мусхаф', g_reading: 'Окна чтения', g_tawaf: 'Симулятор тавафа',
    search: 'Открыть поиск', help: 'Показать этот список', goQuran: 'Перейти к Корану', goPrayer: 'Перейти к времени намаза', goHadith: 'Перейти к хадисам',
    close_: 'Закрыть окно или меню', navMove: 'Перемещение по пунктам', navMenu: 'Действия для пункта боковой панели',
    play: 'Воспроизвести или приостановить чтение', ayah: 'Предыдущий или следующий аят', jump: 'Перейти к аяту (когда открыта сура)', zen: 'Режим дзен: воспроизведение, аят, выход',
    mushafPages: 'Перевернуть страницу (влево — следующая)', readerNav: 'Предыдущий или следующий', flip: 'Перевернуть карточку (99 имён)',
    tawafStep: 'Шаг вперёд', tawafBack: 'Шаг назад', tawafLap: 'Завершить круг',
  },
  ar: {
    title: 'اختصارات لوحة المفاتيح', lead: 'تعمل حين لا تكتب في حقل.', close: 'إغلاق', then: 'ثم', or: 'أو',
    pageHelp: 'كيف تعمل هذه الصفحة؟',
    space: 'مسافة',
    g_global: 'في كل مكان', g_nav: 'القوائم', g_quran: 'قارئ القرآن', g_mushaf: 'المصحف', g_reading: 'نوافذ القراءة', g_tawaf: 'محاكي الطواف',
    search: 'فتح البحث', help: 'عرض هذه القائمة', goQuran: 'الانتقال إلى القرآن', goPrayer: 'الانتقال إلى مواقيت الصلاة', goHadith: 'الانتقال إلى الحديث',
    close_: 'إغلاق نافذة أو قائمة', navMove: 'التنقل بين العناصر', navMenu: 'إجراءات عنصر في اللوحة الجانبية',
    play: 'تشغيل التلاوة أو إيقافها مؤقتًا', ayah: 'الآية السابقة أو التالية', jump: 'الانتقال إلى آية (عند فتح سورة)', zen: 'وضع التأمل: تشغيل، آية، خروج',
    mushafPages: 'قلب الصفحة (اليسار للصفحة التالية)', readerNav: 'السابق أو التالي', flip: 'قلب البطاقة (الأسماء الحسنى)',
    tawafStep: 'خطوة إلى الأمام', tawafBack: 'خطوة إلى الخلف', tawafLap: 'إكمال شوط',
  },
  tr: {
    title: 'Klavye kısayolları', lead: 'Bir alana yazı yazmıyorken çalışır.', close: 'Kapat', then: 'sonra', or: 'veya',
    pageHelp: 'Bu sayfa nasıl çalışır?',
    space: 'Boşluk',
    g_global: 'Her yerde', g_nav: 'Menüler ve listeler', g_quran: 'Kuran okuyucu', g_mushaf: 'Mushaf', g_reading: 'Okuma pencereleri', g_tawaf: 'Tavaf simülatörü',
    search: 'Aramayı aç', help: 'Bu listeyi göster', goQuran: 'Kuran’a git', goPrayer: 'Namaz vakitlerine git', goHadith: 'Hadislere git',
    close_: 'Pencereyi veya menüyü kapat', navMove: 'Öğeler arasında gez', navMenu: 'Yan paneldeki öğenin işlemleri',
    play: 'Kıraati oynat veya duraklat', ayah: 'Önceki veya sonraki ayet', jump: 'Ayete git (sure açıkken)', zen: 'Zen modu: oynat, ayet, çıkış',
    mushafPages: 'Sayfayı çevir (sol — sonraki sayfa)', readerNav: 'Önceki veya sonraki', flip: 'Kartı çevir (99 isim)',
    tawafStep: 'İleri adım', tawafBack: 'Geri adım', tawafLap: 'Şavtı tamamla',
  },
}

const GROUP_ICON = { global: 'search', nav: 'list', quran: 'quran', mushaf: 'mushaf', reading: 'learn', tawaf: 'hajjguide' }
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Düymənin görünən adı (Mod → Ctrl / ⌘, Space → dildə) */
function keyText(k, l, isMac) {
  if (k === 'Mod') return modLabel(isMac)
  if (k === 'Space') return l.space
  return k
}

function Keys({ alts, l, isMac }) {
  return (
    <span className="kbs__keys" dir="ltr">
      {alts.map((seq, i) => (
        <span key={i} className="kbs__alt">
          {i > 0 && <span className="kbs__sep">{l.or}</span>}
          {seq.map((k, j) => (
            <span key={j} className="kbs__seq">
              {j > 0 && <span className="kbs__sep">{seq[0] === 'G' ? l.then : '+'}</span>}
              <kbd className="kbs__kbd">{keyText(k, l, isMac)}</kbd>
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

export default function KeyboardShortcuts({ onClose, onPageHelp }) {
  const { lang } = useLang()
  const l = pickUi(L, lang)
  const panelRef = useRef(null)
  const returnRef = useRef(null)
  // Mac — yalnız mount-dan sonra (pəncərə onsuz da yalnız klientdə açılır)
  const [isMac, setIsMac] = useState(false)
  useEffect(() => { setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '')) }, [])
  useBackToClose(true, onClose)

  // Fokus, sürüşmə kilidi, Esc, Tab tələsi (PageHelp ilə eyni)
  useEffect(() => {
    returnRef.current = document.activeElement
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }))
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      root.style.overflow = prev
      const el = returnRef.current
      if (el && document.contains(el)) el.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return createPortal(
    <div className="ui-dialog-backdrop kbs-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={panelRef} className="ui-dialog kbs" role="dialog" aria-modal="true" aria-labelledby="kbs-ttl" aria-describedby="kbs-lead"
        tabIndex={-1} data-testid="kbd-shortcuts">
        <div className="ui-dialog__head">
          <span className="ui-icon-tile kbs__ic" aria-hidden="true"><Icon name="keyboard" /></span>
          <div className="kbs__titles">
            <h2 id="kbs-ttl" className="ui-dialog__title">{l.title}</h2>
            <p id="kbs-lead" className="kbs__lead">{l.lead}</p>
          </div>
          <button type="button" className="ui-icon-btn" onClick={onClose} aria-label={l.close} title={l.close}><Icon name="close" /></button>
        </div>
        <div className="ui-dialog__body kbs__body">
          {SHORTCUT_GROUPS.map(g => (
            <section key={g.id} className="kbs__group" aria-labelledby={`kbs-g-${g.id}`}>
              <h3 id={`kbs-g-${g.id}`} className="kbs__h"><Icon name={GROUP_ICON[g.id] || 'info'} size={16} /> {l[`g_${g.id}`]}</h3>
              <dl className="kbs__list">
                {g.items.map(it => (
                  <div key={it.id} className="kbs__row">
                    <dt className="kbs__label">{l[it.id === 'close' ? 'close_' : it.id]}</dt>
                    <dd className="kbs__val"><Keys alts={it.keys} l={l} isMac={isMac} /></dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        {onPageHelp && (
          <div className="ui-dialog__foot kbs__foot">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" aria-haspopup="dialog"
              onClick={() => { onClose(); requestAnimationFrame(onPageHelp) }}>
              <Icon name="info" size={16} className="ui-btn__icon" /> {l.pageHelp}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
