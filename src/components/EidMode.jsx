// ═══════════════════════════════════════════════════════
// EidMode (v5.8) — bayram günlərində saytın bayram görünüşü (App.jsx, boş vaxtda)
//
// • utils/eid: Ramazan bayramı (1–3 Şəvval), Qurban bayramı (10–13 Zülhiccə).
// • html.eid-mode — qızılı vurğular (vau3.css §eid); gündə bir dəfə qızılı ulduz yağışı
//   (kətan, ~6 s, hərəkət azaldılıbsa yoxdur).
// • Ekranın altında bayram zolağı: "Bayramınız mübarək" + "Təkbir və kart" düyməsi → pəncərə
//   (components/eid/EidCardDialog: təkbir mənbəsi ilə və təbrik kartı).
// • ANA SƏHİFƏDƏ zolaq yoxdur: orada axındakı bayram kartı var (components/eid/EidHome — sünnələr, bayram
//   namazı dərsi, eyni pəncərə). Bayramdan əvvəl kart İmsakiyyə / Təqvimdən açılır (EidCardButton).
// • Zolaq pleyerin (Quran) üstünə düşmür; açıqkən səhifənin altında yer saxlanılır (html.eid-bar-on).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { eidToday } from '../utils/eid'
import { pickUi } from '../utils/uiText'
import { parsePath } from '../seo/routes'
import { EID_T, EID_T2 } from './eid/eidText'
import { useEidDialog } from './eid/useEidDialog'
import Icon from './Icon'
import '../styles/EidMode.css'

const SHOWER_KEY = 'qm_eid_shower'
const HIDE_KEY = 'qm_eid_hide'
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-motion-user')

function starShower() {
  const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
  const cv = document.createElement('canvas')
  cv.className = 'eid-shower'; cv.setAttribute('aria-hidden', 'true')
  cv.width = W * dpr; cv.height = H * dpr
  document.body.appendChild(cv)
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr)
  const n = window.matchMedia?.('(pointer: coarse)').matches ? 45 : 80
  const P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: -Math.random() * H * 0.6, v: 40 + Math.random() * 70, r: 4 + Math.random() * 7, a: Math.random() * 6, w: (Math.random() - 0.5) * 2, c: ['#e7c77d', '#f3e6b5', '#d9b45c', '#ffffff'][Math.floor(Math.random() * 4)] }))
  const star = (r) => { ctx.beginPath(); for (let i = 0; i < 16; i++) { const t = (Math.PI / 8) * i, rr = i % 2 ? r * 0.6 : r; ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) } ctx.closePath() }
  const t0 = performance.now(); let last = t0
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    const life = (now - t0) / 1000
    ctx.clearRect(0, 0, W, H)
    ctx.globalAlpha = life > 5 ? Math.max(0, 1 - (life - 5)) : 1
    for (const p of P) {
      p.y += p.v * dt; p.a += p.w * dt; p.x += Math.sin(p.a) * 12 * dt
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; star(p.r); ctx.fill(); ctx.restore()
    }
    if (life < 6) requestAnimationFrame(step); else cv.remove()
  }
  requestAnimationFrame(step)
}

export default function EidMode() {
  const { lang } = useLang()
  const { pathname } = useLocation()
  const t = pickUi(EID_T, lang)
  const t2 = pickUi(EID_T2, lang)
  const [eid] = useState(() => eidToday())
  const { btnRef, open, show, dialog } = useEidDialog(eid)
  const [hidden, setHidden] = useState(() => { try { return sessionStorage.getItem(HIDE_KEY) === '1' } catch { return false } })
  const page = parsePath(pathname)
  const isHome = page.key === 'home' && page.known !== false

  useEffect(() => {
    if (!eid) return undefined
    const root = document.documentElement
    root.classList.add('eid-mode'); root.dataset.eid = eid.kind
    const day = new Date().toDateString()
    try {
      if (!reduced() && (eid.forced || localStorage.getItem(SHOWER_KEY) !== day)) {
        localStorage.setItem(SHOWER_KEY, day)
        setTimeout(starShower, 800)
      }
    } catch { /* */ }
    return () => { root.classList.remove('eid-mode'); delete root.dataset.eid }
  }, [eid])

  // Zolaq görünəndə səhifənin altında yer (məzmun zolağın altında qalmasın)
  const barOn = !!eid && !isHome && !hidden && !open
  useEffect(() => {
    if (!barOn) return undefined
    document.documentElement.classList.add('eid-bar-on')
    return () => document.documentElement.classList.remove('eid-bar-on')
  }, [barOn])

  if (!eid) return null
  return (
    <>
      {barOn && createPortal(
        <div className="eid-bar" role="status" data-testid="eid-bar">
          <span className="eid-bar__moon" aria-hidden="true" />
          <span className="eid-bar__txt"><b>{t.greet}</b> <small>{t[eid.kind]}</small></span>
          <button type="button" className="eid-bar__btn" ref={btnRef} onClick={show} data-testid="eid-open">{t2.open}</button>
          <button type="button" className="eid-bar__x" aria-label={t.hide} title={t.hide} onClick={() => { setHidden(true); try { sessionStorage.setItem(HIDE_KEY, '1') } catch { /* */ } }}><Icon name="close" size={18} /></button>
        </div>,
        document.body,
      )}
      {dialog}
    </>
  )
}
