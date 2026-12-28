import { railPath, railAt } from './grinds.js'
import * as T from 'three'
import { banner } from './umlMark.js'
import { pieces } from './rider.js'
import { angle, olsenAt, slabs, landing, riversideTree } from './olsenWalk.js'

export function olsenCourt(scene, height, solids) {
  const p = pieces(),
    concrete = '#bfbab0',
    stone = '#948878',
    trim = '#bac0bf',
    iron = '#303736'
  const ground = (u, v) => height(...olsenAt(u, v))
  const block = (u, v, w, d) => solids?.box(...olsenAt(u, v), -angle, w / 2, d / 2)
  for (const { u, v, w, d, y } of slabs) {
    p.box(concrete, u, y - 0.86, v, w, 1.72, d)
    if (v < 5) p.box('#e3dfd2', u, y - 0.03, v - d / 2, w, 0.055, 0.05)
    if (u > 31.8) p.box('#e3dfd2', u + w / 2, y - 0.03, v, 0.05, 0.055, d)
  }
  // Continuous sloped cheek on the lawn side of the long flight.
  p.add(
    new T.BoxGeometry(0.23, 1.69, 10.15).rotateX(-Math.atan(0.145)),
    stone,
    29.26,
    landing - 1.36,
    0,
  )
  p.add(
    new T.BoxGeometry(0.29, 0.1, 10.2).rotateX(-Math.atan(0.145)),
    concrete,
    29.26,
    landing - 0.49,
    0,
  )
  block(29.26, 0, 0.24, 10.1)
  for (const v of [10.07, 12.43]) {
    const line = [
      [30.8, landing],
      [31.8, landing],
      [35.4, landing - 1.08],
      [35.82, landing - 1.08],
    ]
    railPath(...line.map(([u, y]) => railAt(olsenAt(u, v), y + 0.89)))
    for (const [i, [u, y]] of line.entries()) {
      p.beam(trim, [u, y - 0.34, v], [u, y + 0.89, v], 0.037)
      if (i) p.beam(trim, [line[i - 1][0], line[i - 1][1] + 0.89, v], [u, y + 0.89, v], 0.045)
    }
    block(33.3, v, 5.12, 0.09)
  }
  // Lawn retaining blocks follow the bend in the sidewalk.
  for (let i = 0; i < 22; i++) {
    const v = 13.2 + i,
      u = 35.85 + i * 0.257,
      h = ground(u, v) + 0.41
    for (let j = 0; j < 4; j++)
      p.add(
        new T.BoxGeometry(0.37, 0.233, 1.022).rotateY(0.252),
        j === 3 ? concrete : i % 2 ? stone : '#897d70',
        u,
        h - 0.12 - (3 - j) * 0.24,
        v,
      )
    block(u, v, 0.48, 1.05)
  }
  // Utility cabinet and the bollards at Sarah Ave.
  const pad = ground(31.1, 1.6) + 0.16
  p.box(stone, 31.1, pad - 0.29, 1.6, 1.69, 0.58, 2.6)
  p.box('#43523e', 31.1, pad + 0.52, 1.6, 1.49, 1.04, 2.31)
  p.box('#64725d', 31.1, pad + 1.06, 1.6, 1.56, 0.08, 2.38)
  block(31.1, 1.6, 1.69, 2.6)
  for (let i = 0; i < 3; i++) {
    const u = 30 + i * 1.12,
      v = -0.66,
      y = ground(u, v)
    p.beam('#f3c130', [u, y - 0.14, v], [u, y + 1, v], 0.091)
    p.beam('#b84522', [u, y + 0.8, v], [u, y + 0.84, v], 0.094)
    solids?.post(...olsenAt(u, v), 0.1)
  }
  const crown = (u, y, v, r, h, color, i) =>
    p.add(new T.IcosahedronGeometry(1, 1).rotateY(i).scale(r, h, r), color, u, y, v)
  function tree(u, v, h, color, conifer = false) {
    const y = ground(u, v)
    p.beam('#644731', [u, y - 0.24, v], [u, y + h * 0.78, v], 0.14, 0.079)
    solids?.post(...olsenAt(u, v), 0.16)
    for (let i = 0; i < 7; i++) {
      const r = h * (conifer ? 0.33 - i * 0.04 : 0.19)
      const offset = conifer ? 0 : h * 0.126
      crown(
        u + offset * Math.sin(i * 2.4),
        y + h * (conifer ? 0.27 + 0.105 * i : 0.55 + 0.045 * i),
        v + offset * Math.cos(i * 2.4),
        r,
        h * (conifer ? 0.185 : 0.237),
        i % 2 ? color : new T.Color(color).multiplyScalar(0.78),
        i,
      )
    }
  }
  tree(31.9, 7.1, 5.7, '#64813c')
  tree(33.2, 18.9, 5.6, '#913835')
  tree(35.4, 23.8, 6.7, '#53837a', true)
  for (let j = 0; j < 22; j++) {
    const u = 31.5 + (j % 3) * 1.37,
      v = 15.4 + j * 0.45,
      y = ground(u, v)
    crown(u, y + 0.36, v, 0.8, 0.65, j % 2 ? '#577936' : '#365c33', j)
    for (let i = 0; i < 4; i++)
      crown(
        u + 0.55 * Math.sin(i * 4),
        y + 0.85,
        v + 0.4 * Math.cos(i * 4),
        0.124,
        0.13,
        j % 3 ? '#ef92a2' : '#ffda7f',
        i,
      )
  }
  // The mapped tree already supplies the trunk and canopy. Follow the
  // grade around its base so the low stone edging meets the paving.
  const [tx, tz] = riversideTree
  const local = (x, z) => [
    (x + 561.2) * Math.cos(angle) + (z + 739.3) * Math.sin(angle),
    (z + 739.3) * Math.cos(angle) - (x + 561.2) * Math.sin(angle),
  ]
  const [cu, cv] = local(tx, tz)
  const bed = (r, h) => {
    const g = new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2),
      v = g.attributes.position
    for (let i = 0; i < v.count; i++) v.setY(i, ground(cu + v.getX(i), cv + v.getZ(i)) + h)
    return g
  }
  p.add(bed(1.73, 0.115), '#584437', cu, 0, cv)
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18,
      u = cu + 1.79 * Math.cos(a),
      v = cv + 1.79 * Math.sin(a)
    p.add(
      new T.BoxGeometry(0.17, 0.32, 0.31).rotateY(-a),
      i % 2 ? stone : '#ab9e87',
      u,
      ground(u, v) + 0.045,
      v,
    )
  }
  solids?.post(tx, tz, 1.85)
  // Round stone planter and benches on the paved court.
  const y = ground(32.4, 29)
  p.beam(stone, [32.4, y - 0.28, 29], [32.4, y + 0.44, 29], 1.61)
  p.beam('#594437', [32.4, y + 0.44, 29], [32.4, y + 0.46, 29], 1.5)
  solids?.post(...olsenAt(32.4, 29), 1.61)
  tree(32.4, 29, 3.8, '#73963d')
  for (const side of [-1, 1]) {
    const u = 32.4 + side * 3.66,
      h = ground(u, 29)
    for (const v of [28.28, 29.72]) p.box(iron, u, h + 0.22, v, 0.51, 0.59, 0.081)
    for (let j = 0; j < 4; j++) {
      p.box('#976447', u + side * (j * 0.13 - 0.19), h + 0.47, 29, 0.11, 0.06, 2)
      p.box('#926043', u + side * 0.25, h + 0.61 + 0.103 * j, 29, 0.065, 0.089, 2)
    }
    block(u, 29, 0.58, 2)
  }
  const u = 36.25,
    v = 20.6,
    base = ground(u, v) + 0.09
  p.box(stone, u, base - 0.26, v, 0.47, 0.52, 3.22)
  p.box('#cfD3cd', u, base + 0.72, v, 0.36, 1.44, 3.14)
  p.box(iron, u, base + 1.39, v, 0.37, 0.036, 3.15)
  p.box(trim, u, base + 1.49, v, 0.4, 0.16, 3.18)
  block(u, v, 0.47, 3.22)
  const root = p.mesh()
  root.name = 'Olsen Hall · Riverside court'
  root.position.set(-561.2, 0, -739.3)
  root.rotation.y = -angle
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 448
  const g = canvas.getContext('2d')
  g.fillStyle = '#d1d5d0'
  g.fillRect(0, 0, 1024, 448)
  banner(g, 183, 288, '#005baa', '#d1d5d0')
  g.fillStyle = '#203448'
  g.textAlign = 'left'
  g.font = '700 94px Barlow'
  g.fillText('Olsen Hall', 213, 173)
  g.font = '700 41px Barlow'
  g.fillText('198 Riverside Street', 217, 409)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(3.135, 1.37), new T.MeshBasicMaterial({ map }))
  sign.position.set(u + 0.184, base + 0.69, v)
  sign.rotation.y = Math.PI / 2
  sign.name = 'Olsen Hall monument sign'
  root.add(sign)
  scene.add(root)
}
