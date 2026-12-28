// Riverside elevation during construction. Offsets are relative to the open entrance.
// The steel frame, unfinished corners and screened stair tower follow the supplied photo.
export function olneyWorks({ T, f, u, h, floor, put, column }) {
  const steel = '#b8c2ca',
    rail = '#495861',
    ivory = '#dadbd4',
    blue = '#154a9b',
    shadow = '#202f3e',
    yellow = '#d49426'
  const box = (x, y, d, w, t, l, c) => f.box(x + u, y + floor, d, w, t, l, c)
  const post = (x, d, y, t, r, c) => column(f, x + u, d, y + floor, t, r, c)
  const brace = (x, y, d, w, t, r, c) => {
    put(
      f,
      x + u,
      y + floor,
      d,
      new T.BoxGeometry(Math.hypot(w, t), r, r).rotateZ(Math.atan2(t, w)),
      c,
    )
  }
  // Concrete piers, alternating windows and ribbed mechanical penthouse.
  for (let i = -2; i <= 2; i++) {
    const x = i * 5.18
    box(x + 2.59, 9.85, 0.47, 0.56, 21.4, 0.94, '#928679')
    for (let j = 0; j < 4; j++) {
      if (!j && Math.abs(i) < 2) continue
      const y = 2.31 + j * 4.85
      box(x, y, 0.12, 4.65, 4.8, 0.19, '#674538')
      box(x, y + 0.5, 0.26, 3.23, 2.19, 0.18, shadow)
      box(x, y + 0.52, 0.37, 3.01, 1.97, 0.07, '#496477')
      for (const d of [-0.93, 0, 0.93]) box(x, y + 0.5 + d, 0.43, 3.22, 0.065, 0.07, steel)
      box(x, y + 0.5, 0.43, 0.066, 2, 0.08, steel)
      box(x, y - 1.26, 0.38, 4.65, 1.42, 0.47, '#857c70')
      for (let k = -5; k <= 5; k++) box(x + 0.38 * k, y - 1.26, 0.62, 0.065, 1.38, 0.13, '#ada394')
    }
  }
  const parapet = h - floor - 20
  box(0.28, 20 + parapet / 2, 0.9, 26.95, parapet, 2, '#aca59b')
  for (let x = -12; x < 13; x += 1.53) {
    box(x, 19.84 + parapet * 0.5, 1.95, 0.9, parapet * 0.62, 0.12, '#26333c')
    box(x - 0.69, 19.98 + parapet * 0.5, 2.13, 0.19, parapet * 0.89, 0.75, '#beb8aa')
  }
  box(0, 3.44, 1.79, 9.6, 0.25, 4.24, shadow)
  box(0, 3.69, 3.82, 9.68, 0.51, 0.25, '#383e45')
  f.label('O L N E Y   S C I E N C E   C E N T E R', u, floor + 3.7, 3.98, 7.45, '#fefcf3')
  for (const x of [-4.5, 4.5]) post(x, 3.3, -0.5, 3.95, 0.107, steel)
  for (const x of [-3, -1, 1, 3]) box(x, 3.291, 2.7, 1.04, 0.05, 0.21, '#fff6c7')

  // Step the unfinished bays back along the angled fence. Only the two
  // elevated floors are enclosed. Leave the structure visible from below.
  for (let i = 0; i < 8; i++) {
    const x = 12.12 + i * 4.04
    const front = 0.76 - i * 0.82 + (i === 3 || i === 5 ? 0.25 : 0)
    const back = -21,
      depth = front - back,
      mid = (front + back) / 2
    const color = i < 2 ? ivory : i % 2 ? '#728357' : '#627752'
    for (const y of [6, 13.5, 21]) box(x, y, mid, 4.04, 0.36, depth, rail)
    for (let j = 0; j < 8; j++) box(x - 1.8 + j * 0.505, 5.68, mid, 0.096, 0.23, depth, steel)
    if (i % 2) {
      for (const d of [front - 4, back + 3]) box(x, 2, d, 0.78, 7.6, 0.94, '#b3aea1')
      box(x, 5.41, mid, 0.33, 0.53, depth, rail)
    }
    for (const s of [-1, 1]) box(x + s * 1.98, 13.5, mid, 0.08, 14.78, depth, color)
    box(x, 13.5, back, 4.04, 14.78, 0.21, '#627063')
    box(x, 13.5, front, 4.04, 14.78, 0.25, color)
    for (let j = 0; j < 10; j++) {
      const y = 6.23 + 1.5 * j
      box(x, y, front + 0.17, 4.04, 0.082, 0.13, i < 2 ? steel : rail)
      if (i < 2 || (i >= 6 && j >= 5)) continue
      for (const off of [-1.96, -0.96, 0.04, 1.04]) {
        box(x + off, y + 0.75, front + 0.26, 0.099, 1.5, 0.126, steel)
        box(x + off + 0.31, y + 0.19, front + 0.23, 0.17, 0.16, 0.24, rail)
      }
    }
    if (i < 2) box(x, 19.82, front + 0.22, 4.03, 2.08, 0.17, blue)
    box(x, 6.02, front + 0.28, 4.13, 0.31, 0.36, steel)
  }
  // Site notices on the public face of the barrier.
  for (const x of [7, 18, 32]) {
    const z = 2.6 - ((x - 5) * 6.5) / 32 + 0.17
    box(x, 1.32, z, 0.83, 1.05, 0.09, ivory)
    box(x, 1.61, z + 0.055, 0.77, 0.31, 0.04, '#bb3026')
    f.label('DANGER', u + x, floor + 1.62, z + 0.08, 0.71, '#ffffff')
    f.label('KEEP OUT', u + x, floor + 1.25, z + 0.08, 0.73, shadow)
  }
  for (const x of [5.4, 9.5]) {
    const z = 3.22 - (x - 5) * 0.2
    box(x, -0.23, z, 0.59, 0.19, 0.6, shadow)
    for (const [y, t, r1, r2, c] of [
      [0.09, 0.49, 0.221, 0.128, '#e25313'],
      [0.42, 0.18, 0.128, 0.096, ivory],
      [0.61, 0.2, 0.096, 0.055, '#e25313'],
    ]) {
      put(f, u + x, floor + y, z, new T.CylinderGeometry(r2, r1, t, 12), c)
    }
  }
  // Temporary steel access stair with alternating flights, ties and guardrails.
  for (let i = 0; i < 12; i++) {
    const y = i * 2.18,
      s = i % 2 ? 1 : -1
    box(7.66, y, 0.97, 4.29, 0.154, 1.85, rail)
    for (let j = 0; j < 11; j++)
      box(7.66 + s * (j - 5) * 0.303, y + (j + 0.5) * 0.198, 1.29, 0.308, 0.07, 0.86, '#999fa4')
    for (const t of [0.1, 0.98]) brace(7.66, y + t + 1.05, 1.77, 3.5, 2.18 * s, 0.055, steel)
    for (const t of [0.59, 1.12]) box(7.66, y + t, 1.89, 4.25, 0.048, 0.054, rail)
    brace(7.66, y + 1.09, 1.92, 4.2, -2.18 * s, 0.055, shadow)
  }
  for (const x of [5.51, 6.14, 9.18, 9.81]) post(x, 1.91, -0.6, 27.86, 0.064, rail)

  // Lift and materials behind the fence, clear of the public walkway.
  box(22, 1.05, -3.9, 4.65, 1.53, 2.06, yellow)
  for (const x of [20.4, 23.6])
    for (const d of [-4.9, -2.92]) {
      put(
        f,
        u + x,
        floor + 0.47,
        d,
        new T.CylinderGeometry(0.74, 0.74, 0.46, 16).rotateX(Math.PI / 2),
        shadow,
      )
    }
  brace(18.8, 2.84, -3.8, 7.09, -3.19, 0.5, yellow)
  box(15.22, 4.33, -3.9, 2, 0.42, 1.49, rail)
  for (let i = 0; i < 2; i++) {
    box(31, 1.34 * i - 0.14, -6.5, 6.1, 1.27, 2.5, i % 2 ? ivory : steel)
    for (const x of [29, 33]) box(x, 1.34 * i - 0.13, -5.22, 0.086, 1.31, 0.045, blue)
  }
}
