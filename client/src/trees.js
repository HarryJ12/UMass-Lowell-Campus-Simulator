import { yieldIfBusy } from './startup.js'
import { compact } from './compact.js'
import { cornerPoint, cornerTrees } from './riversideCorner.js'
// trees.js: instanced trees.
//
// Two low-poly prototypes (a round broadleaf and a conifer), each one merged geometry. Trees are grouped into 118 m
// cells with one InstancedMesh per prototype per cell, so whole cells frustum-cull and far cells switch off. Each
// tree gets its own scale, rotation, hue and value (instanceColor), so a grove never looks stamped.
//
// Where they come from: OSM natural=tree points first. Woods are filled with clustered scatter (a jittered grid
// thinned by low-frequency noise, so you get groves and clearings, never an even grid); parks get a sparser scatter.
// Nothing lands on paths, roads, water, pitches, paving or inside buildings.
import { inLydonGarden, lydonGrove, walkAt } from './lydonWalk.js'
import { onCampus } from './campus.js'
import { roadClearance } from './curbs.js'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { U, palette, solidMaterial } from './look.js'
import { toPts, inside, rng } from './geom.js'

const CELL = 118,
  FAR = 700

// color = per-vertex shade; aTint = how much the per-tree colour applies (crown 1, trunk 0)
function part(geo, color, tint, smoothFrom = null) {
  if (geo.index) geo = geo.toNonIndexed()
  const n = geo.attributes.position.count,
    c = new Float32Array(n * 3),
    t = new Float32Array(n).fill(tint),
    p = geo.attributes.position
  const lo = new THREE.Box3().setFromBufferAttribute(p)
  for (let i = 0; i < n; i++) {
    if (tint === 1 && smoothFrom) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const f = 0.145 * Math.sin(x * 9 + y * 4) * Math.cos(z * 6 - x * 2)
      p.setXYZ(i, x * (1 + f), y + f * 1.7, z * (1 + f))
    }
    const k = tint ? 0.78 + (0.3 * (p.getY(i) - lo.min.y)) / (lo.max.y - lo.min.y || 1) : 1 // crowns darken toward the bottom
    c.set([color.r * k, color.g * k, color.b * k], i * 3)
  }
  if (smoothFrom) {
    // soft round shading: normals point out from the crown centre
    const nrm = geo.attributes.normal
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).sub(smoothFrom).normalize()
      nrm.setXYZ(i, v.x, v.y, v.z)
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  geo.setAttribute('aTint', new THREE.BufferAttribute(t, 1))
  // Keep the botanical card coordinates on all merged pieces.
  return geo
}

// Generate one cutout twig, shared by every near crown. Individual leaf
// luminance is stored separately from coverage so species tints stay intact.
function twig() {
  const canvas = document.createElement('canvas'),
    r = rng(974)
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  function limb(x, y, a, len, width) {
    const ex = x + Math.sin(a) * len,
      ey = y - Math.cos(a) * len
    ctx.strokeStyle = '#666'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(ex, ey)
    ctx.stroke()
    if (width > 1.2) {
      for (let i = 0; i < 7; i++) {
        const t = 0.2 + 0.127 * i
        limb(
          x + (ex - x) * t,
          y + (ey - y) * t,
          a + ((i % 2) * 2 - 1) * (0.57 + r() * 0.61),
          len * (0.54 - 0.23 * t),
          width * 0.42,
        )
      }
    } else
      for (let i = 0; i < 9; i++) {
        const t = 0.13 + r() * 0.97
        ctx.save()
        ctx.translate(x + (ex - x) * t, y + (ey - y) * t)
        ctx.rotate(a + (r() - 0.5) * 2.4)
        const l = 90 + Math.floor(r() * 165)
        ctx.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'
        ctx.beginPath()
        ctx.moveTo(0, 2)
        ctx.quadraticCurveTo(-12, -7, 0, -19)
        ctx.quadraticCurveTo(11, -9, 0, 2)
        ctx.fill()
        ctx.restore()
      }
  }
  limb(128, 253, -0.07, 187, 5)
  const t = new THREE.CanvasTexture(canvas)
  t.anisotropy = 2
  return t
}

