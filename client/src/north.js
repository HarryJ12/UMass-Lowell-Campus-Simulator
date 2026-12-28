import { inside, toPts } from './geom.js'

// Local frame on Olney's short Riverside frontage. Positive u heads
// toward Costello, positive d toward the opposite curb.
const length = Math.hypot(25.5, 8.7),
  a = 25.5 / length,
  b = 8.7 / length
const origin = [-482.1 + 25.5 * 0.49, -826.5 + 8.7 * 0.49]
export const olney = (u, d) =>
  [origin[0] + a * u + b * d, origin[1] + b * u - a * d].map((x) => +x.toFixed(3))
// Riverside Lot B's front fence is the reference for the shelter, both
// curbs and both shuttle lanes. d measures out from the fence toward Olney.
const len = Math.hypot(20.4, 4.3),
  tx = 20.4 / len,
  tz = 4.3 / len
export const frontage = (u, d) => [-468.5 + (u + 5) * tx - d * tz, -845.3 + (u + 5) * tz + d * tx]
export const northStop = { lane: frontage(0, 7.15), platform: frontage(0, 2.97), face: [-tz, tx] }
export const northGate = [-494, -835.2]
const exit = [-492.7, -846.5],
  bend = [-410.4, -826.1]
const turn = [
  frontage(43, 11.65),
  frontage(49, 12.35),
  frontage(52.5, 12.1),
  frontage(54.5, 11.2),
  frontage(55.6, 9.5),
  bend,
]
// Stop on the return leg, with the passenger doors against the lot curb.
export const northDrive = [
  northGate,
  frontage(-19, 11.65),
  frontage(-13, 11.65),
  frontage(0, 11.65),
  ...turn,
  frontage(46, 7.15),
  frontage(25, 7.15),
  northStop.lane,
  frontage(-13, 7.15),
  frontage(-19, 7.15),
  exit,
  northGate,
]

export const workZone = [
  olney(5, -0.4),
  olney(5, 2.6),
  olney(37, -3.9),
  [-429, -797.5],
  [-426, -791],
  [-425, -785],
  [-427.3, -779],
  [-399, -762],
  [-405, -752],
  [-411.8, -746.6],
  [-427.6, -726.4],
  [-436.8, -731.8],
  [-445.8, -720.4],
  [-456, -731.6],
  [-484.6, -736.4],
]
// The Olney works stop at the north edge of the Pinanski parking aisles.
// Riverside enters from the west beneath the elevated Ball–Olney link.
export const closedAreas = [workZone]
export const closedNorth = (x, z) =>
  x > -490 && x < -390 && z > -830 && z < -720 && inside(closedAreas, x, z)
