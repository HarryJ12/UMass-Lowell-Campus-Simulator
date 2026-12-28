import { car } from './parking.js'
import { shuttleContact } from './traffic.js'

// Join directed stretches of the same surveyed roads as the shuttles.
// Skip the Olney and Fox bus bays, terminal reversals and layovers.
function circuits(lines) {
  const routes = Object.fromEntries(lines.map((l) => [l.name, l.path]))
  const { Blue: b, Orange: o, Red: r } = routes
  if (!b || !o || !r) return []
  const north = b.slice(18, 267)
  const east = [
    ...r.slice(41, 47),
    ...r.slice(207, 266),
    ...r.slice(300, 307),
    ...o.slice(182),
    ...o.slice(0, 40),
  ]
  // Complete a shorter northbound loop without reversing through the rotary.
  const west = [...b.slice(18, 68), ...b.slice(225, 267)].reverse()
  return [north, east, west]
}
const stops = new Set([
  '-362.7,-243.1',
  '-441,-173.2',
  '-614.2,-587.8',
  '100.4,-363.3',
  '242.2,-277.9',
  '-1221.9,353.1',
  '-815,-346.4',
  '-32.3,-448.7',
])
function circuit(path, laneFor) {
  const lane = laneFor({ path, car: true }),
    points = [],
    halts = []
  for (const [i, length] of lane.length.entries()) {
    const [x, z] = path[i],
      prev = path.at(i - 1),
      next = path[(i + 1) % path.length]
    const angle = Math.atan2(z - prev[1], x - prev[0]) - Math.atan2(next[1] - z, next[0] - x)
    if (stops.has(path[i].join()) || (Math.cos(angle) < 0.52 && length > 6))
      halts.push(points.length - 7)
    const n = Math.max(1, Math.round(length))
    for (let j = 0; j < n; j++) points.push(lane.sample(i, (length * j) / n))
  }
  const size = points.length
  const at = (i) => points[(i + size) % size]
  // Brake before sharp corners and slow through the single-lane rotary.
  for (let i = 0; i < size; i++) {
    const [x, z, yaw] = points[i],
      bend = Math.cos(at(i + 7)[2] - yaw)
    points[i].push(x < -1450 && z > 825 ? 4 : bend < 0.84 ? 4.6 : bend < 0.96 ? 7 : 10.5)
  }
  return { points, size, halts: halts.map((d) => (d + size) % size), at }
}
export function streetCars(scene, lines, laneFor, height, people, signals) {
  const cars = [],
    models = ['#b73631', '#e6e5df', '#375680', '#414348', '#a5a8a7', '#733640'].map((c, i) =>
      car(c, i % 2),
    )
  for (const [i, path] of circuits(lines).entries()) {
    const route = circuit(path, laneFor)
    const count = Math.round(route.size / 132)
    for (let k = 0; k < count; k++) {
      const mesh = models[cars.length % models.length].clone()
      mesh.name = 'Moving car'
      mesh.rotation.order = 'YXZ'
      mesh.userData.halfWidth = 0.97
      mesh.userData.halfLength = 2.15
      const d = ((k + 0.37 + i * 0.07) * route.size) / count
      const vehicle = { mesh, route, d, speed: 6, limit: 10 + (k % 4) * 0.35, wait: 0, nextStop: 0 }
      vehicle.nextStop = Math.min(...route.halts.map((p) => (p > d ? p : p + route.size)))
      setPose(vehicle)
      scene.add(mesh)
      cars.push(vehicle)
    }
  }
  function setPose({ mesh, route, d }) {
    const i = Math.floor(d),
      f = d - i,
      [x, z, a] = route.at(i),
      [u, v, b] = route.at(i + 1)
    const X = x + (u - x) * f,
      Z = z + (v - z) * f,
      yaw = a + f * Math.atan2(Math.sin(b - a), Math.cos(b - a))
    mesh.position.set(X, height(X, Z) + 0.018, Z)
    const dx = Math.sin(yaw) * 1.4,
      dz = Math.cos(yaw) * 1.4
    mesh.rotation.set(
      Math.atan((height(X - dx, Z - dz) - height(X + dx, Z + dz)) / 2.8),
      yaw,
      0,
      'YXZ',
    )
  }
  // Check the lane ahead, including the outside of a bend. Follow traffic
  // at a distance and wait for pedestrians to clear the vehicle envelope.
  function space(v, player) {
    const { mesh, route, d } = v,
      { x, z } = mesh.position
    const fx = -Math.sin(mesh.rotation.y),
      fz = -Math.cos(mesh.rotation.y)
    let gap = 24
    function check(q, r, length = 0, yaw = 0) {
      const dx = q.x - x,
        dz = q.z - z
      if (
        Math.abs(dx) > 30 ||
        Math.abs(dz) > 30 ||
        dx * dx + dz * dz > 900 ||
        dx * fx + dz * fz <= 0
      )
        return
      // At a crossing give priority to the vehicle already farther into
      // the junction. Its rear must be free to clear the waiting lane.
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw)
      if (length && Math.abs(fx * sin + fz * cos) < 0.83 && dx * fx + dz * fz < dx * sin + dz * cos)
        return
      for (let j = 2; j < gap + 2; j++) {
        const [a, b] = route.at(Math.floor(d + j))
        const u = a - q.x,
          w = b - q.z
        if (
          Math.abs(u * cos - w * sin) < r + 1.04 &&
          Math.abs(u * sin + w * cos) < (length || r) + 0.8
        ) {
          gap = Math.min(gap, Math.max(0, j - 3.25))
          break
        }
      }
    }
    if (player && !player.state.bus) check(player.pos, 0.88)
    for (const a of people) if (a.root.visible) check(a.root.position, a.radius + 0.2)
    for (const { bus } of lines) check(bus.position, 1.36, 4.2, bus.rotation.y)
    for (const other of cars)
      if (other !== v) check(other.mesh.position, 0.97, 2.15, other.mesh.rotation.y)
    return gap
  }
  // Reserve the shared turn through each busy intersection until the
  // leading vehicle has cleared it. Shuttles participate in the same queue.
  const junctions = [
    [-362.7, -243.1],
    [-441, -173.2],
    [-763.2, 24.3],
    [-614.2, -587.8],
    [100.4, -363.3],
  ].map(([x, z]) => ({ x, z, queue: [] }))
  const vehicles = [...lines.map((l) => l.bus), ...cars.map((c) => c.mesh)]
  function control() {
    for (const j of junctions) {
      // Preserve arrival order even when several vehicles reach the line.
      // Drop a reservation if a route is reset by boarding elsewhere.
      for (let i = j.queue.length - 1; i >= 0; i--) {
        const m = j.queue[i],
          x = m.position.x - j.x,
          z = m.position.z - j.z
        const approach = x * Math.sin(m.rotation.y) + z * Math.cos(m.rotation.y)
        if (x * x + z * z > 19 ** 2 || approach < -9) j.queue.splice(i, 1)
      }
      for (const m of vehicles) {
        const x = m.position.x - j.x,
          z = m.position.z - j.z
        if (Math.abs(x) > 18 || Math.abs(z) > 18 || x * x + z * z > 18 ** 2) continue
        if (x * Math.sin(m.rotation.y) + z * Math.cos(m.rotation.y) > 0 && !j.queue.includes(m))
          j.queue.push(m)
      }
      j.owner = j.queue.find((m) => !signals || signals.gap(m) > 24)
    }
  }
  function hold(m) {
    let gap = signals ? signals.gap(m) : 30
    for (const j of junctions) {
      if (!j.owner || j.owner === m) continue
      const x = m.position.x - j.x,
        z = m.position.z - j.z
      if (Math.abs(x) > 30 || Math.abs(z) > 30) continue
      const d = Math.hypot(x, z)
      if (d > 9 && x * Math.sin(m.rotation.y) + z * Math.cos(m.rotation.y) > 0)
        gap = Math.min(gap, d - 12)
    }
    return Math.max(0, gap)
  }
  function advance(dt, player) {
    if (!dt) return
    control()
    for (const v of cars) {
      const { route, d } = v
      let gap = Math.min(space(v, player), hold(v.mesh))
      if (v.nextStop - d < 0.22 && v.speed < 0.3) {
        v.wait += dt
        if (v.wait >= 1.1) {
          v.wait = 0
          v.nextStop += Math.min(
            ...route.halts.map(
              (t) => (t - (v.nextStop % route.size) + route.size) % route.size || route.size,
            ),
          )
        }
      }
      gap = Math.min(gap, v.nextStop - d)
      const target = Math.min(
        v.limit,
        route.at(Math.floor(d))[3],
        Math.sqrt(8 * Math.max(0, gap - 0.1)),
      )
      v.speed = Math.max(0, v.speed + Math.max(-dt * 6, Math.min(dt * 2.65, target - v.speed)))
      const step = Math.min(v.speed * dt, Math.max(0, gap))
      if (!step) {
        v.speed = 0
        continue
      }
      v.d += step
      setPose(v)
    }
  }
  function blocksBus(bus, position, yaw) {
    if (hold(bus) < 2) return true
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    for (const { mesh } of cars) {
      if (Math.abs(position.x - mesh.position.x) > 9 || Math.abs(position.z - mesh.position.z) > 9)
        continue
      for (const l of [-2.9, 0, 2.9]) {
        const point = (p) => ({ x: p.x + l * dx, z: p.z + l * dz, y: p.y })
        const hit = shuttleContact(point(position), 1.38, mesh)
        if (hit && hit.depth > (shuttleContact(point(bus.position), 1.38, mesh)?.depth || 0) + 1e-5)
          return true
      }
    }
    return false
  }
  return { cars, advance, blocksBus }
}
