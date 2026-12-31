// ═══════════════════════════════════════════════════════
// 50-ci dövrə, "Öyrənmə": canlı kviz (/live-quiz), dosta göndərilən suallar (/quiz#f=…),
// Quranın ən çox işlənən 500 sözü (/quran-words), 40 hədis — gündə bir hədis (/nawawi40).
// Canlı otağın təhlükəsizliyi (sirr, limit, müddət, yayım) — tests/unit/server-quiz-room.test.js;
// burada serverin kiçik saxtası var: hər SSE cavabı tam vəziyyəti verib bağlanır, klient yenidən qoşulur.
// Paralel tərcümədə "Fərqləri göstər" — quran-parallel.spec.js.
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle } from './fixtures.js'

const noHorizontalScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
function createRoom() { return { room: null, students: new Map(), seq: 0, csrfMissing: 0 } }
async function attachRoom(page, S, { user = false } = {}) {
  if (user) {
    await page.addInitScript(() => localStorage.setItem('mcc_logged_in', '1'))
    await page.route((u) => u.pathname === '/api/auth/me', (r) => r.fulfill({ json: { user: { id: 1, email: 't@example.com', displayName: 'Müəllim', emailVerified: true, lang: 'az' } } }))
  }
  const state = (pid) => {
    const r = S.room, n = r.phase === 'lobby' ? 0 : r.i + 1, base = { id: 'abcdefghij', phase: r.phase, i: r.i, total: r.questions.length, seq: ++S.seq }
    if (pid === 'hosthost') {
      const counts = r.questions.slice(0, n).map((_, i) => [0, 1, 2, 3].map((a) => [...S.students.values()].filter((x) => x[i] === a).length))
      return { ...base, role: 'host', code: '012345', questions: r.questions, counts, joined: S.students.size, online: S.students.size }
    }
    return { ...base, role: 'student', questions: r.questions.slice(0, n), mine: r.questions.slice(0, n).map((_, i) => S.students.get(pid)[i] ?? null) }
  }
  await page.route((u) => u.pathname.startsWith('/api/quiz-rooms/'), (route) => {
    const req = route.request(), url = new URL(req.url()), end = url.pathname.split('/').pop()
    if (req.method() === 'POST' && !req.headers()['x-requested-with']) S.csrfMissing++
    const b = req.method() === 'POST' ? req.postDataJSON() || {} : {}
    if (end === 'mine') return route.fulfill({ json: { rooms: [] } })
    if (end === 'rooms') {
      S.room = { questions: b.questions, phase: 'lobby', i: 0 }
      return route.fulfill({ status: 201, json: { room: 'abcdefghij', code: '012345', pid: 'hosthost', secret: 'h', state: state('hosthost') } })
    }
    if (end === 'join') {
      if (!S.room || b.code !== '012345') return route.fulfill({ status: 404, json: { code: 'bad_code' } })
      expect(Object.keys(b)).toEqual(['code'])          // şagirddən ad və başqa məlumat getmir
      const pid = `stud${1000 + S.students.size}`
      S.students.set(pid, [])
      return route.fulfill({ json: { room: 'abcdefghij', pid, secret: 's', state: state(pid) } })
    }
    if (!S.room) return route.fulfill({ status: 404, json: { code: 'not_found' } })
    if (end === 'ticket') return route.fulfill({ json: { ticket: b.pid } })
    if (end === 'events') return route.fulfill({ headers: { 'content-type': 'text/event-stream' }, body: `event: state\ndata: ${JSON.stringify(state(url.searchParams.get('t')))}\n\n` })
    const r = S.room
    if (b.type === 'start') r.phase = 'open'
    if (b.type === 'reveal') r.phase = 'shown'
    if (b.type === 'next') { if (r.i + 1 < r.questions.length) { r.i++; r.phase = 'open' } else r.phase = 'done' }
    if (b.type === 'answer') S.students.get(b.pid)[b.i] = b.a
    if (b.type === 'close') { S.room = null; return route.fulfill({ json: { ok: true, closed: true } }) }
    return route.fulfill({ json: { ok: true, state: state(b.pid) } })
  })
}

