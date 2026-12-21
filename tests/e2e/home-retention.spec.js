// ═══════════════════════════════════════════════════════
// Ana səhifə — saytda qalmağa kömək edən sakit imkanlar (2026-12-17)
//   • İlk gəliş qurulumu (components/home/HomeNudge): 3 sual — dil → şəhər → məqsəd, hər biri keçilir;
//     məqsəd bölmə sırasını və «İndi sizin üçün»ü dəyişir; yenidən yükləmədə çıxmır; ✕; redaktorda «Məqsədim»;
//     köhnə istifadəçiyə və bota görünmür; yeri əvvəlcədən saxlanılır (sürüşmə yoxdur)
//   • «Ötən həftəniz»: yeni həftədə bir dəfə, yalnız öz rəqəmləri; bağlanır
//   • «Seçilmiş toplular» (components/home/HomeCollections): həqiqi <a href>, dilə uyğun ünvan
//   • «Bu günün kiçik addımı» (components/home/DailyRead): kart vurğusu + «edildi», yenidən yükləmədə qalır
//   • /ar RTL, /en-də azərbaycanca yazı yoxdur; axe (açıq + tünd); 360 px
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const NOW = new Date('2026-12-17T10:00:00+04:00')   // çərşənbə; keçən həftə 12-07 … 12-13
const order = (page) => page.locator('[data-home-section]').evaluateAll((els) => els.map((e) => e.getAttribute('data-home-section')))
// fixtures.js kartları söndürür — burada bir dəfə (sessiyada) açarı sil / öz dəyərini yaz
const seedOnce = (page, data) => page.addInitScript((d) => {
  if (sessionStorage.getItem('hr-seeded')) return
  sessionStorage.setItem('hr-seeded', '1')
  localStorage.removeItem('home_nudge_v1')
  localStorage.removeItem('qm_tour_v1')   // tur təklif olunubsa qurulum göstərilmir (utils/firstSetup)
  for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v)
}, data)

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

