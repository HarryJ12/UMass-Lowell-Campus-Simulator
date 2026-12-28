// The access drive meets vertex 7 two slabs above the field.
const length = Math.hypot(20.3, 32),
  c = 20.3 / length,
  s = -32 / length
export const northAt = (u, d) => [-387.8 + c * u + s * d, -846.6 + s * u - c * d]
export function northDeck({ building: b, heightAt, THREE: T }, { points: p, wall, add }, step) {
  const edge = wall(northAt(-10, 0), northAt(10, 0)),
    floor = 2 * step
  const at = northAt
  // The lane opens into a turning aisle. Keep the pedestrian vestibule
  // and the guard wall to its right independent of the vehicle opening.
  b.driveWalls = [
    [
      ...p.slice(0, 6),
      at(-3.6, 0),
      at(-3.6, -6),
      at(-9, -6),
      at(-9, -16),
      at(10, -16),
      at(10, -6),
      at(3.6, -6),
      at(3.6, 0),
      ...p.slice(9),
    ],
  ]
  const concrete = '#bcb6ac',
    navy = '#123960',
    yellow = '#ffd257'
  for (const sign of [-1, 1]) {
    const u = sign * 3.85
    edge.box(u, floor + 1.4, -0.32, 0.5, 3.48, 1, concrete)
    for (let i = 0; i < 4; i++)
      edge.box(u, floor + 0.21 + 0.32 * i, 0.193, 0.51, 0.17, 0.04, yellow)
    edge.box(sign * 3.71, floor + 0.41, -3, 0.22, 0.84, 6, concrete)
    edge.box(sign < 0 ? -9.1 : 10.1, floor + 0.44, -11, 0.2, 0.88, 10, concrete)
    edge.box(sign < 0 ? -6.3 : 6.8, floor + 0.41, -5.91, sign < 0 ? 5.4 : 6.4, 0.82, 0.18, concrete)
    for (const d of [-2, -6, -10, -14])
      edge.box(sign * 1.85, 3 * step - 0.41, d, 1.52, 0.09, 0.23, '#fff5c9')
    // Short lane arrows point inward on the driver's right.
    const u0 = sign * 1.8
    edge.box(u0, floor + 0.053, -3, 0.13, 0.02, 2.6, '#fffce5')
    for (const side of [-1, 1]) {
      const [x, z] = at(u0 + 0.26 * side, -3 + sign * 1.03)
      add(
        new T.BoxGeometry(0.12, 0.023, 0.85)
          .rotateY(-Math.atan2(s, c) + sign * side * 0.69)
          .translate(x, floor + 0.054, z),
        '#fffce5',
      )
    }
  }
  edge.box(0.5, floor + 0.94, -16.13, 19.5, 1.88, 0.26, concrete)
  edge.box(0.5, floor + 0.023, -11, 19.1, 0.04, 10.1, '#60626a')
  edge.box(0, floor + 0.022, -3, 7.21, 0.04, 6, '#60626a')
  edge.box(0, floor + 0.055, -3, 0.11, 0.02, 6, yellow)
  edge.box(0, 3 * step + 0.07, 0.38, 8.36, 0.86, 0.57, navy)
  edge.sign('EXIT          |          ENTER', 7.31, 3 * step + 0.06, 0.68, 'white')
  const end = 8,
    level = b.base + floor + 0.042
  // Match the crossfall of both incoming drives at the outside seam.
  const apron = (u, d) => level + ((heightAt(...at(u, end)) + 0.018 - level) * d) / end
  const strip = new T.BoxGeometry(7.2, 0.24, end, 24, 1, 1),
    pos = strip.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      d = end / 2 - pos.getZ(i),
      [x, z] = at(u, d)
    pos.setXYZ(i, x, apron(u, d) - b.base + pos.getY(i) - 0.12, z)
  }
  strip.computeVertexNormals()
  add(strip, '#65666c')
  b.driveFloor = (x, z, y) => {
    const u = c * (x + 387.8) + s * (z + 846.6),
      d = s * (x + 387.8) - c * (z + 846.6)
    if (d > 8 || d < -16 || (d > -6 ? Math.abs(u) > 3.6 : u < -9 || u > 10)) return y
    return Math.max(y, d <= 0 ? level : apron(u, d))
  }
}