export const riversideDrive = [
  [-534.5, -710.4],
  [-528.6, -707.7],
  [-520.1, -700],
  [-508.4, -689.4],
  [-504.9, -686.2],
  [-498.5, -681.4],
  [-488.3, -676.3],
  [-483.6, -674.5],
]
export const lotSign = [-471.6, -672.35]
// Recess the street doors behind their original wall lines. Keep the
// lower landings on the building side of both existing sidewalks.
function recess(building, edge, t, width, depth) {
  const p = building.rings[0],
    i = edge * 2
  const [x, z, u, v] = p.slice(i, i + 4),
    length = Math.hypot(u - x, v - z)
  const c = (u - x) / length,
    s = (v - z) / length
  const at = (a, b) => [x + c * (length * t + a) - s * b, z + s * (length * t + a) + c * b]
  p.splice(
    i + 2,
    0,
    ...at(-width / 2, 0),
    ...at(-width / 2, depth),
    ...at(width / 2, depth),
    ...at(width / 2, 0),
  )
}
export function northCampus(data) {
  const court = data.areas.find((a) => a.rings[0][0] === -576.4 && a.rings[0][1] === -511.8)
  if (court) court.surface = 'court'
  // The old turnout and its grass bank are one mixed cell in the source
  // relief. Grade the new curb and crosswalk together, then blend into the
  // existing slope on the approach from Riverside Street.
  if (data.canopy) {
    const { h, x0, z0, dx, dz, nx, nz } = data.terrain
    const fade = (d) => Math.max(0, Math.min(1, d))
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * dx - origin[0],
          z = z0 + j * dz - origin[1]
        if (Math.abs(x) > 65 || Math.abs(z) > 68) continue
        const u = x * a + z * b,
          d = x * b - z * a
        const mix =
          fade((d + 34) / 20) * fade((34 - d) / 16) * fade((u + 26) / 14) * fade((58 - u) / 20)
        const lane = 0.53 - 0.017 * u - 0.012 * d + Math.max(0, -d - 3) * 0.073
        h[j * nx + i] += (lane - h[j * nx + i]) * mix
      }
  }
  const hall = data.buildings.find((b) => b.id === 'w34098642')
  hall.rings[0].splice(20, 34) // remove demolished octagonal lecture hall
  hall.rings[0].splice(12, 2) // one straight edge through the original sidewalk endpoint
  // The broad café steps occupy the full central bay. The intermediate
  // survey point used to restrict them to half the width.
  hall.rings[0].splice(52, 2)
  recess(hall, 25, 0.5, 11.87, 5.05)
  // The mapped east end projects into the service lane. Set the wall
  // back along the mill axis to leave a continuous sidewalk around it.
  const village = data.buildings.find((b) => b.id === 'w98236790')
  village.rings[0].splice(16, 4, 433.53, -314.18, 418.73, -291.28)
  recess(village, 8, 0.61, 6.3, 1.05)
  // The two small old structures here are superseded by the scaffold and addition.
  data.buildings = data.buildings.filter((b) => b.id !== 'w734866418' && b.id !== 'w734866421')
  data.areas.push({
    k: 'paving',
    name: 'Olney construction',
    rings: [workZone.flat()],
    surface: 'construction',
  })
  // Give the entry island two clear lanes and align the front row of bays
  // between the service fork and the bend around the dome.
  const entry = data.paths.find(({ p }) => p[0] === -461.9 && p[2] === -466.5)
  entry.p = [-461.9, -668.1, -466.5, -672.5, -471.5, -675.4, -477, -676, -483.6, -674.5]
  const aisle = data.paths.find(({ p }) => p[0] === -461.9 && p[2] === -454.8)
  aisle.p.splice(2, 6, -438.4, -650.7)
  data.paths = data.paths.filter(({ k, p }) => {
    if (k === 'road') {
      // Two obsolete service spurs cut a triangle through the new curb.
      if (p[0] === -434.2 && p[1] === -812.7) return false
      if ((p[0] === bend[0] && p[2] === -425.4) || (p[0] === -450.5 && p[1] === -821.8))
        return false
      if ([0, 3, 4].some((i) => p[0] === riversideDrive[i][0] && p[1] === riversideDrive[i][1]))
        return false
      return !p.some(
        (x, i) =>
          i % 2 === 0 &&
          ((x === -464.1 && p[i + 1] === -830) || (x === -443.2 && p[i + 1] === -794)),
      )
    }
    if ([-461.3, -460.8, -459.5].includes(p[0]) && p[1] < -830 && p[1] > -842) return false
    return !toPts(p).some(([x, z]) => closedNorth(x, z))
  })
  // The footways on either side meet the asphalt at the marked crossing.
  const crossing = data.paths.find(({ p }) => p[0] === -500.6 && p[1] === -677.6)
  crossing.p = [-500.6, -677.6, -496.8, -684.7]
  crossing.crossing = true
  data.paths.push({ k: 'path', w: 2.4, p: [-496.8, -684.7, -495.9, -686] })
  data.paths.push({ k: 'road', w: 6.6, p: riversideDrive.flat() })
  const way = (w, ...pts) => data.paths.push({ k: 'path', w, p: pts.flat() })
  // The two lane envelopes overlap through the bend. The final segment
  // along Riverside is already in the street network.
  data.paths.push({ k: 'road', w: 4.9, p: northDrive.slice(0, -1).flat() })
  way(4, frontage(-15, 2.55), frontage(39, 2.55))
  way(3, frontage(-6, 2.3), frontage(-6, 16), olney(-6.6, 4))
  way(2.4, [-459.5, -841.2], frontage(5, 2.3), frontage(5, 16), olney(1.6, 5.8))
  way(4.6, frontage(-14, 16.3), frontage(25, 16.3), frontage(43, 16.3))
  way(4, olney(0, 4), frontage(1.5, 16))
  way(5, olney(0, 0), olney(0, 3.65))
  way(
    3.1,
    olney(-10, 4.5),
    olney(0, 4),
    olney(7, 4),
    olney(35, -1.6),
    [-425.4, -799.8],
    [-424.1, -792.9],
  )
  way(3, olney(-6.6, 4), olney(-6.6, 6.8))

  way(
    2.8,
    [-424.1, -792.9],
    [-423.8, -784.8],
    [-425.7, -779.3],
    [-397.8, -763],
    [-402, -752],
    [-395.9, -753.1],
  )
  way(3.2, [-483.6, -674.5], [-470, -685], [-462, -695], [-470.7, -719], [-481, -708.6])
  way(
    2.7,
    [-470.7, -719],
    [-460, -729.3],
    [-451, -719],
    [-434.4, -704.9],
    [-415, -692.3],
    [-405, -690.1],
    [-397, -683.4],
    [-395, -674],
    [-398, -665.3],
    [-405, -658],
    [-412.2, -656.2],
    [-430, -656.8],
    [-445, -671.4],
    [-470, -685],
  )
  way(2.7, [-409.8, -641.7], [-407.3, -635.2], [-413, -624], [-428, -617.7])
  function clear(x, z) {
    const u = (x + 468.5) * tx + (z + 845.3) * tz - 5,
      d = (z + 845.3) * tx - (x + 468.5) * tz
    if (u > -24 && u < 58 && d > 0 && d < 18) return false
    return !closedNorth(x, z) && !(x > -485 && x < -423 && z > -841 && z < -787)
  }
  data.trees.push(-484.5, -684, -460.5, -674.85, -442.4, -663.8)
  if (data.canopy) data.canopy = data.canopy.filter(([x, z]) => clear(x, z))
  data.trees = toPts(data.trees)
    .filter(([x, z]) => clear(x, z))
    .flat()
}
