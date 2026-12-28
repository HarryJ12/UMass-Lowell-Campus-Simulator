// Richard P. Howe Bridge. Distances in metres from the University Ave end,
// with a common centreline for both sidewalks, deck and outer guardrails.
import { howe, canal } from './bridgeDecks.js'
export const { length: span, dx, dz, right: edge, at: onHowe, slide: slideHowe } = howe
export const walk = 9.47,
  limit = edge - 0.74
const { along, across } = howe

// Replace three independently rasterized crossings with one continuous
// deck. Preserve the approach bends on the landward side of both joints.
export function howeSurvey({ paths, areas, terrain }) {
  // Cover the narrow strip in the river mask beneath the bridge so the
  // elevated terrain cannot extend sideways at the two former junctions.
  const reach = (n, t) => onHowe(116.78 + 0.1056 * n + t, n)
  areas.push({
    k: 'water',
    rings: [[...reach(-32, -7), ...reach(33, -7), ...reach(33, 6), ...reach(-32, 6)]],
  })
  for (const path of paths) {
    const [x, z] = path.p
    if ((x === -383.4 && z === -252.8) || (x === -444.7 && z === -401.5)) {
      const n = x === -383.4 ? walk : -walk
      path.p = [...onHowe(0, n), ...onHowe(span, n)]
      path.w = 3.8
      path.howe = true
    }
    if (
      (x === -375.2 && z === -257.2 && path.p[2] === -429.6) ||
      (x === -429.6 && z === -353.6 && path.p[2] === -453.2)
    )
      path.howe = true
  }
  // Remove bank elevations sampled underneath the edges of the deck.
  // Blend the measured centre grades into the approaches on both banks.
  const { h, x0, z0, dx: sx, dz: sz, nx, nz } = terrain
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * sx,
        z = z0 + j * sz,
        t = along(x, z),
        n = Math.abs(across(x, z))
      if (t < -13 || t > span + 13 || n > 26) continue
      const blend = Math.min(1, (t + 13) / 8, (span + 13 - t) / 8, (26 - n) / 7)
      // Smooth crest near midspan. Approach grades are +1.7% and -0.5%.
      const y = 5.53 + 0.017 * t - 0.022 * 4 * Math.log1p(Math.exp((t - 81) / 4))
      h[j * nx + i] += (y - h[j * nx + i]) * blend
    }
}

export function underHowe(x, z) {
  const t = along(x, z)
  return t >= 1 && t <= span - 1 && Math.abs(across(x, z)) < edge + 0.4
}

export function deckAllows(x, z, dry) {
  const t = along(x, z)
  const n = across(x, z)
  if (Math.abs(n) > limit && n > -37 && n < 79 && Math.abs(t - 116.78 - 0.1056 * n) < 6.5)
    return false
  return canal.allows(x, z, howe.allows(x, z, dry))
}
