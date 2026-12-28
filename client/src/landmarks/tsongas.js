import { railPath, railAt } from '../grinds.js'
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
  const blue = '#123d81',
    rail = '#374958',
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
  // Raised lettering is geometry, so the shared world lighting and fog apply.
  const strokes = {
    T: '0020 1014',
    S: '20000102222404',
    O: '0020240400',
    N: '04002420',
    G: '200004242212',
    A: '04002024 0222',
    C: '20000424',
    E: '20000424 0212',
    R: '0400202202 1224',
    U: '00042420',
    M: '0400122024',
    L: '000424',
    W: '0004122420',
    P: '0400202202',
    '.': '1314',
  }
  function text(face, label, d, y, width, color) {
    const scale = width / (label.length * 3.5),
      thick = scale * 0.53
    ;[...label].forEach((letter, i) => {
      if (!strokes[letter]) return
      const start = (face.length - width) / 2 + (i * 3.5 + 0.75) * scale
      for (const line of strokes[letter].split(' ')) {
        for (let j = 2; j < line.length; j += 2) {
          const point = (k) => face.at(face.length - start - line[k] * scale, d)
          const level = (k) => y + (4 - line[k + 1]) * scale
          bar(point(j - 2), level(j - 2), point(j), level(j), thick, color)
        }
      }
    })
  }

  const ground = ([x, z]) => heightAt(x, z) - building.base
  const bottom = Math.min(...r.map(ground)) - 1
  const plaza = ground(r[24]),
    door = plaza + 1.16,
    canopy = plaza + 11.7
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
  const glass = setback(3.15)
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

  // Radial treads and the curved aluminum fascia. Keep the steps inside
  // the mapped footprint, with no invisible collision added to the plaza.
  for (let i = 0; i < 8; i++) {
    const front = setback(i * 0.345),
      back = setback((i + 1) * 0.345)
    slab(
      [...front.slice(2, 7), ...back.slice(2, 7).reverse()],
      plaza - 0.6,
      plaza + 0.145 * (i + 1),
      i % 2 ? concrete : '#d6cfc6',
    )
  }
  slab([...setback(2.76), ...setback(3.26).reverse()], plaza - 0.6, door, '#b86950')
  for (let i = 2; i < 6; i++) {
    const front = edge(arc[i], arc[i + 1]),
      back = edge(glass[i], glass[i + 1])
    const n = Math.ceil(front.length / 4.7)
    for (let j = 0; j < n; j++) {
      const a = front.at((front.length * j) / n, 0),
        b = back.at((back.length * j) / n, 0)
      railPath(railAt(a, building.base + plaza + 1), railAt(b, building.base + door + 1))
      bar(a, plaza + 0.04, a, plaza + 1, 0.065, rail)
      bar(a, plaza + 1, b, door + 1, 0.075, rail)
      bar(b, door, b, door + 1, 0.065, rail)
    }
  }
  slab([...arc, ...setback(4.4).reverse()], canopy - 0.87, canopy - 0.16, zinc)
  slab([...setback(-0.09), ...setback(4.4).reverse()], canopy - 0.16, canopy + 0.03, white)
  for (let i = 0; i < glass.length - 1; i++) {
    const face = edge(glass[i], glass[i + 1]),
      { length: l, at, box } = face
    const entry = i >= 2 && i <= 5,
      cols = Math.round(l / (entry ? 1.34 : 1.9))
    const low = entry ? door : plaza + 0.85
    box(l / 2, 0.06, low, l, canopy - low - 0.8, 0.14, '#294967')
    for (let j = 0; j < cols; j++) {
      const mid = ((j + 0.5) * l) / cols
      for (let row = 0; row < 5; row++) {
        const tint = ['#325679', '#446688', '#507797', '#6995b1', '#81abc2'][row]
        box(
          mid,
          0.14,
          door + 3.25 + row * 1.22,
          l / cols - 0.04,
          1.19,
          0.05,
          (i + j) % 3 === 0 ? '#35597b' : tint,
        )
      }
      if (entry) {
        box(mid, 0.16, door + 0.11, l / cols - 0.1, 2.48, 0.08, j % 2 ? '#243746' : '#314d5d')
        box(mid, 0.25, door + 1.07, l / cols - 0.1, 0.07, 0.1, zinc)
        box(mid + ((j % 2 ? -0.31 : 0.31) * l) / cols, 0.3, door + 0.82, 0.06, 0.63, 0.09, white)
      }
    }
    for (let j = 0; j <= cols; j++)
      box((l * j) / cols, 0.21, low, 0.093, canopy - low - 0.86, 0.14, white)
    for (let row = 0; row <= 5; row++)
      box(l / 2, 0.2, door + 3.21 + row * 1.22, l, 0.086, 0.18, zinc)
    box(l / 2, 0.22, door + 2.6, l, 0.135, 0.19, white)
    if (entry) box(l / 2, 0.58, door + 3.04, l + 0.08, 0.68, 1.35, white)
    if (i === 2 || i === 3 || i === 5 || i === 6) {
      const [x, z] = at(0, 0.58)
      add(
        new THREE.CylinderGeometry(0.46, 0.48, canopy - plaza, 12).translate(
          x,
          (canopy + plaza) / 2 - 0.8,
          z,
        ),
        zinc,
      )
    }
    if (entry) {
      // The map winds clockwise on screen, so this inscription reads from
      // the last bay back toward the brick tower when viewed from the plaza.
      const label = ['UMASS LOWELL', 'CENTER AT', 'TSONGAS', 'PAUL E.'][i - 2]
      text(face, label, 1.34, door + 3.13, label.length * 0.416, blue)
      // Graphic ice-blue and scarlet bands behind the curtain-wall mullions.
      // The real crowd photographs and team marks are not embedded here.
      for (let j = 0; j < cols; j++) {
        const mid = ((j + 0.5) * l) / cols
        const row = Math.min(3, Math.floor(((i === 2 || i === 3 ? j : cols - 1 - j) * 4) / cols))
        for (let k = 0; k <= row; k++) {
          const color = k === row ? '#a2bfd9' : k === row - 1 ? '#225294' : blue
          box(mid, 0.232, door + 3.25 + k * 1.22, l / cols - 0.06, 1.16, 0.015, color)
        }
        box(mid, 0.254, door + 3.25 + row * 1.22, l / cols - 0.06, 0.2, 0.022, '#b23447')
      }
    }
  }

  // Projecting brick lantern to the right of the entrance, with a band
  // wrapped around all four sides and an aluminum-framed glazed crown.
  const tower = edge(r[21], r[23]),
    center = tower.length * 0.215
  const towerTop = crown + 1.28
  tower.box(center, -2, bottom, 4.5, towerTop - bottom, 5.65, '#ad543e')
  for (const y of [plaza + 1, towerTop - 2.95]) tower.box(center, -2, y, 4.57, 0.92, 5.72, band)
  tower.box(center, -2, towerTop, 4.42, 2.35, 5.55, '#8cb4bc')
  for (let i = 0; i < 4; i++) tower.box(center, -2, towerTop + 0.75 * i, 4.58, 0.12, 5.7, zinc)
  for (const x of [-2.2, 2.2])
    for (const z of [-4.77, 0.77]) tower.box(center + x, z, towerTop, 0.16, 2.37, 0.16, white)
  const sign = edge(tower.at(center - 2.2, 0.83), tower.at(center + 2.2, 0.83))
  for (const [word, y, w] of [
    ['TSONGAS', towerTop - 2.51, 4.05],
    ['CENTER', towerTop - 3.32, 3.25],
  ]) {
    text(sign, word, 0.09, y, w, blue)
  }
  tower.box(center, 0.93, towerTop - 4.93, 1.66, 1.27, 0.18, blue)
  text(sign, 'UML', 0.29, towerTop - 4.59, 1.41, white)

  const geometry = mergeGeometries(
    parts.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')),
  )
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = building.base
  return mesh
}
