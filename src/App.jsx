import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { STEPS, after, before, branchById, branches, lessonById, path, root } from './lib/lessons.js'
import { branchPath, homePath, lessonPath, openingPath, useRoute } from './lib/route.js'
import { useProgress } from './lib/progress.js'
import { buildLayout } from './lib/layout.js'
import { Rosette } from './map/shapes.jsx'
import StarMap from './map/StarMap.jsx'
import LessonPanel from './panel/LessonPanel.jsx'
import Search from './ui/Search.jsx'
import Bar from './ui/Bar.jsx'
import Opening from './ui/Opening.jsx'
import Preface from './ui/Preface.jsx'
import HomeFoot from './ui/HomeFoot.jsx'

const SEEN = 'muntakhab-opening-seen'
const seenOpening = () => { try { return !!localStorage.getItem(SEEN) } catch { return true } }

function useSize() {
  const read = () => ({ w: innerWidth, h: innerHeight })
  const [size, set] = useState(read)
  useEffect(() => {
    const on = () => set(read())
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  return size
}

export default function App() {
  const [route, go] = useRoute()
  const progress = useProgress()
  const size = useSize()
  const wide = size.w >= 820 && size.w > size.h
  const layout = useMemo(() => buildLayout(wide), [wide])
  const [searching, setSearching] = useState(false)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const [finished, setFinished] = useState(null) // { id, arrived } while the light travels home

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name=theme-color]').content = theme === 'night' ? '#0a1a44' : '#fbfcff'
    try { localStorage.setItem('muntakhab-theme', theme) } catch { /* not saved in private mode */ }
  }, [theme])

  const { start, isDone, complete, reopen } = progress
  const inLesson = route.view === 'lesson', opening = route.view === 'opening'
  useEffect(() => { if (route.view === 'home' && !seenOpening()) go(openingPath(0), { replace: true }) }, []) // eslint-disable-line
  const endOpening = (path) => { try { localStorage.setItem(SEEN, '1') } catch { /* it will simply play again */ } move(path) }
  useEffect(() => {
    if (inLesson) { setFinished(null); if (!isDone(route.lesson)) start(route.lesson) }
    // eslint-disable-next-line
  }, [route.lesson])

  const move = (path, options) => { setFinished(null); go(path, options) }
  const openLesson = (id, step) => move(lessonPath(id, step))
  const setStep = (step) => go(lessonPath(route.lesson, step), { replace: true })
  const close = () => move(route.branch ? branchPath(route.branch) : homePath())
  const finish = () => {
    const id = route.lesson
    complete(id)
    setFinished({ id, arrived: id === root.id })
    go(route.branch ? branchPath(route.branch) : homePath())
  }
  const arrive = useCallback(() => setFinished((f) => f && { ...f, arrived: true }), [])

  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && !searching) { if (inLesson) close(); else if (opening) endOpening(homePath()); else if (route.view === 'branch') move(homePath()) } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  // the part of the screen the map can use
  const free = useMemo(() => {
    const top = route.view === 'branch' && !finished ? 104 : 58
    if (inLesson) return wide ? { x: 0, y: top, w: size.w - 560, h: size.h - top - 20 } : { x: 0, y: top, w: size.w, h: size.h * 0.4 - top - 4 }
    if (opening && !route.beat) return wide ? { x: 0, y: top, w: size.w * 0.42, h: size.h - top - 40 } : { x: 0, y: top - 6, w: size.w, h: size.h * 0.24 - top }
    const bottom = opening ? (wide ? 270 : 300) : finished ? (wide ? 150 : 200) : route.view === 'branch' ? 84 : 150
    return { x: 0, y: top, w: size.w, h: size.h - top - bottom }
  }, [inLesson, opening, wide, size, finished, route.view, !route.beat])

  const lesson = route.lesson && lessonById(route.lesson)
  const names = lesson ? lesson.mapPath.split(' > ') : route.branch ? [root.title, branchById(route.branch).title] : [root.title]
  const trail = names.map((label, i) => ({ label, go: () => move(i === 0 ? homePath() : i === 1 && route.branch ? branchPath(route.branch) : lessonPath(route.lesson)) }))
  if (lesson && route.step !== 'story') trail.push({ label: STEPS.find((s) => s.id === route.step).label })

  // where the course goes on: the lesson that was open, or else the first one not finished
  const doneCount = path.filter((l) => isDone(l.id)).length
  const goOn = (progress.current && !isDone(progress.current) && lessonById(progress.current)) || path.find((l) => !isDone(l.id))
  const carryOn = goOn
    ? { label: goOn.id === root.id && !doneCount ? 'Start the course' : `Carry on: ${goOn.title}`, go: () => (goOn.id === root.id && !doneCount ? move(openingPath(0)) : openLesson(goOn.id)) }
    : { label: 'Start again', go: () => move(openingPath()) }
  const last = finished && lessonById(finished.id), next = last && after(last.id)

  return (
    <main className={`${wide ? 'wide' : ''} ${inLesson ? 'in-lesson' : ''}`}>
      <h1 className="sr-only">Muntakhab Nisab, a map of the Qur'an growing out of Surah Al-Asr</h1>
      <div className="backdrop" />
      <StarMap layout={layout} route={route} finished={finished} size={size} free={free} theme={theme} statusOf={progress.statusOf}
        onBranch={(id) => (route.view === 'branch' && route.branch === id ? move(homePath()) : move(branchPath(id)))}
        onLesson={openLesson} onStep={setStep} onArrive={arrive} />
      <Bar trail={trail} theme={theme} onTheme={() => setTheme(theme === 'night' ? 'day' : 'night')} onSearch={() => setSearching(true)} />

      <AnimatePresence>
        {opening && !route.beat && <Preface key="preface" onNext={() => go(openingPath(), { replace: true })} onClose={() => endOpening(homePath())} />}
        {opening && route.beat > 0 && <Opening key="opening" beat={route.beat} onBeat={(n) => go(openingPath(n), { replace: true })} onClose={() => endOpening(homePath())} onRead={() => endOpening(lessonPath(root.id))} />}
        {route.view === 'branch' && !finished && (
          <motion.p key={`from-${route.branch}`} className="branch-words pointer-events-none fixed inset-x-0 z-10 m-0 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.7, duration: 0.6 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <span lang="ar" dir="rtl" className="font-arabic text-[18px] text-gold">{branchById(route.branch).arabic}</span>
            <span className="ml-3 text-[17px] text-ink-2">“{branchById(route.branch).words}”</span>
          </motion.p>
        )}
        {route.view === 'home' && !finished && (
          <HomeFoot key="hint" carryOn={carryOn} done={doneCount} total={path.length} started={doneCount > 0 || !!progress.current}
            onAbout={() => move(openingPath(0))} onReset={() => { progress.reset(); move(openingPath(0)) }} />
        )}
        {route.view === 'branch' && !finished && goOn && (
          <motion.button key="carry-on" onClick={carryOn.go} className={`big carry-on fixed z-10 ${branches.findIndex((b) => b.id === route.branch) % 2 ? 'on-left' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>{carryOn.label}</motion.button>
        )}
        {(inLesson || route.view === 'branch') && !finished && (
          <motion.button key="home" onClick={() => move(homePath())} aria-label="Zoom out, back to Al-Asr" className={`home-button fixed ${branches.findIndex((b) => b.id === route.branch) % 2 ? 'on-right' : ''} z-10 flex min-h-11 items-center gap-2.5 rounded-full text-[17px] text-ink`} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6 } }} exit={{ opacity: 0 }}>
            <svg viewBox="-23 -23 46 46" className="size-11" aria-hidden="true"><Rosette r={21} /></svg>
            <span>Back to Al-Asr</span>
          </motion.button>
        )}
        {last && (
          <motion.div key="finished" role="status" className="fixed inset-x-0 bottom-8 z-10 flex flex-col items-center gap-1 px-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.5 }}>
            <p className="font-title m-0 min-h-[27px] text-[22px] [text-wrap:balance]" style={{ opacity: finished.arrived ? 1 : 0, transition: 'opacity .7s' }}>{!next ? 'You have walked the whole path' : last.id === root.id ? 'The centre is lit' : `${last.title} now lights the way home`}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              {next && <button onClick={() => openLesson(next.id)} className="big">Next: {next.title}</button>}
              <button onClick={() => move(homePath())} className={next ? 'min-h-11 px-2 text-[17px] text-ink-2' : 'big'}>Back to Al-Asr</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inLesson && <LessonPanel key="panel" id={route.lesson} step={route.step} done={isDone(route.lesson)} onStep={setStep} onClose={close} onFinish={finish} onOpening={() => move(openingPath())} onReopen={() => reopen(route.lesson)} onForward={() => (after(route.lesson) ? openLesson(after(route.lesson).id) : move(homePath()))}
          onBack={() => (before(route.lesson) ? openLesson(before(route.lesson).id) : move(openingPath()))} />}
      </AnimatePresence>
      <AnimatePresence>
        {searching && <Search key="search" isDone={isDone} onClose={() => setSearching(false)} onOpen={(id) => { setSearching(false); openLesson(id) }} />}
      </AnimatePresence>
    </main>
  )
}
