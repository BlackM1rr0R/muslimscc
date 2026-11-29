// ═══════════════════════════════════════════════════════
// Təşəhhüddə əllər — sağ əlin iki forması, sol əl, baxış, ixtilaf qeydi
//
// Yuxarıdan görünüş (HandDetail ilə eyni üslub: yalnız əl, qolluq, bud
// konturu; baş/üz/bədən çəkilmir):
//   1 — barmaqlar yumulub, şəhadət barmağı işarə edir (Müslim 580)
//   2 — baş barmaq orta barmağın üstündə, halqa (Müslim 579, Əbu Davud 726)
// Baxış xətti şəhadət barmağının ucuna gedir (Nəsai 1275, Əbu Davud 990).
// Barmağın tərpədilməsi və nə vaxt qaldırılması ixtilaflıdır — hökm yoxdur,
// «imamınızdan soruşun». Məzmun: prayerGuide.js → TASHAHHUD_HAND.
// ═══════════════════════════════════════════════════════
import { Hand } from './handShape'
import Icon from '../Icon'
import { PG_TEXT, TASHAHHUD_HAND, refText, refUrl } from '../../data/prayerGuide'
import { pickUi } from '../../utils/uiText'

function RefList({ refs, lang }) {
  return (
    <span className="hd-cap-refs th-refs">
      {refs.map((r, i) => {
        const url = refUrl(r)
        const txt = refText(r, lang)
        return (
          <span key={i} className="hd-cap-ref">
            {url ? <a href={url} target="_blank" rel="noopener noreferrer">{txt}</a> : txt}
          </span>
        )
      })}
    </span>
  )
}

// Söz nişanı (HandDetail-dəki kimi)
function Tag({ x, y, text, lang, accent = false, fs = 12 }) {
  const w = Math.round(String(text).length * fs * 0.58) + 22
  return (
    <g transform={`translate(${x} ${y})`} className={accent ? 'hd-tag is-accent' : 'hd-tag'}>
      <rect x={-w / 2} y={-12} width={w} height={24} rx={12} />
      <text y={fs * 0.36} style={{ fontSize: fs }} textAnchor="middle" direction={lang === 'ar' ? 'rtl' : 'ltr'}>{text}</text>
    </g>
  )
}

// Bir panel: bud konturu + sağ əl (yuxarıdan), şəhadət barmağının ucu yuxarıda
const S = 1.12
const tipOf = (x, y) => ({ x: x - 19 * S, y: y - 100 * S })

export default function TashahhudHands({ lang = 'az' }) {
  const l = PG_TEXT[lang] ? lang : 'en'
  const t = pickUi(PG_TEXT, l, 'en')
  const D = TASHAHHUD_HAND
  const p = (o) => pickUi(o, l, 'en')
  const num = (n) => (l === 'ar' ? ['١', '٢'][n - 1] : String(n))
  const P1 = { x: 92, y: 206 }
  const P2 = { x: 236, y: 206 }
  const t1 = tipOf(P1.x, P1.y)
  const t2 = tipOf(P2.x, P2.y)
  const caption = `${p(D.title)}: ${D.forms.map(f => `${p(f.name)} — ${p(f.text)}`).join(' ')} ${p(D.gaze.text)}`
  return (
    <section className="pg-block th-block" aria-labelledby="th-title" data-testid="tashahhud-hands">
      <h3 className="pg-label th-title" id="th-title">{p(D.title)}</h3>
      <p className="th-sub">{p(D.sub)}</p>
      <figure className="th-fig">
        <div className="hd-frame th-frame">
          <svg viewBox="0 0 320 232" className="pp-svg hd-svg th-svg" role="img" aria-label={caption} focusable="false">
            {[P1, P2].map((P, i) => (
              <path key={i} className="hd-limb" d={`M ${P.x - 50} 232 L ${P.x - 46} 70 C ${P.x - 46} 30 ${P.x + 46} 30 ${P.x + 46} 70 L ${P.x + 50} 232 Z`} />
            ))}
            {/* baxış xətti → şəhadət barmağının ucu */}
            <g className="hd-ray th-gaze">
              <path d={`M 160 30 L ${t1.x.toFixed(1)} ${(t1.y - 6).toFixed(1)}`} fill="none" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />
              <path d={`M 160 30 L ${t2.x.toFixed(1)} ${(t2.y - 6).toFixed(1)}`} fill="none" strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />
              <circle cx={t1.x} cy={t1.y - 4} r="3.4" />
              <circle cx={t2.x} cy={t2.y - 4} r="3.4" />
            </g>
            <Hand x={P1.x} y={P1.y} s={S} side="R" view="back" shape="fist" arm={40} />
            <Hand x={P2.x} y={P2.y} s={S} side="R" view="back" shape="ring" arm={40} />
            <Tag x={160} y={22} text={p(D.labels.gaze)} lang={l} />
            <Tag x={P1.x + 30} y={214} text={num(1)} lang={l} accent fs={13} />
            <Tag x={P2.x + 30} y={214} text={num(2)} lang={l} accent fs={13} />
            {/* halqa göstəricisi */}
            <path d={`M ${P2.x - 8 * S + 10} ${P2.y - 60 * S} L ${P2.x + 44} ${P2.y - 78}`} className="hd-guide" strokeWidth="1.4" fill="none" />
            <Tag x={P2.x + 54} y={P2.y - 84} text={p(D.labels.ring)} lang={l} fs={11} />
          </svg>
          <span className="hd-view">{p({ az: 'Sağ əl · yuxarıdan', en: 'Right hand · from above', ru: 'Правая рука · сверху', ar: 'اليد اليمنى · من الأعلى', tr: 'Sağ el · yukarıdan' })}</span>
        </div>
        <figcaption className="th-cap">
          <ol className="th-list">
            {D.forms.map((f, i) => (
              <li key={f.id} className="th-item" data-form={f.id}>
                <span className="th-num ui-num" aria-hidden="true">{num(i + 1)}</span>
                <div>
                  <span className="th-name">{p(f.name)}</span>
                  <p className="th-text">{p(f.text)}</p>
                  <RefList refs={f.refs} lang={l} />
                </div>
              </li>
            ))}
          </ol>
          <ul className="th-facts">
            <li><Icon name="touch" size={16} className="th-fact-ic" /><div><p className="th-text">{p(D.left.text)}</p><RefList refs={D.left.refs} lang={l} /></div></li>
            <li data-fact="gaze"><Icon name="eye" size={16} className="th-fact-ic" /><div><p className="th-text">{p(D.gaze.text)}</p><RefList refs={D.gaze.refs} lang={l} /></div></li>
          </ul>
        </figcaption>
      </figure>
      <div className="pg-note pg-note--ask th-note" role="note">
        <Icon name="info" size={18} className="pg-note-ic" />
        <div>
          <span className="pg-note-title">{t.askImam}</span>
          <p>{p(D.note)}</p>
        </div>
      </div>
    </section>
  )
}
