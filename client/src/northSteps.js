// University Avenue sidewalk to the upper Tong plaza. Positive d is uphill.
const angle = Math.atan2(9.6, 9.1),
  c = Math.cos(angle),
  s = Math.sin(angle)
export const tongPoint = (u, d) => [-582.5 + c * u - s * d, -544.1 + s * u + c * d]
export const stairAngle = angle
export const treads = []
let d = 2.1,
  y = 6.17
for (let i = 1; i <= 12; i++) {
  const end = d + (i === 6 ? 1.95 : i === 12 ? 5.35 : 0.55)
  y += 0.15
  treads.push({ start: d, end, y })
  d = end
}
export function tongFloor(x, z, ground) {
  const a = x + 582.5,
    b = z + 544.1
  if (Math.abs(a) > 20 || Math.abs(b) > 20 || Math.abs(c * a + s * b) > 3.5) return ground
  const d = c * b - s * a
  for (const t of treads) if (d >= t.start && d < t.end) return Math.max(t.y, ground)
  return ground
}
export function northPaths(data) {
  // The second mapped Olney step line runs into the footprint. Replace
  // both with the physical stair and a flush approach along Riverside.
  data.paths = data.paths.filter(
    (a) => !(a.k === 'steps' && (a.p[0] === -502.8 || a.p[0] === -501.2 || a.p[0] === -582.5)),
  )
  const walk = (w, ...p) => data.paths.push({ k: 'path', w, p: p.flat() })
  walk(7, tongPoint(0, 0), tongPoint(0, 14))
  walk(3.5, [-503.8, -776.8], [-500.25, -787.15])
  // Keep the fork, but take the Dandeneau walk past the projecting
  // wing and align the far walk with the Falmouth corner landing.
  const corner = [-432.12, -558.43]
  for (const { k, p } of data.paths) {
    if (k !== 'path' || p[0] !== -475.7 || p[1] !== -541.1) continue
    if (p[2] === -471.2) p.splice(4, 2, -452.74, -536.15)
    if (p[2] === -431.5) p.splice(2, 4, ...corner)
  }
  walk(2.45, [-458.3, -581.2], [-443.8, -566.9], corner)
  // Follow the front sidewalk around the far end beyond the Hawk's Nest.
  walk(2.4, [412.2, -287.7], [417.8, -289.8], [419.9, -290.5], [425.64, -299.48])
  // Paved pull-off around the trailer, short of the public sidewalk.
  data.paths.push({ k: 'road', w: 5.6, p: [-505.1, -846, -504.65, -869.5] })
}
