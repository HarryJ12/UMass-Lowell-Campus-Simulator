// u points out to Riverside, v follows the wall from the Sarah Ave end.
export const angle = Math.atan2(16.5, 18.3)
const c = Math.cos(angle),
  s = Math.sin(angle)
export const olsenAt = (u, v) => [-561.2 + c * u - s * v, -739.3 + s * u + c * v]
export const landing = 6.64
export const slabs = []
function pad(u, v, w, d, y = landing) {
  slabs.push({ u, v, w, d, y })
}
// End the long flight at the level side path. The short flight runs
// perpendicular to it and faces the window beside the return wall.
for (let i = 0; i < 10; i++) pad(28, -4.5 + i, 2.38, 1, landing - (9 - i) * 0.145)
pad(26.5, 7.5, 5.38, 5)
pad(27.8, 11.25, 8, 2.5)
pad(26.35, 14.1, 3.75, 3.2)
for (let i = 0; i < 6; i++) pad(32.1 + i * 0.6, 11.25, 0.6, 2.5, landing - 0.18 * i)
export function olsenFloor(x, z, ground) {
  const a = x + 561.2,
    b = z + 739.3
  if (a < 3 || a > 36 || b < 10 || b > 40) return ground
  const u = c * a + s * b,
    v = c * b - s * a
  for (const t of slabs)
    if (Math.abs(u - t.u) <= t.w / 2 && Math.abs(v - t.v) <= t.d / 2) return Math.max(ground, t.y)
  return ground
}
// Riverside opposite Ball Hall, mapped against the MassGIS 2025 aerial.
// The footway in the import ends at both blue crossings. The short arc
// by the parking lot is part of a second circular plaza around a tree.
export const riversideTree = [-583.4, -662.5]
function riversideWalks(data) {
  const path = (w, ...points) => data.paths.push({ k: 'path', w, p: points.flat() })
  const [x, z] = riversideTree
  const ring = Array.from({ length: 40 }, (_, i) => [
    x + 5.32 * Math.cos((i * Math.PI) / 20),
    z + 5.32 * Math.sin((i * Math.PI) / 20),
  ])
  data.areas.push({
    name: 'Olsen south plaza',
    k: 'paving',
    surface: 'court',
    rings: [ring.flat()],
  })
  data.paths = data.paths.filter(({ p }) => !(p[0] === -579.4 && p[1] === -658.9))
  const north = [-556.5, -681.7],
    south = [-574.8, -649.2]
  path(2.4, [-555.2, -684.2], north, [-573.6, -651.4], south)
  // Keep the lawn between the curbside sidewalk and the inner walk.
  path(
    3.2,
    [-564.8, -692.6],
    [-572.8, -678.6],
    [-576.7, -671.5],
    [-578.2, -668.1],
    [-578.8, -665.8],
    [-579.4, -663.5],
  )
  path(2.65, [-580, -670.5], [-581.5, -666.1])
  path(2.75, [-580.4, -659.75], [-578.6, -657.5], [-577.5, -655.6], [-576.7, -653], south)
}
export function olsenSurvey(data) {
  riversideWalks(data)
  data.paths = data.paths.filter((a) => a.p[0] !== -543 || a.p[1] !== -707)
  const walk = (w, ...pts) =>
    data.paths.push({ k: 'path', w, p: pts.flatMap((q) => olsenAt(...q)) })
  walk(2.35, [29.9, -6.7], [28, -5], [28, 7.7], [26.4, 10.6], [26.4, 15.5])
  walk(2.48, [26, 11.25], [36.7, 11.25])
  walk(2.1, [29.9, -6.7], [33, 1], [36.7, 11.25], [39.1, 19.2], [43.2, 37.2])
  walk(2.45, [26.5, 11.25], [28.9, 13.6], [29.3, 23.7], [32.4, 29], [36.3, 36.85])
  const ring = Array.from({ length: 32 }, (_, i) =>
    olsenAt(32.4 + 4.8 * Math.cos((i * Math.PI) / 16), 29 + 4.8 * Math.sin((i * Math.PI) / 16)),
  )
  data.areas.push({ k: 'paving', surface: 'court', rings: [ring.flat()] })
  // The two existing trees were in the return walk and the long stair.
  data.canopy = data.canopy.filter(([x, z]) => {
    const u = c * (x + 561.2) + s * (z + 739.3),
      v = c * (z + 739.3) - s * (x + 561.2)
    return u < 24 || u > 42 || v < -7 || v > 35
  })
}
