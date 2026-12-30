// Reads the data files. Nothing here needs to change when a lesson is added.
import data from '../data/lessons.json'
import verses from '../data/verses.json'
import surahs from '../data/surahs.json'

// A linked verse can carry its own words, or just its number when verses.json already has it.
const filled = (l) => ({ ...l, quranCrossRefs: l.quranCrossRefs.map((r) => ({ ...verses[r.reference], ...r })) })

export const root = filled(data.root)
export const preface = data.preface
export const branches = data.branches
export const lessons = data.lessons.map(filled)
export const lessonsIn = (branchId) => lessons.filter((l) => l.branch === branchId)
export const branchById = (id) => branches.find((b) => b.id === id)
export const lessonById = (id) => (id === root.id ? root : lessons.find((l) => l.id === id))

/** The course as one path: start at Al-Asr and follow each "opensNext". Lessons nobody points to come at the end. */
export const path = (() => {
  const way = []
  for (let l = root; l && !way.includes(l); l = l.opensNext && lessonById(l.opensNext)) way.push(l)
  return [...way, ...lessons.filter((l) => !way.includes(l))]
})()
export const placeOf = (id) => path.findIndex((l) => l.id === id) + 1
export const after = (id) => path[placeOf(id)]
export const before = (id) => path[placeOf(id) - 2]

export const verseIn = (lesson, ref) => lesson.quranCrossRefs.find((r) => r.reference === ref)
export const nameOf = (ref) => `${surahs[ref.split(':')[0] - 1]} ${ref}`
export const readOnline = (ref) => `https://quran.com/${ref.replace(':', '/')}`

/** Story text holds linked verses as [words](3:92). Returns plain strings and { words, ref } pieces. */
export const pieces = (text) => {
  const out = [], find = /\[([^\]]+)\]\((\d+:\d+(?:-\d+)?)\)/g
  let at = 0
  for (const m of text.matchAll(find)) { out.push(text.slice(at, m.index), { words: m[1], ref: m[2] }); at = m.index + m[0].length }
  return [...out, text.slice(at)].filter(Boolean)
}
export const plainStory = (l) => l.story.map((p) => pieces(p.text).map((x) => x.words ?? x).join('')).join(' ')

// The story is the lesson. The rest are for looking closer.
export const STEPS = [
  { id: 'story', label: 'The story' },
  { id: 'words', label: 'Key words' },
  { id: 'links', label: 'Every verse' },
  { id: 'hadith', label: 'Hadith' },
  { id: 'meaning', label: 'The scholars' },
]
