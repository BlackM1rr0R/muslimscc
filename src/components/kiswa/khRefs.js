// /kiswa və /hilye — saf köməkçilər (JSX-siz: seo-body.mjs və testlər də işlədir)
import { surahName } from '../rabbana/rabbanaJar.js'

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
/** 107 → "١٠٧" (ayə nömrəsi ﴿…﴾ içində; Intl lazım deyil) */
export const arNum = (n) => String(n).replace(/\d/g, d => AR_DIGITS[d])

/** "22:27-29" → "Həcc 22:27–29" (surə adı interfeys dilində) */
export function rangeLabel(r, lang) {
  const [s, rest] = r.split(':')
  return `${surahName(Number(s), lang)} ${s}:${rest.replace('-', '–')}`
}
