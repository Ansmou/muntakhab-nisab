import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { branchById, branches, lessons, plainStory, root } from '../lib/lessons.js'
import { starPoints } from '../map/shapes.jsx'

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed'’-]/g, '').replace(/[ٱأإآ]/g, 'ا')
const everything = [root, ...lessons].map((l) => ({
  l,
  text: plain([l.title, l.reference, l.english, l.arabic, l.urdu, l.questionItAnswers, plainStory(l), branchById(l.branch)?.title, branchById(l.branch)?.name,
    ...l.keyTerms.flatMap((t) => [t.word, t.arabic, t.meaning]), ...l.quranCrossRefs.flatMap((r) => [r.reference, r.english])].join(' ')),
}))

export default function Search({ isDone, onOpen, onClose }) {
  const [q, setQ] = useState(''), [branch, setBranch] = useState(null), box = useRef(null), input = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    input.current.focus()
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const all = [...box.current.querySelectorAll('button, input')], first = all[0], last = all.at(-1)
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); before?.focus?.() }
    // eslint-disable-next-line
  }, [])
  const found = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean)
    return everything.filter(({ l, text }) => (!branch || l.branch === branch) && words.every((w) => text.includes(w))).map((x) => x.l)
  }, [q, branch])
  const chip = (on) => `min-h-11 border-b-2 px-0.5 text-[17px] ${on ? 'border-gold text-ink' : 'border-transparent text-ink-2'}`
  return (
    <motion.div ref={box} role="dialog" aria-modal="true" aria-label="Find a lesson" className="fixed inset-0 z-40 flex justify-center bg-sheet/95 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="flex w-full max-w-[560px] flex-col px-6 pt-5 md:pt-16">
        <div className="flex items-center gap-3 border-b border-line">
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Surah, verse or word" aria-label="Find a lesson" className="font-title h-14 min-w-0 flex-1 bg-transparent text-[22px] text-ink outline-none placeholder:text-ink-2" />
          <button onClick={onClose} className="min-h-11 px-2 text-ink-2">Close</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5" role="group" aria-label="Show one branch">
          <button className={chip(!branch)} aria-pressed={!branch} onClick={() => setBranch(null)}>All</button>
          {branches.map((b) => <button key={b.id} className={chip(branch === b.id)} aria-pressed={branch === b.id} onClick={() => setBranch(b.id)}>{b.title}</button>)}
        </div>
        <ul className="m-0 mt-3 flex-1 list-none overflow-y-auto p-0 pb-8" aria-live="polite">
          {found.map((l) => (
            <li key={l.id}>
              <button onClick={() => onOpen(l.id)} className="flex w-full items-center gap-4 py-3 text-left">
                <svg viewBox="-13 -13 26 26" className="size-7 shrink-0" aria-hidden="true"><polygon points={starPoints(11)} fill={isDone(l.id) ? 'var(--gold)' : 'none'} stroke="var(--gold)" strokeWidth="1.3" /></svg>
                <span><span className="font-title text-[20px]">{l.title}</span> <span className="ml-1 text-[16px] text-ink-2">{l.reference}{isDone(l.id) ? ', finished' : ''}</span><br /><span className="text-ink-2">{l.questionItAnswers}</span></span>
              </button>
            </li>
          ))}
          {!found.length && <li className="py-6 text-ink-2">Nothing matches yet. Try a surah name, or a word like "prayer".</li>}
        </ul>
      </div>
    </motion.div>
  )
}
