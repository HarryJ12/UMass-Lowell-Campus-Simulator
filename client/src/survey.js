import { lydonApproach } from './lydonWalk.js'
import { garageSurvey } from './southGarage.js'
import { olsenSurvey } from './olsenWalk.js'
import { villageSurvey } from './villageWalk.js'
import { northPaths } from './northSteps.js'
import { cushing } from './cushing.js'
import { southEdge, bachelder } from './broadway.js'
import { connectWalks } from './walkways.js'
import { prepareCourts } from './courts.js'
import { pawtucketSurvey, schoolSurvey } from './bridgeDecks.js'
import { howeSurvey } from './howe.js'
import { eastWalks } from './eastWalks.js'
import { extendCampus, west } from './riverview.js'
import { southWalks } from './southWalks.js'
export function expandRelief(buffer) {
  const bytes = new Uint8Array(buffer),
    n = 481 * 481 * 2
  if (bytes.length !== n * 2) throw Error('Incomplete elevation data')
  const grid = new Int16Array(n)
  for (let i = 0; i < n; i++)
    grid[i] = (bytes[i] | (bytes[n + i] << 8)) + (i % 481 ? grid[i - 1] : 0)
  return grid.buffer
}
export function applySurvey(data, survey, raster) {
  const n = 481,
    elevations = new Int16Array(raster)
  if (elevations.length !== 2 * n * n) throw Error('Incomplete terrain. Refresh to retry.')
  const { x0, z0 } = data.terrain
  const grid = { x0, z0, nx: n, nz: n, dx: (-2 * x0) / (n - 1), dz: (-2 * z0) / (n - 1) }
  const heights = (start) => {
    const result = new Float32Array(n * n)
    for (let i = 0; i < result.length; i++) result[i] = elevations[start + i] * 0.01
    return result
  }
  data.terrain = { ...grid, h: heights(0) }
  southWalks(data)
  // Shade trees visible between the two doors and along Health and Social
  // Sciences (9:03 and 11:42). The standard mask rejects trees on paving.
  data.canopy = [
    ...survey.trees,
    [-1220.2, 623.7, 14],
    [-1213.5, 633.9, 11.8],
    [-1197, 668, 8.7],
    [-1194, 680.9, 8.9],
    [-1191.9, 688, 9.2],
    [-1189.3, 696.2, 9.7],
    [-1202, 716.9, 10.7],
    [-1212.1, 776.6, 12],
    [-1167.4, 767.9, 11.8],
    [-1247, 607, 10.3],
    [-1242, 631.7, 11.4],
    [-1234.7, 622, 13.1],
  ]
  for (const b of data.buildings) {
    // The convenience store's single-storey display wall continues
    // past the apartment footprint, then steps back to the party wall.
    if (b.id === 'w214333508')
      b.rings[0] = [
        -657.8, -599.5, -649.1, -608.5, -643.35, -603.7, -644.85, -602.25, -645.6, -603, -653.7,
        -595.9,
      ]
    const roof = survey.roofs[b.id]
    b.upper = survey.upper[b.id]
    if (b.id === 'w1133577799') b.name = 'Lowell Campus Computers'
    if (b.id === 'w722761161') {
      b.name = 'Edward A. LeLacheur Park'
      b.h = 12
    }
    if (roof && !/^(w34088795|w107095652|w722075198|r21916555)/.test(b.id)) b.h = roof[0]
  }
  extendCampus(data)
  eastWalks(data)
  villageSurvey(data)
  prepareCourts(data)
  howeSurvey(data)
  pawtucketSurvey(data)
  schoolSurvey(data.terrain)
  connectWalks(data)
  // The café stairs have physical treads and a short level apron.
  data.paths = data.paths.filter(
    (a) => !(a.k === 'steps' && a.p[0] === -408.1 && a.p[1] === -195.4),
  )
  data.areas.push({
    k: 'paving',
    surface: 'court',
    name: 'Meehan entrance plaza',
    rings: [[-392.2, -196.6, -382.1, -207.6, -374.3, -207.5, -367.8, -199.2, -378.2, -186.1]],
  })
  southEdge(data)
  bachelder(data)
  cushing(data)
  northPaths(data)
  olsenSurvey(data)
  garageSurvey(data)
  lydonApproach(data)
  data.terrain = west(data.terrain)
  // The source water surface sits 40 cm above the canal deck. Lower the
  // reach locally, tapering at each end to meet the surrounding water grid.
  const water = heights(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + i * grid.dx - 448,
        z = z0 + j * grid.dz + 255
      if (Math.abs(x) > 84 || Math.abs(z) > 84) continue
      const mix = Math.max(
        0,
        Math.min(
          1,
          (68 - Math.abs(0.67 * x + 0.74 * z)) / 26,
          (67 - Math.abs(0.74 * x - 0.67 * z)) / 28,
        ),
      )
      water[j * n + i] -= mix * 2.65
    }
  return west({ ...grid, h: water })
}
