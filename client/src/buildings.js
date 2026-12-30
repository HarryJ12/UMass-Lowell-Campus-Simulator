// buildings.js: every ordinary building, extruded from its OSM footprint.
//
// - Each building stands on a level pad: the median ground height along its outline. Walls start below the lowest
//   ground point so nothing floats on a slope; facade details are measured from the pad so doors and floors line up.
// - Flat roofs get a parapet. roof:shape gabled / hipped / pyramidal get a simple pitched roof over the footprint's
//   minimum-area rectangle (only when the footprint is close to that rectangle; otherwise flat).
// - Everything is batched into ~250 m chunks: one merged geometry and one draw call per chunk, all sharing ONE
//   ShaderMaterial. The shader draws windows, floor lines, a base course and a cornice band from per-vertex attributes
//   (no textures, no extra geometry), and fades the detail out with distance before it can shimmer.
// - Landmark ids (src/landmarks/) are skipped here; they still collide via their footprint.
import { yieldIfBusy } from './startup.js'
import * as THREE from 'three'
import { finishes, skylinePeak } from './skyline.js'
import { U, LIGHT, FOG, palette } from './look.js'
import { toPts, hash, area, Grid } from './geom.js'

const CHUNK = 250
const SMALL = new Set([
  'house',
  'detached',
  'semidetached_house',
  'terrace',
  'bungalow',
  'shed',
  'garage',
  'hut',
  'cabin',
])

// Per vertex: position, normal, color, aFac (u along the wall, v above the pad, wall top above the pad, kind),
// aStyle (floor height, window width, bay width, span of whole bays). kind 0 = roof, 1 = facade, 2 = plain wall, 3 = siding, 4 = garage, -1 = skyline detail.
class Batch {
  constructor() {
    this.indices = []
    this.P = []
    this.N = []
    this.C = []
    this.F = []
    this.S = []
    this.doors = []
  }
  tri(verts, n, col, fac = [], style = NO_STYLE) {
    const i = this.P.length / 3
    if (verts.length === 4) this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    else for (let k = 0; k < verts.length; k++) this.indices.push(i + k) // verts: [[x, y, z], [u, v]?]
    for (const [p, uv] of verts) {
      this.P.push(...p)
      this.N.push(...n)
      this.C.push(...col)
      this.F.push(uv ? uv[0] : 0, uv ? uv[1] : 0, fac[0] ?? 0, fac[1] ?? 0)
      this.S.push(...style)
      this.doors.push(...(fac[2] || NO_DOORS))
    }
  }
  quad(a, b, c, d, n, col, fac, style) {
    this.tri([a, b, c, d], n, col, fac, style)
  }
  mesh(material) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3))
    g.setIndex(this.indices)
    g.setAttribute(
      'normal',
      new THREE.Int16BufferAttribute(
        Int16Array.from(this.N, (v) => Math.round(32767 * Math.max(-1, Math.min(1, v)))),
        3,
        true,
      ),
    )
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3))
    g.setAttribute('aFac', new THREE.Float32BufferAttribute(this.F, 4))
    g.setAttribute('aStyle', new THREE.Float32BufferAttribute(this.S, 4))
    g.setAttribute('aDoor', new THREE.Float32BufferAttribute(this.doors, 4))
    g.computeBoundingSphere()
    return new THREE.Mesh(g, material)
  }
}
const NO_DOORS = [0, -1, 0, -1]
const NO_STYLE = [3.6, 0, 1, 0]
const rgb = (hex, k = 1) => {
  const c = new THREE.Color(hex)
  return [c.r * k, c.g * k, c.b * k]
}

// Outward wall normal of edge a->b (outer rings are counter-clockwise in x/z, holes the other way; fetch_campus.py
// orients them), so this points away from the solid for both.
const outward = (a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz) || 1
  return [dz / L, 0, -dx / L]
}

// Miter-offset a ring by d metres toward its solid side.
function inset(r, d) {
  return r.map((p, i) => {
    const n1 = outward(r[(i - 1 + r.length) % r.length], p),
      n2 = outward(p, r[(i + 1) % r.length])
    let mx = n1[0] + n2[0],
      mz = n1[2] + n2[2]
    const ml = Math.hypot(mx, mz) || 1
    mx /= ml
    mz /= ml
    const k = d / Math.max(0.5, mx * n1[0] + mz * n1[2])
    return [p[0] - mx * k, p[1] - mz * k]
  })
}

