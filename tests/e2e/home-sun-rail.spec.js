// ═══════════════════════════════════════════════════════
// V3 «Üfüq» başlıq + B «Günəş yolu relsi» (ana səhifə)
//   • başlıq: bərk fon (backdrop-filter yoxdur), alt kənarda aria-hidden üfüq xətti + günəş
//   • kompüter: rels hero-da gizlidir, sürüşəndə görünür; aktiv dayanacaq aria-current="step";
//     link bölməyə aparır və fokusu ora keçirir; axe (açıq + tünd, az + ar RTL)
//   • telefon: rels yoxdur, üfüq zolağı (aria-hidden) görünür, başlıqdakı günəş solur;
//     başqa səhifəyə keçəndə html.qm-hs-strip silinir
// ═══════════════════════════════════════════════════════
import { test, expect, settle } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

// Dayanacağın (display: contents slotunun) ilk görünən elementinə sürüşdür. Fazanın id-li ilk slotu boş
// ola bilər (vird yoxdursa «Mənim virdim» heç nə çəkmir) — onda eyni fazanın növbəti slotu (HomeSunRail → boxOf
// ilə eyni qayda). Əvvəl boş slotda display:contents elementin 0 qutusu götürülürdü → sürüşmə təsadüfi idi.
async function scrollToStop(page, k) {
  await expect.poll(() => page.evaluate((key) => {
    const inSlot = (el) => [...el.children].find(c => c.getBoundingClientRect().height > 0)
    let box = null
    for (let s = document.getElementById(`hs-${key}`), first = true; s && !box && (first || (s.classList.contains('hp-slot') && !s.id)); s = s.nextElementSibling, first = false) box = inSlot(s)
    if (!box) return false
    window.scrollTo(0, box.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3)
    return true
  }, k), { timeout: 10_000 }).toBe(true)
}

test('başlıq: şüşəsiz bərk fon, üfüq xətti və günəş (bəzək)', async ({ page }) => {
  await page.goto('/quran')
  await settle(page)
  const hdr = page.locator('header.header')
  expect(await hdr.evaluate(el => getComputedStyle(el).backdropFilter)).toBe('none')
  const hz = hdr.locator('.hdr-hz')
  await expect(hz).toHaveAttribute('aria-hidden', 'true')
  await expect(hz.locator('.hdr-hz__sun i')).toHaveCount(1)
  // Üfüq başlığın düz alt kənarındadır
  const [h, z] = [await hdr.boundingBox(), await hz.boundingBox()]
  expect(Math.abs((z.y + z.height) - (h.y + h.height))).toBeLessThanOrEqual(1)
  // Ana səhifədə olmayanda zolaq sinfi yoxdur
  await expect(page.locator('html')).not.toHaveClass(/\bqm-hs-strip\b/)
})

