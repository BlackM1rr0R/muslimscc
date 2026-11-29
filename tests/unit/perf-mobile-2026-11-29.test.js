// Mobil performans keçidi (2026-11-29): surənin hissə-hissə açılması, telefonda kompozitor dostu
// hero naxışı, oxuyucuda 286 qatlıq sürüşmə animasiyası yalnız siçanlı ekranda, dialoq chunk-larının
// boş vaxtda yüklənməsi. Ölçülər (CPU ×4, Pixel 7): hesabatda.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { FIRST_AYAHS, AYAH_CHUNK, initialAyahCount, nextAyahCount, needsFullRender } from '../../src/components/quran/ayahWindow.js'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')
const noComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('ayahWindow — oxuyucunun hissə-hissə render-i', () => {
  it('ilk say telefonun ilk ekranından çoxdur, gözlənilən ayəni (davam et, ?a=N) əhatə edir', () => {
    expect(initialAyahCount(null)).toBe(FIRST_AYAHS)
    expect(initialAyahCount(0)).toBe(FIRST_AYAHS)
    expect(initialAyahCount(5)).toBe(FIRST_AYAHS)
    expect(initialAyahCount(90)).toBe(94)
    expect(initialAyahCount('120')).toBe(124)
    expect(FIRST_AYAHS).toBeGreaterThanOrEqual(8)
  })

  it('dəstələr surənin sonunu keçmir; Bəqərə sonlu addımda tamamlanır', () => {
    expect(nextAyahCount(12, 286)).toBe(12 + AYAH_CHUNK)
    expect(nextAyahCount(280, 286)).toBe(286)
    expect(nextAyahCount(7, 7)).toBe(7)
    let n = initialAyahCount(null), steps = 0
    while (n < 286) { n = nextAyahCount(n, 286); steps++ }
    expect(n).toBe(286)
    expect(steps).toBeLessThan(15)
  })

  it('hələ qurulmamış, amma surədə olan ayəyə keçid bütün surəni qurur', () => {
    expect(needsFullRender(200, 36, 286)).toBe(true)
    expect(needsFullRender(20, 36, 286)).toBe(false)
    expect(needsFullRender(300, 36, 286)).toBe(false)
    expect(needsFullRender(NaN, 36, 286)).toBe(false)
  })

  it('QuranPage kartları shownN ilə kəsir və keçidlər ensureAyah çağırır', () => {
    const src = read('src/pages/QuranPage.jsx')
    expect(src).toContain('viewVerses?.slice(0, shownN).map(')
    // goToAyah və səsin izləməsi (followAyah) qurulmamış kartı əvvəlcə qurur
    expect(src.match(/if \(!document\.getElementById\(`ayah-\$\{n\}`\)\) ensureAyah\(n\)/g)).toHaveLength(2)
    // Sonradan əlavə olunan kartlar oxuma yerinin müşahidəçisinə də düşür
    expect(src).toContain('placeIoRef.current = io')
    // Oxuyucunun ilk ekranındakı tənbəl hissələr siyahıda əvvəlcədən yüklənir
    expect(src).toMatch(/const ripple = \(e\) => \{\n\s+warmReader\(\)/)
  })
})

describe('telefonda kompozitor dostu animasiyalar', () => {
  it('hero naxışı: kompüterdə xətlə çəkilir, toxunma ekranında yalnız opacity/transform ilə açılır', () => {
    const css = noComments(read('src/styles/HeroOrnament.css'))
    expect(css).toContain('animation: hero-orn-draw 4.5s')
    const touch = css.slice(css.indexOf('@media (hover: none) and (prefers-reduced-motion: no-preference), (pointer: coarse)'))
    expect(touch).toMatch(/\.hero-orn:not\(\.hp-orn\) path \{[^}]*animation: none/)
    expect(touch).toMatch(/\.hero-orn:not\(\.hp-orn\) \{ animation: hero-orn-in /)
    const kf = css.match(/@keyframes hero-orn-in \{([^}]*\})/)[1]
    const props = [...kf.matchAll(/([a-z-]+)\s*:/g)].map(m => m[1])
    expect(props.every(p => p === 'opacity' || p === 'transform')).toBe(true)
    // Ana səhifənin naxışına (.hp-orn) toxunulmur
    expect(touch.split('@keyframes hero-orn-in')[0]).not.toMatch(/\.hp-orn[^)]/)
  })

  it('oxuyucu: ayə kartlarının sürüşmə animasiyası (hər kart bir qat) yalnız siçanlı ekranda', () => {
    const css = noComments(read('src/styles/QuranPage.css'))
    const i = css.indexOf('animation: qv-ayah-in')
    const head = css.slice(css.lastIndexOf('@media', i), i)
    expect(head).toContain('(hover: hover) and (pointer: fine)')
  })

  it('SVG <rect> opacity nəbzi (kompozitorda deyil) toxunma ekranında söndürülür', () => {
    const css = noComments(read('src/styles/SurahViz.css'))
    expect(css).toMatch(/@media \(hover: none\), \(pointer: coarse\) \{\s*html:not\(\.a11y-reduce-motion\) \.sgi\.is-in \.sgi-tick\.is-cur \{ animation: none; \}/)
  })
})

describe('dialoqlar: chunk boş vaxtda əvvəlcədən yüklənir', () => {
  it('Header axtarış və köməkçi chunk-larını whenIdle ilə və köməkçi düyməsinin pointerdown-unda yükləyir', () => {
    const src = read('src/components/Header.jsx')
    expect(src).toMatch(/const warmDialogs = \(\) => \{[\s\S]*?loadSearch\(\)[\s\S]*?loadHelp\(\)/)
    expect(src).toMatch(/whenIdle\(\{ delay: 4000, timeout: 4000 \}\)\.then\(\(\) => \{ if \(alive\) warmDialogs\(\); \}\)/)
    expect(src).toContain('onPointerDown={warmDialogs}')
    expect(src).toContain('navigator.connection?.saveData')
  })
})
