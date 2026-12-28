import { railPath, railAt } from '../grinds.js'
import { libraryKit } from './libraryHelpers.js'

// The southwest steps terminate at p[14]. The supplied front view sets the
// proportions of the portico. Heights are visual estimates, in metres.
export default function cumnock(ctx) {
  const { THREE: T, building: b, heightAt } = ctx
  const { points: p, slab, add, wall, finish } = libraryKit(ctx)
  const stone = '#e1d4bf',
    reveal = '#756759',
    cap = '#efe1c9',
    trim = '#f5ecd9',
    bronze = '#303332',
    glass = '#233c50',
    granite = '#aaa297',
    oak = '#9b5525'
  const front = wall(p[12], p[16]),
    box = front.box
  const [ax, az] = p[12],
    [bx, bz] = p[16],
    ux = (bx - ax) / front.length,
    uz = (bz - az) / front.length
  const x = (ax + bx) / 2,
    z = (az + bz) / 2
  const pt = (a, y, d) => new T.Vector3(x + a * ux + d * uz, y, z + a * uz - d * ux)
  const step = 0.166,
    count = 10,
    run = 0.36,
    landing = 2.21
  const foot = pt(0, 0, landing + run * count),
    low = heightAt(foot.x, foot.z) - b.base,
    level = low + count * step
  const eaves = level + 8.84
  b.top = b.base + eaves + 3.86
  b.entry = {
    x,
    z,
    nx: uz,
    nz: -ux,
    width: 10.8,
    landing,
    run,
    count,
    step,
    level: b.base + level,
    kind: 'cumnock',
  }
  function bar(a, d, w, color = bronze) {
    const A = pt(...a),
      B = pt(...d),
      axis = B.clone().sub(A)
    add(
      new T.BoxGeometry(w, axis.length() + 0.024, w)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()),
        )
        .translate(...A.lerp(B, 0.5).toArray()),
      color,
    )
  }
  // The surveyed outline includes the portico. Keep the nave behind the doors.
  const shell = [...p.slice(0, 13), ...p.slice(16)]
  b.rings = [shell]
  slab(shell, -2, eaves, stone)
  slab(shell, eaves, eaves + 0.14, '#696665')
  // Recessed sash windows and deep lintels.
  function window(edge, u, y, w, h) {
    const f = edge.box
    f(u, y, 0.065, w + 0.34, h + 0.38, 0.16, reveal)
    f(u, y, 0.143, w + 0.16, h + 0.2, 0.108, trim)
    f(u, y, 0.208, w, h, 0.045, glass)
    f(u, y - h / 2 - 0.14, 0.22, w + 0.49, 0.17, 0.52, cap)
    f(u, y + h / 2 + 0.18, 0.17, w + 0.46, 0.18, 0.4, cap)
    for (const s of [-1, 1]) f(u + s * w * 0.48, y, 0.24, 0.065, h, 0.076, trim)
    f(u, y, 0.25, 0.05, h, 0.09, trim)
    for (let i = -1; i <= 1; i++)
      f(u, y + h * i * 0.25, 0.245, w, i === 0 ? 0.084 : 0.036, 0.072, trim)
  }
  for (let i = 0; i < p.length; i++) {
    if (i >= 12 && i < 16) continue
    const edge = wall(p[i], p[(i + 1) % p.length]),
      L = edge.length
    edge.box(0, level - 0.49, 0.02, L, 2.37, 0.2, '#b09f89')
    edge.box(0, level + 0.68, 0.12, L, 0.2, 0.37, cap)
    edge.box(0, eaves - 0.6, 0.09, L, 0.22, 0.27, reveal)
    edge.box(0, eaves - 0.36, 0.12, L, 0.27, 0.55, cap)
    edge.box(0, eaves + 0.025, 0.12, L, 0.16, 0.66, '#847e76')
    const n = Math.floor((L + 0.3) / 3.01)
    for (let j = 0; j < n; j++) {
      const u = L * ((j + 0.5) / n - 0.5)
      if (i === 0 && Math.abs(u + 3.9) < 2.55) continue
      for (const y of [level + 1.95, level + 6.1]) window(edge, u, y, 1.5, 2.29)
      edge.box(u - L / (2 * n) + 0.155, level + 4.38, 0.15, 0.29, 7.41, 0.34, cap)
    }
  }
  // Brownstone reveals, timber double leaves, transoms and brass pulls.
  box(0, level + 4.25, 0.012, 11.85, 8.51, 0.075, '#938474')
  for (const u of [-3.47, 0, 3.47]) {
    window(front, u, level + 6.09, 1.58, 2.36)
    box(u, level + 1.77, 0.29, 2.73, 3.59, 0.22, '#49372b')
    box(u, level + 3.65, 0.43, 2.9, 0.16, 0.39, cap)
    for (const s of [-1, 1]) {
      const v = u + s * 0.574
      box(v, level + 1.69, 0.44, 1.13, 3.36, 0.22, s === 1 ? '#844326' : oak)
      for (const y of [0.7, 1.73, 2.74]) {
        box(v, level + y, 0.553, 0.841, 0.797, 0.042, '#562d1a')
        box(v, level + y, 0.592, 0.719, 0.673, 0.042, '#182e3c')
      }
      box(v, level + 0.114, 0.575, 1.06, 0.18, 0.046, '#917b57')
      box(u + s * 0.139, level + 1.3, 0.618, 0.078, 0.58, 0.115, '#f9cb79')
      box(v, level + 1.26, 0.613, 0.34, 0.16, 0.02, '#e9e6ca')
    }
  }
  // Fluted square shafts with layered capitals.
  for (const u of [-5.21, -1.74, 1.74, 5.21]) {
    box(u, level + 4.12, 1.58, 0.77, 8.18, 0.82, stone)
    for (let i = -3; i <= 3; i++) box(u + i * 0.096, level + 4.12, 2, 0.039, 7.67, 0.055, cap)
    for (const y of [0.09, 0.28, 7.94, 8.12]) box(u, level + y, 1.58, 1.04, 0.16, 1.1, cap)
  }
  for (const [y, w, h, depth, color] of [
    [8.28, 11.95, 0.18, 2.34, reveal],
    [8.81, 11.87, 0.98, 2.26, cap],
    [9.33, 12.26, 0.19, 2.43, stone],
    [9.49, 12.58, 0.17, 2.52, cap],
  ]) {
    box(0, level + y, depth / 2, w, h, depth, color)
  }
  front.sign('C U M N O C K    H A L L', 8.84, level + 8.83, 2.33, '#243533')
  const peak = level + 12.48
  const face = new T.Shape()
  face.moveTo(-6.2, level + 9.52)
  face.lineTo(0, peak)
  face.lineTo(6.2, level + 9.52)
  face.closePath()
  add(
    new T.ExtrudeGeometry(face, { depth: 2.33, bevelEnabled: false })
      .translate(0, 0, -2.35)
      .rotateY(-Math.atan2(uz, ux))
      .translate(x, 0, z),
    stone,
  )
  for (const s of [-1, 1]) {
    for (const [delta, w, color] of [
      [0, 0.33, cap],
      [0.18, 0.155, '#62574f'],
    ])
      bar([0, peak + delta, 2.54], [s * 6.32, level + 9.5 + delta, 2.54], w, color)
    for (let k = 1; k <= 17; k++)
      box(s * k * 0.333, peak - 0.29 - k * 0.158, 2.44, 0.15, 0.21, 0.18, cap)
  }
  const crest = pt(0, level + 10.71, 2.41)
  for (const [r, off, c] of [
    [0.75, 0, reveal],
    [0.68, 0.06, cap],
    [0.56, 0.12, '#b8a587'],
    [0.48, 0.18, cap],
  ]) {
    add(
      new T.CylinderGeometry(r, r, 0.09, 40)
        .rotateX(Math.PI / 2)
        .rotateY(-Math.atan2(uz, ux))
        .translate(crest.x + uz * off, crest.y, crest.z - ux * off),
      c,
    )
  }
  // Relief on the roundel and two hanging university pennants.
  for (let k = 0; k < 18; k++) {
    const a = (k * Math.PI) / 9
    box(0.58 * Math.sin(a), level + 10.71 + 0.58 * Math.cos(a), 2.62, 0.068, 0.068, 0.061, cap)
  }
  for (const s of [-1, 1]) {
    bar([s * 0.36, level + 10.86, 2.65], [0, level + 11.06, 2.65], 0.063, reveal)
    box(s * 0.21, level + 10.7, 2.65, 0.054, 0.32, 0.054, reveal)
    box(s * 3.47, level + 5.63, 0.56, 2.34, 0.075, 0.082, bronze)
    box(s * 3.47, level + 4.77, 0.59, 2.16, 1.67, 0.063, '#184a78')
    box(s * 3.47, level + 5.43, 0.64, 2.17, 0.23, 0.06, '#f0e5cf')
    box(s * 3.47, level + 4.09, 0.64, 2.17, 0.12, 0.05, '#ab4134')
    for (const sign of [-1, 1])
      box(s * 3.47 + sign * 0.23, level + 4.8, 0.67, 0.118, 0.67, 0.05, trim)
    box(s * 3.47, level + 4.46, 0.67, 0.58, 0.118, 0.052, trim)
  }
  box(0, level - 1.6, landing * 0.5, 11.91, 3.2, landing, granite)
  for (let i = 0; i < count; i++) {
    const y = level - i * step,
      d = landing + (i + 0.5) * run
    box(0, y - 1.49, d, 10.8, 2.98, run + 0.005, granite)
    box(0, y - 0.026, d + 0.16, 10.83, 0.052, 0.083, '#d8ccbc')
    if (i % 2 === 0) box(0, y - 0.081, d + 0.18, 0.48, 0.072, 0.018, '#bc8840')
  }
  for (const u of [-5.3, -1.74, 1.74, 5.3]) {
    for (const d of [0, 1.8, 3.52]) {
      const y = level - (step * d) / run
      bar([u, y - 0.1, d + landing], [u, y + 0.91, d + landing], 0.067)
    }
    railPath(
      pt(u, b.base + level + 0.93, landing).toArray(),
      pt(u, b.base + low + 0.93, landing + 3.6).toArray(),
    )
    for (const y of [0.48, 0.93]) bar([u, level + y, landing], [u, low + y, landing + 3.6], 0.075)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const d = landing + (i + 0.5) * 1.2,
        y = level + 0.48 - i * 0.55
      box(s * 5.83, y - 1.69, d, 0.94, 3.38, 1.2, stone)
      box(s * 5.83, y, d, 1.04, 0.12, 1.26, cap)
    }
    const u = s * 6.52,
      d = 5.03
    bar([u, low, d], [u, low + 4.91, d], 0.128)
    for (const y of [0.25, 4.52, 5.09]) box(u, low + y, d, 0.42, 0.21, 0.42, bronze)
    box(u, low + 4.82, d, 0.35, 0.46, 0.35, '#fdf4d9')
    const lamp = pt(u, low + 5.31, d)
    ;(b.lamps ??= []).push([lamp.x, lamp.z])
    add(new T.CylinderGeometry(0.068, 0.35, 0.31, 8).translate(lamp.x, lamp.y, lamp.z), bronze)
    for (const sign of [-1, 1]) box(u + sign * 0.193, low + 4.83, d, 0.034, 0.6, 0.048, bronze)
    for (let j = 0; j < 14; j++) {
      const a = pt(s * (7.49 + j * 0.73), 0, 2.2 + 0.35 * Math.sin(j * 3))
      const y = heightAt(a.x, a.z) - b.base + 0.35
      add(
        new T.IcosahedronGeometry(0.94, 1)
          .scale(1, 0.72 + 0.21 * Math.cos(j), 1)
          .translate(a.x, y, a.z),
        ['#455c31', '#626d35', '#526732'][j % 3],
      )
    }
    // Benches flanking the walk.
    for (let i = 0; i < 5; i++)
      box(s * (4.43 + 0.1 * i), low + 0.46, 10.18, 0.087, 0.069, 2.38, '#604231')
    for (let i = 0; i < 4; i++)
      box(s * 4.89, low + 0.62 + i * 0.107, 10.18, 0.083, 0.091, 2.38, '#654638')
    for (const v of [9.28, 11.08])
      for (const a of [4.49, 4.87]) bar([s * a, low - 0.58, v], [s * a, low + 0.48, v], 0.085)
  }
  return finish()
}
