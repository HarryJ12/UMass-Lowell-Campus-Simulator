import { paintCorner } from './riversideCorner.js'
import { paintLydon } from './lydonWalk.js'
import { paintFields } from './cushing.js'
// One painter runs in both the preload worker and the synchronous fallback.
import { traceCampus } from './campus.js'
import { toPts, rng } from './geom.js'
import { paintCourts } from './courts.js'
import { paintStreets } from './markings.js'
export const park = ([u, v]) => [40 + (u * 195) / 649, -665 + (v * 210) / 699]
export function diamond(ctx, x0, z0, s) {
  const [x, z] = park([254, 447])
  ctx.save()
  ctx.translate((x - x0) * s, (z - z0) * s)
  ctx.scale(s, s)
  ctx.rotate(-0.19)
  const disk = (x, y, r, color) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  ctx.fillStyle = '#b78053'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, 39, -Math.PI / 2, 0)
  ctx.fill()
  ctx.fillStyle = '#739652'
  ctx.fillRect(1.3, -26, 24.7, 24.7)
  disk(13.7, -13.7, 2.83, '#b98b65')
  disk(0, 0, 3.4, '#c69973')
  ctx.strokeStyle = '#f4ebd3'
  ctx.lineWidth = 0.21
  ctx.beginPath()
  ctx.moveTo(0, -101)
  ctx.lineTo(0, 0)
  ctx.lineTo(92, 0)
  ctx.stroke()
  ctx.fillStyle = 'white'
  for (const [a, b] of [
    [0, 0],
    [27.4, 0],
    [27.4, -27.4],
    [0, -27.4],
  ])
    ctx.fillRect(a - 0.29, b - 0.29, 0.58, 0.58)
  ctx.restore()
}

const AREA_ORDER = ['grass', 'park', 'wood', 'pitch', 'paving', 'water']
const NO_TREES = new Set(['pitch', 'paving', 'water'])

