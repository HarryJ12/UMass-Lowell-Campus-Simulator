import { onHowe, dx, dz, walk } from './howe.js'
import { northCampus, northStop, frontage } from './north.js'
import { outline, roads, loop, walks } from './riverData.js'

// Platform is the pedestrian position. Lane is where the front-facing
// shuttle pauses. The shelter sits a further 1.8 m back from the curb.
export const platforms = {
  North: northStop,
  East: { lane: [10, -423.3], platform: [12.7, -428.9], face: [-0.36, 0.933] },
  Suites: { lane: [126.1, -401.9], platform: [132.8, -395.6], face: [-0.84, -0.54] },
  South: { lane: [-1174.3, 553.3], platform: [-1184.9, 555.8], face: [0.974, -0.227] },
  'Broadway / Riverview': {
    lane: [-1476.7, 861.3],
    platform: [-1475.5, 865.9],
    face: [-0.317, -0.948],
  },
}
export const approaches = {
  northcorner: [-598.9, -597.7, -2.36, -0.17],
  southsign: [-1135.6, 741.8, 2.65, -0.14],
  recsign: [82.6, -465.8, 1.92, -0.14],
  tongcourt: [-587.5, -505, 0.61, 0.19],
  lydoncourt: [-590.4, -509, -0.283, 0.044],
  bridge: [...onHowe(153, walk), Math.atan2(dx, dz), -0.09],
  northstop: [...frontage(-7.8, 4), -1.64, -0.025],
  olney: [...frontage(7, 16.35), 1.88, 0.18],
  pinanskidrive: [-522, -701.7, -2.305, 0.015],
  pinanski: [-416, -656.25, -0.26, 0.25],
  eaststop: [21, -424, 1, -0.06],
  suitesstop: [138.3, -402.3, 0.46, -0.06],
  eastcampus: [137.2, -445, 1.29, 0.06],
  eastquad: [-90.9, -464.8, 0.074, 0.045],
  hawksnest: [155.5, -431, -2.42, 0.16],
  eastfield: [83.5, -354.9, -2.13, -0.02],
  canalbridge: [430.6, -270.5, -2.27, -0.035],
  riverviewstop: [-1481.6, 868.3, -1.55, -0.04],
  southstop: [-1186.5, 549.8, 3.09, -0.06],
  riverview: [-1473.5, 908, 2.52, 0.065],
}
// Each destination faces away from the threshold after crossing.
export const bridgeEnds = [
  { name: 'South parking', door: [-1526.5, 951.6], arrival: [-1527, 948.3, 0.2, -0.09] },
  { name: 'Riverview Suites', door: [-1522.3, 998], arrival: [-1523, 994.6, 2.94, 0.12] },
]
export const tower = [
  [-1533, 953],
  [-1523.2, 950.9],
  [-1521.1, 960.7],
  [-1530.9, 962.8],
]

// Expand to the southwest without stretching the DEM or moving existing
// buildings. Continue the surveyed grade on the adjoining parking rows.
export function west(t) {
  const cols = 67,
    nx = t.nx + cols,
    h = new Float32Array(t.nz * nx)
  for (let j = 0; j < t.nz; j++) {
    h.fill(t.h[j * t.nx], j * nx, j * nx + cols)
    h.set(t.h.subarray(j * t.nx, (j + 1) * t.nx), j * nx + cols)
  }
  return { ...t, x0: t.x0 - cols * t.dx, h, nx }
}

export function extendCampus(data) {
  northCampus(data)
  data.buildings.push({
    id: 'w371252439',
    name: 'Riverview Suites',
    h: 21,
    rings: [outline, tower.flat()],
  })
  const path = (w, ...p) => data.paths.push({ k: 'path', p, w })
  const road = (p, w) => data.paths.push({ k: 'road', p, w })
  roads.forEach((p, i) => road(p, i < 2 ? 15.2 : 4.5))
  // Smooth the two tight turns but keep the actual OSM stop and both
  // Broadway connections as graph nodes.
  const lane = loop
    .slice(0, 4)
    .concat(
      [
        -1490.3, 854.6, -1489, 856.9, -1487.4, 859.1, -1485.5, 860.6, -1483.2, 861.5, -1481.2,
        861.8, -1479, 861.7,
      ],
      loop.slice(10, 12),
      [-1474.5, 860.4, -1472.2, 858.8, -1470.4, 856.8, -1468.8, 854.4],
      loop.slice(16),
    )
  road(lane, 6.7)
  for (const p of walks) path(2.4, ...p)
  path(
    3.6,
    -1499.8,
    855.1,
    -1496,
    863,
    -1492,
    866.5,
    -1487,
    868.5,
    -1481.7,
    869,
    -1475,
    867.6,
    -1469.3,
    865,
    -1464,
    859.2,
    -1460,
    850.7,
    -1457.2,
    841.7,
  )
  path(4.7, -1480, 867.5, -1471.5, 864.6)
  path(4.1, -1187.4, 550, -1184.2, 562.7)
  path(6.2, -1529, 993, -1517, 990)
  // The crossing and marked walk run down the middle of the lot to the
  // enclosed bridge. The far sidewalk on the dorm side stays outside rail land.
  path(2.6, -1479, 868.3, -1480, 875.9, -1467.4, 937, -1514.9, 947.5, -1526.8, 951.4)
  path(2.5, -1606, 1007, -1540, 993.4, -1509, 986.6, -1467, 977.6, -1403, 999)
  path(3, -1471, 1011, -1508, 1019, -1605, 1039)
  data.areas.push({
    k: 'paving',
    name: 'Riverview Suites Lot',
    rings: [[-1607, 1030, -1470, 1002, -1409, 1022, -1414, 1048, -1470, 1031, -1604, 1058]],
  })
  road([-1604.2, 1043.9, -1472.4, 1015.6], 5.4)
  road([-1603, 1051, -1470, 1023, -1415, 1041], 5.4)
  if (data.canopy) {
    // Keep the playing surface free from false canopy detections.
    data.canopy = data.canopy.filter(([x, z]) => Math.hypot(x + 1387, z - 757) > 31)

    for (let x = -1630; x < -1370; x += 10.5) {
      if (Math.abs(x + 1527) < 10) continue
      data.canopy.push([x, 966.8 - (x + 1526) * 0.213, 5.6 + Math.sin(x)])
    }
    for (const [x, z] of [
      [-1481, 853],
      [-1496, 864],
      [-1460, 859],
      [-1490, 869],
      [-1525, 863],
      [-1514, 863],
      [-1459, 837],
      [-1565, 885],
      [-1581, 898],
      [-1596, 911],
      [-1610, 923],
      [-1624, 935],
    ])
      data.canopy.push([x, z, 6.5])
  }
}
