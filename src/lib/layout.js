// Works out where every star sits, for tall (phone) and wide screens.
// Positions are in map units, with Al-Asr at 0,0.
import { branches, lessonsIn, placeOf, root } from './lessons.js'

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`

// A line is kept as one curve so it can be drawn from either end.
const curve = (a, c1, c2, b) => ({ forward: `M${pt(a)}C${pt(c1)} ${pt(c2)} ${pt(b)}`, back: `M${pt(b)}C${pt(c2)} ${pt(c1)} ${pt(a)}`, backTail: `C${pt(c2)} ${pt(c1)} ${pt(a)}` })
const arc = (a, b, bow) => {
  const q = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bow, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bow]
  const toward = (p) => [p[0] + (q[0] - p[0]) * (2 / 3), p[1] + (q[1] - p[1]) * (2 / 3)]
  return curve(a, toward(a), toward(b), b)
}
const bend = (a, b) => { const m = (a[1] + b[1]) / 2; return curve(a, [a[0], m], [b[0], m], b) }

export function buildLayout(wide) {
  const at = { [root.id]: { x: 0, y: 0, r: wide ? 104 : 74 } }
  const lines = {} // keyed by the star the line leads out to
  branches.forEach((b, i) => {
    const [sx, sy] = CORNERS[i]
    const home = { x: sx * (wide ? 330 : 112), y: sy * (wide ? 205 : 215), r: wide ? 25 : 21, sx, sy }
    at[b.id] = home
    lines[b.id] = { from: root.id, ...arc([0, 0], [home.x, home.y], sx * sy * 0.13) }
    let prev = b.id
    lessonsIn(b.id).forEach((l, n) => {
      const odd = n % 2
      const p = wide
        ? { x: home.x + sx * (200 + n * 185), y: home.y + (odd ? -75 : 75), r: 19, label: odd ? 'above' : 'below' }
        : { x: home.x - sx * (odd ? -92 : 92), y: home.y + sy * (118 + n * 104), r: 17, label: (home.x - sx * (odd ? -92 : 92)) > home.x ? 'left' : 'right' }
      p.n = placeOf(l.id) // its place in the course, not on the branch
      at[l.id] = p
      const a = [at[prev].x, at[prev].y], c = [p.x, p.y]
      lines[l.id] = { from: prev, ...(wide ? arc(a, c, (odd ? -0.14 : 0.14) * sx) : bend(a, c)) }
      prev = l.id
    })
  })
  return { at, lines, wide }
}

/** The stars from one lesson home to Al-Asr, nearest first. */
export function wayHome({ lines }, id) {
  const way = [id]
  while (lines[way.at(-1)]) way.push(lines[way.at(-1)].from)
  return way
}

/** The same way as one continuous line, for the light to travel along. */
export function wayHomePath(layout, id) {
  const way = wayHome(layout, id)
  const start = layout.at[id]
  return `M${pt([start.x, start.y])}` + way.slice(0, -1).map((s) => layout.lines[s].backTail).join('')
}

/** The part of the map each view should show: [left, top, right, bottom] plus zoom limits. */
export function frame(layout, route, finishedId) {
  const { at, wide } = layout
  const around = (ids, pad) => {
    const ps = ids.map((i) => at[i])
    return [Math.min(...ps.map((p) => p.x)) - pad[0], Math.min(...ps.map((p) => p.y)) - pad[1], Math.max(...ps.map((p) => p.x)) + pad[0], Math.max(...ps.map((p) => p.y)) + pad[1]]
  }
  if (finishedId) return { box: around(wayHome(layout, finishedId), wide ? [130, 130] : [96, 90]), max: 1.15, min: 0.3 }
  if (route.view === 'lesson') {
    const p = at[route.lesson], big = route.lesson === root.id
    const w = (big ? (wide ? 260 : 200) : 176), h = (big ? (wide ? 190 : 150) : 122)
    return { box: [p.x - w, p.y - h, p.x + w, p.y + h], max: 1.7, min: 0.4 }
  }
  if (route.view === 'opening' && !route.beat) return { box: wide ? [-190, -170, 190, 170] : [-120, -92, 120, 92], max: 1.3, min: 0.3 } // the preface: Al-Asr alone
  if (route.view === 'opening') return { box: wide ? [-470, -315, 470, 290] : [-190, -312, 190, 312], max: 1.3, min: 0.3 }
  if (route.view === 'branch') {
    const b = at[route.branch], ids = [route.branch, ...lessonsIn(route.branch).map((l) => l.id)]
    if (wide) return { box: around([...ids, root.id], [120, 120]), max: 1.2, min: 0.7, keep: b }
    const box = around(ids, [46, 62])
    // room for the branch name, which stands on the outer side
    if (b.sx < 0) box[0] = Math.min(box[0], b.x - 150); else box[2] = Math.max(box[2], b.x + 150)
    return { box, max: 1.2, min: 0.75, keep: b }
  }
  return { box: wide ? [-470, -315, 470, 315] : [-190, -312, 190, 312], max: 1.3, min: 0.3 }
}
