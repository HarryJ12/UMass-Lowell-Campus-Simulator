import { libraryKit } from './libraryHelpers.js'
import { tower } from '../riverview.js'

// The parking elevation has deep alternating returns. Keep the real 80
// corners, including the change in direction at the eastern stair core.
export default function riverview(ctx) {
  const { points: p, wall, slab, finish } = libraryKit(ctx)
  const brick = '#a95746',
    charcoal = '#535356',
    panel = '#efece4',
    trim = '#c8c8bf',
    seam = '#8e8e89',
    shadow = '#302d2b',
    glass = '#405563',
    steel = '#353838'
  slab(p, -1.1, 3.23, brick)
  slab(p, 3.23, 20.53, charcoal)
  slab(p, 20.53, 20.73, '#888780')
  const white = new Set([0, 17, 22, 30, 44, 50, 56, 66, 74])
  const red = new Set([8, 33, 36, 40, 45, 48, 54, 68, 72, 79])
  const doors = new Set(ctx.building.portals.map((row) => row[0]))
  for (let i = 0; i < p.length; i++) {
    const { length: L, box, sign } = wall(p[i], p[(i + 1) % p.length])
    const clad = white.has(i),
      masonry = red.has(i)
    const end = [0, 44, 45, 79].includes(i),
      h = clad ? 21.24 : masonry ? 20.94 : 20.74
    const base = end ? 13.72 : 3.23
    if (masonry || end) box(0, h / 2, 0, L, h, 0.09, brick)
    if (clad) {
      box(0, (h + base) / 2, 0.042, L, h - base, 0.09, panel)
      const n = Math.round(L / 1.65)
      for (let j = 0; j <= n; j++)
        box((j / n - 0.5) * L, (h + base) / 2, 0.095, 0.036, h - base, 0.02, seam)
      for (let j = 1; j < 6; j++)
        if (j * 3.45 >= base) box(0, j * 3.45, 0.095, L, 0.04, 0.018, seam)
    }
    box(0, h - 0.14, -0.12, L + 0.06, 0.32, 0.47, masonry ? brick : clad ? panel : charcoal)
    box(0, h + 0.029, -0.14, L + 0.13, 0.098, 0.64, trim)
    box(0, 0.08, 0.022, L, 0.42, 0.09, '#776f66')
    if (L < 3.2 || [1, 7, 9, 15, 18, 21, 23, 29, 31, 34, 35, 37, 39, 41, 43].includes(i)) continue
    const n = end ? 4 : Math.max(1, Math.round(L / 3.63))
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5 - n / 2) * L) / n
      const stripe = clad && (!end || j === 1 || j === 2)
      if (stripe) box(u, 11.99, 0.105, 1.9, 16.87, 0.042, '#555659')
      for (let k = 0; k < 6; k++) {
        if (!k && doors.has(i) && Math.abs(u) < 3.35) continue
        if (i === 26 && k === 5) continue
        const y = 1.83 + 3.43 * k
        const frame = stripe ? panel : '#d5cfc1'
        box(u, y, 0.125, 1.79, 1.97, 0.061, shadow)
        box(u, y, 0.164, 1.69, 1.87, 0.05, frame)
        box(u, y, 0.197, 1.54, 1.72, 0.026, (j + i + k) % 4 ? glass : '#506676')
        box(u, y, 0.227, 0.067, 1.76, 0.044, frame)
        box(u, y - 0.18, 0.227, 1.61, 0.064, 0.044, frame)
        box(u, y - 0.95, 0.154, 1.83, 0.086, 0.31, trim)
      }
    }
    if (i === 26) sign('RIVERVIEW SUITES', 10.4, 19.1, 0.18, panel)
    if (doors.has(i)) {
      const w = i === 19 || i === 63 ? 5.84 : 3.1
      box(0, 3.19, 1, w, 0.2, 2.1, steel)
      box(0, 3.56, 2.01, w, 0.6, 0.19, '#12448a')
      sign('RIVERVIEW SUITES', w * 0.94, 3.56, 2.118, '#ffffff')
    }
  }
  // A glazed, enclosed span over the tracks with a separate lift pavilion.
  const { length: L, box } = wall([-1526.8, 957.6], [-1519.7, 998.2])
  box(0, 8.76, 0, L, 3.48, 3.87, glass)
  box(0, 7.17, 0, L, 0.65, 4.11, trim)
  box(0, 6.79, 0, L, 0.16, 3.93, steel)
  box(0, 10.51, 0, L, 0.29, 4.21, seam)
  for (const s of [-1, 1]) {
    box(0, 8.07, s * 1.96, L, 0.089, 0.088, steel)
    for (let j = 0; j <= 23; j++) box((j / 23 - 0.5) * L, 8.94, s * 1.956, 0.11, 2.94, 0.15, trim)
  }
  slab(tower, -1.6, 12.19, panel)
  slab(tower, 12.2, 12.41, steel)
  for (let i = 0; i < 4; i++) {
    const { box, length, sign } = wall(tower[i], tower[(i + 1) % 4])
    for (let j = -3; j <= 3; j++) box((j * length) / 6, 5.9, 0.02, 0.043, 12.6, 0.05, seam)
    for (let j = 1; j <= 6; j++) box(0, j * 2, 0.021, length, 0.047, 0.053, seam)
    box(0, 12.21, 0.04, length + 0.44, 0.22, 0.44, trim)
    if (i !== 2) {
      box(-1.62, 5.8, 0.06, 3.26, 12.57, 0.13, glass)
      for (let j = 0; j < 4; j++) box(-1.62, 1.33 + j * 3.1, 0.16, 3.35, 0.52, 0.16, trim)
      box(-1.62, 5.8, 0.18, 0.086, 12.57, 0.08, panel)
    }
    if (i === 0) {
      box(1.66, 1.14, 0.11, 2.61, 3.42, 0.18, steel)
      for (const s of [-1, 1]) box(1.66 + s * 0.62, 1.12, 0.22, 1.16, 2.97, 0.094, glass)
      box(1.66, 2.92, 1, 4.97, 0.25, 2.23, steel)
      box(1.66, 10.18, 0.11, 2.84, 1.84, 0.14, '#124990')
      sign('UML', 13.7, 10.18, 0.192, '#ffffff', 1.66)
      sign('RIVERVIEW SUITES', 4.74, 3.38, 0.28, steel, 1.66)
    }
  }
  return finish()
}
