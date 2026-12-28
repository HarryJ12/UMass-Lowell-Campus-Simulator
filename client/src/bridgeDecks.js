// Local +t follows traffic from North toward University Crossing on Howe,
// and toward Fox on Pawtucket. +n is to the right looking down each deck.
// Widths and setbacks estimated from the walkthrough, in metres.
function deck(x, z, u, v, left, right, curb, setback, margin, apron = 0) {
  const length = Math.hypot(u - x, v - z),
    dx = (u - x) / length,
    dz = (v - z) / length
  const at = (t, n = 0) => [x + dx * t - dz * n, z + dz * t + dx * n]
  const along = (a, b) => (a - x) * dx + (b - z) * dz
  const across = (a, b) => (b - z) * dx - (a - x) * dz
  const min = left + margin,
    max = right - margin
  function inRail(t, n) {
    return t >= setback && t <= length - setback && Math.abs(Math.abs(n) - curb) < 0.49
  }
  // The sidewalk turns along the canal outside the flared end rail.
  const outsideApron = (t, n) => t < 0 && n > right + 0.65
  function allows(a, b, dry) {
    const t = along(a, b),
      n = across(a, b)
    if (t < -apron || t > length || outsideApron(t, n)) return dry
    // Reject the shoulders even where the water mask reads dry, including
    // the old maintenance stair and grass between the rail and canal.
    if (n < left - 7 || n > right + 3) return dry
    return n >= min && n <= max && !inRail(t, n)
  }
  // Resolve in deck coordinates. Removing only the normal component keeps
  // the player moving straight when brushing a rail at scooter speed.
  function slide(pos, velocity, oldX = pos.x, oldZ = pos.z) {
    const t = along(pos.x, pos.z),
      n = across(pos.x, pos.z)
    if (t < -apron || t > length || n < left - 1 || n > right + 1 || outsideApron(t, n)) return
    let target, side
    if (inRail(t, n)) {
      const center = Math.sign(n) * curb
      side = across(oldX, oldZ) < center ? 1 : -1
      target = center - side * 0.491
    } else if (n <= min) {
      side = -1
      target = min + 0.001
    } else if (n >= max) {
      side = 1
      target = max - 0.001
    } else return
    pos.x += (n - target) * dz
    pos.z -= (n - target) * dx
    const outward = side * Math.max(0, side * (velocity.z * dx - velocity.x * dz))
    velocity.x += outward * dz
    velocity.z -= outward * dx
  }
  return { x, z, dx, dz, length, left, right, curb, setback, at, along, across, allows, slide }
}
export const howe = deck(-453.2, -397.2, -375.2, -257.2, -11.35, 11.35, 7.56, 4, 0.74)
export const canal = deck(-262.9, -331.6, -226.5, -368.6, -5.75, 4.65, 2.32, 2, 0.51, 2)

// Both canal crossings by the East fields have a 9.2 m roadway.
// The sidewalk ends at the outer rail, not the edge of the road texture.
export const eastDecks = [
  deck(20.6, -202.4, 38.4, -230.2, -7.84, 7.37, 4.6, 0, 0.42),
  deck(138.3, -122.9, 157.8, -152.2, -6.4, 6.4, 4.6, 0, 0.42),
]
// School Street bends on the island. Keep the two surveyed spans separate
// so the continuous pavement meets the outside rails on each bank.
export const schoolDecks = [
  deck(-840.5, -68.1, -884.3, -108.5, -8.15, 11.55, 4.6, 0, 0.42),
  deck(-884.3, -108.5, -966.7, -173.3, -8.05, 9.75, 4.6, 0, 0.42),
]
export const pavedDecks = [...eastDecks, ...schoolDecks]
export function underPavedDeck(x, z) {
  if (!(
    (x >= 8 && x <= 171 && z >= -244 && z <= -110) ||
    (x >= -980 && x <= -829 && z >= -188 && z <= -54)
  ))
    return false
  return pavedDecks.some((d) => {
    const t = d.along(x, z),
      n = d.across(x, z)
    return t >= -1.5 && t <= d.length + 1.5 && n > d.left - 0.65 && n < d.right + 0.65
  })
}

