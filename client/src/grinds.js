import { Grid } from './geom.js'
// Only register the top member of a handrail, before the static meshes merge.
const grid = new Grid(8)
export function railPath(...points) {
  for (let i = 1; i < points.length; i++) {
    const [x, y, z] = points[i - 1],
      [a, b, c] = points[i],
      len = Math.hypot(a - x, c - z)
    if (!(len > 0.02) || !Number.isFinite(y + b + len)) continue
    grid.add(
      { x, y, z, len, dx: (a - x) / len, dz: (c - z) / len, slope: (b - y) / len },
      Math.min(x, a) - 1,
      Math.min(z, c) - 1,
      Math.max(x, a) + 1,
      Math.max(z, c) + 1,
    )
  }
}
export const railAt = ([x, z], y) => [x, y, z]
export function followRail(pos, v, current) {
  const speed = Math.hypot(v.x, v.z)
  if (speed < 1.6) return null
  let best = null,
    min = Infinity
  for (const r of grid.at(pos.x, pos.z)) {
    const { x, y, z, dx, dz, len, slope } = r
    const t = (pos.x - x) * dx + (pos.z - z) * dz,
      along = (v.x * dx + v.z * dz) / speed
    if (Math.abs(along) < (current ? 0.55 : 0.66) || t < -0.04 || t > len + 0.04) continue
    const side = Math.abs((pos.x - x) * dz - (pos.z - z) * dx),
      h = y + slope * t
    const dy = pos.y - h
    if (side > (current ? 0.34 : 0.76) || dy < -0.32 || dy > (current ? 0.39 : 0.22)) continue
    const d = side + Math.abs(dy) * 0.4 + 0.1 * (1 - Math.abs(along))
    if (d >= min) continue
    min = d
    best = {
      x: x + t * dx,
      z: z + t * dz,
      y: h,
      dx: dx * Math.sign(along),
      dz: dz * Math.sign(along),
      slope: slope * Math.sign(along),
    }
  }
  if (best) {
    pos.set(best.x, best.y, best.z)
    v.set(best.dx * speed, 0, best.dz * speed)
  }
  return best
}