test.describe('telefon (360 px)', () => {
  test.use({ viewport: { width: 360, height: 780 } })

  test('yol seçimi: sıra dəyişir, növbəti addım, bir dəfə; redaktorda dəyişir', async ({ page, consoleProblems }) => {
    await seedOnce(page, {})
    await page.goto('/')
    await settle(page)
    const card = page.getByTestId('home-path')
    await expect(card).toBeVisible({ timeout: 15_000 })
    // 1/3 dil: cari dil seçilidir; keçilir
    await expect(card).toHaveAttribute('data-step', '0')
    await expect(card).toContainText('Sual 1 / 3')
    await expect(card.getByTestId('hn-lang-az')).toHaveAttribute('aria-pressed', 'true')
    await card.getByTestId('hn-skip').click()
    // 2/3 şəhər: mövcud şəhər seçimi; Geri işləyir
    await expect(card).toHaveAttribute('data-step', '1')
    await expect(card.getByRole('heading', { level: 2 })).toBeFocused()
    await card.getByTestId('hn-back').click()
    await expect(card).toHaveAttribute('data-step', '0')
    await card.getByTestId('hn-lang-az').click()
    await expect(card).toHaveAttribute('data-step', '1')
    await card.getByTestId('hn-next-step').click()
    // 3/3 məqsəd
    await expect(card.getByRole('heading', { level: 2, name: 'Nədən başlamaq istəyirsiniz?' })).toBeVisible()
    for (const g of ['pray', 'learnpray', 'quran', 'adhkar', 'learn', 'new']) {
      const b = card.getByTestId(`hn-goal-${g}`)
      await expect(b).toBeVisible()
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
    // 360 px-də üfüqi daşma yoxdur
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)

    await card.getByTestId('hn-goal-quran').click()
    await expect(card.getByTestId('hn-next')).toBeVisible()
    await expect(card.getByRole('heading', { level: 2 })).toBeFocused()
    await expect(card.getByTestId('hn-step-wird')).toHaveAttribute('href', /\/dailytracker#wird$/)
    await expect(card.getByTestId('hn-step-khatm')).toHaveAttribute('href', /\/khatm$/)
    await expect(card.locator('[aria-live="polite"]')).toHaveText(/Seçildi: Quran oxumaq/)
    expect((await order(page)).slice(0, 4)).toEqual(['tawheed', 'wird', 'today', 'myday'])
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('home_nudge_v1')))
    expect(st).toMatchObject({ g: 'quran', pd: true })
    // «İndi sizin üçün»: birinci təklif — seçilmiş məqsəd (dərhal, yenidən yükləmədən)
    await expect(page.locator('.hp-now__list a').first()).toContainText('Seçdiyiniz məqsəd')

    // Bağla → fokus «fərdiləşdir» düyməsində; yenidən yükləmədə kart yoxdur, sıra qalır
    await card.getByTestId('hn-close').click()
    await expect(card).toHaveCount(0)
    await expect(page.getByTestId('home-customize')).toBeFocused()
    await page.reload()
    await settle(page)
    await page.waitForTimeout(800)
    await expect(page.getByTestId('home-path')).toHaveCount(0)
    expect((await order(page)).slice(0, 2)).toEqual(['tawheed', 'wird'])

    // Redaktor: «Məqsədim» — Quran seçilib; namaza dəyiş → namaz bölmələri yuxarı
    await page.getByTestId('home-customize').click()
    const dlg = page.getByTestId('home-layout-editor')
    await expect(dlg.getByTestId('hl-goal-quran')).toBeChecked()
    await dlg.getByTestId('hl-goal-pray').check()
    await expect(dlg.getByTestId('hl-live')).toContainText('Məqsəd seçildi: Namazı vaxtında qılmaq')
    await dlg.getByTestId('hl-done').click()
    expect((await order(page)).slice(0, 4)).toEqual(['tawheed', 'myday', 'now', 'today'])
    expectCleanConsole(consoleProblems)
  })

  test('✕ — heç bir sual bir daha göstərilmir', async ({ page }) => {
    await seedOnce(page, {})
    await page.goto('/')
    await settle(page)
    const card = page.getByTestId('home-path')
    await expect(card).toBeVisible({ timeout: 15_000 })
    await expect(card.getByTestId('hn-close')).toHaveAccessibleName('Bağla, bir daha göstərmə')
    await card.getByTestId('hn-close').click()
    await expect(card).toHaveCount(0)
    await page.reload()
    await settle(page)
    await page.waitForTimeout(800)
    await expect(page.getByTestId('home-path')).toHaveCount(0)
    await expect(page.getByTestId('home-recap')).toHaveCount(0)
    expect((await order(page))[0]).toBe('tawheed')
  })

  test('dil seçimi: ünvan dəyişir, sual 2-dən davam edir, fokus başlıqda', async ({ page, consoleProblems }) => {
    await seedOnce(page, {})
    await page.goto('/')
    await settle(page)
    await page.getByTestId('home-path').getByTestId('hn-lang-en').click()
    await expect(page).toHaveURL(/\/en\/?$/)
    const card = page.getByTestId('home-path')
    await expect(card.getByRole('heading', { level: 2, name: 'Which city are you in?' })).toBeFocused()
    await expect(card).toBeInViewport()
    // yenidən yükləmədə qalan yerdən
    await page.reload()
    await settle(page)
    await expect(page.getByTestId('home-path')).toHaveAttribute('data-step', '1', { timeout: 15_000 })
    expectCleanConsole(consoleProblems)
  })

  test('köhnə istifadəçi (cihazda qeyd var) və tur təklif olunmuş şəxs qurulumu görmür', async ({ page }) => {
    await seedOnce(page, { muslim_cc_prayer_stats: '{"2026-12-17_Fajr":true}', home_nudge_v1: '{"w":"9999-12-31"}' })
    await page.goto('/')
    await settle(page)
    await page.waitForTimeout(800)
    await expect(page.getByTestId('home-path')).toHaveCount(0)
    await expect(page.locator('.hn-slot')).toHaveCount(0)
    // Bu dəfə qeyd yoxdur, amma tur artıq təklif olunub
    await page.evaluate(() => {
      localStorage.removeItem('muslim_cc_prayer_stats')
      localStorage.setItem('qm_tour_v1', '{"offered":true}')
      localStorage.setItem('home_nudge_v1', '{}')
    })
    await page.reload()
    await settle(page)
    await page.waitForTimeout(800)
    await expect(page.getByTestId('home-path')).toHaveCount(0)
  })

  test('ötən həftənin xülasəsi: öz rəqəmləri, bir təklif; həftədə bir dəfə', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(NOW)
    await seedOnce(page, {
      home_nudge_v1: JSON.stringify({ pd: true }),
      muslim_cc_prayer_stats: JSON.stringify({ '2026-12-08_Fajr': true, '2026-12-13_Isha': true, '2026-12-16_Fajr': true }),
      dhikr_daily_v1: JSON.stringify({ '2026-12-10': 33 }),
    })
    await page.goto('/')
    await settle(page)
    const card = page.getByTestId('home-recap')
    await expect(card).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('home-path')).toHaveCount(0)
    await expect(card.getByRole('heading', { level: 2 })).toContainText('Ötən həftəniz')
    await expect(card.getByTestId('hn-stat-prayers')).toContainText('2 / 35')
    await expect(card.getByTestId('hn-stat-dhikr')).toContainText('33')
    await expect(card.getByTestId('hn-stat-fasts')).toHaveCount(0)
    // vird qurulmayıb → bir yumşaq təklif
    await expect(card.getByTestId('hn-idea-wird')).toHaveAttribute('href', /\/dailytracker#wird$/)
    await expect(card).not.toContainText(/digər|başqaları|reyting/i)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('home_nudge_v1')).w)).toBe('2026-12-14')
    await card.getByTestId('hn-close').click()
    await expect(card).toHaveCount(0)
    await page.reload()
    await settle(page)
    await page.waitForTimeout(800)
    await expect(page.getByTestId('home-recap')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('toplular: həqiqi keçidlər, telefonda üfüqi sürüşür', async ({ page }) => {
    await page.goto('/')
    await settle(page)
    const sec = await reach(page, 'home-collections')
    await expect(sec.getByRole('heading', { level: 2, name: 'Seçilmiş toplular' })).toBeVisible()
    for (const id of ['ramadan', 'seerah', 'hajj', 'kids', 'heritage', 'newmuslim', 'together', 'setup']) {
      const c = sec.getByTestId(`hc-${id}`)
      await expect(c).toHaveCount(1)
      const n = await c.locator('a[href]').count()
      expect(n, id).toBeGreaterThanOrEqual(id === 'setup' ? 4 : 3)
    }
    await expect(sec.getByTestId('hc-seerah').locator('a').first()).toHaveAttribute('href', '/seerah')
    await expect(sec.getByTestId('hc-setup').locator('a[href="/account#weekly"]')).toHaveCount(1)
    await expect(sec.getByTestId('hc-act-reminders')).toHaveCount(1)
    const track = sec.locator('.hc__track')
    const { sw, cw } = await track.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }))
    expect(sw).toBeGreaterThan(cw * 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    // SPA keçidi
    await sec.getByTestId('hc-seerah').locator('a').first().click()
    await expect(page).toHaveURL(/\/seerah$/)
  })
})

