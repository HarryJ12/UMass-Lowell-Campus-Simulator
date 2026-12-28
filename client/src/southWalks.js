// South Campus walking tour, especially 8:49–11:42. The source centre lines
// and terrain stay in the import. Apply the plaza and path edits to the live
// copy so ground paint, tree clearance, pedestrians and the map agree.
const norm = Math.hypot(16.6, 26.8),
  nx = -16.6 / norm,
  nz = 26.8 / norm
export function plazaPoint(u, d) {
  return [-1214 + nz * u + nx * d, 603.4 - nx * u + nz * d]
}
const start = 6.8,
  run = 0.64,
  count = 6,
  rise = 0.16,
  level = 7.8,
  half = 7.2
const top = level + count * rise
function local(x, z) {
  const a = x + 1214,
    b = z - 603.4
  return [a * nz - b * nx, a * nx + b * nz]
}
// The elevation raster smooths over the sunken plaza. Regrade the lower
// court and the grass at the head of the flight, leaving the side walk sloped.
function grade({ x0, z0, nx: cols, dx, dz, h }) {
  for (let j = Math.floor((583 - z0) / dz); j <= (632 - z0) / dz; j++) {
    for (let i = Math.floor((-1239 - x0) / dx); i <= (-1194 - x0) / dx; i++) {
      const [u, d] = local(x0 + i * dx, z0 + j * dz)
      const mix = Math.min(1, (15 - Math.abs(u)) / 5, (d + 10) / 6, (25 - d) / 6)
      if (mix <= 0) continue
      const y = level + (top - level) * Math.min(1, Math.max(0, (d - 10) / 7))
      const k = j * cols + i
      h[k] += mix * (y - h[k])
    }
  }
}
export function plazaFloor(x, z, y) {
  if (x < -1236 || x > -1208 || z < 604 || z > 627) return y
  const [u, d] = local(x, z)
  if (Math.abs(u) > half || d < start || d > 20) return y
  return Math.max(y, level + Math.min(count, 1 + Math.floor((d - start) / run)) * rise)
}
export function plazaSteps({ THREE: T, building: b }, add) {
  for (let i = 0; i < count; i++) {
    const d = start + i * run,
      h = level + rise * (i + 1) - b.base
    const span = i === count - 1 ? 20 - d : run
    function box(u, v, depth, w, t, len, c) {
      const [x, z] = plazaPoint(u, depth)
      add(new T.BoxGeometry(w, t, len).rotateY(Math.atan2(nx, nz)).translate(x, v, z), c)
    }
    box(0, h - 0.65, d + span / 2, half * 2, 1.3, span, '#b4aa9e')
    box(0, h - 0.034, d + 0.025, half * 2, 0.068, 0.074, '#dfd6c7')
    for (let j = -3; j <= 3; j++)
      box(j * 1.92, h + 0.002, d + span / 2, 0.026, 0.006, span, '#857f77')
    if (i === count - 1) {
      for (let j = 1; j < 6; j++) box(0, h + 0.002, d + j * 1.8, half * 2, 0.006, 0.028, '#857f77')
    }
  }
}

