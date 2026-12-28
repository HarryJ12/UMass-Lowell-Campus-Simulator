// River Hawk Village. The projecting wing ends at (0, 3.83). The two
// stair flights run along the front of the mill to a common lower landing.
export const villageAngle = Math.atan2(23.52, 37.33)
const c = Math.cos(villageAngle),
  s = Math.sin(villageAngle)
export const millAt = (u, d) => [381.4 + u * c - d * s, -314.8 + u * s + d * c]
export const plaza = -6.5,
  lower = plaza - 1.35
export const flights = [
  { start: -2.6, side: -1, a: 3.85, b: 6.45 },
  { start: 3.4, side: 1, a: 0, b: 3.85 },
]
export function millFloor(x, z, ground) {
  if (x < 369 || x > 391 || z < -322 || z > -303) return ground
  const u = c * (x - 381.4) + s * (z + 314.8),
    d = c * (z + 314.8) - s * (x - 381.4)
  for (const { start, side, a, b } of flights) {
    if (d < a || d > b || u < (side < 0 ? -8.6 : 0) || u > (side < 0 ? 3.4 : 9.4)) continue
    const t = (u - start) * side
    return lower + 0.15 * Math.min(9, Math.max(0, Math.floor(t / 0.6) + 1))
  }
  return ground
}
// Match the terrain cutout to both runs, with the narrow strip behind
// the stair edges hidden by the retaining walls.
export const millCutout = `
  vec2 mill=qMill-vec2(381.4,-314.8);
  float u=dot(mill,vec2(${c},${s})), d=dot(mill,vec2(-${s},${c}));
  if((u>0. && u<9.4 && d>0. && d<=3.85)||
     (u> -8.6 && u<3.4 && d>3.85 && d<6.45)) discard;
`
export function villageSurvey(data) {
  const { h, x0, z0, dx, dz, nx, nz } = data.terrain
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx - 381.4,
        z = z0 + j * dz + 314.8
      if (Math.abs(x) > 26 || Math.abs(z) > 26) continue
      const distance = Math.max(Math.abs(c * x + s * z) - 16, Math.abs(c * z - s * x - 3.3) - 10.5)
      h[j * nx + i] += (plaza - h[j * nx + i]) * Math.min(1, Math.max(0, 1 - distance / 7))
    }
  const old = new Set([
    '381,-310.8',
    '380.5,-313.5',
    '376.2,-311.8',
    '382.4,-309.8',
    '383.9,-311.6',
    '386.8,-306.6',
    '370.8,-314.6',
  ])
  data.paths = data.paths.filter((p) => !old.has(p.p.slice(0, 2).join()))
  const walk = (w, ...pts) => data.paths.push({ k: 'path', w, p: pts.flat() })
  walk(
    2.6,
    [363.5, -317],
    millAt(-8.6, 5.15),
    millAt(1.7, 5.15),
    millAt(1.7, 1.92),
    millAt(9.4, 1.92),
    [399.9, -300.8],
  )
  walk(2.65, millAt(10.9, 1.92), [388.7, -302])
  data.areas.push({
    k: 'paving',
    surface: 'court',
    rings: [
      [
        millAt(-12, 3.81),
        millAt(0, 3.81),
        millAt(0, 0),
        millAt(13, 0),
        millAt(13, 8.1),
        millAt(5, 9.88),
        millAt(-12, 9.8),
      ].flat(),
    ],
  })
}
