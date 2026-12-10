// ═══════════════════════════════════════════════════════
// /under-the-dome — uzanıb yuxarı baxmaq: sürüşdürmə, oxlar, düymələr və (basandan sonra) telefonun istiqaməti.
// • Sensor: yalnız düymə ilə; iOS icazəsi; siqnal gəlməsə 2.5 s sonra mesaj; sensorsuz yol həmişə qalır.
// • Prerender = ilk render: Səlimiyyə, zirvə, sensor bağlı, SVG.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import Icon from '../Icon'
import Stage3D from '../space3d/Stage3D'
import S3Sources from '../space3d/S3Sources'
import { num } from '../space3d/num'
import useSettled from '../../hooks/useSettled'
import UdFallback from './UdFallback'
import { UD_DOMES, UD_VIEWS, clampPitch, norm360, orientBasis, srcList } from './udData'

const load = () => import('./domeScene')

export default function UnderDomeExplore({ t }) {
  const { lang } = useLang()
  const [id, setId] = useState('selimiye')
  const [view, setView] = useState({ yaw: 0, pitch: UD_VIEWS[0].pitch })
  const [gyro, setGyro] = useState('off')     // off | wait | on | fail
  const [sensor, setSensor] = useState(null)
  const dome = UD_DOMES.find(d => d.id === id), x = t.domes[id]
  const move = useCallback((dy, dp) => setView(v => ({ yaw: norm360(v.yaw + dy), pitch: clampPitch(v.pitch + dp) })), [])
  const onDrag = useCallback((dx, dy) => move(dx, dy), [move])
  const onKey = (e) => {
    const k = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]
    if (k) { e.preventDefault(); stopGyro(); move(...k) }
  }
  const stopGyro = () => { setGyro('off'); setSensor(null) }
  const listening = gyro === 'wait' || gyro === 'on'
  useEffect(() => {
    if (!listening) return undefined
    let got = false, raf = 0, last = null
    const on = (e) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return
      last = e
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        if (!got) { got = true; setGyro('on') }
        setSensor(orientBasis(last.alpha, last.beta, last.gamma, window.screen?.orientation?.angle || 0))
      })
    }
    window.addEventListener('deviceorientation', on)
    const id2 = setTimeout(() => { if (!got) { setGyro('fail'); setSensor(null) } }, 2500)
    return () => { cancelAnimationFrame(raf); clearTimeout(id2); window.removeEventListener('deviceorientation', on) }
  }, [listening])
  const toggleGyro = async () => {
    if (listening) { stopGyro(); return }
    try {
      const DOE = window.DeviceOrientationEvent
      if (!DOE) { setGyro('fail'); return }
      if (typeof DOE.requestPermission === 'function' && (await DOE.requestPermission()) !== 'granted') { setGyro('fail'); return }
      setGyro('wait')
    } catch { setGyro('fail') }
  }
  const look = (pitch) => { stopGyro(); setView(v => ({ ...v, pitch })) }
  // Sürükləmədə yaw hər kadrda dəyişir — status (canlı bölgə) yalnız baxış dayananda yenilənir
  const yawShown = useSettled(Math.round(norm360(-view.yaw)))
  const status = gyro === 'off' ? t.looking(yawShown) : t.gyro[gyro]
  return (
    <figure className="ui-card s3-panel" data-testid="ud-explore" data-dome={id} data-yaw={Math.round(view.yaw)} data-pitch={Math.round(view.pitch)}>
      <div className="s3-seg" role="group" aria-label={t.domeLabel}>
        {UD_DOMES.map(d => <button key={d.id} type="button" className="s3-chip" aria-pressed={d.id === id} onClick={() => setId(d.id)} data-testid="ud-dome" data-dome={d.id}>{t.domes[d.id].name}</button>)}
      </div>
      <div className="s3-focus" tabIndex={0} role="group" aria-label={t.stageLabel} onKeyDown={onKey} data-testid="ud-keys">
        <Stage3D load={load} params={{ dome: id, yaw: view.yaw, pitch: view.pitch, sensor, onDrag }} className="s3-stage--ud" testId="ud-stage">
          <UdFallback dome={id} yaw={view.yaw} label={`${t.artLabel}: ${x.name}`} />
        </Stage3D>
      </div>
      <div className="s3-btns">
        <span className="s3-pair" dir="ltr">
          <button type="button" className="s3-btn" onClick={() => { stopGyro(); move(30, 0) }} aria-label={t.left} data-testid="ud-left"><Icon name="chevronLeft" size={18} /></button>
          <button type="button" className="s3-btn" onClick={() => { stopGyro(); move(-30, 0) }} aria-label={t.right} data-testid="ud-right"><Icon name="chevron" size={18} /></button>
        </span>
        {UD_VIEWS.map(v => <button key={v.id} type="button" className="s3-btn s3-btn--text" onClick={() => look(v.pitch)} data-testid="ud-view" data-view={v.id}>{t.views[v.id]}</button>)}
        <button type="button" className="s3-btn s3-btn--text" aria-pressed={listening} onClick={toggleGyro} data-testid="ud-gyro"><Icon name="compass" size={18} /> {t.gyroBtn}</button>
      </div>
      <p className="s3-status" role="status" data-testid="ud-status">{status}</p>
      <div className="s3-panel__text" aria-live="polite" data-testid="ud-text">
        <h3 className="s3-panel__h">{x.name}</h3>
        <p>{x.text}</p>
        <dl className="s3-dl">
          <div><dt>{t.diameter}</dt><dd>{x.d}</dd></div>
          <div><dt>{t.height}</dt><dd>{x.h}</dd></div>
          <div><dt>{t.support}</dt><dd>{x.s}</dd></div>
        </dl>
        <S3Sources items={srcList(dome.src)} title={t.sources} />
      </div>
      <figcaption><small>{t.schematic} {t.modelSize(num(dome.d, lang, true), num(dome.h, lang, true))}</small></figcaption>
    </figure>
  )
}