export function southWalks(data) {
  grade(data.terrain)
  const { paths, areas } = data
  const path = (w, ...p) => paths.push({ k: 'path', w, p })
  const plaza = (...ring) => areas.push({ k: 'paving', surface: 'court', rings: [ring] })
  // Preserve the original junctions. Use coordinate anchors rather than
  // positions in the import, which change when other paths are added.
  const styles = new Map([
    ['-1258.8,576.5', 4.7],
    ['-1214,603.4', 4.15],
    ['-1181.9,568.3', 4.2],
    ['-1238.7,643.1', 3.8],
    ['-1230.6,630.2', 3.7],
    ['-1209.1,645.6', 4.6],
    ['-1204,644.4', 3.65],
    ['-1237.4,663.6', 3.1],
    ['-1235.2,673.8', 3.45],
    ['-1259.6,741.3', 3.4],
    ['-1198.4,732', 3.65],
    ['-1190.3,757.8', 3.85],
    ['-1260.7,545.5', 3.6],
    ['-1192.7,501.5', 3.6],
    ['-1252.3,601.5', 3.45],
    ['-1266,589.5', 3.2],
    ['-1270.5,585.6', 3.1],
    ['-1368.1,619.6', 3.15],
  ])
  for (const a of paths) {
    const key = a.p[0] + ',' + a.p[1]
    if (a.k === 'path' && styles.has(key)) a.w = styles.get(key)
    // The imported road envelopes include the sidewalks here. Keep the
    // centre lines for traffic and expose the pedestrian margins in paint.
    if (a.k === 'road' && key === '-1257.1,772.4') a.paintWidth = 9.4
    if (a.k === 'road' && key === '-1131.7,732.3') a.paintWidth = 10.6
    if (a.k === 'path' && ['-1193.9,746.6', '-1194.4,744.8', '-1190.6,756.8'].includes(key))
      a.crossing = true
    if (a.k === 'path' && key === '-1258.8,576.5') a.p = a.p.slice(0, -2)
    if (a.k === 'path' && key === '-1238.7,643.1') a.p = a.p.slice(0, -2)
    if (a.k === 'path' && key === '-1214,603.4') {
      // Keep the walk outside the linear planter along the glass wall.
      a.p = [-1214, 603.4, -1213.7, 612.8, -1211.6, 624, -1208.5, 636.5, -1206.6, 645, -1204, 644.4]
    }
    if (a.k === 'path' && key === '-1198.8,674.6') {
      a.p = [
        -1198.8, 674.6, -1192.5, 673.2, -1186.9, 671.7, -1183.9, 670.3, -1173.9, 667.55, -1153.5,
        663.2,
      ]
      a.w = 2.94
    }
    if (a.k === 'path' && key === '-1204,644.4') {
      a.p = [-1204, 644.4, -1203.5, 647.5, -1205, 649, -1202, 660, -1198.8, 674.6, -1195.3, 689.4]
    }
  }
  // The blue lobby and sheltered doors share one paved floor. The narrow
  // through path continues under the glazed connector to the library drum.
  plaza(
    -1231.1,
    592.3,
    -1225,
    587.9,
    -1214.6,
    590,
    -1205,
    585.7,
    -1196.2,
    591.9,
    -1201.7,
    603.2,
    -1208.7,
    613.7,
    -1211,
    617.9,
    ...plazaPoint(half, start),
    ...plazaPoint(-half, start),
    -1226.8,
    599.4,
  )
  plaza(
    -1206.3,
    587.9,
    -1200.5,
    581,
    -1190,
    575.3,
    -1186,
    566,
    -1181.9,
    568.3,
    -1180,
    575.8,
    -1187.6,
    575.2,
    -1192,
    580.2,
    -1191,
    585.4,
    -1195.8,
    594.3,
  )
  // Paving wraps beneath the recessed library portico up to its doors.
  plaza(
    -1203,
    582.8,
    -1193.8,
    567.6,
    -1187.1,
    571.4,
    -1189.2,
    579.8,
    -1194.2,
    585.8,
    -1201.2,
    586.1,
  )
  path(4.6, -1196.5, 576, -1189.9, 579.7, -1193.1, 585.4)
  plaza(-1213, 611, -1208.9, 613.6, -1206.95, 621.9, -1210.2, 623.7, -1213.25, 615)
  plaza(
    -1209.9,
    642.6,
    -1202.4,
    640.8,
    -1197.8,
    660,
    -1202.2,
    661.1,
    -1206.6,
    649.5,
    -1210.9,
    649.8,
  )
  plaza(
    -1192.5,
    673.2,
    -1189.1,
    669,
    -1174.3,
    665.7,
    -1173.4,
    669.3,
    -1183.34,
    672.11,
    -1187,
    674.4,
  )
  // Leave the former gazebo site open. Both diagonals share the same node.
  path(3.8, -1214, 603.4, ...plazaPoint(0, start), -1223, 618.9, -1230.6, 630.2)
  path(3.6, -1206.6, 645, -1205, 649)
  // Weed to the cross-campus walk, with a real junction on the west side.
  path(3.2, -1280.9, 676.5, -1274.8, 678)
  path(2.75, -1274, 704.2, -1268.3, 706.4)
  path(2.9, -1301.3, 595.6, -1294.9, 598)
  path(3.2, -1316.2, 549.4, -1315.1, 553.3)
  path(2.8, -1304.1, 523.9, -1303, 528, -1298, 530, -1288, 515, -1277.7, 510)
  // Sheehy stair to the residential walk and the Concordia forecourt.
  path(3.2, -1375.1, 617.6, -1368.7, 617.3)
  path(2.9, -1343.5, 611.8, -1338.1, 605.2, -1326.7, 602.8, -1322.7, 602.8)
  // Broadway sidewalks and the bend toward the Health and Social Sciences
  // entry. The opposite walk continues to the side of the Coburn landing.
  path(3, -1265.3, 767.7, -1260.4, 766.2, -1252.8, 762.5)
  path(2.6, -1299, 710, -1290.6, 708.3)
  // Across the entrance to the service lane west of Coburn.
  path(2.45, -1249, 784.1, -1245, 792, -1235.7, 805.5)
  // The service-side doors connect to the closest walk on their own side
  // of the street. Keep the imported lawn and road outlines intact.
  path(2.45, -1152.4, 812.7, -1147.9, 811.7, -1142.4, 811.9, -1133.4, 813)
  path(2.7, -1334.6, 577.8, -1329.7, 576.4, -1325.8, 594.9, -1322.7, 602.8)
  path(2.75, -1240, 838.5, -1230.8, 835.2, -1226.2, 835.7, -1234.6, 808.8)
  // At Durgin, the path widens into the turning area outside O'Leary.
  plaza(-1268.2, 537, -1261, 538.4, -1254, 537, -1253.1, 548.8, -1261.9, 553, -1266, 549.1)
}
