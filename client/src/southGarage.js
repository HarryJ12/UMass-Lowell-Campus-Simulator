// The two paved spurs meet vertices 5 and 6 of the garage. The hillside
// brings this road to the second slab, one level above the west lot.
export const garageLength = Math.hypot(15.8, 61.4)
const c = 15.8 / garageLength,
  s = 61.4 / garageLength
export const garageAt = (u, d) => [-1340.3 + c * u + s * d, 835.4 + s * u - c * d]
export const garageDoors = [0, garageLength]
export const curbDepth = (u) => 8.17 + 0.0142 * u
export function garageSurvey(data) {
  const at = (u, d) => garageAt(u, curbDepth(u) + d)
  const ring = [
    [18, -0.1],
    [45.8, -0.1],
    [45.8, 7.97],
    [18, 7.97],
  ].flatMap((q) => at(...q))
  data.areas.push({
    k: 'paving',
    surface: 'curbside',
    name: 'South garage curb parking',
    rings: [ring],
  })
  // Keep both driveway aprons clear of stray grass and trees.
  for (const u of garageDoors) {
    data.paths.push({ k: 'road', w: 6.5, p: [...garageAt(u, -1), ...garageAt(u, curbDepth(u))] })
  }
  data.canopy = data.canopy.filter(([x, z]) => {
    const u = c * (x + 1340.3) + s * (z - 835.4),
      d = s * (x + 1340.3) - c * (z - 835.4)
    return u < 17 || u > 46 || d < 9 || d > 18.5
  })
}
export function garageDeck(context, kit, step) {
  const { building: b, heightAt, THREE: T } = context
  const { points: p, wall, add } = kit
  const edge = wall(p[5], p[6]),
    L = garageLength,
    level = b.base + step
  // Keep the strip of columns and guard walls between the two openings
  // solid, with a continuous lane behind them for the turn at each end.
  const row = (a, b, d, t) =>
    [
      [a, d],
      [b, d],
      [b, t],
      [a, t],
    ].map((q) => garageAt(...q))
  b.driveWalls = [
    [
      ...p.slice(0, 5),
      garageAt(-3.55, 0),
      garageAt(-3.55, -12),
      garageAt(L + 3.55, -12),
      garageAt(L + 3.55, 0),
      ...p.slice(7),
    ],
    row(3.55, L - 3.55, 0.5, -1),
  ]
  edge.box(0, step + 1.18, -12.1, L + 7.2, 2.4, 0.25, '#958d83')
  edge.box(0, step + 0.027, -6.4, L, 0.045, 8.93, '#62646a')
  for (let j = -6; j <= 6; j++) edge.box(j * 4.6, step + 0.057, -6.4, 2, 0.012, 0.1, '#edbe4e')
  for (const u of garageDoors) {
    const x = u - L / 2
    for (const side of [-1, 1]) {
      edge.box(x + side * 3.79, step + 1.57, -0.22, 0.48, 3.16, 0.81, '#cbc4b6')
      for (let j = 0; j < 4; j++)
        edge.box(x + side * 3.79, step + 0.26 + j * 0.31, 0.202, 0.48, 0.19, 0.04, '#edbe4e')
      edge.box(x + side * 1.72, step + 2.97, -1.13, 1.6, 0.058, 0.22, '#fff3c1')
    }
    edge.box(x, step + 3.24, 0.54, 7.64, 0.74, 0.42, '#103867')
    edge.sign('EXIT     |     ENTER', 6.53, step + 3.24, 0.77, '#ffffff', x)
    const end = curbDepth(u) - 1
    const street = heightAt(...garageAt(u, end))
    const slope = (street - level) / end
    const ramp = new T.BoxGeometry(7.13, 0.21, Math.hypot(end, street - level) + 0.06).rotateX(
      Math.atan(slope),
    )
    ramp
      .rotateY(-Math.atan2(s, c))
      .translate(...xyz(u, step + (street - level) / 2 - 0.089, end / 2))
    add(ramp, '#797a7d')
    for (const side of [-1, 1]) {
      const a = x + side * 1.7
      edge.box(a, step + 0.026, -2.15, 0.12, 0.025, 2.2, '#fff6da')
      for (const sign of [-1, 1]) {
        const arrow = new T.BoxGeometry(0.094, 0.022, 0.79).rotateY(0.67 * sign * side)
        add(
          arrow
            .rotateY(-Math.atan2(s, c))
            .translate(...xyz(u + side * 1.7 + sign * 0.23, step + 0.032, -2.15 + side * 0.78)),
          '#fff6da',
        )
      }
    }
    b.aprons ??= []
    b.aprons.push({ u, end, slope })
  }
  function xyz(u, y, d) {
    const [x, z] = garageAt(u, d)
    return [x, y, z]
  }
  b.driveFloor = (x, z, y) => {
    const u = c * (x + 1340.3) + s * (z - 835.4),
      d = s * (x + 1340.3) - c * (z - 835.4)
    if (u < -3.55 || u > L + 3.55 || d < -12) return y
    if (d <= 0) return Math.max(y, level + (d < -1.94 && d > -10.87 ? 0.05 : 0.015))
    for (const a of b.aprons)
      if (Math.abs(u - a.u) < 3.55 && d < a.end) return Math.max(y, level + a.slope * d + 0.016)
    return y
  }
}
