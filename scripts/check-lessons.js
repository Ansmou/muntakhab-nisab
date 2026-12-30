// Checks src/data/lessons.json and explains any mistake in plain words.
import fs from 'node:fs'

const file = new URL('../src/data/lessons.json', import.meta.url), problems = []
let data
try { data = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) {
  console.error(`lessons.json cannot be read. Usually a comma or a quote mark is missing.\n${e.message}`)
  process.exit(1)
}
const verses = JSON.parse(fs.readFileSync(new URL('../src/data/verses.json', import.meta.url), 'utf8'))
const all = [data.root, ...data.lessons], ids = all.map((l) => l.id), branchIds = data.branches.map((b) => b.id)
const say = (l, m) => problems.push(`${l.id || l.title || 'A lesson with no id'}: ${m}`)
const arabicOnly = /[\u0600-\u06ff]/
for (const l of all) {
  if (!/^[a-z0-9-]+$/.test(l.id || '')) say(l, 'id must be small letters, numbers and dashes, like "al-hujurat"')
  if (ids.indexOf(l.id) !== ids.lastIndexOf(l.id)) say(l, 'this id is used twice')
  for (const k of ['title', 'reference', 'nisabLesson', 'questionItAnswers', 'arabic', 'arabicReference', 'english', 'mapPath']) if (!l[k]?.trim?.()) say(l, `"${k}" is empty`)
  if (typeof l.urdu !== 'string') say(l, '"urdu" is missing. Leave it as "" for now')
  if (!/^\d+:\d+(-\d+)?$/.test(l.reference || '')) say(l, '"reference" must look like 49:1-18')
  if (l.arabic && !arabicOnly.test(l.arabic)) say(l, '"arabic" has no Arabic in it')
  if (!['open', 'current', 'completed'].includes(l.status)) say(l, '"status" must be open, current or completed')
  if (l !== data.root) {
    const b = data.branches.find((x) => x.id === l.branch)
    if (!b) say(l, `"branch" must be one of: ${branchIds.join(', ')}`)
    else if (l.mapPath !== `${data.root.title} > ${b.title} > ${l.title}`) say(l, `"mapPath" should be "${data.root.title} > ${b.title} > ${l.title}"`)
  }
  if (branchIds.includes(l.id)) say(l, 'this id belongs to a branch')
  if (l.opensNext && !ids.includes(l.opensNext)) say(l, `"opensNext" points to "${l.opensNext}", which does not exist`)
  if (l.opensNext === l.id) say(l, '"opensNext" points to itself')
  const list = (k, fields) => {
    if (!Array.isArray(l[k]) || !l[k].length) return say(l, `"${k}" needs at least one entry`)
    l[k].forEach((x, i) => fields.forEach((f) => { if (!x[f]?.trim?.()) say(l, `"${k}" number ${i + 1}: "${f}" is empty`) }))
  }
  list('keyTerms', ['arabic', 'word', 'meaning'])
  list('quranCrossRefs', ['reference', 'why'])
  const linked = (Array.isArray(l.quranCrossRefs) ? l.quranCrossRefs : []).map((r) => r.reference)
  l.quranCrossRefs?.forEach?.((r) => {
    if (linked.indexOf(r.reference) !== linked.lastIndexOf(r.reference)) say(l, `${r.reference} is listed twice in "quranCrossRefs"`)
    if (!verses[r.reference] && !(r.arabic?.trim?.() && r.english?.trim?.())) say(l, `${r.reference} is new to the app, so give it "arabic" and "english"`)
  })
  list('story', ['text'])
  l.story?.forEach?.((p, i) => {
    for (const x of (p.pillar || '').split(' ').filter(Boolean)) if (!branchIds.includes(x)) say(l, `story paragraph ${i + 1}: "pillar" must be made of ${branchIds.join(', ')}`)
    for (const m of String(p.text).matchAll(/\]\(([^)]*)\)/g)) if (!linked.includes(m[1])) say(l, `story paragraph ${i + 1} links to ${m[1]}, so add ${m[1]} to "quranCrossRefs"`)
  })
  list('hadith', ['text', 'source'])
  if (!l.explanation?.scholars?.length) say(l, '"explanation" needs at least one scholar')
  else l.explanation.scholars.forEach((s, i) => ['name', 'says', 'source'].forEach((f) => { if (!s[f]?.trim?.()) say(l, `scholar number ${i + 1}: "${f}" is empty`) }))
}
const p = data.preface || {}
for (const k of ['title', 'meaning', 'source']) if (!p[k]?.trim?.()) problems.push(`preface: "${k}" is empty`)
if (!p.parts?.length) problems.push('preface: "parts" needs at least one entry')
p.parts?.forEach?.((x, i) => ['heading', 'text'].forEach((f) => { if (!x[f]?.trim?.()) problems.push(`preface part ${i + 1}: "${f}" is empty`) }))
// the Next button follows "opensNext" from Al-Asr, so the lessons must form one unbroken path
const way = []
for (let l = data.root; l; l = all.find((x) => x.id === l.opensNext)) { if (way.includes(l)) { say(l, `the course goes round in a circle here. Check "opensNext" of ${way.at(-1).id}`); break } way.push(l) }
for (const l of all) if (!way.includes(l)) say(l, `the Next button never reaches this lesson. Put "${l.id}" in "opensNext" of the lesson before it`)
if (problems.length) { console.error(`${problems.length} thing(s) to fix in lessons.json:\n- ${problems.join('\n- ')}`); process.exit(1) }
console.log(`lessons.json is fine: Al-Asr and ${data.lessons.length} lessons.`)
