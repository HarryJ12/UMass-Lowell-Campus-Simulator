import { yieldIfBusy } from './startup.js'
import { railPath, railAt } from './grinds.js'
import { banner } from './umlMark.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces } from './rider.js'
import { howe, canal, cornerAt, gateT } from './bridgeDecks.js'

const rail = '#232b33',
  blue = '#326293',
  rim = '#6891b0',
  stone = '#c6bfb0'
const pale = '#dedacf',
  ink = '#122e54',
  white = '#f8faf7'
function boards(scene) {
  // Share one texture and one batch across all copies of a sign design.
  const batches = new Map()
  function place(name, t, y, n, w, h, face, background, lines) {
    if (!batches.has(name)) {
      const canvas = document.createElement('canvas')
      canvas.width = 384
      canvas.height = Math.round((384 * h) / w)
      const c = canvas.getContext('2d')
      c.fillStyle = background
      c.fillRect(0, 0, 384, canvas.height)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      if (typeof lines === 'string') banner(c, canvas.width, canvas.height, lines, background)
      else
        for (const [text, v, size, color] of lines) {
          c.fillStyle = color
          c.font = '800 ' + size + 'px Barlow'
          c.fillText(text, 192, v * canvas.height, 350)
        }
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      batches.set(name, { map, planes: [] })
    }
    batches
      .get(name)
      .planes.push(new T.PlaneGeometry(w, h).rotateY((face * Math.PI) / 2).translate(t, y, n))
  }
  function finish() {
    for (const [name, { planes, map }] of batches) {
      const mesh = new T.Mesh(mergeGeometries(planes), new T.MeshBasicMaterial({ map }))
      mesh.name = name
      addToScene(scene, mesh, howe)
    }
  }
  return { place, finish }
}
function addToScene(scene, mesh, d) {
  // Static visibility batches use world coordinates.
  mesh.geometry.rotateY(-Math.atan2(d.dz, d.dx)).translate(d.x, 0, d.z)
  scene.add(mesh)
}

function structure(p, field, d) {
  const H = (t, n = 0) => field.heightAt(...d.at(t, n))
  const point = (t, n, y) => [t, H(t, n) + y, n]
  function girder(color, t, u, n, y, v, height, width) {
    const a = H(t, n) + y,
      b = H(u, n) + v
    if ((color === rail && y === 1.12) || color === '#52606b')
      railPath(railAt(d.at(t, n), a + height / 2), railAt(d.at(u, n), b + height / 2))
    p.add(
      new T.BoxGeometry(Math.hypot(u - t, b - a) + 0.025, height, width).rotateZ(
        Math.atan2(b - a, u - t),
      ),
      color,
      (u + t) / 2,
      (a + b) / 2,
      n,
    )
  }
  // Concrete sleepers with tapered ends, steel shoes and a continuous
  // low beam. The collision limits use the same endpoints and centres.
  for (const side of [-1, 1]) {
    const n = d.curb * side,
      start = d.setback,
      end = d.length - start
    const count = Math.round((end - start - 2) / 1.85)
    girder(pale, start, start + 1, n, 0.065, 0.2, 0.2, 0.39)
    girder(pale, end - 1, end, n, 0.2, 0.065, 0.2, 0.39)
    for (let i = 0; i < count; i++) {
      const pitch = (end - start - 2) / count,
        t = start + 1 + i * pitch,
        u = t + pitch
      girder(stone, t, u, n, 0.127, 0.127, 0.334, 0.39)
      girder(rail, t, u, n, 0.464, 0.464, 0.097, 0.159)
      girder('#52606b', t, u, n, 0.517, 0.517, 0.018, 0.162)
      p.box(rail, ...point(t + 0.1, n, 0.35), 0.116, 0.19, 0.126)
      p.box('#64696a', ...point(t + 0.1, n, 0.3), 0.223, 0.035, 0.213)
    }
  }
  return { H, point, girder }
}
function pickets(p, H, girder, t, u, n) {
  girder(stone, t, u, n, -0.22, -0.22, 0.66, 0.51)
  for (const y of [0.19, 1.12]) girder(rail, t, u, n, y, y, 0.066, 0.074)
  const count = Math.round((u - t) / 0.138)
  for (let k = 1; k < count; k++) {
    const x = t + ((u - t) * k) / count
    p.box(rail, x, H(x, n) + 0.65, n, 0.024, 0.92, 0.024)
  }
}
function post(p, point, t, n) {
  p.box(rail, ...point(t, n, 0.61), 0.104, 1.2, 0.104)
  p.box(rail, ...point(t, n, 0.14), 0.18, 0.15, 0.18)
  p.box(rail, ...point(t, n, 1.19), 0.143, 0.054, 0.143)
  p.add(new T.SphereGeometry(0.077, 7, 5), rail, ...point(t, n, 1.274))
}

