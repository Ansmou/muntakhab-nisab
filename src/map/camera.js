// The camera: flies smoothly between places, and lets fingers or a mouse move the map.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { animate } from 'motion/react'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Smooth zoom-and-pan path (van Wijk & Nuij): long trips rise a little, travel, then settle.
function flight(a, b, width) {
  const w0 = width / a.k, w1 = width / b.k, dx = b.x - a.x, dy = b.y - a.y
  const d2 = dx * dx + dy * dy, d = Math.sqrt(d2), rho = 1.25, r2 = rho * rho
  if (d < 0.5) {
    const S = Math.log(w1 / w0) / rho
    return { S: Math.abs(S), at: (t) => ({ x: a.x + t * dx, y: a.y + t * dy, k: width / (w0 * Math.exp(rho * t * S)) }) }
  }
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d)
  const s0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), s1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (s1 - s0) / rho
  return {
    S,
    at: (t) => {
      const s = t * S, c = Math.cosh(s0), u = (w0 / (r2 * d)) * (c * Math.tanh(rho * s + s0) - Math.sinh(s0))
      return { x: a.x + u * dx, y: a.y + u * dy, k: (width * Math.cosh(rho * s + s0)) / (w0 * c) }
    },
  }
}

/** Turns "show this box inside this part of the screen" into a camera position. */
export function aim({ box, max, min, keep }, free, size) {
  const [l, t, r, b] = box
  const want = Math.min(free.w / (r - l), free.h / (b - t))
  const k = Math.max(min, Math.min(max, want))
  let cx = (l + r) / 2, cy = (t + b) / 2
  if (keep && want < min) { // too long to fit: stay near the branch star and let the person pan
    const half = [free.w / k / 2 - 60, free.h / k / 2 - 60]
    cx = Math.max(keep.x - half[0], Math.min(keep.x + half[0], cx))
    cy = Math.max(keep.y - half[1], Math.min(keep.y + half[1], cy))
  }
  return { x: cx - (free.x + free.w / 2 - size.w / 2) / k, y: cy - (free.y + free.h / 2 - size.h / 2) / k, k }
}

export function useCamera(target, size, onMove) {
  const svg = useRef(null), world = useRef(null), cam = useRef(null), run = useRef(null), last = useRef(null)

  const show = useCallback((c) => {
    cam.current = c
    world.current?.setAttribute('transform', `translate(${(size.w / 2 - c.x * c.k).toFixed(2)} ${(size.h / 2 - c.y * c.k).toFixed(2)}) scale(${c.k.toFixed(4)})`)
    onMove(c)
  }, [size.w, size.h, onMove])

  useLayoutEffect(() => {
    const key = `${size.w}x${size.h}`
    run.current?.stop()
    if (!cam.current || last.current !== key || reduced()) show(target)
    else {
      const f = flight(cam.current, target, size.w)
      if (f.S > 0.002) run.current = animate(0, 1, { duration: Math.max(0.7, Math.min(2, f.S * 0.8)), ease: [0.45, 0, 0.15, 1], onUpdate: (t) => show(f.at(t)) })
    }
    last.current = key
    // eslint-disable-next-line
  }, [target.x, target.y, target.k, size.w, size.h, show])

  // Drag, pinch and wheel
  useEffect(() => {
    const el = svg.current, fingers = new Map()
    let moved = 0
    const zoomAt = (px, py, factor) => {
      const c = cam.current, k = Math.max(0.3, Math.min(3, c.k * factor))
      const wx = c.x + (px - size.w / 2) / c.k, wy = c.y + (py - size.h / 2) / c.k
      show({ x: wx - (px - size.w / 2) / k, y: wy - (py - size.h / 2) / k, k })
    }
    const down = (e) => { if (!fingers.size) moved = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]) }
    const move = (e) => {
      const was = fingers.get(e.pointerId)
      if (!was) return
      const now = [e.clientX, e.clientY], dx = now[0] - was[0], dy = now[1] - was[1]
      moved += Math.hypot(dx, dy)
      if (moved < 7) return
      run.current?.stop()
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
      const c = cam.current
      const half = other ? 2 : 1
      show({ ...c, x: c.x - dx / c.k / half, y: c.y - dy / c.k / half })
      if (other) zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(1, Math.hypot(was[0] - other[0], was[1] - other[1])))
      fingers.set(e.pointerId, now)
    }
    const up = (e) => fingers.delete(e.pointerId)
    const click = (e) => { if (moved >= 7) { e.stopPropagation(); e.preventDefault(); moved = 0 } }
    const wheel = (e) => { e.preventDefault(); run.current?.stop(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0014)) }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
    }
  }, [show, size.w, size.h])

  return { svg, world }
}
