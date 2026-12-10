// ═══════════════════════════════════════════════════════
// Admin: «Tərcümə təklifləri» — 44 əlavə dilin interfeys tərcüməsi üçün ziyarətçi təklifləri
// (server/i18nSuggest.js; YALNIZ baş admin — server də yoxlayır)
//   GET  /api/admin/i18n-suggestions?status=&lang=  · POST …/:id { action, text? }
//   GET  …/export  · POST …/applied { ids }
// Dillərə görə qruplanır; cari tərcümə (sayt build-indəki lüğət, src/i18n/<dil>.json) və təklif yan-yana.
// Təsdiq SAYTI DƏYİŞMİR: «Təsdiqlənənlər» → JSON ixrac → `node scripts/apply-i18n-suggestions.mjs <fayl>`
// → commit + CI (prerender olunmuş səhifələr də yenilənir) → paneldə «Tətbiq olundu».
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { AdminHeader, AdminEmpty, AdminAlert } from './AdminUi'
import Icon from '../Icon'
import { apiFetch } from '../../api/http'
import { pickUi } from '../../utils/uiText'
import { loadUiDict } from '../../i18n/load'
import { structureDiff } from '../../utils/i18nCheck'
import { EXTRA_LANGS } from '../../seo/langs'

const LABELS = {
  az: {
    title: 'Tərcümə təklifləri', sub: '44 əlavə dildə ziyarətçilərin interfeys tərcüməsinə düzəlişləri', refresh: 'Yenilə',
    st: { pending: 'Gözləyir', approved: 'Təsdiqlənib', rejected: 'Rədd edilib', applied: 'Tətbiq olunub' },
    allLangs: 'Bütün dillər', langFilter: 'Dil', none: 'Təklif yoxdur', error: 'Yükləmək alınmadı',
    orig: 'İngiliscə', current: 'Cari tərcümə', proposed: 'Təklif', same: 'Lüğətdə artıq belədir', gone: 'Bu açar lüğətdə artıq yoxdur',
    approve: 'Təsdiqlə', reject: 'Rədd et', edit: 'Düzəlt', editApprove: 'Düzəldib təsdiqlə', cancel: 'Ləğv et', failed: 'Alınmadı',
    exportBtn: 'Təsdiqlənənləri ixrac et (JSON)', markApplied: 'İxrac olunanları «tətbiq olunub» kimi işarələ',
    howTo: (cmd) => `Təsdiq sayta özbaşına düşmür: ixrac faylını repoda «${cmd}» ilə lüğətə yazın, commit edin; yeni versiya yayılandan sonra burada «tətbiq olunub» kimi işarələyin.`,
    struct: 'Quruluş cari tərcümədən fərqlidir', diff: { links: 'linklər', bold: 'qalın yazı', placeholders: 'yer tutucular' }, rejectAll: (n) => `Bu dilin gözləyən bütün təkliflərini rədd et (${n})`, confirmRejectAll: (name) => `${name}: gözləyən bütün təkliflər rədd edilsin?`, rejected: 'Rədd edildi',
    exported: 'İxrac olundu', marked: 'İşarələndi', capped: 'Yalnız ilk 500 göstərilir',
  },
  en: {
    title: 'Translation suggestions', sub: 'Visitors’ fixes to the interface translation in the 44 extra languages', refresh: 'Refresh',
    st: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', applied: 'Applied' },
    allLangs: 'All languages', langFilter: 'Language', none: 'No suggestions', error: 'Could not load',
    orig: 'English', current: 'Current translation', proposed: 'Suggestion', same: 'The dictionary already has this', gone: 'This key is no longer in the dictionary',
    approve: 'Approve', reject: 'Reject', edit: 'Edit', editApprove: 'Edit and approve', cancel: 'Cancel', failed: 'Failed',
    exportBtn: 'Export approved (JSON)', markApplied: 'Mark exported items as applied',
    howTo: (cmd) => `Approval does not change the site by itself: apply the export file in the repo with “${cmd}”, commit it, and after the new version is live mark the items as applied here.`,
    struct: 'Structure differs from the current translation', diff: { links: 'links', bold: 'bold text', placeholders: 'placeholders' }, rejectAll: (n) => `Reject all pending suggestions in this language (${n})`, confirmRejectAll: (name) => `${name}: reject all pending suggestions?`, rejected: 'Rejected',
    exported: 'Exported', marked: 'Marked', capped: 'Only the first 500 are shown',
  },
  ru: {
    title: 'Предложения по переводу', sub: 'Исправления перевода интерфейса от посетителей на 44 дополнительных языках', refresh: 'Обновить',
    st: { pending: 'Ожидают', approved: 'Одобрены', rejected: 'Отклонены', applied: 'Применены' },
    allLangs: 'Все языки', langFilter: 'Язык', none: 'Предложений нет', error: 'Не удалось загрузить',
    orig: 'Английский', current: 'Текущий перевод', proposed: 'Предложение', same: 'В словаре уже так', gone: 'Этого ключа уже нет в словаре',
    approve: 'Одобрить', reject: 'Отклонить', edit: 'Исправить', editApprove: 'Исправить и одобрить', cancel: 'Отмена', failed: 'Не удалось',
    exportBtn: 'Экспорт одобренных (JSON)', markApplied: 'Отметить экспортированные как применённые',
    howTo: (cmd) => `Одобрение само по себе сайт не меняет: примените файл экспорта в репозитории командой «${cmd}», сделайте коммит, а после выхода новой версии отметьте здесь предложения как применённые.`,
    struct: 'Структура отличается от текущего перевода', diff: { links: 'ссылки', bold: 'жирный текст', placeholders: 'метки-заполнители' }, rejectAll: (n) => `Отклонить все ожидающие предложения на этом языке (${n})`, confirmRejectAll: (name) => `${name}: отклонить все ожидающие предложения?`, rejected: 'Отклонено',
    exported: 'Экспортировано', marked: 'Отмечено', capped: 'Показаны только первые 500',
  },
  ar: {
    title: 'اقتراحات الترجمة', sub: 'تصحيحات الزوار لترجمة الواجهة في اللغات الإضافية الأربع والأربعين', refresh: 'تحديث',
    st: { pending: 'بانتظار المراجعة', approved: 'مقبولة', rejected: 'مرفوضة', applied: 'مطبّقة' },
    allLangs: 'كل اللغات', langFilter: 'اللغة', none: 'لا توجد اقتراحات', error: 'تعذّر التحميل',
    orig: 'الإنجليزية', current: 'الترجمة الحالية', proposed: 'الاقتراح', same: 'القاموس فيه هذا بالفعل', gone: 'هذا المفتاح لم يعد في القاموس',
    approve: 'قبول', reject: 'رفض', edit: 'تعديل', editApprove: 'تعديل ثم قبول', cancel: 'إلغاء', failed: 'تعذّر',
    exportBtn: 'تصدير المقبولة (JSON)', markApplied: 'وسم المُصدَّرة بأنها طُبّقت',
    howTo: (cmd) => `القبول لا يغيّر الموقع وحده: طبّق ملف التصدير في المستودع بالأمر «${cmd}» ثم احفظ التغيير، وبعد نشر النسخة الجديدة ضع عليها هنا علامة التطبيق.`,
    struct: 'البنية تختلف عن الترجمة الحالية', diff: { links: 'الروابط', bold: 'الخط العريض', placeholders: 'العناصر النائبة' }, rejectAll: (n) => `رفض كل الاقتراحات المنتظرة بهذه اللغة (${n})`, confirmRejectAll: (name) => `${name}: هل تُرفض كل الاقتراحات المنتظرة؟`, rejected: 'تم الرفض',
    exported: 'تم التصدير', marked: 'تم الوسم', capped: 'تُعرض أول 500 فقط',
  },
  tr: {
    title: 'Çeviri önerileri', sub: '44 ek dilde ziyaretçilerin arayüz çevirisine düzeltmeleri', refresh: 'Yenile',
    st: { pending: 'Bekliyor', approved: 'Onaylandı', rejected: 'Reddedildi', applied: 'Uygulandı' },
    allLangs: 'Tüm diller', langFilter: 'Dil', none: 'Öneri yok', error: 'Yüklenemedi',
    orig: 'İngilizce', current: 'Mevcut çeviri', proposed: 'Öneri', same: 'Sözlükte zaten böyle', gone: 'Bu anahtar artık sözlükte yok',
    approve: 'Onayla', reject: 'Reddet', edit: 'Düzenle', editApprove: 'Düzenleyip onayla', cancel: 'Vazgeç', failed: 'Olmadı',
    exportBtn: 'Onaylananları dışa aktar (JSON)', markApplied: 'Dışa aktarılanları uygulandı olarak işaretle',
    howTo: (cmd) => `Onay siteyi kendiliğinden değiştirmez: dışa aktarma dosyasını depoda «${cmd}» ile sözlüğe yazın, commit edin; yeni sürüm yayına girince burada uygulandı olarak işaretleyin.`,
    struct: 'Yapı mevcut çeviriden farklı', diff: { links: 'bağlantılar', bold: 'kalın yazı', placeholders: 'yer tutucular' }, rejectAll: (n) => `Bu dildeki bekleyen tüm önerileri reddet (${n})`, confirmRejectAll: (name) => `${name}: bekleyen tüm öneriler reddedilsin mi?`, rejected: 'Reddedildi',
    exported: 'Dışa aktarıldı', marked: 'İşaretlendi', capped: 'Yalnızca ilk 500 gösteriliyor',
  },
}

