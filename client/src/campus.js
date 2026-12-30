import { area, centroid, closest, Grid, inside, toPts } from './geom.js'

// Local metres traced from the annotated full map and the Riverside inset.
// Keep the river crossings, shuttle corridors and the whole South campus.
const boundary = [
  [-1688, 1025],
  [-1688, 968],
  [-1610, 860],
  [-1550, 755],
  [-1490, 660],
  [-1430, 512],
  [-1330, 313],
  [-1250, 213],
  [-1120, 156],
  [-1015, 138],
  [-1029, -80],
  [-1010, -286],
  [-914, -448],
  [-782, -588],
  [-669, -741],
  [-577, -848],
  [-511, -1032],
  [-470, -1118],
  [-337, -1139],
  [-200, -1096],
  [-142, -1040],
  [-155, -885],
  [-242, -728],
  [-263, -642],
  [-168, -674],
  [55, -726],
  [223, -766],
  [360, -709],
  [481, -593],
  [573, -463],
  [638, -356],
  [686, -245],
  [690, -116],
  [639, 44],
  [444, 61],
  [271, 37],
  [183, 38],
  [125, 148],
  [38, 202],
  [-63, 197],
  [-202, 149],
  [-307, 164],
  [-404, 61],
  [-503, 14],
  [-625, 29],
  [-792, 96],
  [-918, 190],
  [-1017, 252],
  [-977, 440],
  [-942, 662],
  [-892, 847],
  [-872, 927],
  [-1060, 979],
  [-1295, 1012],
  [-1435, 1095],
  [-1650, 1095],
]
// Separate destinations keep their own approaches without reopening the
// residential blocks between them. Boott / Mogan, 110 Canal and Warren St.
const rect = (a, b, c, d) => [
  [a, b],
  [c, b],
  [c, d],
  [a, d],
]
const zones = [
  boundary,
  rect(820, -80, 1175, 209),
  rect(375, 666, 500, 779),
  rect(887, 493, 976, 575),
]
for (const ring of zones) if (area(ring) < 0) ring.reverse()
const polygons = zones.map((r) => [r])
export function onCampus(x, z) {
  for (const rings of polygons) if (inside(rings, x, z)) return true
  return false
}

export function traceCampus(ctx, x0 = 0, z0 = 0, s = 1) {
  ctx.beginPath()
  for (const ring of zones) {
    ctx.moveTo((ring[0][0] - x0) * s, (ring[0][1] - z0) * s)
    for (const [x, z] of ring) ctx.lineTo((x - x0) * s, (z - z0) * s)
    ctx.closePath()
  }
}

// Additional footprints on MassGIS university parcels and state campus
// parcels, including small outbuildings with no directory or map name.
const associated = new Set(
  `
r10205698 w107273947 w107275177 w107278769 w1133577809 w138068114
w138068123 w214324281 w214327648 w214329460 w214329594 w214329809
w214329880 w214329986 w214330065 w214330304 w214330335 w214330460
w214330671 w214332470 w214333046 w214337028 w214337512 w214338259
w214338589 w214338763 w214338777 w214338833 w721766604 w722007099
w722007136 w722319948 w732751661 w734543312 w734866418 w734866419
w734866420 w734866421
`
    .trim()
    .split(/\s+/),
)
export function selectCampus(data, directory, landmarks, skyline) {
  // Only edges within 110 metres can affect a tree or building selection.
  const edges = new Grid(128)
  for (const [i, [x, z]] of boundary.entries()) {
    const [u, v] = boundary[(i + 1) % boundary.length]
    edges.add(
      [x, z, u, v],
      Math.min(x, u) - 110,
      Math.min(z, v) - 110,
      Math.max(x, u) + 110,
      Math.max(z, v) + 110,
    )
  }
  const keep = (b) =>
    directory[b.id] ||
    landmarks[b.id] ||
    associated.has(b.id) ||
    toPts(b.rings[0]).every(
      ([x, z]) =>
        inside(polygons[0], x, z) &&
        edges.at(x, z).every(([a, b, c, d]) => closest(x, z, a, b, c, d)[2] > 25),
    )
  const source = data.buildings
  data.buildings = source.filter(keep)
  // Only the offline sightline pass can add scenery. Never promote these
  // footprints to destinations, portal plans, parking lots or route edges.
  if (skyline) {
    const active = new Set(data.buildings.map((b) => b.id))
    data.scenery = source
      .concat(skyline.extra)
      .filter((b) => !active.has(b.id) && skyline.profiles[b.id])
      .map(({ id, rings, h, upper, kind, lv }) => ({
        id,
        rings,
        h,
        upper,
        kind,
        lv,
        profile: skyline.profiles[id],
      }))
    data.skylineRoads = skyline.roads.map(([w, p]) => ({ w: Math.min(w, 10.8), p }))
    // Extend the visible street past the end of South parking. These
    // continuations and the tree belt never extend the movement boundary.
    data.skylineRoads.push(
      { w: 8.2, p: [-1675, 957.7, -1683.3, 963.4, -1746.9, 1009.5, -1825, 1048] },
      { w: 8.5, p: [-1741, 1126, -1622, 1119, -1500, 1113, -1407, 1108] },
    )
    data.fringe = data.canopy.filter(
      ([x, z]) =>
        !onCampus(x, z) &&
        edges.at(x, z).some(([a, b, c, d]) => closest(x, z, a, b, c, d)[2] < 110 ** 2),
    )
  }
  data.areas = data.areas.filter(
    (a) => a.k !== 'paving' || onCampus(...centroid(toPts(a.rings[0]))),
  )
  // Retain paths at the edge for smooth joins. Clip their paint at the
  // same boundary used for clicks and motion.
  data.paths = data.paths.filter((p) => {
    for (let i = 0; i < p.p.length; i += 2) {
      const x = p.p[i],
        z = p.p[i + 1]
      if (onCampus(x, z)) return true
      if (i) {
        const a = p.p[i - 2],
          b = p.p[i - 1],
          count = Math.ceil(Math.hypot(x - a, z - b) / 12)
        for (let j = 1; j < count; j++)
          if (onCampus(a + ((x - a) * j) / count, b + ((z - b) * j) / count)) return true
      }
    }
    return false
  })
  data.canopy = data.canopy.filter(([x, z]) => onCampus(x, z))
  const trees = []
  for (let i = 0; i < data.trees.length; i += 2)
    if (onCampus(data.trees[i], data.trees[i + 1])) trees.push(data.trees[i], data.trees[i + 1])
  data.trees = trees
}

// Salem Street Lot, south of University Crossing. The imported drive
// aisles already follow the parking rows. Trace the curb from the local
// MassGIS ortho and leave the gatehouse and pedestrian approaches in place.
export function salemLot(data) {
  data.areas.push({
    k: 'paving',
    surface: 'parking',
    name: 'Salem Street Lot',
    rings: [
      [
        -483, -124, -439, -146, -424, -152, -410, -149, -399, -145, -382, -137, -373, -131, -371,
        -125, -398, -84, -410, -71, -432, -49, -451, -77, -470, -104,
      ],
    ],
  })
}