for (const w of [360, 700, 1200, 1280]) {
  test(`qurulumun yeri əvvəlcədən saxlanılır (${w} px): kart gələndə və addım dəyişəndə aşağı sürüşmür`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 })
    await seedOnce(page, {})
    await page.goto('/')
    const slot = page.locator('.hn-slot')
    await expect(slot).toHaveCount(1)
    const before = (await slot.boundingBox()).height
    await settle(page)
    const card = page.getByTestId('home-path')
    await expect(card).toBeVisible({ timeout: 15_000 })
    for (let i = 0; i < 3; i++) {
      await expect(card).toHaveAttribute('data-step', String(i))
      expect(Math.abs((await slot.boundingBox()).height - before), `addım ${i}`).toBeLessThanOrEqual(1)
      if (i < 2) await card.getByTestId('hn-skip').click()
    }
  })
}

test('bu günün kiçik addımı: vurğulanan kart, «edildi» yadda qalır', async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await page.goto('/')
  await settle(page)
  const b = page.getByTestId('home-daily-read')
  await expect(b).toBeVisible({ timeout: 15_000 })
  // dayNumber (yerli təqvim günü) → dörd kartdan biri
  const kinds = ['ayah', 'hadith', 'dua', 'dhikr']
  const small = kinds[(Date.UTC(2026, 11, 17) / 86400000) % 4]
  const card = b.getByTestId(`dr-${small}`)
  await expect(card).toHaveClass(/hp-dr__card--small/)
  await expect(b.locator('.hp-dr__card--small')).toHaveCount(1)
  const head = b.getByTestId('dr-small')
  const kindName = (await card.getByRole('heading', { level: 3 }).textContent()).trim()
  await expect(head).toContainText(kindName)
  const mark = card.getByTestId('dr-small-done')
  await expect(mark).toHaveAttribute('aria-pressed', 'false')
  await mark.click()
  await expect(mark).toHaveAttribute('aria-pressed', 'true')
  await expect(head).toContainText('Bu günün kiçik addımı atıldı')
  await expect(b.locator('[aria-live="polite"]')).toHaveText('Qeyd olundu. Allah qəbul etsin.')
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('home-daily-read').getByTestId('dr-small-done')).toHaveAttribute('aria-pressed', 'true', { timeout: 15_000 })
  // başlıq düyməsi fokusu kartın keçidinə verir
  await page.getByTestId('dr-small').click()
  await expect(page.getByTestId(`dr-${small}`).locator('a.hp-dr__more')).toBeFocused()
})

