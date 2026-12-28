import { southwick } from './southwick.js'
import { profiles } from './photoProfiles.js'
import { libraryKit } from './libraryHelpers.js'
import { details } from './photoDetails.js'

const chalk = '#eee3cd',
  ash = '#b8ac99',
  steel = '#49515a',
  black = '#2d3033'
const glass = ['#293e4a', '#344b5a', '#476172', '#263844', '#435663', '#587280']
// Dense sash details use one indexed, vertex-coloured buffer per building.
// Structural elements remain solids so the sun casts real overhang shadows.
export function photoBuilding(ctx) {
  const { THREE: T, building: b, material } = ctx
  const kit = libraryKit(ctx),
    { points: p, add, wall, slab, finish } = kit
  const [key, style, tone, rows, bay, frac, ratio] = profiles[b.id],
    h = b.h
  const positions = [],
    normals = [],
    colors = [],
    indices = [],
    inks = new Map()
  function color(c) {
    if (!inks.has(c)) inks.set(c, new T.Color(c).toArray())
    return inks.get(c)
  }
  function edge(a, q) {
    const { length: L, box } = wall(a, q),
      ux = (q[0] - a[0]) / L,
      uz = (q[1] - a[1]) / L
    function at(u, d = 0) {
      return [a[0] + ux * (L / 2 + u) + uz * d, a[1] + uz * (L / 2 + u) - ux * d]
    }
    function point(u, v, d, c) {
      const [x, z] = at(u, d)
      positions.push(x, v, z)
      normals.push(uz, 0, -ux)
      colors.push(...color(c))
    }
    function pane(u, y, d, w, t, c) {
      if (t <= 0 || w <= 0) return
      const k = positions.length / 3
      point(u - w / 2, y - t / 2, d, c)
      point(u - w / 2, y + t / 2, d, c)
      point(u + w / 2, y + t / 2, d, c)
      point(u + w / 2, y - t / 2, d, c)
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    function arch(u, y, d, w, rise, c) {
      const k = positions.length / 3
      point(u, y, d, c)
      for (let i = 0; i <= 12; i++) {
        const theta = (Math.PI * i) / 12
        point(u - (Math.cos(theta) * w) / 2, y + rise * Math.sin(theta), d, c)
        if (i) indices.push(k, k + i, k + i + 1)
      }
    }
    function label(text, u, y, d, w, c = black) {
      wall(at(u - w / 2), at(u + w / 2)).sign(text, w, y, d, c)
    }
    return { at, L, box, pane, arch, label, angle: -Math.atan2(uz, ux) }
  }
  const edges = p.map((a, i) => edge(a, p[(i + 1) % p.length]))
  const [front, t, width] = b.portals[0],
    door = edges[front],
    mid = door.L * (t - 0.5)
  const [, , , steps, clear] = b.portals[0]
  const reach = Math.min(1, Math.max(0.46, (clear - 0.04) / (1 + steps * 0.34)))
  const grade = (d) => ctx.heightAt(...door.at(mid, d)) - b.base
  const floor = Math.max(
    grade(0.2) + 0.055,
    grade(reach * (1 + steps * 0.34)) +
      (steps ? (key === 'mcgauvran' ? 0.045 : 0.15) * steps : 0.038),
  )
  const home = style === 'clapboard',
    classic = style === 'classical',
    mill = style === 'mill'
  const eaves =
    key === 'coburn'
      ? 18.18
      : style === 'dome'
        ? h - 6.3
        : home
          ? h - 2.86
          : key === 'alumni'
            ? h - 1.65
            : h
  const base = Math.min(-2, ...p.map(([x, z]) => ctx.heightAt(x, z) - b.base - 0.6))
  if (key === 'southwick') southwick({ ctx, b, p, edge, add, slab, base, tone, h })
  else {
    if (b.id === 'w371247321') {
      // The northern neck carries upper floors over the paved east–west
      // link. Keep the upper footprint and cut back only the ground floor.
      const corner = [-1183.34, 672.11],
        clearance = 4.7
      b.groundRing = [...p.slice(3, 17), corner]
      slab(b.groundRing, base, clearance, tone)
      slab(p, clearance, eaves, tone)
      slab([corner, p[17], p[0], p[1], p[2], p[3]], clearance - 0.2, clearance, ash)
      const back = edge(corner, p[3])
      back.box(0, 1.7, 0.072, back.L, 5.7, 0.15, '#a7a194')
      for (let i = -2; i <= 2; i++) back.box(i * 2, 2.06, 0.167, 1.91, 2.2, 0.19, '#243a45')
    } else slab(p, base, eaves, tone, b.rings.slice(1))
    slab(p, eaves, eaves + 0.13, '#65666a', b.rings.slice(1))
  }
  const panes = (f, i, portals) => {
    const { L, box: B, pane: P, arch: A } = f
    if (L < 0.12 || style === 'dome' || (key === 'mcgauvran' && i >= 29)) return
    if (key === 'olney' && i === front) return
    // Brick end wall toward the Riverside / University corner.
    if (key === 'ball' && i === 23) {
      B(0, (h - 1.6) / 2, 0.045, L, h + 1.6, 0.12, '#bd8856')
      B(0, h - 0.09, 0.11, L + 0.18, 0.23, 0.28, '#cec6b4')
      f.label('BALL HALL', 0, 6.5, 0.14, 4.2, '#313536')
      return
    }
    if (key === 'riverhawk' && i < 2) return
    if (key === 'coburn' && i >= 15) return
    if (key === 'mcgauvran' && i < 2) return
    if (b.id === 'w371247321' && (i < 3 || i === 17)) return
    if (b.id === 'w371247321' && i === 16) {
      const a = edge(p[16], b.groundRing.at(-1))
      a.box(0, 1.7, 0.078, a.L, 5.62, 0.16, '#a5a194')
      a.box(0, 4.3, 0.12, a.L, 0.23, 0.25, '#928979')
      for (let k = -2; k <= 2; k++) a.pane(k * 2.11, 1.6, 0.19, 1.96, 1.31, '#32474a')
      a.label('HEALTH AND SOCIAL SCIENCES BUILDING', 0, 3.29, 0.23, 10.65)
      for (let j = 0; j < 7; j++) {
        const u = ((j - 3) * L) / 7
        P(u, 6.81, 0.067, L / 7 - 0.075, 3.86, '#38525a')
        B(u, 8.92, 0.067, L / 7, 0.45, 0.26, '#b1a89b')
        P(u, 14.42, 0.061, 1.14, 8.94, '#46606b')
      }
      B(-L / 2 + 1.26, 7, 0.22, 2.57, 4.42, 0.47, '#79974f')
      return
    }
    if (key === 'southwick' && ((i >= 2 && i <= 6) || (i >= 30 && i <= 37))) return
    // The Donahue lobby spans several short segments between bay windows.
    if (key === 'donahue' && i >= 41 && i <= 47) return
    const top = eaves,
      fh = (top - 0.4) / rows
    const modern = style === 'modern',
      rib = style === 'ribbon',
      grid = style === 'grid'
    const reef = style === 'brutalist',
      weed = key === 'weed',
      rec = key === 'rec',
      mc = key === 'mcgauvran'
    const n = Math.max(1, Math.round((L - 0.24) / bay)),
      pitch = L / n
    const opening = (u, w) =>
      portals.some(([, k, size]) => Math.abs(u - (k - 0.5) * L) < size * 0.51 + w * 0.5 + 0.12)
    const trim = mill ? '#b99878' : home || classic || style === 'historic' ? chalk : ash
    const cap = classic || style === 'historic' || home
    B(0, top - 0.06, 0.038, L, 0.19, 0.29, cap ? chalk : '#aaa59c')
    if (L < 0.75) return
    if (cap) {
      B(0, top - 0.34, 0.1, L, 0.22, 0.41, trim)
      B(0, top - 0.52, 0.07, L, 0.085, 0.28, '#776453')
      if (!home)
        for (let j = 0; j < L / 0.6 - 1; j++)
          P(-L / 2 + 0.36 + j * 0.6, top - 0.475, 0.25, 0.21, 0.14, '#d4c3a7')
    }
    P(0, 0.24, 0.017, L, 1.05, mill ? '#755140' : '#998e7c')
    if (home) for (let y = 0.69; y < top - 0.44; y += 0.19) P(0, y, 0.022, L, 0.014, '#c0b9b0')
    if (classic || style === 'perry')
      for (const y of [fh + 0.05, top - 0.82]) B(0, y, 0.024, L, 0.18, 0.23, '#b4a083')
    if (weed) {
      const tower = L < 5
      if (tower) {
        B(0, top * 0.54, 0.07, L, top * 1.09, 0.23, tone)
        B(0, top * 1.09, 0.08, L, 0.72, 0.4, '#c1b299')
        if (L > 2) P(-L * 0.39, top * 0.53, 0.21, 0.21, top * 0.97, '#28383e')
        return
      }
      if (i === 38 || i === 24 || i === 31) {
        if (i === 38 || i === 24) f.label('W E E D   H A L L', 0, top * 0.61, 0.13, 5)
        return
      }
    }
    if (reef && L < 5) {
      B(0, top * 0.505, 0.14, L, top * 1.06, 0.45, '#c9bcaa')
      P(-L * 0.32, top * 0.53, 0.38, 0.38, top * 0.97, '#1c232b')
      for (let l = 1; l < rows; l++) P(0, l * fh, 0.39, L, 0.071, '#857a6c')
      return
    }
    if (rec && i === 13) {
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5 - n / 2) * pitch
        for (const [base, limit, w] of [
          [0.067, 0.354, pitch * 0.44],
          [0.527, 0.88, pitch * 0.96],
        ]) {
          const y = (top * (base + limit)) / 2,
            t = top * (limit - base)
          P(x, y, 0.08, w, t, '#234360')
          for (let k = -2; k <= 2; k++) B(x, y + (t * k) / 4, 0.14, w, 0.088, 0.11, '#234889')
          for (let k = -1; k <= 1; k++) B(x + k * w * 0.49, y, 0.132, 0.088, t, 0.097, '#234889')
          B(x, y - t / 2, 0.14, w + 0.15, 0.133, 0.32, ash)
        }
      }
      return
    }
    if (rec && i >= 4 && i <= 12) {
      const crown = top * 0.76
      B(0, (crown + top) / 2, 0, L, top - crown + 0.16, 0.22, '#3c4955')
      P(0, crown * 0.5, 0.067, L, crown, i % 2 ? '#244562' : '#264f70')
      for (let j = 0; j < Math.ceil(L / 1.53); j++)
        B(
          -L * 0.5 + (j * L) / Math.ceil(L / 1.53),
          crown * 0.5,
          0.087,
          0.112,
          crown,
          0.119,
          '#223875',
        )
      for (let y = 0.51; y < crown; y += 1.12) B(0, y, 0.098, L, 0.083, 0.091, '#253a78')
      // The entrance straddles two segments of the curve.
      if (i === 12)
        B(-L * 0.48, (crown + floor + 3.85) / 2, 0.11, 0.31, crown - floor - 3.85, 0.38, tone)
      else if (!portals.length) B(-L * 0.48, crown * 0.5, 0.11, 0.31, crown, 0.38, tone)
      B(0, crown, 0.13, L, 0.37, 0.49, '#253143')
      return
    }
    if (L < Math.min(1.25, bay * 0.51)) return
    if (key === 'mahoney' && L > 35) {
      B(0, top * 0.77, 0.05, L, 0.156, 0.28, ash)
      return
    }
    if (key === 'saab') P(0, fh / 2, 0.026, L, fh, '#dfd1b6')
    for (let l = 0; l < rows; l++) {
      const y = 0.1 + fh * (l + 0.53)
      if (modern || rib || grid || weed || style === 'school') {
        const band = mc && l === 2 ? 0.66 : rib ? 0.25 : 0.165
        B(0, fh * (l + 1) - 0.05, 0.08, L, band, modern ? 0.36 : 0.33, mc ? chalk : trim)
      }
      if (style === 'factory' || key === 'perry') P(0, fh * l + 0.13, 0.032, L, 0.145, '#a08f78')
      for (let j = 0; j < n; j++) {
        const u = pitch * (j + 0.5 - n / 2),
          w = pitch * frac
        const pane = glass[(l * 7 + j * 3 + i + (j % 3)) % glass.length]
        const gap = opening(u, w)
        if (gap && l === 0) continue
        // The quad portal straddles three collinear survey segments.
        // Leave its two jambs clear of the neighboring ground-floor sashes.
        if (key === 'falmouth' && !l && (i === 15 || (i === 17 && j === 0))) continue
        if (key === 'saab' && !l) continue
        if (style === 'ball') {
          const metal = '#afb7ba',
            rib = '#c7c9c4'
          P(u, y, 0.05, pitch, fh - 0.016, metal)
          P(u, y + fh * 0.07, 0.084, pitch - 0.22, fh * 0.56, pane)
          for (const dy of [-0.21, 0.02, 0.21, 0.35]) P(u, y + fh * dy, 0.1, pitch, 0.045, steel)
          for (const x of [-0.5, 0, 0.5]) B(u + x * pitch, y, 0.159, 0.077, fh, 0.261, rib)
          if (l && (j * 7 + i + l * 3) % 5 === 1) {
            B(u + 0.48, y - fh * 0.14, 0.32, 0.79, 0.48, 0.58, '#e1dfce')
            for (let k = 0; k < 5; k++)
              P(u + 0.48, y - fh * 0.14 + (k - 2) * 0.063, 0.62, 0.67, 0.03, steel)
          }
          continue
        }
        if (key === 'olsen' && i === 15 && !l) {
          // Full-height return glazing. Keep the walkway in front clear.
          P(u, y, 0.036, pitch - 0.28, fh * 0.95, '#2b3b47')
          B(u, y, 0.09, 0.084, fh, 0.12, black)
          B(u, y - fh * 0.27, 0.1, pitch - 0.25, 0.12, 0.14, black)
          B(u - pitch * 0.5, y, 0.13, 0.33, fh, 0.28, ash)
          continue
        }
        if (reef) {
          const jut = l >= 3 ? 0.97 : 0.69
          P(u, y, 0.024, pitch - 0.13, fh * 0.79, '#2c3641')
          for (const side of [-1, 0, 1])
            P(u + side * pitch * 0.235, y, 0.044, 0.063, fh * 0.9, black)
          B(u, y - fh * 0.21, jut * 0.46, pitch - 0.24, fh * 0.47, jut, '#c9bcae')
          if (l >= 3) B(u, y + 0.41, jut * 0.48, pitch - 0.7, fh * 0.47, jut, '#d4c8b8')
          if (!opening(u - pitch * 0.5, 0.54) || l)
            B(u - pitch * 0.5, y, 0.46, 0.49, fh + 0.25, 1.12, '#b8ad9f')
          if (l === rows - 1 && j % 4 === 1) B(u, y - fh * 0.87, 1.01, 0.85, 0.46, 0.55, '#918f85')
          continue
        }
        if (style === 'rain') {
          const panel = ['#b73141', '#ce4f43', '#9a3445', '#d06750', '#9e3a48', '#b7364d']
          for (let m = 0; m < 3; m++) {
            P(
              u,
              y + ((m - 1) * fh) / 3,
              0.035,
              pitch - 0.035,
              fh / 3 - 0.036,
              panel[(i * 17 + l * 7 + j * 11 + m * (j % 3)) % 6],
            )
          }
          if (j === 0 || j === n - 1) {
            P(u, y, 0.069, pitch - 0.028, fh - 0.034, pane)
            P(u, y, 0.09, 0.063, fh, black)
            continue
          }
        }
        if (modern) {
          const saab = key === 'saab',
            tong = key === 'tong',
            metal = saab ? '#abc4bc' : tong ? '#b2b9c3' : '#253a3b'
          if (mc && l === 2 && j % 4 < 2) {
            P(u, y, 0.05, pitch - 0.01, fh - 0.12, '#934234')
            continue
          }
          const backing = saab
            ? '#75a79c'
            : tong
              ? ['#8797a8', '#b6bdc4', '#929ead', '#778694'][j % 4]
              : '#386062'
          P(u, y, 0.036, pitch - 0.015, fh - 0.075, backing)
          if (!saab || j % 4 === 0)
            P(
              u,
              y,
              0.064,
              tong && l ? w * 0.6 : pitch - 0.087,
              fh * (l ? ratio : 0.96),
              mc ? '#2a5156' : pane,
            )
          P(u - pitch / 2 + 0.022, y, 0.094, 0.068, fh, metal)
          if (mc || !l) P(u, y + 0.16 * fh, 0.11, pitch, 0.075, metal)
          if (j % 3 === 0 && (l || !opening(u - pitch / 2, 0.18)))
            B(u - pitch * 0.5, y, 0.12, 0.137, fh, 0.26, mc ? '#173675' : metal)
          continue
        }
        if (style === 'quiet' && L < 7) continue
        if (style === 'school' && !l) {
          P(u, y, 0.062, pitch - 0.07, fh - 0.07, pane)
          P(u, y, 0.08, 0.08, fh, ash)
          continue
        }
        const tall = classic && l === rows - 1 && key === 'dandeneau'
        const height = fh * (weed ? 0.24 : rec && l === 0 ? 0.38 : ratio),
          ww = rec && !l ? w * 0.43 : weed ? pitch * 0.965 : w
        const arch =
          mill ||
          tall ||
          key === 'alumni' ||
          key === 'allen' ||
          key === 'shah' ||
          key === 'falmouth'
        const rise = arch ? (tall || key === 'alumni' ? ww * 0.46 : ww * 0.125) : 0
        const frame =
          style === 'dorm' || cap || key === 'perry' || key === 'allen'
            ? chalk
            : rec
              ? '#1b3559'
              : steel
        if (style === 'perry' || style === 'factory') {
          P(u, y, 0.029, ww, fh - 0.23, key === 'perry' ? '#bfb8a6' : '#935543')
        }
        if (key === 'hoff' || key === 'mogan' || home) {
          for (const s of [-1, 1])
            P(u + s * (ww * 0.5 + 0.28), y, 0.045, Math.min(0.42, pitch * 0.15), height, '#2e3c31')
        }
        P(u, y, 0.076, ww + 0.14, height + 0.125, '#594c41')
        P(u, y, 0.084, ww + 0.074, height + 0.065, frame)
        P(u, y, 0.097, ww - 0.066, height - 0.07, key === 'perry' && !l ? '#6b8f88' : pane)
        if (key === 'perry' && l) {
          const t = fh * 0.17,
            bottom = y - height / 2 - t * 0.5 - 0.13
          P(u, bottom, 0.133, ww + 0.14, t, '#4a3229')
          for (let k = -3; k <= 3; k++)
            P(u, bottom + (k * t) / 7, 0.15, ww + 0.14, 0.044, '#826354')
        }
        if (arch) {
          A(u, y + height / 2, 0.082, ww + 0.115, rise + 0.093, frame)
          A(u, y + height / 2 - 0.038, 0.099, ww - 0.061, rise, pane)
        }
        if (ww > 1.24 || key === 'mogan') P(u, y + rise * 0.46, 0.117, 0.054, height + rise, frame)
        if (!weed)
          P(u, y + height * (mill ? 0.05 : style === 'dorm' ? -0.1 : 0.02), 0.115, ww, 0.064, frame)
        if (
          classic ||
          mill ||
          rec ||
          key === 'perry' ||
          key === 'alumni' ||
          home ||
          style === 'factory'
        ) {
          for (const m of [-1, 1]) {
            P(u, y + height * m * 0.252, 0.115, ww, 0.036, frame)
            if (ww > 1.65) P(u + ww * m * 0.25, y, 0.11, 0.033, height, frame)
          }
        }
        if (cap || mill || style === 'perry' || key === 'allen') {
          P(u, y - height / 2 - 0.105, 0.127, ww + 0.27, 0.155, trim)
          if (!arch) P(u, y + height / 2 + 0.112, 0.125, ww + 0.25, 0.138, trim)
        }
        if (grid || style === 'factory' || weed || style === 'school') {
          const v = u - pitch / 2 + 0.06
          if (l || !opening(v, 0.51))
            B(v, y, 0.137, weed ? 0.66 : 0.37, fh, 0.51, style === 'factory' ? chalk : trim)
        }
      }
    }
  }
  for (const [i, f] of edges.entries())
    panes(
      f,
      i,
      b.portals.filter((q) => q[0] === i),
    )
  for (const ring of b.rings.slice(1))
    ring.forEach((a, i) => panes(edge(a, ring[(i + 1) % ring.length]), i, []))
  details({
    ctx,
    b,
    key,
    style,
    tone,
    p,
    h,
    eaves,
    edges,
    edge,
    door,
    front,
    mid,
    width,
    floor,
    add,
    slab,
  })
  const group = finish()
  if (indices.length) {
    const g = new T.BufferGeometry()
    for (const [name, array] of [
      ['position', positions],
      ['normal', normals],
      ['color', colors],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, 3))
    g.setIndex(indices)
    g.computeBoundingSphere()
    group.add(new T.Mesh(g, material))
  }
  return group
}
