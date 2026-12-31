// ═══════════════════════════════════════════════════════
// Sübh yoldaşı (/fajr-buddy), ümrə planı (/hajjguide#umrah-plan), məscid təklifi (/mosques), QR plakat (/prayer)
//   • yoldaş: girişsiz — giriş kartı (keçid itmir); razılıqsız dəvət yoxdur; gizli keçid #t=…; qəbul; "Oyağam"; fasilə; çıxış
//   • ümrə planı: yalnız cihazda (şəbəkəyə getmir), yenilənəndən sonra qalır, ümrə günü mövcud addımı açır, büdcə cəmi
//   • təklif: yaxınlaşdırmadan göndərmək olmur; gövdədə yalnız ad / nöqtə / ünvan / qeyd; təsdiqlənmiş məscid nişanla
//   • plakat: seçilən şəhərin ünvanı, PNG faylı, çapda yalnız plakat
//   • axe (ciddi pozuntu yoxdur), ərəbcə 360px-də üfüqi daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'
import { fakeUserSession } from './userAuth.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'
import fs from 'node:fs'
import { decodeQr } from '../unit/qr-decode-helper.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
const TOKEN = 't'.repeat(43)
const signIn = async (page) => {
  await fakeUserSession(page, { signedIn: true, user: { emailVerified: true } })
  await page.addInitScript(() => localStorage.setItem('mcc_logged_in', '1'))
}

/** /api/fajr-buddy saxtası (server/fajrBuddy.js) */
async function buddyApi(page, st) {
  await page.route((u) => u.pathname.startsWith('/api/fajr-buddy'), (route) => {
    const req = route.request(), p = new URL(req.url()).pathname, m = req.method()
    if (m !== 'GET') st.calls.push({ m, p, body: req.postDataJSON?.() ?? null, xrw: req.headers()['x-requested-with'] })
    if (p.endsWith('/invite')) { st.status = 'invited'; return route.fulfill({ status: 201, json: { token: TOKEN, expiresAt: Date.now() + 7 * 864e5 } }) }
    if (p.endsWith('/accept')) { st.status = 'paired'; return route.fulfill({ json: { ok: true } }) }
    if (p.endsWith('/up')) { st.up = true; return route.fulfill({ json: { ok: true, already: false } }) }
    if (p.endsWith('/pause')) { st.paused = req.postDataJSON().paused; return route.fulfill({ json: { ok: true } }) }
    if (m === 'DELETE') { Object.assign(st, { status: 'none', up: false, paused: false }); return route.fulfill({ json: { ok: true } }) }
    const base = { verified: true, push: true, delayMin: 20, status: st.status }
    if (st.status === 'invited') return route.fulfill({ json: { ...base, inviteExpiresAt: Date.now() + 7 * 864e5 } })
    if (st.status === 'paired') return route.fulfill({ json: { ...base, paused: st.paused, onBreak: st.paused, upToday: st.up, window: { startsAt: Date.now() - 6e5, endsAt: Date.now() + 36e5 } } })
    return route.fulfill({ json: base })
  })
}

