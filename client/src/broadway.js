// South field, facing the shuttle loop. Main walls follow OSM way
// 214339594. Roof, shed, wires and finishes estimated from the street view.
export const fieldBuildings = [
  [-1492.1, 796.65, 0.922, 29.8, 16.9, 4.45, 3.45],
  [-1494.3, 811.9, 2.493, 29.4, 8.1, 3.65, 2.25],
  [-1504.25, 824.95, 2.493, 11.25, 7.45, 3.75, 2.05],
  [-1458.7, 818.9, -0.312, 6.2, 4.4, 3.13, 1.09],
]
export const poles = [
  [-1527, 843.6],
  [-1500, 839.1],
  [-1477.2, 831.9],
  [-1449, 823.1],
  [-1417, 812.8],
  [-1386, 803.1],
  [-1355, 793.6],
]
export function southEdge(data) {
  // Parking apron, house access and loop connectors on the opposite side
  // of Broadway from the shuttle. Keep the softball loop free of cars.
  data.areas.push({
    k: 'paving',
    name: 'Broadway field parking',
    rings: [[-1501.8, 828, -1474.2, 806.7, -1464.5, 821.1, -1495.8, 833.1]],
  })
  const road = (...p) => data.paths.push({ k: 'road', w: 4.5, p })
  road(-1516.1, 852.5, -1512.2, 836.6, -1517.2, 827.6, -1514.6, 815, -1510.4, 804.1, -1502.9, 798.6)
  road(-1484.3, 843.3, -1490.6, 825.2, -1475.1, 815.8)
  data.paths.push(
    { k: 'path', w: 2.5, p: [-1416.9, 691.5, -1421, 666.4] },
    { k: 'path', w: 2.5, p: [-1407.9, 697, -1398, 689, -1386.2, 684.7] },
  )
  data.canopy.push(
    [-1470, 824, 13],
    [-1466, 813.9, 15],
    [-1473.6, 798, 11],
    [-1483, 784, 13],
    [-1492, 773, 11],
    [-1482, 770, 13],
    [-1507, 783, 10],
    [-1516, 808, 12],
    [-1524, 824, 13],
    [-1467.7, 790, 10],
    [-1454, 810, 9],
    [-1473.8, 740, 11],
    [-1480, 750, 10],
  )
  // Mixed riparian canopy along the south bank of the Merrimack.
  for (const [x, z, u, v] of [
    [-1412, 550, -1464, 673],
    [-1464, 673, -1510, 773],
    [-1510, 773, -1570, 840],
    [-1570, 840, -1634, 906],
    [-1634, 906, -1688, 941],
  ]) {
    const n = Math.ceil(Math.hypot(x - u, z - v) / 6)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++) {
        const t = (i + j * 0.4) / n
        data.canopy.push([
          x + t * (u - x) + j * 7 + 2 * Math.cos(i * 4),
          z + t * (v - z) + j * 3,
          12 + 4 * Math.sin(i * 7 + j),
        ])
      }
  }
}

// North side of Bachelder Street, opposite the Wilder metered lot.
// The striped row and aisle stop short of the house on the east end.
export function bachelder(data) {
  const ring = [-1141, 506.2, -1108, 498.9, -1104.5, 516.9, -1137.4, 523.4]
  data.areas.push({ k: 'paving', name: 'Bachelder Street parking', rings: [ring] })
  data.paths.push(
    { k: 'road', w: 5.2, p: [-1130, 525.4, -1133.6, 513.4, -1108.8, 508] },
    { k: 'path', w: 2.1, p: [-1174.2, 527.6, -1137.4, 519.1, -1132.2, 518] },
  )
  const inLot = (x, z) =>
    x >= -1142 && x < -1104 && z >= 498 - 0.22 * (x + 1108) && z < 519 - 0.22 * (x + 1108)
  data.canopy = data.canopy.filter(([x, z]) => !inLot(x, z))
  data.trees = data.trees.filter((_, i, a) => !inLot(a[i & ~1], a[i | 1]))
}
