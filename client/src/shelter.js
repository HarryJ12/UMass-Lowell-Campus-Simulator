import * as T from 'three'
import { pieces } from './rider.js'
import { platforms } from './riverview.js'

// Local +Z opens onto the curb. Map and service boards are generated for
// this simulator, so the destinations agree with the playable routes.
function board(group, x, title, lines, map) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 768
  const g = c.getContext('2d')
  g.fillStyle = '#f6f5ed'
  g.fillRect(0, 0, 512, 768)
  g.fillStyle = '#123b6d'
  g.font = '800 39px Barlow'
  g.fillText(title, 30, 66, 450)
  g.font = '800 20px Barlow'
  g.fillText('UMASS LOWELL   /   CAMPUS SHUTTLE', 32, 107)
  g.lineWidth = 9
  g.lineCap = 'round'
  if (map) {
    g.save()
    g.beginPath()
    g.rect(24, 142, 464, 555)
    g.clip()
    g.fillStyle = '#e0e8e6'
    g.fillRect(24, 142, 464, 555)
    for (let k = 0; k < 17; k++) {
      g.strokeStyle = 'white'
      g.beginPath()
      g.moveTo(10, k * 52 + 80)
      g.lineTo(502, k * 52 - 85)
      g.stroke()
      g.beginPath()
      g.moveTo(k * 52 - 180, 120)
      g.lineTo(k * 52 + 25, 710)
      g.stroke()
    }
    g.strokeStyle = '#76bfd8'
    g.lineWidth = 60
    g.beginPath()
    g.moveTo(8, 553)
    g.bezierCurveTo(173, 357, 337, 248, 540, 432)
    g.stroke()
    for (const l of lines) {
      g.beginPath()
      g.strokeStyle = l.color
      g.lineWidth = 7
      for (const [a, b] of l.path) g.lineTo(334 + a * 0.195, 397 + b * 0.27)
      g.closePath()
      g.stroke()
      for (const s of l.stations) {
        const [a, b] = l.path[s.index]
        g.fillStyle = 'white'
        g.beginPath()
        g.arc(334 + a * 0.195, 397 + b * 0.27, 8, 0, 7)
        g.fill()
        g.stroke()
      }
    }
    g.restore()
  } else {
    let y = 146
    for (const l of lines.filter((l) => l.stations.some((s) => s.station === title))) {
      g.fillStyle = l.color
      g.fillRect(30, y, 452, 66)
      g.fillStyle = 'white'
      g.font = '800 32px Barlow'
      g.fillText(l.name + ' line', 48, y + 45)
      g.fillStyle = '#163755'
      g.font = '650 28px Barlow'
      y += 75
      for (const name of new Set(l.stations.map((s) => s.station)))
        g.fillText('•   ' + name, 45, (y += 41))
      y += 35
    }
  }
  g.fillStyle = '#105698'
  g.fillRect(0, 698, 512, 70)
  g.fillStyle = 'white'
  g.font = '800 27px Barlow'
  g.fillText(map ? 'RIVER HAWK RIDE' : 'SHUTTLE INFORMATION', 29, 744)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(0.93, 1.4), new T.MeshBasicMaterial({ map: tex }))
  sign.position.set(x, 1.55, -0.899)
  group.add(sign)
}

