// Coburn from the lawn and the landing, 11:49 and 13:40 in the walking tour.
// A single stair serves the three arched bays. The upper portico spans two
// consecutive, nearly collinear map edges split by the centre of the walk.
export function coburn({ ctx, p, h, eaves, edge, floor, slab, add }) {
  const T = ctx.THREE,
    a = edge(p[15], p[0]),
    { box, pane, arch } = a
  const granite = '#bcae9b',
    cream = '#e4d6bb',
    grey = '#82796d',
    iron = '#302f2e'
  const roof = '#4b5159',
    sand = '#d7c7ac',
    dark = '#24353e'
  const span = a.L
  // Pitch the four edges to a flat ridge, preserving the survey roof height.
  function hip(face, half, d, w, lift) {
    const cross = (r, t) => [
      face.at(-r, d - t),
      face.at(r, d - t),
      face.at(r, d + t),
      face.at(-r, d + t),
    ]
    const low = cross(half, w),
      high = cross(half - lift * 1.52, w - lift * 1.52)
    const pos = []
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const pt = ([x, z], y) => [x, y, z]
      const A = pt(low[i], eaves + 0.08),
        B = pt(low[j], eaves + 0.08),
        C = pt(high[j], eaves + lift),
        D = pt(high[i], eaves + lift)
      pos.push(...A, ...B, ...C, ...A, ...C, ...D)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    add(g, roof)
    slab(high, eaves + lift - 0.08, eaves + lift, roof)
  }
  hip(a, 27.14, -13.4, 11.91, 2.46)
  hip(a, 16.91, -12.35, 12.94, h - eaves)
  for (const s of [-1, 1]) {
    const u = s * 12.45
    box(u, h - 0.37, -7.25, 2.43, 5.3, 2.68, sand)
    for (let i = -2; i <= 2; i++) box(u + i * 0.39, h + 0.62, -5.89, 0.12, 2.94, 0.12, granite)
    for (const y of [h + 1.88, h + 2.31]) box(u, y, -7.25, 2.81, 0.22, 3.08, cream)
  }
  for (const [y, t, d, c] of [
    [0.44, 1.45, 0.11, granite],
    [1.38, 0.22, 0.18, cream],
    [6.76, 0.22, 0.18, granite],
    [7.1, 0.19, 0.24, cream],
    [13.29, 0.27, 0.23, cream],
    [17.51, 0.33, 0.37, grey],
    [17.87, 0.38, 0.51, cream],
    [18.21, 0.22, 0.64, granite],
  ]) {
    box(0, y, d * 0.46, span + 0.28, t, d, c)
  }
  for (let j = 0; j < 57; j++) box(((j - 28) * span) / 57, 17.41, 0.21, 0.22, 0.25, 0.29, cream)
  for (let i = 0; i < 31; i++) pane(0, 1.64 + i * 0.515, 0.062, span, 0.022, '#ab9c89')
  function roundHead(x, y, r, depth) {
    arch(x, y, 0.104, 2 * r, r, dark)
    for (const [ri, ro, off, c] of [
      [r, r + 0.31, 0, granite],
      [r + 0.31, r + 0.42, 0.025, cream],
      [r - 0.075, r, 0.051, iron],
    ]) {
      const [X, Z] = a.at(x, depth + off)
      add(
        new T.RingGeometry(ri, ro, 24, 1, 0, Math.PI).rotateY(a.angle + Math.PI).translate(X, y, Z),
        c,
      )
    }
    for (let i = 1; i < 8; i++) {
      const phi = (i * Math.PI) / 8
      const [x0, z0] = a.at(x + (r + 0.16) * Math.cos(phi), depth + 0.02)
      add(
        new T.BoxGeometry(i === 4 ? 0.27 : 0.03, i === 4 ? 0.64 : 0.32, 0.115)
          .rotateZ(phi - Math.PI * 0.5)
          .rotateY(a.angle)
          .translate(x0, y + (r + 0.16) * Math.sin(phi), z0),
        i === 4 ? cream : grey,
      )
    }
    box(x, y, 0.155, 2 * r, 0.117, 0.18, iron)
    for (const s of [-1, 1]) {
      box(x + s * (r + 0.16), y, 0.2, 0.53, 0.24, 0.43, cream)
      pane(x + s * r * 0.37, y + r * 0.4, 0.133, 0.064, r * 0.87, iron)
    }
  }
  function window(x, y, w, t, arched = false) {
    pane(x, y, 0.082, w + 0.45, t + 0.36, granite)
    pane(x, y, 0.106, w + 0.16, t + 0.1, iron)
    pane(x, y, 0.133, w, t, '#405467')
    for (const v of [-0.23, 0.23]) pane(x + v * w, y, 0.162, 0.072, t, iron)
    for (const v of [-0.26, 0.19]) pane(x, y + v * t, 0.17, w, 0.082, iron)
    if (arched) roundHead(x, y + t * 0.5, w / 2, 0.24)
    else box(x, y + t / 2 + 0.16, 0.14, w + 0.43, 0.24, 0.26, cream)
    box(x, y - t / 2 - 0.14, 0.18, w + 0.45, 0.177, 0.38, cream)
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 4.52
    window(x, 9.45, 2.58, 3.53, true)
    if (Math.abs(j) > 1) window(x, 4.27, 1.71, 2.93)
    for (const s of [-1, 1]) window(x + s * 0.81, 15.29, 1.17, 2.1)
  }
  for (const x of [-4.52, 0, 4.52]) {
    const y = floor + 3.01
    pane(x, floor + 1.43, 0.077, 3.4, 3.17, dark)
    roundHead(x, y, 1.68, 0.34)
    for (const s of [-1, 1]) {
      const u = x + s * 1.89
      box(u, floor + 1.46, 0.17, 0.45, 3.15, 0.45, granite)
      for (const k of [0, 0.2, 2.78, 2.94]) box(u, floor + k, 0.23, 0.64, 0.135, 0.55, cream)
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const u = s * (7.19 + j * 0.34)
      box(u, floor - 0.38 - j * 0.39, 1.45 + j * 1.08, 0.36, 1.55, 1.19, granite)
      box(u, floor + 0.42 - j * 0.39, 1.45 + j * 1.08, 0.47, 0.118, 1.29, cream)
    }
  }
}
