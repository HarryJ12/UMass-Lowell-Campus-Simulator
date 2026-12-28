import { howeLane } from './bridgeDecks.js'

// Routes retain their station indices. Sample each directed road on the
// passenger side, then measure the smoothed lane in metres for the bus clock.
export function shuttleLanes(paths) {
  const roads = new Map()
  for (const road of paths)
    if (road.k === 'road') {
      const { p } = road
      for (let i = 2; i < p.length; i += 2) {
        const a = p.slice(i - 2, i),
          b = p.slice(i, i + 2)
        roads.set(a + ',' + b, road)
        roads.set(b + ',' + a, road)
      }
    }
  return ({ path, name, car = false }) => {
    const n = path.length,
      at = (i) => path[(i + n) % n]
    const raw = [],
      starts = [],
      reversals = new Set()
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i),
        [u, v] = at(i + 1)
      const road = roads.get(at(i) + ',' + at(i + 1))
      const w = road?.paintWidth ?? road?.w ?? 0
      const length = Math.hypot(u - x, v - z),
        dx = (u - x) / length,
        dz = (v - z) / length
      // One-way drives at Olney, Fox and the canal, plus the Riverview
      // rotary, already represent a single vehicle path.
      const lane =
        car && road?.canal ? w / 4 : w < 6 || w === 6.7 ? 0 : Math.min(3.15, w / 4, w / 2 - 1.5)
      starts.push(raw.length)
      const turn = String(at(i - 1)) === String(at(i + 1))
      if (turn) {
        // Three Red Line stops double back. Arrive on the curb side and
        // turn around only after the dwell, instead of snapping across.
        reversals.add(i)
        const r = w / 2 - 1.7
        for (let j = 0; j < 20; j++) {
          const angle = (Math.PI * j) / 20,
            a = r * Math.sin(angle),
            b = r * Math.cos(angle)
          raw.push([x - dx * a + dz * b, z - dz * a - dx * b])
        }
      }
      const count = Math.ceil(length / 0.7)
      for (let j = 0; j < count; j++) {
        const a = x + ((u - x) * j) / count,
          b = z + ((v - z) * j) / count
        const approach = Math.max(0, 1 - Math.hypot(a + 1174.3, b - 553.3) / 19)
        const suites =
          name === 'Orange' ? Math.max(0, 1 - Math.hypot(a - 126.1, b + 401.9) / 26) : 0
        let offset = car ? lane : lane + (4.25 - lane) * approach + (3.7 - lane) * suites
        if (turn || String(at(i)) === String(at(i + 2))) {
          const f = Math.max(0, 1 - ((turn ? j : count - j) * length) / count / 10)
          offset += (w / 2 - 1.7 - offset) * f
        }
        // In map coordinates positive Z is south. Right is (-dz, dx).
        const [px, pz] = howeLane(a - dz * offset, b + dx * offset, dx, dz)
        raw.push([px, pz])
      }
    }
    const size = raw.length,
      wrap = (i) => (i + size) % size
    // Round short joins across the wrap as well as ordinary intersections.
    const points = raw.map(([x, z], i) => {
      let weight = 1
      for (let j = 1; j <= 7; j++) {
        const a = raw[wrap(i - j)],
          b = raw[wrap(i + j)],
          w = 1 - j / 8
        x += (a[0] + b[0]) * w
        z += (a[1] + b[1]) * w
        weight += 2 * w
      }
      return [x / weight, z / weight]
    })
    const arc = [0]
    for (const [i, [x, z]] of points.entries()) {
      const [u, v] = points[wrap(i + 1)]
      arc.push(arc[i] + Math.hypot(x - u, z - v))
    }
    const length = starts.map((j, i) => arc[starts[i + 1] ?? size] - arc[j])
    function sample(i, d) {
      const target = arc[starts[i]] + d
      let lo = starts[i],
        hi = starts[i + 1] ?? size
      while (hi - lo > 1) {
        const mid = (hi + lo) >> 1
        if (arc[mid] <= target) lo = mid
        else hi = mid
      }
      const f = (target - arc[lo]) / Math.max(0.000001, arc[hi] - arc[lo])
      const [x, z] = points[lo],
        [u, v] = points[wrap(hi)]
      const a = points[wrap(lo - 2)],
        b = points[wrap(hi + 2)]
      return [x + f * (u - x), z + f * (v - z), Math.atan2(a[0] - b[0], a[1] - b[1])]
    }
    return { sample, length, reversals }
  }
}
