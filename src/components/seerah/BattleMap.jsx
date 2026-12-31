// ═══════════════════════════════════════════════════════
// /seerah — hadisənin interaktiv 3D xəritəsi (Bədr, Uhud, Xəndək). Yalnız istifadəçi açanda yüklənir (SeerahMapSlot).
//
// • Səhnə: battleScene.js (Stage3D ilə); azaldılmış hərəkət / WebGL yoxdur → MapStill (şəkil + addımlar).
// • Addım: kamera, nöqtələr və mətn birlikdə dəyişir. Bütün mətnlər src/data/seerahMaps.js-dədir (mənbəsi ilə);
//   ayə tərcüməsi — public/data/seerah-map/ayah-<dil>.json (Quran oxuyucusu ilə eyni nəşr).
// • Klaviatura / ekran oxuyucu: addım siyahısı (aria-current="step"), əvvəlki / növbəti, xəritə düymələri;
//   mətn aria-live. Xəritənin özü dekorativdir — məzmunu mətndə və "Xəritədəki adlar və saylar" sətrindədir.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import Stage3D from '../space3d/Stage3D'
import { reducedMotion } from '../kiswa/useArtPlay'
import MapStill from './MapStill'
import { MAP_T, MAP_WORDS, STEP_TITLES } from './mapText'
import { SEERAH_MAPS } from '../../data/seerahMaps'
import { SEERAH_BY_ID } from '../../data/seerah'
import { SM_AR } from '../../data/seerahMapAyahs.gen'
import { filmOf, stepSpan, labelsAt } from './choreo'
import { pathFor } from '../../seo/routes'
import { localizeSource } from '../../utils/sourceNames'
import { pickUi, uiDictLang } from '../../utils/uiText'
import '../../styles/Space3D.css'
import '../../styles/SeerahMap3D.css'

// Stage3D üçün sabit yükləyicilər (relyef hazır olanda səhnə qurulur; o vaxta qədər MapStill görünür)
const LOAD = Object.fromEntries(Object.keys(SEERAH_MAPS).map(id => [id, async () => {
  const m = await import('./battleScene')
  const relief = await m.loadRelief(id)
  return { mount: (host, params, cb) => m.mount(host, id, relief, params, cb) }
}]))

