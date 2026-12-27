// Checks src/data/lessons.json and explains any mistake in plain words.
import fs from 'node:fs'

const file = new URL('../src/data/lessons.json', import.meta.url), problems = []
let data
try { data = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) {
  console.error(`lessons.json cannot be read. Usually a comma or a quote mark is missing.\n${e.message}`)
  process.exit(1)
}
const all = [data.root, ...data.lessons], ids = all.map((l) => l.id), branchIds = data.branches.map((b) => b.id)
const say = (l, m) => problems.push(`${l.id || l.title || 'A lesson with no id'}: ${m}`)
const arabicOnly = /[\u0600-\u06ff]/
for (const l of all) {
  if (!/^[a-z0-9-]+$/.test(l.id || '')) say(l, 'id must be small letters, numbers and dashes, like "al-hujurat"')
  if (ids.indexOf(l.id) !== ids.lastIndexOf(l.id)) say(l, 'this id is used twice')
  for (const k of ['title', 'reference', 'nisabLesson', 'questionItAnswers', 'arabic', 'arabicReference', 'english', 'linkBack', 'mapPath']) if (!l[k]?.trim?.()) say(l, `"${k}" is empty`)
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
  list('quranCrossRefs', ['reference', 'arabic', 'english', 'why'])
  list('hadith', ['text', 'source'])
  if (!l.explanation?.summary?.trim?.()) say(l, '"explanation" needs a "summary"')
  if (!l.explanation?.scholars?.length) say(l, '"explanation" needs at least one scholar')
  else l.explanation.scholars.forEach((s, i) => ['name', 'says', 'source'].forEach((f) => { if (!s[f]?.trim?.()) say(l, `scholar number ${i + 1}: "${f}" is empty`) }))
}
if (problems.length) { console.error(`${problems.length} thing(s) to fix in lessons.json:\n- ${problems.join('\n- ')}`); process.exit(1) }
console.log(`lessons.json is fine: Al-Asr and ${data.lessons.length} lessons.`)
