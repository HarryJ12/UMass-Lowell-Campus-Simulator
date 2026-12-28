import { libraryKit } from './libraryHelpers.js'
import { car } from '../parking.js'

// OSM wall indices, clockwise. Storefront elevations from the University
// Avenue and Riverside photo set. All distances are in local metres.
export const shops = {
  w107511251: 'coffee',
  w214333508: 'market',
  w214333193: 'cafe',
  w214333488: 'tacos',
  w1133577799: 'repair',
  w214333300: 'tea',
}
const cream = '#f5edd7',
  trim = '#fff9ed',
  ink = '#27313c',
  red = '#92322c'
function shop(context) {
  const { building: b, THREE: T, heightAt } = context
  const { points, wall, slab, add, finish } = libraryKit(context)
  const kind = shops[b.id],
    coffee = kind === 'coffee',
    tacos = kind === 'tacos',
    market = kind === 'market'
  const h = b.h,
    story = 3.43,
    siding = tacos ? '#9caa92' : kind === 'cafe' ? '#c3c3bd' : '#ede0bc'
  const walls = points.map((p, i) => wall(p, points[(i + 1) % points.length]))
  const extras = []
  const facing = coffee
    ? [0, 1, 3, 5, 7, 8, 10]
    : tacos
      ? [9, 2, 4]
      : [kind === 'repair' || kind === 'tea' ? 0 : 1]
  slab(points, -1.7, 0.32, market ? '#843f33' : '#afa394')
  slab(points, 0.32, story, tacos ? siding : market || kind === 'cafe' ? '#843f33' : '#a55c46')
  if (!market) slab(points, story, h, siding)
  slab(points, h, h + 0.11, '#626773')
  for (const [i, w] of walls.entries()) {
    const { box, length: L } = w
    if (market) {
      box(0, h - 0.14, 0.01, L, 0.32, 0.12, '#803e35')
      box(0, h + 0.04, 0.044, L + 0.08, 0.08, 0.15, '#b5b5ae')
      continue
    }
    box(0, story - 0.16, 0.055, L + 0.12, 0.23, 0.17, cream)
    box(0, story + 0.02, 0.09, L + 0.18, 0.085, 0.24, trim)
    box(0, h - 0.18, 0.065, L + 0.16, 0.28, 0.19, cream)
    box(0, h + 0.02, 0.15, L + 0.34, 0.14, 0.34, trim)

    box(-L / 2 + 0.057, (h + story) / 2, 0.035, 0.115, h - story, 0.1, trim)
    if (facing.includes(i)) {
      for (let y = story + 0.16; y < h - 0.34; y += 0.155)
        box(0, y, 0.008, L, 0.018, 0.025, tacos ? '#788571' : '#c2af90')
      if (coffee)
        for (let u = -L / 2 + 0.13; u < L / 2; u += 0.26)
          box(u, h - 0.34, 0.078, 0.095, 0.11, 0.16, cream)
    }
    if (L < 1.2) continue
    const floors = Math.max(2, Math.round((h - story) / 3.15)),
      pitch = (h - story) / floors
    const n = Math.max(1, Math.floor(L / (coffee && L < 3 ? 1.2 : 2.38)))
    for (let j = 0; j < floors; j++) {
      const y = story + pitch * (j + 0.5)
      for (let k = 0; k < n; k++) {
        const u = L * ((k + 0.5) / n - 0.5),
          bay = coffee && (i === 10 || i === 0) && Math.abs(u) < 1.6
        const W = Math.min((L / n) * 0.64, 1.03),
          H = Math.min(1.72, pitch * 0.59)
        if (kind === 'cafe' && i === 1 && k > 0 && k < 3) continue
        if (bay) {
          box(u, y, 0.048, L / n + 0.06, pitch - 0.09, 0.075, '#52463e')
          box(u, y - 0.16, 0.1, 0.96, 2.04, 0.05, red)
        } else {
          box(u, y, 0.056, W + 0.16, H + 0.17, 0.09, trim)
          box(u, y, 0.115, W, H, 0.051, (j + i + k) % 4 ? '#374962' : '#546075')
          box(u, y, 0.15, W, 0.062, 0.06, trim)
          box(u, y - H / 2 - 0.085, 0.14, W + 0.26, 0.1, 0.21, cream)
          box(u, y + H * 0.35, 0.144, W * 0.91, 0.09, 0.012, '#75859a')
        }
      }
      if (coffee && (i === 10 || i === 0)) {
        const width = Math.floor(L / 2.38) % 2 ? 2.9 : 5.05
        box(0, y - pitch * 0.5, 0.57, width, 0.2, 1.17, cream)
        box(0, y - pitch * 0.5 + 0.95, 1.08, width, 0.09, 0.11, trim)
        for (let u = -width / 2; u <= width / 2; u += 0.15)
          box(u, y - pitch * 0.5 + 0.47, 1.08, 0.043, 0.95, 0.049, trim)
        for (const u of [-1, 1]) box(u * (width / 2 - 0.06), y, 0.99, 0.13, pitch, 0.14, trim)
      }
    }
  }
  function panel(w, u, y, d, width, height, draw, blade = false) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round((512 * height) / width)
    const g = canvas.getContext('2d')
    g.scale(512 / width, canvas.height / height)
    const text = (str, x, z, size, color, font = 'bold') => {
      g.font = font + ' ' + size * 100 + 'px Barlow, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = color
      g.save()
      g.translate(x, z)
      g.scale(0.01, 0.01)
      g.fillText(str, 0, 0, width * 96)
      g.restore()
    }
    draw(g, text, width, height)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.3 })
    const [x, z] = w.at(u, d),
      [a, c] = w.at(u, d + 1)
    const geo = new T.PlaneGeometry(width, height)
    for (const side of blade ? [-1, 1] : [0]) {
      const m = new T.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.rotation.y = Math.atan2(a - x, c - z) + (side * Math.PI) / 2
      m.translateZ(0.046)
      extras.push(m)
    }
  }
  function glazing(i, n, door = -1, rail = trim) {
    const { length: L, box } = walls[i],
      pitch = (L - 0.32) / n
    for (let k = 0; k < n; k++) {
      const u = pitch * (k + 0.5 - n / 2),
        entry = k === door
      const low = entry ? 0.04 : 0.72
      box(u, 1.54, 0.052, pitch - 0.05, 2.82, 0.1, rail)
      box(
        u,
        (low + 2.84) / 2,
        0.119,
        pitch - 0.18,
        2.84 - low,
        0.066,
        k % 2 ? '#243444' : '#1e2a38',
      )
      box(u, 2.32, 0.156, pitch - 0.17, 0.054, 0.05, rail)
      box(u, 2.69, 0.163, pitch * 0.56, 0.044, 0.018, '#ffda98')
      if (entry) {
        box(u - 0.29, 1.19, 0.209, 0.04, 0.52, 0.088, cream)
        if (!b.shopDoor || (coffee && i === 10)) b.shopDoor = [i, 0.5 + u / L, Math.min(1.8, pitch)]
      } else {
        box(u, 0.44, 0.134, pitch - 0.17, 0.41, 0.06, cream)
        box(u, 1.2, 0.16, pitch - 0.19, 0.15, 0.014, '#465260')
        box(u, 0.76, 0.17, pitch - 0.16, 0.058, 0.034, rail)
      }
    }
  }
  function canopy(w, u, W, color, round = false) {
    // Build the fabric from sloped boards, following a quarter ellipse for tea.
    const steps = round ? 8 : 1
    const [x, z] = w.at(u, 0),
      [a, c] = w.at(u + 1, 0)
    const point = (t) =>
      round
        ? [1.02 * Math.sin(t * 1.571), 2.63 + 0.57 * Math.cos(t * 1.571)]
        : [1.02 * t, 3.21 - 0.56 * t]
    for (let j = 0; j < steps; j++) {
      const [d, y] = point(j / steps),
        [e, v] = point((j + 1) / steps)
      add(
        new T.BoxGeometry(W, 0.065, Math.hypot(e - d, y - v) + 0.015)
          .rotateX(Math.atan2(v - y, e - d))
          .translate(0, (y + v) / 2, -(d + e) / 2)
          .rotateY(-Math.atan2(c - z, a - x))
          .translate(x, 0, z),
        color,
      )
    }
    w.box(u, 2.52, 1.015, W, 0.27, 0.06, color)
  }
  if (coffee) {
    glazing(0, 6, 4, red)
    glazing(1, 2, -1, red)
    glazing(3, 4, 1, red)
    glazing(5, 1, -1, red)
    glazing(7, 1, -1, red)
    glazing(8, 2, -1, red)
    glazing(10, 6, 2, red)
    for (const i of [0, 3, 10]) {
      const w = walls[i]
      w.box(0, 3.04, 0.25, 5.18, 0.65, 0.28, cream)
      panel(w, 0, 3.04, 0.38, 5.08, 0.59, (g, text) => {
        g.fillStyle = '#fff9ee'
        g.fillRect(0, 0, 5.08, 0.59)
        text('DUNKIN’', 1.43, 0.32, 0.46, '#ed6b0a', '900')
        text('DONUTS', 3.77, 0.32, 0.46, '#db1872', '900')
      })
    }
    // The service stair is visible through the rear upper galleries.
    for (let floor = 0; floor < 2; floor++) {
      const base = story + (floor * (h - story)) / 2
      for (let k = 0; k < 12; k++)
        walls[0].box(-1.33 + k * 0.21, base + 0.12 + k * 0.14, 0.42, 0.22, 0.09, 0.55, '#75695b')
    }
    for (const u of [-4.9, -2.9, -0.9, 1.1, 4.9])
      walls[0].box(u, 0.53, 1.19, 0.14, 1.15, 0.14, '#bb3036')
    for (const [i, u] of [
      [3, -0.93],
      [10, -2.68],
      [0, 1],
    ]) {
      panel(walls[i], u + (i === 3 ? -1 : 0), 1.68, 0.163, 0.75, 0.86, (g, t) => {
        g.fillStyle = '#c64823'
        g.fillRect(0.19, 0.2, 0.37, 0.54)
        g.fillStyle = cream
        g.fillRect(0.14, 0.13, 0.47, 0.1)
        t('DD', 0.38, 0.43, 0.2, trim)
      })
    }
    // Red bollards face the driveway. The middle stays open for turning.
    for (const [u, d, color] of [
      [-1.75, 4.45, '#27353e'],
      [-5.85, 13.4, '#e7e4d6'],
      [-0.2, 13.4, '#6d7b8d'],
    ]) {
      const [x, z] = walls[0].at(u, d),
        m = car(color, d > 10)
      m.position.set(x, heightAt(x, z) - b.base, z)
      m.rotation.y = 2.33
      ;(b.shopCars ??= []).push([x, z, m.rotation.y])
      extras.push(m)
    }
  } else {
    const i = facing[0],
      w = walls[i],
      L = w.length
    const door = (u, width) => {
      w.box(u, 1.37, 0.06, width, 2.74, 0.12, ink)
      w.box(u, 1.24, 0.14, 1.08, 2.41, 0.06, '#aba69a')
      w.box(u, 1.32, 0.18, 0.96, 2.09, 0.04, '#202932')
      w.box(u, 0.96, 0.22, 1, 0.054, 0.06, trim)
      w.box(u + 0.36, 1.12, 0.24, 0.04, 0.45, 0.06, cream)
      b.shopDoor = [i, 0.5 + u / L, width]
    }
    if (market) {
      const entry = -L / 2 + 1.03
      door(entry, 1.78)
      for (const side of [-1, 1])
        w.box(entry + side * 0.93, 1.32, 0.22, 0.18, 2.79, 0.47, '#73382d')
      canopy(w, entry, 2.15, '#17357b')
      panel(w, entry, 2.53, 1.03, 2.13, 0.25, (_, t) =>
        t('UNIVERSITY CONVENIENCE', 1.065, 0.12, 0.13, trim),
      )
      panel(w, entry, 2.14, 0.95, 1.18, 0.61, (g, t) => {
        for (const [j, c] of ['#bc3936', cream, '#253268'].entries()) {
          g.fillStyle = c
          g.fillRect(0, j * 0.2, 1.18, 0.21)
        }
        t('LIQUOR', 0.59, 0.305, 0.215, ink, 'italic 900')
      })
      // Small inset poster frames leave the masonry visible at eye level.
      const start = L / 2 - 0.42,
        span = L - 2.77
      for (let j = 0; j < 5; j++) {
        const u = start - (span * (j + 0.5)) / 5,
          W = span / 5 - 0.092
        w.box(u, 1.58, 0.088, W + 0.065, 1.07, 0.11, trim)
        panel(w, u, 1.58, 0.126, W, 1, (g, t) => {
          const bg = ['#284274', '#f58660', '#1d2227', '#8aad41', '#458e97'][j]
          g.fillStyle = bg
          g.fillRect(0, 0, W, 1)
          g.fillStyle = j === 2 ? '#10111a' : '#f0d8ae'
          g.fillRect(0.02, 0.3, W - 0.04, 0.43)
          if (j === 0) {
            g.fillStyle = '#17405e'
            g.fillRect(0.02, 0.31, W - 0.04, 0.4)
            t('LOTTERY', W / 2, 0.505, 0.18, '#ff6450', '900')
          } else if (j === 4) {
            g.fillStyle = '#15262b'
            g.fillRect(0.04, 0.31, W - 0.08, 0.4)
            t('OPEN', W / 2, 0.5, 0.2, '#78eb89')
          } else
            for (let n = 0; n < 4; n++) {
              g.fillStyle = ['#cf4031', '#fdc251', '#286b8a', '#d75424'][(n + j) % 4]
              const x = 0.08 + (n * (W - 0.11)) / 4
              g.fillRect(x, 0.44, 0.106, 0.247)
              g.fillRect(x + 0.029, 0.38, 0.048, 0.08)
              g.fillStyle = trim
              g.fillRect(x + 0.007, 0.51, 0.092, 0.08)
              g.fillRect(x + 0.021, 0.377, 0.065, 0.02)
            }
          t(
            ['BEER & WINE', 'GATORADE', 'OPEN', 'FEEL GOOD', 'ATM'][j],
            W / 2,
            0.16,
            0.145,
            j === 2 ? '#ff4a36' : trim,
            '900',
          )
          t(
            ['PLAY HERE', 'SPORTS DRINKS', 'Corona', 'ENERGY', 'COLD DRINKS'][j],
            W / 2,
            0.86,
            0.104,
            trim,
          )
        })
      }
      w.box(entry + 1.22, 0.47, 0.49, 0.6, 0.95, 0.075, ink)
      panel(w, entry + 1.22, 0.47, 0.5, 0.57, 0.87, (g, t) => {
        g.fillStyle = '#176a49'
        g.fillRect(0, 0, 0.57, 0.87)
        g.fillStyle = '#e7ab48'
        g.beginPath()
        g.arc(0.28, 0.24, 0.17, 0, 6.29)
        g.fill()
        t('PLAY', 0.29, 0.54, 0.17, trim)
        t('HERE', 0.29, 0.71, 0.17, trim)
      })
      for (const [u, width, H, back, lines] of [
        [
          start - 0.84,
          1.62,
          1.06,
          '#203873',
          ['BEER WINE', 'LOTTERY', 'GROCERIES', 'SCHOOL', 'SUPPLIES'],
        ],
        [start - 3.53, 1.87, 0.36, '#a32a25', ['University Convenience']],
      ]) {
        w.box(u, 2.91, 0.085, width + 0.06, H + 0.06, 0.12, '#c6b99d')
        panel(w, u, 2.91, 0.127, width, H, (g, t) => {
          g.fillStyle = back
          g.fillRect(0, 0, width, H)
          lines.forEach((v, j) =>
            t(
              v,
              width / 2,
              (H * (j + 0.5)) / lines.length,
              0.164,
              lines.length > 1 ? '#ff824d' : trim,
              '900',
            ),
          )
        })
        w.box(u, 3.49, 0.21, 0.052, 0.06, 0.44, ink)
        w.box(u, 3.46, 0.41, 0.25, 0.074, 0.12, '#a29b89')
      }
    } else if (tacos) {
      glazing(i, 7, 4)
      for (let j = 0; j < 7; j++) {
        const u = ((j - 3) * (L - 0.32)) / 7
        if (j !== 4) w.box(u, 0.43, 0.179, (L - 0.32) / 7 - 0.17, 0.42, 0.04, '#859472')
      }
      const u = -L / 2 + 0.22
      w.box(u, 3.59, 0.86, 0.069, 0.07, 1.76, ink)
      for (const d of [0.55, 1.32]) w.box(u, 3.41, d, 0.038, 0.36, 0.039, ink)
      panel(w, u, 2.91, 0.94, 1.27, 1.48, lupita, true)
    } else if (kind === 'tea') {
      glazing(i, 3, 2)
      canopy(w, 0, L, '#12864f', true)
      panel(w, 0, 2.57, 1.04, L, 0.5, (_, t) => {
        t('Tea & Food', L * 0.24, 0.3, 0.155, trim)
        t('U Cha', L * 0.65, 0.245, 0.42, trim, 'italic bold')
      })
      w.box(-0.65, 0.35, 0.19, 2.68, 0.68, 0.095, '#914536')
    } else if (kind === 'repair') {
      glazing(i, 5, 2, '#e2decc')
      for (const j of [-2, -1, 1, 2])
        w.box((j * (L - 0.32)) / 5, 0.39, 0.174, (L - 0.32) / 5 - 0.14, 0.6, 0.045, '#55232b')
      w.box(0, 2.97, 0.21, L, 0.63, 0.48, '#d5af8b')
      panel(w, 0.32, 2.96, 0.43, 4.86, 0.48, (g, t) => {
        g.fillStyle = cream
        g.fillRect(0, 0, 4.86, 0.48)
        t('LOWELL CAMPUS COMPUTERS', 2.43, 0.24, 0.305, ink, '900')
      })
      for (const u of [-2.63, 2.63])
        panel(w, u, 1.72, 0.195, 1.65, 0.73, (_, t) => {
          t('LCC', 0.825, 0.23, 0.37, trim, '900')
          t('COMPUTER REPAIRS', 0.825, 0.53, 0.14, trim)
        })
      w.box(-L * 0.37, 4.58, 0.8, 0.065, 0.072, 1.64, ink)
      panel(
        w,
        -L * 0.37,
        3.99,
        0.945,
        1.37,
        1.19,
        (g, t) => {
          g.fillStyle = cream
          g.fillRect(0, 0, 1.37, 1.19)
          t('LCC', 0.685, 0.25, 0.26, ink)
          t('COMPUTER', 0.685, 0.6, 0.23, ink, '900')
          t('REPAIRS', 0.685, 0.91, 0.26, ink, '900')
        },
        true,
      )
    } else if (kind === 'cafe') {
      const timber = '#a38c71',
        span = L * 0.68
      for (let j = 0; j < 2; j++) {
        const y = story + (j * (h - story)) / 2,
          H = (h - story) / 2
        w.box(0, y + H / 2, 0.17, span, H, 0.055, '#58473b')
        for (const side of [-1, 1]) {
          w.box(side * 1.61, y + 1.26, 0.22, 1.19, 2.5, 0.09, timber)
          w.box(side * 1.61, y + 1.34, 0.28, 0.99, 2.16, 0.043, '#303844')
        }
        w.box(0, y, 0.72, span + 0.24, 0.14, 1.5, timber)
        for (let k = 0; k <= 4; k++)
          w.box(span * (k / 4 - 0.5), y + H / 2, 1.32, 0.105, H, 0.125, timber)
        for (const dy of [0.16, 0.57, 1.01]) w.box(0, y + dy, 1.35, span, 0.08, 0.092, timber)
        for (let k = 0; k < 34; k++)
          w.box(span * (k / 34 - 0.5), y + 0.56, 1.35, 0.034, 0.94, 0.048, '#766656')
      }
      w.box(0, h, 0.72, span + 0.56, 0.17, 1.62, '#bbb6a9')
      const [x, z] = w.at(0, 0.7),
        [a, c] = w.at(1, 0.7)
      for (const side of [-1, 1])
        add(
          new T.BoxGeometry(span * 0.56, 0.145, 1.77)
            .rotateZ(-side * 0.19)
            .translate(side * span * 0.272, h + 0.44, 0)
            .rotateY(-Math.atan2(c - z, a - x))
            .translate(x, 0, z),
          '#737779',
        )
      glazing(i, 6, 2)
      canopy(w, 0, span, '#ca5628')
      panel(w, 0, 2.66, 1.045, span, 0.48, (_, t) =>
        t('E G G R O L L   C A F E', span / 2, 0.24, 0.31, trim),
      )
      for (const u of [-2.33, 1.58, 2.45]) {
        panel(w, u, 1.44, 0.16, 0.61, 0.76, (g, t) => {
          g.fillStyle = '#ffdfa2'
          g.fillRect(0, 0, 0.61, 0.76)
          g.fillStyle = '#af4126'
          g.fillRect(0.04, 0.04, 0.53, 0.13)
          t('EGGROLL CAFE', 0.305, 0.105, 0.073, trim)
          for (let j = 0; j < 5; j++) {
            g.fillStyle = ink
            g.fillRect(0.07, 0.24 + j * 0.095, 0.34 + 0.085 * (j % 2), 0.026)
          }
        })
      }
      const u = -span * 0.29
      w.box(u, 4.99, 1.99, 0.09, 0.086, 1.36, ink)
      w.box(u, 4.81, 2.05, 0.05, 0.36, 0.051, ink)
      panel(
        w,
        u,
        4.05,
        2.09,
        1.52,
        1.52,
        (g, t) => {
          for (const [r, color] of [
            [0.75, ink],
            [0.68, '#c63423'],
            [0.61, cream],
            [0.59, '#b8281c'],
          ]) {
            g.beginPath()
            g.arc(0.76, 0.76, r, 0, Math.PI * 2)
            g.fillStyle = color
            g.fill()
          }
          t('EC', 0.76, 0.66, 0.61, cream, 'italic bold')
          t('CAFE', 0.76, 1.067, 0.15, cream)
        },
        true,
      )
    }
  }
  const group = finish()
  group.add(...extras)
  return group
}
export const storefronts = Object.fromEntries(Object.keys(shops).map((id) => [id, shop]))

