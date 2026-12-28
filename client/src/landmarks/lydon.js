import { railPath, railAt } from '../grinds.js'
import { libraryKit } from './libraryHelpers.js'

// UML's front elevation photograph (600-Lydon Library, tcm18-317972)
// shows ribbon clerestories, a lower glazed link to Alumni Hall, and
// five metal skylights. The stair axis follows the mapped footpath.
export default function lydon(context) {
  const { points: p, slab, wall, finish, add } = libraryKit(context)
  const brick = '#9c5543',
    shadow = '#643c36',
    stone = '#c8b8a3'
  const zinc = '#898e8d',
    roof = '#585c60',
    glass = '#30454b'
  const h = context.building.h
  const tower = p.slice(5, 19)
  const lobby = [...p.slice(0, 6), ...p.slice(18)]
  slab(tower, -2, h, brick)
  slab(tower, h, h + 0.18, roof)
  // The court doors are recessed into the low lobby, opposite Tong.
  // Keep the continuous brick header and the original roof outline.
  const a = p[20],
    b = p[22],
    length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const ux = (b[0] - a[0]) / length,
    uz = (b[1] - a[1]) / length
  const point = (u, d) => [(a[0] + b[0]) / 2 + ux * u + uz * d, (a[1] + b[1]) / 2 + uz * u - ux * d]
  const opening = [point(-2.65, 0), point(-2.65, -1.18), point(2.65, -1.18), point(2.65, 0)]
  const cut = (ring) => ring.flatMap((q) => (q === p[21] ? opening : [q]))
  const level = context.heightAt(...point(0, 0.52)) + 0.064,
    base = level - context.building.base
  slab(cut(lobby), -2, base + 3.55, brick)
  slab(lobby, base + 3.55, 6.6, brick)
  context.building.groundRing = cut(p)
  const [x, z] = point(0, -1.18)
  context.building.courtEntry = {
    x,
    z,
    nx: uz,
    nz: -ux,
    width: 5.3,
    landing: 1.71,
    count: 0,
    run: 0.34,
    step: 0.15,
    level,
    kind: 'courtyard',
  }
  const back = wall(opening[1], opening[2]),
    silver = '#c0c6c2'
  const frame = (u, y, d, w, h, t, color) => back.box(u, y + base, d, w, h, t, color)
  frame(0, -0.21, 0.855, 5.31, 0.42, 1.71, stone)
  frame(0, 1.76, 0.052, 5.3, 3.52, 0.12, '#202a2c')
  frame(0, 3.5, 0.8, 5.38, 0.13, 1.65, zinc)
  frame(0, 3.56, 1.59, 5.63, 0.17, 0.14, silver)
  for (const side of [-1, 1]) {
    frame(side * 1.82, 1.31, 0.13, 1.49, 2.53, 0.063, '#2f4856')
    frame(side * 2.58, 1.72, 0.18, 0.094, 3.44, 0.14, silver)
    frame(side * 0.529, 1.3, 0.18, 1.047, 2.59, 0.105, silver)
    frame(side * 0.529, 1.32, 0.242, 0.887, 2.27, 0.03, '#30475b')
    frame(side * 0.529, 1.57, 0.263, 0.185, 0.24, 0.016, '#e3e5d9')
    frame(side * 0.142, 1.13, 0.34, 0.038, 0.548, 0.043, stone)
    for (const y of [0.88, 1.38]) frame(side * 0.142, y, 0.297, 0.042, 0.034, 0.111, silver)
    frame(side * 1.07, 1.73, 0.165, 0.071, 3.46, 0.128, silver)
    for (const u of [0.54, 1.81])
      frame(side * u, 3.02, 0.122, u < 1 ? 0.99 : 1.42, 0.72, 0.073, '#516679')
    frame(side * 1.4, 3.424, 0.96, 0.48, 0.026, 0.23, '#fff0be')
  }
  for (const y of [0.06, 2.604, 3.43]) frame(0, y, 0.17, 5.25, 0.09, 0.126, silver)
  back.sign('LYDON LIBRARY', 3.77, base + 3.99, 1.23, '#eee7dd')
  slab(lobby, 6.6, 6.84, zinc)
  const front = wall(p[0], p[5])
  const size = front.length
  // Alumni Hall link. Dark bronze double doors flank a fixed center light.
  const metal = '#352d28',
    trim = '#ab9f8d'
  front.box(0, 2.53, 0.14, size - 0.58, 3.54, 0.18, metal)
  for (let i = -6; i <= 6; i++) {
    const u = i * 1.08
    front.box(u, 3.88, 0.25, 1.024, 0.59, 0.09, i % 3 ? '#708997' : '#a4a993')
    if (Math.abs(i) === 1 || Math.abs(i) === 2) continue
    front.box(u, 2.19, 0.24, 1.021, 2.69, 0.1, i % 2 ? '#384f59' : '#465a5a')
    front.box(u, 0.91, 0.3, 1.05, 0.095, 0.11, zinc)
    front.box(u, 3.51, 0.27, 1.09, 0.086, 0.2, trim)
  }
  for (const side of [-1, 1]) {
    const center = 1.62 * side
    front.box(center, 2.175, 0.31, 2.21, 2.79, 0.21, '#201f21')
    for (const hand of [-1, 1]) {
      const u = center + hand * 0.532
      front.box(u, 2.14, 0.435, 1.034, 2.69, 0.092, '#534437')
      front.box(u, 2.19, 0.492, 0.84, 2.29, 0.06, '#294859')
      front.box(u, 1.82, 0.54, 1.03, 0.124, 0.076, metal)
      front.box(u, 1.004, 0.534, 1.03, 0.29, 0.053, '#786e5d')
      front.box(u, 2.88, 0.532, 0.53, 0.075, 0.05, '#b6c4bd')
      front.box(u - hand * 0.35, 1.985, 0.632, 0.047, 0.66, 0.063, '#edca8e')
      for (const y of [1.7, 2.26]) front.box(u - hand * 0.35, y, 0.582, 0.048, 0.052, 0.17, trim)
    }
    front.box(center, 3.48, 0.5, 2.25, 0.14, 0.21, '#938a7c')
    front.box(center, 3.403, 0.57, 1.8, 0.025, 0.07, '#ffebae')
  }
  front.box(0, 4.26, 0.19, size, 0.15, 0.325, shadow)
  front.box(0, 6.61, 0.09, size, 0.29, 0.27, zinc)
  front.sign('M A R T I N   J.   L Y D O N   L I B R A R Y', 9.1, 5.32, 0.085)
  for (let i = -2; i <= 2; i++) {
    const u = i * 2.55
    front.box(u, 7.51, -1.27, 1.1, 1.4, 2.35, zinc)
    front.box(u, 7.53, -0.075, 0.86, 1.15, 0.08, '#56636b')
    const [x, z] = p[0],
      dx = (p[5][0] - x) / size,
      dz = (p[5][1] - z) / size
    const hood = new context.THREE.CylinderGeometry(
      0.62,
      0.62,
      2.55,
      16,
      1,
      false,
      Math.PI / 2,
      Math.PI,
    )
    hood
      .rotateX(Math.PI / 2)
      .scale(1, 0.68, 1)
      .rotateY(-Math.atan2(dz, dx))
    add(
      hood.translate(
        x + dx * (u + size / 2) - 1.26 * dz,
        8.19,
        z + dz * (u + size / 2) + 1.26 * dx,
      ),
      '#b0bcbd',
    )
    front.box(u, 4.68, 0.2, 0.23, 0.16, 0.4, '#443d39')
    front.box(u, 4.59, 0.24, 0.16, 0.03, 0.29, '#ffe7be')
  }

  // The three glazing bands on the long faces are interrupted by
  // brick spandrels below the continuous high strip of windows.
  const wallPairs = [
    [5, 7],
    [7, 9],
    [9, 12],
    [12, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [16, 17],
    [17, 18],
    [18, 5],
  ]
  for (const [a, b] of wallPairs) {
    const { box, length } = wall(p[a], p[b])
    box(0, h - 0.17, 0.07, length, 0.26, 0.24, zinc)
    box(0, -0.3, 0.035, length, 1.14, 0.14, shadow)
    if (length < 4) continue
    const bays = Math.max(1, Math.round(length / 5.5))
    const pitch = (length - 0.28) / bays
    for (let j = 0; j < 4; j++) {
      const top = ((j + 1) * h) / 4 - 0.65
      if (a === 18 && top < 7) continue
      box(0, top, 0.043, length - 0.15, 0.58, 0.105, glass)
      box(0, top + 0.32, 0.082, length, 0.08, 0.21, zinc)
      box(0, top - 0.33, 0.094, length, 0.095, 0.23, zinc)
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5 - bays / 2) * pitch
        box(u, top, 0.117, 0.075, 0.53, 0.08, zinc)
        if (j && k % 3 === 1) continue
        box(u, top - 1.37, 0.042, pitch - 0.17, 1.97, 0.1, j === 0 ? '#25363a' : '#45575c')
        box(u, top - 2.4, 0.115, pitch, 0.12, 0.28, zinc)
        for (const side of [-0.49, 0, 0.49]) {
          box(u + pitch * side, top - 1.37, 0.106, 0.088, 1.98, 0.125, zinc)
        }
      }
    }
  }
  const longWall = wall(p[9], p[12])
  longWall.box(0, h + 1.18, -8.1, 17.8, 2.1, 6.7, '#636762')
  longWall.box(0, h + 2.3, -8.1, 18.1, 0.17, 7, zinc)
  for (let i = -7; i <= 7; i++) {
    longWall.box(i, h + 1.25, -4.7, 0.08, 1.82, 0.16, roof)
  }
  // Low, wide stair treads and brick cheek walls border the entrance.
  const step =
    (context.building.base + 0.78 - context.heightAt(-568.8 + 0.717 * 5.1, -479.65 + 0.697 * 5.1)) /
    8
  context.building.stair = { step }
  for (let i = 0; i < 8; i++) {
    const top = 0.78 - i * step
    front.box(0, top / 2 - 0.5, 1.95 + i * 0.42, 10.9, top + 1, 0.43, stone)
    front.box(0, top - 0.065, 2.17 + i * 0.42, 10.91, 0.046, 0.035, '#8c8172')
  }
  front.box(0, 0.13, 0.86, 10.9, 1.3, 1.81, stone)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const u = side * 5.61,
        y = 1.42 - i * 2.8 * step
      front.box(u, y / 2 - 0.5, 0.94 + i * 1.68, 0.37, y + 1, 1.7, brick)
      front.box(u, y, 0.94 + i * 1.68, 0.42, 0.09, 1.71, shadow)
      front.box(u, y + 0.24, 0.94 + i * 1.68, 0.055, 0.48, 0.055, glass)
      railPath(
        ...[0.1, 1.78].map((d) =>
          railAt(front.at(u, d + i * 1.68), context.building.base + y + 0.52),
        ),
      )
      front.box(u, y + 0.49, 0.94 + i * 1.68, 0.06, 0.06, 1.68, glass)
    }
  }
  return finish()
}