test('yoldaş: girişsiz — giriş kartı dəvət keçidini saxlayır', async ({ page, consoleProblems }) => {
  await page.goto(`/en/fajr-buddy#t=${TOKEN}`)
  await settle(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fajr buddy')
  const href = await page.getByTestId('fb-signin').getByRole('link').getAttribute('href')
  expect(decodeURIComponent(href)).toContain(`/en/fajr-buddy#t=${TOKEN}`)
  expectCleanConsole(consoleProblems)
})

test('yoldaş: razılıq → gizli keçid; dəvəti ləğv etmək', async ({ page, consoleProblems }) => {
  const st = { status: 'none', calls: [], paused: false, up: false }
  await signIn(page)
  await buddyApi(page, st)
  await page.goto('/en/fajr-buddy')
  await settle(page)
  await page.getByTestId('fb-invite').click()
  await expect(page.getByRole('alert')).toHaveText('Please confirm your consent first.')
  expect(st.calls).toEqual([])
  await page.getByTestId('fb-consent').check()
  await page.getByTestId('fb-invite').click()
  await expect(page.getByTestId('fb-link')).toHaveValue(new RegExp(`/en/fajr-buddy#t=${TOKEN}$`))
  expect(st.calls[0]).toMatchObject({ body: { consent: true, lang: 'en' }, xrw: 'fetch' })
  expect(await serious(page, ['main'])).toEqual([])
  await page.getByTestId('fb-cancel').click()
  await page.getByTestId('fb-cancel-yes').click()
  await expect(page.getByTestId('fb-invite')).toBeVisible()
  expectCleanConsole(consoleProblems)
})

test('yoldaş: dəvəti qəbul et → "Oyağam" → fasilə → çıx', async ({ page, consoleProblems }) => {
  const st = { status: 'none', calls: [], paused: false, up: false }
  await signIn(page)
  await buddyApi(page, st)
  await page.goto(`/en/fajr-buddy#t=${TOKEN}`)
  await settle(page)
  await expect(page.getByTestId('fb-main')).toHaveAttribute('data-state', 'join')
  await page.getByTestId('fb-consent').check()
  await page.getByTestId('fb-accept').click()
  await expect(page.getByTestId('fb-main')).toHaveAttribute('data-state', 'paired')
  expect(new URL(page.url()).hash).toBe('')
  expect(st.calls[0].body).toMatchObject({ token: TOKEN, consent: true })
  await page.getByTestId('fb-up').click()
  await expect(page.getByTestId('fb-up-done')).toBeVisible()
  await page.getByTestId('fb-pause').click()
  await expect(page.getByTestId('fb-paused')).toBeVisible()
  await expect(page.getByTestId('fb-up-done')).toHaveCount(0)
  expect(await serious(page, ['main'])).toEqual([])
  await page.getByTestId('fb-leave').click()
  await page.getByTestId('fb-leave-yes').click()
  await expect(page.getByTestId('fb-invite')).toBeVisible()
  expect(st.calls.at(-1).m).toBe('DELETE')
  expectCleanConsole(consoleProblems)
})

test('ümrə planı: günlər, çamadan, büdcə — yalnız cihazda, yenilənəndən sonra qalır', async ({ page, consoleProblems }) => {
  const posts = []
  page.on('request', (r) => { if (r.method() !== 'GET' && !/\/api\/(a|web-vitals|client-errors)\b/.test(r.url())) posts.push(r.url()) })
  await page.goto('/en/hajjguide#umrah-plan')
  await settle(page)
  await page.locator('#umrah-plan').scrollIntoViewIfNeeded()
  const plan = page.getByTestId('umrah-planner')
  await plan.getByTestId('ump-start').fill('2027-02-27')
  await plan.getByTestId('ump-count').selectOption('3')
  await expect(plan.getByTestId('ump-day')).toHaveCount(3)
  await expect(plan.getByTestId('ump-day').nth(2)).toContainText(/1 March|March 1/)
  await plan.getByTestId('ump-umrah-1').check()
  await plan.getByTestId('ump-tab-pack').click()
  await plan.getByTestId('ump-pack-passport').check()
  await plan.getByTestId('ump-add-item').fill('Reading glasses')
  await plan.getByTestId('ump-add-item').press('Enter')
  await expect(plan.getByTestId('ump-packed')).toHaveText('1 of 21 items packed')
  await plan.getByTestId('ump-tab-pack').press('ArrowRight')
  await expect(plan.getByTestId('ump-tab-budget')).toBeFocused()
  await plan.getByTestId('ump-cur').selectOption('EUR')
  await plan.getByTestId('ump-p-visa').fill('100,50')
  await plan.getByTestId('ump-s-visa').fill('120')
  await expect(plan.getByTestId('ump-sum')).toContainText('Over budget')
  await expect(plan.getByTestId('ump-sum')).toContainText('19.5 EUR')
  expect(await serious(page, ['#umrah-plan'])).toEqual([])

  await page.reload()
  await settle(page)
  await page.locator('#umrah-plan').scrollIntoViewIfNeeded()
  await expect(plan.getByTestId('ump-umrah-1')).toBeChecked()
  // Ayin mətni planda yoxdur — səhifənin mövcud bələdçisi açılır
  await plan.getByTestId('ump-step-u_tawaf').click()
  await expect(page.locator('.hg-progress-text')).toHaveText(/Step 2 \/ 4/)
  await plan.getByTestId('ump-clear').click()
  await plan.getByTestId('ump-clear-yes').click()
  expect(await page.evaluate(() => localStorage.getItem('umrah_plan_v1'))).toBe(null)
  expect(posts).toEqual([])
  expectCleanConsole(consoleProblems)
})

/** Xəritə kafelləri, Overpass və Open-Meteo saxtası */
async function mapMocks(page, { near = [] } = {}) {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
  await page.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ contentType: 'image/png', body: png }))
  await page.route(/overpass/, (r) => {
    const q = decodeURIComponent(r.request().url())
    if (q.includes('"highway"')) return r.fulfill({ json: { elements: [{ type: 'way', id: 5, tags: { name: 'Nizami street' }, center: { lat: 40.38, lon: 49.84 } }] } })
    if (q.includes('around:75')) return r.fulfill({ json: { elements: near } })
    return r.fulfill({ json: { elements: [{ type: 'node', id: 1, lat: 40.41, lon: 49.87, tags: { name: 'Mapped mosque' } }] } })
  })
  await page.route(/geocoding-api\.open-meteo\.com/, (r) => r.fulfill({ json: { results: [] } }))
}