// Elevation samples straddling the deck include the riverbank below.
// Use the road grade across both walks, tapering into the shore at each end.
export function schoolSurvey({ h, x0, z0, dx, dz, nx, nz }) {
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx,
        z = z0 + j * dz
      if (x < -995 || x > -810 || z < -202 || z > -36) continue
      for (const [k, d] of schoolDecks.entries()) {
        const t = d.along(x, z),
          n = d.across(x, z)
        const blend = Math.min(
          1,
          (t + 5) / 9,
          (d.length + 5 - t) / 11,
          (n - d.left + 11) / 5,
          (d.right + 11 - n) / 5,
        )
        if (blend <= 0) continue
        const f = t / d.length
        const y = k === 0 ? 1.8 + 0.87 * f * f : 2.67 - 0.7 * f + 4.22 * f * (1 - f)
        h[j * nx + i] += (y - h[j * nx + i]) * blend
      }
    }
}

export const cornerAt = (a) => [howe.length - 2 + 5.25 * Math.sin(a), -16.35 + 5.25 * Math.cos(a)]

// Continue each deck rail around the approaches. Coordinates follow the
// outside edge of the walks, leaving the through route on the land side.
export const returns = [
  [
    canal,
    [
      [0, -5.57],
      [-4.6, -6.48],
      [-9.2, -6],
      [-21.5, -8.7],
    ],
  ],
  [
    canal,
    [
      [0, 4.47],
      [-2.2, 4.68],
      [-2.4, 5.14],
      [1.6, 7.8],
      [11, 16.1],
    ],
  ],
  [
    canal,
    [
      [canal.length, -5.57],
      [56, -6.6],
      [61.5, -8.7],
      [75, -7.5],
    ],
  ],
  [
    canal,
    [
      [canal.length, 4.47],
      [55.2, 5.8],
      [58.1, 8.4],
      [66.4, 18.1],
    ],
  ],
  [
    canal,
    [
      [75, -7.5],
      [94, -4.64],
      [110, -5.8],
    ],
  ],
  [
    howe,
    [
      [1, -11.11],
      [-5.2, -11.9],
      [-26.1, -11.6],
      [-31.8, -13],
    ],
  ],
  [
    howe,
    [
      [1, 11.11],
      [-0.1, 11.4],
      [-18.8, 11.9],
      [-20, 12.7],
      [-21.5, 14.6],
      [-23.5, 22.9],
    ],
  ],
  [
    howe,
    [
      [howe.length - 1, 11.11],
      [164.7, 10.52],
      [170.8, 13.3],
      [172.5, 15.4],
      [175, 24.7],
    ],
  ],
  [
    howe,
    [
      [howe.length + 3.25, -16.35],
      [165.9, -19.4],
      [165.7, -21.5],
      [165.1, -25.6],
      [160.2, -48.3],
      [155.1, -68.4],
    ],
  ],
].map(([deck, pts]) => pts.map((pt) => deck.at(...pt)))
// Continue the original north sidewalk beside Pawtucket St. Follow the
// outer rim of the overlook instead of blocking its accessible entrance.
returns.push([
  returns.at(-1).at(-1),
  [-323.95, -288.9],
  [-331.35, -297.3],
  [-320.4, -308.05],
  [-312.14, -300.28],
  [-307.85, -304.26],
  returns[0].at(-1),
])

export function pawtucketSurvey({ paths, terrain }) {
  const { length, at, along, across } = canal
  // Remove the service crossing as well as both stair links. A path here
  // creates terrain, a collision exception AND a route for pedestrians.
  const service = new Set([
    '-342.2,-332.4',
    '-302.9,-352.4',
    '-291.4,-361.2',
    '-277.6,-374.3',
    '-266.2,-392.7',
    '-287.6,-362.7',
    '-246.4,-362.6',
    '-236.5,-371.2',
    '-233.8,-368.3',
  ])
  for (let i = paths.length - 1; i >= 0; i--) {
    const path = paths[i],
      [x, z, u, v] = path.p
    if (service.has(x + ',' + z)) {
      paths.splice(i, 1)
    } else if (x === -226.5 && z === -368.6 && u === -262.9) {
      path.w = 4.64
      path.canal = true
    } else if (x === -269.9 && z === -332.1 && u === -233.8) {
      path.p = [x, z, ...at(0, -4.04), ...at(length, -4.04)]
      path.w = 3.44
      path.canal = true
    } else if (x === -199.3 && z === -401.1 && u === -214.8) {
      path.p.splice(-4, 4, ...at(length + 4, -5.4), ...at(length, -4.04))
    } else if (x === -223.3 && z === -368.5 && u === -258.6) {
      path.p = [x, z, ...at(length, 3.49), ...at(0, 3.49)]
      const approach = paths.find((a) => a.p[0] === u && a.p[1] === v)
      if (approach) approach.p.splice(0, 2, ...at(0, 3.49))
      path.w = 2.34
      path.canal = true
    } else if (
      path.k === 'road' &&
      ((x === -277.6 && u === -288.5) ||
        (x === -266.5 && u === -277.6) ||
        (x === -161.9 && u === -176.6) ||
        (x === -311.7 && u === -349))
    ) {
      path.paintWidth = 9.4
    } else if ((x === -200.8 && u === -211.9) || (x === -262.9 && u === -266.5)) {
      path.paintWidth = 4.64
    }
  }
  // Remove the ripple where the sampled canal banks intersect the short deck.
  const { h, x0, z0, dx, dz, nx, nz } = terrain
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx,
        z = z0 + j * dz,
        t = along(x, z),
        n = Math.abs(across(x, z))
      if (t < -10 || t > length + 10 || n > 16) continue
      const blend = Math.min(1, (t + 10) / 6, (length + 10 - t) / 6, (16 - n) / 5)
      h[j * nx + i] +=
        (2.36 - 0.0066 * t + 0.09 * Math.sin((Math.PI * t) / length) - h[j * nx + i]) * blend
    }
}

