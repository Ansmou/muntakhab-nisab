// Progress is kept on this device only. All saving goes through this file,
// so syncing between devices can be added here later.
import { useCallback, useState } from 'react'
import { lessonById } from './lessons.js'

const KEY = 'muntakhab-progress-v1'

function load() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (p && typeof p.completed === 'object' && p.completed) return { completed: p.completed, current: p.current ?? null }
  } catch { /* unreadable or blocked: start fresh */ }
  return { completed: {}, current: null }
}

export function useProgress() {
  const [progress, setProgress] = useState(load)
  const update = useCallback((change) => {
    setProgress((old) => {
      const next = change(old)
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode: keep going without saving */ }
      return next
    })
  }, [])

  const statusOf = (id) => {
    if (progress.completed[id]) return 'completed'
    if (progress.current === id) return 'current'
    return lessonById(id)?.status ?? 'open'
  }
  return {
    statusOf,
    current: progress.current,
    isDone: (id) => statusOf(id) === 'completed',
    start: useCallback((id) => update((p) => (p.current === id ? p : { ...p, current: id })), [update]),
    complete: useCallback((id) => update((p) => ({
      completed: { ...p.completed, [id]: new Date().toISOString() },
      current: p.current === id ? null : p.current,
    })), [update]),
    reset: useCallback(() => update(() => ({ completed: {}, current: null })), [update]),
    reopen: useCallback((id) => update((p) => {
      const completed = { ...p.completed }
      delete completed[id]
      return { completed, current: id }
    }), [update]),
  }
}
