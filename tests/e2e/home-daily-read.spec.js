// ═══════════════════════════════════════════════════════
// Ana səhifə — «Günün oxusu» (components/home/DailyRead.jsx)
//   • ən yuxarıda (hero-dan əvvəl), telefonda ilk ekranda; 4 kart: ayə, hədis, dua, zikr —
//     ərəbcə (lang=ar dir=rtl), tərcümə, mənbə sətri, «tam oxu» keçidi
//   • təkrar yoxdur: köhnə zolaq (.drb), «Günün hekayələri» və «Bu gün» panelindəki hədis/ayə kartı yoxdur
//   • seçim günə bağlıdır: yenidən yükləmədə eyni, ertəsi gün başqa (saat sabitdir — Asia/Baku)
//   • yer tutucu → blok: hündürlük və hero-nun yeri dəyişmir (CLS yoxdur)
//   • zikr sayğacı: 'dhikr_session' / 'dhikr_daily_v1' / 'dhikr_count_total' — yenidən yükləmədə qalır
//   • kopyala: mənbə və keçid buferdə, aria-live elanı; admin «Günün məzmunu» ayəni əvəz edir
//   • /ar: RTL, tərcümə yoxdur; klaviatura; axe (açıq + tünd)
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

const DAY1 = new Date('2026-12-11T09:00:00+04:00')
const DAY2 = new Date('2026-12-12T09:00:00+04:00')
const bakuDate = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(d)

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

const block = (page) => page.getByTestId('home-daily-read')
// Nəvəvi hədisi ayrıca chunk-dadır — kartın ərəbcə mətni gələnə qədər gözlə
async function ready(page) {
  const b = block(page)
  await expect(b).toBeVisible({ timeout: 15_000 })
  for (const k of ['ayah', 'hadith', 'dua', 'dhikr']) await expect(b.getByTestId(`dr-${k}`).locator('p[lang="ar"]')).not.toBeEmpty()
  return b
}
const arabicTexts = (page) => block(page).locator('p[lang="ar"]').allTextContents()

