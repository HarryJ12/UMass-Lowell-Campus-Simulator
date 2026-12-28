import { meehan } from './meehan.js'
import { northDeck } from '../northGarage.js'
import { garageDeck } from '../southGarage.js'
import { park } from '../groundPaint.js'
// Ground plans are the imported rings. The 2023 MassGIS orthophoto gives field,
// skylight and roof positions. Vertical details and facade rhythms are inferred.
import { libraryKit } from './libraryHelpers.js'

export function garage(context) {
  const kit = libraryKit(context),
    { points: p, wall, slab, add, finish } = kit
  const { building: b } = context
  const floors = Math.max(3, Math.round(b.h / 3.22)),
    step = b.h / floors
  const chalk = '#ddd7c4',
    concrete = '#a59889',
    shadow = '#625d59'
  if (b.id === 'w558548706') northDeck(context, kit, step)
  if (b.id === 'w371252435') garageDeck(context, kit, step)
  slab(p, -3, 0.11, shadow)
  for (let i = 1; i <= floors; i++) slab(p, i * step - 0.34, i * step, chalk)
  for (let j = 0; j < p.length; j++) {
    const edge = wall(p[j], p[(j + 1) % p.length]),
      L = edge.length
    const north = b.id === 'w558548706',
      south = b.id === 'w371252435'
    const bays = Math.max(1, Math.round(L / 7.6))
    if (north && L > 20) {
      for (let x = -L / 2 + 0.72; x < L / 2; x += 1.53)
        edge.box(x, b.h * 0.5 + 1.73, 0.13, 0.21, b.h - 2.58, 0.56, '#eee8da')
      for (let y = step + 0.12; y < b.h; y += 0.45) {
        const trim = j === 8 && y < 3 * step ? 1 : 0
        edge.box(trim / 2, y, 0.05, L - trim, 0.067, 0.11, '#464747')
      }
    }
    if (south && [1, 7].includes(j)) {
      const w = j === 1 ? L - 0.39 : 8.45,
        u = (L - w) / 2
      edge.box(u, b.h * 0.5, 0.37, w, b.h + 1.76, 0.96, '#7da8ae')
      const cols = Math.ceil(w / 1.43)
      for (let i = 0; i <= cols; i++)
        edge.box(u + (i / cols - 0.5) * w, b.h * 0.5, 0.87, 0.099, b.h + 1.8, 0.21, '#385458')
      for (let i = 0; i < floors * 2 + 1; i++)
        edge.box(u, (i * step) / 2, 0.91, w, 0.11, 0.18, '#325358')
      for (const s of [-1, 1])
        edge.box(u + s * (w * 0.5 - 0.32), b.h * 0.5, 0.91, 0.67, b.h + 2, 0.83, chalk)
    }
    if (south && L > 50) {
      for (let x = -L / 2 + 0.6; x < L / 2; x += 1.47) {
        const bottom = j === 5 && Math.abs(x) > L / 2 - 4 ? 2 * step + 0.24 : b.h * 0.18
        edge.box(x, (b.h + bottom) / 2, 0.19, 0.25, b.h - bottom, 0.52, chalk)
      }
    }
    if (b.id === 'w214327817' && L > 12) {
      for (let i = 0; i < bays; i++)
        edge.box(((i + 0.5) * L) / bays - L / 2, b.h * 0.52, 0.08, 0.73, b.h + 0.7, 0.57, '#b4afa3')
      for (let i = 1; i < floors; i++) edge.box(0, step * i + 0.28, 0.16, L, 0.48, 0.37, '#a77964')
    }
    if (b.id === 'w97905640') {
      if (L > 35) {
        for (let x = -L / 2 + 0.69; x < L / 2; x += 1.48)
          edge.box(x, b.h * 0.54, 0.19, 0.197, b.h - 0.76, 0.55, '#c5c4ba')
        for (let i = 1; i < floors; i++)
          for (const dy of [0.95, 1.15, 1.35])
            edge.box(0, step * i + dy, 0.036, L, 0.034, 0.11, '#545b61')
      }
      if (j === 0 || j === 3) {
        const u = j === 3 ? L / 2 - 3.8 : 3.65 - L / 2
        const ground = context.heightAt(...p[(j + 1) % p.length]) - b.base
        const bottom = j === 3 ? ground + 4.1 : ground - 0.25,
          top = b.h + 1.6
        edge.box(u, (top + bottom) / 2, 0.31, 7.18, top - bottom, 0.87, '#9e4b37')
        edge.box(u, top + 0.1, 0.42, 7.45, 0.25, 1.26, chalk)
        edge.box(u - 1, (top + bottom) / 2, 0.79, 1.74, top - bottom, 0.14, '#344856')
        for (let i = 1; i <= floors; i++)
          if (i * step > bottom) edge.box(u - 1, i * step, 0.88, 1.76, 0.12, 0.18, chalk)
        if (j === 3) {
          edge.box(u, ground + 4.04, 0.75, 7.3, 0.68, 0.68, '#18395b')
          edge.sign('PARKING SERVICES', 6.92, ground + 4.04, 1.12, 'white', u)
          edge.box(u - 3.6, ground + 1.53, 0.11, 4.2, 4.48, 0.48, '#263e4b')
          for (let i = 0; i < 5; i++)
            edge.box(u - 5.68 + i, ground + 1.53, 0.4, 0.11, 4.48, 0.15, chalk)
        }
      }
    }
    for (let k = 0; k < bays; k++) {
      const x = (k / bays - 0.5) * L
      const gate = south && (j === 5 || j === 6) && k === 0
      if (north && j >= 6 && j <= 8 && !k)
        edge.box(x, (b.h + 3 * step) / 2, -0.4, 0.66, b.h - 3 * step, 0.85, concrete)
      else if (gate) edge.box(x, (b.h + 2 * step) / 2, -0.4, 0.66, b.h - 2 * step, 0.85, concrete)
      else edge.box(x, b.h * 0.5, -0.4, 0.66, b.h + 1.75, 0.85, concrete)
      for (let f = 0; f <= floors; f++) {
        if (f === 0 && k === Math.floor(bays / 2) && L > 25) continue
        const opening = north && f === 2
        if (opening && (j === 6 || j === 7)) continue
        const left =
          opening && j === 8 && !k
            ? 0.47
            : south && f === 1 && (j === 5 || j === 6) && k === 0
              ? 3.65
              : 0
        const right =
          opening && j === 5
            ? 0.12
            : south && f === 1 && (j === 4 || j === 5) && k === bays - 1
              ? 3.65
              : 0
        const span = L / bays - left - right
        edge.box(x + left + span / 2, f * step + 0.39, -0.18, span, 0.79, 0.22, chalk)
        edge.box(x + left + span / 2, f * step + 0.91, -0.14, span, 0.08, 0.085, shadow)
      }
    }
  }
  // North and East roofs have a long axis rotated relative to the street grid.
  const endpoints = {
    w558548706: [
      [-381, -851],
      [-313, -809],
    ],
    w214327817: [
      [295, -256],
      [337, -321],
    ],
    w97905640: [
      [24, -587],
      [44, -495],
    ],
    w371252435: [
      [-1362, 830],
      [-1339, 916],
    ],
  }[b.id]
  const axis = wall(...endpoints)
  for (let side of [-1, 1]) {
    for (let i = -axis.length / 2 + 4; i < axis.length / 2 - 3; i += 2.82) {
      axis.box(i, b.h + 0.018, side * 13.3, 0.089, 0.025, 4.8, '#fffbdf')
      axis.box(i, b.h + 0.019, side * 3.3, 0.089, 0.025, 4.8, '#fffbdf')
    }
  }
  for (let f = 0; f < floors; f++) {
    const ramp = new context.THREE.BoxGeometry(32, 0.31, 5.2).rotateZ(Math.atan(step / 32))
    const [[a, c], [u, v]] = endpoints
    ramp.rotateY(-Math.atan2(v - c, u - a)).translate((a + u) / 2, (f + 0.5) * step, (c + v) / 2)
    add(ramp, concrete)
  }
  const entrance = wall(
    ...p.reduce(
      (pair, a, j) => {
        const b = p[(j + 1) % p.length]
        return Math.hypot(a[0] - b[0], a[1] - b[1]) >
          Math.hypot(pair[0][0] - pair[1][0], pair[0][1] - pair[1][1])
          ? [a, b]
          : pair
      },
      [p[0], p[1]],
    ),
  )
  entrance.box(0, step + 0.22, 0.14, 13, 1.1, 0.33, '#10467a')
  entrance.sign(b.name, 11.6, step + 0.19, 0.32, 'white')
  return finish()
}

