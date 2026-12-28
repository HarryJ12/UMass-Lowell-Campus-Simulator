// Metres in the shared survey frame. Use the long sides of the mapped
// pads as baselines for the art, the pole positions and the terrain.
function court(x, z, a, b, width) {
  const length = Math.hypot(a - x, b - z),
    c = (a - x) / length,
    s = (b - z) / length
  const at = (u, v) => [x + c * u - s * v, z + s * u + c * v]
  return { length, width, at, angle: Math.atan2(s, c), x, z, c, s }
}
export const courts = [
  court(-1375.8, 687.05, -1370.3, 712.3, 16.9),
  court(78.8, -263.4, 91.1, -282.2, 13.6),
  court(98.2, -293.9, 110.5, -312.7, 13.6),
]

export function prepareCourts(data) {
  const { x0, z0, dx, dz, nx, nz, h } = data.terrain
  for (const { at, x, z, length: L, width: W, c, s } of courts) {
    const ring = [at(0, -W / 2), at(L, -W / 2), at(L, W / 2), at(0, W / 2)]
    data.areas.push({ k: 'pitch', basketball: true, rings: [ring.flat()] })
    const dist = (a, b) =>
      Math.max(
        Math.abs((a - x) * c + (b - z) * s - L / 2) - L / 2,
        Math.abs((b - z) * c - (a - x) * s) - W / 2,
      )
    const [cx, cz] = at(L / 2, 0),
      i = Math.round((cx - x0) / dx),
      j = Math.round((cz - z0) / dz)
    const level = h[j * nx + i]
    for (let row = Math.max(0, j - 8); row < Math.min(nz, j + 9); row++)
      for (let col = Math.max(0, i - 8); col < Math.min(nx, i + 9); col++) {
        const k = row * nx + col,
          d = dist(x0 + dx * col, z0 + dz * row)
        if (d < 9) h[k] += (level - h[k]) * Math.min(1, (9 - d) / 5)
      }
    data.canopy = data.canopy.filter(([a, b]) => dist(a, b) > 1)
    const trees = []
    for (let k = 0; k < data.trees.length; k += 2)
      if (dist(data.trees[k], data.trees[k + 1]) > 1) trees.push(data.trees[k], data.trees[k + 1])
    data.trees = trees
  }
}

export function paintCourts(g, x0, z0, scale, detail) {
  for (const { x, z, angle, length: L, width: W } of courts) {
    if (detail && (Math.abs(x - x0 - 72) > 104 || Math.abs(z - z0 - 72) > 104)) continue
    g.save()
    g.translate((x - x0) * scale, (z - z0) * scale)
    g.scale(scale, scale)
    g.rotate(angle)
    const w = W / 2 - 1,
      base = 1.24
    g.fillStyle = '#46695e'
    g.fillRect(0, -W / 2, L, W)
    g.fillStyle = '#466c88'
    g.fillRect(base, -w, L - 2 * base, 2 * w)
    g.strokeStyle = '#fff8de'
    g.lineWidth = 0.095
    g.strokeRect(base, -w, L - 2 * base, w * 2)
    g.beginPath()
    g.moveTo(L / 2, -w)
    g.lineTo(L / 2, w)
    g.stroke()
    g.beginPath()
    g.arc(L / 2, 0, 1.69, 0, 2 * Math.PI)
    g.stroke()
    for (const end of [0, 1]) {
      g.save()
      g.translate(end ? L - base : base, 0)
      g.rotate(Math.PI * end)
      g.fillStyle = '#254869'
      g.fillRect(0, -1.93, 5.42, 3.86)
      g.strokeRect(0, -1.93, 5.42, 3.86)
      g.beginPath()
      g.arc(5.42, 0, 1.93, -Math.PI / 2, Math.PI / 2)
      g.stroke()
      g.beginPath()
      g.arc(1.52, 0, 1.2, -Math.PI / 2, Math.PI / 2)
      g.stroke()
      const r = Math.min(6.32, w - 0.51)
      g.beginPath()
      g.moveTo(0, -r)
      g.lineTo(1.52, -r)
      g.arc(1.52, 0, r, -Math.PI / 2, Math.PI / 2)
      g.lineTo(0, r)
      g.stroke()
      for (const side of [-1, 1])
        for (const u of [1.06, 2.15, 3.22, 4.29]) {
          g.fillStyle = '#fff8de'
          g.fillRect(u, side * 1.93, 0.12, 0.3 * side)
        }
      g.restore()
    }
    g.restore()
  }
}
