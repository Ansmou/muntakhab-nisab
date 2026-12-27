// Reads the one data file. Nothing here needs to change when a lesson is added.
import data from '../data/lessons.json'

export const root = data.root
export const branches = data.branches
export const lessons = data.lessons
export const lessonsIn = (branchId) => lessons.filter((l) => l.branch === branchId)
export const branchById = (id) => branches.find((b) => b.id === id)
export const lessonById = (id) => (id === root.id ? root : lessons.find((l) => l.id === id))

export const STEPS = [
  { id: 'verse', label: 'Verse', next: 'the verse' },
  { id: 'words', label: 'Key words', next: 'key words' },
  { id: 'links', label: 'Linked verses', next: 'linked verses' },
  { id: 'hadith', label: 'Hadith', next: 'hadith' },
  { id: 'meaning', label: 'Meaning', next: 'meaning' },
  { id: 'asr', label: 'Link back', next: 'link back' },
]