for (const theme of ['light', 'dark']) {
  test(`/ar RTL və axe (${theme}); /en ingiliscə`, async ({ page }) => {
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    await seedOnce(page, {})
    await page.goto('/ar')
    await settle(page)
    const card = page.getByTestId('home-path')
    await expect(card).toBeVisible({ timeout: 15_000 })
    await expect(card.getByRole('heading', { level: 2, name: 'بأي لغة تفضّل القراءة؟' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl')
    const sec = await reach(page, 'home-collections')
    await expect(sec.getByTestId('hc-seerah').locator('a').first()).toHaveAttribute('href', '/ar/seerah')
    expect(await serious(page, ['[data-testid="home-path"]', '[data-testid="home-collections"]']), `/ar (${theme})`).toEqual([])

    await page.goto('/en')
    await settle(page)
    const en = page.getByTestId('home-path')
    await expect(en).toBeVisible({ timeout: 15_000 })
    await expect(en).toContainText('Which language would you like to read in?')
    await expect(en).not.toContainText(/Hansı|Sual|Bu sualı/)
    await en.getByTestId('hn-skip').click()
    expect(await serious(page, ['[data-testid="home-path"]']), `/en şəhər (${theme})`).toEqual([])
    await en.getByTestId('hn-skip').click()
    await expect(en).toContainText('What would you like to start with?')
    await expect(en).not.toContainText(/Nədən|Namaz|Quran oxumaq/)
    const secEn = await reach(page, 'home-collections')
    await expect(secEn).toContainText('Curated collections')
    await expect(secEn).not.toContainText(/Seçilmiş|Birlikdə|Uşaqlar/)
    await expect(secEn.getByTestId('hc-seerah').locator('a').first()).toHaveAttribute('href', '/en/seerah')
    expect(await serious(page, ['[data-testid="home-path"]', '[data-testid="home-collections"]']), `/en (${theme})`).toEqual([])
  })
}
