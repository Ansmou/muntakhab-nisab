// Where you are lives in the address (#/iman/an-nur/words), so the phone's
// Back button closes a lesson instead of leaving the app.
import { useEffect, useState } from 'react'
import { STEPS, branchById, lessonById, root } from './lessons.js'

const HOME = { view: 'home', branch: null, lesson: null, step: null }
export const beats = root.opening.length

export function parse(hash) {
  const [a, b, c] = hash.replace(/^#\/?/, '').split('/')
  const step = (s) => (STEPS.some((x) => x.id === s) ? s : 'story')
  if (a === 'about') return { ...HOME, view: 'opening', beat: 0 } // the preface, before the first words
  if (a === 'begin') return { ...HOME, view: 'opening', beat: Math.min(beats, Math.max(1, parseInt(b) || 1)) }
  if (a === root.id) return { view: 'lesson', branch: null, lesson: root.id, step: step(b) }
  if (!branchById(a)) return HOME
  const lesson = b && lessonById(b)
  if (!lesson || lesson.branch !== a) return { view: 'branch', branch: a, lesson: null, step: null }
  return { view: 'lesson', branch: a, lesson: b, step: step(c) }
}

export const homePath = () => '#/'
export const openingPath = (beat = 1) => (beat ? `#/begin/${beat}` : '#/about')
export const branchPath = (id) => `#/${id}`
export const lessonPath = (id, step = 'story') => {
  const l = lessonById(id)
  return l.id === root.id ? `#/${root.id}/${step}` : `#/${l.branch}/${id}/${step}`
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(location.hash))
  useEffect(() => {
    const read = () => setRoute(parse(location.hash))
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])
  const go = (path, { replace = false } = {}) => {
    if (location.hash === path || (path === '#/' && !location.hash)) return
    if (replace) {
      history.replaceState(null, '', path)
      setRoute(parse(path))
    } else location.hash = path
  }
  return [route, go]
}
