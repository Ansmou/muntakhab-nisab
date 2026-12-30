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
const all = [data.root, ...data.lessons], ORDER = []
for (let l = data.root; l; l = all.find((x) => x.id === l.opensNext)) ORDER.push(l.id)
const STEPS = ['Key words', 'Every verse', 'Hadith', 'The scholars']

async function run(name, options, theme, body, { first = false } = {}) {
  if (process.argv[2] && !new RegExp(process.argv[2]).test(name)) return // e.g. node scripts/test-app.js walk
  const context = await browser.newContext(options), page = await context.newPage()
  const ok = (cond, what) => { if (!cond) { failures.push(`${name}: ${what}`); console.log(`  FAIL ${name}: ${what}`) } }
  page.on('pageerror', (e) => ok(false, `page error: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') ok(false, `console: ${m.text()}`) })
  page.on('request', (r) => { if (/^https?:/.test(r.url())) ok(false, `asked the internet for ${r.url()}`) })
  await page.addInitScript((t) => { if (!localStorage.getItem('muntakhab-theme')) localStorage.setItem('muntakhab-theme', t) }, theme)
  if (!first) await page.addInitScript(() => localStorage.setItem('muntakhab-opening-seen', '1'))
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

const next = (page) => page.locator('.panel-foot .big')
// click Next to the end of the open story. Returns the paragraphs that were never fully on screen.
const readOn = async (page) => {
  const seen = new Set(), look = async () => (await page.evaluate(() => { const b = document.querySelector('.panel-body').getBoundingClientRect(); return [...document.querySelectorAll('.panel [data-pillar]')].map((p, i) => { const r = p.getBoundingClientRect(); return [i, r.top - b.top, r.bottom - b.top, b.height] }) }))
  const lines = {}
  for (let n = 0; n < 40; n++) {
    for (const [i, top, bottom, h] of await look()) { // which part of each paragraph is in view
      const from = Math.max(0, -top), to = Math.min(bottom - top, h - top)
      if (to > from) { const part = (lines[i] ??= []); part.push([from, to]); part.sort((a, b) => a[0] - b[0]); let at = 0; for (const [f, t] of part) if (f <= at + 1) at = Math.max(at, t); if (at >= bottom - top - 2) seen.add(i) }
    }
    if ((await next(page).innerText()) !== 'Next') break
    await next(page).click(); await page.waitForTimeout(650)
  }
  return (await look()).map((x) => x[0]).filter((i) => !seen.has(i))
}
// read the preface with Next. Every part of it must have been fully on screen before the opening starts.
const readPreface = async (page, ok) => {
  const seen = new Set(), n = await page.locator('.preface [data-part]').count()
  for (let i = 0; i < 8 && page.url().endsWith('#/about'); i++) {
    for (const x of await page.evaluate(() => { const b = document.querySelector('.preface-body').getBoundingClientRect(); return [...document.querySelectorAll('.preface [data-part]')].flatMap((p, i) => { const r = p.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 ? [i] : [] }) })) seen.add(x)
    await page.locator('.preface .big').click(); await page.waitForTimeout(700)
  }
  await page.locator('.preface').waitFor({ state: 'detached', timeout: 5000 })
  ok(page.url().endsWith('#/begin/1'), 'the preface leads into the opening')
  ok(n === data.preface.parts.length + 1 && seen.size === n, `Next skipped part of the preface: saw ${[...seen]} of ${n}`)
}
// the whole course with nothing but the Next button
const walk = async ({ page, ok, shot }) => {
  await page.waitForTimeout(1200); await readPreface(page, ok)
  for (let i = 0; i < 6; i++) { await page.getByRole('button', { name: 'Next', exact: true }).click(); await page.waitForTimeout(150) }
  await page.getByRole('button', { name: 'Next: the story' }).click(); await page.waitForTimeout(900)
  for (const [i, id] of ORDER.entries()) {
    const l = all.find((x) => x.id === id)
    ok(page.url().includes(id), `lesson ${i + 1} should be ${id}, but it is ${page.url().split('#')[1]}`)
    ok((await page.locator('.panel-foot').innerText()).includes(`${i + 1} of ${ORDER.length}`), `${id} shows its place in the course`)
    const missed = await readOn(page); ok(!missed.length, `${id}: Next skipped part of paragraph ${missed.map((x) => x + 1)}`)
    const after = all.find((x) => x.id === ORDER[i + 1])
    ok((await next(page).innerText()) === (after ? `Next: ${after.title}` : 'Finish the course'), `${id}: Next names what follows, not "${await next(page).innerText()}"`)
    if (i === 1) await shot('end-of-story')
    await next(page).click(); await page.waitForTimeout(500)
    if (after) { if (i === 1) { await page.waitForTimeout(700); await shot('between') } await page.locator('[role=status] .big').click(); await page.waitForTimeout(900) }
    ok(await page.evaluate((id) => id in JSON.parse(localStorage.getItem('muntakhab-progress-v1')).completed, id), `${l.id} is saved as finished`)
  }
  await page.waitForTimeout(4200); await shot('the-end')
  ok(await page.getByText('You have walked the whole path').isVisible(), 'the course has an ending')
  await page.locator('[role=status] .big').click(); await page.waitForTimeout(1800); await shot('all-done')
  ok(await page.getByText('You have finished every lesson').isVisible(), 'home shows that everything is finished')
}
const carryOn = async ({ page, ok, shot }) => {
  await page.waitForTimeout(2300); await shot('home')
  await page.getByRole('button', { name: 'Start the course' }).click(); await page.waitForTimeout(700); ok(page.url().endsWith('#/about'), 'Start the course begins with the preface')
  await page.evaluate(() => { location.hash = '#/amal/luqman' }); await page.waitForTimeout(900)
  await page.reload(); await page.evaluate(() => { location.hash = '#/' }); await page.waitForTimeout(1600)
  await page.getByRole('button', { name: 'Carry on: Luqman' }).click(); await page.waitForTimeout(900); ok(page.url().includes('luqman'), 'Carry on returns to the lesson that was open')
  await page.locator('.panel-foot button').first().click(); await page.waitForTimeout(900); ok(page.url().includes('ayat-al-birr'), 'the back arrow goes to the lesson before')
  for (const b of data.branches) {
    await page.evaluate((b) => { location.hash = `#/${b}` }, b.id); await page.waitForTimeout(2600)
    const clash = await page.evaluate(() => { const a = document.querySelector('.carry-on').getBoundingClientRect(); return [document.querySelector('.home-button'), ...document.querySelectorAll('.star-label text')].filter((x) => { const r = x.getBoundingClientRect(); return r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top }).map((x) => x.textContent).join(', ') })
    ok(!clash, `${b.id}: Carry on covers ${clash}`); await shot(`branch-${b.id}`)
  }
}

const startOver = async ({ page, ok, shot }) => {
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('muntakhab-progress-v1')))
  await page.waitForTimeout(1200)
  ok(!(await page.getByRole('button', { name: 'Start over' }).count()), 'nothing to clear on a fresh start')
  await page.getByRole('button', { name: 'About this course' }).click(); await page.waitForTimeout(900)
  ok(await page.getByText('Who put it together').isVisible(), 'the preface can be read again from home'); await shot('preface')
  const wide = await page.evaluate(() => { const b = document.querySelector('.preface-body'); return b.scrollWidth > b.clientWidth + 1 }); ok(!wide, 'the preface is wider than its page')
  await page.getByRole('button', { name: 'Open the map' }).click(); await page.waitForTimeout(700)
  await page.evaluate((ids) => { localStorage.setItem('muntakhab-progress-v1', JSON.stringify({ completed: Object.fromEntries(ids.map((i) => [i, 'x'])), current: null })) }, ORDER.slice(0, 3))
  await page.reload(); await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Start over' }).click(); await page.waitForTimeout(300); await shot('asking')
  ok(await page.getByText('Clear your 3 finished lessons').isVisible(), 'it asks first and says what will be lost')
  await page.getByRole('button', { name: 'Keep my place' }).click(); ok(Object.keys((await saved()).completed).length === 3, 'keeping changes nothing')
  await page.getByRole('button', { name: 'Start over' }).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  ok(await page.getByText(`3 of ${all.length} lessons finished`).isVisible() && Object.keys((await saved()).completed).length === 3, 'Escape keeps the progress too')
  const theme = await page.evaluate(() => localStorage.getItem('muntakhab-theme'))
  await page.getByRole('button', { name: 'Start over' }).click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Start over' }).click(); await page.waitForTimeout(900)
  const s = await saved(); ok(!Object.keys(s.completed).length && !s.current, 'all progress is cleared'); ok(page.url().endsWith('#/about'), 'and the course begins again at the preface')
  ok(theme === await page.evaluate(() => localStorage.getItem('muntakhab-theme')), 'the theme is kept')
  await page.reload(); await page.evaluate(() => { location.hash = '#/' }); await page.waitForTimeout(1600)
  ok(await page.getByRole('button', { name: 'Start the course' }).isVisible(), 'still cleared after reopening')
}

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
  await shot('3-story')
  // read the story: a linked verse opens in place, the four words light up, the panel makes room
  const tall = (await panel(page).boundingBox()).height
  await page.locator('.ref').first().scrollIntoViewIfNeeded(); await page.locator('.ref').first().click(); await page.waitForTimeout(1100)
  ok(await page.locator('.panel [data-open]').count() === 1, 'a linked verse opens inside the story')
  ok(await page.locator('.thread.on').count() > 0, 'the word of Al-Asr being read about is lit')
  if (small) ok((await panel(page).boundingBox()).height > tall + 100, 'the story gets more room while reading')
  await shot('4-reading')
  await page.locator('.ref').first().click(); await page.waitForTimeout(600)
  ok(await page.locator('.panel [data-open]').count() === 0, 'and closes again')
  for (const [i, s] of STEPS.entries()) {
    await page.locator('.panel li button').filter({ hasText: s }).first().click(); await page.waitForTimeout(800)
    ok((await page.locator('nav').innerText()).trim().endsWith(s), `breadcrumb reaches ${s}`)
    const f = await fits(page); ok(!f, `${s}: ${f}`)
    await shot(`${5 + i}-${s.toLowerCase().replace(' ', '-')}`)
    await page.getByRole('button', { name: 'Back to the story' }).click(); await page.waitForTimeout(700)
  }
  ok(await page.locator('.panel-body').evaluate((b) => b.scrollTop) > 100, 'the story opens again where it was left')
  await readOn(page); await next(page).click()
  await page.waitForTimeout(2300); await shot('9-light')
  await page.waitForTimeout(3000); await shot('10-arrived')
  ok(await page.getByText('An-Nur now lights the way home').isVisible(), 'finishing lights the way home')
  await page.getByRole('button', { name: 'Back to Al-Asr', exact: true }).click()
  await page.waitForTimeout(2000)
  ok(await page.getByText(`1 of ${all.length} lessons finished`).isVisible(), 'home counts the finished lesson')
  await shot('11-home-lit')
  await page.waitForFunction(() => document.querySelectorAll('svg > g > g > path').length === 4, null, { timeout: 5000 }).catch(() => {})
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
  await page.getByText('Mark as not finished').click(); await page.waitForTimeout(400)
  ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('muntakhab-progress-v1')).completed['an-nur'])), 'a lesson can be marked not finished')
  await page.getByRole('button', { name: 'Close lesson' }).click()
  await page.getByRole('button', { name: 'Zoom out, back to Al-Asr' }).click(); await page.waitForTimeout(1500)
  ok(await page.locator('svg [role=button]').count() === 5, 'zoom out folds everything back to Al-Asr')
  // search and filter
  await page.getByRole('button', { name: 'Find a lesson' }).click()
  await page.getByRole('searchbox').fill('olive tree'); await page.waitForTimeout(400)
  ok(await page.getByRole('dialog').getByText('An-Nur').isVisible(), 'search finds An-Nur by "olive tree"')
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
  for (const l of list) for (const s of ['story', 'words', 'links', 'hadith', 'meaning']) {
    await page.evaluate(([l, s]) => { location.hash = l.branch ? `#/${l.branch}/${l.id}/${s}` : `#/${l.id}/${s}` }, [l, s])
    const title = { story: l.questionItAnswers, words: 'Key words', links: 'Every verse', hadith: 'From the Prophet', meaning: 'What the scholars' }[s]
    await page.waitForFunction((t) => { const h = document.querySelectorAll('.panel h2'); return h.length === 1 && h[0].textContent.includes(t) }, title, { timeout: 8000 })
    await page.waitForTimeout(330)
    const f = await fits(page); ok(!f, `${l.id} ${s}: ${f}`)
    if (s === 'story') { await page.waitForTimeout(900); await shot(l.id) }
    // open every linked verse: each must show its Arabic and its meaning, and nothing may spill out
    const open = page.locator(s === 'story' ? '.ref' : s === 'links' ? '.panel li button' : '.none'), n = await open.count()
    if (s === 'links') ok(n === l.quranCrossRefs.length, `${l.id}: ${n} verses listed, expected ${l.quranCrossRefs.length}`)
    const bad = await open.evaluateAll(async (all) => {
      const out = []
      for (const el of all) {
        el.click(); await new Promise((r) => setTimeout(r, 30))
        const box = [...document.querySelectorAll('.panel [data-open]')].at(-1)
        if (el.getAttribute('aria-expanded') !== 'true' || !box) out.push(`${el.textContent} does not open`)
        else if (!box.querySelector('.verse')?.textContent.trim() || !box.querySelector('.meaning')?.textContent.trim()) out.push(`${el.textContent} is empty`)
        if (document.querySelector('.panel-body').scrollWidth > document.querySelector('.panel-body').clientWidth + 1) out.push(`${el.textContent} spills out`)
        el.click(); await new Promise((r) => setTimeout(r, 10))
      }
      return out
    })
    ok(!bad.length, `${l.id} ${s}: ${bad.join('; ')}`)
  }
}
const opening = async ({ page, ok, shot }) => {
  await page.waitForTimeout(1500); await shot('preface')
  ok(page.url().endsWith('#/about'), 'the first visit starts with the preface')
  await readPreface(page, ok)
  const stars = () => page.locator('svg [aria-label*="lesson"][aria-expanded]').count(), want = [0, 0, 1, 2, 3, 4, 4]
  for (const [i, n] of want.entries()) {
    await page.waitForTimeout(1300)
    ok(await stars() === n, `opening ${i + 1}: ${await stars()} branches, expected ${n}`)
    ok(!(await labelsInside(page)), `opening ${i + 1}: labels cut off: ${await labelsInside(page)}`)
    // the words may not run into the map above them, nor off the screen
    const clash = await page.evaluate(() => { const o = document.querySelector('.opening').getBoundingClientRect(), low = Math.max(0, ...[...document.querySelectorAll('.star-label')].map((x) => x.getBoundingClientRect()).filter((r) => r.right > innerWidth / 2 - 150 && r.left < innerWidth / 2 + 150).map((r) => r.bottom)); return o.bottom > innerHeight + 1 || low > o.top + 6 ? `text starts at ${o.top}, map ends at ${low}` : '' })
    ok(!clash, `opening ${i + 1}: ${clash}`)
    await shot(`beat-${i + 1}`)
    await page.getByRole('button', { name: i < 6 ? 'Next' : 'Open the map', exact: true }).click()
  }
  await page.waitForTimeout(1200); ok(await page.getByRole('button', { name: 'Start the course' }).isVisible(), 'the opening can end at the map')
  await page.reload(); await page.waitForTimeout(700); ok(!page.url().includes('begin'), 'it does not play again by itself')
  await page.evaluate(() => { location.hash = '#/al-asr' }); await page.waitForTimeout(1000)
  await page.getByRole('button', { name: 'Watch the map grow' }).click(); await page.waitForTimeout(500)
  ok(page.url().endsWith('#/begin/1'), 'it can be watched again from Al-Asr')
}
const keyboard = async ({ page, ok }) => {
  await page.waitForTimeout(400)
  await star(page, 'Truth').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1000)
  await star(page, 'Fussilat').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(900)
  ok(await panel(page).isVisible(), 'works with a keyboard, with motion turned off')
  ok(await page.evaluate(() => document.activeElement?.tagName === 'H2'), 'focus moves into the lesson')
  await page.locator('.ref').first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400)
  ok(await page.locator('.panel [data-open]').count() === 1, 'a linked verse opens with the keyboard')
  for (let i = 0; i < 30 && (await next(page).innerText()) === 'Next'; i++) { await next(page).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200) }
  await next(page).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500)
  await page.getByText('Fussilat now lights the way home').waitFor({ timeout: 5000 }).catch(() => {})
  ok(await page.getByText('Fussilat now lights the way home').isVisible(), 'finishing works with motion turned off')
  await page.evaluate(() => { location.hash = '#/al-asr' }); await page.waitForTimeout(700)
  await readOn(page); await next(page).click(); await page.waitForTimeout(500)
  ok(await page.getByText('The centre is lit').isVisible(), 'Al-Asr itself can be finished')
}

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const half = Math.ceil(all.length / 2)
await Promise.all([
  run('phone-dark', phone, 'night', journey(true)),
  run('desktop-light', { viewport: { width: 1440, height: 900 } }, 'day', journey(false)),
  run('lessons-a', { ...phone, viewport: { width: 360, height: 640 } }, 'day', everyLesson(all.slice(0, half))),
  run('lessons-b', { ...phone, viewport: { width: 360, height: 640 } }, 'night', everyLesson(all.slice(half))),
  run('opening-phone', { ...phone, viewport: { width: 360, height: 640 } }, 'night', opening, { first: true }),
  run('opening-desktop', { viewport: { width: 1280, height: 720 } }, 'day', opening, { first: true }),
  run('walk-phone', { ...phone, viewport: { width: 360, height: 640 } }, 'night', walk, { first: true }),
  run('walk-desktop', { viewport: { width: 1280, height: 720 } }, 'day', walk, { first: true }),
  run('carry-on', { ...phone, viewport: { width: 360, height: 640 } }, 'day', carryOn),
  run('start-over-phone', { ...phone, viewport: { width: 360, height: 640 } }, 'day', startOver),
  run('start-over-desktop', { viewport: { width: 1280, height: 720 } }, 'night', startOver),
  run('keyboard', { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }, 'night', keyboard),
])
await browser.close()
console.log(failures.length ? `${failures.length} failed` : 'All checks passed.')
process.exit(failures.length ? 1 : 0)
