// ═══════════════════════════════════════════════════════
// /manuscript — addım panelindəki kiçik alətlər:
// • Choice — radio düymələri «çip» kimi (fieldset + legend; həqiqi <input type="radio">, klaviatura brauzerin özünündür)
// • InkLab — is mürəkkəbi (zamk nisbəti, su) və mazı mürəkkəbi (ardıcıl əlavə et) — rəng manuscriptData.js-dəki saf funksiyalardan
// • QalamCut — qələmin ucu: 5 yonma mərhələsi (nömrələr siyahı ilə eyni) və son kəsik (düz / orta / çox əyri; bucaq sxematik)
// Status mətnləri role="status" ilə (heç vaxt boş role="alert" yoxdur).
// ═══════════════════════════════════════════════════════
import { useId, useRef } from 'react'
import { CUTS, CUT_DRAW, CUT_STEPS, GALL_STEPS, GUM_PARTS, INK_COLORS, WATER, gallInk, sootInk } from './manuscriptData'

export function Choice({ legend, name, value, options, onChange, testId }) {
  const id = useId()
  return (
    <fieldset className="ms-choice" data-testid={testId}>
      <legend className="ms-choice__legend">{legend}</legend>
      <div className="ms-choice__row">
        {options.map(o => (
          <label key={o.value} className="ms-choice__opt">
            <input type="radio" name={`${name}${id}`} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const colorKey = (c) => Object.keys(INK_COLORS).find(k => INK_COLORS[k] === c) || 'none'

function Swatch({ color, label }) {
  return (
    <svg viewBox="0 0 64 64" className="ms-swatch" role="img" aria-label={label} focusable="false">
      <ellipse cx="32" cy="40" rx="26" ry="14" className="ms-swatch__bowl" />
      {color && <ellipse cx="32" cy="37" rx="21" ry="9" fill={color} className="ms-swatch__ink" />}
      <ellipse cx="32" cy="34" rx="26" ry="9" className="ms-swatch__rim" />
    </svg>
  )
}

export function InkLab({ t, ink, setInk }) {
  const it = t.ink
  const resetRef = useRef(null)
  const soot = sootInk(ink.gum, ink.water)
  const gall = gallInk(ink.gall)
  const color = ink.type === 'gall' ? gall.color : soot.color
  const cname = it.colors[colorKey(color)]
  return (
    <div className="ms-tool" data-testid="ms-inklab">
      <Choice legend={it.typeLegend} name="inktype" value={ink.type} testId="ms-inktype"
        options={[{ value: 'soot', label: it.soot }, { value: 'gall', label: it.gall }]}
        onChange={(v) => setInk(s => ({ ...s, type: v }))} />
      <div className="ms-lab">
        <Swatch color={color} label={it.swatch} />
        <div className="ms-lab__body">
          <p className="ms-lab__color" role="status" data-testid="ms-ink-status" data-color={colorKey(color)}>{it.colorNow(cname)}</p>
          {ink.type === 'soot'
            ? <ul className="ms-lab__notes" data-testid="ms-ink-notes">{soot.notes.map(n => <li key={n} data-note={n}>{it.notes[n]}</li>)}</ul>
            : <p className="ms-lab__notes" data-testid="ms-gall-note">{it.gallNotes[gall.stage]}</p>}
        </div>
      </div>
      {ink.type === 'soot' ? (
        <>
          <Choice legend={it.gumLegend} name="gum" value={String(ink.gum)} testId="ms-gum"
            options={GUM_PARTS.map(n => ({ value: String(n), label: it.gumOpt(n) }))}
            onChange={(v) => setInk(s => ({ ...s, gum: Number(v) }))} />
          <Choice legend={it.waterLegend} name="water" value={ink.water} testId="ms-water"
            options={WATER.map(w => ({ value: w, label: it.water[w] }))}
            onChange={(v) => setInk(s => ({ ...s, water: v }))} />
        </>
      ) : (
        <div className="ms-gall" data-testid="ms-gall">
          <ol className="ms-gall__list">
            {GALL_STEPS.map((g, i) => (
              <li key={g} className={i < gall.stage ? 'is-done' : i === gall.stage ? 'is-next' : ''} data-ing={g}>
                <span className="ms-gall__n" aria-hidden="true">{i + 1}</span> {it.add[g]}
              </li>
            ))}
          </ol>
          <div className="ms-gall__row">
            {!gall.done && (
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm ms-gall__btn" data-testid="ms-gall-add" data-ing={GALL_STEPS[gall.stage]}
                onClick={() => { const n = gall.stage + 1; setInk(s => ({ ...s, gall: n })); if (n === GALL_STEPS.length) requestAnimationFrame(() => resetRef.current?.focus()) }}>
                {it.add[GALL_STEPS[gall.stage]]}
              </button>
            )}
            {gall.stage > 0 && (
              <button type="button" ref={resetRef} className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setInk(s => ({ ...s, gall: 0 }))} data-testid="ms-gall-reset">{it.reset}</button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function QalamCut({ t, cut, setCut }) {
  const qt = t.qalam
  const a = CUT_DRAW[cut] ?? CUT_DRAW.middle
  // Ucun son kəsiyi: (232, 50)…(232, 110) xətti bucaq qədər əyilir (sxematik)
  const dx = Math.tan((a * Math.PI) / 180) * 30
  const tip = `M40 54 H176 Q206 58 ${232 - dx} 72 L${232 + dx} 88 Q206 102 176 106 H40 Z`
  return (
    <div className="ms-tool" data-testid="ms-qalam">
      <svg viewBox="0 0 260 160" className="ms-reed" aria-hidden="true" focusable="false" data-cut={cut}>
        <rect x="8" y="54" width="40" height="52" rx="4" className="ms-reed__body" />
        <path d="M44 50 v60" className="ms-reed__node" />
        <path d={tip} className="ms-reed__body" />
        <path d="M120 66 Q160 70 196 76 L196 84 Q160 90 120 94 Q100 80 120 66 Z" className="ms-reed__hollow" />
        <path d={`M${180} 80 H${232}`} className="ms-reed__slit" />
        <path d={`M${232 - dx} 72 L${232 + dx} 88`} className="ms-reed__cut" />
        {[[44, 40, 1], [150, 40, 2], [212, 52, 3], [196, 120, 4], [240, 120, 5]].map(([x, y, n]) => (
          <g key={n} className="ms-reed__mark"><circle cx={x} cy={y} r="9" /><text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text></g>
        ))}
      </svg>
      <p className="ms-note">{qt.schematic}</p>
      <Choice legend={qt.cutLegend} name="cut" value={cut} testId="ms-cut"
        options={CUTS.map(c => ({ value: c, label: qt.cuts[c] }))} onChange={setCut} />
      <p className="ms-lab__color" role="status" data-testid="ms-cut-status">{qt.cutNotes[cut]}</p>
      <h4 className="ms-tool__h">{qt.stepsTitle}</h4>
      <ol className="ms-cutsteps">{CUT_STEPS.map(s => <li key={s}>{qt.cutSteps[s]}</li>)}</ol>
    </div>
  )
}
