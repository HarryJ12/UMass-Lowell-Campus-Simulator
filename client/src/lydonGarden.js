import * as T from 'three'
import { pieces } from './rider.js'
import { rng } from './geom.js'
import { walkAt } from './lydonWalk.js'
import { cafe } from './landmarks/cafe.js'
import { patch } from './umlMark.js'

const yaw = (3 * Math.PI) / 4
const stone = ['#908473', '#988b78', '#a5947d', '#90806b', '#ae9e89']
const green = ['#57743b', '#3c6337', '#66833c', '#466836', '#526f2f']

// Furniture and masonry are authored in the walk frame. Sample the grade
// separately at each post, shrub and stone course along the raised verge.
export function lydonGarden(group, heightAt, solids) {
  const p = pieces(),
    random = rng(1748),
    at = (u, d) => heightAt(...walkAt(u, d))
  const box = (color, u, y, d, w, h, t) => p.box(color, u, y, -d, w, h, t)
  const block = (u, d, w, t) => solids?.box(...walkAt(u, d), yaw, w / 2, t / 2)
  const choose = (a) => a[Math.floor(random() * a.length)]
  const limestone = '#c8bca6',
    rail = '#444e50'
  function wall(u0, d0, u1, d1, rows, brick = false) {
    const L = Math.hypot(u1 - u0, d1 - d0),
      n = Math.ceil(L / (brick ? 0.51 : 0.78))
    const step = L / n,
      angle = Math.atan2(d1 - d0, u1 - u0),
      c = Math.cos(angle),
      s = Math.sin(angle)
    function section(start, end, offset, h, thick, ink) {
      const l = (start + end) / 2,
        u = u0 + l * c,
        d = d0 + l * s
      const rise = at(u0 + end * c, d0 + end * s) - at(u0 + start * c, d0 + start * s)
      const g = new T.BoxGeometry(end - start + 0.003, h, thick)
      g.applyMatrix4(new T.Matrix4().makeShear(rise / (end - start), 0, 0, 0, 0, 0))
      p.add(g.rotateY(angle), ink, u, at(u, d) + offset, -d)
    }
    solids?.box(...walkAt((u0 + u1) / 2, (d0 + d1) / 2), yaw + angle, L / 2, 0.217)
    const t = brick ? 0.11 : 0.145
    for (let i = 0; i < n; i++) {
      section(
        i * step,
        (i + 1) * step,
        (rows * t) / 2 - 0.09,
        rows * t + 0.14,
        0.353,
        brick ? '#785247' : '#71695e',
      )
      section(i * step + 0.007, (i + 1) * step - 0.007, rows * t + 0.025, 0.092, 0.442, limestone)
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i - 0.5 * (j % 2)) * step
        if (u >= L - 0.01) continue
        section(
          Math.max(0, u) + 0.008,
          Math.min(L, u + step) - 0.008,
          (j + 0.5) * t - 0.022,
          t - 0.012,
          0.389,
          brick ? choose(['#924a36', '#a4523b', '#944b3d']) : choose(stone),
        )
      }
  }
  wall(-22.8, 2.89, -3.31, 1.67, 2)
  wall(8.04, 1.17, 14.3, 0.8, 4)
  wall(8.04, 1.17, 8.04, 9.38, 5)
  wall(8.04, 9.38, 13.9, 9.38, 8, true)

  // Soft mounds of different sizes with smaller sprays along the edge.
  function shrub(u, d, r, h, flowers) {
    const y = at(u, d)
    const leaf = (a, b, c, w, v, color) =>
      p.add(new T.IcosahedronGeometry(1, 0).scale(w, v, w * 0.91), color, a, b, -c)
    leaf(u, y + h * 0.37, d, r, h * 0.61, '#385232')
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996,
        k = Math.sqrt((i + 0.5) / 26)
      const x = u + Math.cos(a) * r * k,
        z = d + Math.sin(a) * r * k
      const top = y + h * (0.24 + 0.64 * Math.sqrt(1 - k * k) + 0.14 * random()),
        w = r * (0.25 + 0.16 * random())
      leaf(x, top, z, w, h * (0.21 + random() * 0.15), choose(green))
      if (flowers)
        for (let j = 0; j < 3; j++)
          leaf(
            x + random() * 0.15,
            top + h * 0.31 + random() * 0.08,
            z + random() * 0.12,
            0.072,
            0.063,
            choose(flowers),
          )
    }
    if (r > 0.62) solids?.post(...walkAt(u, d), r * 0.76)
  }
  const gold = ['#f8b339', '#f0c75a', '#e7a12e'],
    rose = ['#c04e41', '#e37a67', '#f1a097']
  for (const [u, d, r, h, f] of [
    [4, 3.7, 0.69, 0.54, gold],
    [5.7, 4.15, 1.11, 1.4],
    [6.95, 2.98, 0.74, 0.67, rose],
    [6.9, 6.24, 0.91, 1.03],
    [4.44, 8.1, 0.96, 0.93],
    [6.35, 9.35, 1.15, 1.65],
    [3.66, 11.7, 0.76, 0.68, gold],
    [6.2, 12.95, 1.02, 0.89, rose],
    [6.5, 15.2, 1.07, 1.25],
    [4.27, 18, 0.8, 0.98],
    [5.3, 22, 0.86, 0.82, gold],
    [6.45, 25.1, 1, 1.2],
    [4.2, 27.87, 0.74, 0.6, rose],
  ])
    shrub(u, d, r, h, f)
  for (let i = 0; i < 54; i++) {
    const u = 2.76 + random() * 4.4,
      d = 2.8 + random() * 25.5
    const y = at(u, d)
    for (let j = -2; j <= 2; j++)
      p.add(
        new T.ConeGeometry(0.031, 0.28 + random() * 0.23, 4).rotateZ(j * 0.37),
        choose(green),
        u - j * 0.052,
        y + 0.108,
        -d,
      )
  }
  // The dark A-frame and slim directory straddle the walk. Both are
  // separate from the accessible 4.5 m lane.
  const sign = at(2.96, 2.09)
  const u = -2.75,
    d = 1.19,
    spread = 0.24,
    top = at(u, d) + 1.12
  // Both panels pivot around the same axle. Local Y runs down from
  // the hinge and each foot reaches the actual sidewalk grade.
  p.beam(rail, [u - 0.37, top, -d], [u + 0.37, top, -d], 0.034)
  for (const side of [-1, 1]) {
    const angle = -side * Math.atan2(spread, 1.12)
    const panel = (color, below, out, w, h, t) => {
      const g = new T.BoxGeometry(w, h, t).translate(0, -below, side * out).rotateX(angle)
      p.add(g, color, u, top, -d)
    }
    for (const x of [u - 0.33, u + 0.33]) {
      const base = at(x, d - side * spread)
      p.beam(rail, [x, top, -d], [x, base + 0.015, -d + side * spread], 0.026)
      p.box('#263132', x, base + 0.017, -d + side * spread, 0.068, 0.046, 0.078)
    }
    panel('#17432d', 0.5, 0, 0.644, 0.87, 0.031)
    panel('#e7e3d9', 0.599, 0.021, 0.56, 0.536, 0.017)
    panel('#386979', 0.67, 0.036, 0.226, 0.266, 0.016)
    for (let i = 0; i < 3; i++)
      panel('#597274', 0.39 + i * 0.042, 0.035, 0.38 - i * 0.059, 0.017, 0.012)
    patch(
      {
        add(g, ink) {
          p.add(g.translate(0, -0.2, side * 0.02).rotateX(angle), ink, u, top, -d)
        },
      },
      0,
      0,
      0,
      0.17,
      side,
    )
  }
  for (const x of [u - 0.33, u + 0.33]) {
    p.box(rail, x, top - 0.805, -d, 0.034, 0.033, (spread * 2 * 0.805) / 1.12)
    p.oval('#9ba5a6', x + Math.sign(x - u) * 0.04, top, -d, 0.01, 0.024, 0.024)
  }
  box('#36474c', 2.96, sign + 0.97, 2.09, 0.666, 1.99, 0.198)
  box('#e1dfd1', 2.96, sign + 1.045, 1.97, 0.642, 1.82, 0.077)
  box('#184d84', 2.96, sign + 1.881, 1.917, 0.644, 0.124, 0.033)
  patch(p, 2.72, sign + 1.884, -1.897, 0.093, 1)
  block(u, d, 0.74, spread * 2 + 0.08)
  block(2.96, 2.09, 0.69, 0.27)
  // Tables stay clear of the crosswalk and the main lane.
  for (const [u, d, angle] of [
    [-6.65, 53.75, 0.21],
    [-10.85, 54.2, 1.63],
  ]) {
    const y = at(u, d)
    cafe(
      T,
      (g, ink) => p.add(g, g.type === 'BoxGeometry' ? '#cf382b' : ink, 0, 0, 0),
      [u, -d],
      y,
      angle,
    )
    const part = (g, ink, h) => p.add(g, ink, u, y + h, -d)
    part(new T.CylinderGeometry(0.036, 0.041, 2.84, 10), rail, 1.44)
    part(new T.CylinderGeometry(1.74, 1.74, 0.146, 8), '#195f43', 2.27)
    part(new T.ConeGeometry(1.74, 0.56, 8), '#247453', 2.62)
    part(new T.SphereGeometry(0.078, 8, 6), rail, 2.91)
    solids?.post(...walkAt(u, d), 1.13)
  }
  const mesh = p.mesh()
  mesh.name = 'Lydon walk gardens and stone walls'
  const [x, z] = walkAt(0, 0)
  mesh.position.set(x, 0, z)
  mesh.rotation.y = yaw
  group.add(mesh)

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#e1dfd1'
  ctx.fillRect(0, 0, 256, 768)
  ctx.fillStyle = '#123c65'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText('North Campus', 12, 53, 230)
  for (const [i, name] of ['Lydon Library', 'Alumni Hall', 'Saab Center'].entries()) {
    const y = 125 + i * 114
    ctx.fillStyle = '#8799a3'
    ctx.fillRect(12, y - 22, 230, 3)
    ctx.fillStyle = '#233444'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText(i === 1 ? '↗' : '↑', 14, y + 22)
    ctx.fillText(name, 48, y + 22, 192)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(0.637, 1.63), new T.MeshBasicMaterial({ map }))
  face.position.set(2.96, sign + 0.98, -1.926)
  mesh.add(face)
}
