// ═══════════════════════════════════════════════════════
// /tawheed — «nəfy | isbat»: kəlmənin iki hissəsi düymədir; seçilən hissə vurğulanır, digəri sönür.
// Kəlmənin özü (ayə sitatı deyil): «لَا إِلَٰهَ إِلَّا ٱللَّهُ» — tawheedData.js → KALIMA.
// İzah paneli aria-live="polite" (seçim dəyişəndə oxunur). Prerender = ilk render: «bütöv».
// Hərəkət: yalnız rəng/opacity keçidi; azaldılmış hərəkətdə keçid yoxdur (CSS).
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import { KALIMA } from './tawheedData'

const PARTS = ['all', 'nafy', 'ithbat']

export default function KalimaSplit({ t }) {
  const [part, setPart] = useState('all')
  const p = t.parts[part]
  const toggle = (x) => setPart(cur => (cur === x ? 'all' : x))
  return (
    <div className="tw-split" data-testid="tw-split" data-part={part}>
      <div className="tw-split__kalima" dir="rtl">
        <button type="button" className="tw-split__half tw-split__half--nafy" data-testid="tw-half" data-half="nafy"
          aria-pressed={part === 'nafy'} onClick={() => toggle('nafy')}>
          <span className="tw-split__ar ui-arabic" lang="ar">{KALIMA.nafy}</span>
          <span className="tw-split__tag" dir="auto"><Icon name="close" size={14} /> <span>{t.split.nafy}</span></span>
        </button>
        <span className="tw-split__bar" aria-hidden="true" />
        <button type="button" className="tw-split__half tw-split__half--ithbat" data-testid="tw-half" data-half="ithbat"
          aria-pressed={part === 'ithbat'} onClick={() => toggle('ithbat')}>
          <span className="tw-split__ar ui-arabic" lang="ar">{KALIMA.ithbat}</span>
          <span className="tw-split__tag" dir="auto"><Icon name="check" size={14} /> <span>{t.split.ithbat}</span></span>
        </button>
      </div>

      <div className="tw-split__seg" role="group" aria-label={t.splitLabel}>
        {PARTS.map(x => (
          <button key={x} type="button" className={`ui-chip tw-split__btn${part === x ? ' is-on' : ''}`}
            data-testid="tw-part" data-part={x} aria-pressed={part === x} onClick={() => setPart(x)}>
            {t.split[x]}
          </button>
        ))}
      </div>

      <div className="tw-split__panel" aria-live="polite" data-testid="tw-part-panel">
        <h3 className="tw-split__h">{p.h}</h3>
        <p>{p.text}</p>
      </div>
    </div>
  )
}
