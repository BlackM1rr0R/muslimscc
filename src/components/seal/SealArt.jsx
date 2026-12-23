// ═══════════════════════════════════════════════════════
// SealArt — addan qurulan həndəsi möhürün SVG-si (/seal)
//
//   <SealArt params={sealParams(name)} label="Həndəsi möhür: Məryəm" />
//
// • Hissələr utils/seal.sealParts-dandır (PNG ixracı da eyni siyahını çəkir) — vektor, istənilən ölçüdə kəskin.
// • Ad dəyişəndə möhür özünü "çəkir": xətlər stroke-dashoffset ilə (bir dəfə, ~1.6 s), doldurmalar
//   yumşaq görünür. Hərəkət azaldılıbsa — dərhal hazır şəkil (styles/SealPage.css).
// ═══════════════════════════════════════════════════════
import { memo, useMemo } from 'react'
import { sealParts, sealSignature } from '../../utils/seal'

function SealArt({ params, label }) {
  const parts = useMemo(() => sealParts(params), [params])
  const sig = sealSignature(params)
  return (
    <svg key={params.seed} className="seal-art" viewBox="-104 -104 208 208" role="img" aria-label={label}
      data-testid="seal-svg" data-sig={sig} focusable="false">
      {parts.map((x, i) => (
        <path key={i} d={x.d} fill={x.fill} stroke={x.stroke} strokeWidth={x.sw || undefined}
          opacity={x.op !== 1 ? x.op : undefined} strokeLinejoin="round" strokeLinecap="round"
          className={x.draw ? 'seal-art__draw' : i === 0 ? undefined : 'seal-art__fill'}
          pathLength={x.draw ? 1 : undefined} />
      ))}
    </svg>
  )
}

export default memo(SealArt)