// Branches fork in local space. Share the resulting skeleton between
// seasons, all instances and the leafless winter shadow pass.
function skeleton(trunk, stem, levels) {
  const wood = [stem(5.65)],
    random = rng(872),
    up = new THREE.Vector3(0, 1, 0)
  function grow(start, angle, rise, length, radius, depth) {
    const dir = new THREE.Vector3(Math.cos(angle), rise, -Math.sin(angle)).normalize()
    const center = start.clone().addScaledVector(dir, length * 0.5)
    const branch = new THREE.CylinderGeometry(radius * 0.51, radius, length, depth ? 5 : 3, 1, true)
    branch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir))
    wood.push(part(branch.translate(center.x, center.y, center.z), trunk, 0))
    if (depth > 0) {
      for (const side of [-1, 1]) {
        const fork = start.clone().addScaledVector(dir, length * (side < 0 ? 0.7 : 1))
        grow(
          fork,
          angle + side * (0.35 + random() * 0.69),
          rise * 0.68 + random() * 0.74,
          length * (0.56 + 0.16 * random()),
          radius * 0.58,
          depth - 1,
        )
      }
    }
  }
  for (let i = 0; i < 9; i++)
    grow(
      new THREE.Vector3(0, 2.06 + i * 0.38, 0),
      i * 2.4,
      0.64 + i * 0.084,
      1.87 - i * 0.055,
      0.119 - i * 0.004,
      levels,
    )
  return mergeGeometries(wood)
}

function prototypes() {
  const trunk = new THREE.Color(palette.trunk),
    white = new THREE.Color(1, 1, 1)
  const stem = (h) =>
    part(new THREE.CylinderGeometry(0.14, 0.22, h, 6).translate(0, h / 2, 0), trunk, 0)
  const blob = (r, x, y, z) =>
    part(
      new THREE.IcosahedronGeometry(r, 1).scale(1, 0.85, 1).translate(x, y, z),
      white,
      1,
      new THREE.Vector3(x * 0.65, (y + 4.0) * 0.5, z * 0.65),
    )
  const bare = skeleton(trunk, stem, 2),
    twigs = skeleton(trunk, stem, 0)
  const pieces = [bare, blob(1.87, 0, 5.8, 0)]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      y = 3.4 + i * 0.25
    pieces.push(blob(1.3 + (i % 3) * 0.19, 1.85 * Math.cos(a), y, -1.85 * Math.sin(a)))
  }
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      y = 3.32 + i * 0.145,
      r = 2.43 - 0.092 * (y - 3.6) ** 2
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    pieces.push(
      part(
        new THREE.IcosahedronGeometry(0.6 + 0.21 * Math.sin(i * 1.2), 0).translate(x, y, z),
        white,
        1,
        new THREE.Vector3(x * 0.6, y - 0.35, z * 0.6),
      ),
    )
  }
  const random = rng(372)
  for (let i = 0; i < 135; i++) {
    const a = i * 2.39996,
      y = 2.85 + 4.1 * random(),
      r = 2.82 - 0.34 * (y - 4.48) ** 2 + 0.46 * random()
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const dir = new THREE.Vector3(x, y - 4.1 + random() * 0.9, z).normalize()
    const plane = new THREE.PlaneGeometry(1.26 + random() * 0.7, 1.49 + random() * 0.72)
    plane.rotateY(random() * Math.PI)
    plane.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir),
    )
    plane.translate(x, y, z)
    pieces.push(part(plane, white, 2, new THREE.Vector3(x * 0.47, 4.14, z * 0.47)))
  }
  const broad = compact(mergeGeometries(pieces))
  broad.userData.shadowCore = compact(mergeGeometries([twigs, ...pieces.slice(1, 11)]))
  const cone = (r, h, y) => part(new THREE.ConeGeometry(r, h, 7).translate(0, y, 0), white, 1)
  const needles = [stem(4.6)]
  for (let j = 0; j < 10; j++) needles.push(cone(2.14 - j * 0.184, 1.95, 2.15 + 0.57 * j))
  const conifer = compact(mergeGeometries(needles))
  const pine = compact(mergeGeometries([stem(3), cone(2.15, 4.8, 3.54), cone(1.59, 4.8, 5.26)]))
  conifer.userData.shadowCore = pine
  // Smaller separated clusters keep gaps between snow-laden boughs.
  const boughs = [bare]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      reach = 2.05 - i * 0.115,
      y = 3.7 + i * 0.36
    const x = reach * Math.cos(a),
      z = -reach * Math.sin(a)
    boughs.push(blob(1.13 + (i % 3) * 0.11, x, y, z))
    const tip = new THREE.IcosahedronGeometry(0.78, 0)
      .scale(1, 0.84, 1)
      .translate(x * 1.33, y + 0.32, z * 1.33)
    boughs.push(part(tip, white, 1, new THREE.Vector3(x, y, z)))
  }
  const winter = compact(mergeGeometries(boughs))
  winter.userData.shadowCore = broad.userData.shadowCore
  return [broad, conifer, compact(bare), compact(twigs), pine, winter]
}

