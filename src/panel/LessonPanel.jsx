// The open lesson. One idea on screen at a time.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { STEPS, lessonById, root } from '../lib/lessons.js'

const Title = ({ children }) => <h2 tabIndex={-1} className="font-title pr-12 text-[26px] leading-[1.2] outline-none [text-wrap:balance] md:text-[30px]">{children}</h2>
const Arabic = ({ children, long }) => <p lang="ar" className={`verse my-0 ${long ? 'text-[23px] md:text-[27px]' : 'text-[29px] md:text-[34px]'}`}>{children}</p>
const size = (t) => t.length > 130
// a little room around the blessing sign, which is wider than its letter space
const Text = ({ children }) => children.split(/\s*(ﷺ)\s*/).map((p, i) => (p === 'ﷺ' ? <span key={i} className="saw">ﷺ</span> : p))

// A few small choices with one shown at a time, so nothing piles up.
function OneByOne({ names, label, children }) {
  const [i, setI] = useState(0)
  return (
    <>
      {names.length > 1 && (
        <div role="tablist" aria-label={label} className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          {names.map((n, k) => (
            <button key={n} role="tab" aria-selected={k === i} onClick={() => setI(k)}
              className={`min-h-11 border-b-2 px-0.5 text-[17px] transition-colors ${k === i ? 'border-gold text-ink' : 'border-transparent text-ink-2'}`}>{n}</button>
          ))}
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={i} role="tabpanel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>{children(i)}</motion.div>
      </AnimatePresence>
    </>
  )
}

function Verse({ l }) {
  const link = `https://quran.com/${l.reference.replace(':', '/')}`
  return (
    <>
      <Title>{l.questionItAnswers}</Title>
      <div className="my-auto py-4">
        <Arabic long={size(l.arabic)}>{l.arabic}</Arabic>
        <p className="meaning mx-auto mt-3 max-w-[34ch] text-center text-[20px]">{l.english}</p>
      </div>
      <p className="text-center text-[16px] text-ink-2">
        {l.title} {l.arabicReference}{' '}
        <a href={link} target="_blank" rel="noopener noreferrer" className="ml-2 inline-block py-2 underline decoration-line underline-offset-4">Read the whole passage</a>
      </p>
    </>
  )
}

function Words({ l }) {
  return (
    <>
      <Title>Key words</Title>
      <dl className="my-auto py-3">
        {l.keyTerms.map((t, i) => (
          <motion.div key={t.word} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.35, duration: 0.5 }} className="grid grid-cols-[minmax(92px,38%)_1fr] items-center gap-x-5 py-2">
            <dt lang="ar" dir="rtl" className="font-arabic text-center text-[24px] leading-[1.9] text-gold md:text-[27px]">{t.arabic}</dt>
            <dd><span className="font-title text-[18px]">{t.word}</span><br />{t.meaning}</dd>
          </motion.div>
        ))}
      </dl>
    </>
  )
}

function Links({ l }) {
  return (
    <>
      <Title>The Qur'an opens the Qur'an</Title>
      <OneByOne names={l.quranCrossRefs.map((r) => r.reference)} label="Linked verses">
        {(i) => {
          const r = l.quranCrossRefs[i]
          return (
            <div className="pt-3">
              <Arabic long={size(r.arabic) || r.arabic.length > 90}>{r.arabic}</Arabic>
              <p className="meaning mt-2 text-center text-[19px]">{r.english}</p>
              <p className="meaning mt-4 text-ink-2"><Text>{r.why}</Text></p>
            </div>
          )
        }}
      </OneByOne>
    </>
  )
}

function Hadith({ l }) {
  return (
    <>
      <Title><Text>From the Prophet ﷺ and his Companions</Text></Title>
      <div className="my-auto space-y-6 py-4">
        {l.hadith.map((h) => (
          <figure key={h.source} className="m-0">
            <blockquote className="meaning m-0 text-[22px] leading-[1.45]"><Text>{h.text}</Text></blockquote>
            <figcaption className="mt-3 text-ink-2">In brief, from {h.source}</figcaption>
          </figure>
        ))}
      </div>
    </>
  )
}

function Meaning({ l }) {
  const s = l.explanation.scholars
  return (
    <>
      <Title>What it means</Title>
      <p className="meaning mt-3 text-[20px]">{l.explanation.summary}</p>
      <OneByOne names={s.map((x) => x.name)} label="Scholars">
        {(i) => <><p className="meaning pt-2">{s[i].says}</p><p className="mt-2 text-[16px] text-ink-2">{s[i].source}</p></>}
      </OneByOne>
      {!l.reviewed && <p className="mt-auto pt-4 text-[16px] text-ink-2">Draft summary, not yet checked by a scholar.</p>}
    </>
  )
}

function BackToAsr({ l, done, onReopen }) {
  return (
    <>
      <Title>{l.id === root.id ? 'The centre of the map' : 'Back to Al-Asr'}</Title>
      <div className="my-auto py-4">
        <p className="meaning text-[22px] leading-[1.45]">{l.linkBack}</p>
        {l.opensNext && <p className="mt-5 text-ink-2">It opens the way to {lessonById(l.opensNext).title}.</p>}
      </div>
      {done && <p className="text-[16px] text-ink-2">You finished this lesson. <button onClick={onReopen} className="min-h-11 underline decoration-line underline-offset-4">Mark as not finished</button></p>}
    </>
  )
}

const BODY = { verse: Verse, words: Words, links: Links, hadith: Hadith, meaning: Meaning, asr: BackToAsr }

export default function LessonPanel({ id, step, done, onStep, onClose, onFinish, onReopen, onOpenNext }) {
  const l = lessonById(id), i = STEPS.findIndex((s) => s.id === step), Body = BODY[step], next = STEPS[i + 1]
  const box = useRef(null), first = useRef(true)
  useEffect(() => {
    // keep keyboard and screen-reader users with the content as it changes
    const t = setTimeout(() => box.current?.querySelector('h2')?.focus({ preventScroll: true }), first.current ? 500 : 320)
    first.current = false
    return () => clearTimeout(t)
  }, [id, step])
  return (
    <motion.section aria-label={`Lesson: ${l.title}`} className="panel fixed z-20 flex flex-col border-edge bg-sheet"
      initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60, transition: { duration: 0.3 } }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
      <button onClick={onClose} aria-label="Close lesson" className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-sheet text-ink-2 md:top-7 md:right-7">
        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div ref={box} className="panel-body flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={id + step} className="flex min-h-full flex-col" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
            <Body l={l} done={done} onReopen={onReopen} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="panel-foot flex items-center justify-between gap-3">
        <div className="-ml-2 flex min-w-[108px] flex-1">
          {STEPS.map((s, k) => (
            <button key={s.id} onClick={() => onStep(s.id)} aria-label={s.label} aria-current={k === i ? 'step' : undefined} className="grid h-11 min-w-0 max-w-[26px] flex-1 place-items-center">
              <span className={`diamond ${k <= i ? 'on' : ''} ${k === i ? 'here' : ''}`} />
            </button>
          ))}
        </div>
        <button className="min-h-12 rounded-full bg-btn px-5 text-[18px] font-medium whitespace-nowrap text-btn-ink transition-transform active:scale-95"
          onClick={next ? () => onStep(next.id) : done ? (l.opensNext ? onOpenNext : onClose) : onFinish}>
          {next ? `Next: ${next.next}` : done ? (l.opensNext ? `Next: ${lessonById(l.opensNext).title}` : 'Back to the map') : 'Finish lesson'}
        </button>
      </div>
    </motion.section>
  )
}
