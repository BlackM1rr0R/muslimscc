// İşarəli transliterasiya (scripts/arabic-translit-lib.mjs): qayda əsaslı
// çevirici namaz zikrlərinin ərəb mətnindən deterministik nəticə verir;
// yaradılmış fayl (src/data/prayerTranslit.gen.js) mətnlə üst-üstə düşür.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { transliterate, PROFILES } from '../../scripts/arabic-translit-lib.mjs'
import { buildSource } from '../../scripts/build-prayer-translit.mjs'
import { ZIKR } from '../../src/data/prayerGuide.js'
import { PRAYER_TRANSLIT, PRAYER_TRANSLIT_MARKS } from '../../src/data/prayerTranslit.gen.js'
import { zikrTl, translitProfile } from '../../src/components/prayer/zikrTl.js'

const ROOT = path.resolve(__dirname, '../..')
const az = (s) => transliterate(s, 'az')
const en = (s) => transliterate(s, 'en')

describe('çevirici — namaz zikrləri (az)', () => {
  it('Fatihə (Osmani mətn, ayə sonunda fasilə forması)', () => {
    expect(az(ZIKR.fatiha.ar)).toBe('Bismillāhir-raḥmānir-raḥīm. Əl-ḥəmdu lillāhi rabbil-ʿāləmīn. Ar-raḥmānir-raḥīm. Māliki yəvmid-dīn. İyyākə nəʿbudu və iyyākə nəstəʿīn. İhdinaṣ-ṣirāṭal-mustəqīm. Ṣirāṭalləḏīnə ənʿəmtə ʿələyhim ğayril-mağḍūbi ʿələyhim və laḍ-ḍāllīn')
  })
  it('təşəhhüd', () => {
    expect(az(ZIKR.tashahhud.ar)).toBe('Ət-təḥiyyātu lillāhi vaṣ-ṣaləvātu vaṭ-ṭayyibāt, əs-səlāmu ʿələykə əyyuhən-nəbiyyu və raḥmətullāhi və bərakātuh, əs-səlāmu ʿələynā və ʿəlā ʿibādillāhiṣ-ṣāliḥīn, əşhədu ən lā ilāhə illallāh, və əşhədu ənnə muḥəmmədən ʿəbduhū və rasūluh')
  })
  it('salavat', () => {
    expect(az(ZIKR.salawat.ar)).toBe('Allāhummə ṣalli ʿəlā muḥəmmədin və ʿəlā āli muḥəmməd, kəmā ṣalləytə ʿəlā ibrāhīmə və ʿəlā āli ibrāhīm, innəkə ḥəmīdun məcīd, Allāhummə bārik ʿəlā muḥəmmədin və ʿəlā āli muḥəmməd, kəmā bāraktə ʿəlā ibrāhīmə və ʿəlā āli ibrāhīm, innəkə ḥəmīdun məcīd')
  })
  it('təkbir, təsbihlər, rükudan qalxma', () => {
    expect(az(ZIKR.takbir.ar)).toBe('Allāhu əkbar')
    expect(az(ZIKR.ruku.ar)).toBe('Subḥānə rabbiyəl-ʿəẓīm')
    expect(az(ZIKR.sujud.ar)).toBe('Subḥānə rabbiyəl-əʿlā')
    expect(az(ZIKR.sami.ar)).toBe('Səmiʿallāhu limən ḥəmidəh')
    expect(az(ZIKR.rabbana.ar)).toBe('Rabbənā və ləkəl-ḥəmd')
    expect(az(ZIKR.jalsa.ar)).toBe('Rabbiğfir lī, rabbiğfir lī')
  })
  it('istiftah (açılış duası) və istiazə', () => {
    expect(az(ZIKR.istiftah.ar)).toBe('Subḥānəkallāhummə və biḥəmdik, və təbārakəsmuk, və təʿālā cədduk, və lā ilāhə ğayruk')
    expect(az(ZIKR.taawwudh.ar)).toBe('Əʿūḏu billāhi minəş-şəyṭānir-racīm')
  })
  it('İxlas: kiçik vav (ۥ), Osmani idğam, tənvin', () => {
    expect(az(ZIKR.ikhlas.ar)).toBe('Qul huvallāhu əḥəd. Allāhuṣ-ṣaməd. Ləm yəlid və ləm yūləd. Və ləm yəkul ləhū kufuvən əḥəd')
  })
})

