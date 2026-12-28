import { railPath, railAt } from './grinds.js'
import * as T from 'three'
import { pieces } from './rider.js'
import { millAt, villageAngle, plaza, lower, flights } from './villageWalk.js'

export function villageEntry(scene, solids) {
  const p = pieces(),
    iron = '#252931',
    stone = '#c2b8a8',
    edge = '#e1d9c9'
  // Heights here are relative to the brick plaza.
  const y = lower - plaza
  const block = (u, d, w, h) => solids?.box(...millAt(u, d), -villageAngle, w / 2, h / 2)
  const wall = (u, d, w, t) => {
    p.box(stone, u, -0.77, d, w, 1.75, t)
    p.box(edge, u, 0.125, d, w + 0.04, 0.075, t + 0.04)
    block(u, d, w, t)
  }
  function fence(a, b, d) {
    const n = Math.ceil((b - a) / 1.5)
    for (let j = 0; j <= n * 9; j++) {
      const r = j % 9 ? 0.015 : 0.036
      p.box(iron, a + ((b - a) * j) / (n * 9), 0.72, d, 2 * r, 1.13, 2 * r)
    }
    for (const h of [0.26, 1.27]) p.box(iron, (a + b) / 2, h, d, b - a, 0.059, 0.067)
  }
  // Two flights descend from opposite ends of the mill.
  p.box(stone, 0.4, y - 0.13, 5.15, 6, 0.26, 2.62)
  p.box(stone, 1.65, y - 0.13, 1.91, 3.5, 0.26, 3.9)
  for (const { start, side, a, b } of flights) {
    for (let j = 0; j < 10; j++) {
      const u = start + side * (j + 0.5) * 0.6,
        h = y + 0.15 * Math.min(j + 1, 9)
      p.box(stone, u, h - 0.24, (a + b) / 2, 0.603, 0.48, b - a + 0.025)
      p.box(edge, u - side * 0.275, h - 0.026, (a + b) / 2, 0.056, 0.056, b - a)
    }
    for (const d of [a + 0.15, b - 0.15]) {
      for (const t of [0, 1.2, 2.4, 3.6, 4.8, 5.8]) {
        const h = y + Math.min(t, 4.8) * 0.25
        p.beam(iron, [start + side * t, h, d], [start + side * t, h + 1.05, d], 0.031)
      }
      railPath(
        railAt(millAt(start, d), lower + 1.05),
        railAt(millAt(start + side * 4.8, d), plaza + 0.9),
        railAt(millAt(start + side * 5.8, d), plaza + 0.9),
      )
      for (const h of [0.6, 1.05]) {
        p.beam(iron, [start, h + y, d], [start + side * 4.8, h - 0.15, d], 0.032)
        p.beam(iron, [start + side * 4.8, h - 0.15, d], [start + side * 5.8, h - 0.15, d], 0.032)
      }
      block(start + side * 2.9, d, 5.86, 0.074)
    }
  }
  wall(-2.6, 6.5, 12.1, 0.15)
  fence(-8.65, 3.45, 6.5)
  wall(6.42, 3.9, 6.04, 0.16)
  fence(3.4, 9.44, 3.9)
  wall(3.46, 5.2, 0.16, 2.6)
  for (let j = 0; j <= 16; j++) p.box(iron, 3.46, 0.71, 3.9 + j * 0.1625, 0.04, 1.13, 0.04)
  p.box(iron, 3.46, 1.26, 5.2, 0.068, 0.06, 2.67)
  // Stone base and rail at the foot of the mill's high windows.
  p.box(stone, 4.7, -0.62, 0.012, 9.44, 1.56, 0.19)
  p.box(stone, -4.32, -0.64, 3.84, 8.7, 1.5, 0.14)
  p.box(stone, -0.04, -0.69, 1.93, 0.15, 1.42, 3.88)
  // Two bowed, standing-seam panels share a valley over the arch.
  const curve = (i, t) => [0.03 + 3.86 * t, 2.84 + 1.07 * Math.sin(Math.PI * t), 0.16 + i * 2.53]
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 20; j++) {
      const a = curve(i, j / 20),
        b = curve(i, (j + 1) / 20)
      p.add(
        new T.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.012, 0.11, 2.54).rotateZ(
          Math.atan2(b[1] - a[1], b[0] - a[0]),
        ),
        '#383e43',
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        a[2] + 1.265,
      )
      for (const v of [0, 2.53]) p.beam(iron, [a[0], a[1], a[2] + v], [b[0], b[1], b[2] + v], 0.104)
    }
    p.beam('#73797b', [0.06, 6.4, 0.4 + 2.4 * i], [3.78, 2.98, 0.4 + 2.4 * i], 0.024)
  }
  for (let j = 0; j < 16; j++) {
    const pt = (k) => [
      -3.45 * Math.sin((k * Math.PI) / 32),
      -0.25 + 3.1 * Math.cos((k * Math.PI) / 32),
      5.21,
    ]
    p.beam(iron, pt(j), pt(j + 1), 0.092)
  }
  p.beam(iron, [0.7, 3.42, 2.16], [0.7, 2.4, 2.16], 0.034)
  p.beam(iron, [0.7, 2.4, 2.16], [0.7, 2.16, 2.16], 0.08, 0.3)
  p.oval('#fff5cc', 0.7, 2.15, 2.16, 0.15, 0.1, 0.15)
  // Low planting, slatted bench and end brackets.
  p.box('#564434', 5.58, 0.04, 5.16, 3.92, 0.12, 2.35)
  for (let j = 0; j < 13; j++)
    p.oval(
      j % 2 ? '#51702e' : '#416633',
      4.02 + j * 0.265,
      0.55 + 0.24 * Math.cos(j),
      5.12 + 0.55 * Math.sin(j * 4),
      0.69,
      0.68,
      0.56,
    )
  block(5.58, 5.16, 4.16, 2.37)
  for (const u of [8.04, 8.58]) {
    for (let j = 0; j < 5; j++)
      p.box(
        '#97533c',
        u === 8.04 ? 8.1 + j * 0.103 : 8.04,
        u === 8.04 ? 0.46 : 0.555 + j * 0.101,
        5.2,
        0.091,
        0.083,
        2.1,
      )
    for (const d of [4.33, 6.07])
      p.box(iron, u, u === 8.04 ? 0.5 : 0.23, d, 0.064, u === 8.04 ? 1 : 0.46, 0.069)
  }
  block(8.3, 5.2, 0.68, 2.16)
  const root = p.mesh()
  root.name = 'River Hawk Village stair court'
  root.rotation.y = -villageAngle
  root.position.set(381.4, plaza, -314.8)
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 768
  const g = canvas.getContext('2d')
  g.fillStyle = '#12386a'
  g.fillRect(0, 0, 160, 768)
  g.fillStyle = '#a43832'
  g.fillRect(0, 616, 160, 108)
  g.fillStyle = '#ffffff'
  g.font = '800 39px Barlow'
  g.textAlign = 'center'
  g.fillText('Village', 80, 685, 148)
  g.save()
  g.translate(80, 312)
  g.rotate(Math.PI / 2)
  g.font = '900 103px Barlow'
  g.fillText('RIVER HAWK', 0, 35, 580)
  g.restore()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const flag = new T.Mesh(new T.PlaneGeometry(1.53, 7.35), new T.MeshBasicMaterial({ map }))
  flag.position.set(-1.9, 8.33, 4.04)
  root.add(flag)
  scene.add(root)
}