export function crossing(context) {
  const kit = libraryKit(context),
    { points: p, wall, slab, finish, add } = kit
  const { building: b } = context
  const high = b.id === 'w477047747',
    h = b.h,
    n = high ? 4 : 3
  const sill = '#d7d5c8',
    brick = '#974838',
    metal = '#30495d'
  slab(p, -2, h, high ? '#d5cfc0' : '#ba7864')
  slab(p, h, h + 0.32, '#dddeda')
  for (let j = 0; j < p.length; j++) {
    const edge = wall(p[j], p[(j + 1) % p.length]),
      L = edge.length
    if (L < 2) continue
    const curtain = high
      ? [5, 6, 7, 8, 9, 10, 11, 12, 29, 32].includes(j)
      : [0, 8, 12, 14, 15].includes(j)
    const bays = Math.max(1, Math.round(L / (curtain ? 1.61 : 3.25))),
      width = L / bays
    edge.box(0, h - 0.12, 0.13, L, 0.48, 0.48, sill)
    for (let i = 0; i < n; i++) {
      const y = (h * i) / n,
        step = h / n
      if (curtain || !i) edge.box(0, y + 0.22, 0.19, L, 0.42, 0.42, metal)
      for (let k = 0; k < bays; k++) {
        const x = -L / 2 + (k + 0.5) * width
        const glass = high
          ? i === 0
            ? '#335261'
            : ['#648394', '#7c969f', '#557586', '#79929f'][(k + 2 * i) % 4]
          : ['#3e647a', '#598198', '#6892a7', '#446982', '#375674'][(k * 3 + i) % 5]
        if (curtain || !i) {
          edge.box(x, y + 0.5 * step, 0.09, width - 0.04, step - 0.33, 0.16, glass)
          edge.box(
            x - width * 0.5,
            y + 0.5 * step,
            0.21,
            0.085,
            step,
            0.17,
            high ? '#97a6ab' : sill,
          )
          if (high && i) {
            edge.box(x, y + 0.18, 0.185, width, 0.72, 0.05, '#596f78')
            if (k % 3 === 0)
              edge.box(x - width * 0.5, y + 0.5 * step, 0.36, 0.087, step, 0.36, '#33576f')
          }
          edge.box(x, y + step * 0.69, 0.21, width, 0.09, 0.18, metal)
        } else {
          edge.box(x, y + step * 0.52, 0.07, width * (high ? 0.37 : 0.69), step * 0.59, 0.15, glass)
          edge.box(x, y + step * 0.21, 0.18, width * (high ? 0.42 : 0.75), 0.19, 0.42, sill)
          edge.box(x, y + step * 0.51, 0.17, 0.12, step * 0.59, 0.12, metal)
        }
      }
    }
  }
  if (high) {
    meehan(context, kit)
    const roof = wall([-369, -181], [-357, -200])
    roof.box(0, h + 0.54, 0, 21.6, 0.61, 11.7, '#658798')
    for (let k = -10; k <= 10; k += 1.45) roof.box(k, h + 0.88, 0, 0.1, 0.14, 11.7, sill)
    for (let k = -5; k <= 5; k += 1.5) roof.box(0, h + 0.88, k, 21.6, 0.14, 0.1, sill)
  } else {
    const roof = wall([-330, -149], [-310, -179])
    for (const side of [-1, 1])
      for (let i = -2; i <= 2; i++) roof.box(i * 4, h + 0.88, side * 3, 3, 1.2, 4, '#9c9f9d')
  }
  return finish()
}