// Walls of one ring from y0 to y1. Window bays are centred on each wall, so corners never cut a window in half.
function walls(B, r, y0, y1, base, top, col, kind, style, entries = []) {
  const bay = style[2]
  for (let i = 0; i < r.length; i++) {
    const a = r[i],
      b = r[(i + 1) % r.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 0.05) continue
    const count = Math.max(0, Math.floor((L - 1) / bay)),
      o = (L - count * bay) / 2,
      st = [style[0], style[1], bay, count * bay]
    const gaps = NO_DOORS.slice()
    let j = 0
    for (const [edge, t, width] of entries)
      if (edge === i) {
        gaps[j++] = L * t - o
        gaps[j++] = width * 0.48 + style[1] * 0.5
      }
    const v0 = y0 - base,
      v1 = y1 - base
    B.quad(
      [
        [a[0], y0, a[1]],
        [-o, v0],
      ],
      [
        [b[0], y0, b[1]],
        [L - o, v0],
      ],
      [
        [b[0], y1, b[1]],
        [L - o, v1],
      ],
      [
        [a[0], y1, a[1]],
        [-o, v1],
      ],
      outward(a, b),
      col,
      [top, kind, gaps],
      st,
    )
  }
}

function cap(B, rings, y, col) {
  const V = THREE.Vector2,
    contour = rings[0].map((p) => new V(p[0], p[1])),
    holes = rings.slice(1).map((r) => r.map((p) => new V(p[0], p[1])))
  const all = [contour, ...holes].flat()
  for (const f of THREE.ShapeUtils.triangulateShape(contour, holes))
    B.tri(
      f.map((i) => [[all[i].x, y, all[i].y]]),
      [0, 1, 0],
      col,
    )
}

// Minimum-area rectangle over the convex hull edges: [cx, cz, ux, uz (long axis), L, W].
function obb(r) {
  let best = null
  for (let i = 0; i < r.length; i++) {
    const a = r[i],
      b = r[(i + 1) % r.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 0.5) continue
    const ux = (b[0] - a[0]) / L,
      uz = (b[1] - a[1]) / L
    let s0 = Infinity,
      s1 = -Infinity,
      t0 = Infinity,
      t1 = -Infinity
    for (const p of r) {
      const s = p[0] * ux + p[1] * uz,
        t = -p[0] * uz + p[1] * ux
      s0 = Math.min(s0, s)
      s1 = Math.max(s1, s)
      t0 = Math.min(t0, t)
      t1 = Math.max(t1, t)
    }
    if (!best || (s1 - s0) * (t1 - t0) < best.A)
      best = {
        A: (s1 - s0) * (t1 - t0),
        ux,
        uz,
        s: (s0 + s1) / 2,
        t: (t0 + t1) / 2,
        L: s1 - s0,
        W: t1 - t0,
      }
  }
  const { ux, uz, s, t } = best,
    cx = s * ux - t * uz,
    cz = s * uz + t * ux
  return best.L >= best.W
    ? [cx, cz, ux, uz, best.L, best.W, best.A]
    : [cx, cz, -uz, ux, best.W, best.L, best.A]
}

