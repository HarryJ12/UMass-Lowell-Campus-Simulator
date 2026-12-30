import { yieldIfBusy } from './startup.js'
import { paintFields } from './cushing.js'
// One north-up, square canvas for both maps. The atlas includes Lowell as
// context. Only the much smaller campus selection enters the 3D scene.
export const extent = { x0: -1740, z0: -1490, size: 2980 }

export async function buildAtlas({ paths, areas, buildings }) {
  const town = document.createElement('canvas')
  town.width = town.height = 2048
  const g = town.getContext('2d'),
    s = town.width / extent.size
  g.fillStyle = '#cbd8bd'
  g.fillRect(0, 0, town.width, town.height)
  g.save()
  g.scale(s, s)
  g.translate(-extent.x0, -extent.z0)
  g.lineCap = g.lineJoin = 'round'
  function trace(p) {
    g.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
  }
  function polygon({ rings }) {
    g.beginPath()
    for (const ring of rings) {
      trace(ring)
      g.closePath()
    }
    g.fill('evenodd')
  }
  for (const [k, color] of Object.entries({
    grass: '#b4d39c',
    park: '#a3ca91',
    wood: '#89b589',
    pitch: '#88c48b',
    paving: '#b3b8b4',
    water: '#4499b9',
  })) {
    g.fillStyle = color
    for (const a of areas) if (a.k === k) polygon(a)
  }
  await yieldIfBusy()
  paintFields(g, 0, 0, 1)
  // Draw casings first so streets join without seams at intersections.
  for (const [road, color, pad] of [
    [true, '#869295', 2],
    [true, '#f9f7ee', 0],
    [false, '#f4e6ce', 0],
  ]) {
    await yieldIfBusy()
    g.strokeStyle = color
    for (const p of paths) {
      if ((p.k === 'road') !== road || p.crossing) continue
      g.lineWidth = (p.paintWidth ?? p.w) + pad
      g.beginPath()
      trace(p.p)
      g.stroke()
    }
  }
  await yieldIfBusy()
  g.fillStyle = '#426f91'
  for (const a of areas) if (a.basketball) polygon(a)
  g.fillStyle = '#adb5b0'
  g.strokeStyle = '#939f9d'
  g.lineWidth = 0.8
  for (const b of buildings) {
    if (b.id === 'w107278769') continue // Keep the driveway visible beneath the elevated walkway.
    polygon(b)
    g.stroke()
  }
  g.restore()
  return town
}
