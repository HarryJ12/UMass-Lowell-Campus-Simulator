import { railPath, railAt } from '../grinds.js'
import { diningTerrace } from './foxSide.js'
import { cafe } from './cafe.js'
// Fox Hall, OSM relation 21916555. The import flattens the eight member
// ways to the relation's level count. Restore the individual parts here.
// 226 ft roof height: UML Sustainability Trails. Entrance details:
// https://www.leftfieldpm.com/portfolioproject/umass-lowell-fox-hall
const roofHeight = 226 * 0.3048
const podium = 8.6
const tower = roofHeight - 3.3
const concrete = '#ddcfb4'
const lintel = '#e7d9c2'
const brick = '#6b3c34'
const charcoal = '#3e424b'
const glass = ['#416079', '#344151', '#638093', '#465669', '#425364', '#9b9380']
const assemblies = new WeakMap()

export default function fox({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const member = Number(building.id.split('_')[1] || 0)
  const isCore = [3, 4, 6].includes(member)
  const isTower = member === 5
  const isCanopy = member === 1
  const height = isTower ? tower : isCore ? roofHeight : podium
  const base = heightAt(-73.8, -417.2)
  const ring = building.rings[0]
  building.base = base + (isCanopy ? podium - 1.6 : 0)
  building.top = base + height
  building.h = building.top - building.base
  const group = new THREE.Group()
  const parts = []
  function add(geometry, color) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    parts.push(paint(flat.deleteAttribute('uv'), color))
  }
  function slab(bottom, top, color, points = ring) {
    const outline = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))
    const geo = new THREE.ExtrudeGeometry(outline, { depth: top - bottom, bevelEnabled: false })
    add(geo.rotateX(-Math.PI / 2).translate(0, bottom, 0), color)
  }
  // Local X advances along the wall and negative Z points outside.
  function face([x, z], [endX, endZ]) {
    const angle = -Math.atan2(endZ - z, endX - x)
    const length = Math.hypot(endX - x, endZ - z)
    function detail(u, y, out, width, h, depth, color) {
      const panel = depth
        ? new THREE.BoxGeometry(width, h, depth)
        : new THREE.PlaneGeometry(width, h).rotateY(Math.PI)
      add(panel.translate(u, y, -out).rotateY(angle).translate(x, 0, z), color)
    }
    const at = (u, out) => [
      x + Math.cos(angle) * u - Math.sin(angle) * out,
      z - Math.sin(angle) * u - Math.cos(angle) * out,
    ]
    return { length, detail, at, angle }
  }
  const walls = ring.map((point, i) => face(point, ring[(i + 1) % ring.length]))
  const bottom = Math.min(-0.8, ...ring.map(([x, z]) => heightAt(x, z) - base - 0.5))
  if (isTower) {
    // Recess the east wing under the dorm floors to expose the stair tower.
    const end = walls[25],
      returnAt = (u) => end.at(u, -5.62)
    const lower = [...ring.slice(0, 24), returnAt(0), returnAt(end.length), ...ring.slice(27)]
    slab(bottom, 10.74, '#633d35', lower)
    slab(10.74, 11.02, '#918678')
    slab(11.02, height - 0.16, concrete)
    for (const u of [1.4, 6.8, 12.5]) {
      end.detail(u, 10.73, -2.62, 0.31, 0.38, 5.7, '#aba396')
      end.detail(u + 0.45, 10.709, -1.15, 0.31, 0.095, 0.32, charcoal)
    }
  } else
    slab(
      isCanopy ? podium - 1.4 : bottom,
      height - 0.16,
      isCore ? brick : isCanopy ? '#ac4930' : concrete,
    )
  slab(height - 0.16, height, isTower || isCore ? charcoal : '#806c60')

  function pairedWindows({ length, detail }, floorCount, start, end) {
    const bays = Math.max(1, Math.round(length / 3.5))
    const step = length / bays
    const floor = (end - start) / floorCount
    for (let bay = 0; bay < bays; bay++) {
      const center = (bay + 0.5) * step
      const pair = Math.min(1.75, step * 0.62)
      detail(center, (start + end) / 2, 0.03, pair + 0.13, end - start, 0, '#ae9980')
      for (const sign of [-1, 1]) {
        detail(
          center + sign * (pair / 2 + 0.12),
          (start + end) / 2,
          0.115,
          0.105,
          end - start,
          0.27,
          lintel,
        )
      }
      for (let level = 0; level < floorCount; level++) {
        const y = start + (level + 0.53) * floor
        const shade = glass[(bay * 7 + level * 11 + Math.floor(level / 3)) % glass.length]
        detail(center, y, 0.056, pair, floor * 0.55, 0, '#343034')
        for (const sign of [-1, 1]) {
          detail(center + sign * pair * 0.24, y + 0.1, 0.088, pair * 0.41, floor * 0.42, 0, shade)
        }
        detail(center, y - floor * 0.11, 0.11, pair, 0.057, 0, '#29282a')
        detail(center, y - floor * 0.32, 0.083, 0.45, 0.075, 0, '#58473f')
      }
    }
  }
  if (isTower) {
    // Exterior edges of the two dorm wings. The narrow tips of each wing
    // have an inset central window strip instead of a repeated long facade.
    for (const index of [4, 8, 23, 27]) {
      const wall = walls[index]
      pairedWindows(wall, 16, index === 23 || index === 27 ? 11.02 : podium + 0.6, tower - 0.56)
      wall.detail(wall.length / 2, tower - 0.35, 0.12, wall.length, 0.32, 0.32, lintel)
    }
    for (const index of [6, 25]) {
      const { length, detail } = walls[index]
      const span = length * 0.46
      const start = index === 25 ? 11.02 : podium
      detail(
        length / 2,
        (tower + start) / 2,
        0.055,
        span,
        tower - start,
        0,
        index === 25 ? '#a15346' : '#a08c76',
      )
      for (let level = 0; level < 16; level++) {
        const y = start + ((level + 0.53) * (tower - start)) / 16
        detail(length / 2, y, 0.09, span - 0.4, 1.92, 0, '#465764')
        for (let m = -2; m <= 2; m++)
          detail(length / 2 + (m * span) / 6, y, 0.13, 0.085, 1.94, 0, lintel)
      }
    }
    // Glazed lift lobby and pale precast shaft above the Pawtucket St doors.
    const front = face(ring[15], ring[18])
    const width = front.length
    const storey = (tower - podium) / 16
    front.detail(width / 2, (tower + podium) / 2, 0.13, width, tower - podium, 0.4, brick)
    front.detail(
      width * 0.34,
      (tower + podium) / 2,
      0.39,
      width * 0.39,
      tower - podium,
      0.27,
      '#374f65',
    )
    for (let level = 0; level < 16; level++) {
      const y = podium + level * storey
      front.detail(
        width * 0.34,
        y + storey * 0.53,
        0.56,
        width * 0.37,
        storey * 0.81,
        0,
        level % 4 === 0 ? '#c3b08a' : '#809ba4',
      )
      front.detail(width * 0.34, y + 0.08, 0.58, width * 0.39, 0.28, 0.16, charcoal)
    }
    for (let index = 0; index <= 4; index++) {
      front.detail(
        width * (0.15 + index * 0.095),
        (tower + podium) / 2,
        0.63,
        0.075,
        tower - podium,
        0.11,
        charcoal,
      )
    }
    front.detail(
      width * 0.74,
      (roofHeight + podium) / 2,
      1.12,
      width * 0.4,
      roofHeight - podium,
      2.3,
      lintel,
    )
    front.detail(width * 0.74, roofHeight - 0.65, 2.29, width * 0.36, 0.22, 0.12, '#fff2c0')
    front.detail(width / 2, 3.35, 0.12, width, 6.7, 0.28, '#455967')
    for (let index = 0; index <= 10; index++)
      front.detail((width * index) / 10, 3.3, 0.31, 0.11, 6.6, 0.16, lintel)
    front.detail(width / 2, 3, 0.31, width, 0.18, 0.19, lintel)
  } else if (isCanopy) {
    const { length, detail, at, angle } = face(ring[2], ring[4])
    const steel = '#abb4b5'
    function banner(u, text, background, ink) {
      const canvas = document.createElement('canvas')
      canvas.width = 1024
      canvas.height = 220
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = background
      ctx.fillRect(0, 0, 1024, 220)
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.font = '800 130px Barlow'
      ctx.fillText(text, 512, 154, 964)
      const map = new THREE.CanvasTexture(canvas)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 4
      const [x, z] = at(u, 0.581)
      const g = new THREE.PlaneGeometry(3.28, 0.87).rotateZ(Math.PI / 2).rotateY(angle + Math.PI)
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map }))
      mesh.position.set(x, base + 4.81, z)
      group.add(mesh)
      detail(u, 4.7, 0.5, 1.02, 3.86, 0.12, background)
      detail(u, 3.04, 0.58, 0.99, 0.12, 0.05, '#dc4e42')
      detail(u, 6.54, 0.58, 0.99, 0.11, 0.05, '#fae6bc')
    }
    detail(length / 2, podium - 0.04, 0.12, length + 0.35, 0.34, 0.35, lintel)
    detail(length / 2, podium - 1.47, 0.12, length + 0.35, 0.16, 0.35, lintel)
    for (let i = 0; i <= 8; i++) {
      const u = (length * i) / 8
      if (i !== 4) detail(u, (podium + bottom) / 2, 0.06, 0.34, podium - bottom, 0.7, lintel)
      if (i === 3) banner(u, 'FOX HALL', '#0057a9', '#ffffff')
      if (i === 5) banner(u, 'UNIVERSITY DINING COMMONS', '#faf4e6', '#134785')
    }
    // Glazing returns into the shadow of the portico on either side of
    // the central vestibule. The doors stay on the surveyed outline.
    const bay = length / 8
    detail(length / 2, 3.43, -0.07, 2 * bay, 6.22, 0.16, '#293a49')
    for (let i = 0; i <= 24; i++) {
      const setback = Math.abs(i - 12) <= 3 ? 0 : 2.39
      detail((i * length) / 24, 3.46, 0.036 - setback, 0.064, 6.33, 0.092, steel)
    }
    for (const sign of [-1, 1]) {
      const center = length / 2 + sign * 2.5 * bay
      detail(center, 3.43, -2.46, 3 * bay, 6.22, 0.16, '#213744')
      for (const u of [center - 1.5 * bay, center + 1.5 * bay]) {
        detail(u, 3.43, -1.2, 0.12, 6.22, 2.4, '#253848')
      }
      detail(center, 3.14, -2.33, 3 * bay, 0.092, 0.114, steel)
      for (const u of [center - 2, center + 2]) cafe(THREE, add, at(u, 1.59), 0.41, angle)
      for (const offset of [4.99, 10.35]) {
        const u = length / 2 + sign * offset
        detail(u, 0.78, 3.25, 2.46, 0.74, 0.85, '#9a988f')
        detail(u, 1.11, 3.25, 2.54, 0.108, 0.91, '#cecabc')
        for (let j = -3; j <= 3; j++) {
          const [x, z] = at(u + j * 0.311, 3.25)
          add(
            new THREE.IcosahedronGeometry(0.37, 1)
              .scale(1, 1.1 + 0.28 * Math.cos(j * 5), 1)
              .translate(x, 1.28, z),
            j % 2 ? '#49713e' : '#567e39',
          )
        }
      }
    }
    detail(length / 2, bottom / 2 + 0.205, -2.4, length, 0.41 - bottom, 12.6, '#c3b29a')
    // The forecourt falls away from the lobby. Anchor the last riser to it.
    const run = 0.34,
      count = 8,
      landing = 3.9,
      foot = landing + count * run
    const step = (base + 0.41 - heightAt(-73.95 - 0.204 * foot, -425.05 - 0.979 * foot)) / count
    building.stair = { run, count, landing, step, level: base + 0.41 }
    for (let i = 0; i < count; i++) {
      const y = 0.41 - i * step,
        d = landing + (i + 0.5) * run
      detail(length / 2, y - 1.25, d, 7.1, 2.5, run, '#aa9985')
      detail(length / 2, y - 0.021, d + 0.153, 7.11, 0.045, 0.055, '#e0d4c4')
    }
    for (const side of [-1, 1]) {
      const u = length / 2 + side * 3.35
      for (let i = 0; i <= count; i += 2)
        detail(u, 0.82 - i * step, landing + i * run, 0.069, 1.03, 0.066, steel)
      railPath(railAt(at(u, landing), base + 1.33), railAt(at(u, foot), base + 1.33 - step * count))
      const rail = new THREE.BoxGeometry(0.07, 0.074, count * Math.hypot(run, step) + 0.06)
        .rotateX(-Math.atan2(step, run))
        .translate(u, 1.33 - (step * count) / 2, -landing - (count * run) / 2)
        .rotateY(angle)
        .translate(ring[2][0], 0, ring[2][1])
      add(rail, steel)
    }
  } else if (isCore) {
    for (const { length, detail } of walls) {
      if (length < 3.1) continue
      for (let i = 0; i < 4; i++)
        detail((length * (i + 1)) / 5, roofHeight - 1.7, 0.065, 0.32, 1.28, 0, '#d6b674')
    }
    if (member === 4) {
      const { length: L, detail: f } = walls[0]
      f(L / 2, 36, 0.14, L, 55, 0.35, charcoal)
      for (let i = 0; i < 16; i++) {
        f(L * 0.45, 10.28 + i * 3.43, 0.34, L * 0.73, 3.26, 0.046, '#56819b')
        f(L * 0.45, 8.68 + i * 3.43, 0.36, L * 0.74, 0.105, 0.08, '#b5bfc0')
      }
      for (const r of [0.08, 0.32, 0.58, 0.82]) f(L * r, 36, 0.38, 0.062, 55, 0.053, '#adb4b5')
      f(L * 0.04, 36, 0.29, 0.55, 55, 0.63, concrete)
      walls[1].detail(0.59, 36, 0.22, 1.21, 55, 0.53, charcoal)
      add(
        new THREE.CylinderGeometry(0.04, 0.14, 8, 8).translate(-60, roofHeight + 4, -412),
        '#92504a',
      )
      add(new THREE.SphereGeometry(0.15, 8, 5).translate(-60, roofHeight + 8, -412), '#ea4f29')
    }
  } else if (member === 0) {
    diningTerrace({
      T: THREE,
      face: face(ring[2], ring[5]),
      side: walls[1],
      base,
      add,
      heightAt,
      building,
      cafe,
    })
  } else {
    for (const { length, detail } of walls) {
      if (length < 6) continue
      detail(length / 2, (3.24 + bottom) / 2, 0.05, length, 3.24 - bottom, 0.16, brick)
      detail(length / 2, 3.4, 0.23, length + 0.1, 0.21, 0.56, lintel)
      detail(length / 2, podium - 0.22, 0.12, length + 0.1, 0.24, 0.31, lintel)
      const panes = Math.floor(length / 2.35)
      for (let i = 0; i < panes; i++) {
        detail(
          ((i + 0.5) * length) / panes,
          5.85,
          0.12,
          length / panes - 0.21,
          2.59,
          0.25,
          glass[i % 4],
        )
      }
    }
  }
  // One mesh across all eight records, even if their iteration order changes.
  let assembly = assemblies.get(material)
  if (!assembly) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material)
    mesh.position.y = base
    group.add(mesh)
    assembly = { mesh, pieces: [] }
    assemblies.set(material, assembly)
  }
  assembly.pieces.push(mergeGeometries(parts))
  if (assembly.pieces.length === 8) {
    assembly.mesh.geometry.dispose()
    assembly.mesh.geometry = mergeGeometries(assembly.pieces)
    assemblies.delete(material)
  }
  return group
}