// Gabled, hipped or pyramidal roof over the rectangle, ridge along the long axis, 0.4 m overhang.
function pitchedRoof(B, box, shape, eave, rise, wallCol, roofCol, base) {
  const [cx, cz, ux, uz, L0, W0] = box,
    ov = 0.4,
    L = L0 / 2 + ov,
    W = W0 / 2 + ov
  const at = (s, t, y) => [cx + ux * s - uz * t, eave + y, cz + uz * s + ux * t]
  const half = shape === 'gabled' ? L : shape === 'pyramidal' ? 0 : Math.max(0, L - W)
  const ridge = rise * (W / (W0 / 2)) // the overhang continues the slope down past the eave line
  const yE = rise - ridge
  const face = (a, b, c, d) => {
    // planar quad (or triangle when c == d), normal from its corners
    const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),
      e2 = new THREE.Vector3(...c).sub(new THREE.Vector3(...a))
    let n = e1.cross(e2).normalize()
    if (n.y < 0) n.negate()
    B.tri([[a], [b], [c]], n.toArray(), roofCol)
    if (c !== d) B.tri([[a], [c], [d]], n.toArray(), roofCol)
  }
  const r0 = at(-half, 0, rise),
    r1 = at(half, 0, rise)
  face(at(-L, -W, yE), at(L, -W, yE), r1, r0)
  face(at(L, W, yE), at(-L, W, yE), r0, r1)
  if (shape === 'gabled') {
    // gable end walls, on the wall plane
    for (const sgn of [-1, 1]) {
      const a = at((sgn * L0) / 2, -W0 / 2, 0),
        b = at((sgn * L0) / 2, W0 / 2, 0),
        c = at((sgn * L0) / 2, 0, rise)
      B.tri(
        [
          [a, [0, a[1] - base]],
          [b, [0, b[1] - base]],
          [c, [0, c[1] - base]],
        ],
        [ux * sgn, 0, uz * sgn],
        wallCol,
        [0, 2],
      )
    }
  } else {
    face(at(L, -W, yE), at(L, W, yE), r1, r1)
    face(at(-L, W, yE), at(-L, -W, yE), r0, r0)
  }
}

