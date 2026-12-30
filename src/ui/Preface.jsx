// The preface: what this course is, who put it together and who it is for. The words live in lessons.json.
import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { path, preface } from '../lib/lessons.js'

const numbers = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const source = preface.source.replace('{lessons}', numbers[path.length] ?? path.length)

export default function Preface({ onNext, onClose }) {
  const body = useRef(null)
  // Next turns the page while there is more to read, then goes on to the first words of Al-Asr
  const next = () => {
    const b = body.current, end = b.scrollTop + b.clientHeight
    if (end >= b.scrollHeight - 24) return onNext()
    const top = b.getBoundingClientRect().top, cut = [...b.querySelectorAll('[data-part]')].find((x) => x.getBoundingClientRect().bottom - top > b.clientHeight - 20)
    b.scrollTo({ top: cut ? b.scrollTop + cut.getBoundingClientRect().top - top - 14 : b.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    const key = (e) => { if (e.key === 'ArrowRight') next() }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  return (
    <motion.section aria-label="About this course" className="preface fixed z-10 flex flex-col"
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.6 } }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      <div ref={body} className="preface-body min-h-0 overflow-y-auto" tabIndex={0} role="group" aria-label="What this course is">
        <div className="mx-auto max-w-[560px] md:mx-0">
          <h2 className="font-title m-0 text-[29px] leading-tight md:text-[36px]">{preface.title}</h2>
          <p className="m-0 mt-1 flex flex-wrap items-baseline gap-x-3 text-[18px] text-ink-2"><span lang="ur" dir="rtl" className="font-arabic text-gold">{preface.urdu}</span>{preface.meaning}</p>
          {preface.parts.map((p) => (
            <div key={p.heading} data-part="" className="mt-4">
              <h3 className="font-title m-0 text-[20px] font-normal text-gold">{p.heading}</h3>
              <p className="meaning m-0 mt-0.5 text-[18px] leading-[1.5] md:text-[19px]">{p.text}</p>
            </div>
          ))}
          <p data-part="" className="meaning m-0 mt-4 text-[16px] text-ink-2">{source}</p>
        </div>
      </div>
      <div className="preface-foot flex shrink-0 items-center justify-center gap-x-5">
        <button onClick={onClose} className="min-h-12 px-2 text-[17px] whitespace-nowrap text-ink-2">Open the map</button>
        <button onClick={next} className="big whitespace-nowrap">Next</button>
      </div>
    </motion.section>
  )
}
