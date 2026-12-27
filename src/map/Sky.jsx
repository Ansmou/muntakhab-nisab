// The quiet background: far stars and the turning sky plate of an astrolabe.
import { useEffect, useImperativeHandle, useRef } from 'react'

export default function Sky({ ref, theme, size }) {
  const canvas = useRef(null), cam = useRef({ x: 0, y: 0, k: 1 }), dirty = useRef(true)
  useImperativeHandle(ref, () => ({ move: (c) => { cam.current = c; dirty.current = true } }), [])

  useEffect(() => {
    const el = canvas.current, ctx = el.getContext('2d'), ratio = Math.min(2, devicePixelRatio || 1)
    el.width = size.w * ratio
    el.height = size.h * ratio
    const night = theme === 'night'
    const line = getComputedStyle(document.documentElement).getPropertyValue('--line').trim()
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const count = Math.round((size.w * size.h) / (night ? 4200 : 17000))
    const stars = Array.from({ length: count }, () => ({ x: rnd(), y: rnd(), s: rnd(), o: rnd(), p: rnd() * 6.28 }))
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame, drawn = 0
    dirty.current = true

    const draw = (time) => {
      frame = requestAnimationFrame(draw)
      if (!dirty.current && (still || time - drawn < 70)) return
      dirty.current = false
      drawn = time
      const t = still ? 0 : time / 1000, c = cam.current
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, size.w, size.h)
      // plate
      const grow = Math.pow(c.k, 0.35), cx = size.w / 2 - c.x * 0.22 * grow, cy = size.h / 2 - c.y * 0.22 * grow
      const R = Math.max(390, Math.min(size.w, size.h) * 0.72) * grow, turn = Math.PI / 2 + t / 45
      ctx.strokeStyle = line
      ctx.lineWidth = 0.8
      ctx.globalAlpha = night ? 0.13 : 0.2
      for (let i = 0; i < 9; i++) {
        const r = R * (1 - i * 0.1), off = (R - r) * 0.62
        ctx.beginPath()
        ctx.arc(cx + Math.cos(turn) * off, cy + Math.sin(turn) * off, r, 0, 6.2832)
        ctx.stroke()
      }
      // stars, nearer ones drift a little more
      ctx.fillStyle = night ? '#ffffff' : line
      const W = size.w + 80, H = size.h + 80
      for (const s of stars) {
        const depth = 0.03 + s.s * 0.07
        const x = ((((s.x * W - c.x * depth) % W) + W) % W) - 40, y = ((((s.y * H - c.y * depth) % H) + H) % H) - 40
        ctx.globalAlpha = (0.15 + s.o * 0.5) * (0.78 + 0.22 * Math.sin(t * (0.4 + s.s * 0.5) + s.p))
        const r = night ? 0.4 + s.s * s.s * 1.2 : 1.4 + s.s * 1.8
        ctx.beginPath()
        if (night) ctx.arc(x, y, r, 0, 6.2832)
        else { ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x, y, x + r * 1.6, y); ctx.quadraticCurveTo(x, y, x, y + r * 1.6); ctx.quadraticCurveTo(x, y, x - r * 1.6, y); ctx.quadraticCurveTo(x, y, x, y - r * 1.6) }
        ctx.fill()
      }
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [theme, size.w, size.h])

  return <canvas ref={canvas} className="fixed inset-0 h-full w-full" aria-hidden="true" />
}
