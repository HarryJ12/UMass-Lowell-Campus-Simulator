// Southwick crosses a mapped path between outline vertices 35 and 6.
// The upper floors span the walk. Four separate lower polygons leave three
// continuous vaults for both the player and the third-person camera.
export function southwick({ ctx, b, p, edge, add, slab, base, tone, h }) {
  const T = ctx.THREE,
    [x, z] = p[35],
    dx = p[6][0] - x,
    dz = p[6][1] - z
  // The full mapped path extends beyond the arches into the open quad.
  const pathLength = Math.hypot(dx, dz),
    len = pathLength / 8
  const nx = -dx / pathLength,
    nz = -dz / pathLength
  const at = (u, v) => [x - nz * u - nx * v, z + nx * u - nz * v]
  const front = edge(at(-16, 0), at(16, 0)),
    back = edge(at(16, len), at(-16, len))
  const sill = ctx.heightAt(x, z) - b.base
  const cornice = sill + 6.3,
    stone = '#e7d3af',
    cream = '#f2e2c5',
    buff = '#d39b51',
    iron = '#2f3941'
  // Step the wings back to the edges of the flanking bays. Both the roof
  // and the walkable outline must open up at the same courtyard elevation.
  const left = at(15.1, len),
    right = at(-14.9, len),
    corner = at(-14.9, pathLength)
  const east = [right, corner, ...p.slice(7, 35)]
  const west = [...p.slice(36), ...p.slice(0, 3), left]
  const roof = [...east, p[35], ...west]
  const walls = [
    [at(-5, 0), at(-5, len), ...east],
    [at(5, len), at(5, 0), ...west],
    ...[-1, 1].map((s) => [at(s * 1.82, 0), at(s * 2.69, 0), at(s * 2.69, len), at(s * 1.82, len)]),
  ]
  b.arcade = {
    id: b.id,
    width: 10,
    x,
    z,
    nx,
    nz,
    len,
    pathLength,
    walls,
    solids: [],
    ceiling: b.base + sill + 3.74,
  }
  slab(roof, cornice, h, tone)
  slab(roof, h, h + 0.13, '#65666a')
  const returns = [
    [p[2], left],
    [left, at(5, len)],
    [at(-5, len), right],
    [right, corner],
    [corner, p[7]],
  ]
  for (const [start, end] of returns) {
    const a = edge(start, end),
      bays = Math.max(1, Math.round(a.L / 3.25))
    for (let j = 0; j < bays; j++) {
      const u = a.L * ((j + 0.5) / bays - 0.5)
      for (const y of [3.46, 10.2, 15.33]) sash(a, u, sill + y, 0, 1.49, 3.15)
    }
    for (const y of [1.36, cornice + 0.08, h - 1.21, h - 0.41, h])
      a.box(0, y, 0.084, a.L, 0.25, 0.42, stone)
  }
  for (const ring of walls) slab(ring, base, cornice, tone)
  // The soffits are curved solids, with a limestone surround on each end.
  for (const i of [-1, 0, 1]) {
    const u = i * 3.845,
      r = i ? 1.155 : 1.82,
      spring = sill + (i ? 3.79 : 3.96),
      rise = i ? 1.18 : 1.71
    const shape = new T.Shape()
    shape.moveTo(u - r, cornice + 0.02)
    for (let k = 0; k <= 24; k++) {
      const a = (k * Math.PI) / 24
      shape.lineTo(u - r * Math.cos(a), spring + rise * Math.sin(a))
    }
    shape.lineTo(u + r, cornice + 0.02)
    shape.closePath()
    add(
      new T.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false })
        .rotateY(front.angle)
        .translate(x, 0, z),
      buff,
    )
    for (const a of [front, back]) {
      const [X, Z] = a.at(u, 0.06)
      add(
        new T.RingGeometry(1, 1.133, 32, 1, 0, Math.PI)
          .scale(r, rise, 1)
          .rotateY(a.angle + Math.PI)
          .translate(X, spring, Z),
        stone,
      )
      a.box(u, spring + rise + 0.05, 0.13, 0.29, 0.59, 0.32, cream)
      for (const s of [-1, 1]) {
        a.box(u + s * (r + 0.11), sill + 1.71, 0.078, 0.2, 4.22, 0.24, buff)
        a.box(u + s * (r + 0.15), spring, 0.14, 0.45, 0.2, 0.38, stone)
        a.box(u + s * (r + 0.15), sill + 0.16, 0.103, 0.36, 0.63, 0.32, stone)
      }
    }
    // Recessed brick gets less skylight toward the middle of the barrel.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const v = ((j + 0.5) * len) / 6
        const shade = 0.32 + 0.68 * Math.exp(-Math.min(v, len - v) * 0.37)
        front.box(
          u + s * (r - 0.012),
          spring - 2.41,
          -v,
          0.034,
          4.82,
          len / 6 + 0.006,
          new T.Color(tone).multiplyScalar(shade),
        )
      }
      for (const v of [0.31, len - 0.31]) {
        front.box(u + s * (r - 0.055), spring - 2.32, -v, 0.091, 4.64, 0.22, '#916740')
        front.box(u + s * (r - 0.07), spring - 0.13, -v, 0.16, 0.18, 0.42, '#b4946a')
      }
    }
    {
      const v = len / 2
      front.box(u, spring + rise - 0.09, -v, 0.58, 0.12, 0.93, iron)
      front.box(u, spring + rise - 0.16, -v, 0.43, 0.04, 0.75, '#fff1c9')
    }
  }
  for (const a of [front, back]) {
    for (const s of [-1, 1]) {
      const [X, Z] = a.at(s * 2.24, 0.13)
      add(
        new T.CylinderGeometry(0.32, 0.32, 0.12, 24)
          .rotateX(Math.PI / 2)
          .rotateY(a.angle)
          .translate(X, sill + 5.42, Z),
        cream,
      )
    }
    a.box(0, cornice + 0.08, 0.095, 10.55, 0.38, 0.42, stone)
    a.box(0, cornice + 0.34, 0.13, 10.55, 0.095, 0.51, cream)
    a.label('S O U T H W I C K   H A L L', 0, cornice + 0.09, 0.323, 5.6, '#6c5336')
    for (const y of [sill + 10.2, sill + 15.33])
      for (const u of [-3.91, -1.74, 0, 1.74, 3.91]) sash(a, u, y, 0, 1.29, 3.15)
    for (const [y, t, d] of [
      [h - 1.2, 0.66, 0.29],
      [h - 0.76, 0.22, 0.56],
      [h - 0.32, 0.29, 0.8],
      [h, 0.22, 1],
    ])
      a.box(0, y, d * 0.37, 11.3, t, d, stone)
  }
  function sash(a, u, y, d, w, t) {
    a.pane(u, y, d + 0.08, w + 0.22, t + 0.27, '#795739')
    a.pane(u, y, d + 0.095, w + 0.08, t + 0.11, cream)
    a.pane(u, y, d + 0.11, w, t, '#30465a')
    for (const v of [-0.25, 0, 0.25]) a.pane(u + w * v, y, d + 0.129, 0.033, t, cream)
    for (let i = -3; i <= 3; i++)
      a.pane(u, y + i * t * 0.125, d + 0.142, w, i ? 0.037 : 0.095, cream)
    a.box(u, y - t * 0.5 - 0.1, d + 0.13, w + 0.43, 0.16, 0.44, stone)
  }
  // Raised flanking bays have three sash windows per storey.
  for (const s of [-1, 1]) {
    const start = s < 0 ? 5.29 : 6.09,
      end = s < 0 ? 14.91 : 15.77
    const w = end - start,
      c = (s * (start + end)) / 2
    b.arcade.solids.push([...front.at(c, 1.23), front.angle, w / 2, 1.23])
    front.box(c, h / 2 - 0.44, 1.23, w, h + 2.46, 2.46, tone)
    for (const u of [-2.46, 0, 2.46])
      for (const y of [3.69, 10.2, 15.33]) sash(front, c + u, sill + y, 2.46, 1.49, 3.26)
    for (const y of [1.5, 6.3, 7.02, h - 0.5, h + 0.32, h + 0.8])
      front.box(c, y, 2.54, w + 0.42, 0.26, 0.65, stone)
    for (let k = 0; k < 28; k++)
      front.box(c + ((k - 13.5) * w) / 28, h - 0.18, 2.7, 0.16, 0.33, 0.28, cream)
    for (let k = 0; k < 14; k++)
      for (const j of [-1, 1])
        front.pane(c + j * (w / 2 - 0.39), 2 + k * 0.29, 2.48, 0.71, 0.05, '#9e6e3b')
  }
  // The three paths meet the two diagonal paths already present in the quad.
  b.arcade.walks = [
    { k: 'path', w: 10.1, p: [...at(0, -16.7), ...at(0, len + 1.25)] },
    { k: 'path', w: 4.9, p: [...at(0, len), ...p[6], -475.7, -541.1] },
  ]
  for (const s of [-1, 1]) {
    const u = s * 6.71,
      d = 10.4,
      y = ctx.heightAt(...front.at(u, d)) - b.base
    b.arcade.solids.push([...front.at(u, d + 0.22), front.angle, 1, 0.29])
    for (let i = 0; i < 5; i++) front.box(u, y + 0.46, d + i * 0.11, 2, 0.069, 0.094, '#835939')
    for (let i = 0; i < 3; i++) front.box(u, y + 0.65 + i * 0.115, d, 2, 0.089, 0.072, '#73503c')
    for (const k of [-1, 1]) front.box(u + k * 0.76, y + 0.2, d + 0.18, 0.11, 0.53, 0.45, iron)
  }
}