function pawtucket(scene, field, solids) {
  const p = pieces(),
    { H, point, girder } = structure(p, field, canal)
  const { length: L, left, right } = canal,
    mid = (left + right) / 2
  girder('#827f7b', -2, 0, mid, -0.345, -0.345, 0.62, right - left)
  for (let i = 0; i < 20; i++) {
    const t = (i * L) / 20,
      u = ((i + 1) * L) / 20
    girder('#827f7b', t, u, mid, -0.345, -0.345, 0.62, right - left)
    for (const n of [left + 0.2, -1.9, 1.9, right - 0.2]) {
      girder('#455a68', t, u, n, -0.78, -0.78, 0.69, 0.22)
      girder('#5c788c', t, u, n, -1.1, -1.1, 0.106, 0.43)
    }
  }
  for (const n of [left + 0.18, right - 0.18]) {
    const end = L,
      count = Math.round(end / 2.45)
    const stops = Array.from({ length: count + 1 }, (_, i) => (end * i) / count)
    if (n < 0)
      stops.splice(
        0,
        stops.length,
        ...stops.filter((t) => Math.abs(t - gateT) > 1.18),
        gateT - 0.96,
        gateT + 0.96,
      )
    stops.sort((a, b) => a - b)
    for (let i = 0; i < stops.length; i++) {
      const t = stops[i]
      post(p, point, t, n)
      if (i + 1 < stops.length && (n > 0 || t !== gateT - 0.96))
        pickets(p, H, girder, t, stops[i + 1], n)
    }
  }
  const silver = '#79868a'
  const poles = [
    [L + 1, -9.25],
    [L + 23, -10.8],
    [L + 46, -15.6],
  ]
  for (const [i, [t, n]] of poles.entries()) {
    solids?.post(...canal.at(t, n))
    p.beam('#715641', point(t, n, -0.25), point(t, n, 10.75), 0.167, 0.109)
    for (const y of [9.2, 10.2]) p.box('#544437', ...point(t, n, y), 0.16, 0.15, 2.55)
    for (const off of [-1, 0, 1]) {
      p.box(silver, ...point(t, n + off, 10.39), 0.12, 0.25, 0.12)
      if (!i) continue
      const [a, b] = poles[i - 1]
      const wire = (f) => [
        a + (t - a) * f,
        H(a, b) * (1 - f) + H(t, n) * f + 10.46 - 3.7 * f * (1 - f),
        b + (n - b) * f + off,
      ]
      for (let k = 0; k < 8; k++) p.beam(rail, wire(k / 8), wire((k + 1) / 8), 0.017)
    }
  }
  const mesh = p.mesh()
  mesh.name = 'Pawtucket Street canal bridge'
  addToScene(scene, mesh, canal)
}

function corner(p, field, signs, solids) {
  // Looking toward University Crossing, the stone parapet sweeps left
  // into the river walk. Sample the ground at each block on the curve.
  const { length: L, at } = howe
  const pt = (t, n, h) => [t, field.heightAt(...at(t, n)) + h, n]
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * (i + 0.5)) / 28,
      [t, n] = cornerAt(a)
    for (const [color, y, h, w] of [
      [stone, 0.44, 0.93, 0.46],
      [pale, 0.94, 0.107, 0.53],
    ]) {
      p.add(new T.BoxGeometry(0.602, h, w).rotateY(a), color, ...pt(t, n, y))
    }
  }
  // Mast on the verge, facing the traffic approaching the stop bar.
  const t = L + 4,
    n = -12.6,
    y = pt(t, n, 0)[1]
  solids?.post(...at(t, n))
  solids?.post(...at(L + 4, -15), 0.18)
  p.beam(rail, [t, y - 0.16, n], [t, y + 7.32, n], 0.155, 0.085)
  p.beam(rail, [t, y + 6.81, n], [t, y + 6.81, 5.48], 0.119, 0.067)
  for (const offset of [0, 4.36]) {
    p.box(rail, t, y + 6.1, offset, 0.29, 1.51, 0.61)
    for (const [k, color] of ['#78252a', '#876822', '#54cb95'].entries()) {
      p.beam(
        color,
        [t - 0.15, y + 6.54 - k * 0.44, offset],
        [t - 0.19, y + 6.54 - k * 0.44, offset],
        0.153,
      )
      p.box(rail, t - 0.241, y + 6.72 - k * 0.44, offset, 0.21, 0.033, 0.362)
    }
  }
  p.box(rail, t, y + 6.1, -3.42, 0.11, 0.72, 3.85)
  signs.place('Street blade', t - 0.062, y + 6.1, -3.42, 3.8, 0.68, -1, '#12634a', [
    ['Pawtucket St', 0.5, 48, white],
  ])
  p.box(rail, t, y + 6.1, -1.06, 0.09, 1.17, 0.87)
  signs.place('Turn plaque', t - 0.055, y + 6.1, -1.06, 0.85, 1.15, -1, white, [
    ['LEFT', 0.34, 121, rail],
    ['ONLY', 0.68, 112, rail],
  ])
  p.box('#145696', ...pt(L + 4, -15, 1.28), 0.32, 2.6, 0.32)
  p.box('#92dbff', ...pt(L + 4, -15, 2.65), 0.33, 0.18, 0.33)
  for (const [a, b] of [
    [-354, -265],
    [-339, -278],
    [-325, -293],
  ]) {
    solids?.post(a, b, 0.08)
    const t = howe.along(a, b),
      n = howe.across(a, b)
    p.beam(rail, pt(t, n, -0.18), pt(t, n, 4.32), 0.077)
    p.add(new T.BoxGeometry(1.1, 0.106, 1.74).rotateZ(0.35), ink, ...pt(t, n, 4.37))
    p.box(pale, ...pt(t, n, 3.93), 0.59, 0.134, 0.81)
  }
}

