// Daxili keçid önbaxışı (utils/linkPreview.js, components/LinkPreviewCard.jsx → loadPreview, utils/hadithData → loadHadithRow)
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { previewTarget, shouldPreview, placeCard, targetKey } from '../../src/utils/linkPreview.js'

vi.mock('../../src/utils/hadithData', () => ({ loadHadithRow: vi.fn() }))
vi.mock('../../src/components/quote/content', () => ({ fetchAyah: vi.fn() }))
const { loadHadithRow } = await import('../../src/utils/hadithData')
const { fetchAyah } = await import('../../src/components/quote/content')
const { loadPreview, ayahEdition, T } = await import('../../src/components/LinkPreviewCard.jsx')

describe('previewTarget', () => {
  it('ayə: ?a= və /<surə>/<ayə>, dil prefiksi ilə və onsuz', () => {
    expect(previewTarget('/quran/2-al-baqara', '?a=255')).toEqual({ kind: 'ayah', s: 2, a: 255 })
    expect(previewTarget('/en/quran/2-al-baqara', '?x=1&a=7')).toEqual({ kind: 'ayah', s: 2, a: 7 })
    expect(previewTarget('/quran/2/255', '')).toEqual({ kind: 'ayah', s: 2, a: 255 })
    expect(previewTarget('/fil/quran/36', '?a=1')).toEqual({ kind: 'ayah', s: 36, a: 1 })
  })
  it('hədis: /hadith/<id>', () => {
    expect(previewTarget('/hadith/123')).toEqual({ kind: 'hadith', id: '123' })
    expect(previewTarget('/ru/hadith/42/')).toEqual({ kind: 'hadith', id: '42' })
  })
  it('önbaxışsız: surə (ayəsiz), siyahı, səhv nömrə, başqa bölmə', () => {
    expect(previewTarget('/quran/2-al-baqara', '')).toBeNull()
    expect(previewTarget('/quran', '?a=1')).toBeNull()
    expect(previewTarget('/hadith')).toBeNull()
    expect(previewTarget('/quran/115', '?a=1')).toBeNull()
    expect(previewTarget('/quran/0', '?a=1')).toBeNull()
    expect(previewTarget('/quran/2', '?a=0')).toBeNull()
    expect(previewTarget('/duas/12')).toBeNull()
    expect(previewTarget('/hadith/<x>')).toBeNull()
    expect(previewTarget('')).toBeNull()
  })
  it('targetKey', () => {
    expect(targetKey({ kind: 'ayah', s: 2, a: 255 })).toBe('a:2:255')
    expect(targetKey({ kind: 'hadith', id: '9' })).toBe('h:9')
    expect(targetKey(null)).toBe('')
  })
})

