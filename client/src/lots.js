import { yieldIfBusy } from './startup.js'
import { onCampus } from './campus.js'
import { area, closest, Grid, inside, toPts } from './geom.js'

// The original exporter combines parking and pedestrian areas as "paving".
// Restored from OSM way tags by first vertex in the supplied Lowell extract.
// Keep street-side bays open to the street. Survey courts are separate.
const pedestrian = new Set([
  '169.5,307.2',
  '486.3,244.2',
  '-576.4,-511.8',
  '437,1339.7',
  '428.1,1326',
  '417.9,1315.3',
])
const curbside = new Set(['342.4,326.7', '342.2,312.2', '282.8,273.3'])
export function isLot(a) {
  if (a.k !== 'paving' || a.surface === 'court' || a.surface === 'curbside') return false
  const key = a.rings[0].slice(0, 2).join()
  return !pedestrian.has(key) && !curbside.has(key)
}

// A closed ring per lot. Where a road envelope overlaps an edge running
// alongside it, set the fence back on the lot side instead of losing a side.
export async function lotPerimeters(data) {
  const routes = new Grid(20)
  for (const { p, w, paintWidth, k } of data.paths) {
    const width = (paintWidth ?? w) * 0.5 + 0.36
    for (let i = 2; i < p.length; i += 2) {
      const [a, b, c, d] = p.slice(i - 2, i + 2),
        r = width + 9
      if (a === c && b === d) continue
      routes.add(
        { a, b, c, d, width, road: k === 'road' },
        Math.min(a, c) - r,
        Math.min(b, d) - r,
        Math.max(a, c) + r,
        Math.max(b, d) + r,
      )
    }
  }
  const lots = []
  for (const lot of data.areas.filter(isLot)) {
    await yieldIfBusy()
    const ring = toPts(lot.rings[0]),
      side = Math.sign(area(ring))
    if (lot.surface === 'construction') {
      lots.push({ name: lot.name, closed: true, p: [...ring, ring[0]].flat(), access: null })
      continue
    }
    const points = []
    let best = Infinity,
      gate = null
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length],
        len = Math.hypot(u - x, v - z)
      if (!len) continue
      const nx = ((z - v) * side) / len,
        nz = ((u - x) * side) / len
      const n = Math.ceil(len / 3)
      for (let j = 0; j < n; j++) {
        const px = x + ((u - x) * j) / n,
          pz = z + ((v - z) * j) / n
        let inset = 0
        const nearby = routes.at(px, pz)
        const penalty = nearby.length && !onCampus(px, pz) ? 100 : 0
        for (const { a, b, c, d, width, road } of nearby) {
          const [qx, qz, d2] = closest(px, pz, a, b, c, d),
            dist = Math.sqrt(d2)
          if (
            dist < width &&
            Math.abs((c - a) * nx + (d - b) * nz) / Math.hypot(c - a, d - b) <= 0.44
          ) {
            const offset = (px - qx) * nx + (pz - qz) * nz
            if (offset > -0.4) inset = Math.max(inset, width - offset + 0.18)
          }
          const score = dist - width + (road ? 0 : 3) + (len < 5 ? 5 : 0) + penalty
          if (score < best) {
            best = score
            gate = [px, pz]
          }
        }
        if (inset && !inside([ring], px + nx * inset, pz + nz * inset)) inset = 0
        points.push([px + nx * inset, pz + nz * inset])
      }
    }
    // Lots without a mapped entrance still need a playable opening.
    const access = gate || points[0]
    // Coalesce the straight runs to avoid a redundant post at every sample.
    const outline = []
    for (const p of points) {
      if (outline.length >= 2) {
        const [x, z] = outline.at(-2),
          [a, b] = outline.at(-1)
        if (closest(a, b, x, z, ...p)[2] < 0.003) outline.pop()
      }
      outline.push(p)
    }
    outline.push(outline[0])
    lots.push({ name: lot.name || ring[0].join(), p: outline.flat(), access })
  }
  return lots
}