test.describe('kompüter', () => {
  test.skip(({ isMobile }) => isMobile, 'yalnız kompüter')
  test.use({ viewport: { width: 1700, height: 900 } })   // rels ≥1600px-dədir

  test('rels: hero-da gizli, sürüşəndə görünür, aktiv dayanacaq, link bölməyə aparır', async ({ page }) => {
    test.slow()
    await page.goto('/')
    await settle(page)
    const rail = page.getByTestId('hs-rail')
    await expect(rail).toHaveCount(1, { timeout: 15_000 })
    // Hero-da gizlidir (visibility: hidden — linklər Tab sırasında da yoxdur)
    await expect(rail).not.toHaveClass(/\bis-on\b/)
    await expect(rail).toBeHidden()
    await expect(page.getByTestId('hs-strip')).toBeHidden()

    await scrollToStop(page, 'asr')
    await expect(rail).toHaveClass(/\bis-on\b/)
    await expect(rail).toHaveAccessibleName('Bu səhifədə')
    await expect(rail.getByRole('link')).toHaveCount(6)
    await expect(rail.locator('a[aria-current="step"]')).toHaveText('Əsr')
    await expect(rail.locator('li.is-done')).toHaveCount(3)

    // Klaviatura: Məğrib linki → bölməyə sürüşür, aktiv dayanacaq dəyişir, fokus bölmədədir
    const mg = rail.getByRole('link', { name: 'Məğrib' })
    await mg.focus()
    await page.keyboard.press('Enter')
    await expect(rail.locator('a[aria-current="step"]')).toHaveText('Məğrib')
    // Bölmə yer tutucudursa, yüklənəndən sonra fokuslanır
    // Fazanın ilk slotu boşdursa (məs. virdi olmayan istifadəçidə), rels eyni fazanın növbəti
    // slotuna fokuslanır (HomeSunRail boxOf) — fokus Məğrib fazasının slotlarından birində olmalıdır
    await expect.poll(() => page.evaluate(() => {
      const act = document.activeElement
      for (let s = document.getElementById('hs-maghrib'); s; s = s.nextElementSibling) {
        if (s !== document.getElementById('hs-maghrib') && s.id && s.id.startsWith('hs-')) break
        if (s.contains(act)) return true
      }
      return false
    }), { timeout: 8000 }).toBe(true)

    // Sona qədər — İşa, rels dolu
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(rail.locator('a[aria-current="step"]')).toHaveText('İşa')
    await expect.poll(() => rail.evaluate(el => Number(el.style.getPropertyValue('--p')))).toBe(1)
  })

  test('şəxsi sıra: bölmələr tərsinə — dayanacaqlar yenə Sübhdən İşaya artan qaydada', async ({ page }) => {
    await page.addInitScript(() => {
      const o = ['names', 'tawheed', 'feats', 'start', 'daystory', 'quick', 'wird', 'myday', 'today', 'now']
      try { localStorage.setItem('home_layout_v1', JSON.stringify({ v: 1, s: { o, h: [] }, c: { o: [], h: [] } })) } catch { /* */ }
    })
    await page.goto('/')
    await settle(page)
    await expect(page.locator('[data-home-section="names"]')).toHaveAttribute('id', 'hs-sunrise')
    const ids = await page.locator('[id^="hs-"]').evaluateAll(els => els.map(e => e.id))
    expect(ids).toEqual(['hs-fajr', 'hs-sunrise', 'hs-dhuhr', 'hs-asr', 'hs-maghrib', 'hs-isha'])
  })

  for (const theme of ['light', 'dark']) {
    test(`a11y (${theme}): rels və başlıq, az + ar (RTL)`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
      for (const base of ['/', '/ar']) {
        await page.goto(base)
        await settle(page)
        await expect(page.getByTestId('hs-rail')).toHaveCount(1, { timeout: 15_000 })
        await scrollToStop(page, 'dhuhr')
        await expect(page.getByTestId('hs-rail')).toHaveClass(/\bis-on\b/)
        if (base === '/ar') {
          await expect(page.getByTestId('hs-rail')).toHaveAccessibleName('في هذه الصفحة')
          // RTL: rels sağ tərəfdədir (yan panelin yanında)
          const r = await page.getByTestId('hs-rail').boundingBox()
          expect(r.x).toBeGreaterThan(page.viewportSize().width / 2)
        }
        expect(await serious(page, ['.hs-rail', 'header.header']), `${base} (${theme})`).toEqual([])
      }
    })
  }
})

test.describe('telefon', () => {
  test.skip(({ isMobile }) => !isMobile, 'yalnız telefon')

  test('üfüq zolağı: sürüşəndə görünür, bəzəkdir; başqa səhifədə yoxdur', async ({ page }) => {
    test.slow()
    await page.goto('/')
    await settle(page)
    const strip = page.getByTestId('hs-strip')
    await expect(strip).toHaveCount(1, { timeout: 15_000 })
    await expect(strip).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByTestId('hs-rail')).toBeHidden()
    await expect(strip).not.toHaveClass(/\bis-on\b/)

    await scrollToStop(page, 'asr')
    await expect(strip).toHaveClass(/\bis-on\b/)
    await expect(strip.locator('.hs-strip__lbl')).toHaveText('Əsr')
    await expect(strip.locator('.hs-strip__dots i.is-done')).toHaveCount(4)
    await expect(page.locator('html')).toHaveClass(/\bqm-hs-strip\b/)
    // 360px-də üfüqi daşma yoxdur
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

    // SPA keçidi (səhifə yenidən yüklənmir) — komponent sinfi özü silməlidir
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.getByRole('main').getByRole('button', { name: 'Quran oxu' }).click()
    await expect(page).toHaveURL(/\/quran$/)
    await expect(page.locator('html')).not.toHaveClass(/\bqm-hs-strip\b/)
    await expect(page.getByTestId('hs-strip')).toHaveCount(0)
  })
})
