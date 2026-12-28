import { libraryKit } from './libraryHelpers.js'

// Local u runs toward University Ave in the view from Lydon. v points
// into the court. Retain the surveyed footprint at street level.
export default function tong(ctx) {
  const { points: p, slab, wall, add, finish } = libraryKit(ctx)
  const { THREE: T, building: b } = ctx
  const theta = Math.PI / 2 - 0.61,
    c = Math.cos(theta),
    s = Math.sin(theta)
  const at = (u, v) => [p[14][0] + u * c + v * s, p[14][1] - u * s + v * c]
  function box(u, y, v, w, h, d, color, angle = 0) {
    const [x, z] = at(u, v)
    add(new T.BoxGeometry(w, h, d).rotateZ(angle).rotateY(theta).translate(x, y, z), color)
  }
  const zinc = '#848a8e',
    shadow = '#414445',
    silver = '#cdd0cc',
    iron = '#313637'
  const glass = '#405668',
    warm = '#2756ff',
    roof = '#505454'
  const panels = ['#767b7f', '#91969a', '#666c70', '#828689', '#999d9f']
  const floors = [5.5, 10.15, 14.8, b.h]
  const mid = [p[0], at(41, -1.8), at(-16.6, -1.8), ...p.slice(23)]
  const top = [p[0], at(37.5, -3.25), at(-16.5, -3.25), ...p.slice(23)]
  const link = [at(-4.7, -1.8), at(-10.1, 27.25), p[21], p[22], at(-16.6, -1.8)]
  slab(p, -2.7, 5.5, shadow)
  slab(mid, 5.5, 14.8, zinc)
  slab(top, 14.8, b.h, zinc)
  slab(link, 5.5, 10.15, zinc)
  for (const [ring, h] of [
    [p, 5.5],
    [mid, 14.8],
    [top, b.h],
    [link, 10.15],
  ]) {
    slab(ring, h, h + 0.09, roof)
    for (let i = 0; i < ring.length; i++) {
      const edge = wall(ring[i], ring[(i + 1) % ring.length])
      edge.box(0, h, 0.04, edge.length + 0.06, 0.22, 0.26, silver)
    }
  }

  // Wrap the faceted reading room and the long low connector in glass.
  // Leave the two mapped door sets (edges 13 and 23) free of mullions.
  function windows(a, q, bottom, height, curtain = false, door = false) {
    const f = wall(a, q),
      L = f.length,
      count = Math.max(1, Math.round(L / (curtain ? 1.58 : 3.55))),
      pitch = L / count
    const y = bottom + height / 2
    f.box(0, bottom + height - 0.1, 0.12, L, 0.22, 0.32, silver)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * pitch - L / 2
      if (door && Math.abs(u) < 4.15) continue
      const w = curtain ? pitch - 0.04 : pitch * 0.55,
        h = height - (curtain ? 0.43 : 1.1)
      if (!curtain) f.box(u, y, 0.04, pitch - 0.035, height - 0.28, 0.12, panels[i % 5])
      f.box(u, y, 0.121, w, h, 0.077, (curtain ? i % 3 !== 0 : i % 5 === 2) ? warm : glass)
      f.box(u, y + h * 0.24, 0.19, w, 0.065, 0.092, iron)
      f.box(u - (curtain ? pitch / 2 : 0), y, 0.203, 0.079, h, 0.152, curtain ? zinc : iron)
      f.box(u, y - h / 2, 0.173, w, 0.087, 0.2, iron)
    }
  }
  for (const [i, j] of [
    [0, 2],
    [2, 6],
    [6, 7],
    [7, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [12, 13],
    [14, 15],
    [15, 16],
    [21, 22],
    [22, 23],
    [23, 24],
    [24, 25],
    [25, 26],
    [26, 0],
  ]) {
    const low = i === 0 ? -1.85 : i === 2 ? -0.68 : 0.05
    windows(p[i], p[j], low, 5.5 - low, i <= 15 || i === 23, i === 23)
  }
  for (const [ring, k] of [
    [mid, 1],
    [mid, 2],
    [top, 3],
    [link, 1],
  ]) {
    for (let j = 0; j < ring.length; j++) {
      if (ring === link ? j === 1 || j >= 3 : j === 1) continue
      windows(ring[j], ring[(j + 1) % ring.length], floors[k - 1], floors[k] - floors[k - 1])
    }
  }
  const street = wall(p[23], p[24])
  street.box(0, 3.69, 1.48, 8.54, 0.21, 3.63, zinc)
  street.box(0, 3.79, 3.27, 8.65, 0.14, 0.15, silver)
  for (const u of [-3.68, 3.68]) street.box(u, 1.67, 2.94, 0.14, 4, 0.14, iron)

  // Bent aluminium panels between tall paired windows. The atrium
  // steps sideways across the spandrels, as in the courtyard photograph.
  function band(lo, hi, k, v) {
    const count = Math.max(1, Math.round((hi - lo) / 3.7)),
      pitch = (hi - lo) / count
    const y = (floors[k] + floors[k - 1]) / 2
    for (let i = 0; i < count; i++) {
      const u = lo + (i + 0.5) * pitch
      for (let j = -1; j <= 1; j++)
        box(
          u + (j * pitch) / 3,
          y,
          v + 0.07,
          pitch / 3 - 0.023,
          4.46,
          0.15,
          panels[(i * 3 + j + 6 + k) % 5],
        )
      if ((i + k) % 6 === 1 && i > 0) continue
      box(u, y - 0.15, v + 0.187, 1.91, 3.44, 0.105, iron)
      for (const side of [-1, 1])
        box(
          u + 0.449 * side,
          y - 0.15,
          v + 0.25,
          0.831,
          3.29,
          0.058,
          (i + 2 * k) % 3 ? glass : warm,
        )
      box(u, y + 0.78, v + 0.3, 1.89, 0.058, 0.076, iron)
      box(u, y - 1.91, v + 0.29, 2.04, 0.094, 0.32, silver)
    }
  }
  for (let k = 1; k <= 3; k++) {
    const v = k === 3 ? -3.25 : -1.8,
      lo = k === 3 ? 5.5 : k === 2 ? 1 : -4.7,
      hi = k === 3 ? 21 : 16.5
    const left = k === 1 ? -4.7 : -16.45,
      right = k === 3 ? 37.5 : 41
    if (left < lo) band(left, lo, k, v)
    band(hi, right, k, v)
    const y = floors[k - 1],
      h = floors[k] - y,
      w = hi - lo
    box((left + right) / 2, y, v + 0.09, right - left, 0.29, 0.48, silver)
    box((hi + lo) / 2, y + h / 2, v + 0.08, w, h - 0.19, 0.13, warm)
    const steps = 28,
      run = 9.1,
      rise = h - 0.35,
      dir = k === 2 ? 1 : -1
    const center = k === 3 ? 12.2 : 9
    for (let j = 0; j < steps; j++) {
      const f = (j + 0.5) / steps
      box(
        center + dir * (f - 0.5) * run,
        y + 0.15 + f * rise,
        v + 0.24,
        run / steps + 0.019,
        0.156,
        0.18,
        '#dd6824',
      )
    }
    for (const lift of [-0.04, 0.94])
      box(
        center,
        y + 0.15 + rise / 2 + lift,
        v + 0.32,
        Math.hypot(run, rise),
        lift < 0 ? 0.24 : 0.055,
        0.1,
        lift < 0 ? '#b94c22' : iron,
        dir * Math.atan2(rise, run),
      )
    const panes = Math.round(w / 2.12)
    for (let j = 0; j <= panes; j++)
      box(lo + (j * w) / panes, y + h / 2, v + 0.436, 0.124, h, 0.18, zinc)
    for (const lift of [0.25, 3.37]) box((lo + hi) / 2, y + lift, v + 0.44, w, 0.088, 0.18, iron)
  }
  // Lobby canopy and glass corner. The entrance kit supplies the hardware.
  box(3.18, 3.52, 1.47, 6.6, 0.25, 3.31, iron)
  box(3.18, 3.67, 3.06, 6.68, 0.12, 0.18, silver)
  for (let i = 0; i < 6; i++) box(0.48 + 1.08 * i, 3.362, 1.68, 0.74, 0.045, 0.127, '#ffe2ac')
  box(1.74, 4.42, 0.267, 3.48, 1.45, 0.22, warm)
  box(1.74, 4.41, 0.416, 0.09, 1.42, 0.09, iron)
  const name = wall(at(6.51, 3.165), at(-0.15, 3.165))
  name.box(0, 3.55, 0, 6.66, 0.485, 0.08, shadow)
  name.sign('PULICHINO TONG BUSINESS CENTER', 6.2, 3.55, 0.052, '#ffffff')

  // Sloping clerestory rising toward the street above the set-back floor.
  const slope = Math.atan2(2.42, 18)
  for (let i = 0; i < 12; i++) {
    const u = 4.75 + 1.5 * i,
      h = 1 + ((u - 4) * 2.42) / 18
    box(u, b.h + h / 2, -11, 1.5, h, 6.1, shadow)
    box(u, b.h + h / 2, -7.89, 1.424, h - 0.21, 0.12, glass)
    box(u, b.h + h * 0.39, -7.78, 1.5, 0.08, 0.11, zinc)
  }
  box(13, b.h + 2.23, -11, 18.75, 0.23, 6.58, silver, slope)
  return finish()
}
