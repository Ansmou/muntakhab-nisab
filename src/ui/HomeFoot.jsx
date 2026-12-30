// Under the map at home: where to go on, and two small options, about the course and starting over.
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'

const small = 'pointer-events-auto min-h-11 px-2 text-[16px] text-ink-2 underline decoration-line underline-offset-4'

export default function HomeFoot({ carryOn, done, total, started, onAbout, onReset }) {
  const [asking, setAsking] = useState(false), keep = useRef(null), ask = useRef(null), asked = useRef(false)
  useEffect(() => {
    if (!asking) { if (asked.current) ask.current?.focus(); return }
    asked.current = true
    keep.current.focus()
    const key = (e) => { if (e.key === 'Escape') setAsking(false) }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [asking])
  return (
    <motion.div className="pointer-events-none fixed inset-x-0 bottom-3 z-10 flex min-h-[126px] flex-col items-center justify-end px-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.9, duration: 0.8 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
      {asking ? (
        <div role="alertdialog" aria-labelledby="reset-ask" className="flex flex-col items-center">
          <p id="reset-ask" className="m-0 mb-3 text-[18px] [text-wrap:balance]">{done ? `Clear your ${done === 1 ? 'finished lesson' : `${done} finished lessons`} and start over?` : 'Clear your place and start over?'} This cannot be undone.</p>
          <div className="flex items-center gap-x-4">
            <button ref={keep} onClick={() => setAsking(false)} className="big pointer-events-auto">Keep my place</button>
            <button onClick={onReset} className={small}>Start over</button>
          </div>
        </div>
      ) : (
        <>
          <button className="big pointer-events-auto" onClick={carryOn.go}>{carryOn.label}</button>
          <p className="m-0 mt-2 text-[16px] text-ink-2">{done === total ? 'You have finished every lesson' : done ? `${done} of ${total} lessons finished` : 'Or touch any star'}</p>
          <div className="flex gap-x-3">
            <button onClick={onAbout} className={small}>About this course</button>
            {started && <button ref={ask} onClick={() => setAsking(true)} className={small}>Start over</button>}
          </div>
        </>
      )}
    </motion.div>
  )
}