// Split each footprint triangle at the ridge/hips. This keeps the eaves
// on the actual walls, including L-shaped homes and narrow rear wings.
// The roof height is the minimum of two (gable) or four (hip) planes.
function neighborhoodRoof(B, rings, eave, rise, type, roof, wall) {
  const [x, z, u, v, L, W] = obb(rings[0])
  const span = type === 2 ? L : W
  const planes =
    type === 2
      ? [
          [u, v],
          [-u, -v],
        ]
      : [
          [-v, u],
          [v, -u],
        ]
  if (type === 3) planes.push([u, v], [-u, -v])
  const slope = (2 * rise) / span
  function level(i, p) {
    const [dx, dz] = planes[i]
    return slope * ((i >= 2 ? L : span) / 2 + dx * (p[0] - x) + dz * (p[1] - z))
  }
  // Keep the part of a polygon where plane i is below plane j.
  function clip(poly, i, j) {
    const out = []
    let a = poly.at(-1),
      da = level(i, a) - level(j, a)
    for (const p of poly) {
      const dp = level(i, p) - level(j, p)
      if ((da < 0 && dp > 0) || (da > 0 && dp < 0)) {
        const t = da / (da - dp)
        out.push([a[0] + t * (p[0] - a[0]), a[1] + t * (p[1] - a[1])])
      }
      if (dp <= 0) out.push(p)
      a = p
      da = dp
    }
    return out
  }
  const [outline, ...holes] = rings.map((r) => r.map((p) => new THREE.Vector2(...p)))
  const points = rings.flat(),
    faces = THREE.ShapeUtils.triangulateShape(outline, holes)
  for (const [i, [dx, dz]] of planes.entries()) {
    const n = new THREE.Vector3(-dx * slope, 1, -dz * slope).normalize().toArray()
    const at = (p) => [[p[0], eave + level(i, p), p[1]]]
    for (const face of faces) {
      let poly = face.map((k) => points[k])
      for (let j = 0; j < planes.length && poly.length >= 3; j++)
        if (j !== i) poly = clip(poly, i, j)
      for (let k = 2; k < poly.length; k++)
        B.tri([at(poly[0]), at(poly[k - 1]), at(poly[k])], n, roof)
    }
    // Close the gable end on each piece, splitting at the same ridges.
    for (const r of rings)
      for (let k = 0; k < r.length; k++) {
        const a = r[k],
          b = r[(k + 1) % r.length]
        let lo = 0,
          hi = 1
        for (let j = 0; j < planes.length; j++)
          if (j !== i) {
            const da = level(i, a) - level(j, a),
              db = level(i, b) - level(j, b)
            if (da > 0 && db > 0) {
              hi = 0
              break
            }
            if (da > 0) lo = Math.max(lo, da / (da - db))
            if (db > 0) hi = Math.min(hi, da / (da - db))
          }
        if (hi <= lo) continue
        const along = (t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
        const p = along(lo),
          q = along(hi)
        if (Math.max(level(i, p), level(i, q)) < 0.001) continue
        B.quad([[p[0], eave, p[1]]], [[q[0], eave, q[1]]], at(q), at(p), outward(a, b), wall)
      }
  }
}

export async function buildBuildings(data, heightAt, skip = new Set(), plans = {}) {
  const chunks = new Map(),
    grid = new Grid(16),
    records = []
  let extruded = 0
  const wallBase = new THREE.Color(palette.wall),
    hsl = {}
  wallBase.getHSL(hsl)
  let batch = 0
  for (const b of data.buildings.concat(data.scenery || [])) {
    if (++batch % 64 === 0) await yieldIfBusy()
    const rings = b.rings.map(toPts),
      outer = rings[0]
    // level pad: median ground along the outline (sampled every ~4 m)
    const g = []
    for (let i = 0; i < outer.length; i++) {
      const p = outer[i],
        q = outer[(i + 1) % outer.length],
        n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4))
      for (let k = 0; k < n; k++)
        g.push(heightAt(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n))
    }
    g.sort((x, y) => x - y)
    const base = g[g.length >> 1],
      foot = g[0] - 0.6,
      top = base + b.h
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity
    for (const ring of rings)
      for (const [x, z] of ring) {
        x0 = Math.min(x0, x)
        z0 = Math.min(z0, z)
        x1 = Math.max(x1, x)
        z1 = Math.max(z1, z)
      }
    const rec = {
      id: b.id,
      name: b.name,
      portals: plans[b.id] || [],
      rings,
      base,
      top,
      h: b.h,
      box: [x0, z0, x1, z1],
    }
    // Keep a solid exterior at the boundary for the camera and player,
    // but never send a scenery record to the entrance or directory builders.
    const scenery = !!b.profile
    if (scenery) {
      rec.scenery = true
      rec.portals = []
    } else records.push(rec)
    grid.add(rec, x0, z0, x1, z1)
    if (skip.has(b.id)) continue
    extruded++

    const key = `${Math.floor((x0 + x1) / 2 / CHUNK)},${Math.floor((z0 + z1) / 2 / CHUNK)}`
    if (!chunks.has(key)) chunks.set(key, new Batch())
    const B = chunks.get(key),
      j = hash(b.id)
    ;(B.members ??= []).push(rec)
    const [roofType, riseEstimate, tone, house] = b.profile || []
    const residential = scenery ? house : b.h < 10 && area(outer) < 380
    const colors = residential
      ? ['#c8b398', '#abb4ab', '#e5d7b8', '#a5b0ba', '#c5b7ad', '#b37e65']
      : ['#ab5d46', '#a65944', '#92493a', '#c6a082', '#a56852', '#bc7655', '#b1a999']
    const wall =
      scenery && finishes[b.id]
        ? rgb(finishes[b.id])
        : rgb(colors[Math.floor(j * colors.length)], 0.88 + hash(b.id + 'tone') * 0.24)
    // facade grammar: floor height from levels, window size and rhythm varied per building
    const small = house || SMALL.has(b.kind),
      fh = b.lv ? Math.min(5, Math.max(2.8, (b.h - 1.5) / b.lv)) : small ? 2.9 : 3.6
    const ww = small ? 1.0 : 1.2 + hash(b.id + 'w') * 0.8,
      style = [fh, ww, ww + (small ? 1.8 : 1.1 + hash(b.id + 'b') * 1.4), 0]

    const mill = /\bMills?\b/.test(b.name || '')
    if (mill) {
      style[0] = b.h / Math.max(2, Math.round(b.h / 4.3))
      style[1] = 1.7
      style[2] = 3.17
    }
    if (scenery) {
      // Roof luminance comes from the aerial crop. Clamp tree shadows and
      // sun glare before tinting slate, asphalt and membrane materials.
      const roof = rgb(
        roofType ? '#555963' : '#797e83',
        tone ? Math.min(1.62, Math.max(0.62, (tone / 99) ** 1.5)) : 1,
      )
      const rise = riseEstimate || 0,
        eave = top - rise
      const floors = b.lv || Math.max(1, Math.round((b.h - rise) / (house ? 3.04 : 3.68)))
      style[0] = (b.h - rise) / floors
      if (house) {
        style[1] = 0.93 + j * 0.21
        style[2] = 2.5 + j * 0.59
      }
      const garage = b.id === 'w98059986'
      if (garage) {
        style[0] = b.h / 5
        style[1] = 5.4
        style[2] = 6.3
      }
      // A painted front door uses the original inferred street edge,
      // without a doorway mesh, entry target, stair or interaction.
      for (const r of rings)
        walls(
          B,
          r,
          foot,
          eave,
          base,
          eave - base,
          wall,
          garage ? 4 : house ? 3 : 1,
          style,
          house && r === outer ? plans[b.id]?.slice(0, 1) : [],
        )
      if (roofType) neighborhoodRoof(B, rings, eave, rise, roofType, roof, wall)
      else cap(B, rings, top, roof)
      for (const [r, up] of b.upper || []) {
        if (roofType) break
        walls(B, r, top, top + up, base, b.h + up, rgb('#909598'), 2, NO_STYLE)
        cap(B, [r], top + up, roof)
        rec.top = Math.max(rec.top, top + up)
      }
      rec.top = Math.max(rec.top, skylinePeak(B, b.id, top, rgb))
      continue
    }
    const shape = b.roof || (residential && b.h > 4 ? (j > 0.45 ? 'gabled' : 'hipped') : null)
    const box =
      shape &&
      outer.some(
        (p, i) =>
          Math.hypot(
            p[0] - outer[(i + 1) % outer.length][0],
            p[1] - outer[(i + 1) % outer.length][1],
          ) > 0.5,
      )
        ? obb(outer)
        : null
    const pitched = box && rings.length === 1 && area(outer) / box[6] > 0.72
    if (pitched) {
      const rise = Math.min(
          (box[5] / 2) * Math.tan(THREE.MathUtils.degToRad(small ? 35 : 28)),
          b.h * 0.45,
        ),
        eave = top - rise
      for (const r of rings)
        walls(B, r, foot, eave, base, eave - base, wall, 1, style, r === outer ? plans[b.id] : [])
      pitchedRoof(B, box, shape, eave, rise, wall, rgb(palette.roofPitched, 0.92 + j * 0.16), base)
    } else if (area(outer) > 80) {
      // flat roof with a 0.7 m parapet
      const par = top + 0.7,
        trim = rgb(palette.trim),
        ins = rings.map((r) => inset(r, 0.3))
      for (const r of rings)
        walls(B, r, foot, par, base, par - base, wall, 1, style, r === outer ? plans[b.id] : [])
      for (const r of ins) walls(B, [...r].reverse(), top, par, base, 0, trim, 2, NO_STYLE) // inner face, facing the roof
      rings.forEach((r, k) => {
        const s = ins[k] // parapet top
        for (let i = 0; i < r.length; i++) {
          const n = (i + 1) % r.length
          B.quad(
            [[r[i][0], par, r[i][1]]],
            [[r[n][0], par, r[n][1]]],
            [[s[n][0], par, s[n][1]]],
            [[s[i][0], par, s[i][1]]],
            [0, 1, 0],
            trim,
          )
        }
      })
      cap(B, ins, top, rgb(palette.roof, 0.94 + j * 0.12))
      for (const [ring, rise] of b.upper || []) {
        walls(B, ring, top, top + rise, top, rise, rgb('#9a9690'), 2, NO_STYLE)
        cap(B, [ring], top + rise, rgb('#c6c4b9'))
        rec.top = Math.max(rec.top, top + rise)
      }
      if (mill) {
        const stone = rgb('#c1ac90'),
          soot = rgb('#61392f')
        for (let i = 0; i < outer.length; i++) {
          const a = outer[i],
            b = outer[(i + 1) % outer.length],
            n = outward(a, b)
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
            bay = style[2],
            floors = Math.round((top - base) / style[0])
          const count = Math.floor((len - 1) / bay)
          if (count < 1) continue
          function trim(center, width, level, depth, height, color) {
            function pt(u, d) {
              return [a[0] - n[2] * u + n[0] * d, a[1] + n[0] * u + n[2] * d]
            }
            const left = center - width * 0.5,
              right = center + width * 0.5
            const vertex = (u, y, d) => {
              const [x, z] = pt(u, d)
              return [[x, y, z]]
            }
            const y = level + height
            const l = vertex(left, y, depth),
              r = vertex(right, y, depth)
            B.quad(vertex(left, level, depth), vertex(right, level, depth), r, l, n, color, [0, 2])
            B.quad(l, r, vertex(right, y, -0.02), vertex(left, y, -0.02), [0, 1, 0], color, [0, 2])
          }
          trim(len / 2, len, top - 0.36, 0.3, 0.33, soot)
          for (let k = 0; k < count; k++) {
            const u = (len - count * bay) / 2 + (k + 0.5) * bay
            for (let f = 0; f < floors; f++) {
              if (
                !f &&
                plans[b.id]?.some(
                  ([edge, t, w]) => edge === i && Math.abs(u - len * t) < w * 0.5 + 1.02,
                )
              )
                continue
              const y = base + style[0] * f
              trim(u, 2.02, y + style[0] * 0.3 - 0.14, 0.21, 0.14, stone)
              if (f === floors - 1) trim(u, 1.97, y + style[0] * 0.82, 0.12, 0.19, soot)
            }
          }
        }
      }
    } else {
      for (const r of rings)
        walls(B, r, foot, top, base, top - base, wall, 1, style, r === outer ? plans[b.id] : [])
      cap(B, rings, top, rgb(palette.roof))
    }
  }

  const material = buildingMaterial(),
    group = new THREE.Group()
  let triangles = 0
  for (const B of chunks.values()) {
    await yieldIfBusy()
    const m = B.mesh(material)
    for (const rec of B.members) rec.roofMesh = m
    triangles += B.indices.length / 3
    group.add(m)
  }
  return {
    group,
    grid,
    records,
    material,
    stats: { buildings: extruded, chunks: chunks.size, drawCalls: chunks.size, triangles },
  }
}

