import { closedNorth } from './north.js'
import { Grid, closest, inside } from './geom.js'
import { platforms } from './riverview.js'

// The ground painter uses round caps and joins. The union of the segment
// capsules includes bends, junctions, parking aisles and the two bus lanes.
export function roadClearance(paths) {
  const grid = new Grid(20)
  for (const { k, p, w, paintWidth } of paths) {
    if (k !== 'road') continue
    const radius = Math.max(w, paintWidth ?? w) / 2
    for (let i = 2; i < p.length; i += 2) {
      const [x, z, a, b] = p.slice(i - 2, i + 2),
        r = radius + 2
      grid.add(
        [x, z, a, b, radius],
        Math.min(x, a) - r,
        Math.min(z, b) - r,
        Math.max(x, a) + r,
        Math.max(z, b) + r,
      )
    }
  }
  return (x, z, margin = 1) =>
    grid.at(x, z).every(([a, b, c, d, r]) => closest(x, z, a, b, c, d)[2] >= (r + margin) ** 2)
}

export function streetLights(paths, field, buildings, wet, fences, candidates) {
  const clear = roadClearance(paths)
  const accepted = [],
    tour = []
  const stops = Object.values(platforms)
  const walks = new Grid(16)
  for (const { k, p } of paths)
    if (k !== 'road') {
      for (let i = 2; i < p.length; i += 2) {
        const [x, z, a, b] = p.slice(i - 2, i + 2)
        walks.add(
          [x, z, a, b],
          Math.min(x, a) - 1,
          Math.min(z, b) - 1,
          Math.max(x, a) + 1,
          Math.max(z, b) + 1,
        )
      }
    }
  function safe(x, z) {
    if (
      buildings.obstacles?.blocked(x, z, 0.75) ||
      closedNorth(x, z) ||
      walks.at(x, z).some((line) => closest(x, z, ...line)[2] < 0.96 ** 2)
    )
      return false
    if (x > -110 && x < -64 && z > -522 && z < -451) {
      for (const [a, b, c, d] of [
        [-87.2, -517.4, -72.3, -447.4],
        [-101.5, -515.3, -87.5, -448.2],
      ])
        if (closest(x, z, a, b, c, d)[2] < 3.4 ** 2) return false
    }
    return (
      x >= field.x0 &&
      x <= field.x0 + field.W &&
      z >= field.z0 &&
      z <= field.z0 + field.D &&
      clear(x, z, 0.94) &&
      !wet(x, z) &&
      !buildings.atEntry(x, z) &&
      !fences.blocked(x, z) &&
      !stops.some(({ platform: [a, b] }) => Math.hypot(x - a, z - b) < 5) &&
      !buildings.grid.at(x, z).some((b) => inside(b.rings, x, z))
    )
  }
  // Salem and Pawtucket sidewalks, set back from the two crossings.
  const row = [
    [-422, -185.7, 2.35, 'street'],
    [-401, -205.4, 2.35, 'street'],
    [-383.7, -217.6, 2.27, 'street'],
    [-369.8, -228.3, 2.27, 'street'],
    [-344.5, -218.8, 0.99, 'street'],
    [-326, -207.6, 0.99, 'street'],
    [467, -241, 1.5],
    [475, -240, 1.75],
    [487, -246, 2.5],
    [464, -230, 0.3],
    [457, -213, 0.2],
    [444, -201, 0.3],
    [108, -444, 1.7],
    [86, -440, -0.8],
    [69, -422, 1.4],
    [36, -421, 1.8],
    [21, -425, 1.9],
    [-105, -511, 0.2],
    [-99, -485, 0.3],
    [-96, -462, 0.4],
    [151, -343, 1.24],
    [170, -330, 1.24],
    [195, -328, 1.24],
    [338, -339, 1.1],
  ]
  for (const d of [5, 18])
    for (const s of [-1, 1]) {
      row.push([
        -1182.2 - 0.32 * d + s * 2.6,
        781.8 - 0.947 * d - s * 0.88,
        (s === 1 ? Math.PI : 0) + 0.33,
      ])
    }
  row.push(
    [-1190.6, 704.2, Math.PI],
    [-1199.5, 717.6, Math.PI],
    [-1194, 736.1, Math.PI],
    [-1208.5, 779.8, Math.PI * 0.52],
    [-1169.3, 773.2, Math.PI * 0.55],
  )
  for (const point of row) if (safe(point[0], point[1])) tour.push(point)
  let shifted = 0
  for (const [x, z, yaw] of candidates) {
    // Prefer the same verge. Slide along the curb at intersections,
    // then try a deeper setback. Omit a pole if no candidate fits.
    search: for (const side of [0, 1.3, 2.6])
      for (const t of [0, 2, -2, 4, -4, 7, -7]) {
        const a = x + Math.cos(yaw) * side + Math.sin(yaw) * t,
          b = z - Math.sin(yaw) * side + Math.cos(yaw) * t
        if (
          !safe(a, b) ||
          tour.some(([u, v]) => Math.hypot(a - u, b - v) < 4) ||
          accepted.some(([u, v]) => Math.hypot(a - u, b - v) < 4)
        )
          continue
        accepted.push([a, b, yaw])
        if (t || side) shifted++
        break search
      }
  }
  function signLocation(x, z, yaw) {
    for (const side of [1, -1])
      for (let d = 3.8; d <= 14; d += 0.5) {
        for (const t of [0, -2, 2, -4, 4, -6, 6, -8, 8]) {
          const a = x + Math.cos(yaw) * d * side + Math.sin(yaw) * t
          const b = z - Math.sin(yaw) * d * side + Math.cos(yaw) * t
          if (safe(a, b)) return [a, b]
        }
      }
  }
  return {
    signLocation,
    accepted,
    tour,
    shifted,
    omitted: candidates.length + row.length - accepted.length - tour.length,
  }
}