test('Canlı kviz: müəllim və şagird — kod, cavab, say, öz nəticəsi, bağlama', async ({ page, browser }) => {
  const S = createRoom()
  await attachRoom(page, S, { user: true })
  await page.goto('/live-quiz')
  await settle(page)
  await page.locator('#lq-topic').selectOption('ibadah')
  await page.locator('#lq-size').selectOption('5')
  await page.getByRole('button', { name: 'Otaq aç' }).click()
  const host = page.getByTestId('lq-host')
  await expect(page.getByTestId('lq-code')).toHaveText('012345')
  await expect(page.getByTestId('lq-link')).toHaveValue(/\/live-quiz#c=012345$/)
  await expect(page.getByTestId('lq-qr')).toBeVisible()
  await expect(host.getByRole('button', { name: 'Başla' })).toBeDisabled()   // hələ heç kim yoxdur

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })
  const s = await ctx.newPage()
  await s.route((u) => u.pathname.startsWith('/api/'), (r) => r.fulfill({ status: 401, json: {} }))
  await attachRoom(s, S)
  await s.goto('/live-quiz#c=012345')
  await expect(s.locator('#lq-code')).toHaveValue('012345')
  await s.getByRole('button', { name: 'Qoşul' }).click()
  await expect(s.getByTestId('lq-student')).toContainText('Qoşuldunuz')
  await expect(s).not.toHaveURL(/#c=/)

  await expect(host).toContainText('1 şagird qoşulub')
  await host.getByRole('button', { name: 'Başla' }).click()
  await s.locator('button.lq-opt').nth(1).click()
  await expect(s.locator('button.lq-opt').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(host).toContainText('Cavab verən: 1 / 1')
  await expect(page.getByTestId('lq-count')).toHaveCount(0)                    // saylar yalnız cavab göstəriləndə
  await host.getByRole('button', { name: 'Cavabı göstər' }).click()
  await expect(page.getByTestId('lq-count').nth(1)).toHaveText('1 nəfər')
  await expect(s.locator('.lq-opt.is-right')).toHaveCount(1)
  await expect(s.getByTestId('lq-count')).toHaveCount(0)                       // şagird sayları görmür
  expect(await noHorizontalScroll(s)).toBe(true)
  for (let i = 1; i < 5; i++) {
    await host.getByRole('button', { name: 'Növbəti sual' }).click()
    await host.getByRole('button', { name: 'Cavabı göstər' }).click()
  }
  await host.getByRole('button', { name: 'Kvizi bitir' }).click()
  await expect(s.getByTestId('lq-done').locator('.lq-review__item')).toHaveCount(5)
  await host.getByRole('button', { name: 'Otağı bağla' }).click()
  await host.getByRole('button', { name: 'Bəli, bağla' }).click()
  await expect(page.getByTestId('lq-join')).toBeVisible()
  await expect(s.getByTestId('lq-done')).toContainText('Müəllim otağı bağlayıb')
  expect(await s.evaluate(() => sessionStorage.getItem('mcc_quiz_room'))).toBeNull()
  expect(S.csrfMissing).toBe(0)
  await ctx.close()
})

test('Canlı kviz: girişsiz — giriş təklifi, səhv kod xətası, noindex', async ({ page, consoleProblems }) => {
  await page.goto('/live-quiz')
  await settle(page)
  await expect(page.getByTestId('lq-teacher').getByRole('link', { name: 'Daxil ol' })).toHaveAttribute('href', /login\?next=%2Flive-quiz/)
  await page.locator('#lq-code').fill('12')
  await page.getByRole('button', { name: 'Qoşul' }).click()
  await expect(page.getByTestId('lq-join').getByRole('alert')).toHaveText('Kod 6 rəqəmdən ibarətdir.')
  await page.locator('#lq-code').fill('999 999')
  await page.getByRole('button', { name: 'Qoşul' }).click()
  await expect(page.getByTestId('lq-join').getByRole('alert')).toContainText('açıq otaq yoxdur')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expectCleanConsole(consoleProblems)
})

test('Dostuna göndər: eyni suallar, geri göndərilən cavab yan-yana, server sorğusu yoxdur', async ({ page, browser }) => {
  const playAll = async (p, pick) => {
    for (let i = 0; i < 10; i++) {
      await p.locator('.quiz-option:not(:disabled)').nth(pick(i)).click()
      await p.locator('.quiz-next-btn').click()
    }
  }
  await page.goto('/quiz')
  await settle(page)
  await page.getByTestId('quiz-cat-names').click()
  await playAll(page, () => 0)
  await page.getByTestId('quiz-friend').getByRole('button', { name: 'Eyni sualları dostuna göndər' }).click()
  const link = await page.getByTestId('quiz-friend-link').inputValue()
  expect(link).toMatch(/\/quiz#f=1\.[0-9a-z]{70}$/)

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })
  const f = await ctx.newPage()
  await f.route((u) => u.pathname.startsWith('/api/'), (r) => r.fulfill({ status: 401, json: {} }))
  await f.goto(link)
  await expect(f.getByTestId('quiz-friend-intro')).toContainText('Dostunuz sizə 10 sual göndərib')
  await f.getByTestId('quiz-friend-intro').getByRole('button', { name: 'Başla' }).click()
  await playAll(f, () => 1)
  await expect(f.getByTestId('quiz-friend')).toContainText('yalnız siz bu keçidi göndərsəniz')
  await f.getByTestId('quiz-friend').getByRole('button').first().click()
  const reply = await f.getByTestId('quiz-friend-link').inputValue()
  expect(reply).toMatch(/#fr=1\.[0-9a-z]{70}\.1{10}$/)
  expect(await f.evaluate(() => localStorage.getItem('quiz_scores'))).toBeNull()   // rekorda yazılmır
  await ctx.close()

  await page.evaluate((h) => { window.location.hash = h }, new URL(reply).hash)
  const cmp = page.getByTestId('quiz-friend-compare')
  await expect(cmp.locator('.lq-review__item')).toHaveCount(10)
  await expect(cmp.locator('.lq-review__item').first().locator('dt')).toHaveText(['Siz', 'Dostunuz'])

  await page.evaluate(() => { window.location.hash = '#f=1.qirilmis' })
  await expect(page.getByTestId('quiz-friend-intro')).toContainText('Bu keçid natamamdır')
  await page.getByTestId('quiz-friend-intro').getByRole('button').click()
  await expect(page.getByTestId('quiz-cat-names')).toBeVisible()
  await expect(page).not.toHaveURL(/#f/)
})

test('Quranın 500 sözü: günün 5 sözü, məna mənbədən, siyahı', async ({ page, consoleProblems }) => {
  await page.route(/api\.quran\.com\/api\/v4\/verses\/by_key\//, (r) => r.fulfill({ json: { verse: { words: [
    ...Array.from({ length: 25 }, (_, i) => ({ position: i + 1, char_type_name: 'word', text_uthmani: `كلمة${i + 1}`, translation: { text: `gloss-${i + 1}` } })), { position: 26, char_type_name: 'end', text_uthmani: '١' }] } } }))
  await page.route(/api\.alquran\.cloud\/v1\/ayah\/\d+:\d+\/[a-z.]+$/, (r) => r.fulfill({ json: { data: { text: '[test tərcümə]' } } }))
  await page.goto('/quran-words')
  await settle(page)
  await expect(page.locator('h1')).toHaveText('Quranın ən çox işlənən 500 sözü')
  await expect(page.getByTestId('qw-plan')).toHaveText('Yeni söz: 5 · Təkrar: 0')
  await page.getByTestId('qw-start').click()
  const ses = page.getByTestId('qw-session')
  await expect(ses.getByTestId('qw-meaning')).toContainText('gloss-3')          // مِن — 2:19:3
  await expect(ses).toContainText('Azərbaycanca söz tərcüməsi hələ yoxdur')
  for (let i = 0; i < 5; i++) await ses.getByRole('button', { name: 'Davam et' }).click()
  await expect(ses.getByTestId('qw-meaning')).toHaveCount(0)                     // təkrarda məna gizlidir
  for (let i = 0; i < 5; i++) {
    await ses.getByRole('button', { name: 'Mənanı göstər' }).click()
    await ses.getByRole('button', { name: 'Bilirdim' }).click()
  }
  await expect(page.getByTestId('qw-done')).toContainText('Bu günlük bitdi.')
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('qw-done')).toBeVisible()
  const row = page.locator('.qw-row').nth(1)
  await row.click()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.qw-list').getByTestId('qw-meaning')).toContainText('gloss-2')
  expect(await noHorizontalScroll(page)).toBe(true)
  await expectCleanConsole(consoleProblems)
})