// The ONE material for every extruded building. Restyle the facade here (window shapes, bands, glass) or add more
// window types keyed on an extra attribute; keep it a single shared material.
function buildingMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: {
      ...U,
      uTrim: { value: new THREE.Color(palette.trim) },
      uBase: { value: new THREE.Color(palette.base) },
      uGlass: { value: new THREE.Color(palette.glass) },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aFac, aStyle, aDoor;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle, vDoor;
      void main() {
        vWorld = position; vN = normal; vCol = color; vFac = aFac; vStyle = aStyle; vDoor=aDoor;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `${LIGHT}${FOG}
      uniform vec3 uTrim, uBase, uGlass, uSkyMid;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle, vDoor;
      void main() {
        vec3 n = normalize(vN), col = vCol; float glazing=0.;
        float u = vFac.x, v = vFac.y, top = vFac.z, kind = vFac.w;
        if (kind > 0.5) {
          float fw = max(fwidth(u), fwidth(v)) + 1e-4;
          float detail = 1.0 - smoothstep(0.22, 1.05, fw);                 // fade fine lines out with distance
          col = mix(col, uBase, 1.0 - smoothstep(0.55 - fw, 0.55 + fw, v)); // base course
          bool siding=kind>2.5&&kind<3.5;
          if(kind>3.5){
            float slot=abs(fract(u/vStyle.z)-.5);
            float row=fract(v/vStyle.x);
            if(u>0.&&u<vStyle.w&&slot<.43)
              col=row<.33?uTrim*.68:vec3(.043,.047,.054);
          }else if (kind < 1.5 || siding) {
            col = mix(col, uTrim, smoothstep(top - 0.5 - fw, top - 0.5 + fw, v)); // cornice band
            float fh = vStyle.x, ww = vStyle.y, bay = vStyle.z, span = vStyle.w;
            float fl = floor(v / fh), fy = v - fl * fh;
            col *= 1.0 - 0.08 * detail * step(0.5, fl) * (1.0 - smoothstep(0.05, 0.05 + fw, abs(fy - 0.06))); // floor lines
            float wh = fh * 0.52, cx = (fract(u / bay) - 0.5) * bay;
            vec2 q = abs(vec2(cx, fy - fh * 0.3 - wh * 0.5)) - vec2(ww, wh) * 0.5;
            float d = max(q.x, q.y), on = step(0.0, u) * step(u, span) * step(0.6, v) * step(v, top - 0.9);
            // Omit whole window bays intersecting a ground-floor portal.
            float center=u-cx;
            if(fl==0. && (abs(center-vDoor.x)<vDoor.y || abs(center-vDoor.z)<vDoor.w))on=0.;
            float glass = (1.0 - smoothstep(-fw*.46, fw*.46, d)) * on, frame = (1.0 - smoothstep(-fw, fw, d - 0.1)) * on - glass;
            glazing=glass;
            vec3 dir=normalize(cameraPosition-vWorld);
            float fresnel=pow(1.0-abs(dot(n,dir)),2.);
            vec3 g=mix(uGlass,uSkyMid,(.34*fresnel+.17*smoothstep(-.08,.42,-dir.y))*(1.-uNight));
            float blind=fract(fl*.81+floor(u/bay)*.417);
            // Window reveal, projected interior roomEdges and reflected skyline.
            float facing=max(.22,abs(dot(n,dir)));
            float offset=dot(dir.xz,vec2(n.z,-n.x))/facing;
            float roomEdge=abs(fract((u-offset*1.3)/bay)-.5);
            vec3 refl=reflect(-dir,n);
            float skyline=.06*sin(refl.x*28.)+.035*sin(refl.z*61.);
            float skyMix=smoothstep(-.03,.05,refl.y-skyline);
            g=mix(g*(.55+.55*blind),mix(vec3(.05,.074,.098),uSkyMid,skyMix),(.24+.37*fresnel)*(1.-uNight));
            g*=1.-.42*detail*smoothstep(.39,.49,roomEdge);
            g*=.65+.35*smoothstep(0.,.135+fw,-d);
            float lintel=1.-smoothstep(.03,.11+fw,abs(fy-fh*.69));
            g=mix(g,uTrim*.48,lintel*detail);
            if(blind>.72&&fy>fh*.52)g=mix(g,uTrim,.37);
            if(!siding){
              float course=floor(v*10.);
              vec2 brick=fract(vec2(u*3.8+mod(course,2.)*.5,v*10.));
              float fired=fract(sin(dot(floor(vec2(u*3.8+mod(course,2.)*.5,v*10.)),vec2(4.12,73.19)))*4245.);
              col*=1.+.19*(fired-.5)*(1.-smoothstep(.02,.09,fw));
              col*=1.-.13*detail*(1.-smoothstep(.0,.06,min(brick.x,brick.y)))*(1.-smoothstep(.01,.09,fw));
            }else{
              // Lapped siding and double-hung sashes on the smaller houses.
              float seam=fract(v*5.4);
              col*=1.-.17*(1.-smoothstep(.02,.18,seam))*(1.-smoothstep(.025,.16,fw));
              float rail=1.-smoothstep(.025,.055+fw,abs(fy-fh*.56));
              g=mix(g,uTrim*.84,rail*detail);
              col=mix(col,uTrim,.8*smoothstep(top-.27-fw,top-.22+fw,v));
            }
            float mullion=(1.-smoothstep(.025,.04+fw,abs(cx)))*detail;
            float litWindow=step(.62,fract(dot(floor(vWorld.xz*.1),vec2(.417,.379))+fl*.81+floor(u/bay)*.17));
            g=mix(g*(.73+.34*fy/fh),uTrim*.66,mullion);
            g+=vec3(3.9,1.8,.57)*litWindow*uNight*(1.-mullion);
            vec3 near = mix(mix(col, uTrim, frame), g, glass);
            if(siding&&vDoor.y>0.&&v>.08&&v<2.48){
              float dx=abs(u-vDoor.x);
              if(dx<.73)near=uTrim;
              if(dx<.59&&v<2.34)near=(dx<.41&&v>1.26&&v<2.19)?g:vec3(.086,.101,.114);
            }
            vec3 far = mix(col, g, on * ww * wh / (bay * fh) * 0.8);  // the average a distant facade reads as
            col = mix(far, near, detail) * (.73+.27*smoothstep(0.,5.,v));
          }
        }
        float sun=directSun(vWorld,n);
        vec3 lit=twoTone(col,n,sun);
        if(glazing<.5)lit=finishSurface(lit,n,vWorld,.81,.5,sun);
        gl_FragColor = vec4(fog(lit, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}