export function paint(ctx, data, field, s, mask, palette, detail = false) {
  const { x0, z0 } = field,
    X = (x) => (x - x0) * s,
    Z = (z) => (z - z0) * s
  const ring = (r) => {
    ctx.moveTo(X(r[0][0]), Z(r[0][1]))
    for (const p of r) ctx.lineTo(X(p[0]), Z(p[1]))
    ctx.closePath()
  }
  for (const k of AREA_ORDER) {
    if (mask && !NO_TREES.has(k)) continue
    ctx.fillStyle = mask ? '#fff' : palette[k]
    for (const a of data.areas)
      if (a.k === k) {
        ctx.beginPath()
        a.rings.map(toPts).forEach(ring)
        ctx.fill('evenodd')
      }
  }
  if (!mask) {
    diamond(ctx, x0, z0, s)
    // Multi-use turf. Align the soccer field with the mapped north edge.
    if (!detail || (x0 < 225 && x0 + 144 > 63 && z0 < -160 && z0 + 144 > -334)) {
      ctx.save()
      ctx.translate(X(137.7), Z(-330.1))
      ctx.scale(s, s)
      ctx.rotate(0.5743)
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 ? '#528354' : '#578955'
        ctx.fillRect(12, 9 + i * 8, 74, 8.02)
      }
      ctx.strokeStyle = '#ece6cc'
      ctx.lineWidth = 0.17
      ctx.strokeRect(15, 12, 68, 105)
      ctx.beginPath()
      ctx.moveTo(15, 64.5)
      ctx.lineTo(83, 64.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(49, 64.5, 9.15, 0, Math.PI * 2)
      ctx.stroke()
      for (const d of [12, 117]) {
        const s = d === 12 ? 1 : -1
        ctx.strokeRect(28.84, d, 40.32, s * 16.5)
        ctx.strokeRect(39.84, d, 18.32, s * 5.5)
        ctx.fillStyle = 'white'
        ctx.fillRect(48.84, d + 11 * s, 0.32, 0.32)
        ctx.beginPath()
        ctx.arc(49, d + 11 * s, 9.15, s * 0.65, s * 2.49, s < 0)
        ctx.stroke()
      }
      ctx.restore()
    }
    // South softball infield and foul lines inside the Broadway backstop.
    ctx.save()
    ctx.translate(X(-1363), Z(772))
    ctx.scale(s, s)
    ctx.rotate(-0.29)
    ctx.fillStyle = '#bc8059'
    ctx.beginPath()
    ctx.arc(0, 0, 31, Math.PI, 1.5 * Math.PI)
    ctx.lineTo(0, 0)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 0, 4, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#fff5d8'
    ctx.fillRect(-49, 0, 49, 0.18)
    ctx.fillRect(0, -49, 0.18, 49)
    for (const [x, z] of [
      [0, 0],
      [-18, 0],
      [0, -18],
      [-18, -18],
    ])
      ctx.fillRect(x - 0.29, z - 0.29, 0.58, 0.58)
    ctx.restore()
  }
  ctx.save()
  // Only short sections beside the selected houses, underneath the
  // playable streets. No new lanes in collision, lighting or transit.
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const { w, p } of data.skylineRoads || []) {
    ctx.beginPath()
    ctx.moveTo(X(p[0]), Z(p[1]))
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(X(p[i]), Z(p[i + 1]))
    ctx.strokeStyle = mask ? '#fff' : palette.road
    ctx.lineWidth = w * s
    ctx.stroke()
  }
  traceCampus(ctx, x0, z0, s)
  ctx.clip()
  // University Avenue storefront walk and rear Riverside parking court.
  if (!detail || Math.hypot(x0 + 72 + 650, z0 + 72 + 620) < 178) {
    ctx.save()
    ctx.scale(s, s)
    ctx.translate(-x0, -z0)
    ctx.fillStyle = mask ? '#fff' : '#d2c8b7'
    for (const points of [
      [
        [-621, -589],
        [-707, -670],
        [-714, -661],
        [-629, -580],
      ],
      [
        [-614, -593],
        [-629, -607],
        [-625, -611],
        [-608, -600],
      ],
      [
        [-615, -593],
        [-599, -613],
        [-604, -617],
        [-619, -597],
      ],
    ]) {
      ctx.beginPath()
      for (const a of points) ctx.lineTo(...a)
      ctx.closePath()
      ctx.fill()
    }
    ctx.translate(-608.2, -616.8)
    ctx.rotate(Math.atan2(8.4, 8.8))
    ctx.fillStyle = mask ? '#fff' : '#898986'
    ctx.fillRect(-10.65, -16.5, 18.4, 16.65)
    ctx.fillStyle = mask ? '#fff' : '#cec7ba'
    ctx.fillRect(-9.6, -1.56, 17.5, 1.59)
    ctx.fillRect(6.35, -16.6, 1.74, 16.7)
    if (!mask) {
      ctx.fillStyle = '#efe8df'
      for (const v of [1.72, 11.47])
        for (let i = -3; i <= 2; i++) ctx.fillRect(-0.33 + i * 2.85, -v - 4.94, 0.12, 4.94)
      ctx.fillStyle = '#1f6cbe'
      ctx.fillRect(0.32, -6.28, 1.52, 1.45)
      ctx.fillStyle = 'white'
      ctx.font = '1.15px sans-serif'
      ctx.fillText('♿', 0.46, -5.16)
    }
    ctx.restore()
  }
  // A footpath can end on a road graph node. Keep its rounded cap and
  // the concrete under the asphalt, then paint the surveyed crossings last.
  for (const k of ['path', 'steps', 'road']) {
    ctx.strokeStyle = mask ? '#fff' : palette[k]
    for (const pass of detail ? ['border', 'fill', 'lines'] : ['fill'])
      for (const p of data.paths)
        if (p.k === k) {
          // The sidewalk centerlines traversing this junction define crossings.
          // Leave asphalt under the zebra stripes, and retain the original mask.
          if (!mask && p.crossing) continue
          if (
            !mask &&
            p.k === 'path' &&
            p.p.length === 6 &&
            ((p.p[2] === -351.5 && p.p[3] === -232.4) || (p.p[2] === -349 && p.p[3] === -252.6))
          )
            continue
          const pts = toPts(p.p)
          ctx.lineWidth = ((p.paintWidth ?? p.w) + (mask ? 2 : 0)) * s
          ctx.beginPath()
          ctx.moveTo(X(pts[0][0]), Z(pts[0][1]))
          for (const q of pts) ctx.lineTo(X(q[0]), Z(q[1]))
          // A mapped stair line can include the entire flat approach. Only
          // the physical stair meshes should show individual tread edges.
          if (k === 'steps' && !mask) {
            if (pass === 'fill') {
              ctx.save()
              ctx.lineCap = 'butt'
              ctx.strokeStyle = palette.path
              ctx.stroke()
              ctx.restore()
            }
            continue
          }
          if (pass === 'border') {
            ctx.save()
            if (k === 'road') {
              ctx.strokeStyle = '#b1a592'
              ctx.lineWidth += 0.72 * s
              ctx.stroke()
              ctx.strokeStyle = '#414958'
              ctx.lineWidth -= 0.48 * s
              ctx.stroke()
            } else {
              ctx.strokeStyle = '#957e65'
              ctx.lineWidth += 0.23 * s
              ctx.stroke()
            }
            ctx.restore()
          }
          if (pass === 'fill') {
            if (!mask && p.surface === 'brick') {
              ctx.save()
              ctx.strokeStyle = '#b47e68'
              ctx.stroke()
              if (detail) {
                ctx.lineCap = 'butt'
                ctx.setLineDash([0.031 * s, 0.31 * s])
                ctx.strokeStyle = '#956e5c'
                ctx.stroke()
              }
              ctx.restore()
            } else ctx.stroke()
          }
          if (
            pass === 'lines' &&
            k === 'road' &&
            p.w >= 7.1 &&
            !pts.some(([x, z]) => x === -429.6 && z === -353.6)
          ) {
            ctx.save()
            ctx.lineWidth = 0.14 * s
            ctx.lineCap = 'butt'
            const broadway = p.p[0] === -1131.7 && p.p[3] < 738
            const wilder = [-1221.9, -1174.3, -1161.2].includes(p.p[0]) && p.w === 12.2
            if (broadway || wilder) {
              // The blue crossings interrupt both yellow lines and Broadway's
              // bike lane stripes. Stop the lane paint before the junction.
              for (const off of broadway
                ? [-4.06, -3.56, -0.15, 0.15, 3.56, 4.06]
                : [-0.15, 0.15]) {
                ctx.strokeStyle = Math.abs(off) < 1 ? '#efc263' : '#f5f1de'
                ctx.beginPath()
                for (let i = 1; i < pts.length; i++) {
                  const [x, z] = pts[i - 1],
                    [a, b] = pts[i],
                    len = Math.hypot(a - x, b - z)
                  if (!len) continue
                  const dx = (a - x) / len,
                    dz = (b - z) / len
                  const start = broadway && i === 1 ? 6 : 0,
                    end = wilder && a === -1131.7 ? 6 : 0
                  ctx.moveTo(X(x - dz * off + dx * start), Z(z + dx * off + dz * start))
                  ctx.lineTo(X(a - dz * off - dx * end), Z(b + dx * off - dz * end))
                }
                ctx.stroke()
              }
            } else {
              ctx.strokeStyle = p.divided ? '#f5f1de' : '#efd191'
              ctx.setLineDash([3.7 * s, 4 * s])
              ctx.stroke()
            }
            ctx.restore()
          }
        }
  }
  // Continuous cast concrete up to the doors. Repeat the actual court
  // outline in both map scales, including over the path centre lines.
  if (!mask) {
    for (const a of data.areas)
      if (a.surface === 'court') {
        ctx.save()
        ctx.beginPath()
        a.rings.map(toPts).forEach(ring)
        ctx.fillStyle = '#cfc4b5'
        ctx.fill()
        if (detail) {
          ctx.clip()
          ctx.scale(s, s)
          ctx.translate(-x0, -z0)
          ctx.strokeStyle = '#aa9e90'
          ctx.lineWidth = 0.055
          ctx.beginPath()
          if (a.rings[0][1] < 0) {
            const [x, z] = a.rings[0]
            if (x === -576.4 && z === -511.8) {
              ctx.save()
              ctx.translate(-619.7, -520.6)
              ctx.rotate(0.61 - Math.PI / 2)
              ctx.lineWidth = 0.58
              ctx.strokeStyle = '#827e79'
              ctx.moveTo(5, 0)
              ctx.bezierCurveTo(6, 11, 5, 24, 0.1, 40)
              ctx.moveTo(14, 6)
              ctx.bezierCurveTo(16, 15, 16, 27, 12, 42)
              ctx.stroke()
              ctx.restore()
              ctx.beginPath()
            }
            ctx.translate(x, z)
            ctx.rotate(0.57)
            for (let i = -48; i <= 48; i += 2.4) {
              ctx.moveTo(i, -48)
              ctx.lineTo(i, 48)
              ctx.moveTo(-48, i)
              ctx.lineTo(48, i)
            }
          } else {
            for (let x = -1320; x < -1150; x += 2.5) {
              ctx.moveTo(x, 500)
              ctx.lineTo(x + 40, 700)
            }
            for (let z = 500; z < 710; z += 2.5) {
              ctx.moveTo(-1320, z)
              ctx.lineTo(-1120, z - 40)
            }
          }
          ctx.stroke()
        }
        ctx.restore()
      }
    paintFields(ctx, x0, z0, s, detail)
    paintCourts(ctx, x0, z0, s, detail)
    paintStreets(ctx, field, s, detail, palette.road)
    for (const a of data.areas)
      if (a.surface === 'construction') {
        ctx.save()
        ctx.beginPath()
        a.rings.map(toPts).forEach(ring)
        ctx.fillStyle = '#a08b74'
        ctx.fill()
        ctx.clip()
        ctx.lineWidth = 0.38 * s
        ctx.strokeStyle = '#806f5c'
        for (let x = -500; x < -350; x += 7) {
          ctx.beginPath()
          ctx.moveTo(X(x), Z(-800))
          ctx.lineTo(X(x + 45), Z(-630))
          ctx.stroke()
        }
        ctx.restore()
      }
  }
  ctx.restore()
  paintLydon(ctx, x0, z0, s, detail, mask)
  paintCorner(ctx, x0, z0, s, detail, mask)
  // Extend the Fox sidewalk to the curved curb, with the fire lane
  // markings painted on the graded road rather than floating above it.
  if (!detail || (Math.abs(x0 + 72 + 37) < 99 && Math.abs(z0 + 72 + 411) < 99)) {
    ctx.save()
    ctx.translate(X(-38.9), Z(-413.9))
    ctx.scale(s, s)
    ctx.rotate(Math.atan2(9.7, -3.1))
    ctx.scale(1, -1)
    const edge = (u) => 8.7 - 0.078 * (u + 1.6)
    ctx.beginPath()
    for (const q of [
      [-8, 3.8],
      [-7.5, 7.85],
      [-1.6, 8.7],
      [16.5, 7.29],
      [21, 5.5],
      [21, 4.3],
      [0, 4.45],
    ])
      ctx.lineTo(...q)
    ctx.closePath()
    ctx.fillStyle = mask ? '#fff' : palette.path
    ctx.fill()
    if (!mask && detail) {
      ctx.save()
      ctx.clip()
      ctx.strokeStyle = '#a39783'
      ctx.lineWidth = 0.063
      for (let u = -7; u <= 20; u += 2) {
        ctx.beginPath()
        ctx.moveTo(u, 3.2)
        ctx.lineTo(u, 9)
        ctx.stroke()
      }
      ctx.restore()
      ctx.translate(0, edge(0))
      ctx.rotate(-0.078)
      ctx.fillStyle = '#e9bf55'
      ctx.fillRect(-1.45, 1.12, 17.7, 0.11)
      for (const u of [-1.4, 6.4, 14.4]) {
        ctx.beginPath()
        ctx.moveTo(u, 0.08)
        ctx.lineTo(u + 1.22, 1.16)
        ctx.lineWidth = 0.115
        ctx.strokeStyle = '#e9bf55'
        ctx.stroke()
      }
      ctx.scale(-0.01, -0.01)
      ctx.textAlign = 'center'
      ctx.font = 'bold 76px sans-serif'
      ctx.fillText('NO  PARKING', -312, -33)
      ctx.fillText('FIRE  LANE', -1110, -33)
    }
    ctx.restore()
  }
  // Cumnock's paved forecourt joins the existing walk at the stair axis.
  ctx.save()
  ctx.translate(X(-547.45), Z(-579.55))
  ctx.scale(s, s)
  ctx.rotate(Math.atan2(-6.1, -6.1))
  ctx.fillStyle = mask ? 'white' : '#cfaa8e'
  ctx.fillRect(-5.86, -13, 11.72, 7.5)
  if (!mask && detail) {
    ctx.fillStyle = '#99765d'
    for (let i = 0; i < 36; i++) {
      const v = -13 + i * 0.21
      ctx.fillRect(-5.86, v, 11.72, 0.021)
      for (let u = -5.86 + (i % 2) * 0.21; u < 5.86; u += 0.42) ctx.fillRect(u, v, 0.018, 0.21)
    }
  }
  ctx.restore()
}

