// The drawn pieces: eight-pointed star, and the Al-Asr rosette.
// Al-Asr is about time, so the centre is drawn like an astrolabe, the instrument that told the time.
import { memo } from 'react'

export function starPoints(r, rot = 0) {
  const p = []
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8 + rot, R = i % 2 ? r * 0.765 : r
    p.push(`${(R * Math.sin(a)).toFixed(2)},${(-R * Math.cos(a)).toFixed(2)}`)
  }
  return p.join(' ')
}

export const Rosette = memo(function Rosette({ r, word }) {
  return (
    <g fill="none" stroke="var(--line)">
      <circle r={r} fill="var(--node)" strokeWidth="1.4" />
      <circle r={r * 0.87} strokeWidth=".8" />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * Math.PI) / 36, inner = i % 6 ? 0.915 : 0.87
        return <line key={i} x1={r * Math.sin(a)} y1={-r * Math.cos(a)} x2={r * inner * Math.sin(a)} y2={-r * inner * Math.cos(a)} strokeWidth={i % 6 ? 0.7 : 1.3} />
      })}
      <g className="turning"><polygon points={starPoints(r * 0.85, Math.PI / 8)} opacity=".4" /></g>
      <polygon points={starPoints(r * 0.85)} opacity=".95" />
      <circle r={r * 0.56} fill="var(--node)" strokeWidth=".9" />
      {word && <text className="ar" y={r * 0.13} fontSize={r * 0.37} textAnchor="middle" fill="var(--gold)" stroke="none">{word}</text>}
    </g>
  )
})
