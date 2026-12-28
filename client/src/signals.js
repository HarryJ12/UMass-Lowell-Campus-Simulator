import { closest } from './geom.js'
import * as T from 'three'
import { pieces } from './rider.js'
// Mapped signal nodes grouped by crossing. Bearings point outward along the street.
// Split carriageways share a cycle. The two mid-block crossings have a pedestrian phase.
export const sites = [
  [-614.2, -587.8, [-137, 132, -52, 46]], // Riverside Street × University Avenue  OSM 9906589954
  [-474.75, -436.9, [-23, -124, 57, 157]], // University Avenue × Veterans Of Foreign Wars Highway  OSM 64820194,64826342
  [-362.7, -243.1, [-34, -134, 145, 44]], // Merrimack Street × Pawtucket Street × University Avenue  OSM 3563826113
  [12.6, -189.9, [-165, -58, 10, 123]], // Aiken Street × Father Morissette Boulevard  OSM 64819199,64904604
  [-986.7, -187.75, [159, -22, 36, -144, 106]], // Mammoth Road × School Street × Varnum Avenue × Veterans Of Foreign Wars Highway  OSM 64901274,64865255
  [-495.9, -127.2, [-33, 57, 147]], // Fletcher Street × Pawtucket Street  OSM 64812467
  [130.8, -109.8, [-61, 17, 179, 119]], // Cabot Street × Father Morissette Boulevard  OSM 64874357,64909348
  [1158.1, -78.9, [-152, -64, 26]], // Lakeview Avenue × Veterans of Foreign Wars Highway  OSM 1468848438
  [-840.5, -68.1, [-137, 43]], // School Street  OSM 1133148581
  [-763.2, 24.3, [45, -28, -135, 149]], // Pawtucket Street × School Street  OSM 64835121
  [43.4, 24.8, [124, 32, -56, -147]], // Cabot Street × Merrimack Street  OSM 64905893
  [523.0, 38.45, [-79, -13, 167, 92]], // Arcand Drive × Father Morissette Boulevard  OSM 64851507,1070524733
  [927.4, 173.5, [124, -56, -145, 35]], // French Street × John Street  OSM 11330895438
  [-1131.7, 732.3, [162, -104, -17, 78]], // Broadway Street × Wilder Street  OSM 64920012
  [-1110.2, 825.3, [-104, 76]], // Wilder Street  OSM 9506736019
  [-1545.1, 843.9, [-61, 119, -155]], // Broadway Street × Pawtucket Street  OSM 6787003577
]
export function trafficSignals(scene, height, solids, paths = []) {
  // A fixed setback can land in a second lane of a divided highway.
  // Check every approach at the intersection before registering a solid.
  const roads = []
  for (const { k, p, w, paintWidth } of paths)
    if (k === 'road') {
      for (let i = 2; i < p.length; i += 2)
        roads.push([...p.slice(i - 2, i + 2), (paintWidth ?? w) / 2])
    }

  const poles = pieces(),
    heads = [],
    dark = '#202a32'
  const intersections = sites.map(([x, z, angles], index) => {
    const nearby = roads.filter(([a, b, c, d]) => closest(x, z, a, b, c, d)[2] < 45 ** 2)
    const arms = angles
      .map((deg) => {
        const a = (deg * Math.PI) / 180,
          dx = Math.cos(a),
          dz = Math.sin(a)
        const phase = Math.abs(Math.cos(a - (angles[0] * Math.PI) / 180)) > 0.7 ? 0 : 1
        const w = [1, 3, 4, 6, 7, 11].includes(index) ? 11 : 8
        let u,
          v,
          offset,
          best = Infinity
        for (let t = 8; t <= 24; t += 0.5)
          for (let r = 4; r <= 18; r += 0.5) {
            const cost = Math.abs(t - 10) + Math.abs(r - w) * 0.65
            if (cost >= best) continue
            const a = x + dx * t + dz * r,
              b = z + dz * t - dx * r
            if (
              nearby.some(
                ([p, q, c, d, radius]) => closest(a, b, p, q, c, d)[2] < (radius + 0.8) ** 2,
              )
            )
              continue
            best = cost
            u = a
            v = b
            offset = r
          }
        if (!Number.isFinite(best)) return null
        const y = height(u, v)
        poles.beam(dark, [u, y - 0.17, v], [u, y + 5.45, v], 0.123, 0.092)
        solids?.post(u, v, 0.14)
        const reach = Math.min(9, offset - 2.2),
          cx = u - dz * reach,
          cz = v + dx * reach
        poles.beam(dark, [u, y + 5.36, v], [cx, y + 5.36, cz], 0.084)
        poles.add(
          new T.BoxGeometry(0.55, 1.46, 0.37).rotateY(Math.atan2(dx, dz)),
          dark,
          cx,
          y + 4.7,
          cz,
        )
        const arm = { dx, dz, phase, light: -1, u, v }
        heads.push({ arm, x: cx + 0.207 * dx, y: y + 5.13, z: cz + 0.207 * dz })
        return arm
      })
      .filter(Boolean)
    return { x, z, arms, index }
  })
  const housing = poles.mesh()
  housing.name = 'Campus traffic signals'
  scene.add(housing)
  const lights = new T.InstancedMesh(
    new T.SphereGeometry(0.167, 9, 7),
    new T.MeshBasicMaterial({ toneMapped: false }),
    heads.length * 3,
  )
  heads.forEach(({ x, y, z }, i) => {
    for (let k = 0; k < 3; k++)
      lights.setMatrixAt(i * 3 + k, new T.Matrix4().makeTranslation(x, y - 0.43 * k, z))
  })
  scene.add(lights)
  const colors = ['#ff3927', '#ffcb37', '#25ff89'].map((c) => new T.Color(c)),
    off = new T.Color('#34373b')
  let clock = 0,
    last = -1
  function advance(dt) {
    clock += dt
    if (Math.floor(clock) === last) return
    last = Math.floor(clock)
    for (const j of intersections)
      for (const a of j.arms) {
        const t = (last + j.index * 7 + a.phase * 16) % 32
        const green = j.arms.length === 2 ? 23 : 12
        a.light = t < green ? 2 : t < green + 3 ? 1 : 0
      }
    heads.forEach(({ arm }, i) => {
      for (let k = 0; k < 3; k++) lights.setColorAt(i * 3 + k, arm.light === k ? colors[k] : off)
    })
    lights.instanceColor.needsUpdate = true
  }
  advance(0)
  function gap(vehicle) {
    const { x, z } = vehicle.position,
      yaw = vehicle.rotation.y
    let result = 30
    for (const j of intersections) {
      const dx = x - j.x,
        dz = z - j.z
      if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue
      const a = Math.sin(yaw),
        b = Math.cos(yaw),
        ahead = dx * a + dz * b
      if (ahead < 8 || Math.abs(dx * b - dz * a) > 8.5) continue
      let best = 0.75,
        light = 2
      for (const arm of j.arms) {
        const dot = a * arm.dx + b * arm.dz
        if (dot > best) {
          best = dot
          light = arm.light
        }
      }
      const line = ahead - 10 - (vehicle.userData.halfLength || 4.8)
      if (light === 0 || (light === 1 && line > 7)) result = Math.min(result, Math.max(0, line))
    }
    return result
  }
  return { advance, gap, intersections }
}
