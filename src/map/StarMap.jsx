import { useCallback, useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, animate, motion } from 'motion/react'
import { STEPS, branches, lessonsIn, root } from '../lib/lessons.js'
import { frame, wayHome, wayHomePath } from '../lib/layout.js'
import { timing } from './timing.js'
import { aim, useCamera } from './camera.js'
import { Rosette, starPoints } from './shapes.jsx'
import Sky from './Sky.jsx'

const press = (fn) => ({
  role: 'button', tabIndex: 0, onClick: fn,
  onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } },
})
const Glow = ({ r, o = 1, className }) => <circle r={r} fill="url(#glow)" opacity={o} className={className} />

function Line({ line, lit, delay = 0, faint }) {
  return (
    <g fill="none" strokeLinecap="round" style={{ opacity: faint ? 0.22 : 1, transition: 'opacity .6s' }}>
      <motion.path d={line.forward} stroke="var(--line)" strokeWidth="1.2" opacity=".55"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ pathLength: 0 }} transition={{ duration: timing.line, delay, ease: 'easeInOut' }} />
      {lit && <g>
        <motion.path d={line.forward} stroke="var(--gold)" strokeWidth="8" opacity=".16" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ pathLength: 0 }} transition={{ duration: timing.line, delay }} />
        <motion.path d={line.forward} stroke="var(--gold)" strokeWidth="2.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ pathLength: 0 }} transition={{ duration: timing.line, delay }} />
      </g>}
    </g>
  )
}

function Star({ r, status, focused }) {
  const done = status === 'completed'
  return (
    <>
      {(done || focused || status === 'current') && <Glow r={r * (focused ? 5 : 3.6)} className={focused || status === 'current' ? 'breathing' : undefined} />}
      {(focused || status === 'current') && <circle r={r * 1.75} fill="none" stroke="var(--gold)" strokeWidth="1" />}
      <polygon points={starPoints(r)} strokeWidth="1.5" style={{ fill: done ? 'var(--gold)' : 'var(--node)', stroke: done ? 'var(--gold)' : 'var(--line)', transition: 'fill .8s, stroke .8s' }} />
    </>
  )
}

const statusWords = { completed: 'finished', current: 'in progress', open: 'not started' }

function Lesson({ lesson, place, order, status, focused, quiet, onOpen }) {
  const { r, label } = place, gap = r + (focused || status === 'current' ? 22 : 14)
  const side = label === 'left' || label === 'right'
  const dir = label === 'right' ? 1 : -1
  const anchor = side ? (dir > 0 ? 'start' : 'end') : 'middle'
  const x = side ? dir * gap : 0
  const y = side ? 0 : label === 'below' ? gap + 20 : -gap - 22
  return (
    <g transform={`translate(${place.x} ${place.y})`}>
      <motion.g className="star" {...press(onOpen)} aria-label={`${lesson.title}, ${lesson.reference}, ${statusWords[status]}`}
        initial={{ scale: 0, opacity: 0 }} exit={{ scale: 0, opacity: 0, transition: { duration: 0.35 } }}
        animate={{ scale: 1, opacity: quiet ? 0.45 : 1, transition: { ...timing.bloom, delay: quiet || focused ? 0 : timing.starDelay(order) } }}>
        <circle r={Math.max(34, r * 1.8)} fill="transparent" />
        <Star r={focused ? r * 1.35 : r} status={status} focused={focused} />
        <text className="en num" y={r * 0.31} fontSize={r * 0.86} textAnchor="middle" style={{ fill: status === 'completed' ? 'var(--btn-ink)' : 'var(--gold)' }}>{place.n}</text>
      </motion.g>
      <motion.g className="star-label" onClick={onOpen} aria-hidden="true" initial={{ opacity: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}
        animate={{ opacity: quiet || focused ? 0 : 1, transition: { duration: 0.5, delay: quiet || focused ? 0 : timing.starDelay(order) + 0.25 } }}
        style={{ pointerEvents: quiet || focused ? 'none' : 'auto' }}>
        <text className="en" x={x} y={y} fontSize="21" textAnchor={anchor} fill="var(--ink)">{lesson.title}</text>
        <text x={x} y={y + 21} fontSize="16" textAnchor={anchor} fill="var(--ink-2)">{lesson.reference}</text>
      </motion.g>
    </g>
  )
}

// The parts of an open lesson, in a ring around its star.
const flat = (n) => Math.abs(n) < 1e-6
function Steps({ place, isRoot, step, zoom, onStep }) {
  const font = Math.max(14.5, 13.5 / zoom) // stays readable on small phones
  const ring = isRoot ? place.r + 44 : 80
  const active = STEPS.findIndex((s) => s.id === step)
  return (
    <motion.g transform={`translate(${place.x} ${place.y})`} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      {STEPS.map((s, i) => {
        const a = (i * 2 * Math.PI) / STEPS.length, x = ring * Math.sin(a), y = -ring * Math.cos(a), on = i === active
        const mid = flat(x), dir = x > 0 ? 1 : -1, from = isRoot ? (place.r + 6) / ring : 0.36
        return (
          <motion.g key={s.id} className="star" {...press(() => onStep(s.id))} aria-label={s.label} aria-current={on ? 'step' : undefined}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: timing.stepDelay(i), duration: 0.5 }}>
            <line x1={x * from} y1={y * from} x2={x * 0.86} y2={y * 0.86} stroke={on ? 'var(--gold)' : 'var(--line)'} strokeWidth={on ? 1.6 : 0.9} opacity={on ? 0.9 : 0.4} />
            <g transform={`translate(${x} ${y})`}>
              <circle r="22" fill="transparent" />
              {on && <Glow r={26} />}
              <polygon points="0,-7 7,0 0,7 -7,0" fill={on ? 'var(--gold)' : 'var(--node)'} stroke="var(--line)" strokeWidth="1.2" />
              <text x={mid ? 0 : dir * 15} y={mid ? (i ? 10 + font : -14) : font / 3} fontSize={font} textAnchor={mid ? 'middle' : dir > 0 ? 'start' : 'end'} style={{ fill: on ? 'var(--ink)' : 'var(--ink-2)' }}>{s.label}</text>
            </g>
          </motion.g>
        )
      })}
    </motion.g>
  )
}

