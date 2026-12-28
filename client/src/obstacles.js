import { Grid } from './geom.js'

// Register only rendered instances. A round trunk leaves the lawn under
// the canopy usable. A car uses the same local axes as its parked mesh.
export function obstacles() {
  const grid = new Grid(8)
  function tree(x, z, scale) {
    post(x, z, 0.22 * scale)
  }
  function post(x, z, r = 0.17) {
    const pad = r + 1
    grid.add({ x, z, r }, x - pad, z - pad, x + pad, z + pad)
  }
  function car(x, z, yaw) {
    box(x, z, yaw, 0.975, 2.14)
  }
  function box(x, z, yaw, w, h) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const pad = Math.hypot(w, h) + 1
    grid.add({ x, z, c, s, w, h }, x - pad, z - pad, x + pad, z + pad)
  }
  function hit(o, x, z, r) {
    const dx = x - o.x,
      dz = z - o.z
    if (o.r) {
      const d = Math.hypot(dx, dz)
      if (d >= o.r + r) return
      // Do not amplify floating-point noise into a sideways slide on a
      // sustained head-on impact (e.g. sin(pi) in camera-relative movement).
      const nx = Math.abs(dx) < 1e-9 ? 0 : dx / d,
        nz = Math.abs(dz) < 1e-9 ? 0 : dz / d
      return [d ? nx : 1, nz, o.r + r - d]
    }
    const { c, s } = o,
      u = dx * c - dz * s,
      v = dx * s + dz * c
    const a = Math.abs(u) - o.w,
      b = Math.abs(v) - o.h
    if (a >= r || b >= r) return
    let i = 0,
      j = 0,
      depth
    if (a > 0 && b > 0) {
      const d = Math.hypot(a, b)
      if (d >= r) return
      i = (Math.sign(u) * a) / d
      j = (Math.sign(v) * b) / d
      depth = r - d
    } else if (a > b) {
      i = u < 0 ? -1 : 1
      depth = r - a
    } else {
      j = v < 0 ? -1 : 1
      depth = r - b
    }
    return [i * c + j * s, j * c - i * s, depth]
  }
  function blocked(x, z, r = 0.35) {
    for (const o of grid.at(x, z)) if (hit(o, x, z, r)) return true
    return false
  }
  function slide(pos, v, x, z, mode) {
    const r = mode === 'Bike' ? 0.62 : mode === 'Scooter' ? 0.49 : 0.35
    const dx = pos.x - x,
      dz = pos.z - z
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.28))
    pos.x = x
    pos.z = z
    for (let i = 0; i < steps; i++) {
      pos.x += dx / steps
      pos.z += dz / steps
      for (const o of grid.at(pos.x, pos.z)) {
        const contact = hit(o, pos.x, pos.z, r)
        if (!contact) continue
        const [nx, nz, d] = contact
        if (o.r) {
          pos.x = o.x + nx * (o.r + r + 0.001)
          pos.z = o.z + nz * (o.r + r + 0.001)
        } else {
          pos.x += nx * (d + 0.001)
          pos.z += nz * (d + 0.001)
        }
        const into = Math.min(0, nx * v.x + nz * v.z)
        v.x -= nx * into
        v.z -= nz * into
      }
    }
  }
  return { tree, car, post, box, blocked, slide }
}
