import * as T from 'three'
import { courts } from './courts.js'
import { pieces } from './rider.js'

export function hoops(scene, heightAt, solids) {
  const p = pieces(),
    steel = '#454d56',
    rim = '#ec521c',
    white = '#fffdf3'
  p.box(steel, 0, 1.81, 0, 0.17, 3.83, 0.17)
  p.box('#103f71', 0, 0.95, 0, 0.31, 1.97, 0.31)
  p.beam(steel, [0, 2.13, 0], [0, 3.5, 1.79], 0.079)
  p.box(steel, 0, 3.52, 0.965, 0.135, 0.16, 2.01)
  p.box(white, 0, 3.475, 2, 1.83, 1.08, 0.077)
  for (const [w, h, y, color] of [
    [1.78, 1.03, 3.475, '#16395b'],
    [0.61, 0.45, 3.3, rim],
  ]) {
    for (const s of [-1, 1]) {
      p.box(color, (s * w) / 2, y, 2.042, 0.042, h, 0.013)
      p.box(color, 0, y + (s * h) / 2, 2.042, w, 0.041, 0.013)
    }
  }
  p.box(rim, 0, 3.05, 2.105, 0.153, 0.082, 0.167)
  p.add(new T.TorusGeometry(0.229, 0.015, 6, 32).rotateX(Math.PI / 2), rim, 0, 3.05, 2.4)
  function knot(i, j) {
    const a = ((i + j * 0.5) * Math.PI) / 6,
      r = [0.226, 0.179, 0.133, 0.138][j]
    return [r * Math.sin(a), 3.04 - 0.134 * j, 2.4 + r * Math.cos(a)]
  }
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++)
      for (const d of [0, -1]) p.beam(white, knot(i, j), knot(i + d, j + 1), 0.006)
  const hoop = p.mesh()
  for (const court of courts)
    for (const side of [-1, 1]) {
      const [x, z] = court.at(side > 0 ? 0.36 : court.length - 0.36, 0)
      const item = hoop.clone()
      item.name = 'Basketball hoop'
      item.rotation.y = Math.atan2(side * court.c, side * court.s)
      item.position.set(x, heightAt(x, z), z)
      scene.add(item)
      solids?.post(x, z, 0.18)
    }
}
