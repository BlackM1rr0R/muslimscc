// ═══════════════════════════════════════════════════════
// /makkah-then-now — iki fotonun müqayisə sürgüsü (1889 ↔ indi).
// • Yerli <input type="range"> (klaviatura oxları, ekran oxuyucusu: aria-valuetext) bütün kadrı örtür, görünməzdir;
//   bölgü xətti və tutacaq bəzəkdir. Kadr həmişə LTR-dir (solda 1889) — ərəbcədə də şəkil güzgülənmir.
// • Prerender = ilk render: 50%. Şəkillərin ölçüsü verilib (CLS yoxdur), tənbəl yüklənir (hero-dan aşağıdadır).
// • Nişanlar 1889 fotosunun üstündədir; seçiləndə sürgü 1889-a açılır. Hərəkət effekti yoxdur.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import HrSources from '../heritage/HrSources'
import { MTN_PHOTOS, MTN_MARKS, MTN_SRC, imgUrl, nowStyle, srcList } from './mtnData'

const NOW = nowStyle()
const VIEWS = { then: 100, half: 50, now: 0 }

function Img({ p, alt, className, style, sizes }) {
  const s = p.sizes[800], b = p.sizes[1600]
  return (
    <img className={className} src={imgUrl(p.key, 800)} srcSet={`${imgUrl(p.key, 800)} ${s.w}w, ${imgUrl(p.key, 1600)} ${b.w}w`}
      sizes={sizes} width={s.w} height={s.h} alt={alt} loading="lazy" decoding="async" draggable="false" style={style} />
  )
}

// Lisenziya sətri: "Public domain (published 1889; …)" — etiket hissəsi UI dilində, "Commons: PD US" kodu olduğu kimi
function licText(p, t) {
  if (!/^Public domain/i.test(p.license || '')) return { text: p.license, lang: 'en' }
  const code = (/Commons:\s*([^)]+)\)/.exec(p.license) || [])[1]
  return { text: `${t.pd} (${p.year ? `${t.published} ${p.year}` : ''}${p.year && code ? '; ' : ''}${code ? `Commons: ${code.trim()}` : ''})`, lang: undefined }
}

function Credit({ p, tag, t }) {
  const lic = licText(p, t)
  return (
    <span className="mtn-credit">
      <b>{tag}</b> — {t.photo}: <a href={p.page} target="_blank" rel="noopener noreferrer"><bdi lang="en">{p.author}</bdi></a>
      {' · '}{p.licenseUrl
        ? <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer license"><bdi lang={lic.lang}>{lic.text}</bdi></a>
        : <bdi lang={lic.lang}>{lic.text}</bdi>}
      {p.page2 && <>{' · '}<a href={p.page2} target="_blank" rel="noopener noreferrer"><bdi lang={MTN_SRC.loc.lang}>{MTN_SRC.loc.label}</bdi></a></>}
      {' · '}{t.cropped}
    </span>
  )
}

export default function PhotoCompare({ t }) {
  const [pct, setPct] = useState(50)
  const [mark, setMark] = useState(null)
  const m = MTN_MARKS.find(x => x.id === mark)
  const pickMark = (id) => {
    const next = mark === id ? null : id
    setMark(next)
    if (next) setPct(100)
  }
  return (
    <>
      <figure className="ui-card hrt-stage" data-testid="mtn-compare" data-pct={pct}>
        <div className="hrt-group" role="group" aria-labelledby="mtn-views-l">
          <span id="mtn-views-l" className="hrt-group__l">{t.viewsLabel}</span>
          <div className="hrt-chips">
            {Object.entries(VIEWS).map(([k, v]) => (
              <button key={k} type="button" className="hrt-chip" aria-pressed={pct === v} onClick={() => setPct(v)} data-testid="mtn-view" data-view={k}>{t.views[k]}</button>
            ))}
          </div>
        </div>
        <div className="mtn-frame" dir="ltr" style={{ '--p': `${pct}%` }}>
          <Img p={MTN_PHOTOS.now} alt={t.altNow} className="mtn-img mtn-img--now" style={NOW} sizes="(min-width: 1100px) 1490px, 143vw" />
          <Img p={MTN_PHOTOS.then} alt={t.altThen} className="mtn-img mtn-img--then" sizes="(min-width: 1100px) 1040px, 100vw" />
          {pct > 8 && <span className="mtn-tag mtn-tag--then" aria-hidden="true">{t.thenTag}</span>}
          {pct < 92 && <span className="mtn-tag mtn-tag--now" aria-hidden="true">{t.nowTag}</span>}
          {m && pct >= m.x && <span className="mtn-pin" style={{ left: `${m.x}%`, top: `${m.y}%` }} aria-hidden="true" data-testid="mtn-pin" data-mark={m.id} />}
          <span className="mtn-line" aria-hidden="true"><span className="mtn-knob" /></span>
          <input type="range" min="0" max="100" step="1" value={pct} onChange={e => setPct(+e.target.value)} className="mtn-range"
            aria-label={t.sliderLabel} aria-valuetext={t.sliderValue(pct)} data-testid="mtn-range" />
        </div>
        <figcaption className="hrt-cap">
          <span className="mtn-vp">{t.viewpoint}</span>
          <Credit p={MTN_PHOTOS.then} tag={t.thenTag} t={t} />
          <Credit p={MTN_PHOTOS.now} tag={t.nowTag} t={t} />
        </figcaption>
      </figure>

      <div className="ui-card hrt-panel mtn-marks">
        <h3 id="mtn-marks-h">{t.marksTitle}</h3>
        <p>{t.marksLead}</p>
        <div className="hrt-chips" role="group" aria-labelledby="mtn-marks-h">
          {MTN_MARKS.map((x, i) => (
            <button key={x.id} type="button" className="hrt-chip" aria-pressed={mark === x.id} onClick={() => pickMark(x.id)} data-testid="mtn-mark" data-mark={x.id}>
              <span className="hrt-chip__n" aria-hidden="true">{i + 1}</span> {t.marks[x.id].name}
            </button>
          ))}
        </div>
        <div aria-live="polite" data-testid="mtn-marktext">
          {m && <p className="mtn-marktext"><b>{t.marks[m.id].name}.</b> {t.marks[m.id].text}</p>}
        </div>
        {m && <HrSources items={srcList(m.src)} title={t.sources} />}
      </div>
    </>
  )
}