const trCache = new Map()
function loadTr(f) {
  if (!trCache.has(f)) {
    trCache.set(f, fetch(`/data/seerah-map/ayah-${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { trCache.delete(f); throw e }))
  }
  return trCache.get(f)
}
function useAyahTr(lang) {
  const [tr, setTr] = useState(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (lang === 'ar') return undefined
    let alive = true
    const f = (lang === 'en' && uiDictLang()) || lang
    setErr(false); setTr(null)
    loadTr(f).catch(() => loadTr('en')).then(d => { if (alive) setTr(d) }).catch(() => { if (alive) setErr(true) })
    return () => { alive = false }
  }, [lang])
  return { tr, err }
}

function StepText({ map, step, lang, t }) {
  const { tr, err } = useAyahTr(lang)
  const en = lang === 'en'
  const part = !en && step.part?.[lang]
  const src = SEERAH_BY_ID[map.event].src
  // Bu addımda xəritədə görünən yazılar (ekran oxuyucu üçün də mətn kimi)
  const words = useMemo(() => {
    const f = filmOf(step.film), { t0, t1 } = stepSpan(step), set = new Set()
    for (let k = 0; k <= 12; k++) labelsAt(f, t0 + (t1 - t0) * k / 12, step).forEach(l => { if (MAP_WORDS[l.text]) set.add(l.text) })
    return [...set]
  }, [step])
  return (
    <>
      {en && step.lines.map((l, i) => <p key={l} className="srm-line" lang="en" dir="ltr" data-testid="srm-line">{step.gap && i === 1 && <span aria-hidden="true">[…] </span>}{l}</p>)}
      {part && <p className="srm-line" data-testid="srm-part">{part}</p>}
      {step.ayah && (
        <blockquote className="srm-ayah" data-testid="srm-ayah" data-ref={step.ayah}>
          <p className="ui-arabic srm-ayah__ar" lang="ar" dir="rtl">{SM_AR[step.ayah]}</p>
          {lang !== 'ar' && (tr
            ? <p className="srm-ayah__tr">{tr.tr[step.ayah]} <small>{t.trOf(tr.by)}</small></p>
            : <p className="srm-ayah__tr">{err ? t.loadErr : t.loading}</p>)}
        </blockquote>
      )}
      <ul className="srm-src">
        {step.ayah && <li><Icon name="quran" size={14} /> <span>{t.source}: <a href={`${pathFor('quran', lang, step.ayah.split(':')[0])}?a=${step.ayah.split(':')[1]}`} title={t.openQuran}><bdi>{localizeSource(`Quran ${step.ayah}`, lang)}</bdi></a></span></li>}
        {en && step.lines.length > 0 && <li><Icon name="learn" size={14} /> <span>{t.source}: <bdi lang="en">{step.ref}</bdi> ({t.excerpts})</span></li>}
        {part && <li><Icon name="learn" size={14} /> <span>{t.source}: {src.map((s, i) => <bdi key={s}>{i ? ' · ' : ''}{localizeSource(s, lang)}</bdi>)}</span></li>}
        <li><Icon name="pin" size={14} /> <span>{t.labels}: {words.map(w => pickUi(MAP_WORDS[w], lang, 'en')).join(', ')} — <bdi lang="en">{step.ref || map.steps[0].ref}</bdi></span></li>
      </ul>
    </>
  )
}

export default function BattleMap({ id, lang }) {
  const t = pickUi(MAP_T, lang, 'en'), map = SEERAH_MAPS[id], n = map.steps.length
  const [step, setStep] = useState(0)
  const [replay, setReplay] = useState(0)
  const [cmd, setCmd] = useState(null)
  const north = useRef(null)
  const words = useMemo(() => Object.fromEntries(Object.entries(MAP_WORDS).map(([k, o]) => [k, pickUi(o, lang, 'en')])), [lang])
  const params = useMemo(() => ({ step, replay, cmd, words, north }), [step, replay, cmd, words])
  const title = (i) => pickUi(STEP_TITLES[id][map.steps[i].id], lang, 'en')
  const event = pickUi(SEERAH_BY_ID[map.event].title, lang, 'en')
  const turn = (type) => setCmd({ type })
  const stage = useRef(null)
  // Siyahıdan seçim: telefonda siyahı xəritədən aşağıdadır — xəritə görünmürsə ona qayıt (ekranda olmayan səhnə dayanır).
  // Yalnız barmaq / siçanla; klaviaturada fokus olan düymə ekrandan çıxmasın (e.detail === 0).
  const pick = (e, i) => {
    if (i === step) setReplay(r => r + 1); else setStep(i)
    if (e.detail > 0) stage.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }
  const st = map.steps[step]
  return (
    <section className="srm" aria-labelledby={`srm-${id}-h`} data-testid="srm" data-map={id} data-step={st.id}>
      <h4 id={`srm-${id}-h`} className="srm__title"><span className="ui-sr-only">{t.region}: </span>{event}</h4>
      <div className="srm__stage" ref={stage}>
        <Stage3D load={LOAD[id]} params={params} className="srm-stage" testId="srm-stage">
          <MapStill id={id} step={st} below={map.below} words={words} label={`${event} — ${title(step)}`} />
        </Stage3D>
        <div className="srm__tools" role="group" aria-label={t.region}>
          <button type="button" className="srm-tool srm-tool--north" onClick={() => turn('north')} aria-label={t.reset} title={t.reset} data-testid="srm-north">
            <span ref={north} className="srm-north" aria-hidden="true"><b>{t.north}</b></span>
          </button>
          <button type="button" className="srm-tool" onClick={() => turn('left')} aria-label={t.left} title={t.left} data-testid="srm-left"><Icon name="chevronLeft" size={20} /></button>
          <button type="button" className="srm-tool" onClick={() => turn('right')} aria-label={t.right} title={t.right} data-testid="srm-right"><Icon name="chevron" size={20} /></button>
          <button type="button" className="srm-tool" onClick={() => turn('in')} aria-label={t.zoomIn} title={t.zoomIn} data-testid="srm-in"><Icon name="plus" size={20} /></button>
          <button type="button" className="srm-tool" onClick={() => turn('out')} aria-label={t.zoomOut} title={t.zoomOut} data-testid="srm-out"><Icon name="minus" size={20} /></button>
        </div>
      </div>
      <p className="srm__hint">{t.hint}</p>
      <div className="srm__nav">
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setStep(s => s - 1)} disabled={step === 0} data-testid="srm-prev"><Icon name="chevronLeft" className="ui-btn__icon ui-flip-rtl" />{t.prev}</button>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm srm__replay" onClick={() => setReplay(r => r + 1)} aria-label={t.replay} title={t.replay} data-testid="srm-replay"><Icon name="refresh" className="ui-btn__icon" /><span className="srm__replay-t">{t.replay}</span></button>
        <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setStep(s => s + 1)} disabled={step === n - 1} data-testid="srm-next">{t.next}<Icon name="chevron" className="ui-btn__icon ui-flip-rtl" /></button>
      </div>
      <div className="srm__cols">
        <ol className="srm-steps" aria-label={t.steps}>
          {map.steps.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="srm-step" aria-current={i === step ? 'step' : undefined} onClick={(e) => pick(e, i)} data-testid="srm-step">
                <span className="srm-step__n" aria-hidden="true">{i + 1}</span><span>{title(i)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="srm-text" aria-live="polite" data-testid="srm-text">
          <p className="srm-text__n">{t.step(step + 1, n)}</p>
          <h5 className="srm-text__h">{title(step)}</h5>
          <StepText map={map} step={st} lang={lang} t={t} />
        </div>
      </div>
      <p className="srm__note"><Icon name="info" size={14} /> {t.note}</p>
    </section>
  )
}
