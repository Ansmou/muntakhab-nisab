// The open lesson: one story to read from top to bottom, with everything else a touch away.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { STEPS, after, before, branches, lessonById, nameOf, path, pieces, placeOf, readOnline, root, verseIn } from '../lib/lessons.js'

// a little room around the blessing sign, which is wider than its letter space
const Text = ({ children }) => children.split(/\s*(ﷺ)\s*/).map((p, i) => (p === 'ﷺ' ? <span key={i} className="saw">ﷺ</span> : p))
const Title = ({ children }) => <h2 tabIndex={-1} className="font-title m-0 text-[27px] leading-[1.2] outline-none [text-wrap:balance] md:text-[31px]">{children}</h2>
// opens in place, then moves just enough to be seen
const Unfold = ({ children }) => (
  <motion.div className="overflow-hidden" onAnimationComplete={() => document.querySelector('.panel [data-open]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.3, 0, 0.1, 1] }}>{children}</motion.div>
)

function VerseText({ r, why }) {
  return (
    <div data-open="" className="scroll-my-10 border-l-2 border-line pl-4">
      <p className="meaning m-0 text-[18px] md:text-[19px]">{r.english}</p>
      <p lang="ar" className="verse side m-0 mt-1 text-[19px] md:text-[21px]">{r.arabic}</p>
      {why && <p className="meaning m-0 mt-1 text-[17px] text-ink-2"><Text>{r.why}</Text></p>}
      <a href={readOnline(r.reference)} target="_blank" rel="noopener noreferrer" className="inline-block py-2 text-[16px] text-ink-2 underline decoration-line underline-offset-4">{nameOf(r.reference)}{r.part && ', part of the verse'}</a>
    </div>
  )
}

// One paragraph. A linked verse opens right under it, so the place is never lost.
function Paragraph({ l, p }) {
  const [open, setOpen] = useState(null)
  const toggle = (ref) => setOpen(open === ref ? null : ref)
  return (
    <div data-pillar={p.pillar || ''} className="mt-4">
      <p className="meaning story m-0">
        {pieces(p.text).map((x, i) => typeof x === 'string' ? <Text key={i}>{x}</Text>
          : <span key={i} role="button" tabIndex={0} className="ref" aria-expanded={open === x.ref} onClick={() => toggle(x.ref)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(x.ref) } }}><Text>{x.words}</Text></span>)}
      </p>
      <AnimatePresence initial={false} mode="wait">{open && <Unfold key={open}><div className="pt-4 pb-1"><VerseText r={verseIn(l, open)} /></div></Unfold>}</AnimatePresence>
    </div>
  )
}

function Story({ l, done, onStep, onReopen, onOpening }) {
  const rows = [
    { id: 'words', label: 'Key words', note: l.keyTerms.map((t) => t.word).join(', ') },
    { id: 'links', label: 'Every verse', note: `${l.quranCrossRefs.length} verses, and why each one is here` },
    { id: 'hadith', label: 'Hadith', note: `${l.hadith.length} ${l.hadith.length === 1 ? 'saying' : 'sayings'}, with sources` },
    { id: 'meaning', label: 'The scholars', note: l.explanation.scholars.map((s) => s.name).join(', ') },
  ]
  return (
    <>
      <Title>{l.questionItAnswers}</Title>
      <div className="mt-4 mb-6">
        <p className="meaning m-0 text-[20px] leading-[1.4] text-ink md:text-[21px]">{l.english}</p>
        <p lang="ar" className="verse side m-0 mt-2 text-[19px] md:text-[21px]">{l.arabic}</p>
        <p className="m-0 mt-1 text-[16px] text-ink-2">{l.title} {l.arabicReference}</p>
      </div>
      {l.story.map((p, i) => <Paragraph key={i} l={l} p={p} />)}
      <div data-end={l.id} />
      {done && <p className="mt-5 mb-0 text-[16px] text-ink-2">You finished this lesson. <button onClick={onReopen} className="min-h-11 underline decoration-line underline-offset-4">Mark as not finished</button></p>}
      <h3 className="font-title mt-10 mb-1 text-[21px] font-normal">Look closer</h3>
      <ul className="m-0 list-none p-0">
        {rows.map((r) => (
          <li key={r.id} className="border-t border-edge"><button onClick={() => onStep(r.id)} className="w-full py-3 text-left"><span className="text-[19px]">{r.label}</span><br /><span className="text-[16px] text-ink-2">{r.note}</span></button></li>
        ))}
        {l.id === root.id && <li className="border-t border-edge"><button onClick={onOpening} className="w-full py-3 text-left"><span className="text-[19px]">Watch the map grow</span><br /><span className="text-[16px] text-ink-2">The four branches, word by word</span></button></li>}
      </ul>
      <p className="meaning mt-6 mb-0 text-[16px] text-ink-2">{l.storySource && `Retold from ${l.storySource}. `}{!l.reviewed && 'Draft, not yet checked by a scholar.'}</p>
    </>
  )
}

