// ═══════════════════════════════════════════════════════
// Lüğət termini ↔ səhabə profili — daxili keçidlər (SEO, statik HTML: scripts/seo-body.mjs).
//
// Yeni mətn YAZILMIR: terminin saytdakı ingiliscə tərifində səhabənin adı hərfən keçirsə
// (məs. "Hurub ar-Riddah … during the caliphate of Abu Bakr"), termin səhifəsi həmin səhabənin
// profilinə, profil isə həmin terminə link verir. Link mətni — saytın öz adları (SAHABA.name,
// termin adı). Ad nümunələri qəsdən dardır (tam ad / fərqləndirici hissə, söz sərhədi ilə);
// tests/unit/cross-links.test.js tapılan cütləri sabitləyir — yeni termin əlavə olunanda yoxla.
// ═══════════════════════════════════════════════════════

const Q = "['‘’]?" // ‘Uthman, Mu'adh, Sa'd — apostrof variantları
const word = (src) => new RegExp(`(?<![A-Za-z])${src}(?![A-Za-z])`)

/** səhabə slug → ingiliscə tərifdə adını tanıyan nümunə */
export const SAHABA_NAME_PATTERNS = {
  'abu-bakr-as-siddiq': word('Abu Bakr'),
  'umar-ibn-al-khattab': word(`${Q}Umar(?! ibn ${Q}Abd)`),
  'uthman-ibn-affan': word(`${Q}Uthman`),
  'ali-ibn-abi-talib': word(`${Q}Ali(?! ${Q}Imran)`),
  'khadijah-bint-khuwaylid': word('Khadij(?:a|ah)'),
  'aisha-bint-abi-bakr': word(`${Q}A${Q}ishah?`),
  'fatimah-bint-muhammad': word('Fatim(?:a|ah)'),
  'bilal-ibn-rabah': word('Bilal'),
  'abu-hurairah': word('Abu Hura[iy]rah'),
  'abdullah-ibn-masud': word(`Ibn Mas${Q}ud`),
  'salman-al-farisi': word('Salman'),
  'abu-dharr-al-ghifari': word('Abu Dharr'),
  'muadh-ibn-jabal': word(`Mu${Q}adh`),
  'zaid-ibn-harithah': word('Za[iy]d ibn Harith(?:a|ah)'),
  'khalid-ibn-al-walid': word('Khalid ibn al-Walid'),
  'saad-ibn-abi-waqqas': word(`Sa${Q}d ibn Abi Waqqas`),
  'talha-ibn-ubaydullah': word('Talhah?'),
  'zubayr-ibn-al-awwam': word('(?:az-)?Zubayr'),
  'anas-ibn-malik': word('Anas ibn Malik'),
  'abu-ubaidah-ibn-al-jarrah': word(`Abu ${Q}Ubai?y?dah`),
}

/**
 * glossary (GLOSSARY massivi: { id, def: { en } }) → Map(termId → [sahabaSlug…]) və tərsi.
 * sahabaSlugs — mövcud profillər (yalnız onlara link verilir).
 */
export function buildCrossLinks(glossary, sahabaSlugs) {
  const known = new Set(sahabaSlugs)
  const termToSahaba = new Map()
  const sahabaToTerms = new Map()
  for (const t of glossary) {
    const en = (t.def && t.def.en) || ''
    const hits = Object.entries(SAHABA_NAME_PATTERNS).filter(([slug, re]) => known.has(slug) && re.test(en)).map(([slug]) => slug)
    if (!hits.length) continue
    termToSahaba.set(t.id, hits)
    for (const s of hits) {
      if (!sahabaToTerms.has(s)) sahabaToTerms.set(s, [])
      sahabaToTerms.get(s).push(t.id)
    }
  }
  return { termToSahaba, sahabaToTerms }
}