describe('shouldPreview', () => {
  const base = { inMain: true, optOut: false, sameAsCurrent: false, text: 'Bukhari 1' }
  it('məzmundakı adi keçid — bəli', () => expect(shouldPreview(base)).toBe(true))
  it('menyu / [data-no-preview] / cari səhifə — xeyr', () => {
    expect(shouldPreview({ ...base, inMain: false })).toBe(false)
    expect(shouldPreview({ ...base, optOut: true })).toBe(false)
    expect(shouldPreview({ ...base, sameAsCurrent: true })).toBe(false)
  })
  it('keçid ərəb mətnini artıq göstərirsə — xeyr', () => {
    expect(shouldPreview({ ...base, text: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ وَإِنَّمَا لِكُلِّ' })).toBe(false)
    expect(shouldPreview({ ...base, text: 'البخاري 1' })).toBe(true)
  })
})

describe('placeCard', () => {
  const rect = { top: 100, bottom: 120, left: 50, right: 150 }
  it('altda yer var — altda, ekrandan çıxmır', () => {
    expect(placeCard(rect, 1200, 800)).toEqual({ left: 50, width: 360, top: 128 })
    expect(placeCard({ ...rect, left: 1100, right: 1180 }, 1200, 800).left).toBe(1200 - 360 - 8)
  })
  it('altda yer azdır, yuxarıda çox — yuxarıda (bottom)', () => {
    expect(placeCard({ top: 700, bottom: 720, left: 10, right: 60 }, 1200, 800)).toEqual({ left: 10, width: 360, bottom: 108 })
  })
  it('dar ekran və RTL', () => {
    expect(placeCard(rect, 320, 640).width).toBe(304)
    expect(placeCard({ top: 100, bottom: 120, left: 600, right: 900 }, 1200, 800, { rtl: true }).left).toBe(900 - 360)
  })
})

describe('loadPreview', () => {
  beforeEach(() => { loadHadithRow.mockReset(); fetchAyah.mockReset() })

  it('hədis: ərəb mətni — matn (isnadsız), HE tərcüməsi istinadla', async () => {
    const ar = 'حَدَّثَنَا فُلاَنٌ، عَنْ فُلاَنٍ، قَالَ قَالَ رَسُولُ اللَّهِ صلى الله عليه وسلم ‏"‏ إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ ‏"‏‏.‏'
    const m = ar.indexOf('إِنَّمَا')
    loadHadithRow.mockResolvedValue({ id: 1, ar, m, source: 'Buxari 1', text: 'Actions are by intentions.', he: 5 })
    const d = await loadPreview({ kind: 'hadith', id: '1' }, 'en')
    expect(d.ar).toContain('إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ')
    expect(d.ar).not.toContain('حَدَّثَنَا')
    expect(d.tr).toBe('Actions are by intentions.')
    expect(d.note).toBe('') // 2026-12-26: HE istinadı göstərilmir (/hadith-sources)
    expect(d.ref).toMatch(/1/)
  })
  it('hədis: AI tərcüməsi etiketsiz göstərilmir; ərəbcədə tərcümə yoxdur; tapılmayan — null', async () => {
    loadHadithRow.mockResolvedValue({ id: 2, ar: 'نص', m: 0, source: 'Muslim 2', text: '', mt: 'Machine text' })
    const d = await loadPreview({ kind: 'hadith', id: '2' }, 'az')
    expect(d.tr).toBe('Machine text')
    expect(d.note).toBeTruthy()
    const a = await loadPreview({ kind: 'hadith', id: '2' }, 'ar')
    expect(a.tr).toBe('')
    loadHadithRow.mockResolvedValue(null)
    expect(await loadPreview({ kind: 'hadith', id: 'x' }, 'en')).toBeNull()
  })
  it('hədis: bu dildə öz tərcüməsi yoxdursa — false (kart göstərilmir); saytın dili (siteLang) ilə yüklənir', async () => {
    // əlavə dil: siyahıda yalnız ingiliscə AI tərcüməsi — ingiliscəyə düşülmür (2026-12-24)
    loadHadithRow.mockResolvedValue({ id: 3, ar: 'نص', m: 0, source: 'Muslim 3', text: '', mt: 'English AI', mtLang: 'en' })
    expect(await loadPreview({ kind: 'hadith', id: '3' }, 'en', undefined, 'de')).toBe(false)
    expect(loadHadithRow).toHaveBeenLastCalledWith('de', '3')
    // həmin dilin öz AI tərcüməsi — göstərilir
    loadHadithRow.mockResolvedValue({ id: 3, ar: 'نص', m: 0, source: 'Muslim 3', text: '', mt: 'Deutsch KI', mtLang: 'de' })
    const de = await loadPreview({ kind: 'hadith', id: '3' }, 'en', undefined, 'de')
    expect(de).toMatchObject({ tr: 'Deutsch KI', trLang: 'de' })
    // əsas dildə heç bir tərcümə yoxdur — false
    loadHadithRow.mockResolvedValue({ id: 4, ar: 'نص', m: 0, source: 'Muslim 4', text: '' })
    expect(await loadPreview({ kind: 'hadith', id: '4' }, 'az')).toBe(false)
    // ərəbcə — həmişə
    expect(await loadPreview({ kind: 'hadith', id: '4' }, 'ar', undefined, 'ar')).toMatchObject({ tr: '' })
  })
  it('ayə: fetchAyah, əlavə dilin öz nəşri, QuranEnc dilində ingiliscə', async () => {
    fetchAyah.mockResolvedValue({ ar: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ', text: 'Allah!', ref: 'Al-Baqara 2:255' })
    const d = await loadPreview({ kind: 'ayah', s: 2, a: 255 }, 'ru')
    expect(fetchAyah).toHaveBeenCalledWith(2, 255, 'ru', undefined, '')
    expect(d).toMatchObject({ ar: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ', tr: 'Allah!', trLang: 'ru' })
    expect((await loadPreview({ kind: 'ayah', s: 2, a: 255 }, 'ar')).tr).toBe('')
    expect(ayahEdition('de')).toEqual({ edition: 'de.bubenheim', trLang: 'de' })
    expect(ayahEdition('az')).toEqual({ edition: '', trLang: 'az' })
  })
  it('5 əsas dilin mətni var', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) expect(Object.values(T[l]).every(Boolean)).toBe(true)
  })
})
