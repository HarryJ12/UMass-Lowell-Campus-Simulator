import { railPath, railAt } from './grinds.js'
import * as T from 'three'
import { pieces } from './rider.js'
import { footbridge as bridge, fieldFloor } from './eastWalks.js'
import { closest } from './geom.js'

const black = '#242c34',
  silver = '#919da2',
  pale = '#d5d2c6',
  blue = '#105da8',
  navy = '#113965'

// Local metres along (u) and perpendicular to (d) a line on the map.
function frame(p, x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, d) => [x + u * c - d * s, z + u * s + d * c]
  function pt(u, y, d) {
    const [a, b] = at(u, d)
    return [a, y, b]
  }
  function box(color, u, y, d, w, h, t) {
    p.add(new T.BoxGeometry(w, h, t).rotateY(-angle), color, ...pt(u, y, d))
  }
  return { at, pt, box }
}

function sign(scene, x, y, z, angle, w, h, lines) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = (512 * h) / w
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f5f3eb'
  ctx.fillRect(0, 0, 512, canvas.height)
  ctx.fillStyle = navy
  ctx.fillRect(0, 0, 512, canvas.height * 0.27)
  ctx.textAlign = 'center'
  for (const [text, v, size, color] of lines) {
    ctx.fillStyle = color
    ctx.font = '800 ' + size + 'px Barlow'
    ctx.fillText(text, 256, v * canvas.height, 464)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  m.position.set(x, y, z)
  m.rotation.y = angle
  scene.add(m)
}

function wayfinding(scene, p, height, solids) {
  const x = 124,
    z = -448.7,
    y = height(x, z),
    angle = 1.21
  const { box, pt } = frame(p, x, z, -angle)
  box(pale, 0, y + 2.3, 0, 1.88, 4.78, 0.46)
  box(navy, 0, y + 4.17, 0, 1.93, 1.17, 0.5)
  for (let i = 0; i < 5; i++) box(silver, 0, y + 0.51 + i * 0.67, 0, 1.9, 0.027, 0.48)
  for (const s of [-1, 1]) {
    sign(scene, ...pt(0, y + 2.59, 0.26 * s), angle + (s < 0 ? Math.PI : 0), 1.85, 4.13, [
      ['UMass', 0.126, 140, 'white'],
      ['Lowell', 0.232, 137, 'white'],
      ['EAST', 0.45, 161, navy],
      ['CAMPUS', 0.548, 119, navy],
      ['UNIVERSITY OF', 0.79, 52, blue],
      ['MASSACHUSETTS', 0.844, 52, blue],
      ['LOWELL', 0.916, 69, navy],
    ])
    box(blue, s * 0.968, y + 2.22, 0, 0.07, 4.57, 0.54)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      [u, v] = [1.53 * Math.cos(a), 0.95 * Math.sin(a)]
    p.add(new T.IcosahedronGeometry(0.36, 0), '#497041', ...pt(u, y + 0.24, v))
    p.add(new T.IcosahedronGeometry(0.104, 0), i % 2 ? '#efcf45' : '#c74748', ...pt(u, y + 0.59, v))
  }
  for (const [a, b] of [
    [115, -438.6],
    [140, -398],
    [434, -271.5],
  ]) {
    solids?.post(a, b, 0.21)
    const base = height(a, b)
    p.box(blue, a, base + 1.52, b, 0.37, 3.08, 0.37)
    p.box('#cae3fe', a, base + 3.19, b, 0.32, 0.27, 0.32)
    p.box(navy, a, base + 3.35, b, 0.4, 0.07, 0.4)
    p.box(silver, a, base + 1.37, b, 0.397, 0.46, 0.397)
  }
}