describe('çevirici — en / tr profilləri', () => {
  it('Fatihə (en)', () => {
    expect(en(ZIKR.fatiha.ar)).toBe('Bismillāhir-raḥmānir-raḥīm. Al-ḥamdu lillāhi rabbil-ʿālamīn. Ar-raḥmānir-raḥīm. Māliki yawmid-dīn. Iyyāka naʿbudu wa iyyāka nastaʿīn. Ihdinaṣ-ṣirāṭal-mustaqīm. Ṣirāṭalladhīna anʿamta ʿalayhim ghayril-maghḍūbi ʿalayhim wa laḍ-ḍāllīn')
  })
  it('təşəhhüd (en)', () => {
    expect(en(ZIKR.tashahhud.ar)).toBe('At-taḥiyyātu lillāhi waṣ-ṣalawātu waṭ-ṭayyibāt, as-salāmu ʿalayka ayyuhan-nabiyyu wa raḥmatullāhi wa barakātuh, as-salāmu ʿalaynā wa ʿalā ʿibādillāhiṣ-ṣāliḥīn, ashhadu an lā ilāha illallāh, wa ashhadu anna muḥammadan ʿabduhū wa rasūluh')
  })
  it('tr: ق → ḳ, خ → ḫ, qısa fəthə e/a', () => {
    expect(transliterate(ZIKR.fatiha.ar, 'tr')).toContain('İhdinaṣ-ṣirāṭal-musteḳīm')
    expect(transliterate('خَيْرٌ', 'tr')).toBe('Ḫayr')
    expect(transliterate(ZIKR.takbir.ar, 'tr')).toBe('Allāhu ekbar')
  })
})

describe('çevirici — ayrı qaydalar', () => {
  it('oxşar hərflər fərqli işarə alır', () => {
    expect(az('حَمْدٌ')).toBe('Ḥəmd')
    expect(az('هَمْدٌ')).toBe('Həmd')
    expect(az('صَبْرٌ')).toBe('Ṣabr')
    expect(az('سَبْرٌ')).toBe('Səbr')
    expect(az('قَلْبٌ')).toBe('Qalb')
    expect(az('كَلْبٌ')).toBe('Kəlb')
    expect(az('ذِكْرٌ')).toBe('Ḏikr')
    expect(az('زَيْتٌ')).toBe('Zəyt')
    expect(az('ثَوْبٌ')).toBe('Ṯəvb')
    expect(az('ظِلٌّ')).toBe('Ẓill')
    expect(az('ضَرْبٌ')).toBe('Ḍarb')
    expect(az('طَيْرٌ')).toBe('Ṭayr')
  })
  it('şəddə, günəş/ay hərfləri, vəsl, həmzə, tənvin, ة', () => {
    expect(az('الشَّمْسُ وَالْقَمَرُ')).toBe('Əş-şəmsu vəl-qamar')
    expect(az('فِي الْأَرْضِ')).toBe('Fil-arḍ')
    expect(az('سَأَلَ')).toBe('Səʾəl')
    expect(az('مُؤْمِنٌ')).toBe('Muʾmin')
    expect(az('رَحْمَةً')).toBe('Raḥməh')
    expect(az('كِتَابٌ')).toBe('Kitāb')
    expect(az('حَقٌّ')).toBe('Ḥaqq')
    expect(az('قُلِ ادْعُوا')).toBe('Qulidʿū')
    expect(az('هَذَا كِتَابٌ')).toBe('Hāḏā kitāb')
  })
  it('deterministikdir və ərəb mətni olmayan girişdə boş qaytarır', () => {
    for (const z of Object.values(ZIKR)) expect(az(z.ar)).toBe(az(z.ar))
    expect(az('')).toBe('')
  })
  it('işarəli mətndə ərəb hərfi və hərəkə qalmır', () => {
    for (const [p] of Object.entries(PROFILES)) {
      for (const [id, z] of Object.entries(ZIKR)) {
        const s = transliterate(z.ar, p)
        expect(s, `${p}/${id}`).not.toMatch(/[؀-ۿ]/)
        expect(s.length, `${p}/${id}`).toBeGreaterThan(2)
      }
    }
  })
})

describe('yaradılmış fayl və göstərmə', () => {
  it('prayerTranslit.gen.js ərəb mətnindən yenidən qurulanla eynidir (əl ilə dəyişilməyib)', () => {
    const cur = fs.readFileSync(path.join(ROOT, 'src/data/prayerTranslit.gen.js'), 'utf8').replace(/\r\n/g, '\n')
    expect(cur).toBe(buildSource(ZIKR))
  })
  it('hər zikr üçün az/en/tr işarəli forması və hərf açarı var', () => {
    for (const key of ['az-Latn', 'en-Latn', 'tr-Latn']) {
      for (const id of Object.keys(ZIKR)) expect(PRAYER_TRANSLIT[key][id], `${key}/${id}`).toBeTruthy()
      expect(Object.keys(PRAYER_TRANSLIT_MARKS[key])).toHaveLength(17)
    }
    expect(PRAYER_TRANSLIT_MARKS['az-Latn']['ح']).toBe('ḥ')
    expect(PRAYER_TRANSLIT_MARKS['en-Latn']['ذ']).toBe('dh')
  })
  it('zikrTl: az/en/tr — işarəli, ru — mövcud kiril, ar — yoxdur, əlavə dillər — en işarəli', () => {
    expect(zikrTl('takbir', 'az')).toBe('Allāhu əkbar')
    expect(zikrTl('takbir', 'en')).toBe('Allāhu akbar')
    expect(zikrTl('takbir', 'ru')).toBe(ZIKR.takbir.tl.ru)
    expect(zikrTl('takbir', 'ar')).toBe('')
    expect(zikrTl('takbir', 'fr')).toBe('Allāhu akbar')
    expect(translitProfile('ru')).toBeNull()
  })
})
