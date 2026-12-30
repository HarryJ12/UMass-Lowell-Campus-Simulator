import { yieldIfBusy } from './startup.js'
import { compact } from './compact.js'
import * as T from 'three'
import { onCampus } from './campus.js'
import { isLot } from './lots.js'
import { solidMaterial } from './look.js'
import { pieces } from './rider.js'
import { Grid, inside, toPts, closest, rng } from './geom.js'

const bodies = new Map()
function body(tall, far) {
  const key = 2 * Number(!!tall) + Number(far)
  if (!bodies.has(key)) bodies.set(key, carBody(tall, far))
  return bodies.get(key)
}
export function car(color, tall, far = false) {
  const finish = solidMaterial()
  finish.defines.CAR = finish.defines.USE_PAINT = 1
  finish.uniforms.uPaint = { value: new T.Color(color) }
  return new T.Mesh(body(tall, far), finish)
}
function carBody(tall, far) {
  const p = pieces(),
    h = tall ? 1.025 : 0.93
  // Mark panels at build time. Every paint variant uses the same buffers.
  const color = '#ff00ff'
  function finishBody() {
    const g = compact(p.mesh().geometry.deleteAttribute('uv'))
    const c = g.attributes.color
    const mask = Uint8Array.from({ length: c.count }, (_, i) =>
      Number(c.getX(i) === 1 && c.getZ(i) === 1 && c.getY(i) === 0),
    )
    g.setAttribute('aPaint', new T.Uint8BufferAttribute(mask, 1))
    return g
  }
  if (far) {
    p.box('#192029', 0, 0.24, 0, 1.72, 0.43, 3.66)
    p.box(color, 0, (h + 0.32) * 0.5, 0, 1.83, h - 0.32, 4.15)
    p.box('#264153', 0, h + 0.22, 0.23, 1.55, 0.46, tall ? 2.98 : 2.62)
    p.box(color, 0, h + 0.49, 0.23, 1.51, 0.09, tall ? 2.63 : 2.28)
    return finishBody()
  }
  // Tapered panels and sloped windshields. Profiles share an eight-sided belt line.
  function panel(color, y0, w0, l0, z0, y1, w1, l1, z1) {
    // Rounded corners with straight door panels and a shallow curved hood.
    const ring = (w, l, z, y) => {
      const corners = []
      for (let j = 0; j < 4; j++)
        for (let i = 0; i <= 4; i++) {
          const a = ((j + i / 4) * Math.PI) / 2
          corners.push([
            w * ((j === 0 || j === 3 ? 0.7 : -0.7) + 0.3 * Math.cos(a)),
            y,
            z + l * ((j < 2 ? 0.84 : -0.84) + 0.16 * Math.sin(a)),
          ])
        }
      return corners
    }
    const a = ring(w0, l0, z0, y0),
      b = ring(w1, l1, z1, y1),
      pts = []
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      pts.push(...a[i], ...b[i], ...a[j], ...b[i], ...b[j], ...a[j])
      if (y1 >= 0.9) pts.push(...b[i], 0, y1, z1, ...b[j])
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.computeVertexNormals()
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array((pts.length * 2) / 3), 2))
    p.add(geo, color, 0, 0, 0)
  }
  panel('#1d2831', 0.25, 0.84, 1.98, 0, 0.43, 0.91, 2.075, 0)
  panel(color, 0.43, 0.91, 2.075, 0, 0.53, 0.929, 2.1, 0)
  panel(color, 0.53, 0.929, 2.1, 0, 0.78, 0.918, 2.08, 0)
  panel(color, 0.78, 0.918, 2.08, 0, 0.87, 0.899, 2.035, 0)
  panel(color, 0.87, 0.899, 2.035, 0, h, 0.844, tall ? 1.86 : 1.78, 0.108)
  const belt = tall ? 1.645 : 1.46,
    roof = tall ? 1.21 : 0.94
  panel('#172433', h, 0.845, belt + 0.03, 0.228, h + 0.044, 0.838, belt, 0.228)
  panel('#233d52', h + 0.044, 0.838, belt, 0.228, h + 0.471, 0.704, roof, 0.328)
  panel(color, h + 0.471, 0.714, roof + 0.024, 0.328, h + 0.529, 0.669, roof - 0.019, 0.328)
  panel(color, h + 0.529, 0.669, roof - 0.019, 0.328, h + 0.58, 0.46, roof - 0.18, 0.328)
  for (const s of [-1, 1]) {
    p.add(
      new T.BoxGeometry(0.048, 0.478, 0.107).rotateZ(s * 0.295),
      '#19212c',
      0.777 * s,
      h + 0.248,
      0.29,
    )
    p.add(
      new T.BoxGeometry(0.052, 0.59, 0.084).rotateX(tall ? -0.65 : -0.79).rotateZ(s * 0.25),
      color,
      0.78 * s,
      h + 0.255,
      tall ? 1.69 : 1.48,
    )
    p.box(color, 0.934 * s, h + 0.1, -0.78, 0.209, 0.117, 0.168)
    p.box('#617a88', 0.943 * s, h + 0.098, -0.69, 0.16, 0.083, 0.01)
    for (const handle of [0.095, 1.115])
      p.box('#bbc0c2', 0.921 * s, 0.803, handle, 0.027, 0.032, 0.215)
    p.box('#ffeace', 0.484 * s, 0.745, -2.092, 0.361, 0.108, 0.032)
    p.box('#faf9ee', 0.484 * s, 0.81, -2.091, 0.377, 0.023, 0.033)
    p.box('#cd302a', 0.482 * s, 0.746, 2.093, 0.372, 0.138, 0.032)
    p.box('#ff844b', 0.56 * s, 0.75, 2.113, 0.2, 0.026, 0.019)
    p.box('#a52928', 0.911 * s, 0.768, 1.675, 0.035, 0.113, 0.218)
    p.box('#1d2026', 0.919 * s, 0.44, 0.002, 0.031, 0.074, 1.98)
    if (tall) p.box('#3b4348', s * 0.544, h + 0.59, 0.32, 0.062, 0.048, 2.12)
    for (const z of [-1.37, 1.37]) {
      const tire = new T.CylinderGeometry(0.337, 0.337, 0.265, 22).rotateZ(Math.PI / 2)
      p.add(tire, '#171921', 0.833 * s, 0.339, z)
      p.add(
        new T.TorusGeometry(0.358, 0.039, 4, 16, Math.PI).rotateY(Math.PI / 2),
        '#232631',
        s * 0.926,
        0.34,
        z,
      )
      p.beam('#b3bdc2', [0.96 * s, 0.33, z], [0.969 * s, 0.33, z], 0.195)
    }
  }
  p.box('#d1cec2', 0, 0.582, 2.106, 0.467, 0.15, 0.034)
  p.box('#14212b', 0, 0.466, 2.113, 1.28, 0.043, 0.03)
  for (const y of [0.56, 0.63, 0.7, 0.77]) p.box('#788188', 0, y, -2.12, 0.567, 0.018, 0.023)
  p.box('#101820', 0, 0.68, -2.094, 0.596, 0.29, 0.04)
  p.box('#b6b8b6', 0, 0.704, -2.112, 0.7, 0.022, 0.022)
  p.box('#dedfd7', 0, 0.476, -2.12, 0.47, 0.124, 0.031)
  p.box('#101821', 0, 0.338, -2.079, 1.51, 0.097, 0.052)
  return finishBody()
}
export async function parking(scene, data, field, buildings, ground, fences) {
  const lots = new Grid(48)
  for (const area of data.areas.filter((a) => isLot(a) || a.surface === 'curbside')) {
    if (area.surface === 'construction') continue
    const rings = area.rings.map(toPts)
    const xs = rings[0].map((p) => p[0]),
      zs = rings[0].map((p) => p[1])
    lots.add(rings, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs))
  }
  const random = rng(272)
  const colors = [
    '#9c3732',
    '#f5f0e2',
    '#768592',
    '#30333c',
    '#255586',
    '#bdb7b0',
    '#1d343c',
    '#62646a',
  ]
  const cars = colors.map((c, i) => car(c, i % 2))
  const stripe = pieces()
  stripe.box('#ece7d7', 0, 0.035, 0, 0.097, 0.027, 4.87)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.14, 4.54).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x121c33,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  )
  const stop = pieces()
  stop.box('#bfbbae', 0, 0.082, 0, 1.69, 0.145, 0.21)
  const access = pieces()
  access.box('#155eb0', 0, 0.038, 0, 1.41, 0.023, 1.56)
  access.add(
    new T.TorusGeometry(0.35, 0.047, 5, 24).rotateX(-Math.PI / 2),
    'white',
    -0.11,
    0.06,
    0.14,
  )
  access.add(new T.CircleGeometry(0.127, 14).rotateX(-Math.PI / 2), 'white', -0.15, 0.065, -0.49)
  access.box('white', -0.14, 0.065, -0.18, 0.088, 0.016, 0.48)
  access.box('white', 0.06, 0.065, 0.05, 0.46, 0.016, 0.09)
  access.beam('white', [0.26, 0.067, 0.05], [0.46, 0.067, 0.45], 0.048)
  const models = [...cars, stripe.mesh(), shadow, stop.mesh(), access.mesh()],
    sets = models.map(() => [])
  // Avoid scanning every street and path for every stall during startup.
  await yieldIfBusy()
  const roads = new Grid(24),
    aisles = []
  for (const p of data.paths) {
    const q = toPts(p.p)
    for (let i = 1; i < q.length; i++) {
      const segment = [...q[i - 1], ...q[i], p.w]
      const [ax, az, bx, bz, width] = segment
      const pad = width / 2 + 2.29
      roads.add(
        segment,
        Math.min(ax, bx) - pad,
        Math.min(az, bz) - pad,
        Math.max(ax, bx) + pad,
        Math.max(az, bz) + pad,
      )
      if (p.k === 'road') aisles.push(segment)
    }
  }
  // Only stalls and trees within a few metres can overlap this space.
  const used = new Grid(8)
  const trees = new Grid(8)
  for (const [x, z] of ground.shadeTrees) trees.add([x, z], x - 2.8, z - 2.8, x + 2.8, z + 2.8)
  let stalls = 0
  for (const [x, z, u, v, w] of aisles) {
    const len = Math.hypot(u - x, v - z)
    if (w < 3.6 || w > 6 || len < 12) continue
    await yieldIfBusy()
    const dx = (u - x) / len,
      dz = (v - z) / len
    for (const side of [-1, 1])
      for (let t = 5; t < len - 4; t += 2.82) {
        const offset = side * (w / 2 + 2.84),
          a = x + t * dx + offset * dz,
          b = z + t * dz - offset * dx
        if (!onCampus(a, b)) continue
        const lot = lots.at(a, b).find((l) => inside(l, a, b))
        if (!lot) continue
        if (
          ![-1, 1].every((s) =>
            [-1, 1].every((r) =>
              inside(lot, a + dx * s * 1.3 + dz * r * 2.4, b + dz * s * 1.3 - dx * r * 2.4),
            ),
          )
        )
          continue
        if (
          fences &&
          [-1, 0, 1].some((s) =>
            [-1, 0, 1].some((r) =>
              fences.blocked(a + dx * s + dz * r * 2.1, b + dz * s - dx * r * 2.1),
            ),
          )
        )
          continue
        if (used.at(a, b).some(([px, pz]) => Math.hypot(px - a, pz - b) < 2.7)) continue
        if (
          roads
            .at(a, b)
            .some(
              ([ax, az, bx, bz, width]) =>
                Math.abs(ax - a) < Math.abs(ax - bx) + 12 &&
                Math.abs(az - b) < Math.abs(az - bz) + 12 &&
                closest(a, b, ax, az, bx, bz)[2] < (width / 2 + 2.29) ** 2,
            )
        )
          continue
        if (buildings.atEntry?.(a, b) || buildings.grid.at(a, b).some((f) => inside(f.rings, a, b)))
          continue
        used.add([a, b], a - 2.7, b - 2.7, a + 2.7, b + 2.7)
        stalls++
        const yaw = Math.atan2(-dz, dx)
        function place(i, X, Z, y = 0, angle = yaw) {
          const H = field.heightAt
          const m = new T.Matrix4().makeRotationFromEuler(
            new T.Euler(
              -Math.atan((H(X - dz, Z + dx) - H(X + dz, Z - dx)) * 0.5),
              yaw,
              Math.atan((H(X + dx, Z + dz) - H(X - dx, Z - dz)) * 0.5),
              'YXZ',
            ),
          )
          m.multiply(new T.Matrix4().makeRotationY(angle - yaw))
          if (i < 8) buildings.obstacles?.car(X, Z, angle)
          sets[i].push(m.setPosition(X, H(X, Z) + y, Z))
        }
        // Open curb bays can begin partway along the aisle.
        if (t > 5 && !inside(lot, a - dx * 2.82, b - dz * 2.82))
          place(8, a - dx * 1.41, b - dz * 1.41)
        place(8, a + dx * 1.41, b + dz * 1.41)
        if (t === 5) {
          place(11, a, b, 0.01, yaw + (side > 0 ? Math.PI : 0))
          place(8, a - dx * 1.41, b - dz * 1.41)
          continue
        }
        place(10, a + side * dz * 1.89, b - side * dx * 1.89)
        if (
          random() < 0.64 &&
          !trees.at(a, b).some(([tx, tz]) => Math.hypot(tx - a, tz - b) < 2.8)
        ) {
          place(9, a, b, 0.026)
          place(
            Math.floor(random() * 8),
            a,
            b,
            0,
            yaw + (random() < 0.5 ? Math.PI : 0) + (random() - 0.5) * 0.095,
          )
        }
      }
  }
  await yieldIfBusy()
  sets.forEach((list, i) => {
    if (!list.length) return
    const m = new T.InstancedMesh(models[i].geometry, models[i].material, list.length)
    if (i < 8) {
      m.userData.vehicle = true
      const proxy = new T.InstancedMesh(body(i % 2, true), m.material, list.length)
      proxy.name = 'Distant parked cars'
      proxy.count = 0
      m.userData.proxy = proxy
      scene.add(proxy)
    }
    list.forEach((mat, j) => m.setMatrixAt(j, mat))
    scene.add(m)
  })
  return { stalls, cars: sets[9].length, illustrativeAccessible: sets[11].length }
}
