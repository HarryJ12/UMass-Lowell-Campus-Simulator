import { railPath, railAt } from './grinds.js'
import * as T from 'three'
import { bagelSign } from './bagelSign.js'
import { pieces } from './rider.js'

// +Z faces the road and +X points right as seen from the street.
export function cafeEntrance(group, e, solids) {
  const p = pieces(),
    stone = '#948e82',
    cap = '#ccd0c9',
    iron = '#222933'
  const yaw = Math.atan2(e.nx, e.nz)
  const block = (u, d, w, t) =>
    solids?.box(e.x + e.nz * u + e.nx * d, e.z - e.nx * u + e.nz * d, yaw, w / 2, t / 2)
  p.box(stone, 0, -1.3, e.landing / 2, e.width, 2.6, e.landing + 0.01)
  for (let j = 0; j < e.count; j++) {
    const h = -j * e.step,
      d = e.landing + j * e.run
    p.box(j % 2 ? stone : '#a19b90', 0, h - 1.19, d + e.run / 2, e.width, 2.38, e.run + 0.002)
    p.box(cap, 0, h - 0.026, d + e.run, e.width, 0.052, 0.038)
  }
  for (const x of [-5.54, -1.83, 1.83, 5.54]) {
    const base = e.landing - 0.47
    p.box('#898273', x, 1.66, base, 0.48, 3.33, 0.62)
    block(x, base, 0.48, 0.62)
    for (let i = 0; i <= e.count; i++) {
      const d = e.landing + i * e.run,
        h = -e.step * i
      p.beam(iron, [x, h - 0.04, d], [x, h + 0.98, d], i % 4 ? 0.021 : 0.044)
    }
    const track = (d, h) => [e.x + e.nz * x + e.nx * d, e.level + h, e.z - e.nx * x + e.nz * d]
    railPath(track(base, 0.98), track(e.landing, 0.98), track(e.end, 0.98 - e.count * e.step))
    for (const h of [0.39, 0.98]) {
      p.beam(iron, [x, h, base], [x, h, e.landing], 0.042)
      p.beam(iron, [x, h, e.landing], [x, h - e.count * e.step, e.end], 0.042)
    }
    block(x, (base + e.end) / 2, 0.1, e.end - base)
  }
  p.box('#bcb8ac', 0, 3.67, 2.76, 12.1, 0.79, 5.6)
  p.box('#6d6c65', 0, 3.73, 5.56, 12.15, 0.85, 0.14)
  for (let i = -16; i <= 16; i++) p.box(stone, i * 0.365, 3.75, 5.64, 0.323, 0.74, 0.08)
  p.box(cap, 0, 4.184, 2.77, 12.24, 0.095, 5.85)
  for (const u of [-4, 0, 4]) p.oval('#ffe9b6', u, 3.255, 4.7, 0.19, 0.046, 0.19)
  // Concrete sign pier beside the last flight.
  p.box(stone, 7.32, 3.32, 3.64, 2.85, 11.6, 2.95)
  block(7.32, 3.64, 2.85, 2.95)
  // Double-faced blade on two short steel brackets, clear of the sidewalk.
  const center = 6.36
  for (const y of [1.29, 2.09]) {
    p.box(iron, 7.32, y, 5.15, 0.26, 0.23, 0.11)
    p.box(iron, 7.32, y, 5.53, 0.124, 0.103, 0.78)
    for (const x of [7.23, 7.41]) p.beam(cap, [x, y, 5.2], [x, y, 5.221], 0.019)
  }
  const drum = (x, r, w, c) =>
    p.add(new T.CylinderGeometry(r, r, w, 80).rotateZ(Math.PI / 2), c, x, 1.69, center)
  drum(7.32, 0.765, 0.306, '#273041')
  for (const side of [-1, 1]) {
    drum(7.32 + side * 0.147, 0.778, 0.034, '#101622')
    drum(7.32 + side * 0.121, 0.77, 0.015, '#465061')
  }
  const root = p.mesh()
  root.name = 'Einstein Bros. Bagels'
  root.position.set(e.x, e.level, e.z)
  root.rotation.y = yaw
  const canvas = document.createElement('canvas')
  bagelSign(canvas)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const disk = new T.CircleGeometry(0.743, 80),
    ink = new T.MeshBasicMaterial({ map })
  for (const side of [-1, 1]) {
    const seal = new T.Mesh(disk, ink)
    seal.name = 'Einstein blade sign'
    seal.rotation.y = (side * Math.PI) / 2
    seal.position.set(7.32 + side * 0.17, 1.69, center)
    root.add(seal)
  }
  group.add(root)
}
