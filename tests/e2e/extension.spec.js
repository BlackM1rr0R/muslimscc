// ═══════════════════════════════════════════════════════
// Brauzer əlavəsi (extension/) — əsl Chromium-a yüklənib yoxlanılır (saytın dist-i lazım deyil).
//   popup: şəhər seçimi → növbəti namaz, cədvəl, ayə; ayarlar: dil, əsr, əl ilə yer; RTL, qaranlıq tema, axe;
//   internet sorğusu YOXDUR; yeni vərəq yalnız --newtab variantında dəyişir.
// ═══════════════════════════════════════════════════════
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { test as base, expect, chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const NOW = new Date('2026-12-21T08:00:00Z')   // Bakıda 12:00

/** Zip-siz yüklənən əlavənin ID-si — qovluq yolunun SHA-256-sı (Chromium: crx_file::id_util) */
function extensionId(dir) {
  const real = fs.realpathSync.native(dir)
  const bytes = process.platform === 'win32' ? Buffer.from(real, 'utf16le') : Buffer.from(real)
  return [...crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('')
}

const test = base.extend({
  newtab: [false, { option: true }],
  ext: async ({ newtab }, use, info) => {
    const dir = info.outputPath('ext')
    execFileSync(process.execPath, ['scripts/build-extension.mjs', '--out', dir, ...(newtab ? ['--newtab'] : [])], { stdio: 'pipe' })
    const context = await chromium.launchPersistentContext(info.outputPath('profile'), {
      channel: 'chromium',
      locale: 'az-AZ',
      timezoneId: 'Asia/Baku',
      colorScheme: 'light',
      reducedMotion: 'reduce',
      args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
    })
    const external = []
    const base = `chrome-extension://${extensionId(dir)}/`
    const problems = []
    // Yalnız əlavənin səhifələri izlənir: Chrome-un öz yeni vərəqi Google-a sorğu göndərir
    const newPage = async () => {
      const page = await context.newPage()
      page.on('request', (r) => { if (/^(https?|wss?):/.test(r.url())) external.push(r.url()) })
      page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()) })
      page.on('pageerror', (e) => problems.push(String(e)))
      return page
    }
    const open = async (file, size = { width: 1280, height: 900 }) => {
      const page = await newPage()
      await page.setViewportSize(size)
      await page.clock.setFixedTime(NOW)
      await page.goto(base + file)
      return page
    }
    await use({ context, open, newPage })
    expect(external, 'əlavə internetə sorğu göndərməməlidir').toEqual([])
    expect(problems).toEqual([])
    await context.close()
  },
})

test.skip(({ isMobile }) => Boolean(isMobile), 'əlavə masaüstü brauzer üçündür')

async function serious(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)
}
const noOverflow = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

test('popup: şəhər seçilir, növbəti namaz və cədvəl görünür, seçim qalır; oflayn işləyir', async ({ ext }) => {
  await ext.context.setOffline(true)
  let page = await ext.open('popup.html', { width: 360, height: 600 })
  await expect(page.locator('html')).toHaveAttribute('lang', 'az')
  await expect(page.locator('.ayah .arabic')).not.toBeEmpty()          // ayə şəhər seçilmədən də var
  await page.getByLabel('Şəhər', { exact: true }).selectOption('Baku')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bakı')
  await expect(page.locator('#next-h')).toBeFocused()
  await expect(page.locator('.next-name')).toContainText('Zöhr')
  await expect(page.locator('.times li')).toHaveCount(6)
  await expect(page.locator('.times li[aria-current]')).toHaveAttribute('data-key', 'dhuhr')
  await expect(page.locator('.hijri')).toHaveText(/^\d+ \S+ 1448 h\.$/)
  await expect(page.locator('.ayah')).toContainText('Tərcümə: Vasim Məmmədəliyev')
  await expect(page.getByRole('link', { name: 'Namaz vaxtları' })).toHaveAttribute('href', 'https://muslims.cc/prayer/baku')
  await noOverflow(page)
  expect(await serious(page)).toEqual([])
  await page.close()
  page = await ext.open('today.html')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bakı')
})

