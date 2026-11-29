// ═══════════════════════════════════════════════════════
// Mehrabın SXEMATİK önündən görünüşü (SVG, viewBox 0 0 320 400) və yuxarıdan planı (0 0 200 90).
// • step (0…7): neçə layın göründüyü — divar → niş → sütunlar → tağ → yarımgünbəz → çərçivə → yazı → təpəlik.
//   Hər lay həmişə DOM-dadır (prerender = ilk render: step 0); görünməyənlər .is-hidden (opacity 0).
//   Yeni görünən lay bir dəfə yuxarıdan «enir» (transform + opacity, SONLU); azaldılmış hərəkətdə — ani.
// • Üslub (mihrabData.MH_STYLES): plan, yarımgünbəz (yivli / ablaq / müqərnəs / kaşı), sütunlar, çərçivə, təpəlik.
// • Canlı varlıq yoxdur; yazı zolağındakı xətlər mücərrəd bəzəkdir (uydurma yazı yoxdur).
// • Şəkil aria-hidden: klaviatura yolu — səhifədəki düymələrdir, vəziyyət role=status ilə elan olunur.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { abstractStroke } from '../kiswa/KiswaArt'
import {
  ELEV, PLAN, archPath, archApex, flutePaths, voussoirs, muqarnasCells, twistLines, crestPath, planPath,
} from './mihrabGeom'

const LAYERS = ['wall', 'niche', 'columns', 'arch', 'hood', 'frame', 'inscription', 'crest']

function Column({ x, w, y0, y1, twisted }) {
  return (
    <g className="mh-col">
      <rect x={x - 2} y={y1 - 8} width={w + 4} height="8" rx="1" className="mh-col__base" />
      <rect x={x} y={y0 + 7} width={w} height={y1 - y0 - 15} className="mh-col__shaft" />
      {twisted && twistLines(x, y0 + 7, y1 - 8, w, 9).map((d, i) => <path key={i} d={d} className="mh-col__twist" />)}
      <rect x={x - 2} y={y0} width={w + 4} height="8" rx="1" className="mh-col__cap" />
    </g>
  )
}

