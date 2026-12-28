// Tour 16:00–40:00. Keep the imported junctions as anchors so the ground,
// navigation and the pedestrian and canopy masks all see the same changes.
export const footbridge = [437.9, -264.6, 459, -245.6]
export const eastCrossings = [
  [138.9, -447.7, 159.8, -433.6],
  [148.2, -463.4, 137.2, -445],
  [116.8, -368.9, 98.4, -381],
  [114.6, -365.4, 105.2, -350.7],
  [83.5, -354.9, 100.8, -343.6],
  [-79.2, -446.1, -76.3, -432.9],
  [240.1, -385.2, 242.7, -398.8],
  [361.3, -319.4, 350.4, -302.8],
]
export function eastWalks({ paths, areas, canopy, trees }) {
  const walk = (w, ...p) => paths.push({ k: 'path', w, p })
  const court = (...p) => areas.push({ k: 'paving', surface: 'court', rings: [p] })
  // Keep the face of the East marker visible from both approaches.
  // Shift individual imported trunks out of the paved lanes and doors.
  const verge = new Map([
    ['124.1,-450.4', [117.5, -449.5]],
    ['183.4,-391', [181.7, -386.9]],
    ['404.5,-289.5', [405.6, -291.3]],
    ['408.4,-286.8', [409.6, -288.8]],
    ['353.8,-307.8', [353.1, -306.7]],
    ['316.1,-334.6', [314.2, -331.7]],
    ['312.3,-336.5', [310.7, -334]],
    ['308,-339.4', [306.3, -336.8]],
    ['301.9,-341.6', [301, -340.2]],
    ['-111.7,-480.3', [-111.4, -478.5]],
    ['-124.8,-481.7', [-125.7, -479.3]],
    ['-43.5,-505.9', [-41.5, -504.7]],
    ['-50.2,-496.7', [-48.7, -495.4]],
  ])
  for (let i = 0; i < trees.length; i += 2) {
    const pt = verge.get(trees[i] + ',' + trees[i + 1])
    if (pt) trees.splice(i, 2, ...pt)
  }
  const widths = new Map([
    ['105.2,-461.1', 4.1],
    ['29.7,-421.9', 3.8],
    ['139.2,-443.7', 3.3],
    ['-23.4,-425.9', 3.45],
    ['-9.3,-423.2', 3],
    ['-150.5,-460.2', 3.9],
    ['-72.3,-447.4', 3.55],
    ['-181.2,-467.2', 3.2],
    ['67.4,-475.8', 3.1],
    ['127.3,-385.4', 3.5],
    ['149.4,-405.3', 3.55],
    ['138.3,-402.3', 3.1],
    ['101.6,-345.1', 5.4],
    ['103.7,-342.9', 5.4],
    ['108.1,-338.5', 3.9],
    ['227.9,-413.8', 3.4],
    ['459,-245.6', 3.6],
    ['430.6,-270.5', 3.6],
    ['464.7,-223.6', 3.9],
    ['465.3,-238.2', 3.4],
  ])
  const crossings = new Set([
    '138.9,-447.7',
    '144.1,-444.3',
    '155.4,-436.5',
    '148.2,-463.4',
    '142.1,-452.6',
    '116.8,-368.9',
    '111.1,-372.7',
    '102.6,-378.2',
    '114.6,-365.4',
    '83.5,-354.9',
    '-79.2,-446.1',
  ])
  for (const a of paths) {
    const key = a.p.slice(0, 2).join()
    if (a.k === 'road') {
      if (
        [
          '-32.3,-448.7',
          '126.1,-401.9',
          '100.4,-363.3',
          '156.8,-449.7',
          '292.5,-353.8',
          '218.8,-410.6',
          '420.5,-270.2',
          '242.2,-277.9',
        ].includes(key)
      )
        a.paintWidth = 10.8
      continue
    }
    if (widths.has(key)) a.w = widths.get(key)
    if (crossings.has(key)) a.crossing = true
    if (['-65.4,-448.6', '23.3,-488.4', '464.7,-223.6', '465.3,-238.2'].includes(key)) {
      a.surface = 'brick'
      a.w = 3.9
    }
    if (key === '153.8,-413.6') {
      // Stay south of the long north wing on the way to the lobby.
      a.p = [153.8, -413.6, 156.6, -411.9, 160.4, -409.6, 172.7, -401, 183.6, -393.6, 194.3, -386.6]
      a.w = 3.4
    }
  }
  for (const p of eastCrossings.slice(-2)) paths.push({ k: 'path', p, w: 2.8, crossing: true })
  // Continue the rear walk around the service yard to the Hall St crossing.
  walk(3, 217.8, -364.7, 229.1, -364.1)
  // Rec lawn, the short turn onto the rotary and both shelter pads.
  walk(3.6, 137.2, -445, 128, -444.9, 118, -443.8, 108, -441.4, 99, -438.7, 89, -435.6)
  walk(3.2, 75.9, -414.6, 76.6, -416.8, 79, -420)
  walk(3.3, 12.4, -427.5, 12.7, -428.9, 18.5, -426.3, 29.7, -421.9)
  court(8.6, -428.4, 10.4, -433.6, 18.1, -430.7, 16.3, -425.8)
  court(130.4, -392.4, 135.1, -399.7, 139.7, -396.7, 135, -389.4)
  walk(3.4, 138.3, -402.3, 132.8, -395.6, 130.4, -390.3)
  // Leitch forecourt, Donahue lawn, garage approach and the Suites plaza.
  court(-158.2, -459.1, -156.7, -461.5, -151, -457.7, -152.9, -455.6)
  court(-156.2, -463.9, -153.7, -468, -141.8, -460.4, -144.5, -455.9)
  court(-103, -522.4, -87.7, -525.5, -86.3, -518, -101.4, -514.8)
  walk(3.4, -87.5, -448.2, -79.2, -446.1)
  walk(3.3, -55.3, -432.1, -76.3, -432.9)
  walk(3.2, 29.9, -489.5, 32, -488.7)
  court(
    155.4,
    -411.5,
    160.2,
    -415.1,
    198.7,
    -390.5,
    196.6,
    -382.9,
    188.5,
    -382.4,
    168,
    -394.1,
    152.5,
    -402.3,
  )
  court(151.3, -416.1, 159.7, -429.9, 165.1, -427.1, 159, -412)
  canopy.push(
    [108, -450, 11],
    [100, -443.8, 14],
    [91, -448, 11],
    [85.4, -437.6, 13],
    [78, -426, 11],
    [66, -425.4, 9],
    [49, -417, 10],
    [25, -431, 11],
    [-16, -426, 13],
    [-100, -445.5, 13],
    [-132, -442.3, 10],
    [-124, -458.2, 8],
    [-109, -480, 9],
    [147, -387, 7],
    [156, -382, 7],
    [174, -382, 6],
    [161, -340, 7],
    [183, -326, 8],
    [330, -336, 7],
    [351, -323, 8],
    [402, -296, 10],
    [435, -261, 12],
    [463, -248, 14],
    [469, -233, 12],
    [456, -222, 13],
    [446, -208, 12],
  )
}

// Six treads followed by a landing. Blend the top into the rising grade.
// Use this function both for the geometry and the player's contact height.
export function fieldFloor(x, z, heightAt) {
  const ground = heightAt(x, z)
  if (x < 99 || x > 111 || z < -348 || z > -335) return ground
  const u = (x - 101.6) * 0.7234 - (z + 345.1) * 0.6904,
    d = (x - 101.6) * 0.6904 + (z + 345.1) * 0.7234
  if (d < 0 || d > 9 || Math.abs(u) > 2.7) return ground
  const rise = 0.14 * Math.min(6, 1 + Math.floor(d / 0.5))
  const y = heightAt(101.6, -345.1) + rise
  return ground + Math.max(0, y - ground) * Math.min(1, (9 - d) / 5.99)
}
