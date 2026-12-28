import { olneyWorks } from './olney.js'
import { coburn } from './coburn.js'
import { mcgauvran } from './mcgauvran.js'
// Coordinates use the same street-facing frames as the facade and entry meshes.
// Decorations sit outside the walking lane. Inferred sizes are in metres.
export function details({
  ctx,
  b,
  key,
  style,
  tone,
  p,
  h,
  eaves,
  edges,
  edge,
  slab,
  door: f,
  mid: u,
  width,
  floor,
  add,
}) {
  const T = ctx.THREE,
    stone = '#d6c9b4',
    ivory = '#f3ecdb',
    iron = '#343c44',
    navy = '#1e4379',
    blue = '#1566b4',
    glass = '#264656'
  const ground = (face, x, d) => ctx.heightAt(...face.at(x, d)) - b.base
  function put(face, x, y, d, g, c) {
    const [X, Z] = face.at(x, d)
    add(g.rotateY(face.angle).translate(X, y, Z), c)
  }
  function column(face, x, d, y, t, r, c, r2 = r) {
    put(face, x, y + t / 2, d, new T.CylinderGeometry(r2, r, t, 16), c)
  }
  function shrub(face, x, d, r, t) {
    const y = ground(face, x, d)
    put(
      face,
      x,
      y + t * 0.42,
      d,
      new T.IcosahedronGeometry(1, 1).scale(r, t * 0.6, r),
      x % 2 > 1 ? '#476538' : '#385936',
    )
  }
  function cap(face, x, d, y, w, depth, rise, c) {
    const shape = new T.Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(0, rise)
    shape.lineTo(w / 2, 0)
    shape.closePath()
    put(face, x, y, d, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), c)
  }
  function hip(face, x, d, w, depth, rise) {
    put(
      face,
      x,
      eaves + 0.12 + rise / 2,
      d,
      new T.ConeGeometry(1, rise, 4)
        .rotateY(Math.PI / 4)
        .scale(w / Math.SQRT2, 1, depth / Math.SQRT2),
      '#545555',
    )
  }
  if (key === 'graduate') {
    // Projecting brick stair core at the corner opposite the café.
    const core = edges[21],
      entry = edges[18]
    core.box(0, h * 0.56, 0.08, core.L + 0.24, h * 1.18, 0.75, '#885440')
    core.box(0, h * 1.15, 0.08, core.L + 0.43, 0.21, 0.88, '#ccbeb0')
    edges[20].box(0, h * 0.56, 0.12, edges[20].L, h * 1.18, 0.56, '#825440')
    for (let i = 0; i < 54; i++)
      core.box(0, 0.2 + i * 0.28, 0.466, core.L + 0.24, 0.018, 0.024, '#ab7961')
    entry.box(5.21, 3.54, 0.51, 5.52, 1.27, 0.27, ivory)
    entry.label('GRADUATE & PROFESSIONAL', 5.21, 3.77, 0.67, 5.23, navy)
    entry.label('STUDIES CENTER', 5.21, 3.3, 0.67, 4.47, navy)
    for (let i = 0; i < 7; i++) shrub(entry, 3.3 + i * 0.71, 1, 0.54, 0.81)
  }
  function header(text, w, c, ink, t = 0.66, d = 1.6) {
    f.box(u, floor + 3.08 + t / 2, d / 2 - 0.06, w, t, d + 0.13, c)
    f.label(text, u, floor + 3.08 + t / 2, d + 0.023, w * 0.956, ink)
    for (const x of [-1, 0, 1])
      f.box(u + x * w * 0.31, floor + 3.07, d * 0.77, 0.28, 0.045, 0.24, '#ffe6b7')
  }
  function banner(face, x, y, w, t) {
    face.box(x, y, 0.35, w, t, 0.09, blue)
    face.label('UMass', x, y + t * 0.413, 0.41, w * 1.83, ivory)
    face.label('Lowell', x, y + t * 0.362, 0.411, w * 1.83, ivory)
    for (const i of [-1, 0, 1]) {
      face.pane(
        x,
        y + t * (i * 0.203 - 0.05),
        0.409,
        w * 0.79,
        t * 0.197,
        [navy, '#65a5c9', '#204477'][i + 1],
      )
      face.pane(x - w * 0.32, y + t * (i * 0.203 - 0.05), 0.414, w * 0.04, t * 0.156, '#efaa54')
    }
    face.pane(x, y - t * 0.42, 0.414, w * 0.75, 0.06, ivory)
  }
  if (key === 'olsen') {
    header('E V E R E T T   W.   O L S E N   H A L L', 10.2, '#cac1b2', '#343434', 0.61, 3.34)
    f.pane(u, floor + 2, 0.03, 5.36, 4, iron)
    for (const s of [-1, 1]) {
      f.box(u + s * 2.85, floor + 1.35, 0.58, 0.74, 3.46, 1.52, stone)
      f.box(u + s * 2.46, floor + 1.54, 0.57, 0.1, 3.08, 1.59, '#b5ad9e')
      for (let i = 0; i < 3; i++) shrub(f, u + s * (5.6 + i * 1.38), 2, 1.06, 1.7 + i * 0.63)
      const x = u + s * 6.4,
        y = ground(f, x, 4)
      for (let i = 0; i < 9; i++) {
        const r = 1.39 - i * 0.117
        put(
          f,
          x,
          y + 1.12 + i * 0.47,
          4,
          new T.IcosahedronGeometry(1, 1).rotateY(i).scale(r, 1.03, r),
          ['#304c2a', '#395635', '#375831'][i % 3],
        )
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = u - 3.32,
        d = 2 + i * 0.82,
        y = ground(f, x, d)
      put(f, x, y + 0.56, d, new T.TorusGeometry(0.37, 0.035, 5, 12, Math.PI), iron)
      for (const s of [-1, 1]) column(f, x + s * 0.37, d, y - 0.08, 0.64, 0.036, iron)
    }
    f.box(u + 3.6, ground(f, u + 3.6, 2) + 0.57, 2, 0.69, 1.14, 0.69, iron)
  }
  // The north walk passes Ball's side lettering before Perry's raised portal.
  if (key === 'ball') {
    f.box(u, floor + 3.12, 1.08, 5.24, 0.28, 2.29, '#899597')
    f.box(u, floor + 3.27, 1.08, 5.36, 0.07, 2.34, '#d4d3cb')
    f.label('BALL HALL', u - 3.32, floor + 2.12, 0.18, 4.39, iron)
    for (const side of [-1, 1]) {
      f.box(u + side * 2.08, floor + 1.46, 0.14, 0.22, 3.1, 0.39, '#9caaa9')
      for (let i = 0; i < 3; i++) shrub(f, u + side * (2.79 + i * 0.78), 0.82, 0.58, 0.99)
    }
  }
  if (key === 'perry') {
    const concrete = '#c9c5b8'
    f.box(u, floor + 3.97, 0.74, 4.6, 1.95, 1.69, concrete)
    f.box(u, floor + 4.96, 0.74, 4.72, 0.14, 1.78, ivory)
    f.box(u, floor + 3, 0.74, 4.63, 0.1, 1.74, '#999582')
    f.label('P E R R Y', u, floor + 4.31, 1.603, 6.84, iron)
    f.label('H A L L', u, floor + 3.7, 1.603, 6.84, iron)
    for (const side of [-1, 1]) {
      const x = u + side * 2.04
      f.box(x, floor + 1.36, 0.65, 0.44, 3.34, 1.51, concrete)
      for (let j = 0; j < 4; j++) {
        f.box(x + side * 0.19, floor - 0.54 - j * 0.29, 1.34 + j * 0.68, 0.34, 1.78, 0.68, concrete)
      }
    }
    for (let i = 0; i < 6; i++) shrub(f, u + 3.03 + i * 0.92, 1.36, 0.73, 1.18)
  }
  if (key === 'rec') {
    f.pane(u, floor + 1.48, 0.15, 4.41, 3.04, '#18283d')
    f.box(u, floor + 3.42, 1.05, 5.1, 0.89, 2.56, '#1d353e')
    for (let i = -1; i < 2; i++) column(f, u + i * 1.61, 1.82, floor + 2.94, 0.06, 0.093, '#fff4d0')
    for (let i = 5; i <= 10; i++) {
      const a = edges[i]
      for (let k = -1; k <= 1; k++) shrub(a, k * a.L * 0.32, 1.7, 0.88, 1.27)
      if (i % 2 === 0) {
        const y = ground(a, 0, 2.55)
        a.box(0, y + 1.48, 2.55, 0.71, 3, 0.71, tone)
        a.box(0, y + 3.02, 2.55, 0.85, 0.12, 0.85, stone)
        column(a, 0, 2.55, y + 3, 1.21, 0.083, iron)
        column(a, 0, 2.55, y + 4, 0.39, 0.2, '#d6e2dc')
        column(a, 0, 2.55, y + 4.37, 0.13, 0.39, iron, 0.09)
      }
    }
    const wing = edges[13]
    wing.label('CAMPUS  RECREATION  CENTER', 0, h * 0.455, 0.32, 13.2, stone)
    for (let x = -wing.L / 2 + 2.1; x < wing.L / 2 - 0.56; x += 0.68)
      shrub(wing, x, 0.66, 0.55, 0.87)
  }
  if (key === 'mcgauvran')
    mcgauvran({ ctx, b, edges, h, add, door: f, floor, put, column, shrub, ground })
  if (key === 'weed') {
    banner(edges[0], 0, h * 0.66, 2.1, 7.3)
    const a = edges[31]
    a.box(0, 1.86, 0.46, a.L, 4.24, 1.24, '#78878b')
    for (let x = -a.L / 2; x < a.L / 2; x += 0.64) a.box(x, 1.92, 1.13, 0.082, 3.85, 0.14, stone)
    a.box(0, 4, 1.01, a.L + 0.2, 0.55, 2.23, stone)
    a.box(0, 4, 2.18, 4.35, 0.52, 0.11, blue)
    a.label('BOOKSTORE', 0, 4, 2.25, 4.26, ivory)
    f.box(u, floor + 3.1, 0.81, 7.5, 0.41, 2.1, stone)
  }
  if (key === 'falmouth' || key === 'dandeneau' || key === 'shah') {
    const y = floor + 2.84
    f.arch(u, y, 0.24, 3.97, 1.59, '#b88959')
    f.arch(u, y, 0.26, 3.59, 1.42, '#312e26')
    f.arch(u, y, 0.28, 3.22, 1.21, '#21323b')
    for (const s of [-1, 1]) f.box(u + 1.81 * s, floor + 1.48, 0.23, 0.28, 3, 0.47, '#ce9e65')
    const name = { falmouth: 'F A L M O U T H', dandeneau: 'D A N D E N E A U', shah: 'S H A H' }[
      key
    ]
    f.label(name, u, y + 1.95, 0.32, 5.3)
    if (key === 'dandeneau')
      for (const a of [edges[1], edges[8]])
        for (const s of [-1, 1]) a.box(s * (a.L / 2 - 0.24), h / 2, 0.19, 0.55, h, 0.51, tone)
  }
  if (key === 'olney') olneyWorks({ T, f, u, h, floor, put, column })
  if (key === 'alumni') {
    const a = edges[6]
    hip(a, 0, -7.2, 22, 15.1, 2.25)
    // White pediment and paired double-hung windows on the library side.
    const g = edge(p[12], p[14])
    g.box(0, eaves / 2, 0.22, g.L, eaves, 0.16, tone)
    cap(g, 0, 0.27, eaves, g.L + 0.36, 0.28, 2.48, ivory)
    cap(g, 0, 0.57, eaves + 0.16, g.L - 1.35, 0.06, 1.92, tone)
    g.box(0, eaves, 0.43, g.L + 0.39, 0.27, 0.51, ivory)
    g.arch(0, eaves + 0.39, 0.68, 0.88, 0.86, ivory)
    g.arch(0, eaves + 0.39, 0.69, 0.73, 0.7, iron)
    for (const side of [-1, 1]) {
      g.box(side * (g.L / 2 - 0.21), eaves / 2, 0.42, 0.37, eaves, 0.36, ivory)
      for (const x of [1.85])
        for (const y of [2.32, 5.82]) {
          g.box(side * x, y, 0.36, 1.4, 2.32, 0.12, ivory)
          g.box(side * x, y, 0.45, 1.17, 2.09, 0.09, glass)
          g.box(side * x, y - 1.18, 0.49, 1.55, 0.12, 0.33, stone)
          for (let i = -2; i <= 2; i++)
            g.box(side * x, y + i * 0.36, 0.51, 1.19, 0.033, 0.035, ivory)
          for (let i = -1; i <= 1; i++) g.box(side * x + i * 0.3, y, 0.51, 0.03, 2.1, 0.04, ivory)
        }
    }
    for (const [y, t, r, r2, c] of [
      [0, 2.8, 1.76, 1.76, ivory],
      [2.8, 0.21, 2, 2, stone],
      [3, 2, 1.24, 1.24, ivory],
      [5, 1.54, 1.59, 0.18, '#47585d'],
      [6.5, 0.86, 0.05, 0.05, iron],
    ]) {
      add(new T.CylinderGeometry(r2, r, t, 8).translate(-565, eaves + 1.7 + y + t / 2, -496.5), c)
    }
    for (let j = 0; j < 4; j++) {
      const rot = (j * Math.PI) / 2 + a.angle
      function dial(g, d, y, c) {
        add(
          g
            .translate(0, eaves + y, d)
            .rotateY(rot)
            .translate(-565, 0, -496.5),
          c,
        )
      }
      dial(new T.CircleGeometry(0.71, 24), 1.78, 3.46, iron)
      dial(new T.CircleGeometry(0.62, 24), 1.79, 3.46, ivory)
      dial(new T.BoxGeometry(0.065, 0.54, 0.04), 1.81, 3.7, iron)
      dial(new T.BoxGeometry(0.44, 0.073, 0.04).translate(0.2, 0, 0), 1.81, 3.46, iron)
      dial(new T.BoxGeometry(0.71, 1.54, 0.12), 1.22, 5.65, iron)
    }
  }
  if (key === 'wilder' || key === 'broadway') {
    hip(f, 0, key === 'wilder' ? -6.15 : -7.2, f.L + 0.8, key === 'wilder' ? 13 : 15, 2.83)
    cap(f, 0, 0.42, eaves, 4.7, 5.5, 1.92, ivory)
    cap(f, 0, 0.54, eaves + 0.22, 5.08, 5.53, 1.91, '#494646')
    f.pane(0, eaves + 0.66, 0.444, 0.62, 0.67, glass)
    if (key === 'broadway') {
      add(
        new T.CylinderGeometry(2.44, 2.44, 1.22, 8).translate(-1111.7, eaves - 0.29, 740.3),
        ivory,
      )
      add(new T.ConeGeometry(2.74, 4.8, 8).translate(-1111.7, eaves + 2.68, 740.3), '#494449')
      cap(f, u, 2.27, floor + 3.25, 4.27, 2.44, 1.4, ivory)
      for (const s of [-1, 1]) column(f, u + s * 1.81, 1.91, floor - 0.62, 3.9, 0.12, ivory)
    }
  }
  if (key === 'allen') {
    for (const i of [11, 20, 23]) {
      const a = edges[i]
      cap(a, 0, 0.16, h, a.L + 0.24, 7, 2.28, tone)
      cap(a, 0, 0.38, h + 0.19, a.L + 0.83, 7.35, 2.46, '#484846')
      a.pane(0, h + 0.8, 0.25, 0.69, 0.66, glass)
    }
    for (const x of [-4, 4]) edges[11].box(x, h + 1.5, -3.5, 1.11, 4.4, 0.98, tone)
    cap(f, u, 1.54, floor + 3.11, 3.35, 2.52, 0.91, stone)
  }
  if (key === 'leitch') {
    const top = eaves - 0.6,
      y = floor + 3.43
    f.box(u, (top + y) / 2, 0.21, 4.6, top - y, 0.46, glass)
    for (let i = -2; i <= 2; i++)
      f.box(u + i * 1.1, (top + y) / 2, 0.47, 0.086, top - y, 0.11, ivory)
    for (let i = 0; i <= 6; i++) f.box(u, y + ((top - y) * i) / 6, 0.48, 4.59, 0.094, 0.09, ivory)
    for (const s of [-1, 1]) {
      put(
        f,
        u + s * 1.95,
        y + 0.27,
        1.62,
        new T.BoxGeometry(4, 0.24, 3.67).rotateZ(s * 0.14),
        ivory,
      )
      column(f, u + s * 3.28, 2.84, floor - 0.53, 4.53, 0.112, ivory)
    }
    f.box(u, y - 0.21, 1.57, 4.71, 0.39, 3.75, ivory)
    f.label('LEITCH HALL', u, y - 0.21, 3.46, 4.53, iron)
  }
  if (key === 'donahue') {
    header('DONAHUE HALL', 7.2, tone, ivory, 0.81, 1.39)
    for (const s of [-1, 1]) {
      f.box(u + s * 3.25, floor + 1.29, 0.68, 0.69, 3.64, 1.51, tone)
      for (let j = 0; j < 5; j++) shrub(f, u + s * (4.4 + j * 0.86), 1.36, 0.66, 0.81)
    }
    for (let j = 1; j < 5; j++) {
      const y = floor + 3.97 + ((j - 0.5) * (h - floor - 4)) / 4,
        t = (h - floor - 4) / 4
      f.box(u, y, 0.55, 4.54, t, 1.23, tone)
      f.box(u, y - t * 0.43, 0.66, 4.72, 0.15, 1.36, stone)
      for (let i = -1; i <= 1; i++) {
        f.pane(u + i * 1.21, y, 1.18, 1.22, t * 0.71, ivory)
        f.pane(u + i * 1.21, y, 1.19, 1.1, t * 0.64, glass)
        f.pane(u + i * 1.21, y, 1.2, 1.15, 0.07, ivory)
      }
    }
  }
  if (key === 'bourgeois') {
    header(key.toUpperCase() + ' HALL', 7.1, stone, iron, 0.62, 2.55)
    for (const s of [-1, 1]) f.box(u + s * 3.16, floor + 1.24, 2.05, 0.49, 3.68, 0.66, tone)
  }
  if (key === 'sheehy') {
    const taupe = '#ad907a'
    for (const s of [-1, 1]) {
      f.box(u + s * 2.79, h * 0.49, 0.44, 1.09, h + 1.06, 0.99, taupe)
      f.box(u + s * 2.79, h + 0.4, 0.49, 1.32, 0.27, 1.22, stone)
    }
    for (let i = 0; i < 4; i++)
      f.box(u, floor + 3.16 + i * 0.41, 0.45, 5.34 - 0.78 * i, 0.42, 1.13, taupe)
    f.label('SHEEHY HALL', u, floor + 3.38, 1.04, 4.97)
  }
  if (key === 'wannalancit') {
    edges[54].label('W A N N A L A N C I T   M I L L S', 0, h - 1, 0.16, 20, ivory)
    header('WANNALANCIT MILLS', 6.2, iron, ivory)
  }
  if (key === 'riverhawk') {
    // The door faces across the stairwell from the short end of the wing.
    const jamb = edge(p[0], p[2]),
      y = ctx.heightAt(...p[0]) - b.base + 1.36
    jamb.arch(0, y, 0.15, 3.05, 1.51, '#793c30')
    jamb.arch(0, y, 0.17, 2.69, 1.34, '#1c2227')
  }
  if (key === 'boott') {
    const a = edges[114]
    a.box(0, h + 2.68, -4, 6.44, 5.65, 6.44, tone)
    a.box(0, h + 5.55, -4, 6.7, 0.39, 6.7, stone)
    for (let i = -1; i <= 1; i++) a.box(i * 1.67, h + 3.08, -0.73, 1.11, 3.68, 0.17, glass)
    put(a, 0, h + 7.81, -4, new T.ConeGeometry(4.85, 4.33, 4).rotateY(Math.PI / 4), '#465553')
  }
  if (key === 'dome') {
    add(
      new T.SphereGeometry(12.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
        .scale(1, 0.5, 1)
        .translate(-413.1, eaves + 0.05, -675),
      '#deded6',
    )
    add(new T.CylinderGeometry(0.46, 0.62, 13, 12).translate(-407, h + 3.5, -673), ivory)
  }
  if (key === 'annex' || key === 'southplant') {
    const gas = key === 'annex'
    for (const x of gas ? [-3, 0, 3] : [0]) {
      column(
        f,
        x,
        -5,
        h,
        gas ? 11 : 18,
        gas ? 0.81 : 1.6,
        gas ? '#b3b7b3' : tone,
        gas ? 0.72 : 1.12,
      )
      for (let i = 0; i < 4; i++)
        column(f, x, -5, h + (gas ? 10.5 : 17.5) - i * 0.51, 0.15, gas ? 0.82 : 1.26, iron)
    }
  }
  if (key === 'saab') {
    f.box(0, h - 0.26, 0.38, f.L + 0.87, 0.54, 1.17, '#a44731')
    f.box(u, floor + 3.44, 1.21, 8.61, 0.25, 3.2, iron)
    // Ground-level glazing on the angled return at the end of the library walk.
    const lobby = edges[17],
      sill = ground(lobby, 0, 0.5),
      frame = '#9eada9'
    function windows(face, start, end) {
      const span = end - start,
        mid = (start + end) / 2,
        n = Math.ceil(span / 1.54)
      if (span < 0.08) return
      face.box(mid, sill + 1.81, 0.117, span, 3.74, 0.16, glass)
      for (let i = 0; i < n; i++) {
        face.box(
          start + ((i + 0.5) * span) / n,
          sill + 3.19,
          0.207,
          span / n,
          0.88,
          0.046,
          '#628e8f',
        )
      }
      for (let i = 0; i <= n; i++)
        face.box(start + (i * span) / n, sill + 1.86, 0.247, 0.088, 3.82, 0.134, frame)
      for (const [y, h] of [
        [0.12, 0.24],
        [2.72, 0.11],
        [3.73, 0.18],
      ])
        face.box(mid, sill + y, 0.25, span, h, 0.138, frame)
    }
    const center = (0.41957 - 0.5) * lobby.L
    windows(lobby, -lobby.L / 2, center - 3.2)
    windows(lobby, center + 3.2, lobby.L / 2)
    windows(edges[16], -edges[16].L / 2, edges[16].L / 2)
    windows(edges[15], edges[15].L / 2 - 5.8, edges[15].L / 2)
    lobby.box(0, sill + 3.82, 0.84, lobby.L + 0.14, 0.205, 1.95, frame)
  }
  if (key === 'suites') {
    // Hawk's Nest wraps the corner facing the ballpark.
    for (const a of [edges[32], edges[33]]) {
      const w = Math.min(16, a.L),
        c = (w - a.L) / 2,
        y = ground(a, c, 0.45)
      a.box(c, y + 1.52, 0.21, w, 4.1, 0.53, glass)
      for (let i = 0; i <= 12; i++)
        a.box(c + (i / 12 - 0.5) * w, y + 1.72, 0.5, 0.089, 3.82, 0.135, iron)
      a.box(c, y + 2.79, 0.51, w, 0.104, 0.16, iron)
      a.box(c, y + 3.68, 0.4, w, 0.94, 0.84, '#154e87')
      a.label('HAWK’S NEST', c, y + 3.71, 0.84, 10.86, ivory)
      a.box(c, y + 4.2, 0.47, w, 0.096, 1.04, stone)
    }
    f.box(u, floor + 3.14, 1.48, 6.35, 0.38, 3.23, iron)
    f.label('UNIVERSITY SUITES', u, floor + 3.14, 3.11, 5.92, ivory)
  }
  if (key === 'manning') {
    f.box(u, floor + 3.39, 1.56, 8.6, 0.14, 3.7, '#699eac')
    for (let i = -4; i <= 4; i++) f.box(u + i, floor + 3.26, 1.56, 0.064, 0.24, 3.88, stone)
    for (const s of [-1, 1]) f.box(u + s * 4, floor + 1.3, 3, 0.135, 3.79, 0.14, iron)
  }
  if (key === 'moloney') {
    for (const a of edges.filter((a) => a.L > 10)) {
      a.box(0, h * 0.67, 0.36, a.L, h * 0.49, 1.32, '#b8a896')
      for (let i = 0; i < a.L - 1; i += 1.23)
        a.pane(i - a.L / 2 + 0.53, h * 0.67, 1.04, 0.04, h * 0.49, '#877967')
      a.box(0, h * 0.38, 0.57, a.L, 0.58, 1.71, '#928679')
    }
  }
  if (key === 'coburn') coburn({ ctx, p, h, eaves, edge, floor, slab, add })
}
