import { arenaGraphics } from './arenaGraphics.js'
import { railPath, railAt } from '../grinds.js'
export const arenaSteps = { landing: 0.75, run: 0.32, count: 13, step: 0.15 }

// w34088795. References: tsongascenter.com/plan-your-visit, Commons' Paul
// Tsongas Arena (Lowell, USA), and the aerial at valorecampus.com/umass-tsongas-center-popup.
// Heights, recesses and construction details are photo estimates. Coordinates
// below are tied to vertices of the *full* geometry, including the front arc.
export default function tsongas({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const r = building.rings[0],
    parts = []
  const brick = '#bc654b',
    band = '#eaa569',
    white = '#f2f3ec',
    zinc = '#b3c2cc'
  const rail = '#202c36',
    concrete = '#c8bfb4'
  const add = (g, c) => parts.push(paint(g, c))
  function slab(points, bottom, top, color) {
    const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))
    add(
      new THREE.ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, bottom, 0),
      color,
    )
  }
  // Wall-local coordinates: s follows the map edge, d goes out toward the street.
  function edge([x, z], [bx, bz]) {
    const angle = Math.atan2(bz - z, bx - x),
      u = Math.cos(angle),
      v = Math.sin(angle)
    const length = Math.hypot(bx - x, bz - z)
    const at = (s, d) => [x + s * u + d * v, z + s * v - d * u]
    const box = (s, d, y, w, h, t, c) => {
      const [px, pz] = at(s, d)
      add(new THREE.BoxGeometry(w, h, t).rotateY(-angle).translate(px, y + h / 2, pz), c)
    }
    return { length, at, box }
  }
  function bar([x, z], y, [bx, bz], by, t, c) {
    const dir = new THREE.Vector3(bx - x, by - y, bz - z)
    const rot = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      dir.clone().normalize(),
    )
    add(
      new THREE.BoxGeometry(dir.length() + t * 0.4, t, t)
        .applyQuaternion(rot)
        .translate((x + bx) / 2, (y + by) / 2, (z + bz) / 2),
      c,
    )
  }
  const ground = ([x, z]) => heightAt(x, z) - building.base
  const bottom = Math.min(...r.map(ground)) - 1
  const { landing, run, count, step } = arenaSteps
  const recess = count * run + landing
  const plaza = ground(r[24]),
    door = plaza + count * step,
    canopy = plaza + 12.35
  // Set back the glass from the canopy edge to leave room for the stairs
  // and handrails on the building side of the collision boundary.
  building.sideDoors = []
  const arc = r.slice(20, 28)
  const setback = (depth) =>
    arc.map(([x, z], i) => {
      const [ax, az] = arc[Math.max(0, i - 1)],
        [bx, bz] = arc[Math.min(i + 1, arc.length - 1)]
      const k = depth / Math.hypot(bx - ax, bz - az)
      return [x - (bz - az) * k, z + (bx - ax) * k]
    })
  const glass = setback(recess)
  const concourse = [...r.slice(0, 20), ...glass, ...r.slice(28)]
  building.rings = [concourse]
  building.doorLevel = building.base + door
  slab(concourse, bottom, canopy, brick)
  const upper = [
    ...r.slice(0, 18),
    edge(r[22], r[23]).at(1, -6),
    edge(r[23], r[25]).at(6, -9),
    ...r.slice(28),
  ]
  slab(upper, canopy - 0.2, canopy + 2.65, brick)
  slab(upper, canopy + 2.65, canopy + 2.83, '#818d97')
  for (let i = 0; i < upper.length; i++) {
    const { length: l, box } = edge(upper[i], upper[(i + 1) % upper.length])
    if (l < 0.5) continue
    box(l / 2, 0, canopy + 0.52, l, 1, 0.13, band)
    box(l / 2, 0, canopy + 2.66, l, 0.25, 0.33, zinc)
    if (i >= 17 && i < 20) continue
    box(l / 2, 0, plaza + 0.45, l, 0.69, 0.14, band)
    box(l / 2, 0, canopy - 0.32, l, 0.32, 0.22, '#954f3e')
    if (i >= 29 && l > 12) {
      const y = ground(upper[i]) + 4.8
      for (const f of [0.27, 0.73]) {
        box(l * f, 0.16, y, l * 0.34, 2.16, 0.32, rail)
        for (let j = 0; j < 13; j++) box(l * f, 0.36, y + j * 0.17, l * 0.34, 0.048, 0.18, zinc)
      }
    }
    if (l < 6) continue
    const bays = Math.ceil(l / 8)
    for (let k = 0; k < bays; k++) {
      const s = ((k + 0.5) * l) / bays
      box(s, 0.12, plaza + 1.14, 0.45, 10.24, 0.46, '#ab573e')
      box(s, 0.12, canopy - 0.64, 0.62, 0.32, 0.55, concrete)
      if (i === 1 || i === 12 || i === 14 || i === 25 || i === 33) {
        const floor = ground(edge(upper[i], upper[(i + 1) % upper.length]).at(s, 0))
        const face = edge(upper[i], upper[(i + 1) % upper.length])
        const [x, z] = face.at(s, 0),
          [a, b] = face.at(s, 1)
        building.sideDoors.push({
          x,
          z,
          nx: a - x,
          nz: b - z,
          level: floor + building.base + 0.065,
        })
        box(s, 0.16, floor - 0.12, 3.12, 3.34, 0.35, rail)
        box(s, 0.64, floor + 3.22, 3.64, 0.23, 1.51, zinc)
        for (const t of [-1, 1]) box(s + t * 0.73, 0.85, floor + 3.17, 0.75, 0.054, 0.22, white)
      }
    }
  }

  // The upper bowl is a racetrack, rotated with the arena rather than the
  // street grid. Rounded ends carry through all three metal roof courses.
  const axis = edge(r[3], r[12])
  function oval(radius) {
    const points = []
    for (const side of [1, -1])
      for (let j = 0; j <= 16; j++) {
        const a = (Math.PI * j) / 16
        points.push(
          axis.at(
            axis.length / 2 + side * radius * Math.cos(a),
            -48.5 - side * (18 + radius * Math.sin(a)),
          ),
        )
      }
    return points
  }
  const rad = axis.length * 0.405,
    crown = building.h
  slab(oval(rad), canopy + 2.77, crown - 0.56, '#ebd8ae')
  slab(oval(rad + 0.28), crown - 0.89, crown - 0.51, '#998e81')
  slab(oval(rad + 1.02), crown - 0.58, crown + 0.12, zinc)
  slab(oval(rad + 1.08), crown + 0.12, crown + 0.27, white)
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      const s = axis.length / 2 + side * (rad + 2.4)
      axis.box(s, -48.5 + i * 5, canopy + 2.84, 2.6, 1.07, 3.5, zinc)
      axis.box(s, -48.5 + i * 5, canopy + 3.91, 1.95, 0.08, 2.8, rail)
    }

  // Follow the four unequal map edges as one continuous arc. The same
  // distances drive artwork UVs, so the columns frame the three scenes.
  function frontage(points) {
    const faces = points.slice(2, 6).map((p, i) => edge(p, points[i + 3]))
    const total = faces.reduce((len, f) => len + f.length, 0)
    const stops = [0]
    for (const f of faces) stops.push(stops.at(-1) + f.length / total)
    function at(t, d = 0) {
      const i = faces.findIndex((_, j) => t <= stops[j + 1] + 1e-6)
      return faces[i].at((t - stops[i]) * total, d)
    }
    return { stops, at }
  }
  const foot = frontage(arc),
    head = frontage(setback(run * count)),
    doors = frontage(glass)
  const graphics = arenaGraphics(THREE)
  for (let i = 0; i < count; i++) {
    const front = setback(i * run),
      back = setback((i + 1) * run)
    const top = plaza + (i + 1) * step
    slab([...front.slice(2, 7), ...back.slice(2, 7).reverse()], plaza - 0.6, top, '#ded5c6')
    for (let j = 2; j < 6; j++) {
      const lip = edge(front[j], front[j + 1])
      lip.box(lip.length / 2, 0, top - 0.045, lip.length, 0.045, 0.045, white)
    }
    for (const j of [2, 6]) {
      const wall = edge(front[j], back[j])
      wall.box(wall.length / 2, 0, plaza - 0.6, wall.length + 0.02, top - plaza + 0.94, 0.41, brick)
      wall.box(wall.length / 2, 0, top + 0.34, wall.length + 0.03, 0.11, 0.46, white)
    }
  }
  slab([...setback(run * count), ...setback(recess + 0.12).reverse()], plaza - 0.6, door, concrete)
  for (let j = 0; j < 13; j++) {
    const t = 0.025 + (0.95 * j) / 12,
      a = foot.at(t),
      b = head.at(t)
    railPath(railAt(a, building.base + plaza + 1), railAt(b, building.base + door + 1))
    bar(a, plaza + 1, b, door + 1, 0.062, rail)
    for (const u of [0, 0.5, 1]) {
      const p = a.map((v, k) => v + (b[k] - v) * u)
      const y = plaza + u * (door - plaza)
      bar(p, y, p, y + 1, 0.052, rail)
    }
  }
  for (let j = 0; j < 6; j++) {
    const [x, z] = foot.at((j + 0.5) / 6, 1.6)
    const y = ground([x, z])
    for (const [base, h, radius] of [
      [-0.1, 1.06, 0.105],
      [0, 0.2, 0.155],
      [0.91, 0.08, 0.135],
    ])
      add(
        new THREE.CylinderGeometry(radius, radius, h, 10).translate(x, y + base + h / 2, z),
        '#202936',
      )
  }
  slab([...arc, ...setback(recess + 0.5).reverse()], canopy - 0.87, canopy - 0.16, zinc)
  slab([...setback(-0.09), ...setback(recess + 0.5).reverse()], canopy - 0.16, canopy + 0.03, white)
  const lintel = door + 3.04,
    sill = lintel + 0.6,
    ceiling = canopy - 0.86
  for (let i = 0; i < glass.length - 1; i++) {
    const { length: l, at, box } = edge(glass[i], glass[i + 1])
    const entry = i >= 2 && i <= 5,
      cols = Math.round(l / (entry ? 1.29 : 1.98))
    const low = entry ? door : plaza + 1.8
    box(l / 2, 0.06, low, l, ceiling - low, 0.14, '#23394c')
    for (let j = 0; j < cols; j++) {
      const mid = ((j + 0.5) * l) / cols
      if (entry) {
        box(mid, 0.16, door + 0.03, l / cols - 0.1, 2.54, 0.08, j % 2 ? '#253d46' : '#354a56')
        box(mid, 0.25, door + 1.07, l / cols - 0.1, 0.07, 0.1, zinc)
        box(mid + ((j % 2 ? -0.31 : 0.31) * l) / cols, 0.3, door + 0.82, 0.06, 0.63, 0.09, white)
      } else {
        const tones = [
          '#213639',
          '#314b49',
          '#354d4f',
          '#486163',
          '#577679',
          '#658589',
          '#78979d',
          '#93adb4',
          '#a9bec1',
        ]
        const h = (ceiling - low) / tones.length
        tones.forEach((t, k) =>
          box(
            mid,
            0.14,
            low + k * h,
            l / cols,
            h,
            0.05,
            (i + j) % 3 === 0 ? tones[Math.max(0, k - 2)] : t,
          ),
        )
      }
    }
    for (let j = 0; j <= cols; j++)
      box((l * j) / cols, 0.28, low, entry ? 0.058 : 0.082, ceiling - low, 0.105, white)
    const rows = entry ? 5 : 9,
      start = entry ? sill : low
    for (let j = 0; j <= rows; j++)
      box(l / 2, 0.28, start + (j * (ceiling - start)) / rows, l, 0.062, 0.12, zinc)
    if (entry) {
      box(l / 2, 0.22, door + 2.6, l, 0.135, 0.19, white)
      box(l / 2, 0.58, lintel, l + 0.12, 0.6, 1.35, white)
      const u = 1 - doors.stops[i - 1],
        v = 1 - doors.stops[i - 2]
      graphics?.panel(at(0, 0.195), at(l, 0.195), sill, ceiling, u, v, 1, 430)
      graphics?.panel(
        at(-0.06, 1.28),
        at(l + 0.06, 1.28),
        lintel + 0.01,
        sill - 0.01,
        u,
        v,
        446,
        68,
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = doors.at(i / 3, 0.77)
    add(
      new THREE.CylinderGeometry(0.42, 0.46, ceiling - door, 20).translate(
        x,
        (door + ceiling) / 2,
        z,
      ),
      '#d4dce0',
    )
  }

  // Brick lantern and glass crown at the right end of the concourse.
  const tower = edge(r[20], r[22]),
    center = tower.length * 0.36,
    towerTop = crown + 0.54
  tower.box(center, -2, bottom, 6.4, towerTop - bottom, 5.65, '#b8654c')
  for (const y of [plaza + 1, towerTop - 2.95]) tower.box(center, -2, y, 6.47, 0.92, 5.72, band)
  tower.box(center, -2, towerTop, 6.32, 2.35, 5.55, '#8cb4bc')
  for (let i = 0; i < 4; i++) tower.box(center, -2, towerTop + 0.75 * i, 6.48, 0.12, 5.7, zinc)
  for (const x of [-3.14, 0, 3.14])
    for (const z of [-4.77, 0.77]) tower.box(center + x, z, towerTop, 0.16, 2.37, 0.16, white)
  graphics?.panel(
    tower.at(center - 2.96, 1.05),
    tower.at(center + 2.96, 1.05),
    towerTop - 3.74,
    towerTop - 0.63,
    0,
    0.5,
    522,
    493,
  )
  tower.box(center, 0.93, towerTop - 6.14, 1.93, 2.24, 0.2, rail)
  graphics?.panel(
    tower.at(center - 0.9, 1.045),
    tower.at(center + 0.9, 1.045),
    towerTop - 6.08,
    towerTop - 3.96,
    1141 / 2048,
    1529 / 2048,
    551,
    458,
  )

  const geometry = mergeGeometries(
    parts.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')),
  )
  const mesh = new THREE.Mesh(geometry, material)
  if (graphics) mesh.add(graphics.mesh())
  mesh.position.y = building.base
  return mesh
}