export function shelter(scene, heightAt, title, lines, solids) {
  const {
    platform: [a, b],
    face: [dx, dz],
    setback = 1.88,
  } = platforms[title]
  const x = a - dx * setback,
    z = b - dz * setback
  const group = new T.Group(),
    p = pieces(),
    { box } = p
  group.name = title + ' shelter'
  group.position.set(x, heightAt(x, z), z)
  group.rotation.y = Math.atan2(dx, dz)
  // Use the local frame of the actual glass for swept bike/scooter contact.
  for (const side of [-2.8, 2.8])
    solids?.box(x + side * dz, z - side * dx, group.rotation.y, 0.05, 1)
  solids?.box(x - 0.97 * dx, z - 0.97 * dz, group.rotation.y, 2.84, 0.05)
  solids?.box(x - 0.47 * dx, z - 0.47 * dz, group.rotation.y, 1.73, 0.29)
  const steel = '#212933',
    silver = '#858f94',
    rim = '#414956'
  box('#c7bca9', 0, -0.18, 0, 6.85, 0.41, 3.02)
  for (const u of [-2, -1, 0, 1, 2]) box('#938979', u, 0.027, 0, 0.017, 0.007, 3)
  const glass = new T.MeshBasicMaterial({
    color: '#6fa4ac',
    transparent: true,
    opacity: 0.22,
    side: T.DoubleSide,
    depthWrite: false,
  })
  function pane(u, v, angle, w) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, 2.19), glass)
    mesh.rotation.y = angle
    mesh.position.set(u, 1.335, v)
    group.add(mesh)
  }
  pane(0, -0.965, 0, 5.58)
  for (const s of [-1, 1]) {
    pane(s * 2.8, 0, Math.PI / 2, 1.94)
    for (const y of [0.23, 2.43]) box(steel, s * 2.8, y, 0, 0.074, 0.091, 2)
    for (const u of [-2.8, 2.8, -1.36, 1.36]) {
      if (s === 1 && Math.abs(u) < 2) continue
      box(steel, u, 1.28, s * 0.97, 0.098, 2.57, 0.098)
      box(steel, u, 0.082, s * 0.97, 0.21, 0.11, 0.21)
    }
    box(steel, 2.08 * s, 1.53, -0.93, 1.02, 1.51, 0.05)
    for (const u of [s * 1.4, s * 0.48]) box(steel, u, 0.27, -0.43, 0.07, 0.47, 0.48)
  }
  for (const y of [0.22, 0.84, 2.41]) box(steel, 0, y, -0.97, 5.65, 0.088, 0.083)
  box(steel, 0, 1.24, -0.97, 0.066, 2.18, 0.092)
  for (let i = 0; i < 5; i++) box('#aa7547', 0, 0.526, -0.71 + 0.119 * i, 3.46, 0.083, 0.105)
  for (let i = 0; i < 3; i++) box('#92633e', 0, 0.73 + 0.131 * i, -0.72, 3.46, 0.106, 0.067)
  box(steel, 0, 2.54, 0, 6.21, 0.22, 2.59)
  // Hip roof with standing seams and a narrow ridge cap.
  const roof = new T.BoxGeometry(6.25, 0.43, 2.63),
    verts = roof.attributes.position
  for (let i = 0; i < verts.count; i++)
    if (verts.getY(i) > 0) {
      verts.setX(i, Math.sign(verts.getX(i)) * 1.87)
      verts.setZ(i, Math.sign(verts.getZ(i)) * 0.04)
    }
  roof.computeVertexNormals()
  p.add(roof, silver, 0, 2.856, 0)
  box(rim, 0, 3.08, 0, 3.84, 0.07, 0.14)
  for (const s of [-1, 1]) {
    for (let k = -5; k <= 5; k++)
      p.beam(rim, [k * 0.35, 3.079, 0], [k * 0.35, 2.65, s * 1.32], 0.014)
    for (const r of [-1, 1]) p.beam(rim, [s * 1.87, 3.08, 0], [s * 3.13, 2.65, r * 1.31], 0.026)
  }
  board(group, -2.08, title, lines, true)
  board(group, 2.08, title, lines, false)
  group.add(p.mesh())
  scene.add(group)
  return (u, v) => {
    const lateral = Math.abs((u - x) * dz - (v - z) * dx),
      depth = (u - x) * dx + (v - z) * dz
    return (
      lateral < 3.04 &&
      depth > -1.21 &&
      depth < 1.19 &&
      (lateral > 2.56 || depth < -0.72 || (lateral < 1.94 && depth < 0.016))
    )
  }
}
