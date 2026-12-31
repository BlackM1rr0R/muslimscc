// ═══════════════════════════════════════════════════════
// EidCardDialog — bayram pəncərəsi: təkbir (mətn, oxunuş, tərcümə, mənbə) və təbrik kartı
//
//   <EidCardDialog eid={{ kind: 'fitr'|'adha', hYear }} onClose={…} />
//
// • Bir pəncərə, üç giriş: EidMode zolağı (bayram günü), ana səhifə kartı (EidHome) və İmsakiyyə /
//   Təqvim səhifələrindəki düymə (EidCardButton — bayramdan əvvəl də, utils/eid → eidCardOf).
// • Təkbir src/data/eidTakbir.js-dəndir (dərsdən hərfiyyən). Kart story ölçülüdür, yerli çəkilir
//   (utils/eidCard); "Kimdən" adı yalnız bu cihazda — localStorage "qm_eid_from".
// • Fokus "Bağla"ya keçir, Tab içəridə dövr edir, Esc bağlayır; fokusu açan düyməyə açan tərəf qaytarır.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../../contexts/LangContext'
import { EID_TAKBIR } from '../../data/eidTakbir'
import { pickUi } from '../../utils/uiText'
import { trapTab } from '../../utils/trapTab'
import { EID_T, EID_T2 } from './eidText'
import Icon from '../Icon'
import '../../styles/EidMode.css'

const FROM_KEY = 'qm_eid_from'
const PALETTES = ['night', 'dawn', 'ink']
const readFrom = () => { try { return (localStorage.getItem(FROM_KEY) || '').slice(0, 40) } catch { return '' } }

export default function EidCardDialog({ eid, onClose }) {
  const { lang } = useLang()
  const t = pickUi(EID_T, lang)
  const t2 = pickUi(EID_T2, lang)
  const [palette, setPalette] = useState('night')
  const [from, setFrom] = useState(readFrom)   // yalnız istifadəçinin klikindən sonra mount olunur
  const rootRef = useRef(null)
  const closeBtn = useRef(null)
  const preview = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    closeBtn.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); closeRef.current?.() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const name = t[eid.kind]
  const fromLine = from.trim() ? t2.fromLine(from.trim()) : ''
  const cardOpts = { greet: t.greet, name: `${name} · ${eid.hYear}`, ar: EID_TAKBIR.ar, rtl: lang === 'ar', from: fromLine, palette }

  // Önizləmə: 1080×1920 kart 0.25 miqyasda (270×480 CSS, 2× sıxlıqla)
  useEffect(() => {
    let alive = true
    import('../../utils/eidCard.js').then(({ drawEidCard }) => {
      const c = preview.current
      if (!alive || !c) return
      const ctx = c.getContext('2d')
      ctx.setTransform(0.5, 0, 0, 0.5, 0, 0)
      drawEidCard(ctx, { W: 1080, H: 1920, ...cardOpts })
    }).catch(() => {})
    return () => { alive = false }
  }, [palette, fromLine, lang]) // eslint-disable-line react-hooks/exhaustive-deps -- cardOpts bu dəyərlərdən qurulur

  const tk = EID_TAKBIR
  const pick = (o) => o?.[lang] || o?.en || ''
  const saveFrom = (v) => { const x = v.slice(0, 40); setFrom(x); try { if (x.trim()) localStorage.setItem(FROM_KEY, x); else localStorage.removeItem(FROM_KEY) } catch { /* */ } }

  const shareCard = async () => {
    const { drawEidCard } = await import('../../utils/eidCard.js')
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920
    drawEidCard(c.getContext('2d'), { W: 1080, H: 1920, ...cardOpts })
    const blob = await new Promise(r => c.toBlob(r, 'image/png'))
    if (!blob) return
    const file = new File([blob], `bayram-${eid.kind}.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if (e?.name === 'AbortError') return } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }

  return createPortal(
    <div className="eid-modal" role="dialog" aria-modal="true" aria-label={t2.open} data-testid="eid-modal" ref={rootRef}
      onKeyDown={(e) => trapTab(e, rootRef.current)} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="eid-modal__card">
        <button type="button" className="eid-modal__x" ref={closeBtn} onClick={onClose} aria-label={t.close} title={t.close}><Icon name="close" size={18} /></button>
        <span className="eid-modal__ey">{name}</span>
        <h2 className="eid-modal__title">{t.greet}</h2>
        <p className="eid-modal__ar" lang="ar" dir="rtl">{tk.ar}</p>
        {lang !== 'ar' && <p className="eid-modal__tl">{pick(tk.translit)}</p>}
        {lang !== 'ar' && <p className="eid-modal__tr">{pick(tk.text)}</p>}
        <small className="eid-modal__src">{pick(tk.src)}</small>
        <div className="eid-modal__studio">
          <canvas ref={preview} className="eid-modal__preview" width={540} height={960} role="img" aria-label={t2.preview} data-testid="eid-preview" />
          <div className="eid-modal__opts">
            <fieldset className="eid-modal__pal">
              <legend>{t2.palette}</legend>
              {PALETTES.map(k => (
                <label key={k} className={`eid-sw eid-sw--${k}`}>
                  <input type="radio" name="eid-pal" value={k} checked={palette === k} onChange={() => setPalette(k)} />
                  <span className="eid-sw__dot" aria-hidden="true" /><span>{t2.pal[k]}</span>
                </label>
              ))}
            </fieldset>
            <label className="eid-modal__from">
              <span>{t2.from}</span>
              <input type="text" className="ui-input" value={from} maxLength={40} autoComplete="name" dir="auto"
                onChange={(e) => saveFrom(e.target.value)} data-testid="eid-from" />
              <small>{t2.fromHint}</small>
            </label>
          </div>
        </div>
        <button type="button" className="ui-btn ui-btn--primary" onClick={shareCard} data-testid="eid-card"><Icon name="share" className="ui-btn__icon" /> {t.card}</button>
      </div>
    </div>,
    document.body,
  )
}
