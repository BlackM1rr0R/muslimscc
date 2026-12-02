// ═══════════════════════════════════════════════════════
// /ulugh-beg-observatory — təcrübə: tarix → günorta hündürlüyü (işıq ləkəsinin yeri) və əksinə hündürlük → ilin günü.
// • Prerender = ilk render: yaz bərabərliyi (79-cu gün), «sekstant». Bugünkü tarixdən asılı deyil.
// • Sürgülər yerli <input type="range">; oxunuş mətnlə və aria-live ilə. Hərəkət effekti yoxdur.
// • Eyni hündürlük ildə iki günə düşür (yüksələn və enən Günəş) — fərqi sonrakı günün oxunuşu göstərir.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { G_MONTHS } from '../../utils/hijri'
import { dayToMonthDay } from '../astrolabe/astroMath'
import MeridianArc from './MeridianArc'
import {
  UB_PRESETS, ALT_MIN, ALT_MAX, OBLIQUITY, LAT_FROM_READINGS, noonOf, daysFor, shiftCm, trend, degMin, M_PER_DEG,
} from './ulughData'

const START = UB_PRESETS[0].day

export default function ArcLab({ t }) {
  const { lang } = useLang()
  const [day, setDay] = useState(START)
  const [form, setForm] = useState('sextant')
  const { dec, alt } = noonOf(day)
  const months = G_MONTHS[lang] || G_MONTHS.en
  const dateText = (n) => { const [m, d] = dayToMonthDay(n); return `${d} ${months[m]}` }
  const pair = daysFor(alt)
  const shift = shiftCm(day)
  const rising = trend(day) > 0

  // Hündürlük sürgüsü: cari yarım ildə (yüksələn/enən) uyğun gün seçilir
  const onAlt = (v) => { const p = daysFor(v); setDay(rising ? p.up : p.down) }
  const other = rising ? pair.down : pair.up

  return (
    <div className="hrt-grid">
      <figure className="ui-card hrt-stage" data-testid="ulg-stage" data-day={day} data-form={form}>
        <div className="hrt-group" role="group" aria-labelledby="ulg-form-l">
          <span id="ulg-form-l" className="hrt-group__l">{t.formLabel}</span>
          <div className="hrt-chips">
            {['sextant', 'quadrant'].map(f => (
              <button key={f} type="button" className="hrt-chip" aria-pressed={form === f} onClick={() => setForm(f)} data-testid="ulg-form" data-form={f}>{t.forms[f]}</button>
            ))}
          </div>
        </div>
        <div className="hrt-stage__art"><MeridianArc alt={alt} form={form} t={t} /></div>
        <figcaption className="hrt-cap">
          <span className="ui-sr-only">{t.arcLabel}. </span>{t.schematic}
        </figcaption>
      </figure>

      <div className="hrt-side">
        <div className="hrt-group" role="group" aria-labelledby="ulg-pre-l">
          <span id="ulg-pre-l" className="hrt-group__l">{t.presetsLabel}</span>
          <div className="hrt-chips">
            {UB_PRESETS.map(p => (
              <button key={p.id} type="button" className="hrt-chip" aria-pressed={day === p.day} onClick={() => setDay(p.day)} data-testid="ulg-preset" data-preset={p.id}>{t.presets[p.id]}</button>
            ))}
          </div>
        </div>
        <div className="hrt-range">
          <label htmlFor="ulg-day"><span>{t.dayLabel}</span> <output htmlFor="ulg-day" data-testid="ulg-date">{dateText(day)}</output></label>
          <input id="ulg-day" type="range" min="1" max="365" step="1" value={day} onChange={e => setDay(+e.target.value)} aria-valuetext={dateText(day)} data-testid="ulg-day" />
        </div>
        <div className="hrt-range">
          <label htmlFor="ulg-alt"><span>{t.altLabel}</span> <bdi className="ui-num">{degMin(alt)}</bdi></label>
          <input id="ulg-alt" type="range" min={ALT_MIN.toFixed(2)} max={ALT_MAX.toFixed(2)} step="any" value={alt.toFixed(2)} onChange={e => onAlt(+e.target.value)} aria-valuetext={degMin(alt)} data-testid="ulg-alt" />
        </div>
        <div className="ui-card hrt-panel" data-testid="ulg-read">
          <h3>{t.readTitle}</h3>
          <dl className="hrt-dl">
            <div><dt>{t.altRead}</dt><dd className="ui-num" data-testid="ulg-alt-v"><bdi>{degMin(alt)}</bdi></dd></div>
            <div><dt>{t.decRead}</dt><dd className="ui-num" data-testid="ulg-dec-v"><bdi>{degMin(dec)}</bdi></dd></div>
            <div><dt>{t.shiftRead}</dt><dd className="ui-num" data-testid="ulg-shift-v"><bdi>{t.cm(`${shift < 0 ? '−' : '+'}${Math.abs(shift).toFixed(1)}`)}</bdi></dd></div>
          </dl>
          <p className="hrt-panel__meta">{t.perDeg((M_PER_DEG * 100).toFixed(0))}</p>
          <p aria-live="polite" data-testid="ulg-pair">
            {Math.abs(pair.up - pair.down) < 12 || Math.abs(shift) < 1.5 ? t.solstice(dateText(day)) : t.pair(dateText(day), dateText(other))} {rising ? t.rising : t.falling}
          </p>
        </div>
        <div className="ui-card hrt-panel" data-testid="ulg-two">
          <h3>{t.twoTitle}</h3>
          <p>{t.twoText}</p>
          <dl className="hrt-dl">
            <div><dt>{t.twoHigh}</dt><dd className="ui-num"><bdi>{degMin(ALT_MAX)}</bdi></dd></div>
            <div><dt>{t.twoLow}</dt><dd className="ui-num"><bdi>{degMin(ALT_MIN)}</bdi></dd></div>
            <div><dt>{t.twoObl}</dt><dd className="ui-num"><bdi>{degMin(OBLIQUITY)}</bdi></dd></div>
            <div><dt>{t.twoLat}</dt><dd className="ui-num"><bdi>{degMin(LAT_FROM_READINGS)}</bdi></dd></div>
          </dl>
        </div>
      </div>
    </div>
  )
}