function Words({ l }) {
  return (
    <>
      <Title>Key words</Title>
      <dl className="mt-3 mb-0">
        {l.keyTerms.map((t) => (
          <div key={t.word} className="border-t border-edge py-3 first:border-t-0">
            <dt className="flex items-baseline justify-between gap-4"><span className="font-title text-[20px]">{t.word}</span><span lang="ar" dir="rtl" className="font-arabic text-[20px] leading-[1.9] text-gold">{t.arabic}</span></dt>
            <dd className="meaning m-0 text-ink-2"><Text>{t.meaning}</Text></dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function Links({ l }) {
  const [open, setOpen] = useState(null)
  return (
    <>
      <Title>Every verse in this lesson</Title>
      <p className="meaning mt-2 mb-3 text-ink-2">Touch one to read it.</p>
      <ul className="m-0 list-none p-0">
        {l.quranCrossRefs.map((r) => (
          <li key={r.reference} className="border-t border-edge">
            <button aria-expanded={open === r.reference} onClick={() => setOpen(open === r.reference ? null : r.reference)} className="w-full py-3 text-left">
              <span className="font-title text-[18px]">{nameOf(r.reference)}</span><br /><span className="text-ink-2"><Text>{r.why}</Text></span>
            </button>
            <AnimatePresence initial={false}>{open === r.reference && <Unfold><div className="pb-4"><VerseText r={r} /></div></Unfold>}</AnimatePresence>
          </li>
        ))}
      </ul>
    </>
  )
}

function Hadith({ l }) {
  return (
    <>
      <Title><Text>From the Prophet ﷺ and his Companions</Text></Title>
      {l.hadith.map((h) => (
        <figure key={h.text} className="m-0 mt-6">
          <blockquote className="meaning m-0 text-[20px] leading-[1.45]"><Text>{h.text}</Text></blockquote>
          <figcaption className="mt-1 text-[16px] text-ink-2">In brief, from {h.source}</figcaption>
        </figure>
      ))}
    </>
  )
}

function Meaning({ l }) {
  return (
    <>
      <Title>What the scholars say</Title>
      {l.explanation.scholars.map((s) => (
        <div key={s.name} className="mt-6">
          <h3 className="font-title m-0 text-[20px] font-normal">{s.name}</h3>
          <p className="meaning m-0 mt-1"><Text>{s.says}</Text></p>
          <p className="m-0 mt-1 text-[16px] text-ink-2">{s.source}</p>
        </div>
      ))}
    </>
  )
}

// Al-Asr's four words, always in sight. The one you are reading about is lit.
function Thread({ l, now, onGo }) {
  const has = (id) => l.story.some((p) => (p.pillar || '').includes(id))
  return (
    <div role="group" aria-label="The four words of Al-Asr in this lesson" className="-ml-1.5 flex min-w-0">
      {branches.map((b) => {
        const on = now.includes(b.id)
        return <button key={b.id} disabled={!has(b.id)} aria-current={on || undefined} onClick={() => onGo(b.id)} className={`thread ${on ? 'on' : ''}`}>{b.short}</button>
      })}
    </div>
  )
}

// The path. Next turns the page of the story, and at its end opens the next lesson of the course.
function Path({ l, end, onNext, onBack }) {
  const next = after(l.id), back = before(l.id)
  return (
    <div className="panel-foot flex items-center justify-between gap-3 border-t border-edge">
      <div className="-ml-3 flex items-center text-[16px] text-ink-2">
        <button onClick={onBack} aria-label={back ? `Go back to ${back.title}` : 'Go back to the opening'} className="grid size-11 place-items-center"><svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.500 5.500 8 12l6.500 6.500" /></svg></button>
        <span className="whitespace-nowrap">{placeOf(l.id)} of {path.length}</span>
      </div>
      <button className="big whitespace-nowrap" onClick={onNext}>{!end ? 'Next' : next ? `Next: ${next.title}` : 'Finish the course'}</button>
    </div>
  )
}

const BODY = { story: Story, words: Words, links: Links, hadith: Hadith, meaning: Meaning }

export default function LessonPanel({ id, step, ...does }) {
  const l = lessonById(id), Body = BODY[step], box = useRef(null), first = useRef(true), left = useRef({})
  const [reading, setReading] = useState(false), [now, setNow] = useState(''), [end, setEnd] = useState(false)
  const story = step === 'story'

  useEffect(() => {
    // keep keyboard and screen-reader users with the content as it changes
    const t = setTimeout(() => box.current?.querySelector('h2')?.focus({ preventScroll: true }), first.current ? 500 : 320)
    first.current = false
    return () => clearTimeout(t)
  }, [id, step])

  const look = () => {
    const b = box.current
    if (!b) return
    if (b.scrollTop > 24) setReading(true); else if (b.scrollTop <= 0) setReading(false)
    // while one page is fading into another, wait until this story is really there
    const last = story && b.querySelector(`[data-end="${id}"]`)
    if (!last) return
    left.current[id] = b.scrollTop
    const line = b.getBoundingClientRect().top + b.clientHeight * 0.45, all = [...b.querySelectorAll('[data-pillar]')]
    const at = all.filter((p) => p.getBoundingClientRect().top < line).at(-1)
    setNow(at?.dataset.pillar ?? '')
    setEnd(last.getBoundingClientRect().top <= b.getBoundingClientRect().bottom - 8)
  }
  // a new page starts at its top; the story opens again where it was left
  const settle = () => { if (box.current) { box.current.scrollTop = story ? left.current[id] || 0 : 0; look() } }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  // the panel grows while reading, so look again whenever its size changes
  useEffect(() => { const o = new ResizeObserver(() => look()); o.observe(box.current); return () => o.disconnect() }) // eslint-disable-line
  // turn the page: bring the first paragraph that is not fully in view to the top, so no line is ever skipped
  const turn = () => {
    const b = box.current, r = b.getBoundingClientRect(), low = r.bottom - 26
    const p = [...b.querySelectorAll('[data-pillar]')].find((x) => x.getBoundingClientRect().bottom > low)
    const far = p ? p.getBoundingClientRect().top - r.top - 20 : b.clientHeight
    b.scrollTo({ top: b.scrollTop + (far > 60 ? far : b.clientHeight - 80), behavior: still ? 'auto' : 'smooth' })
  }
  const onNext = () => (!end ? turn() : does.done ? does.onForward() : does.onFinish())
  const go = (pillar) => {
    const b = box.current, p = [...b.querySelectorAll('[data-pillar]')].find((x) => x.dataset.pillar.includes(pillar))
    b.scrollTo({ top: b.scrollTop + p.getBoundingClientRect().top - b.getBoundingClientRect().top - 24, behavior: still ? 'auto' : 'smooth' })
  }

  return (
    <motion.section aria-label={`Lesson: ${l.title}`} className={`panel fixed z-20 flex flex-col border-edge bg-sheet ${reading ? 'reading' : ''}`}
      initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60, transition: { duration: 0.3 } }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
      <div className="panel-top flex items-center justify-between">
        {story ? <Thread l={l} now={now} onGo={go} /> : <button onClick={() => does.onStep('story')} className="flex min-h-11 items-center gap-2 text-[17px] text-ink-2"><svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.500 5.500 8 12l6.500 6.500" /></svg>Back to the story</button>}
        <button onClick={does.onClose} aria-label="Close lesson" className="-mr-2.5 grid size-11 shrink-0 place-items-center text-ink-2">
          <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <div ref={box} onScroll={look} className="panel-body flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={id + step} ref={(el) => { if (el && el !== box.shown) { box.shown = el; settle() } }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Body l={l} {...does} />
          </motion.div>
        </AnimatePresence>
      </div>
      {story && <Path l={l} end={end} onNext={onNext} onBack={does.onBack} />}
    </motion.section>
  )
}
