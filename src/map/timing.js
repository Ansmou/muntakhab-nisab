// All the map's timings in one place. A guided tour can later drive the same
// moves by opening one address after another (see lib/route.js).
export const timing = {
  bloom: { type: 'spring', stiffness: 150, damping: 15 },
  line: 0.6,
  // one at a time: a line grows, then its star opens, then the next line starts
  lineDelay: (i) => 0.45 + i * 0.6,
  starDelay: (i) => 0.45 + i * 0.6 + 0.45,
  stepDelay: (i) => 0.7 + i * 0.12,
  light: { duration: 2.6, ease: [0.5, 0, 0.3, 1], delay: 0.9 },
}
