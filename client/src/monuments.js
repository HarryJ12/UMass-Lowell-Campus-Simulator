import * as T from 'three'
import { banner } from './umlMark.js'
import { pieces } from './rider.js'

// Coburn lawn at Broadway and Wilder, and the tree strip along the
// Recreation Center lawn. Faces turn toward the approaching pedestrian.
export const monuments = [
  { name: 'South Campus', x: -1139.5, z: 748, yaw: 2.53, width: 3.14, h: 1.52, south: true },
  { name: 'Recreation Center', x: 73.6, z: -463.6, yaw: 2.85, width: 2.28, h: 1.31 },
]
function lettering({ south, width, h }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round((1024 * h) / width)
  const g = canvas.getContext('2d')
  const stone = south ? '#bab9ae' : '#d3d6d2',
    ink = '#172941'
  g.fillStyle = stone
  g.fillRect(0, 0, 1024, canvas.height)
  g.save()
  g.translate(40, 48)
  banner(g, 182, 234, '#084d99', stone)
  g.restore()
  g.fillStyle = ink
  g.font = south ? '94px Georgia, serif' : '111px Georgia, serif'
  const lines = south ? ['University of', 'Massachusetts', 'Lowell'] : ['Recreation', 'Center']
  lines.forEach((line, i) =>
    g.fillText(line, 253, (south ? 108 : 203) + i * (south ? 94 : 121), 728),
  )
  if (south) {
    g.fillStyle = '#254b72'
    g.fillRect(0, 382, 215, 40)
    g.fillStyle = ink
    g.font = 'bold 47px Barlow, sans-serif'
    g.fillText('S O U T H   C A M P U S', 254, 421, 720)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.Mesh(new T.PlaneGeometry(width - 0.05, h - 0.04), new T.MeshBasicMaterial({ map }))
}
export function addMonuments(scene, height, solids) {
  for (const spec of monuments) {
    const { x, z, yaw, width: w, h, south, name } = spec,
      p = pieces()
    p.box('#85847e', 0, -0.04, 0, w + 0.08, 0.38, 0.46)
    p.box('#c7c7be', 0, h / 2 + 0.15, 0, w, h, 0.36)
    p.box('#4d5052', 0, h + 0.16, 0, w, 0.035, 0.36)
    p.box('#d3d5ce', 0, h + 0.24, 0, w + 0.05, 0.13, 0.4)
    if (south) {
      p.oval('#534135', 0, -0.015, 0.35, 2.24, 0.09, 0.87)
      for (let j = 0; j < 32; j++) {
        const u = (j - 15.5) * 0.123,
          v = 0.62 + 0.23 * Math.sin(j * 1.81)
        p.oval('#45612a', u, 0.1, v, 0.17, 0.145, 0.16)
        p.oval(['#e45360', '#faf3d7', '#ffb443'][j % 3], u, 0.235, v, 0.08, 0.064, 0.076)
      }
    }
    const root = p.mesh()
    root.name = name + ' monument sign'
    const panel = lettering(spec)
    panel.position.set(0, h / 2 + 0.15, 0.184)
    root.add(panel)
    root.position.set(x, height(x, z), z)
    root.rotation.y = yaw
    solids?.box(x, z, yaw, w / 2 + 0.04, 0.23)
    scene.add(root)
  }
}