test('məscid təklifi: axtarış → yaxınlaşdırma → göndər; gövdədə artıq heç nə yoxdur', async ({ page, consoleProblems }) => {
  const sent = []
  const mine = []
  await signIn(page)
  await mapMocks(page, { near: [{ type: 'node', id: 9, lat: 1, lon: 1, tags: { name: 'Old mosque' } }] })
  await page.route((u) => u.pathname.startsWith('/api/mosque-suggestions'), (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      sent.push(req.postDataJSON())
      mine.push({ id: 1, ...req.postDataJSON(), status: 'pending', reason: null, createdAt: Date.now() })
      return route.fulfill({ status: 201, json: { item: mine[0] } })
    }
    return route.fulfill({ json: { items: req.url().endsWith('/mine') ? mine : [] } })
  })
  await page.goto('/en/mosques#suggest-mosque')
  await settle(page)
  await page.locator('#suggest-mosque').scrollIntoViewIfNeeded()
  await page.getByTestId('ms-open').click()
  await page.getByTestId('ms-name').fill('Nur mosque')
  await expect(page.getByTestId('ms-submit')).toBeDisabled()          // xəritə uzaqdadır
  await page.getByTestId('ms-q').fill('Nizami')
  await page.getByTestId('ms-q').press('Enter')
  await page.getByTestId('ms-found').getByRole('button', { name: 'Nizami street' }).click()
  await expect(page.getByTestId('lmap')).toHaveAttribute('data-lat', '40.38000')
  await page.getByTestId('lmap').focus()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByTestId('lmap')).not.toHaveAttribute('data-lat', '40.38000')
  expect(await serious(page, ['#suggest-mosque'])).toEqual([])
  await page.getByTestId('ms-submit').click()
  await expect(page.getByTestId('ms-near')).toContainText('Old mosque')
  expect(sent).toEqual([])
  await page.getByTestId('ms-anyway').click()
  await expect(page.getByTestId('ms-msg')).toContainText('after an editor checks it')
  await expect(page.getByTestId('ms-status')).toHaveText('Under review')
  expect(Object.keys(sent[0]).sort()).toEqual(['address', 'lat', 'lng', 'name', 'notes'])
  expectCleanConsole(consoleProblems)
})