export async function howeModel(scene, field, solids) {
  pawtucket(scene, field, solids)
  const p = pieces(),
    { box, beam } = p,
    signs = boards(scene)
  const { length: span, right: edge, at: onHowe } = howe
  const { H, point, girder } = structure(p, field, howe)
  const lamps = [],
    start = 1,
    step = (span - 2) / 60
  for (let i = 0; i <= 60; i++) {
    if (i % 10 === 0) await yieldIfBusy()
    const t = start + i * step,
      u = t + step
    if (i < 60) girder('#797b7e', t, u, 0, -0.44, -0.44, 0.78, edge * 2)
    for (const side of [-1, 1]) {
      const n = side * (edge - 0.24)
      if (i < 60) pickets(p, H, girder, t, u, n)
      if (i % 10) {
        post(p, point, t, n)
        continue
      }
      box(stone, ...point(t, n, 0.62), 0.57, 1.34, 0.56)
      for (const y of [0.09, 0.44, 0.86, 1.3])
        box(y === 1.3 ? pale : '#a59f94', ...point(t, n, y), 0.61, y === 1.3 ? 0.09 : 0.02, 0.59)
      beam(rail, point(t, n, 1.31), point(t, n, 8.42), 0.089, 0.046)
      beam(rail, point(t, n, 8.1), point(t, n - 1.7 * side, 8.46), 0.046)
      box(rail, ...point(t, n - 1.84 * side, 8.42), 0.36, 0.133, 0.83)
      box('#fff6d8', ...point(t, n - 1.84 * side, 8.34), 0.31, 0.04, 0.74)
      const dark = (i / 10) % 2 === 0,
        fg = dark ? white : ink
      for (const h of [3.88, 5.8]) box(rail, ...point(t, n - 0.51 * side, h), 0.044, 0.051, 1.04)
      for (const face of [-1, 1])
        signs.place(
          dark ? 'Blue UML' : 'White UML',
          t + face * 0.01,
          H(t, n) + 4.84,
          n - 0.52 * side,
          0.89,
          1.92,
          face,
          dark ? '#125baa' : white,
          fg,
        )
      lamps.push(onHowe(t, n))
      // The masonry plinth is already behind the solid deck boundary.
      solids?.post(...onHowe(t, n), 0.1)
    }
  }
  corner(p, field, signs, solids)
  signs.finish()
  // Three haunched steel spans and two masonry river piers below the deck.
  const supports = [19, 61, 108, 146]
  for (const t of supports.slice(1, -1)) {
    const y = H(t) - 6.05,
      low = field.level(...onHowe(t)) - 5
    box('#827e77', t, (y + low) / 2, 0, 3.6, y - low, 21.6)
    box(stone, t, y - 0.34, 0, 4.22, 0.76, 22.46)
    for (let k = 1; k < y - low; k++) box('#6b6965', t, y - k, 0, 3.65, 0.048, 21.66)
  }
  for (let k = 1; k < supports.length; k++) {
    const left = supports[k - 1],
      pitch = (supports[k] - left) / 12
    const depth = (i) => -6 + 3.45 * Math.sin((Math.PI * i) / 12)
    for (const n of [-10.64, -4, 4, 10.64]) {
      for (let i = 0; i < 12; i++) {
        const t = left + i * pitch,
          u = t + pitch,
          y = depth(i),
          v = depth(i + 1)
        girder(blue, t, u, n, -0.96, -0.96, 0.61, 0.48)
        girder(rim, t, u, n, y, v, 0.39, 0.54)
        girder(blue, t, u, n, i % 2 ? y : -1, i % 2 ? -1 : v, 0.34, 0.32)
        box(blue, t, H(t) + (y - 1) / 2, n, 0.26, -1 - y, 0.38)
      }
    }
  }
  await yieldIfBusy()
  const model = p.mesh()
  model.name = 'Richard P. Howe Bridge'
  addToScene(scene, model, howe)
  return lamps
}
