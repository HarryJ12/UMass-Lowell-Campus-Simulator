import { lotSign } from '../north.js'
import { libraryKit } from './libraryHelpers.js'

// OSM 107278769 starts on level 1. Only the end pier meets the ground.
// The glazed panels and alternating braces follow the Riverside street view.
export default function ballLink(ctx) {
  const { building: b, THREE: T, heightAt } = ctx
  const { points: p, slab, add, finish, wall } = libraryKit(ctx)
  const deck = Math.max(...p.map((q) => heightAt(...q))) - b.base + 4.45
  const trim = '#deddd3',
    steel = '#848b8b',
    soffit = '#666b6c'
  b.overhead = { bottom: b.base + deck, rings: b.rings }
  b.groundRing = [p[5], p[6], p[7], p[8], p[9]]
  slab(b.groundRing, -1.5, deck + 0.02, '#a39985')
  slab(p, deck, deck + 0.32, soffit)
  slab(p, deck + 0.32, deck + 3.31, '#273840')
  slab(p, deck + 3.31, deck + 3.55, steel)
  b.top = b.base + deck + 3.55
  for (const [a, q] of [
    [p[1], p[3]],
    [p[3], p[5]],
    [p[9], p[12]],
    [p[12], p[15]],
  ]) {
    const x = q[0] - a[0],
      z = q[1] - a[1],
      L = Math.hypot(x, z),
      n = Math.round(L / 2.55),
      step = L / n
    function beam(u, y, d, w, h, depth, color, angle = 0) {
      const g = new T.BoxGeometry(w, h, depth).rotateZ(angle).translate(u, deck + y, -d)
      add(g.rotateY(-Math.atan2(z, x)).translate(a[0], 0, a[1]), color)
    }
    for (const y of [0.32, 3.31]) beam(L / 2, y, 0.165, L + 0.13, 0.22, 0.35, trim)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * step
      beam(u, 1.815, 0.083, step, 2.79, 0.07, i % 2 ? '#3d505b' : '#364553')
      beam(u, 1.815, 0.155, 0.055, 2.8, 0.07, steel)
      beam(
        u,
        1.815,
        0.208,
        Math.hypot(step, 2.83),
        0.114,
        0.126,
        trim,
        (i % 2 ? 1 : -1) * Math.atan2(2.83, step),
      )
    }
    for (let i = 0; i <= n; i++) beam(step * i, 1.815, 0.211, 0.145, 3, 0.149, trim)
  }
  // The sign faces Riverside from the splitter island between the two lanes.
  const [x, z] = lotSign,
    y = heightAt(x, z) - b.base
  const sign = wall([x - 0.38, z + 0.925], [x + 0.38, z - 0.925])
  sign.box(0, y + 1, 0, 0.093, 2.2, 0.095, steel)
  sign.box(0, y + 2.03, 0, 1.94, 1.17, 0.085, '#f2efe5')
  sign.box(0, y + 2.48, 0.048, 1.94, 0.29, 0.026, '#0055a5')
  sign.sign('P   UMASS LOWELL', 1.72, y + 2.48, 0.069, '#ffffff')
  sign.sign('Pinanski / Costello Lot', 1.81, y + 2.13, 0.055)
  sign.sign('Faculty only', 1.18, y + 1.78, 0.055)
  for (const s of [-1, 1]) {
    const a = x + s * 1.5,
      c = z + s * 0.55,
      v = heightAt(a, c) - b.base
    add(new T.CylinderGeometry(0.095, 0.102, 1.07, 12).translate(a, v + 0.48, c), '#edb931')
    add(new T.CylinderGeometry(0.105, 0.105, 0.115, 12).translate(a, v + 0.81, c), trim)
  }
  return finish()
}
