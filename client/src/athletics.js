import { pieces } from './rider.js'
import { soccer, hockey } from './cushing.js'
const white = '#fffbed',
  metal = '#9ea9ad',
  blue = '#164d8f',
  dark = '#2c3942'
function bleachers(p, u, v, length, rows, run) {
  for (let j = 0; j < rows; j++) {
    const h = 0.31 * (j + 1),
      z = v + run * (j + 0.5)
    p.box(metal, u, h - 0.08, z, length, 0.16, run + 0.008)
    for (let i = 0; i < 3; i++)
      p.box(
        j % 4 ? blue : '#cad1d2',
        u + ((i - 1) * length) / 3,
        h + 0.2,
        z - 0.17,
        length / 3 - 1,
        0.135,
        0.33,
      )
  }
  const back = v + run * rows,
    top = 0.31 * rows
  p.box('#687781', u, top / 2, back, length, top, 0.12)
  for (let j = 0; j <= 10; j++) {
    const x = u + (j / 10 - 0.5) * length
    p.beam(metal, [x, -0.3, back], [x, top + 1.04, back], 0.05)
    p.beam(dark, [x, 0, v], [x, top - 0.15, back], 0.071)
  }
  for (const y of [0.52, 1]) p.box(metal, u, top + y, back, length, 0.07, 0.07)
}
function booth(p, u, v, y, width) {
  p.box('#c9c7bb', u, y + 1.44, v, width, 2.88, 3.27)
  p.box(blue, u, y + 2.94, v, width + 0.61, 0.23, 3.95)
  p.box('#273e51', u, y + 1.69, v - 1.65, width - 0.46, 1.44, 0.08)
  for (let i = -3; i <= 3; i++)
    p.box(metal, u + (i * (width - 0.46)) / 7, y + 1.69, v - 1.72, 0.065, 1.47, 0.08)
}
// The mapped structures are the spectator stand and the soccer press box.
// Their original footprints remain solid.
export function grandstand({ building: b, heightAt }) {
  const large = b.id === 'w214329880',
    frame = large ? hockey : soccer,
    p = pieces()
  const base = heightAt(frame.x, frame.z)
  if (large) {
    bleachers(p, -1.6, 47.55, 34.4, 15, 0.86)
    booth(p, -1.6, 61.1, 4.64, 14.2)
  } else {
    p.box('#9b6553', 6.36, 1.47, 44.99, 12.7, 3.35, 3.65)
    booth(p, 6.36, 44.99, 3.12, 12.7)
  }
  b.top = base + (large ? 7.7 : 6.3)
  const mesh = p.mesh()
  mesh.rotation.y = -frame.angle
  mesh.position.set(frame.x, base, frame.z)
  return mesh
}
export function athletics(scene, height, solids) {
  for (const f of [soccer, hockey]) {
    const p = pieces(),
      green = f === soccer
    if (green)
      for (const [u, len] of [
        [-32, 19],
        [-10.65, 15.8],
        [12.5, 19],
      ]) {
        bleachers(p, u, 40, len, 4, 0.7)
        solids?.box(...f.at(u, 41.4), -f.angle, len / 2, 1.4)
      }
    for (const side of [-1, 1]) {
      const u = side * (green ? 53 : 45.7),
        w = green ? 3.66 : 1.83,
        h = green ? 2.44 : 2.14,
        d = side * (green ? 1.86 : 1.24)
      for (const v of [-w, w]) {
        p.beam(white, [u, 0, v], [u, h, v], 0.064)
        p.beam(metal, [u, h, v], [u + d, 0, v], 0.043)
        solids?.post(...f.at(u, v), 0.087)
      }
      p.beam(white, [u, h, -w], [u, h, w], 0.065)
      for (let j = 0; j <= 18; j++) {
        const v = w * (j / 9 - 1)
        p.beam(white, [u, h, v], [u + d, 0, v], 0.013)
      }
      for (let j = 0; j <= 8; j++)
        p.box(white, u + (d * j) / 8, h * (1 - j / 8), 0, 0.028, 0.023, w * 2)
      solids?.box(...f.at(u + d * 0.62, 0), -f.angle, Math.abs(d) * 0.38, w)
      for (const end of [-1, 1]) {
        const a = end * (green ? 49 : 37),
          v = side * (green ? 37.4 : 46.15)
        p.beam(metal, [a, -0.26, v], [a, 18.6, v], 0.195, 0.114)
        solids?.post(...f.at(a, v), 0.22)
        p.box(dark, a, 18.8, v, 3.96, 1.64, 0.4)
        for (let j = -2; j <= 2; j++)
          for (const y of [18.43, 19.18])
            p.box(white, a + j * 0.76, y, v - side * 0.24, 0.63, 0.59, 0.1)
      }
    }
    const mesh = p.mesh()
    mesh.position.set(f.x, height(f.x, f.z), f.z)
    mesh.rotation.y = -f.angle
    mesh.name = green ? 'Cushing Field' : 'Wicked Blue Field'
    scene.add(mesh)
  }
}
