// Imported street widths include the right of way, and for divided roads
// both directions were assigned that width. Use a single carriageway for
// each centreline in the paint, water cutouts, parking and light placement.
export function connectWalks(data) {
  const paths = data.paths
  const walk = (w, ...p) => paths.push({ k: 'path', w, p })
  for (const a of paths) {
    const [x, z] = a.p
    if (a.k !== 'road' || a.howe || a.canal) continue
    if (a.w >= 24.4) a.divided = true
    a.w = a.paintWidth ?? (a.divided ? 7.4 : a.w >= 15 ? 9.2 : a.w)
    if (x === -188.5 && z === -400.5) a.w = 8
    if (x === -362.7 && z === -243.1 && a.p[2] === -372.5) a.w = 14.6
  }
  // Both ends of the Pawtucket deck. Finish the east lawn walk along
  // the land side of the railing, and continue around the canal corner.
  walk(2.5, -223.3, -368.5, -220.7, -367.9, -218.8, -366)
  walk(2.4, -269.9, -332.1, -269.5, -328.1)
  walk(
    2.5,
    -351.3,
    -259.8,
    -353.2,
    -261.9,
    -356.6,
    -260,
    -360,
    -259.5,
    -362.7,
    -259.8,
    -366.93,
    -261.81,
  )
  // Howe through to the riverside walk. The curb continues uphill past
  // the engineering buildings. The old data ended at the crosswalk.
  walk(
    2.7,
    -458.4,
    -430.7,
    -448,
    -441,
    -432,
    -457,
    -415,
    -475,
    -405,
    -486,
    -397,
    -495,
    -388.3,
    -506,
    -381,
    -517,
    -375,
    -529,
    -369.7,
    -541,
    -364.5,
    -555,
    -361,
    -569,
    -358.7,
    -582,
    -357.7,
    -594,
    -356,
    -609,
    -354,
    -623,
    -351,
    -638,
    -347,
    -653,
    -340.8,
    -671,
    -332,
    -690,
    -321,
    -709,
    -294,
    -753,
    -264,
    -802,
  )
  walk(
    2.5,
    -403.9,
    -547.1,
    -397.6,
    -543.4,
    -387.4,
    -547.5,
    -383.1,
    -558.8,
    -380.1,
    -569.3,
    -378,
    -579.7,
    -376.7,
    -590.5,
    -375.7,
    -614.4,
    -373.9,
    -629.1,
    -371.7,
    -640.6,
    -369.6,
    -649.4,
    -366.7,
    -659.5,
    -363.7,
    -668.4,
    -360.2,
    -677.6,
    -355.3,
    -688.7,
    -350.1,
    -698.9,
    -343.8,
    -709.9,
  )
  // Set the inland path back from the northbound lanes.
  const inland = paths.at(-1).p
  for (let i = 4; i < inland.length; i += 2) {
    inland[i] -= 6.2
    inland[i + 1] -= 2
  }
  // East approach to the street next to Leitch.
  walk(2.4, -161.9, -416.9, -163.6, -408.9)
  // A continuous curb around the outer edge of Olney's former turnout.
  walk(2.7, -424.89, -819.45, -416.6, -817.6, -412.4, -805.6)
  // South. The west end of Pawtucket St was missing from the base tile.
  paths.push({
    k: 'road',
    w: 8.2,
    p: [
      -1545.1, 843.9, -1554, 857, -1565.6, 872, -1571.5, 878.6, -1574.8, 882.3, -1585.9, 894.1,
      -1597.6, 904.1, -1613.6, 915.9, -1636.6, 931.1, -1683.3, 963.4, -1746.9, 1009.5,
    ],
  })
  walk(2.4, -1559.5, 853.2, -1554, 857, -1548, 861.1)
  walk(
    2.5,
    -1531.1,
    834.8,
    -1526.3,
    829.6,
    -1519.3,
    824.3,
    -1517.2,
    827.6,
    -1512.2,
    836.6,
    -1509.6,
    844.6,
  )
  walk(2.5, -1450.7, 814.6, -1450.2, 826)
  walk(2.5, -1486.4, 837.3, -1484.3, 843.3, -1481.6, 851.1)
  walk(2.5, -1544.2, 828.3, -1538.3, 831.5, -1531.1, 834.8)
  walk(2.6, -1548, 861.1, -1563.7, 878, -1580, 896.5, -1596.2, 910.6, -1610.7, 920.9, -1636, 938)
  // Keep the short ramp off the grass and on the curb at the crossing.
  const corner = paths.find((a) => a.p[0] === -1519.3 && a.p[1] === 824.3)
  if (corner) corner.p.splice(0, 6)
}