const STATUSES = ['pending', 'approved', 'rejected', 'applied']
const langName = (c) => (EXTRA_LANGS[c] ? `${EXTRA_LANGS[c].name} · ${EXTRA_LANGS[c].en}` : c)
const box = { margin: 0, padding: '8px 10px', borderRadius: 8, background: 'var(--surface-2)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.55 }
const cap = { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '.04em' }

export default function I18nSuggestionsManager() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const [status, setStatus] = useState('pending')
  const [flt, setFlt] = useState('')
  const [data, setData] = useState(null)
  const [err, setErr] = useState(false)
  const [dicts, setDicts] = useState({})
  const [exportIds, setExportIds] = useState(null)
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setErr(false)
    try {
      const qs = new URLSearchParams({ status, ...(flt ? { lang: flt } : {}) })
      setData(await apiFetch(`/api/admin/i18n-suggestions?${qs}`, { admin: true }))
    } catch { setErr(true); setData({ items: [], counts: {}, langs: [] }) }
  }, [status, flt])
  useEffect(() => { load() }, [load])

  // Göstərilən dillərin lüğəti (cari tərcümə) — tənbəl chunk-lar
  const shownLangs = useMemo(() => [...new Set((data?.items || []).map((x) => x.lang))], [data])
  const requested = useRef(new Set())
  useEffect(() => {
    for (const c of shownLangs) {
      if (requested.current.has(c)) continue
      requested.current.add(c)
      loadUiDict(c).then((d) => setDicts((p) => ({ ...p, [c]: d || null })), () => setDicts((p) => ({ ...p, [c]: null })))
    }
  }, [shownLangs])

  const groups = useMemo(() => {
    const m = new Map()
    for (const x of data?.items || []) { if (!m.has(x.lang)) m.set(x.lang, []); m.get(x.lang).push(x) }
    return [...m.entries()]
  }, [data])

  const rejectAll = async (code, n) => {
    if (!window.confirm(l.confirmRejectAll(langName(code)))) return
    try {
      const r = await apiFetch('/api/admin/i18n-suggestions/reject-pending', { method: 'POST', admin: true, body: { lang: code } })
      setNote(`${l.rejected}: ${r.n ?? n}`)
      load()
    } catch (e) { setNote(`${l.failed}: ${e?.code || ''}`) }
  }

  const act = async (x, action, text) => {
    try {
      await apiFetch(`/api/admin/i18n-suggestions/${encodeURIComponent(x.id)}`, { method: 'POST', admin: true, body: text === undefined ? { action } : { action, text } })
      setNote('')
      load()
      return true
    } catch (e) { setNote(`${l.failed}: ${e?.code || e?.message || ''}`); return false }
  }

  const doExport = async () => {
    try {
      const out = await apiFetch('/api/admin/i18n-suggestions/export', { admin: true })
      const blob = new Blob([JSON.stringify(out, null, 1) + '\n'], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `i18n-suggestions-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setExportIds(out.items.map((x) => x.id))
      setNote(`${l.exported}: ${out.items.length}`)
    } catch (e) { setNote(`${l.failed}: ${e?.code || ''}`) }
  }
  const markApplied = async () => {
    if (!exportIds?.length) return
    try {
      const r = await apiFetch('/api/admin/i18n-suggestions/applied', { method: 'POST', admin: true, body: { ids: exportIds } })
      setExportIds(null)
      setNote(`${l.marked}: ${r.n}`)
      load()
    } catch (e) { setNote(`${l.failed}: ${e?.code || ''}`) }
  }

  const counts = data?.counts || {}
  return (
    <div data-testid="admin-i18n">
      <AdminHeader icon="globe" title={l.title} sub={l.sub}>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={load}><Icon name="refresh" className="ui-btn__icon" /> {l.refresh}</button>
      </AdminHeader>

      <div role="group" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '16px 0' }}>
        {STATUSES.map((s) => (
          <button key={s} type="button" className="ui-chip" aria-pressed={status === s} onClick={() => setStatus(s)}>
            {l.st[s]} <span className="ui-num">{counts[s] || 0}</span>
          </button>
        ))}
      </div>
      <label className="ui-field" style={{ maxWidth: 320, marginBottom: 16 }}>
        <span className="ui-field__label">{l.langFilter}</span>
        <select className="ui-select" value={flt} onChange={(e) => setFlt(e.target.value)}>
          <option value="">{l.allLangs}</option>
          {Object.keys(EXTRA_LANGS).filter((c) => EXTRA_LANGS[c].ui).map((c) => {
            const n = (data?.langs || []).find((x) => x.lang === c)?.n
            return <option key={c} value={c}>{langName(c)}{n ? ` (${n})` : ''}</option>
          })}
        </select>
      </label>

      {status === 'approved' && (
        <div className="ui-card" style={{ padding: 16, display: 'grid', gap: 10, marginBottom: 16 }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{l.howTo('node scripts/apply-i18n-suggestions.mjs <file.json>')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={doExport} disabled={!counts.approved} data-testid="i18n-export"><Icon name="download" className="ui-btn__icon" /> {l.exportBtn}</button>
            {exportIds?.length > 0 && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={markApplied} data-testid="i18n-mark-applied"><Icon name="check" className="ui-btn__icon" /> {l.markApplied}</button>}
          </div>
        </div>
      )}
      {note && <p role="status" style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>{note}</p>}
      {err && <AdminAlert>{l.error}</AdminAlert>}
      {data?.items?.length >= (data?.limit || 500) && <p style={{ color: 'var(--text-tertiary)' }}>{l.capped}</p>}

      {data === null ? <AdminEmpty busy /> : groups.length === 0 ? <AdminEmpty icon="check">{l.none}</AdminEmpty> : (
        <div style={{ display: 'grid', gap: 24 }}>
          {groups.map(([code, items]) => (
            <section key={code} aria-labelledby={`i18n-g-${code}`} data-testid={`i18n-group-${code}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, margin: '0 0 10px' }}>
                <h2 id={`i18n-g-${code}`} style={{ fontSize: 18, margin: 0 }}>{langName(code)} <span className="ui-badge">{items.length}</span></h2>
                {status === 'pending' && <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => rejectAll(code, items.length)} data-testid="i18n-reject-all"><Icon name="close" className="ui-btn__icon" /> {l.rejectAll(items.length)}</button>}
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                {items.map((x) => <Item key={`${x.id}:${x.text}:${x.status}`} x={x} l={l} dict={dicts[x.lang]} onAct={act} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function Item({ x, l, dict, onAct }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(x.text)
  const [busy, setBusy] = useState(false)
  const current = dict ? dict[x.key] : undefined
  const missing = dict && current === undefined
  // Link / qalın / yer tutucu quruluşu cari dəyərdən fərqlidirsə — xəbərdarlıq (server bunu onsuz da rədd edir)
  const diff = typeof current === 'string' ? structureDiff(current, editing ? text : x.text) : []
  const run = async (action, t) => { setBusy(true); const ok = await onAct(x, action, t); setBusy(false); if (ok) setEditing(false) }
  const open = x.status === 'pending' || x.status === 'rejected' || x.status === 'approved'
  return (
    <article className="ui-card" style={{ padding: 14, display: 'grid', gap: 10 }} data-testid="i18n-item">
      <div style={{ display: 'grid', gap: 4 }}>
        <span style={cap}>{l.orig}</span>
        <p lang="en" dir="ltr" style={box}>{x.key}</p>
      </div>
      <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <span style={cap}>{l.current}</span>
          <p lang={x.lang} dir="auto" style={box} data-testid="i18n-current">{current ?? '…'}</p>
        </div>
        <div style={{ display: 'grid', gap: 4, alignContent: 'start' }}>
          <span style={cap}>{l.proposed}</span>
          {editing
            ? <textarea className="ui-input" lang={x.lang} dir="auto" rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={l.proposed} data-testid="i18n-edit" />
            : <p lang={x.lang} dir="auto" style={{ ...box, background: 'var(--brand-soft)' }} data-testid="i18n-proposed">{x.text}</p>}
        </div>
      </div>
      {missing && <AdminAlert tone="warn">{l.gone}</AdminAlert>}
      {diff.length > 0 && (
        <p style={{ margin: 0 }} data-testid="i18n-struct">
          <span className="ui-badge ui-badge--warn" title={l.struct}><Icon name="alert" size={14} /> {l.struct}: {diff.map((d) => l.diff[d]).join(', ')}</span>
        </p>
      )}
      {!missing && current === x.text && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-tertiary)' }}>{l.same}</p>}
      {open && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {editing ? (
            <>
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy} onClick={() => run('approve', text)} data-testid="i18n-edit-approve"><Icon name="check" className="ui-btn__icon" /> {l.editApprove}</button>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => { setEditing(false); setText(x.text) }}>{l.cancel}</button>
            </>
          ) : (
            <>
              {x.status !== 'approved' && <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy} onClick={() => run('approve')} data-testid="i18n-approve"><Icon name="check" className="ui-btn__icon" /> {l.approve}</button>}
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => setEditing(true)} data-testid="i18n-edit-btn"><Icon name="edit" className="ui-btn__icon" /> {l.edit}</button>
              {x.status !== 'rejected' && <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={busy} onClick={() => run('reject')} data-testid="i18n-reject"><Icon name="close" className="ui-btn__icon" /> {l.reject}</button>}
            </>
          )}
        </div>
      )}
    </article>
  )
}