export async function buildTrees(data, heightAt, buildings, ground) {
  const r = rng(42),
    pts = []
  const inBuilding = (x, z) =>
    buildings.atEntry?.(x, z) || buildings.grid.at(x, z).some((b) => inside(b.rings, x, z))
  const free = (x, z) =>
    !ground.blocked(x, z) &&
    ![
      [0, 0],
      [2.5, 0],
      [-2.5, 0],
      [0, 2.5],
      [0, -2.5],
    ].some(([a, b]) => inBuilding(x + a, z + b))
  // Some mapped trunks are inside the painted road envelope. Snap to
  // the nearest clear verge, never put a solid trunk in a travel lane.
  const clear = roadClearance(data.paths.map((p) => (p.paintWidth ? { ...p, w: p.paintWidth } : p)))
  const offWalk = roadClearance(
    data.paths.filter((a) => a.k !== 'road').map((p) => ({ ...p, k: 'road' })),
  )
  tree: for (let i = 0; i < data.trees.length; i += 2) {
    const x = data.trees[i],
      z = data.trees[i + 1]
    if (inBuilding(x, z)) continue
    const kind = r() < 0.15 ? 1 : 0
    if (inLydonGarden(x, z)) continue
    if (clear(x, z, 0.45) && offWalk(x, z, 0.25)) {
      pts.push([x, z, kind])
      continue
    }
    for (let step = 1; step <= 10; step++)
      for (let j = 0; j < 16; j++) {
        const a = x + step * Math.cos((j * Math.PI) / 8),
          b = z + step * Math.sin((j * Math.PI) / 8)
        if (
          onCampus(a, b) &&
          clear(a, b, 0.55) &&
          free(a, b) &&
          !pts.some(([u, v]) => Math.hypot(u - a, v - b) < 2.6)
        ) {
          pts.push([a, b, kind])
          continue tree
        }
      }
  }

  await yieldIfBusy()
  const occupied = new Set(pts.map(([x, z]) => Math.round(x / 6) + ',' + Math.round(z / 6)))
  for (const [x, z, h] of data.canopy.concat(data.fringe || [])) {
    const key = Math.round(x / 6) + ',' + Math.round(z / 6)
    if (!inLydonGarden(x, z) && !occupied.has(key) && free(x, z)) {
      pts.push([x, z, 0, h])
      occupied.add(key)
    }
  }
  // The elevation tile continues beyond the last row of LiDAR canopy
  // detections west of the lot. Add a second row along the bank here.
  if (data.fringe) {
    const random = rng(173)
    for (let i = 0; i < 46; i++) {
      const x = -1692 - random() * 126,
        z = 934 - (x + 1692) * 0.59 + random() * 18
      if (free(x, z)) pts.push([x, z, 0, 9 + random() * 9])
    }
  }
  // clustered scatter: jittered grid, kept where a low-frequency noise field is high (groves) and the ground is free
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3]
  const grove = (x, z) =>
    (Math.sin(x / 37 + ph[0]) + Math.sin(z / 29 + ph[1]) + Math.sin((x + z) / 53 + ph[2])) / 3
  const scatter = (ring, step, keep, conifers) => {
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity
    for (const [x, z] of ring[0]) {
      x0 = Math.min(x0, x)
      z0 = Math.min(z0, z)
      x1 = Math.max(x1, x)
      z1 = Math.max(z1, z)
    }
    for (let x = x0; x < x1; x += step)
      for (let z = z0; z < z1; z += step) {
        const px = x + r() * step,
          pz = z + r() * step
        if (grove(px, pz) + r() * 0.5 < keep || !inside(ring, px, pz) || !free(px, pz)) continue
        pts.push([px, pz, r() < conifers ? 1 : 0])
      }
  }
  if (!data.canopy.length)
    for (const a of data.areas) {
      if (a.k === 'wood') scatter(a.rings.map(toPts), 6, -0.35, 0.35)
      else if (a.k === 'park' || (a.k === 'grass' && data.trees.length === 0))
        scatter(a.rings.map(toPts), 13, 0.25, 0.1)
    }

  // Street trees at irregular intervals behind the curb.
  if (!data.canopy.length)
    for (const path of data.paths)
      if (path.k === 'road' && path.w >= 5) {
        const line = toPts(path.p)
        for (let i = 1; i < line.length; i++) {
          const [x, z] = line[i - 1],
            dx = line[i][0] - x,
            dz = line[i][1] - z,
            len = Math.hypot(dx, dz)
          for (let d = 6 + r() * 18; d < len; d += 19 + r() * 22) {
            const side = (r() < 0.5 ? -1 : 1) * (path.w * 0.5 + 3 + r() * 2)
            const px = x + (dx * d - dz * side) / len,
              pz = z + (dz * d + dx * side) / len
            if (free(px, pz)) pts.push([px, pz, r() < 0.08 ? 1 : 0])
          }
        }
      }
  if (data.buildings?.some((b) => b.id === 'w107095652')) {
    for (const [u, d, h] of lydonGrove) {
      const [x, z] = walkAt(u, d)
      if (!inBuilding(x, z)) pts.push([x, z, 0, h, true])
    }
  }
  if (data.buildings?.some((b) => b.id === 'r21916555')) {
    pts.push([-38.6, -418.8, 0, 10.7, true], [-43.2, -421, 0, 7.5, true], [-42, -424, 1, 4.8])
  }
  if (data.buildings?.some((b) => b.id === 'w107092377')) {
    for (const [u, d, h, kind, spread] of cornerTrees)
      pts.push([...cornerPoint(u, d), kind, h, !kind, spread])
  }
  // Seed one leaf-out order. Evergreens count toward the annual minimum.
  // Grouping by rank within each cell lets dates change only instance counts.
  await yieldIfBusy()
  const species = rng(8832),
    firs = [],
    early = [],
    others = []
  for (const p of pts) {
    const [x, z] = p
    if (x > 35 && x < 103 && Math.abs(z + 446.2 + x * 0.21) < 1.2) {
      // Keep a mix along the Recreation Center sign and shelter.
      p[2] = Math.abs(x - 44.3) < 1 ? 1 : 0
      if (Math.abs(x - 69.4) < 1 || Math.abs(x - 91.9) < 1) {
        early.push(p)
        continue
      }
    }
    ;(p[2] ? firs : others).push(p)
  }
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(species() * (i + 1))
    ;[others[i], others[j]] = [others[j], others[i]]
  }
  // The canopy survey supplies height but no species. Fill in some pines.
  for (const p of others) {
    if (firs.length >= Math.round(pts.length * 0.17)) break
    if (!p[4] && p[3]) {
      p[2] = 1
      firs.push(p)
    }
  }
  const minimum = Math.round(pts.length * 0.3)
  for (const p of firs.splice(minimum)) {
    p[2] = 0
    early.push(p)
  }
  const ordered = firs.concat(
    early,
    others.filter((p) => !p[2]),
  )
  ground.shadeTrees.push(...pts)

  // one InstancedMesh per prototype per cell
  await yieldIfBusy()
  const protos = prototypes(),
    material = solidMaterial(),
    cells = new Map()
  material.defines.BOTANICAL = 1
  material.uniforms.uTwig = { value: twig() }
  material.side = THREE.DoubleSide
  await yieldIfBusy()
  const evergreen = solidMaterial()
  evergreen.defines.EVERGREEN = 1
  evergreen.side = THREE.DoubleSide
  for (const [rank, p] of ordered.entries()) {
    const k = `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`
    if (!cells.has(k)) cells.set(k, [[], []])
    cells.get(k)[p[2]].push([p, rank])
  }
  const group = new THREE.Group(),
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color(),
    up = new THREE.Vector3(0, 1, 0)
  const crowns = palette.crowns.map((c) => new THREE.Color(c)),
    conifer = new THREE.Color(palette.conifer)
  const pairs = []
  let triangles = 0
  for (const lists of cells.values())
    lists.forEach((list, kind) => {
      if (!list.length) return
      const fir = kind === 1,
        prototype = protos[fir ? 1 : 0]
      const mesh = new THREE.InstancedMesh(prototype, fir ? evergreen : material, list.length)
      mesh.userData.conifer = fir
      // A reversed copy of the transforms draws the remaining bare trees.
      // Both buffers stay resident, including when changing dates mid-flight.
      const bare = fir ? null : new THREE.InstancedMesh(protos[2], material, list.length)
      list.forEach(([[x, z, , height, garden, spread]], i) => {
        const s = spread ?? (height ? Math.min(1.85, 0.44 + height * 0.057) : 0.75 + r() * 0.55)
        q.setFromAxisAngle(up, r() * Math.PI * 2)
        m4.compose(
          new THREE.Vector3(x, heightAt(x, z) - 0.15, z),
          q,
          new THREE.Vector3(s, height ? height / 7.9 : s * (0.9 + r() * 0.25), s),
        )
        mesh.setMatrixAt(i, m4)
        buildings.obstacles?.tree(x, z, s)
        col
          .copy(fir ? conifer : crowns[Math.floor(r() * crowns.length)])
          .offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06)
        if (garden) col.set(['#42643a', '#577538', '#776f35', '#4c733e'][i % 4])
        mesh.setColorAt(i, col)
        if (bare) {
          bare.setMatrixAt(list.length - 1 - i, m4)
          bare.setColorAt(list.length - 1 - i, col)
        }
      })
      mesh.computeBoundingSphere()
      triangles += (list.length * prototype.index.count) / 3
      group.add(mesh)
      if (bare) {
        bare.userData.bare = true
        bare.boundingSphere = mesh.boundingSphere.clone()
        bare.count = 0
        group.add(bare)
        pairs.push({ mesh, bare, ranks: Uint32Array.from(list, (entry) => entry[1]) })
      }
    })
  function setFoliage(ratio) {
    const limit = Math.round(pts.length * ratio)
    for (const { mesh, bare, ranks } of pairs) {
      let i = 0
      while (i < ranks.length && ranks[i] < limit) i++
      mesh.count = i
      bare.count = ranks.length - i
    }
    group.userData.foliage = limit
  }
  const simple = mergeGeometries([
    part(
      new THREE.CylinderGeometry(0.12, 0.21, 4, 5).translate(0, 2, 0),
      new THREE.Color(palette.trunk),
      0,
    ),
    part(
      new THREE.IcosahedronGeometry(3.12, 1).scale(1, 0.9, 1).translate(0, 4.85, 0),
      new THREE.Color(1, 1, 1),
      1,
      new THREE.Vector3(0, 4.5, 0),
    ),
  ])
  const distant = mergeGeometries([
    part(
      new THREE.CylinderGeometry(0.14, 0.22, 4, 4).translate(0, 2, 0),
      new THREE.Color(palette.trunk),
      0,
    ),
    part(
      new THREE.IcosahedronGeometry(3.2, 0).translate(0, 4.7, 0),
      new THREE.Color(1, 1, 1),
      1,
      new THREE.Vector3(0, 4.4, 0),
    ),
  ])
  const update = (cam) => {
    for (const m of group.children) {
      const d = m.boundingSphere.center.distanceTo(cam) - m.boundingSphere.radius
      m.visible = m.count > 0 && d < FAR

      if (!m.visible) continue
      const near = d < (m.userData.near ? 106 : 88) * (U.uEco.value ? 0.66 : 1)
      m.userData.near = near
      if (m.userData.conifer) m.geometry = near ? protos[1] : protos[4]
      else if (m.userData.bare) m.geometry = near ? protos[2] : protos[3]
      else
        m.geometry = near
          ? U.uSeason.value > 2.5
            ? protos[5]
            : protos[0]
          : d > 390
            ? distant
            : simple
    }
  }
  return {
    group,
    update,
    setFoliage,
    stats: { trees: pts.length, drawCalls: group.children.length, triangles },
  }
}
