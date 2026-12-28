import * as T from 'three'
import { cornerPoint as at } from './riversideCorner.js'
import { pieces } from './rider.js'
import { rng } from './geom.js'

export function riversideCorner(scene, height, solids) {
  const p = pieces(),
    random = rng(864),
    black = '#252a30',
    grey = '#9b9c95',
    red = '#b52f24'
  const ground = (u, d) => height(...at(u, d))
  function pole(u, d, h, r, c = black) {
    const [x, z] = at(u, d),
      y = height(x, z)
    p.beam(c, [x, y - 0.19, z], [x, y + h, z], r, r * 0.82)
    p.beam(c, [x, y - 0.15, z], [x, y + 0.36, z], r * 1.84, r * 1.38)
    solids?.post(x, z, r * 1.6)
    return [x, y, z]
  }
  function box(u, d, h, w, t, b, c) {
    const [x, z] = at(u, d)
    p.add(new T.BoxGeometry(w, t, b).rotateY(-Math.PI / 4), c, x, ground(u, d) + h, z)
  }
  function curb(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.55)
    const v = (i) => {
      const [x, z] = at(a[0] + (i * (b[0] - a[0])) / n, a[1] + (i * (b[1] - a[1])) / n)
      return new T.Vector3(x, height(x, z) - 0.046, z)
    }
    for (let j = 0; j < n; j++) {
      const A = v(j),
        B = v(j + 1),
        axis = B.clone().sub(A),
        mid = A.lerp(B, 0.5)
      const bar = new T.BoxGeometry(0.16, 0.34, axis.length() + 0.02)
        .rotateX(-Math.asin(axis.y / axis.length()))
        .rotateY(Math.atan2(axis.x, axis.z))
      p.add(bar, '#b8aa96', ...mid.toArray())
    }
  }
  const border = [
    [10.11, 15.1],
    [10.11, 11.1],
    [12.1, 9.97],
    [29.2, 10.22],
    [30.61, 11.8],
  ]
  for (let j = 1; j < border.length; j++) curb(border[j - 1], border[j])
  // Low, mixed beds leave the concrete approaches visible beyond the signal.
  function shrub(u, d, r, h, flower = false) {
    const [x, z] = at(u, d),
      y = height(x, z)
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4
      const g = new T.IcosahedronGeometry(1, 0).scale(
        0.62 * r,
        h * (0.43 + 0.22 * random()),
        0.62 * r,
      )
      p.add(
        g,
        ['#46652f', '#77913b', '#517630', '#8ca54b', '#5e802f'][j],
        x + 0.43 * r * Math.cos(a),
        y + 0.39 * h,
        z + 0.43 * r * Math.sin(a),
      )
      if (flower)
        p.add(
          new T.IcosahedronGeometry(0.067, 0),
          j % 3 ? '#eee3ce' : '#9a83d5',
          x + 0.45 * r * Math.cos(a),
          y + 0.91 * h,
          z + 0.45 * r * Math.sin(a),
        )
    }
  }
  for (let i = 0; i < 33; i++)
    shrub(
      11.3 + random() * 3.87,
      10.5 + random() * 1.65,
      0.18 + 0.15 * random(),
      0.17 + 0.14 * random(),
      true,
    )
  for (let i = 0; i < 29; i++)
    shrub(
      10.21 + random() * 5,
      23.7 + random() * 2.85,
      0.26 + random() * 0.45,
      0.34 + random() * 0.42,
      i % 3 === 1,
    )
  for (let i = 0; i < 8; i++) shrub(11.58 + random() * 1.92, 16.76 + random() * 0.95, 0.34, 0.35)
  for (let i = 0; i < 23; i++)
    shrub(
      26.8 + random() * 4.1,
      24.68 + random() * 4.5,
      0.55 + random() * 0.62,
      0.43 + random() * 0.96,
    )
  const [x, y, z] = pole(12.21, 10.65, 0.81, 0.134, red)
  p.oval(red, x, y + 0.82, z, 0.16, 0.125, 0.16)
  p.beam(red, [x - 0.24, y + 0.59, z], [x + 0.24, y + 0.59, z], 0.082)
  for (const h of [0.25, 0.77]) p.beam('#7f3024', [x, y + h, z], [x, y + h + 0.049, z], 0.167)
  box(14.72, 11.88, 0.62, 0.65, 1.38, 1.01, '#3c5047')
  box(14.72, 11.88, 1.34, 0.72, 0.08, 1.09, '#566457')
  box(14.38, 11.64, 0.74, 0.04, 0.15, 0.042, grey)
  solids?.box(...at(14.72, 11.88), -Math.PI / 4, 0.34, 0.53)
  // Signal, pedestrian head and intersecting street blades.
  pole(6.56, 5.66, 5.44, 0.099)
  pole(7.57, 10.52, 2.53, 0.075)

  box(7.57, 10.52, 2.21, 0.34, 0.5, 0.48, black)
  for (let i = 0; i < 4; i++)
    box(7.386, 10.46 + i * 0.043, 2.264, 0.022, 0.108 - i * 0.007, 0.029, '#ed7334')
  box(7.386, 10.52, 2.15, 0.022, 0.121, 0.18, '#ed7334')
  box(7.57, 10.52, 1.15, 0.21, 0.32, 0.23, grey)
  for (const [u, d] of [
    [27, 10.8],
    [42, 11.02],
  ]) {
    const [x, y, z] = pole(u, d, 4.14, 0.067)
    p.beam(black, [x, y + 4, z], [x, y + 4.22, z], 0.07, 0.22)
    p.oval('#fff2cf', x, y + 4.44, z, 0.217, 0.314, 0.217)
    p.beam(black, [x, y + 4.68, z], [x, y + 4.87, z], 0.27, 0.035)
  }
  const root = p.mesh()
  root.name = 'Riverside Street and University Avenue'
  scene.add(root)
  function sign(u, d, h, w, t, angle, color, lines) {
    const [x, z] = at(u, d)
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round((512 * t) / w)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 512, canvas.height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const [text, y, size, c] of lines) {
      ctx.fillStyle = c
      ctx.font = 'bold ' + size + 'px sans-serif'
      ctx.fillText(text, 256, y * canvas.height, 476)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mesh = new T.Mesh(new T.BoxGeometry(w, t, 0.075), new T.MeshBasicMaterial({ color }))
    for (const turn of [0, Math.PI]) {
      const face = new T.Mesh(new T.PlaneGeometry(w, t), new T.MeshBasicMaterial({ map }))
      face.rotation.y = turn
      face.position.z = 0.039 * Math.cos(turn)
      mesh.add(face)
    }
    mesh.position.set(x, ground(u, d) + h, z)
    mesh.rotation.y = angle
    root.add(mesh)
  }
  sign(6.56, 6.63, 3.53, 1.82, 0.32, (-3 * Math.PI) / 4, '#126047', [
    ['Riverside St', 0.51, 61, '#f7f6ec'],
  ])
  sign(6.56, 6.63, 3.15, 1.82, 0.32, (-3 * Math.PI) / 4, '#126047', [
    ['University Ave', 0.51, 60, '#f7f6ec'],
  ])
  sign(29.1, 12.23, 1.45, 1.03, 3.04, -Math.PI * 0.72, '#deded6', [
    ['UMASS LOWELL', 0.09, 52, '#0759a2'],
    ['North Campus', 0.29, 57, black],
    ['Ball Hall', 0.46, 49, black],
    ['Cumnock Hall', 0.54, 49, black],
    ['Southwick Hall', 0.62, 49, black],
  ])
  solids?.box(...at(29.1, 12.23), -Math.PI * 0.72, 0.52, 0.05)
}