test('axtarış: təsdiqlənmiş təklif nişanla qoşulur, yer serverimizə getmir', async ({ page, consoleProblems }) => {
  const urls = []
  await mapMocks(page)
  await page.route((u) => u.pathname === '/api/mosque-suggestions', (route) => {
    urls.push(route.request().url())
    return route.fulfill({ json: { items: [{ id: 3, name: 'Suggested mosque', address: 'Yard side', lat: 40.405, lng: 49.87, notes: '' }, { id: 4, name: 'Far mosque', address: '', lat: 10, lng: 10, notes: '' }] } })
  })
  await page.goto('/en/mosques')
  await settle(page)
  await page.locator('.mosque-city-btn').click()
  await expect(page.locator('.mosque-list > li')).toHaveCount(2)
  const s = page.locator('.mosque-list > li').filter({ hasText: 'Suggested mosque' })
  await expect(s.getByTestId('mosque-suggested')).toContainText('Suggested by a user, checked')
  await expect(s.getByTestId('mosque-checkin')).toHaveCount(0)
  expect(new URL(urls[0]).search).toBe('')
  expectCleanConsole(consoleProblems)
})

/** Yüklənən PNG-nin öz pikselləri → modul şəbəkəsi (təmiz qara yalnız QR-dadır; tapıcı naxışın eni 7 moduldur) */
async function qrGrid(page, path) {
  const src = `data:image/png;base64,${fs.readFileSync(path).toString('base64')}`
  return page.evaluate(async (s) => {
    const img = new Image()
    img.src = s
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width; c.height = img.height
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    const black = (x, y) => { const i = (y * c.width + x) * 4; return d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0 }
    let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (black(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    let run = 0
    while (black(x0 + run, y0)) run++
    const cell = run / 7, n = Math.round((x1 - x0 + 1) / cell)
    return Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => black(Math.floor(x0 + (i + 0.5) * cell), Math.floor(y0 + (j + 0.5) * cell))))
  }, src)
}

