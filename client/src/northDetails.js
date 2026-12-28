import { railPath, railAt } from './grinds.js'
import { riversideCorner } from './cornerDetails.js'
import * as T from 'three'
import { banner } from './umlMark.js'
import { olsenCourt } from './olsen.js'
import { pieces } from './rider.js'
import { stairAngle, tongPoint, treads } from './northSteps.js'

const trim = '#bbc6c7',
  steel = '#535d61',
  black = '#232932'
function panel(root, text, x, y, z, w, h, bg, ink) {
  const paper = document.createElement('canvas')
  paper.width = 768
  paper.height = Math.round((768 * h) / w)
  const g = paper.getContext('2d')
  g.fillStyle = bg
  g.fillRect(0, 0, 768, paper.height)
  g.fillStyle = ink
  g.font = '900 ' + Math.floor(paper.height * 0.65) + 'px Barlow'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 384, paper.height * 0.51, 726)
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  sign.position.set(x, y, z)
  root.add(sign)
}
function trailer(scene, height, solids) {
  const p = pieces(),
    green = '#198a39',
    light = '#f1f1de'
  const x = -504.65,
    z = -858.7,
    y = height(x, z),
    yaw = 1.553
  p.box(steel, 0, 0.54, 0, 13.4, 0.3, 2.37)
  p.box(green, 0, 1.97, 0, 13.8, 2.63, 2.49)
  p.box(trim, 0, 3.31, 0, 13.95, 0.12, 2.58)
  p.box(trim, 0, 0.9, 0, 13.84, 0.56, 2.53)
  for (const side of [-1, 1]) {
    for (const u of [-6.6, -3.8, 4.4, 6.6]) p.box(black, u, 0.31, side * 0.96, 0.14, 0.83, 0.14)
    for (let u = -6.6; u < 6.8; u += 0.52)
      p.box('#db372b', u, 0.68, side * 1.274, 0.23, 0.055, 0.03)
    for (const u of [-2, -0.99, 0.02]) {
      const wheel = (color, r, d, t) =>
        p.beam(color, [u, 0.47, side * d], [u, 0.47, side * (d + t)], r)
      wheel('#171d27', 0.48, 1.03, 0.31)
      wheel(trim, 0.33, 1.34, 0.055)
      wheel(steel, 0.115, 1.395, 0.04)
      for (let j = 0; j < 6; j++)
        p.oval(
          black,
          u + 0.21 * Math.cos(j * 1.047),
          0.47 + 0.21 * Math.sin(j * 1.047),
          side * 1.4,
          0.039,
          0.039,
          0.02,
        )
    }
  }
  for (const u of [-4.05, 2.9, 5.9]) {
    p.box('#a9b4b7', u, 3.58, 0, 1.13, 0.48, 0.9)
    for (let j = 0; j < 5; j++) p.box(steel, u, 3.43 + j * 0.069, 0.46, 0.91, 0.029, 0.026)
  }
  p.box('#172e36', -0.6, 2.21, 1.26, 2.42, 1.46, 0.083)
  for (const u of [-1.81, -1, 0.0, 0.61]) p.box(trim, u, 2.21, 1.321, 0.045, 1.51, 0.058)
  for (const h of [1.5, 2.19, 2.94]) p.box(trim, -0.6, h, 1.33, 2.49, 0.05, 0.08)
  p.box(trim, -0.6, 1.47, 1.48, 2.55, 0.085, 0.54)
  p.add(new T.BoxGeometry(2.77, 0.087, 1.02).rotateX(0.16), green, -0.6, 2.94, 1.74)
  for (const u of [-2.54, 1.37, 2.57, 6.25]) {
    p.box(light, u, 2.23, 1.27, 1.12, 1.48, 0.049)
    for (let j = 0; j < 4; j++) {
      p.box(steel, u, 2.8 - j * 0.335, 1.299, 0.85, 0.039, 0.013)
      for (let k = -1; k <= 1; k++)
        p.oval(
          ['#c8853b', '#975331', '#689e4e'][k + 1],
          u + k * 0.29,
          2.64 - j * 0.335,
          1.301,
          0.108,
          0.09,
          0.017,
        )
    }
  }
  for (let j = 0; j < 20; j++)
    p.oval('#fff3b9', -6.64 + j * 0.69, 3.215, 1.291, 0.039, 0.036, 0.044)
  p.box(steel, -0.6, 0.095, 1.75, 1.2, 0.25, 0.61)
  p.box(green, 4.5, 0.73, 1.59, 1.36, 1.55, 0.82)
  p.box(black, 4.5, 1.26, 2.012, 1.2, 0.34, 0.025)
  const root = p.mesh()
  root.name = 'Yassa Grill'
  root.position.set(x, y, z)
  root.rotation.y = yaw
  panel(root, 'Yassa Grill', -4.95, 2.32, 1.269, 3.25, 1.17, '#147337', '#f9ffda')
  panel(root, 'ORDER HERE', -0.6, 1.24, 1.294, 1.55, 0.31, '#142844', '#ffffff')
  solids?.box(x, z, yaw, 6.94, 1.34)
  for (const u of [-0.6, 4.5]) solids?.box(x + 1.64, z - u, yaw, 1, 0.43)
  scene.add(root)
}
function tongSign(scene, height, solids) {
  // Looking uphill, the planting bed on the right is on the negative u side.
  const [x, z] = tongPoint(-5.45, 2.52),
    y = height(x, z),
    yaw = Math.PI - stairAngle
  const p = pieces(),
    face = '#d4d6d0'
  p.box('#a59b8b', 0, -0.1, 0, 3.13, 0.51, 0.53)
  p.box(face, 0, 0.96, 0, 3.02, 1.63, 0.36)
  p.box('#373e43', 0, 1.77, 0, 3.04, 0.052, 0.38)
  p.box('#bcc2bf', 0, 1.86, 0, 3.09, 0.14, 0.42)
  const root = p.mesh()
  root.name = 'Pulichino Tong monument sign'
  root.position.set(x, y, z)
  root.rotation.y = yaw
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 536
  const g = canvas.getContext('2d')
  g.fillStyle = face
  g.fillRect(0, 0, 1024, 536)
  banner(g, 183, 271, '#005baa', face)
  g.fillStyle = '#172c40'
  g.textAlign = 'left'
  g.font = 'bold 101px Georgia, serif'
  g.fillText('Pulichino Tong', 198, 127, 793)
  g.fillText('Business Center', 198, 235, 793)
  g.font = '700 44px Barlow'
  g.fillText('72 University Avenue', 201, 493)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(3, 1.57), new T.MeshBasicMaterial({ map }))
  sign.position.set(0, 0.95, 0.186)
  root.add(sign)
  scene.add(root)
  solids?.box(x, z, yaw, 1.565, 0.265)
}
function stair(scene, height, solids) {
  const p = pieces(),
    w = 7
  for (const { start, end, y } of treads) {
    p.box('#b0aaa2', 0, y - 0.68, (start + end) / 2, w, 1.36, end - start)
    p.box('#e1dbca', 0, y - 0.032, start, w + 0.014, 0.06, 0.055)
    for (const x of [-1.78, 0, 1.78])
      p.box('#938f88', x, y + 0.001, (start + end) / 2, 0.016, 0.004, end - start)
  }
  for (const side of [-1, 1]) {
    const x = side * 3.26
    const profile = [
      [1.68, 6.26],
      [2.1, 6.32],
      [4.85, 7.07],
      [6.8, 7.07],
      [10.1, 7.97],
      [11.2, 7.97],
    ]
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = profile[i - 1],
        [u, v] = profile[i]
      railPath(railAt(tongPoint(x, a), b + 0.96), railAt(tongPoint(x, u), v + 0.96))
      for (const h of [0.53, 0.96]) p.beam(trim, [x, b + h, a], [x, v + h, u], 0.037)
      const n = Math.ceil((u - a) / 1.65)
      for (let k = 0; k < n; k++)
        p.beam(
          steel,
          [x, b + ((v - b) * k) / n - 0.24, a + ((u - a) * k) / n],
          [x, b + ((v - b) * k) / n + 0.96, a + ((u - a) * k) / n],
          0.035,
        )
    }
    p.beam(trim, [x, 7.9, 11.2], [x, 8.93, 11.2], 0.038)
    solids?.box(...tongPoint(x, 6.45), -stairAngle, 0.05, 4.8)
    for (let j = side < 0 ? 2 : 0; j < 9; j++) {
      const u = side * (4.25 + 0.44 * Math.sin(j * 4)),
        d = 2.05 + j * 1.31,
        h = height(...tongPoint(u, d))
      p.oval(j % 2 ? '#48733e' : '#325637', u, h + 0.29, d, 0.64, 0.51, 0.63)
      for (let k = -1; k < 2; k++)
        p.beam(
          '#b0a466',
          [u + side * 0.68, h - 0.1, d],
          [u + side * 0.9, h + 0.43, d + k * 0.23],
          0.093,
          0.012,
        )
    }
  }
  const root = p.mesh()
  root.position.set(-582.5, 0, -544.1)
  root.rotation.y = -stairAngle
  root.name = 'Pulichino Tong plaza stair'
  scene.add(root)
}
function rack(scene, height, solids) {
  // Keep the loop nearest the junction, then follow the main walk
  // into the quad until the diagonal walk cuts across the lawn.
  const p = pieces(),
    yaw = Math.PI / 2 - 0.777
  const x = -483.71,
    z = -537.91
  for (let i = 0; i <= 10; i++) {
    const u = i * 0.89,
      a = x + Math.cos(yaw) * u,
      b = z - Math.sin(yaw) * u,
      y = height(a, b)
    for (const v of [-0.344, 0.344]) {
      p.beam(steel, [u, y - 0.13, v], [u, y + 0.58, v], 0.037)
      p.box(trim, u, y + 0.027, v, 0.16, 0.06, 0.18)
    }
    p.add(
      new T.TorusGeometry(0.344, 0.037, 6, 14, Math.PI).rotateY(Math.PI / 2),
      steel,
      u,
      y + 0.58,
      0,
    )
    solids?.box(a, b, yaw, 0.055, 0.39)
  }
  const mesh = p.mesh()
  mesh.name = 'Southwick quad bike rack'
  mesh.position.set(x, 0, z)
  mesh.rotation.y = yaw
  scene.add(mesh)
}
export function northDetails(scene, height, solids) {
  riversideCorner(scene, height, solids)
  olsenCourt(scene, height, solids)
  tongSign(scene, height, solids)
  trailer(scene, height, solids)
  stair(scene, height, solids)
  rack(scene, height, solids)
}