export function paintDetail(
  dc,
  {
    center,
    paths,
    skylineRoads,
    areas,
    blocks,
    shadeTrees,
    sx,
    sz,
    shade,
    dynamic,
    season,
    palette,
  },
) {
  const detail = dc.canvas,
    span = 144,
    ds = detail.width / span
  const x0 = center.x - span / 2,
    z0 = center.y - span / 2
  dc.fillStyle = palette.ground
  dc.fillRect(0, 0, detail.width, detail.height)
  paint(dc, { paths, areas, skylineRoads }, { x0, z0 }, ds, false, palette, true)
  dc.save()
  dc.scale(ds, ds)
  dc.translate(-x0, -z0)
  dc.globalAlpha = shade * (dynamic ? 0.21 : 1)
  dc.fillStyle = 'rgba(22,37,72,.33)'
  for (const b of blocks) {
    const q = b.rings[0],
      dx = b.h * sx,
      dz = b.h * sz
    dc.beginPath()
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i],
        z = q[i + 1],
        u = q[(i + 2) % q.length],
        v = q[(i + 3) % q.length]
      if ((v - z) * dx - (u - x) * dz <= 0) continue
      dc.moveTo(x, z)
      dc.lineTo(u, v)
      dc.lineTo(u + dx, v + dz)
      dc.lineTo(x + dx, z + dz)
      dc.closePath()
    }
    dc.fill()
  }
  for (const [x, z, , h] of shadeTrees) {
    if (Math.abs(x - center.x) > 85 || Math.abs(z - center.y) > 85) continue
    dc.globalAlpha = shade * (dynamic ? 0.21 : 1)
    dc.fillStyle = '#14214046'
    dc.beginPath()
    dc.ellipse(
      x + sx * (h || 7) * 0.58,
      z + sz * (h || 7) * 0.58,
      2.7 + Math.hypot(sx, sz) * 1.42,
      2.45,
      Math.atan2(sz, sx),
      0,
      Math.PI * 2,
    )
    dc.fill()
    if (season !== 0) continue
    dc.globalAlpha = 0.83
    const seed = rng(Math.floor((x + 1600) * 73 + (z + 1800) * 39))
    for (let i = 0; i < 72; i++) {
      dc.fillStyle = ['#cb7c32', '#b94f2999', '#e1a542', '#8b512887'][i % 4]
      dc.beginPath()
      dc.ellipse(
        x + (seed() - 0.5) * 9,
        z + (seed() - 0.5) * 9,
        0.09,
        0.046,
        seed() * 3,
        0,
        Math.PI * 2,
      )
      dc.fill()
    }
  }
  dc.restore()
}