// The shuttle routes store shared road centre lines. Use opposite through
// lanes on Howe and blend back into the original intersection waypoints.
export function howeLane(x, z, vx, vz) {
  const t = howe.along(x, z),
    n = howe.across(x, z)
  if (t <= -14 || t >= howe.length + 18 || Math.abs(n) > 5) return [x, z]
  const travel = vx * howe.dx + vz * howe.dz
  if (Math.abs(travel) < 0.91 * Math.hypot(vx, vz)) return [x, z]
  const f = Math.min(1, (t + 14) / 21, (howe.length + 18 - t) / 25)
  const delta = Math.sign(travel) * 4.25 - n,
    mix = f * f * (3 - 2 * f)
  const slope = 6 * f * (1 - f) * (t < howe.length / 2 ? 1 / 21 : -1 / 25)
  const lateral = (vz * howe.dx - vx * howe.dz) * (1 - mix) + delta * slope * travel
  const yaw = Math.atan2(
    -travel * howe.dx + lateral * howe.dz,
    -travel * howe.dz - lateral * howe.dx,
  )
  return [...howe.at(t, n + delta * mix), yaw]
}

// Follow the river-facing edge of the public pavement past the short
// bridge returns. Each first point is shared with an existing terminal.
export const bankRails = [
  [
    returns[5].at(-1),
    [-446.8, -439.7],
    [-430.8, -455.7],
    [-413.8, -473.7],
    [-403.7, -484.8],
    [-395.7, -493.9],
    [-386.8, -505],
    [-379.5, -516.2],
    [-373.4, -528.2],
    [-368, -540.3],
    [-362.8, -554.5],
    [-359.3, -568.7],
    [-357, -581.8],
    [-356, -593.8],
    [-354.3, -608.8],
    [-352.3, -622.8],
    [-349.3, -637.6],
    [-345.3, -652.5],
    [-339.2, -670.4],
    [-330.4, -689.2],
    [-319.5, -708.1],
    [-292.5, -752.1],
    [-262.5, -801.1],
  ],
  [
    returns[6].at(-1),
    [-486.5, -405],
    [-500.5, -392],
    [-511.4, -384.2],
    [-526, -374.8],
    [-541.7, -367.8],
    [-611.7, -344.4],
    [-630.2, -340.4],
    [-649, -338.7],
    [-690, -339],
    [-734.5, -343.1],
    [-765.9, -346.1],
    [-779.2, -345.4],
    [-791.8, -343.5],
    [-805, -340],
    [-816.6, -335.7],
    [-829.7, -328.8],
    [-839.1, -322.6],
    [-848.8, -314.9],
    [-858.6, -305],
    [-913.2, -246.2],
    [-954.5, -202.4],
    [-962.3, -194.5],
  ],
  [
    returns[1].at(-1),
    [-231.8, -328.65],
    [-222.3, -328.05],
    [-202.9, -325.25],
    [-190.2, -322.55],
    [-174.3, -318.5],
    [-162.5, -314.3],
    [-149.4, -309.1],
    [-135.4, -302.3],
    [-122.1, -295.2],
    [-114, -290],
    [-104.8, -284],
    [-7.8, -218.5],
  ],
  [
    returns[3].at(-1),
    [-187.5, -364.4],
    [-183.6, -363.4],
    [-179.6, -361.1],
    [-166, -357],
    [-153.8, -352.3],
    [-142.1, -347.8],
    [-113, -331.9],
    [-26, -274.7],
    [15.5, -248.7],
    [36, -238.3],
  ],
]
export const gateT = 46