test.describe('telefon (360 px)', () => {
  test.use({ viewport: { width: 360, height: 780 } })

  test('yeri, 4 kart, mənbə və keçidlər; təkrar yoxdur', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(DAY1)
    await page.goto('/')
    await settle(page)
    const b = await ready(page)

    // hero-dan əvvəl və ilk ekranda; kartın başlığı görünür
    const bb = await b.boundingBox()
    const hero = await page.locator('.hp-hero').boundingBox()
    expect(bb.y).toBeLessThan(hero.y)
    expect(bb.y).toBeLessThan(780 / 2)
    await expect(b.getByRole('heading', { level: 2, name: 'Günün oxusu' })).toBeVisible()
    await expect(b.getByTestId('dr-ayah')).toBeInViewport()
    expect(bb.y + bb.height).toBeLessThan(780)

    const labels = { ayah: 'Günün ayəsi', hadith: 'Günün hədisi', dua: 'Günün duası', dhikr: 'Günün zikri' }
    for (const [k, name] of Object.entries(labels)) {
      const c = b.getByTestId(`dr-${k}`)
      await expect(c.getByRole('heading', { level: 3, name })).toHaveCount(1)
      const ar = c.locator('p[lang="ar"]')
      await expect(ar).toHaveAttribute('dir', 'rtl')
      await expect(c.locator('.hp-dr__src')).toHaveText(/^— \S/)
      await expect(c.locator('.hp-dr__tx')).not.toBeEmpty()
    }
    await expect(b.getByTestId('dr-hadith').locator('a.hp-dr__more')).toHaveAttribute('href', /\/nawawi40#h-\d+$/)
    await expect(b.getByTestId('dr-ayah').getByRole('link')).toHaveAttribute('href', /\/quran\/\d+[^?]*\?a=\d+$/)
    await expect(b.getByTestId('dr-dua').getByRole('link')).toHaveAttribute('href', /\/duas$/)
    await expect(b.getByTestId('dr-dhikr').getByRole('link')).toHaveAttribute('href', /\/dhikr$/)

    // 44 px hədəflər
    for (const el of await b.locator('button, a').all()) {
      if (!(await el.isVisible())) continue
      const box = await el.boundingBox()
      expect(box.height, await el.evaluate(e => e.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44)
    }

    // Təkrar yoxdur: köhnə zolaq, hekayələr və «Bu gün» panelindəki hədis/ayə kartları
    await expect(page.locator('.drb, .drb-wrap')).toHaveCount(0)
    await expect(page.getByTestId('day-stories')).toHaveCount(0)
    await expect(page.locator('[data-home-section="stories"]')).toHaveCount(0)
    await expect(page.locator('.hp-td-hadith, .hp-td-ayah')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('telefonda kartlar üfüqi sürüşür (növbəti kart kənardan görünür)', async ({ page }) => {
    await page.goto('/')
    await settle(page)
    const b = await ready(page)
    const track = b.locator('.hp-dr__track')
    const { sw, cw } = await track.evaluate(el => ({ sw: el.scrollWidth, cw: el.clientWidth }))
    expect(sw).toBeGreaterThan(cw * 2)
    const hadith = await b.getByTestId('dr-hadith').boundingBox()
    expect(hadith.x).toBeLessThan(360)
    // klaviatura: fokus dördüncü karta keçəndə zolaq özü sürüşür
    await b.getByTestId('dr-tap').focus()
    await expect(b.getByTestId('dr-tap')).toBeInViewport()
  })

  test('yer tutucu → blok: hündürlük və hero-nun yeri dəyişmir', async ({ page }) => {
    await page.addInitScript(() => {
      window.__dr = []
      const rec = () => {
        const el = document.querySelector('.hp-dr')
        const hero = document.querySelector('.hp-hero')
        if (!el || !hero) return
        window.__dr.push({ skel: el.classList.contains('hp-dr--skel'), h: Math.round(el.getBoundingClientRect().height), hero: Math.round(hero.getBoundingClientRect().top + window.scrollY) })
      }
      // İlk kadrdan sonra (render-blocking CSS gələndən) — istifadəçinin gördüyü; HTML təhlili zamanı CSS-siz ölçü sayılmır
      requestAnimationFrame(() => { rec(); new MutationObserver(rec).observe(document, { childList: true, subtree: true }) })
    })
    await page.goto('/')
    await settle(page)
    await ready(page)
    await page.waitForTimeout(500)
    const rows = await page.evaluate(() => window.__dr)
    const final = rows.at(-1)
    expect(final.skel).toBe(false)
    expect(rows.some(r => r.skel), 'yer tutucu göstərilməlidir').toBe(true)
    for (const r of rows) {
      expect(Math.abs(r.h - final.h), JSON.stringify(r)).toBeLessThanOrEqual(1)
      expect(Math.abs(r.hero - final.hero), JSON.stringify(r)).toBeLessThanOrEqual(1)
    }
  })
})

test('seçim günə bağlıdır: yenidən yükləmədə eyni, ertəsi gün başqa', async ({ page }) => {
  await page.clock.setFixedTime(DAY1)
  await page.goto('/')
  await settle(page)
  await ready(page)
  const d1 = await arabicTexts(page)
  const h1 = await block(page).getByTestId('dr-hadith').locator('a.hp-dr__more').getAttribute('href')
  await page.reload()
  await settle(page)
  await ready(page)
  expect(await arabicTexts(page)).toEqual(d1)
  await page.clock.setFixedTime(DAY2)
  await page.reload()
  await settle(page)
  await ready(page)
  const d2 = await arabicTexts(page)
  expect(d2).not.toEqual(d1)
  expect(await block(page).getByTestId('dr-hadith').locator('a.hp-dr__more').getAttribute('href')).not.toBe(h1)
})

test('zikr sayğacı zikr səhifəsinin yaddaşını işlədir və yenidən yükləmədə qalır', async ({ page }) => {
  await page.clock.setFixedTime(DAY1)
  await page.goto('/')
  await settle(page)
  const b = await ready(page)
  const tap = b.getByTestId('dr-tap')
  await expect(tap).toHaveAccessibleName(/^Saymaq üçün toxunun\s+0 \/ \d+$/)
  for (let i = 0; i < 3; i++) await tap.click()
  await expect(tap).toHaveAccessibleName(/toxunun\s+3 \/ \d+$/)
  const st = await page.evaluate(() => ({
    s: JSON.parse(localStorage.getItem('dhikr_session')),
    d: JSON.parse(localStorage.getItem('dhikr_daily_v1')),
    t: localStorage.getItem('dhikr_count_total'),
  }))
  expect(st.s.count).toBe(3)
  expect(Number.isInteger(st.s.selIdx)).toBe(true)
  expect(st.d[bakuDate(DAY1)]).toBe(3)
  expect(st.t).toBe('3')
  await page.reload()
  await settle(page)
  await ready(page)
  await expect(block(page).getByTestId('dr-tap')).toHaveAccessibleName(/toxunun\s+3 \/ \d+$/)
  // klaviatura: Enter da sayır
  await block(page).getByTestId('dr-tap').focus()
  await page.keyboard.press('Enter')
  await expect(block(page).getByTestId('dr-tap')).toHaveAccessibleName(/toxunun\s+4 \/ \d+$/)
})

test('kopyala: mətn, mənbə və keçid buferdə; ekran oxuyucuya elan', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await settle(page)
  const b = await ready(page)
  const card = b.getByTestId('dr-hadith')
  const src = (await card.locator('.hp-dr__src').textContent()).trim()
  await card.getByRole('button', { name: /^Kopyala/ }).click()
  await expect(b.locator('[aria-live="polite"]')).toHaveText('Kopyalandı')
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  expect(clip).toContain('Günün hədisi')
  expect(clip).toContain(src)
  expect(clip).toMatch(/\/nawawi40#h-\d+/)
})

test('admin «Günün məzmunu» ayəni əvəz edir', async ({ page }) => {
  await page.route((u) => u.pathname === '/api/singletons/daily', (route) => route.fulfill({
    json: { ayah: { ar: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ', text: { az: 'Admin ayəsi (test)', en: 'Admin verse (test)' }, source: 'Bəqərə 2:255' } },
  }))
  await page.goto('/')
  await settle(page)
  const b = await ready(page)
  const ayah = b.getByTestId('dr-ayah')
  await expect(ayah).toContainText('Admin ayəsi (test)', { timeout: 15_000 })
  await expect(ayah.getByRole('link')).toHaveAttribute('href', /\/quran\/2[^?]*\?a=255$/)
  await expect(ayah.getByRole('button', { name: /Ayəni dinlə/ })).toBeVisible()
})

for (const theme of ['light', 'dark']) {
  test(`/ar RTL və axe (${theme}); /en başlığı`, async ({ page }) => {
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    await page.goto('/ar')
    await settle(page)
    const b = await ready(page)
    await expect(b.getByRole('heading', { level: 2, name: 'قراءة اليوم' })).toBeVisible()
    // ərəb dilində tərcümə yoxdur — yalnız orijinal
    await expect(b.getByTestId('dr-ayah').locator('.hp-dr__tx')).toHaveCount(0)
    expect(await serious(page, ['[data-testid="home-daily-read"]']), `/ar (${theme})`).toEqual([])
    await page.goto('/en')
    await settle(page)
    await ready(page)
    await expect(block(page).getByRole('heading', { level: 2, name: 'Today’s reading' })).toBeVisible()
    await expect(block(page)).not.toContainText(/Günün|Kopyala/)
    expect(await serious(page, ['[data-testid="home-daily-read"]']), `/en (${theme})`).toEqual([])
  })
}

// «Bu gün 5 dəqiqə» (components/home/DayStories): ayə → hədis → zikr → sakit son; təkrar təklif yoxdur
test('«Bu gün 5 dəqiqə»: üç addım, eyni məzmun və sayğac, sonda bitir', async ({ page, consoleProblems }) => {
  await page.clock.setFixedTime(DAY1)
  await page.goto('/')
  await settle(page)
  const b = await ready(page)
  const openBtn = b.getByTestId('dr-five')
  await openBtn.click()
  const dlg = page.getByTestId('five-minutes')
  await expect(dlg).toBeVisible()
  await expect(dlg).toHaveAttribute('data-step', 'ayah')
  await expect(dlg.getByRole('heading', { level: 2, name: 'Günün ayəsi' })).toBeFocused()
  await expect(dlg.locator('.dst__src')).toHaveText(/^— \S/)
  await dlg.getByTestId('five-next').click()
  await expect(dlg).toHaveAttribute('data-step', 'hadith')
  await expect(dlg.getByRole('heading', { level: 2, name: 'Günün hədisi' })).toBeFocused()
  await dlg.getByTestId('five-back').click()
  await expect(dlg).toHaveAttribute('data-step', 'ayah')
  await dlg.getByTestId('five-next').click()
  await dlg.getByTestId('five-next').click()
  await expect(dlg).toHaveAttribute('data-step', 'dhikr')
  await dlg.getByTestId('five-tap').click()
  await expect(dlg.getByTestId('five-tap')).toContainText(/^1 \//)
  await dlg.getByTestId('five-next').click()
  await expect(dlg.getByTestId('five-end').getByRole('heading', { name: 'Bu günlük bəsdir' })).toBeFocused()
  // Son həqiqətən sondur: başqa səhifəyə keçid və ya «davam et» yoxdur
  await expect(dlg.getByRole('link')).toHaveCount(0)
  await expect(dlg.getByTestId('five-next')).toHaveCount(0)
  await dlg.getByTestId('five-close').click()
  await expect(dlg).toHaveCount(0)
  await expect(openBtn).toBeFocused()
  await expect(b.getByTestId('dr-tap')).toHaveAccessibleName(/toxunun\s+1 \/ \d+$/)
  expect(await page.evaluate(() => Number(localStorage.getItem('five_min_v1')))).toBeGreaterThan(20_000)
  // Esc bağlayır
  await openBtn.click()
  await expect(dlg).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dlg).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

for (const theme of ['light', 'dark']) {
  test(`«5 dəqiqə» — /ar RTL, axe (${theme})`, async ({ page }) => {
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    await page.goto('/ar')
    await settle(page)
    const b = await ready(page)
    await b.getByTestId('dr-five').click()
    const dlg = page.getByTestId('five-minutes')
    for (const step of ['ayah', 'hadith', 'dhikr', 'end']) {
      await expect(dlg).toHaveAttribute('data-step', step)
      expect(await serious(page, ['[data-testid="five-minutes"]']), `${step} (${theme})`).toEqual([])
      if (step !== 'end') await dlg.getByTestId('five-next').click()
    }
  })
}

// 2026-12-24 (sahibin qərarı): tərcüməsi olmayan hədis göstərilmir. Nəvəvi tərcümələri 4 əsas dildədir — əlavə dildə
// (/de) hədis kartı yoxdur (ingiliscəyə düşülmür): üç kart, «kiçik addım» görünən karta aparır, «5 dəqiqə» hədissiz
test('əlavə dil (/de): hədis kartı yoxdur — üç kart, boş sütun və «tərcümə yoxdur» qeydi yoxdur', async ({ page, consoleProblems }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.clock.setFixedTime(DAY1)
  await page.goto('/de')
  await settle(page)
  const b = block(page)
  await expect(b).toBeVisible({ timeout: 15_000 })
  for (const k of ['ayah', 'dua', 'dhikr']) await expect(b.getByTestId(`dr-${k}`).locator('p[lang="ar"]')).not.toBeEmpty()
  await expect(b.getByTestId('dr-hadith')).toHaveCount(0)
  await expect(b.locator('.hp-dr__item')).toHaveCount(3)
  await expect(b.locator('.hp-dr__track')).toHaveClass(/hp-dr__track--3/)
  await expect(b.getByTestId('he-none')).toHaveCount(0)
  // üç kart bir sırada, bütün eni tutur (4-cü boş sütun yoxdur)
  const track = await b.locator('.hp-dr__track').boundingBox()
  const last = await b.getByTestId('dr-dhikr').boundingBox()
  expect(Math.abs((last.x + last.width) - (track.x + track.width))).toBeLessThan(2)
  // «kiçik addım» düyməsi mövcud karta aparır
  await b.getByTestId('dr-small').click()
  await expect(b.locator('.hp-dr__card--small')).toHaveCount(1)
  // «5 dəqiqə»: ayə → zikr → son (hədis addımı yoxdur)
  await b.getByTestId('dr-five').click()
  const dlg = page.getByTestId('five-minutes')
  await expect(dlg).toHaveAttribute('data-step', 'ayah')
  await dlg.getByTestId('five-next').click()
  await expect(dlg).toHaveAttribute('data-step', 'dhikr')
  await dlg.getByTestId('five-next').click()
  await expect(dlg).toHaveAttribute('data-step', 'end')
  await dlg.getByTestId('five-close').click()
  await expect(dlg).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})
