import { railPath, railAt } from './grinds.js'
import * as T from 'three'
import { canal, gateT } from './bridgeDecks.js'
import { pieces } from './rider.js'

// This is maintenance infrastructure below the street. Deliberately absent
// from the navigation, terrain cuts, map destinations and pedestrian routes.
export function serviceWalk(scene, field) {
  const p = pieces(),
    steel = '#495760',
    iron = '#1d2935',
    concrete = '#aba89e'
  const y = field.heightAt(...canal.at(gateT, -5.57))
  const local = (t, h, n) => [t + gateT, y + h, n]
  const box = (c, t, h, n, w, b, l) =>
    p.add(new T.BoxGeometry(w, b, l).rotateY(-Math.atan2(canal.dz, canal.dx)), c, ...world(t, h, n))
  function world(t, h, n) {
    const [u, v, d] = local(t, h, n),
      [x, z] = canal.at(u, d)
    return [x, v, z]
  }
  // Framed gate with hinges, diagonal brace, latch and padlock.
  for (const t of [-0.96, 0.96]) box(iron, t, 0.89, -5.58, 0.12, 1.87, 0.12)
  for (const h of [0.11, 0.96, 1.79]) box(iron, 0, h, -5.58, 1.96, 0.078, 0.082)
  for (let i = -6; i <= 6; i++) box(iron, i * 0.14, 0.95, -5.58, 0.034, 1.65, 0.034)
  p.beam(steel, world(-0.88, 0.15, -5.52), world(0.87, 1.77, -5.52), 0.032)
  box(steel, 0.83, 0.98, -5.48, 0.44, 0.09, 0.07)
  box('#cf973b', 0.76, 0.88, -5.42, 0.15, 0.18, 0.083)
  box(iron, 0.76, 0.89, -5.37, 0.036, 0.062, 0.014)
  const bottom = y - 4.05
  // End the stair at a compact, railed landing on the near bank.
  const first = world(0, 0, -5.64),
    end = [-246.4, bottom, -362.6]
  const [x, h, z] = first,
    dx = end[0] - x,
    dz = end[2] - z
  const span = Math.hypot(dx, dz),
    yaw = -Math.atan2(dz, dx),
    count = 23
  const at = (d, n, v) => [
    x + (dx * d - dz * n) / span,
    h + (bottom - h) * Math.min(1, d / span) + v,
    z + (dz * d + dx * n) / span,
  ]
  for (let j = 0; j < count; j++) {
    p.add(
      new T.BoxGeometry(span / count + 0.014, 0.28, 1.72).rotateY(yaw),
      concrete,
      ...at(((j + 0.5) * span) / count, 0, -0.14),
    )
  }
  p.add(new T.BoxGeometry(1.75, 0.28, 1.72).rotateY(yaw), concrete, ...at(span + 0.87, 0, -0.14))
  for (const n of [-0.8, 0.8]) {
    for (const d of [0, span / 4, span / 2, span * 0.75, span, span + 1.7])
      p.beam(steel, at(d, n, -0.12), at(d, n, 1.09), 0.043)
    railPath(at(0, n, 1.06), at(span, n, 1.06), at(span + 1.7, n, 1.06))
    for (const v of [0.49, 1.06]) {
      p.beam(steel, at(0, n, v), at(span, n, v), 0.036)
      p.beam(steel, at(span, n, v), at(span + 1.7, n, v), 0.036)
    }
  }
  for (const v of [0.49, 1.06])
    p.beam(steel, at(span + 1.7, -0.8, v), at(span + 1.7, 0.8, v), 0.036)
  const mesh = p.mesh()
  mesh.name = 'Locked canal maintenance stairs and landing'
  scene.add(mesh)
}