test('40 hədis: gündə bir hədis — başla, oxudum, geri al, buraxılan gün', async ({ page, consoleProblems }) => {
  await page.goto('/nawawi40')
  await settle(page)
  const plan = page.getByTestId('nw-plan')
  await plan.getByRole('button', { name: 'Gündə bir hədis oxu' }).click()
  await expect(plan).toContainText('Oxunub: 0 / 40')
  await page.locator('.nw-today__btn').click()
  await expect(page).toHaveURL(/#h-1$/)
  const mark = page.getByTestId('nw-plan-mark')
  await mark.click()
  await expect(mark).toHaveAttribute('aria-pressed', 'true')
  await mark.click()
  await expect(mark).toHaveText('Bugünkünü oxudum')
  await mark.click()
  await page.keyboard.press('Escape')
  await expect(plan).toContainText('Növbəti hədis sabah burada olacaq')
  await page.evaluate(() => localStorage.setItem('nawawi40_plan_v1', JSON.stringify({ start: '2026-01-01', done: { 1: '2026-01-01' } })))
  await page.reload()
  await settle(page)
  await expect(plan).toContainText('Qaldığınız hədisdən davam edin')
  await expect(page.locator('.nw-today__n')).toHaveText('№ 2')
  await plan.getByRole('button', { name: 'Oxuduqlarını təkrar et' }).click()
  await expect(page.getByTestId('hadith-memorize')).toBeVisible()
  await expectCleanConsole(consoleProblems)
})