// Pixel-to-metre transform for the private 195 by 210 m working crop.

const fence = [
  [146, 128],
  [285, 103],
  [360, 87],
  [401, 86],
  [451, 98],
  [492, 131],
  [519, 162],
  [541, 200],
  [578, 335],
  [504, 435],
  [470, 420],
]
export function ballpark(context) {
  const { points: p, wall, slab, finish, add } = libraryKit(context)
  const b = context.building
  b.top = b.base + 12
  b.h = 12
  slab(p, -3, 0.14, '#83766a')
  const lip = [
    [167, 283],
    [203, 461],
    [214, 481],
    [235, 495],
    [263, 500],
    [388, 477],
    [423, 443],
    [465, 426],
  ].map(park)
  const rear = [
    [69, 299],
    [106, 472],
    [125, 509],
    [162, 548],
    [225, 558],
    [425, 528],
    [454, 490],
    [506, 441],
  ].map(park)
  const blend = (i, t) => lip[i].map((q, j) => q + (rear[i][j] - q) * t)
  for (let j = 0; j < lip.length - 1; j++) {
    for (let k = 0; k < 18; k++) {
      const a = blend(j, k / 19),
        c = blend(j + 1, k / 19)
      const step = wall(a, c),
        y = 0.45 + k * 0.39
      slab([a, c, blend(j + 1, (k + 1) / 19), blend(j, (k + 1) / 19)], y - 0.42, y, '#c0b6a2')
      const blocks = Math.max(1, Math.round(step.length / 8))
      for (let i = 0; i < blocks; i++) {
        const width = step.length / blocks
        if (width < 1.5) continue
        step.box(
          (i + 0.5) * width - step.length / 2,
          y + 0.25,
          -0.34,
          width - 0.83,
          0.49,
          0.48,
          k % 5 ? '#254a61' : '#5a7685',
        )
      }
    }
    const back = wall(rear[j], rear[j + 1])
    back.box(0, 3.72, 0, back.length, 7.8, 0.64, '#944836')
    back.box(0, 7.74, 0, back.length, 0.42, 0.91, '#c7bfb5')
    for (let i = -back.length / 2; i < back.length / 2; i += 1.42)
      back.box(i, 8.46, 0, 0.07, 1.17, 0.07, '#444951')
    for (const y of [8.43, 8.96]) back.box(0, y, 0, back.length, 0.078, 0.078, '#474b51')
  }
  // Tie the entry to the back of the grandstand with a brick ticket lobby.
  const ticket = wall(p[5], p[6]),
    mid = 0.27 * ticket.length
  ticket.box(mid, 1.5, -5.8, 9.3, 6.6, 12.1, '#954932')
  ticket.box(mid, 4.85, -5.79, 9.73, 0.25, 12.59, '#bcae95')
  ticket.box(mid, 4.05, 0.35, 8.64, 0.96, 0.24, '#163b55')
  const center = p[5].map((x, i) => x + 0.77 * (p[6][i] - x))
  wall(
    center.map((x, i) => x + p[5][i] - p[6][i]),
    center.map((x, i) => x + p[6][i] - p[5][i]),
  ).sign('LeLACHEUR PARK', 6.9, 4.03, 0.489, 'white')
  for (const side of [-1, 1]) {
    ticket.box(mid + side * 3.31, 2.94, 1.06, 2.2, 0.29, 1.84, '#185192')
    ticket.box(mid + side * 3.31, 1.76, 0.32, 1.42, 1.69, 0.15, '#273f50')
    ticket.box(mid + side * 3.31, 0.91, 0.49, 1.7, 0.15, 0.54, '#ddcaaa')
  }
  // Masonry voussoirs above the main ticket windows.
  const angle = -Math.atan2(p[6][1] - p[5][1], p[6][0] - p[5][0])
  for (let i = 0; i < 23; i++) {
    const a = (Math.PI * (i + 0.5)) / 23
    const block = new context.THREE.BoxGeometry(0.46, 0.54, 0.39)
    block.rotateZ(a - Math.PI / 2).translate(3.35 * Math.cos(a), 4.69 + 3.35 * Math.sin(a), -0.36)
    add(block.rotateY(angle).translate(center[0], 0, center[1]), i === 11 ? '#e4d5bb' : '#994d35')
  }
  const booth = wall(park([92, 302]), park([128, 497]))
  booth.box(0, 9, 0, booth.length, 4, 6.2, '#aa5944')
  booth.box(0, 9.44, 3.14, booth.length, 1.9, 0.09, '#304e64')
  booth.box(0, 11.1, 0, booth.length + 0.63, 0.37, 7.43, '#dae0dc')
  const limits = fence.map(park)
  for (let i = 1; i < limits.length; i++) {
    const panel = wall(limits[i - 1], limits[i])
    panel.box(0, 0.32, 0, panel.length + 0.15, 4.5, 0.34, '#174438')
    panel.box(0, 2.6, 0, panel.length + 0.16, 0.14, 0.4, '#d4af30')
  }
  for (const point of [
    [172, 173],
    [198, 377],
    [363, 480],
    [478, 423],
    [551, 281],
  ]) {
    const [x, z] = park(point),
      tower = wall([x - 3, z], [x + 3, z])
    tower.box(0, 11.2, 0, 0.36, 25, 0.36, '#868e90')
    tower.box(0, 23, 0, 6.5, 2.2, 0.27, '#5b6267')
    for (let k = -3; k <= 3; k++)
      for (let i = 0; i < 2; i++) tower.box(k, 22.5 + i, 0.22, 0.69, 0.65, 0.34, '#ebead5')
  }
  return finish()
}