function canal(p, height) {
  const [x, z, a, b] = bridge,
    length = Math.hypot(a - x, b - z)
  const { at, pt, box } = frame(p, x, z, Math.atan2(b - z, a - x))
  for (const d of [-1.76, 1.76]) {
    const point = (u, h) => pt(u, height(...at(u, d)) + h, d)
    for (const u of [0, length]) {
      const y = height(...at(u, d))
      box('#b7ae9d', u, y + 0.51, d, 0.72, 1.47, 0.72)
      box(pale, u, y + 1.27, d, 0.87, 0.18, 0.87)
      box(silver, u, y + 1.4, d, 0.67, 0.11, 0.67)
    }
    for (let i = 0; i < 16; i++) {
      const q = (i * length) / 16,
        r = ((i + 1) * length) / 16
      p.beam(black, point(q, -0.16), point(q, 1.19), 0.055)
      railPath(point(q, 1.18), point(r, 1.18))
      for (const h of [0.12, 1.18]) p.beam(silver, point(q, h), point(r, h), 0.055)
      for (let j = 0; j < 2; j++) {
        const u = q + ((r - q) * j) / 2,
          v = u + (r - q) / 2
        for (const start of [0.14, 1.14])
          p.beam(silver, point(u, start), point(v, 1.28 - start), 0.023)
      }
    }
  }
}

function field(p, height, solids) {
  const { box, pt, at } = frame(p, 101.6, -345.1, Math.atan2(-2.1, 2.2))
  const base = height(101.6, -345.1)
  for (let i = 0; i < 6; i++)
    box(pale, 0, base + 0.14 * (i + 1) - 0.52, i * 0.5 + 0.25, 5.41, 1.04, 0.502)
  // Follow the landing all the way back to the sampled terrain.
  for (let i = 0; i < 12; i++) {
    const d = 3.25 + i * 0.5
    box(pale, 0, fieldFloor(...at(0, d), height) - 0.43, d, 5.4, 0.86, 0.503)
  }
  for (const s of [-1, 1]) {
    box('#c0bdae', s * 2.95, base + 0.42, 2.4, 0.54, 1.64, 5.7)
    box(pale, s * 2.95, base + 1.29, 2.4, 0.64, 0.13, 5.75)
    for (const u of [s * 2.46, s * 1.14]) {
      for (const d of [0, 1.5, 3, 4.3])
        p.beam(silver, pt(u, base, d), pt(u, base + 0.96 + Math.min(3, d) * 0.28, d), 0.044)
      railPath(pt(u, base + 0.96, 0), pt(u, base + 1.8, 3), pt(u, base + 1.8, 4.3))
      for (const h of [0.59, 0.96]) {
        p.beam(silver, pt(u, base + h, 0), pt(u, base + h + 0.84, 3), 0.037)
        p.beam(silver, pt(u, base + h + 0.84, 3), pt(u, base + h + 0.84, 4.3), 0.037)
      }
    }
  }
  const gate = frame(p, 118.5, -327.5, -0.53)
  for (const s of [-1, 1]) {
    const u = s * 2.87,
      y = height(...gate.at(u, 0))
    gate.box('#954c39', u, y + 1.54, 0, 1.1, 3.45, 1.1)
    gate.box(pale, u, y + 3.31, 0, 1.31, 0.24, 1.31)
    gate.box(pale, u, y + 0.18, 0, 1.2, 0.41, 1.2)
    for (let i = 0; i <= 12; i++) gate.box(black, s * 2.24, y + 1.2, i * 0.164, 0.043, 2.42, 0.046)
    for (const h of [0.21, 2.23]) gate.box(black, s * 2.24, y + h, 1, 0.096, 0.095, 2.1)
  }
  const pitch = frame(p, 137.7, -330.1, 0.5743)
  for (const d of [6, 65, 125])
    for (const u of [1, 97]) {
      solids?.post(...pitch.at(u, d), 0.24)
      const y = height(...pitch.at(u, d))
      p.beam(silver, pitch.pt(u, y - 0.3, d), pitch.pt(u, y + 19, d), 0.24, 0.128)
      pitch.box(black, u, y + 19, d, 0.44, 1.49, 4.5)
      for (let i = -2; i <= 2; i++)
        for (const h of [18.66, 19.35]) pitch.box('#fff2d5', u, y + h, d, 0.57, 0.54, 0.69)
    }
  for (const d of [12, 117]) {
    const y = height(...pitch.at(49, d)),
      back = d === 12 ? d - 1.8 : d + 1.8
    for (const u of [45.34, 52.66]) {
      solids?.post(...pitch.at(u, d), 0.07)
      p.beam(pale, pitch.pt(u, y - 0.8, d), pitch.pt(u, y + 2.44, d), 0.067)
      p.beam(pale, pitch.pt(u, y + 2.44, d), pitch.pt(u, y, back), 0.05)
    }
    p.beam(pale, pitch.pt(45.34, y + 2.44, d), pitch.pt(52.66, y + 2.44, d), 0.065)
    for (let i = 0; i <= 24; i++) {
      const u = 45.34 + i * 0.305
      p.beam(pale, pitch.pt(u, y + 2.44, d), pitch.pt(u, y, back), 0.012)
    }
    for (let i = 1; i <= 8; i++) {
      const z = d + ((back - d) * i) / 8,
        h = y + 2.44 * (1 - i / 8)
      p.beam(pale, pitch.pt(45.34, h, z), pitch.pt(52.66, h, z), 0.012)
    }
  }
  // Low wall under the sideline net, parallel to the northern touchline.
  for (let i = 0; i < 33; i++) {
    const u = i * 3 + 1.5,
      y = height(...pitch.at(u, 0))
    pitch.box('#c8c1b2', u, y + 0.22, 0, 3.03, 1.24, 0.35)
    pitch.box(pale, u, y + 0.86, 0, 3.03, 0.11, 0.45)
  }
}

