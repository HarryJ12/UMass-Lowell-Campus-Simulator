import * as T from 'three'
import { pieces } from './rider.js'
import { fieldBuildings, poles } from './broadway.js'

function cottage(p, height, solids, [x, z, angle, w, d, eave, rise], i) {
  const shed = i === 3,
    wall = shed ? '#625a50' : '#ad5a43',
    trim = shed ? '#948e80' : '#f1e5d0'
  const c = Math.cos(angle),
    s = Math.sin(angle),
    base = height(x, z)
  const pt = (u, y, v) => [x + c * u - s * v, base + y, z + s * u + c * v]
  const box = (color, u, y, v, a, b, h, tilt = 0) =>
    p.add(new T.BoxGeometry(a, b, h).rotateX(tilt).rotateY(-angle), color, ...pt(u, y, v))
  solids?.box(x, z, -angle, w / 2, d / 2)
  box('#8f8676', 0, -0.53, 0, w + 0.09, 1.7, d + 0.09)
  box(wall, 0, (eave + 0.29) / 2, 0, w, eave - 0.29, d)
  const run = d / 2 + 0.32,
    tilt = Math.atan2(rise, run)
  for (const side of [-1, 1]) {
    box(
      shed ? '#323a40' : '#545860',
      0,
      eave + rise / 2,
      (side * run) / 2,
      w + 0.62,
      0.17,
      Math.hypot(rise, run) + 0.14,
      tilt * side,
    )
    box(trim, 0, eave, side * run, w + 0.65, 0.2, 0.12)
    const g = new T.BufferGeometry(),
      a = pt((side * w) / 2, eave, -d / 2),
      b = pt((side * w) / 2, eave, d / 2),
      top = pt((side * w) / 2, eave + rise, 0)
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([...a, ...top, ...b, ...a, ...b, ...top], 3),
    )
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(12), 2))
    g.computeVertexNormals()
    p.add(g, wall, 0, 0, 0)
    for (const sign of [1, -1])
      box(
        trim,
        side * (w / 2 + 0.25),
        eave + rise / 2,
        (sign * run) / 2,
        0.13,
        0.22,
        Math.hypot(rise, run) + 0.12,
        sign * tilt,
      )
    if (!shed) {
      box(trim, side * (w / 2 + 0.04), eave + 0.7, 0, 0.09, 1, 1.22)
      box('#354a55', side * (w / 2 + 0.1), eave + 0.7, 0, 0.07, 0.82, 1)
      const n = Math.round(w / 3.6)
      for (let j = 0; j < n; j++) {
        const u = w * ((j + 0.5) / n - 0.5),
          door = j === Math.floor(n / 2) && side === -1
        const y = door ? 1.44 : 2.17,
          h = door ? 2.5 : 1.66
        box(trim, u, y, side * (d / 2 + 0.04), 1.19, h + 0.2, 0.1)
        box(door ? '#374552' : '#456073', u, y, side * (d / 2 + 0.098), 1.01, h, 0.04)
        box(trim, u, y + 0.07, side * (d / 2 + 0.125), 1.04, 0.062, 0.04)
        if (!door) box(trim, u, 1.2, side * (d / 2 + 0.13), 1.35, 0.115, 0.24)
      }
    } else
      for (let j = 0; j < 12; j++)
        box('#4f4b41', 0, 0.42 + j * 0.23, side * (d / 2 + 0.02), w, 0.022, 0.044)
  }
  if (i === 0) box('#82483a', -6, eave + rise - 0.32, 1.52, 1.18, 2.24, 0.99)
  if (shed) {
    box('#42453f', 0, 1.41, d / 2 + 0.05, 2.35, 2.55, 0.12)
    for (const off of [-1.14, 0, 1.14]) box(trim, off, 1.41, d / 2 + 0.12, 0.064, 2.55, 0.048)
  }
}

export function fieldHouses(scene, height, solids) {
  const p = pieces()
  fieldBuildings.forEach((b, i) => cottage(p, height, solids, b, i))
  for (const [i, [x, z]] of poles.entries()) {
    const y = height(x, z)
    solids?.post(x, z, 0.18)
    p.beam('#775c44', [x, y - 0.26, z], [x, y + 10.4, z], 0.165, 0.115)
    p.box('#504b43', x, y + 9.74, z, 0.15, 0.15, 2.3)
    for (const off of [-0.96, 0, 0.96]) {
      p.box('#909d9f', x, y + 9.88, z + off, 0.105, 0.28, 0.105)
      if (!i) continue
      const [u, v] = poles[i - 1],
        h = height(u, v)
      const wire = (t) => [
        u + (x - u) * t,
        h + (y - h) * t + 10 - 3 * t * (1 - t),
        v + (z - v) * t + off,
      ]
      for (let j = 0; j < 8; j++) p.beam('#232b30', wire(j / 8), wire((j + 1) / 8), 0.024)
    }
  }
  const mesh = p.mesh()
  mesh.name = 'Broadway field buildings and overhead utilities'
  scene.add(mesh)
}