test('geri sayım işləyir və vaxt girəndə növbəti namaza keçir', async ({ ext }) => {
  const page = await ext.open('today.html')
  await page.getByLabel('Şəhər', { exact: true }).selectOption('Baku')
  const dhuhr = await page.locator('.times li[data-key="dhuhr"] .num').textContent()
  await page.evaluate(() => document.activeElement.blur())
  await page.clock.setFixedTime(new Date(`2026-12-21T${dhuhr}:00+04:00`).getTime() - 65000)
  await expect(page.locator('.count')).toHaveText('00:01:05')
  await page.clock.setFixedTime(new Date(`2026-12-21T${dhuhr}:00+04:00`))
  await expect(page.locator('.next-name')).toContainText('Əsr')
})

test('ayarlar: ərəbcə RTL, Hənəfi əsr, əl ilə yer və xəta, qaranlıq tema; axe', async ({ ext }) => {
  const page = await ext.open('options.html')
  await page.getByLabel('Şəhər', { exact: true }).selectOption('Istanbul')
  await expect(page.getByRole('status')).toHaveText('Yadda saxlanıldı.')
  const today = await ext.open('today.html')
  const asr = today.locator('.times li[data-key="asr"] .num')
  const standard = await asr.textContent()
  await page.getByRole('radio', { name: 'Hənəfi' }).check()
  await expect(asr).not.toHaveText(standard)                          // açıq vərəq özü yenilənir

  await page.getByText('Koordinatları əl ilə yazın').click()
  await page.getByLabel('Enlik').fill('200')
  await page.getByRole('button', { name: 'Bu yeri saxla' }).click()
  await expect(page.getByLabel('Enlik')).toBeFocused()
  await expect(page.locator('#coords-error')).toBeVisible()
  await page.getByLabel('Yerin adı').fill('Kənd')
  await page.getByLabel('Enlik').fill('40,75')
  await page.getByLabel('Uzunluq').fill('49.9')
  await page.getByRole('button', { name: 'Bu yeri saxla' }).click()
  await expect(page.locator('#current-place')).toContainText('Kənd')

  await page.getByRole('radio', { name: 'Qaranlıq' }).check()
  await page.getByRole('radio', { name: 'العربية' }).check()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('radio', { name: 'العربية' })).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('تم الحفظ.')
  expect(await serious(page)).toEqual([])
  await page.setViewportSize({ width: 360, height: 780 })
  await noOverflow(page)

  await expect(today.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(today.locator('.ayah blockquote')).toHaveCount(0)       // ərəbcə interfeysdə tərcümə yoxdur
  expect(await serious(today)).toEqual([])
  await today.setViewportSize({ width: 360, height: 780 })
  await noOverflow(today)
})

test('yer yalnız düymə basılanda soruşulur; rədd edilsə aydın mesaj', async ({ ext }) => {
  const page = await ext.open('options.html')
  await page.evaluate(() => {
    globalThis.asked = 0
    navigator.geolocation.getCurrentPosition = (ok, fail) => { globalThis.asked++; if (globalThis.deny) fail({ code: 1 }); else ok({ coords: { latitude: 40.683, longitude: 46.361 } }) }
    globalThis.deny = true
  })
  expect(await page.evaluate(() => globalThis.asked)).toBe(0)
  await page.getByRole('button', { name: 'Yerimi müəyyən et' }).click()
  await expect(page.getByRole('status')).toContainText('Yeri müəyyən etmək alınmadı')
  await page.evaluate(() => { globalThis.deny = false })
  await page.getByRole('button', { name: 'Yerimi müəyyən et' }).click()
  await expect(page.locator('#current-place')).toContainText('Gəncə')
})

test('susmaya görə variant yeni vərəqə toxunmur', async ({ ext }) => {
  const page = await ext.context.newPage()
  await page.goto('chrome://newtab/')
  await expect(page.locator('#app')).toHaveCount(0)
})

test.describe('--newtab variantı', () => {
  test.use({ newtab: true })
  test('yeni vərəqdə geniş görünüş açılır', async ({ ext }) => {
    const page = await ext.newPage()
    await page.goto('chrome://newtab/')
    await expect(page.locator('.ayah .arabic')).not.toBeEmpty()
  })
})
