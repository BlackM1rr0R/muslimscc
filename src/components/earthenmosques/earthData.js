// ═══════════════════════════════════════════════════════
// /earthen-mosques — «Timbuktu və Cenne: torpaqdan məscidlər» — məlumat və mənbələr (dildən asılı olmayan).
// QAYDA: hər iddianın mənbəsi var; mənbələr fərqlidirsə (əs-Sahili, Cennenin 1907 binası, «Sankore universiteti») — hər ikisi.
// • Neytral: son münaqişə haqqında yalnız bir faktiki cümlə (Sidi Yəhya qapısı). İnsan təsviri yoxdur.
// • Şəkil SXEMATİKDİR: ölçülər miqyaslı deyil. Mətnlər: earthText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const EM_SRC = {
  unescoDj: { label: 'UNESCO — Old Towns of Djenné', lang: 'en', url: 'https://whc.unesco.org/en/list/116/' },
  unescoTb: { label: 'UNESCO — Timbuktu', lang: 'en', url: 'https://whc.unesco.org/en/list/119/' },
  unescoEarth: { label: 'UNESCO — World Heritage Earthen Architecture Programme', lang: 'en', url: 'https://whc.unesco.org/en/earthen-architecture/' },
  akdn: { label: 'Aga Khan Trust for Culture — Mali', lang: 'en', url: 'https://the.akdn/en/where-we-work/west-africa/mali/cultural-development-mali' },
  tdvTb: { label: 'TDV İslâm Ansiklopedisi — Tinbüktü', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/tinbuktu' },
  tdvDj: { label: 'TDV İslâm Ansiklopedisi — Cenne', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/cenne' },
  wDjMosque: { label: 'Wikipedia — Great Mosque of Djenné', lang: 'en', url: 'https://en.wikipedia.org/wiki/Great_Mosque_of_Djenn%C3%A9' },
  wDjTown: { label: 'Wikipedia — Djenné', lang: 'en', url: 'https://en.wikipedia.org/wiki/Djenn%C3%A9' },
  frDj: { label: 'Wikipédia — Grande mosquée de Djenné', lang: 'fr', url: 'https://fr.wikipedia.org/wiki/Grande_mosqu%C3%A9e_de_Djenn%C3%A9' },
  wDjing: { label: 'Wikipedia — Djinguereber Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Djinguereber_Mosque' },
  wSankore: { label: 'Wikipedia — Sankoré Madrasah', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sankor%C3%A9_Madrasah' },
  wSidi: { label: 'Wikipedia — Sidi Yahya Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sidi_Yahya_Mosque' },
  wStyle: { label: 'Wikipedia — Sudano-Sahelian architecture', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sudano-Sahelian_architecture' },
  wAdobe: { label: 'Wikipedia — Adobe', lang: 'en', url: 'https://en.wikipedia.org/wiki/Adobe' },
}
export const srcList = (ids) => ids.map(id => EM_SRC[id]).filter(Boolean)

// Qurma mərhələləri — sıra ilə; hər biri əvvəlkilərin üstünə gəlir
export const EM_STEPS = [
  { id: 'base', src: ['wDjMosque'] },
  { id: 'brick', src: ['wDjTown', 'wDjMosque'] },
  { id: 'mortar', src: ['wDjTown', 'wDjMosque'] },
  { id: 'toron', src: ['wDjMosque', 'wStyle', 'frDj'] },
  { id: 'plaster', src: ['wDjTown', 'wDjMosque'] },
  { id: 'gutter', src: ['wDjMosque'] },
]
// Bir il: torpaq divarın dövrü
export const EM_YEAR = [
  { id: 'fresh', src: ['wDjMosque'] },
  { id: 'dry', src: ['wDjMosque', 'frDj'] },
  { id: 'rain', src: ['wDjMosque', 'tdvDj'] },
  { id: 'replaster', src: ['wDjMosque', 'wDjTown', 'akdn'] },
]
// Gecə-gündüz: qalın divar və istilik
export const EM_HEAT = [
  { id: 'day', src: ['frDj', 'wAdobe'] },
  { id: 'night', src: ['wAdobe'] },
]
export const EM_MODES = { build: EM_STEPS, year: EM_YEAR, heat: EM_HEAT }

/** Rejim və addım → divarın vəziyyəti (şəkil üçün, saf) */
export function wallState(mode, i) {
  const all = { base: true, brick: true, mortar: true, toron: true, plaster: 1, gutter: true, cracks: false, rain: false, pit: false, heat: null }
  if (mode === 'build') {
    const on = (id) => EM_STEPS.findIndex(s => s.id === id) <= i
    return { ...all, brick: on('brick'), mortar: on('mortar'), toron: on('toron'), plaster: on('plaster') ? 1 : 0, gutter: on('gutter') }
  }
  if (mode === 'year') {
    const id = EM_YEAR[i].id
    return { ...all, plaster: id === 'rain' ? 0.45 : id === 'dry' ? 0.8 : 1, cracks: id === 'dry' || id === 'rain', rain: id === 'rain', pit: id === 'replaster' }
  }
  return { ...all, heat: EM_HEAT[i].id }
}

export const EM_MOSQUES = [
  { id: 'djenne', src: ['unescoDj', 'wDjMosque', 'akdn', 'tdvDj'] },
  { id: 'djinguereber', src: ['unescoTb', 'wDjing', 'tdvTb', 'akdn'] },
  { id: 'sankore', src: ['unescoTb', 'wSankore'] },
  { id: 'sidiyahya', src: ['unescoTb', 'wSidi'] },
]
export const EM_FACTS = [
  { id: 'why', src: ['unescoEarth', 'wAdobe'] },
  { id: 'debate', src: ['wDjMosque'] },
  { id: 'sahili', src: ['tdvTb', 'wDjing'] },
  { id: 'tower', src: ['wDjMosque', 'akdn'] },
  { id: 'masons', src: ['unescoDj', 'akdn'] },
  { id: 'books', src: ['tdvTb', 'unescoTb', 'wSankore'] },
]