test('admin paneli: məscid təklifləri — yaxın məscid göstərilir, təsdiq / rədd (səbəblə)', async ({ page, consoleProblems }) => {
  await fakeAdminSession(page, 'site', { role: 'editor' })
  const queue = [
    { id: 21, name: 'Yard mosque', address: 'Nizami 5', lat: 40.405, lng: 49.87, notes: 'Entrance from the yard', status: 'pending', near: [{ id: 3, name: 'Old mosque', status: 'approved', m: 42 }] },
    { id: 22, name: 'Unknown', address: '', lat: 40.5, lng: 49.9, notes: '', status: 'pending', near: [] },
  ]
  const posts = []
  await page.route((u) => /^\/api\/admin\/(prayer-rooms|mosque-suggestions)(\/\d+)?$/.test(u.pathname), (route) => {
    const req = route.request(), url = new URL(req.url())
    if (req.method() !== 'GET') {
      if (!req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
      const id = Number(url.pathname.split('/').pop())
      posts.push({ id, ...req.postDataJSON() })
      queue.splice(queue.findIndex((x) => x.id === id), 1)
      return route.fulfill({ json: { ok: true, counts: {} } })
    }
    const mine = url.pathname.endsWith('/mosque-suggestions')
    return route.fulfill({ json: { items: mine ? queue : [], status: 'pending', page: 1, counts: { pending: mine ? queue.length : 0, approved: 0, rejected: 0, flagged: 0 }, reasons: ['not_found', 'duplicate', 'not_mosque', 'incomplete', 'inappropriate', 'other'] } })
  })
  await page.goto(ADMIN_PANEL)
  await expect(page.getByRole('heading', { level: 1, name: 'İdarə paneli' })).toBeVisible()
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.getByRole('button', { name: 'İcma lövhələri' }).click()
  const box = page.getByTestId('admin-boards')
  await box.getByTestId('cbm-tab-mosques').click()
  await expect(box.getByTestId('cbm-mosques-item')).toHaveCount(2)
  await expect(box.getByTestId('cbm-near')).toContainText('Old mosque')
  await expect(box.getByTestId('cbm-mosques-reported')).toHaveCount(0)
  expect(await serious(page, ['[data-testid="admin-boards"]'])).toEqual([])
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/admin.png` })
  await box.getByTestId('cbm-mosques-approve').first().click()
  await expect(box.getByTestId('cbm-mosques-item')).toHaveCount(1)
  await box.locator('select').first().selectOption('not_mosque')
  await box.getByTestId('cbm-mosques-reject').first().click()
  await expect(box.getByTestId('cbm-mosques-item')).toHaveCount(0)
  expect(posts).toEqual([{ id: 21, action: 'approve' }, { id: 22, action: 'reject', reason: 'not_mosque' }])
  expectCleanConsole(consoleProblems.filter((x) => !/\/api\/admin\//.test(x)))
})

test('QR plakat: şəhər ünvanı, PNG yükləmə, çapda yalnız plakat', async ({ page, consoleProblems }) => {
  await page.addInitScript(() => { window.print = () => { window.__print = { cls: document.documentElement.className, img: document.querySelector('.mpo-print--a3 img')?.naturalWidth } } })
  await page.goto('/en/prayer')
  await settle(page)
  const card = page.getByTestId('mosque-poster')
  await card.scrollIntoViewIfNeeded()
  await card.getByTestId('mpo-city').selectOption('istanbul')
  await expect(card.getByTestId('mpo-url')).toHaveAttribute('href', 'https://muslims.cc/en/prayer/istanbul')
  await card.getByTestId('mpo-name').fill('Test mosque')
  const [file] = await Promise.all([page.waitForEvent('download'), card.getByTestId('mpo-png').click()])
  expect(file.suggestedFilename()).toBe('muslims-cc-istanbul-a4.png')
  expect(decodeQr(await qrGrid(page, await file.path())).text).toBe('https://muslims.cc/en/prayer/istanbul')
  await card.getByTestId('mpo-a3').check()
  await card.getByTestId('mpo-print').click()
  await expect.poll(() => page.evaluate(() => window.__print)).toMatchObject({ cls: expect.stringContaining('mpo-printing'), img: 3400 })
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.mpo-print')).toBeVisible()
  await expect(page.locator('main')).toBeHidden()
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await page.emulateMedia({ media: 'screen' })
  await expect(page.locator('.mpo-print')).toHaveCount(0)
  expect(await serious(page, ['#mosque-poster'])).toEqual([])
  expectCleanConsole(consoleProblems)
})

test('ərəbcə, 360px: üfüqi daşma yoxdur', async ({ page }) => {
  const st = { status: 'paired', calls: [], paused: false, up: false }
  await page.setViewportSize({ width: 360, height: 780 })
  await signIn(page)
  await buddyApi(page, st)
  await mapMocks(page)
  await page.addInitScript(() => localStorage.setItem('umrah_plan_v1', JSON.stringify({ n: 2, d: '2027-02-27', days: [{ p: 'makkah', t: '' }], u: 0 })))
  for (const [url, sel] of [['/ar/fajr-buddy', '[data-testid="fb-main"]'], ['/ar/hajjguide', '#umrah-plan'], ['/ar/mosques', '#suggest-mosque'], ['/ar/prayer', '#mosque-poster']]) {
    await page.goto(url)
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.locator(sel).scrollIntoViewIfNeeded()
    if (url === '/ar/mosques') await page.getByTestId('ms-open').click()
    expect(await noOverflow(page), url).toBe(true)
  }
})
