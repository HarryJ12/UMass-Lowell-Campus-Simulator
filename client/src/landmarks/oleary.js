import { libraryKit } from './libraryHelpers.js'

// The South Campus photograph (south-campus-oleary-2, tcm18-315120)
// shows the curved, board-formed concrete volume carried on piers,
// with a sheltered ground-level entrance and dark glazed bays.
export default function oleary(context) {
  const { points: p, slab, wall, finish } = libraryKit(context)
  const concrete = '#c6bdad',
    coping = '#dbd2bf',
    joint = '#958e81'
  const brick = '#8c4838',
    glass = '#30434a',
    framing = '#514e47'
  const h = context.building.h
  const portico = 3.55
  const upper = [...p.slice(0, 24), p[27]]
  const lower = p.slice(0, 14).concat([p[22], p[23], p[27]])
  context.building.groundRing = lower
  slab(lower, -2, portico, '#49413c')
  slab(upper, portico, h, concrete)
  slab(upper, h, h + 0.17, '#6e7273')
  // Glazed link to McGauvran, with an open plaza beneath (tour 9:25).
  const bridge = p.slice(23),
    deck = 4.25
  slab(bridge, deck - 0.34, deck, concrete)
  slab(bridge, deck, deck + 4.86, '#273944')
  slab(bridge, deck + 4.86, deck + 5.53, concrete)
  for (const [i, j] of [
    [23, 24],
    [24, 25],
    [26, 27],
  ]) {
    const a = wall(p[i], p[j]),
      n = Math.ceil(a.length / 1.72)
    for (let k = 0; k < n; k++) {
      const pitch = a.length / n,
        u = (k + 0.5) * pitch - a.length / 2
      a.box(u, deck + 2.44, 0.038, pitch - 0.082, 4.79, 0.086, k % 2 ? '#2d414a' : '#344854')
      a.box(u - pitch * 0.5, deck + 2.43, 0.113, 0.095, 4.89, 0.19, framing)
    }
    a.box(0, deck + 1.19, 0.128, a.length, 0.091, 0.167, framing)
    a.box(0, deck + 4.82, 0.07, a.length, 0.126, 0.196, framing)
  }
  const link = wall(p[26], p[27])
  for (const side of [-1, 1]) {
    link.box(side * 5.87, 1.53, -0.48, 0.47, 4.94, 0.55, concrete)
    link.box(side * 4.44, deck - 0.355, -2.47, 0.84, 0.06, 0.26, '#ffefd2')
  }
  const faces = [
    [0, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [8, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [12, 13],
    [22, 23],
    [23, 27],
    [27, 0],
  ]
  for (const [a, b] of faces) {
    const { length, box } = wall(p[a], p[b])
    box(0, h + 0.18, 0.05, length, 0.45, 0.27, coping)
    box(0, portico + 0.08, 0.095, length, 0.34, 0.52, concrete)
    const bays = Math.max(1, Math.round(length / 5.6))
    const pitch = length / bays
    const fullGlass = a === 8 || a === 9 || a === 12 || a === 22
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * pitch
      box(x, 1.72, 0.052, pitch - 0.16, 3.38, 0.12, '#202e32')
      box(x, 1.68, 0.14, 0.085, 3.45, 0.13, framing)
      box(x, 2.75, 0.155, pitch - 0.15, 0.08, 0.15, framing)
      for (let level = 0; level < 4; level++) {
        const floor = (h - portico) / 4
        const y = portico + floor * level
        box(x, y + floor * 0.61, 0.078, pitch - 0.27, floor * 0.76, 0.16, glass)
        box(
          x,
          y + floor * 0.17,
          0.125,
          pitch - 0.29,
          floor * 0.34,
          0.18,
          fullGlass ? '#27383f' : brick,
        )
        box(x, y + floor * 0.67, 0.22, 0.076, floor * 0.65, 0.095, framing)
        box(x, y + floor * 0.35, 0.19, pitch - 0.32, 0.087, 0.17, framing)
        box(x, y + 0.03, 0.19, pitch - 0.3, 0.16, 0.25, fullGlass ? framing : coping)
      }
      box(x - pitch / 2 + 0.17, h / 2 - 0.4, 0.25, 0.48, h + 0.98, 0.82, concrete)
    }
  }
  // Use all ten surveyed arc vertices. Thin vertical lines suggest
  // formwork and horizontal pour joints follow the curvature.
  for (let i = 13; i < 22; i++) {
    const { box, length } = wall(p[i], p[i + 1])
    for (let k = 0; k < 6; k++) {
      const x = length * (k / 6 - 0.5)
      box(x, (h + portico) / 2, 0.016, 0.022, h - portico, 0.04, joint)
    }
    for (let j = 0; j < 4; j++) {
      box(0, portico + (j * (h - portico)) / 4, 0.025, length, 0.043, 0.06, joint)
    }
    box(0, h + 0.14, 0.04, length + 0.035, 0.39, 0.31, coping)
    box(0, portico + 0.09, 0.05, length + 0.024, 0.17, 0.23, joint)
    if (i % 3 === 1) {
      box(-length / 2, 1.22, -0.49, 0.75, 4.66, 0.88, concrete)
      box(-length / 2, 1.17, -0.015, 0.64, 4.56, 0.08, coping)
    }
  }
  const drum = wall(p[16], p[19])
  drum.sign('O’LEARY  LIBRARY', 5.8, 4.92, 1.11, '#211e1b')
  const gate = wall(p[13], p[22])
  gate.box(0, 1.69, 0.12, gate.length - 0.2, 3.38, 0.3, '#1e2c32')
  for (let i = -4; i <= 4; i++) {
    const u = (i * gate.length) / 9
    gate.box(u, 1.71, 0.35, 0.105, 3.4, 0.18, framing)
    gate.box(u, 2.72, 0.35, gate.length / 9, 0.12, 0.18, framing)
    if (Math.abs(i) === 1) gate.box(u, 1.2, 0.5, 0.057, 0.67, 0.08, coping)
  }
  const parapet = wall(p[0], p[3])
  parapet.box(0, h + 1.08, -17, 16.2, 2, 8, '#898783')
  parapet.box(0, h + 2.15, -17, 16.6, 0.18, 8.4, '#585c60')
  for (const u of [-5.2, 0, 5.2]) {
    parapet.box(u, h + 1.1, -12.9, 4.35, 1.53, 0.26, '#545958')
    for (let i = 0; i < 5; i++) {
      parapet.box(u, h + 0.6 + i * 0.23, -12.71, 4.35, 0.06, 0.2, joint)
    }
  }
  return finish()
}