export default function MihrabArt({ style, step }) {
  const uid = useId().replace(/:/g, '')
  const { w, h, floor, x0, x1, spring, frameX0, frameX1, frameY } = ELEV
  const kind = style.arch
  const apex = archApex(kind, x0, x1, spring)
  const cx = (x0 + x1) / 2
  const shown = (id) => LAYERS.indexOf(id) <= step
  const cls = (id, extra = '') => `mh-layer mh-layer--${id}${shown(id) ? ' is-shown' : ' is-hidden'}${extra}`
  const nicheD = `${archPath(kind, x0, x1, spring)} L${x1} ${floor} L${x0} ${floor} Z`
  const outerD = `${archPath(kind, x0 - 11, x1 + 11, spring)} Z`
  const archOnlyD = `${archPath(kind, x0, x1, spring)} Z`
  const insY = frameY + 8
  const tileFrame = style.frame === 'tile'

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`mh-svg mh-svg--${style.id}`} aria-hidden="true" focusable="false"
      data-testid="mh-svg" data-style={style.id} data-step={step}>
      <defs>
        <linearGradient id={`ns${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="mh-shade-dark" />
          <stop offset=".5" className="mh-shade-light" />
          <stop offset="1" className="mh-shade-dark" />
        </linearGradient>
        <clipPath id={`ac${uid}`}><path d={archOnlyD} /></clipPath>
        <clipPath id={`nc${uid}`}><path d={nicheD} /></clipPath>
        <pattern id={`tp${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" className="mh-tile-bg" />
          <path d="M6 0 L12 6 L6 12 L0 6 Z" className="mh-tile-fg" />
        </pattern>
      </defs>

      {/* 1. Qiblə divarı — daş hörgü */}
      <g className={cls('wall')} data-layer="wall">
        <rect x="0" y="0" width={w} height={floor} className="mh-wall" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${40 + i * 40} H${w}`} className="mh-course" />)}
        <rect x="0" y={floor} width={w} height={h - floor} className="mh-floor" />
        <path d={`M0 ${floor} H${w}`} className="mh-floorline" />
      </g>

      {/* 6. Çərçivə və tağaltı üçbucaqlar */}
      <g className={cls('frame')} data-layer="frame">
        <rect x={frameX0} y={frameY} width={frameX1 - frameX0} height={floor - frameY} className={`mh-frame mh-frame--${style.frame}`} />
        <rect x={frameX0 + 7} y={frameY + 7} width={frameX1 - frameX0 - 14} height={floor - frameY - 7} className="mh-frame__inner" />
        {tileFrame && <rect x={frameX0 + 7} y={frameY + 7} width={frameX1 - frameX0 - 14} height={floor - frameY - 7} fill={`url(#tp${uid})`} className="mh-frame__tile" />}
        {!tileFrame && [frameX0 + 30, frameX1 - 30].map(x => (
          <g key={x} className="mh-roundel">
            <circle cx={x} cy={frameY + 62} r="13" />
            <path d={`M${x - 13} ${frameY + 62} H${x + 13} M${x} ${frameY + 49} V${frameY + 75} M${x - 9} ${frameY + 53} L${x + 9} ${frameY + 71} M${x + 9} ${frameY + 53} L${x - 9} ${frameY + 71}`} />
          </g>
        ))}
      </g>

      {/* 4. Tağ — xarici zolaq (Məmlükdə növbəli iki rəngli daş) */}
      <g className={cls('arch')} data-layer="arch">
        {style.hood === 'ablaq'
          ? voussoirs(kind, x0, x1, spring, 11, 13).map((v, i) => <path key={i} d={v.d} className={`mh-vous${v.alt ? ' is-alt' : ''}`} />)
          : <path d={outerD} className="mh-archband" />}
      </g>

      {/* 2. Çökək niş — kölgə ilə dərinlik (plan formasına görə) */}
      <g className={cls('niche')} data-layer="niche">
        <path d={nicheD} className="mh-niche" />
        <g clipPath={`url(#nc${uid})`}>
          {style.plan === 'semi' && <rect x={x0} y={apex} width={x1 - x0} height={floor - apex} fill={`url(#ns${uid})`} className="mh-niche__shade" />}
          {style.plan === 'penta' && (
            <>
              <rect x={x0} y={apex} width="26" height={floor - apex} className="mh-facet mh-facet--side" />
              <rect x={x1 - 26} y={apex} width="26" height={floor - apex} className="mh-facet mh-facet--side" />
              <path d={`M${x0 + 26} ${spring} V${floor} M${x1 - 26} ${spring} V${floor}`} className="mh-facet__line" />
            </>
          )}
          {style.plan === 'rect' && <rect x={x0 + 6} y={apex} width={x1 - x0 - 12} height={floor - apex} className="mh-niche__flat" />}
          {style.frame === 'panels' && [0, 1, 2, 3].map(i => (
            <rect key={i} x={x0} y={floor - 30 - i * 26} width={x1 - x0} height="13" className={`mh-panel${i % 2 ? ' is-alt' : ''}`} />
          ))}
          {style.hood === 'tile' && <rect x={x0} y={spring} width={x1 - x0} height={floor - spring} fill={`url(#tp${uid})`} className="mh-niche__tile" />}
        </g>
      </g>

      {/* 5. Yarımgünbəz (tağın içi, dayaq xəttindən yuxarı) */}
      <g className={cls('hood')} data-layer="hood" clipPath={`url(#ac${uid})`}>
        {style.hood === 'fluted' && flutePaths(kind, x0, x1, spring, 11).map((d, i) => <path key={i} d={d} className="mh-flute" />)}
        {style.hood === 'ablaq' && <path d={archOnlyD} className="mh-hood-plain" />}
        {style.hood === 'muqarnas' && muqarnasCells(x0, x1, spring, apex, 4).map((c, i) => <path key={i} d={c.d} className={`mh-cell mh-cell--t${c.tier}`} />)}
        {style.hood === 'tile' && (
          <>
            <path d={archOnlyD} className="mh-hood-tile" />
            <path d={archPath(kind, x0 + 14, x1 - 14, spring)} className="mh-hood-tile__line" />
            <path d={archPath(kind, x0 + 28, x1 - 28, spring)} className="mh-hood-tile__line" />
          </>
        )}
      </g>

      {/* 3. Künc sütunları */}
      <g className={cls('columns')} data-layer="columns">
        {style.cols === 'double'
          ? [x0 - 22, x0 - 12, x1 + 4, x1 + 14].map(x => <Column key={x} x={x} w={7} y0={spring - 8} y1={floor} />)
          : [x0 - 12, x1 + 3].map(x => <Column key={x} x={x} w={9} y0={spring - 8} y1={floor} twisted={style.cols === 'twisted'} />)}
      </g>

      {/* 7. Yazı zolağı — mücərrəd bəzək (yazı deyil); kaşı üslubunda yanlarda da */}
      <g className={cls('inscription')} data-layer="inscription">
        <rect x={frameX0 + 10} y={insY} width={frameX1 - frameX0 - 20} height="22" rx="2" className="mh-band" />
        <path d={abstractStroke(frameX0 + 14, frameX1 - frameX0 - 28, insY + 2, 18, 1)} className="mh-script" />
        {tileFrame && [frameX0 + 10, frameX1 - 26].map(x => (
          <g key={x}>
            <rect x={x} y={insY + 28} width="16" height={floor - insY - 30} className="mh-band" />
            {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${x + 4} ${insY + 40 + i * 26} q4 -6 8 0`} className="mh-script" />)}
          </g>
        ))}
      </g>

      {/* 8. Təpəlik — yalnız üslubun nümunəsində varsa */}
      <g className={cls('crest', style.crest ? '' : ' is-none')} data-layer="crest">
        {style.crest && <path d={crestPath(frameX0 + 6, frameX1 - 6, frameY, 24, 9)} className="mh-crest" />}
      </g>

      {/* Mərkəz oxu (qiblə istiqaməti) — həmişə */}
      <path d={`M${cx} ${floor + 6} V${floor + 16}`} className="mh-axis" />
    </svg>
  )
}

/** Yuxarıdan plan: qiblə divarı, niş və qiblə oxu */
export function MihrabPlan({ shape }) {
  const { w, h, wallY, wallH, x0, x1 } = PLAN
  const cx = (x0 + x1) / 2
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mh-plan" aria-hidden="true" focusable="false" data-testid="mh-plan" data-plan={shape}>
      <rect x="6" y={wallY} width={w - 12} height={wallH} className="mh-plan__wall" />
      <path d={planPath(shape)} className="mh-plan__niche" />
      <path d={`M${cx} ${wallY + wallH + 20} V${wallY - 16}`} className="mh-plan__axis" />
      <path d={`M${cx} ${wallY - 22} l-5 8 h10 z`} className="mh-plan__arrow" />
      <path d={`M14 ${wallY + wallH + 14} H${x0 - 12} M${x1 + 12} ${wallY + wallH + 14} H${w - 14}`} className="mh-plan__floor" />
    </svg>
  )
}

export { LAYERS }