// When a lesson is finished, a light travels from its star home to Al-Asr.
function TravellingLight({ d, onArrive }) {
  const path = useRef(null), spark = useRef(null), arrive = useRef(onArrive)
  arrive.current = onArrive
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { arrive.current(); return }
    const length = path.current.getTotalLength()
    path.current.style.strokeDasharray = length
    const run = animate(0, 1, {
      ...timing.light,
      onUpdate: (t) => {
        if (!path.current) return
        const p = path.current.getPointAtLength(t * length)
        path.current.style.strokeDashoffset = length * (1 - t)
        spark.current.setAttribute('transform', `translate(${p.x} ${p.y})`)
      },
      onComplete: () => arrive.current(),
    })
    return () => run.stop()
  }, [d])
  return (
    <motion.g exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
      <path ref={path} d={d} fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" style={{ strokeDashoffset: 1e5, strokeDasharray: 1e5 }} />
      <g ref={spark} transform="translate(-9999 0)"><Glow r={46} /><polygon points={starPoints(9)} fill="var(--gold)" /></g>
    </motion.g>
  )
}

export default function StarMap({ layout, route, finished, size, free, theme, statusOf, onBranch, onLesson, onStep, onArrive }) {
  const { at, lines, wide } = layout
  const sky = useRef(null)
  const target = useMemo(() => aim(frame(layout, route, finished?.id), free, size), [layout, route, finished?.id, free, size])
  const move = useCallback((c) => sky.current?.move(c), [])
  const { svg, world } = useCamera(target, size, move)

  // in the opening, each branch appears when its words are read
  const opening = route.view === 'opening', beat = opening ? root.opening[route.beat - 1] : null
  const grown = opening ? branches.filter((b) => root.opening.findIndex((x) => x.branch === b.id) < route.beat) : branches

  const travelling = finished && !finished.arrived
  // the finished star only turns gold once its light has reached home
  const status = (id) => (travelling && finished.id === id ? 'current' : statusOf(id))
  const lit = useMemo(() => {
    const on = new Set()
    for (const b of branches) for (const l of lessonsIn(b.id)) if (status(l.id) === 'completed') wayHome(layout, l.id).forEach((s) => on.add(s))
    if (beat?.branch) on.add(beat.branch)
    return on
    // eslint-disable-next-line
  }, [layout, finished, statusOf, beat])

  const seen = useRef(false) // the opening bloom plays once
  useEffect(() => { const t = setTimeout(() => { seen.current = true }, 1500); return () => clearTimeout(t) }, [])
  const inLesson = route.view === 'lesson', rootOpen = route.lesson === root.id
  return (
    <>
      <Sky ref={sky} theme={theme} size={size} />
      <svg ref={svg} className="fixed inset-0 h-full w-full touch-none select-none" role="group" aria-label="Map of lessons">
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="var(--gold)" stopOpacity="var(--glow-a)" />
            <stop offset=".45" stopColor="var(--gold)" stopOpacity="var(--glow-b)" />
            <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={world} style={opening ? { pointerEvents: 'none' } : undefined}>
          {grown.map((b, i) => <Line key={b.id + wide} line={lines[b.id]} lit={lit.has(b.id)} delay={opening ? 0.1 : seen.current ? 0 : 0.3 + i * 0.12} faint={inLesson || (route.branch && route.branch !== b.id)} />)}
          <AnimatePresence>
            {route.branch && lessonsIn(route.branch).map((l, i) => (
              <Line key={l.id + wide} line={lines[l.id]} lit={lit.has(l.id)} delay={timing.lineDelay(i)} faint={inLesson} />
            ))}
          </AnimatePresence>
          <AnimatePresence>
            {travelling && <TravellingLight key={finished.id} d={wayHomePath(layout, finished.id)} onArrive={onArrive} />}
          </AnimatePresence>

          <g className="star" style={{ opacity: !wide && route.view === 'branch' && !finished ? 0.16 : 1, transition: 'opacity .7s' }} {...press(() => onLesson(root.id))} aria-label={`${root.title}, the centre, ${statusWords[status(root.id)]}`}>
            <Glow r={at[root.id].r * 2.5} className="breathing" />
            <AnimatePresence>
              {finished?.arrived && <motion.g key="arrive" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1.5, opacity: [0, 1, 0.35] }} exit={{ opacity: 0 }} transition={{ duration: 1.6, ease: 'easeOut' }}><Glow r={at[root.id].r * 2.6} /></motion.g>}
            </AnimatePresence>
            <Rosette r={at[root.id].r} word={root.arabic.split(' ')[0]} />
            {status(root.id) === 'completed' && <circle r={at[root.id].r + 5} fill="none" stroke="var(--gold)" strokeWidth="2.4" />}
          </g>

          {grown.map((b, i) => {
            const p = at[b.id], own = lessonsIn(b.id), all = own.length > 0 && own.every((l) => status(l.id) === 'completed')
            const open = route.branch === b.id, away = route.branch && !open, hide = inLesson || away, sideways = open && !wide
            const top = p.sy < 0 ? -(p.r + 50) : p.r + 32
            return (
              <g key={b.id} transform={`translate(${p.x} ${p.y})`}>
                <motion.g className="star" {...press(() => onBranch(b.id))} aria-label={`${b.title}, ${own.length} ${own.length === 1 ? 'lesson' : 'lessons'}`} aria-expanded={open}
                  initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: finished && away ? 0.08 : hide && !open ? 0.22 : inLesson ? 0.4 : 1 }} transition={{ ...timing.bloom, delay: opening ? 0.5 : hide || seen.current ? 0 : 0.55 + i * 0.12 }}>
                  <circle r="46" fill="transparent" />
                  <Glow r={p.r * (open || lit.has(b.id) ? 3.6 : 2.8)} o={open || lit.has(b.id) ? 1 : 0.7} />
                  <polygon points={starPoints(p.r)} strokeWidth="1.5" style={{ fill: all ? 'var(--gold)' : 'var(--node)', stroke: lit.has(b.id) ? 'var(--gold)' : 'var(--line)', transition: 'fill .8s' }} />
                  <circle r={p.r * (lit.has(b.id) ? 0.42 : 0.24)} style={{ fill: all ? 'var(--btn-ink)' : 'var(--gold)', transition: 'all .8s' }} />
                </motion.g>
                <AnimatePresence>
                  {!hide && (
                    <motion.g key={sideways ? 'side' : 'over'} className="star-label" onClick={() => onBranch(b.id)} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.7, duration: 0.6 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                      {sideways ? (
                        <text className="en" x={p.sx * (p.r + 14)} y="8" fontSize="23" textAnchor={p.sx < 0 ? 'end' : 'start'} fill="var(--ink)">
                          {b.title.split(' ').map((w, n, all) => <tspan key={w} x={p.sx * (p.r + 14)} dy={n ? 24 : -(all.length - 1) * 12}>{w}</tspan>)}
                        </text>
                      ) : (
                        <>
                          <text className="en" y={top} fontSize={wide ? 25 : 22} textAnchor="middle" fill="var(--ink)">{b.title}</text>
                          <text className="ar" y={top + 31} fontSize={wide ? 20 : 17} textAnchor="middle" fill="var(--gold)">{b.arabic}</text>
                        </>
                      )}
                    </motion.g>
                  )}
                </AnimatePresence>
              </g>
            )
          })}

          <AnimatePresence>
            {route.branch && lessonsIn(route.branch).map((l, i) => (
              <Lesson key={l.id + wide} lesson={l} place={at[l.id]} order={i} status={status(l.id)} focused={route.lesson === l.id} quiet={inLesson && route.lesson !== l.id} onOpen={() => onLesson(l.id)} />
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {inLesson && <Steps key={route.lesson + wide} place={at[route.lesson]} isRoot={rootOpen} step={route.step} zoom={target.k} onStep={onStep} />}
          </AnimatePresence>
        </g>
      </svg>
    </>
  )
}
