// ═══════════════════════════════════════════════════════
// UI cilası C (2026-11-29)
//   • Footer «Gecə səması»: ay fazası + növbəti namaz linki (/prayer), axe
//   • Səhifə hero-sunun alt xətti «üfüq» (canlı səma) — yarım günəş
//   • Quran pleyeri: boş halda ilk ekranda axında (ayələrin üstünə düşmür), sürüşəndə yapışqan
//   • Surə kartı: basılanda qızılı dalğa (hərəkətə icazə)
//   • «Fanar»: toxunuşlu ekranda tema ani dəyişir (View Transition yox), işıq halqası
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

async function toFooterSky(page) {
  const sky = page.getByTestId('footer-sky')
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(sky).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 20_000 })
  await sky.scrollIntoViewIfNeeded()
  return sky
}

for (const theme of ['light', 'dark']) {
  test(`footer «Gecə səması» (${theme}): ay, növbəti namaz linki, axe`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    await page.goto('/about')
    await settle(page)
    const sky = await toFooterSky(page)
    await expect(sky.locator('.mph svg[role="img"]')).toHaveCount(1)
    await expect(sky).toContainText('Bu gecənin ayı')
    await expect(sky).toContainText(/\d+% işıqlı/)
    const next = sky.getByRole('link', { name: /Növbəti namaz/ })
    await expect(next).toHaveAttribute('href', '/prayer')
    // Qalan vaxt bütöv ifadədir ("11:05 sonra"), mənfi işarəsi yoxdur
    await expect(next).toContainText(/\d+:\d\d sonra/)
    await expect(next).not.toContainText('−')
    expect(await serious(page, ['[data-testid="footer-sky"]']), theme).toEqual([])
    await next.click()
    await expect(page).toHaveURL(/\/prayer$/)
  })
}

test('səhifə hero-su: alt xətt üfüqdür (canlı səma)', async ({ page }) => {
  await page.goto('/prayer?sky=asr')
  await settle(page)
  await expect(page.locator('html')).toHaveAttribute('data-sky', 'asr')
  const h = await page.locator('.ui-page-hero').first().evaluate(el => {
    const cs = getComputedStyle(el, '::after')
    return { h: cs.height, bg: cs.backgroundImage }
  })
  expect(h.h).toBe('1px')
  expect(h.bg).toContain('linear-gradient')
  expect(h.bg).not.toContain('radial-gradient')
})

test('Quran pleyeri: boş halda axında, sürüşəndə yapışqan', async ({ page }) => {
  await page.goto('/ar/quran/1-al-faatiha')
  await settle(page)
  const qpl = page.locator('section.qpl')
  await expect(qpl).toHaveClass(/\bis-rest\b/)
  expect(await qpl.evaluate(el => getComputedStyle(el).position)).toBe('relative')
  // Ayə 1-in paylaş düyməsini heç nə örtmür
  const share = page.locator('button.ayah-tool[aria-label="مشاركة — الآية 1"]')
  await share.scrollIntoViewIfNeeded()
  const free = await share.evaluate(b => { const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(el) })
  expect(free).toBe(true)
  await page.evaluate(() => window.scrollTo(0, 400))
  await expect(qpl).not.toHaveClass(/\bis-rest\b/)
  expect(await qpl.evaluate(el => getComputedStyle(el).position)).toBe('sticky')
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('surə kartı: basılanda qızılı dalğa', async ({ page }) => {
    await page.goto('/quran')
    await settle(page)
    const card = page.locator('.surah-card').nth(1)
    await card.scrollIntoViewIfNeeded()
    const bb = await card.boundingBox()
    await page.mouse.move(bb.x + 60, bb.y + bb.height / 2)
    await page.mouse.down()
    await expect(card.locator('.sc-ripple')).toHaveCount(1)
    await expect(card.locator('.sc-ripple')).toHaveAttribute('aria-hidden', 'true')
    await page.mouse.up()
  })

  test('«Fanar»: telefonda tema ani dəyişir, işıq halqası çıxır və silinir', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'yalnız toxunuşlu ekran')
    await page.goto('/about')
    await settle(page)
    await page.getByRole('button', { name: 'Menyu', exact: true }).click()
    const before = await page.locator('html').getAttribute('data-theme')
    // Halqa ~1 s yaşayır — yüklü CI-də sonrakı yoxlamalara qədər silinə bilər; yaranması klikdən
    // ƏVVƏL qurulan müşahidəçi ilə qeydə alınır (VT olsaydı, qm-theme-vt sinfi də qeydə düşür).
    await page.evaluate(() => {
      window.__fanar = 0; window.__vt = false
      new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('qm-fanar')) window.__fanar++
      }).observe(document.body, { childList: true })
      new MutationObserver(() => { if (document.documentElement.classList.contains('qm-theme-vt')) window.__vt = true })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    })
    await page.locator('.qm-sn--drawer button.qm-sn-tool[aria-pressed]').click()
    await expect.poll(() => page.locator('html').getAttribute('data-theme')).toBe(before === 'dark' ? null : 'dark')
    await expect.poll(() => page.evaluate(() => window.__fanar)).toBe(1)
    expect(await page.evaluate(() => window.__vt)).toBe(false)
    await expect(page.locator('.qm-fanar')).toHaveCount(0, { timeout: 3000 })
  })
})

test.describe('geniş ekran: başlıq', () => {
  test.skip(({ isMobile }) => isMobile, 'yalnız kompüter')
  test.use({ viewport: { width: 1600, height: 900 } })
  test('sürüşəndə bir bütöv zolaq qalır: bərk fon, tam enli tək xətt (üzən hap yoxdur)', async ({ page }) => {
    await page.goto('/quran')
    await settle(page)
    const hdr = page.locator('header.header')
    await page.evaluate(() => window.scrollTo(0, 600))
    await expect(hdr).toHaveClass(/\bscrolled\b/)
    await expect.poll(() => hdr.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    expect(await page.locator('.header-inner').evaluate(el => getComputedStyle(el, '::before').content)).toBe('none')
    const [z, b] = [await page.locator('.hdr-hz').boundingBox(), await hdr.boundingBox()]
    expect(Math.abs(z.x - b.x)).toBeLessThan(2)
    expect(Math.abs(z.width - b.width)).toBeLessThan(2)
    await page.locator('.qm-sn--rail a.qm-sn-item[href="/hadith"]').click()
    await expect(page).toHaveURL(/\/hadith$/)
  })
})