// The triangle between the East marker, the Rec Center and the crossing.
// A catenary-like sag along the ropes and a scoop across the fabric.
export const hammocks = [
  [104, -435.8, 0.47],
  [113, -431.2, 0.65],
]
function hammockRow(p, height, solids) {
  const cloth = ['#1276ac', '#c3384a']
  for (const [i, [x, z, angle]] of hammocks.entries()) {
    const { at, pt, box } = frame(p, x, z, angle)
    const grade = (u) => height(...at(u, 0))
    const y = (grade(-2.45) + grade(2.45)) / 2
    const sheet = (t, v) =>
      pt(t * 1.94, y + 0.53 + t * t * 0.75 + v * v * 0.235 * (1 - t * t), v * (0.61 - 0.52 * t * t))
    for (const u of [-2.45, 2.45]) {
      const g = grade(u)
      box('#916244', u, g + 0.92, 0, 0.17, 2, 0.17)
      box(black, u, g + 1.93, 0, 0.2, 0.08, 0.2)
      box(silver, u, y + 1.58, 0, 0.2, 0.12, 0.2)
      for (const v of [-1, 0, 1]) p.beam(pale, pt(u, y + 1.58, 0), sheet(Math.sign(u), v), 0.018)
      solids?.post(...at(u, 0), 0.14)
    }
    solids?.box(x, z, -angle, 2.35, 0.57)
    for (let j = 0; j < 8; j++) {
      const verts = [],
        v = j / 4 - 1
      for (let k = 0; k < 20; k++) {
        const t = k / 10 - 1,
          a = sheet(t, v),
          b = sheet(t + 0.1, v),
          c = sheet(t, v + 0.25),
          d = sheet(t + 0.1, v + 0.25)
        verts.push(...a, ...c, ...b, ...b, ...c, ...d, ...b, ...c, ...a, ...d, ...c, ...b)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array((verts.length * 2) / 3), 2))
      g.computeVertexNormals()
      p.add(g, j === 1 || j === 6 ? pale : j === 0 || j === 7 ? navy : cloth[i], 0, 0, 0)
    }
  }
}

export function eastFurniture(scene, height, solids) {
  const p = pieces()
  hammockRow(p, height, solids)
  wayfinding(scene, p, height, solids)
  canal(p, height)
  field(p, height, solids)
  const mesh = p.mesh()
  mesh.name = 'East Campus walks'
  scene.add(mesh)
  return (x, z) => {
    if (x > 436 && x < 461 && z > -267 && z < -243) {
      const [u, , d2] = closest(x, z, ...bridge)
      if (d2 > 1.46 ** 2 && d2 < 2.04 ** 2 && u > 437.9 && u < 459) return true
      for (const [a, b] of [
        [437.9, -264.6],
        [459, -245.6],
      ])
        for (const s of [-1, 1]) {
          if (Math.hypot(x - a + s * 1.18, z - b - s * 1.31) < 0.65) return true
        }
    }
    return Math.hypot(x - 124, z + 448.7) < 1.04
  }
}