// Two outward-facing masks keep the letters readable from both approaches.
function lupita(g, t) {
  const ox = 0.635,
    border = '#691e1b',
    paper = '#fff0c5'
  function arch(inset, color) {
    g.beginPath()
    g.moveTo(inset, 1.44 - inset)
    g.lineTo(inset, 0.645)
    g.bezierCurveTo(
      inset,
      -0.16 + 1.25 * inset,
      1.27 - inset,
      -0.16 + 1.25 * inset,
      1.27 - inset,
      0.645,
    )
    g.lineTo(1.27 - inset, 1.44 - inset)
    g.bezierCurveTo(0.91, 1.17 - inset, 0.36, 1.17 - inset, inset, 1.44 - inset)
    g.fillStyle = color
    g.fill()
  }
  arch(0, '#301a1b')
  arch(0.023, border)
  arch(0.072, '#de9356')
  arch(0.09, '#8dd3db')
  g.save()
  g.clip()
  g.fillStyle = '#f58522'
  g.beginPath()
  g.arc(0.958, 0.393, 0.34, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.moveTo(0.03, 0.79)
  g.lineTo(0.69, 0.49)
  g.lineTo(0.89, 0.67)
  g.lineTo(1.25, 0.495)
  g.lineTo(1.27, 1.46)
  g.lineTo(0, 1.46)
  g.fillStyle = '#d69247'
  g.fill()
  for (const [x, y, r] of [
    [0.341, 0.247, 0.077],
    [0.61, 0.476, 0.058],
    [0.962, 0.57, 0.044],
  ]) {
    g.fillStyle = '#174232'
    for (const [side, k] of [
      [0, 0],
      [-1, 2],
      [1, 1.3],
    ]) {
      const a = x + side * r * 1.36,
        b = y + k * r
      g.fillRect(a - r / 2, b, r, side ? 0.172 : 1 - y)
      g.beginPath()
      g.arc(a, b, r / 2, 0, 2 * Math.PI)
      g.fill()
      if (side) g.fillRect(Math.min(x, a) - r / 2, b + 0.14, r * 2.36, r * 0.8)
    }
  }
  g.restore()
  for (const [dy, c] of [
    [0, border],
    [0.037, paper],
  ]) {
    g.beginPath()
    g.moveTo(0.016, 1.045 + dy)
    g.bezierCurveTo(0.32, 0.703 + dy, 0.95, 0.703 + dy, 1.254, 1.045 + dy)
    g.lineTo(1.254, 1.414 - dy)
    g.bezierCurveTo(0.919, 1.095 - dy, 0.351, 1.095 - dy, 0.016, 1.414 - dy)
    g.fillStyle = c
    g.fill()
  }
  ;[...'TACOS LUPITA'].forEach((letter, k) => {
    const a = (k - 5.5) * 0.092 + (k === 9 ? 0.009 : k >= 10 ? -0.008 : 0)
    g.save()
    g.translate(ox + 1.066 * Math.sin(a), 2.045 - 1.066 * Math.cos(a))
    g.rotate(a)
    g.scale(0.77, 1)
    t(letter, 0, 0, 0.186, '#391c16', '900')
    g.restore()
  })
}
