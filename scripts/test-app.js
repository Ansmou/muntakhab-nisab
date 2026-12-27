// Opens the built app in Chrome at phone and desktop size and uses it like a person would.
// Run: npm run build, then npm test. Pictures land in test-shots/.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const data = JSON.parse(fs.readFileSync(new URL('../src/data/lessons.json', import.meta.url), 'utf8'))
const url = new URL('../dist/index.html', import.meta.url).href
const shots = fileURLToPath(new URL('../test-shots/', import.meta.url))
fs.mkdirSync(shots, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const failures = []
const STEPS = ['Verse', 'Key words', 'Linked verses', 'Hadith', 'Meaning', 'Link back']

async function run(name, options, theme, body) {
  const context = await browser.newContext(options), page = await context.newPage()
  const ok = (cond, what) => { if (!cond) { failures.push(`${name}: ${what}`); console.log(`  FAIL ${name}: ${what}`) } }
  page.on('pageerror', (e) => ok(false, `page error: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') ok(false, `console: ${m.text()}`) })
  page.on('request', (r) => { if (/^https?:/.test(r.url())) ok(false, `asked the internet for ${r.url()}`) })
  await page.addInitScript((t) => { if (!localStorage.getItem('muntakhab-theme')) localStorage.setItem('muntakhab-theme', t) }, theme)
  const shot = (n) => page.screenshot({ path: `${shots}${name}-${n}.png` })
  try { await page.goto(url); await page.evaluate(() => document.fonts.ready); await body({ page, ok, shot }) } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')) }
  await context.close()
  console.log(`done ${name}`)
}
const panel = (page) => page.locator('.panel')
const star = (page, label) => page.locator(`svg [role=button][aria-label^="${label}"]`)
// nothing may spill out of the screen sideways, and nothing in a lesson may be cut off
const fits = (page) => page.evaluate(() => {
  const bad = []
  if (document.documentElement.scrollWidth > innerWidth) bad.push('page is wider than the screen')
  const b = document.querySelector('.panel-body')
  if (b && b.scrollWidth > b.clientWidth + 1) bad.push('lesson text is wider than its panel')
  for (const el of document.querySelectorAll('.panel button, .panel h2')) { const r = el.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) bad.push(`"${el.textContent}" is off screen`) }
  return bad.join('; ')
})
const labelsInside = (page) => page.evaluate(() => [...document.querySelectorAll('svg .star-label text, svg .star text')].filter((t) => { let o = 1; for (let n = t; n && n.style; n = n.parentElement) o *= +getComputedStyle(n).opacity; const r = t.getBoundingClientRect(); return o > 0.6 && ((r.left < 0 && r.right > 0) || (r.right > innerWidth && r.left < innerWidth) || (r.top < 0 && r.bottom > 0)) }).map((t) => t.textContent).join(', '))

const journey = (small) => async ({ page, ok, shot }) => {
  await page.waitForTimeout(2600)
  ok(await page.locator('svg [role=button]').count() === 5, 'opens with only Al-Asr and 4 branches')
  ok(!(await labelsInside(page)), `labels cut off at the start: ${await labelsInside(page)}`)
  await shot('1-home')
  await star(page, 'Faith').click()
  await page.waitForTimeout(700)
  const early = await page.locator('svg [aria-label*="not started"]').evaluateAll((els) => els.filter((e) => +getComputedStyle(e).opacity > 0.5).length)
  ok(early < 4, 'lessons open one at a time')
  await page.waitForTimeout(2600)
  ok(!(await labelsInside(page)), `labels cut off in the branch: ${await labelsInside(page)}`)
  await shot('2-branch')
  await star(page, 'An-Nur').click()
  await page.waitForTimeout(2300)
  ok(await panel(page).isVisible(), 'lesson panel opens')
  ok((await page.locator('nav').innerText()).replace(/\s+/g, ' ').trim() === 'Al-Asr Faith An-Nur', 'breadcrumb shows the path')
  ok(!(await labelsInside(page)), `labels cut off in the lesson: ${await labelsInside(page)}`)
  await shot('3-verse')
  for (const [i, s] of STEPS.slice(1).entries()) {
    await page.locator('.panel-foot > button').click()
    await page.waitForTimeout(s === 'Key words' ? 1500 : 800)
    ok((await page.locator('nav').innerText()).trim().endsWith(s), `breadcrumb reaches ${s}`)
    const f = await fits(page); ok(!f, `${s}: ${f}`)
    await shot(`${4 + i}-${s.toLowerCase().replace(' ', '-')}`)
  }
  await page.locator('.panel-foot > button').click()
  await page.waitForTimeout(2300); await shot('9-light')
  await page.waitForTimeout(3000); await shot('10-arrived')
  ok(await page.getByText('An-Nur now lights the way home').isVisible(), 'finishing lights the way home')
  await page.getByRole('button', { name: 'Back to Al-Asr', exact: true }).click()
  await page.waitForTimeout(2000)
  ok(await page.getByText(`1 of ${data.lessons.length} lessons finished`).isVisible(), 'home counts the finished lesson')
  await shot('11-home-lit')
  ok(await page.locator('svg > g > g > path').count() === 4, 'only the four branch lines are left at home')
  await page.reload(); await page.waitForTimeout(1500)
  await star(page, 'Faith').click(); await page.waitForTimeout(1800)
  ok(await star(page, 'An-Nur, 24:35-40, finished').count() === 1, 'progress is still there after reopening')
  // Back button closes a lesson
  await star(page, 'Al-Fatiha').click(); await page.waitForTimeout(900)
  await page.goBack(); await panel(page).waitFor({ state: 'hidden', timeout: 4000 }).catch(() => {})
  ok(!(await panel(page).isVisible()), 'Back closes the lesson'); ok(page.url().endsWith('#/iman'), 'Back returns to the branch')
  // un-finish
  await star(page, 'An-Nur').click(); await page.waitForTimeout(900)
  await page.locator('.panel-foot button[aria-label="Link back"]').click(); await page.waitForTimeout(600)
  await page.getByText('Mark as not finished').click(); await page.waitForTimeout(400)
  ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('muntakhab-progress-v1')).completed['an-nur'])), 'a lesson can be marked not finished')
  await page.getByRole('button', { name: 'Close lesson' }).click()
  await page.getByRole('button', { name: 'Zoom out, back to Al-Asr' }).click(); await page.waitForTimeout(1500)
  ok(await page.locator('svg [role=button]').count() === 5, 'zoom out folds everything back to Al-Asr')
  // search and filter
  await page.getByRole('button', { name: 'Find a lesson' }).click()
  await page.getByRole('searchbox').fill('light'); await page.waitForTimeout(400)
  ok(await page.getByRole('dialog').getByText('An-Nur').isVisible(), 'search finds An-Nur by "light"')
  await page.getByRole('searchbox').fill('الصبر'); await page.waitForTimeout(200)
  ok(await page.getByRole('dialog').locator('li button').count() > 0, 'search works in plain Arabic')
  await page.getByRole('searchbox').fill('')
  await page.getByRole('dialog').getByRole('button', { name: 'Good deeds' }).click(); await page.waitForTimeout(300)
  ok(await page.getByRole('dialog').locator('li button').count() === data.lessons.filter((l) => l.branch === 'amal').length, 'filter shows one branch')
  await shot('12-search')
  await page.getByRole('dialog').getByText('Luqman').first().click(); await page.waitForTimeout(2200)
  ok(page.url().includes('#/amal/luqman'), 'a result opens its lesson')
  await page.keyboard.press('Escape'); await page.waitForTimeout(1200)
  // drag moves the map without opening anything
  const before = await page.locator('svg > g').first().getAttribute('transform'), x = small ? 195 : 700, y = small ? 700 : 750
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y - 80, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200)
  ok(before !== await page.locator('svg > g').first().getAttribute('transform'), 'the map can be dragged')
  const theme = await page.evaluate(() => document.documentElement.dataset.theme)
  await page.getByRole('button', { name: /Use the/ }).click()
  ok(theme !== await page.evaluate(() => document.documentElement.dataset.theme), 'theme switches')
}

// every step of every lesson, checking that nothing spills out
const everyLesson = (list) => async ({ page, ok, shot }) => {
  for (const l of list) for (const s of ['verse', 'words', 'links', 'hadith', 'meaning', 'asr']) {
    await page.evaluate(([l, s]) => { location.hash = l.branch ? `#/${l.branch}/${l.id}/${s}` : `#/${l.id}/${s}` }, [l, s])
    const title = { verse: l.questionItAnswers, words: 'Key words', links: 'opens the Qur', hadith: 'From the Prophet', meaning: 'What it means', asr: l.id === data.root.id ? 'The centre' : 'Back to Al-Asr' }[s]
    await page.waitForFunction((t) => { const h = document.querySelectorAll('.panel h2'); return h.length === 1 && h[0].textContent.includes(t) }, title, { timeout: 8000 })
    await page.waitForTimeout(330)
    const f = await fits(page); ok(!f, `${l.id} ${s}: ${f}`)
    ok(await page.locator('.panel h2').count() === 1, `${l.id} ${s}: one heading`)
    const tabs = page.locator('.panel [role=tab]')
    for (let i = 1; i < await tabs.count(); i++) { await tabs.nth(i).click(); await page.waitForTimeout(300); const g = await fits(page); ok(!g, `${l.id} ${s} tab ${i}: ${g}`) }
    const scroll = await page.locator('.panel-body').evaluate((b) => b.scrollHeight - b.clientHeight)
    if (scroll > 4) console.log(`  note: ${l.id} ${s} scrolls ${scroll}px`)
    if (s === 'verse') { await page.waitForTimeout(900); await shot(l.id) }
  }
}
const keyboard = async ({ page, ok }) => {
  await page.waitForTimeout(400)
  await star(page, 'Truth').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1000)
  await star(page, 'Fussilat').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(900)
  ok(await panel(page).isVisible(), 'works with a keyboard, with motion turned off')
  ok(await page.evaluate(() => document.activeElement?.tagName === 'H2'), 'focus moves into the lesson')
  for (let i = 0; i < 6; i++) { await page.locator('.panel-foot > button').click(); await page.waitForTimeout(350) }
  ok(await page.getByText('Fussilat now lights the way home').isVisible(), 'finishing works with motion turned off')
  await page.evaluate(() => { location.hash = '#/al-asr/asr' }); await page.waitForTimeout(700)
  await page.locator('.panel-foot > button').click(); await page.waitForTimeout(500)
  ok(await page.getByText('The centre is lit').isVisible(), 'Al-Asr itself can be finished')
}

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const all = [data.root, ...data.lessons], half = Math.ceil(all.length / 2)
await Promise.all([
  run('phone-dark', phone, 'night', journey(true)),
  run('desktop-light', { viewport: { width: 1440, height: 900 } }, 'day', journey(false)),
  run('lessons-a', { ...phone, viewport: { width: 360, height: 640 } }, 'day', everyLesson(all.slice(0, half))),
  run('lessons-b', { ...phone, viewport: { width: 360, height: 640 } }, 'night', everyLesson(all.slice(half))),
  run('keyboard', { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }, 'night', keyboard),
])
await browser.close()
console.log(failures.length ? `${failures.length} failed` : 'All checks passed.')
process.exit(failures.length ? 1 : 0)
