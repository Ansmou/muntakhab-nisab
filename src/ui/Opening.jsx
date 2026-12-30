// The opening: Al-Asr is read one phrase at a time, and the map grows out of its words.
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { root } from '../lib/lessons.js'

const beats = root.opening

export default function Opening({ beat, onBeat, onClose, onRead }) {
  const b = beats[beat - 1], last = beat === beats.length
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'ArrowRight' && !last) onBeat(beat + 1)
      if (e.key === 'ArrowLeft' && beat > 1) onBeat(beat - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  return (
    <motion.section aria-label="How the map grows out of Surah Al-Asr" className="opening fixed inset-x-0 bottom-0 z-10 flex flex-col items-center text-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.6 } }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
      <p lang="ar" className="verse m-0 max-w-[34ch] text-[19px] md:text-[23px]">
        {beats.filter((x) => x.arabic).map((x) => {
          const i = beats.indexOf(x), on = last || i === beat - 1
          return <span key={i} style={{ opacity: on ? 1 : i < beat ? 0.62 : 0.26, transition: 'opacity .8s' }}>{x.arabic} </span>
        })}
      </p>
      <div className="grid min-h-[132px] w-full max-w-[520px] place-items-center md:min-h-[124px]" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={beat} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <h2 className="font-title m-0 text-[25px] leading-tight [text-wrap:balance] md:text-[30px]">{b.english}</h2>
            <p className="meaning m-0 mt-2 text-[18px] text-ink-2 md:text-[19px]">{b.says}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-center gap-x-5">
        {last
          ? <button onClick={onClose} className="min-h-12 px-2 text-[17px] whitespace-nowrap text-ink-2">Open the map</button>
          : <button onClick={onClose} className="min-h-12 px-2 text-[17px] text-ink-2">Skip</button>}
        <button onClick={() => (last ? onRead() : onBeat(beat + 1))} className="min-h-12 rounded-full bg-btn px-7 text-[18px] font-medium whitespace-nowrap text-btn-ink transition-transform active:scale-95">{last ? 'Next: the story' : 'Next'}</button>
      </div>
    </motion.section>
  )
}
