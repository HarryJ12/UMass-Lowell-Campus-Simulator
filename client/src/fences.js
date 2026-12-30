import { yieldIfBusy } from './startup.js'
import { railPath, railAt } from './grinds.js'
import { onCampus } from './campus.js'
import { sportsFences } from './cushing.js'
import { shorelines } from './shorelines.js'
import { returns, howe, cornerAt, bankRails } from './bridgeDecks.js'
import * as T from 'three'
import { lotSign } from './north.js'
import { lotPerimeters } from './lots.js'
import { fences } from './riverData.js'
import { Grid, closest, toPts, inside } from './geom.js'
import { pieces } from './rider.js'

// Walking tour 0:00–2:39, field and Broadway. 4:15–4:30, Sheehy.
// The two long black runs follow the railway, one on either side.
const details = [
  // East tour 23–26 min, 29–36 min. Retain openings at every junction.
  ['rail', 1.05, [-83.5, -489, -79.5, -468, -77.2, -456.5]],
  ['rail', 1.05, [-77.9, -489, -73.9, -468, -71.5, -456.5]],
  ['rail', 1.03, [-98.4, -485, -94, -464.6, -91.1, -450.9]],
  ['rail', 1.03, [-92.7, -486, -88.1, -465.4, -85.1, -451.3]],
  ['rail', 1.02, [151, -415.1, 158.7, -435.6]],
  ['rail', 1.02, [154.8, -410.1, 161.6, -426.4]],
  ['iron', 1.08, [121, -361.7, 132.9, -354.1, 159, -337.5, 178, -325.7]],
  ['iron', 1.08, [126, -360, 147, -346.5, 173, -330.1]],
  ['wire', 5.6, [137.7, -330.1, 220.7, -276.4, 221.3, -271.8, 152.6, -164.7, 66.3, -221.3]],
  ['iron', 2.38, [115.5, -325.7, 108.6, -324, 105.7, -321.4]],
  ['iron', 2.38, [121, -329, 123.9, -330.7, 127.4, -334.1, 136.6, -328.4]],
  ['iron', 2.23, [116, -484, 125.7, -483.3]],
  ['iron', 2.23, [141.5, -482, 149.8, -479.3, 155.8, -475.5]],
  ['iron', 1.47, [279, -352.5, 301, -338.4, 335, -316.4, 346, -309]],
  ['iron', 1.47, [356, -302, 374, -290.7, 396, -276.5]],
  ['iron', 1.04, [394, -303.5, 413, -291.6, 417, -288.5]],
  // Broadway perimeter continues along the sidewalk past left field.
  [
    'wire',
    1.68,
    [-1464, 828, -1453.7, 825.1, -1421, 814.8, -1390, 805, -1361, 796, -1344.8, 790.9],
  ],
  ['rail', 0.82, [-1347.3, 717, -1351.3, 699]],
  ['wire', 1.47, [-1364, 820.6, -1389.8, 829, -1445, 846.5]],
  ['wire', 1.8, [-1376.4, 640, -1376.8, 633.9, -1379, 630.8, -1379, 625.5]],
  ['rail', 1.06, [-1375, 630.6, -1367.5, 628.6, -1369.9, 619.4]],
  ['rail', 1.06, [-1374.4, 633.6, -1364, 631, -1366.5, 619.6]],
  ['iron', 1.85, [-1651, 992, -1530, 966, -1409, 940, -1368, 931]],
  ['iron', 1.94, [-1616, 1001, -1531, 982.6, -1422, 959.5, -1370, 948.5]],
  ['wire', 1.75, [-1640, 982, -1649, 959, -1585, 905, -1552, 877, -1511, 868]],
  ['wire', 1.5, [-1394, 926, -1373, 921, -1361, 918]],
]

export async function fenceNetwork(scene, data, field, buildings) {
  const gaps = new Grid(12),
    lotGaps = new Grid(12),
    solids = new Grid(10)
  function insert(grid, a, b, c, d, r) {
    grid.add(
      [a, b, c, d, r * r],
      Math.min(a, c) - r,
      Math.min(b, d) - r,
      Math.max(a, c) + r,
      Math.max(b, d) + r,
    )
  }
  function near(grid, x, z) {
    return grid.at(x, z).some(([a, b, c, d, r]) => closest(x, z, a, b, c, d)[2] < r)
  }
  for (const path of data.paths) {
    const { p, w } = path
    for (let i = 2; i < p.length; i += 2) {
      insert(gaps, p[i - 2], p[i - 1], p[i], p[i + 1], w / 2 + 0.16)
      insert(lotGaps, p[i - 2], p[i - 1], p[i], p[i + 1], (path.paintWidth ?? w) / 2 + 0.24)
    }
  }
  const steel = pieces(),
    iron = pieces(),
    silver = pieces(),
    screen = pieces(),
    sets = [[], [], [], []]
  const colors = ['#86929b', '#242932', '#8b9496', '#142952']
  ;[steel, iron, silver, screen].forEach((p, i) => p.box(colors[i], 0, 0, 0, 1, 1, 1))
  const positions = [],
    uv = [],
    tracks = []
  function beam(index, a, b, w, h = w) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mat = new T.Matrix4().makeRotationFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), v.clone().normalize()),
    )
    sets[index].push(
      mat.scale(new T.Vector3(v.length(), h, w)).setPosition(...a.map((x, i) => (x + b[i]) / 2)),
    )
  }
  // Signpost and safety bollards on the Pinanski lot island.
  for (const s of [-1, 0, 1]) {
    const x = lotSign[0] + s * 1.5,
      z = lotSign[1] + s * 0.55
    insert(solids, x, z, x, z, 0.45)
  }
  let metres = 0
  function span(type, h, a, b, c, d, bridge = false) {
    const len = Math.hypot(c - a, d - b)
    if (len < (type === 'bank' ? 0.025 : 0.54)) return
    metres += len
    insert(solids, a, b, c, d, 0.32)
    tracks.push([a, b, c, d])
    const style = type === 'iron' || type === 'lot' || type === 'bank' ? 1 : type === 'rail' ? 2 : 0
    const n = Math.ceil(len / (type === 'lot' ? 3.1 : h > 4 ? 4.5 : 2.63))
    let last
    for (let i = 0; i <= n; i++) {
      const x = a + ((c - a) * i) / n,
        z = b + ((d - b) * i) / n,
        y = field.heightAt(x, z)
      const at = (t) => [x, y + t, z]
      beam(style, at(-0.13), at(h + 0.075), h > 4 ? 0.132 : 0.086)
      if (type === 'iron') beam(style, at(h + 0.071), at(h + 0.124), 0.123)
      if (i) {
        if (type === 'bank' || type === 'rail' || bridge) railPath(last(h), at(h))
        for (const t of [
          h - 0.033,
          type === 'wire' || type === 'lot' ? 0.115 : 0.3,
          ...(h > 4 ? [h * 0.5] : []),
        ])
          beam(style, last(t), at(t), 0.061, type === 'rail' ? 0.077 : 0.064)
        if (type === 'works') {
          beam(2, last(0.26), at(0.26), 0.61, 0.54)
          beam(2, last(0.623), at(0.623), 0.295, 0.21)
          beam(3, last(1.48), at(1.48), 0.048, 1.51)
          beam(2, last(1.48), at(1.48), 0.082, 0.037)
        } else if (type === 'iron') {
          const m = Math.ceil(len / n / 0.158)
          for (let j = 1; j < m; j++) {
            const pt = (t) => last(t).map((v, k) => v + ((at(t)[k] - v) * j) / m)
            beam(style, pt(0.08), pt(h - 0.03), 0.032)
          }
        } else if (type === 'bank') {
          beam(1, last(0.68), at(0.68), 0.058)
        } else if (type === 'wire' || type === 'lot') {
          for (const [end, v] of [
            [0, 0.1],
            [1, 0.1],
            [0, h],
            [0, h],
            [1, 0.1],
            [1, h],
          ]) {
            positions.push(...(end ? at : last)(v))
            uv.push(((i - 1 + end) * len) / n, v)
          }
        }
      }
      last = at
    }
  }
  // Stone parapet in howeModel. Use the same clearance as the deck
  // railing so the first block cannot deflect a bike on the west walk.
  for (let i = 0; i < 14; i++)
    insert(
      solids,
      ...howe.at(...cornerAt((i * Math.PI) / 28)),
      ...howe.at(...cornerAt(((i + 1) * Math.PI) / 28)),
      0.49,
    )
  // Bridge rails cannot be cut by an overlapping road or path buffer.
  for (const line of returns)
    for (let i = 1; i < line.length; i++) span('iron', 1.23, ...line[i - 1], ...line[i], true)
  for (const line of bankRails)
    for (let i = 1; i < line.length; i++) span('bank', 1.22, ...line[i - 1], ...line[i])
  await yieldIfBusy()
  sportsFences(span)
  // A continuous chain-link perimeter, with higher screens behind home.
  const softball = data.areas.find((a) => a.k === 'pitch' && a.rings[0][0] === -1349.2)
  if (softball) {
    const ring = toPts(softball.rings[0])
    for (let i = 0; i < ring.length; i++)
      span('wire', i >= 6 && i < 13 ? 5.6 : 2.05, ...ring[i], ...ring[(i + 1) % ring.length])
  }
  // Where a building itself forms the canal edge, return the bank rail
  // to its wall on each side of the stoop. Keep the water side closed.
  const returnsAtDoors = new Map([
    ['-227.88,-426.51', 'w98016824'],
    ['-886.26,-99.23', 'w729213849'],
    ['311.71,-50.45', 'w735387200'],
  ])
  const bank = (a, b) => span('bank', 1.22, ...a, ...b)
  for (const run of shorelines) {
    await yieldIfBusy()
    const line = toPts(run)
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i],
        id = returnsAtDoors.get(a.join())
      const e = id && buildings.records?.find((b) => b.id === id)?.entry
      if (!e) {
        bank(a, b)
        continue
      }
      const [x, z] = closest(e.x, e.z, ...a, ...b)
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz)
      const width = Math.min(e.width / 2 + 0.32, len * 0.487)
      for (const [end, side] of [
        [a, -1],
        [b, 1],
      ]) {
        const t = (side * width) / len
        const corner = [x + t * dx, z + t * dz]
        if (Math.hypot(end[0] - corner[0], end[1] - corner[1]) > 0.12) bank(end, corner)
        else corner.splice(0, 2, ...end)
        bank(corner, [e.x + t * dx - e.nx * 0.05, e.z + t * dz - e.nz * 0.05])
      }
    }
  }
  // Sample both sides of every crossing, leaving paths, steps, portal
  // approaches and access drives open. Collision uses the same cut spans.
  // The custom Howe and Pawtucket railings already include the overlook
  // and the locked gate. Omit duplicate chain link from both mesh and collision.
  const runs = [...details]
  for (const [id, p] of Object.entries(fences)) {
    if (['730820618', '742334094', '729213848'].includes(id)) continue
    const line =
      id === '721293665'
        ? p.slice(12)
        : id === '722095101'
          ? [...p.slice(0, 20), ...returns[4].at(-1)]
          : p
    runs.push(['wire', 1.77, line])
  }
  const lots = await lotPerimeters(data)
  for (const lot of lots)
    runs.push(lot.closed ? ['works', 2.25, lot.p, lot] : ['lot', 1.4, lot.p, lot])
  const existing = new Grid(12)
  for (const [type, h, p, lot] of runs) {
    await yieldIfBusy()
    const path = toPts(p),
      before = metres,
      first = tracks.length
    // A road near a corner need not actually cross the boundary.
    // Only omit the fallback gate if a mapped opening is wide enough.
    if (lot && !lot.closed) {
      let open = 0
      outer: for (let i = 1; i < path.length; i++) {
        const [a, b] = path[i - 1],
          [c, d] = path[i],
          len = Math.hypot(c - a, d - b),
          n = Math.ceil(len / 0.25)
        for (let j = 0; j < n; j++) {
          const x = a + ((c - a) * j) / n,
            z = b + ((d - b) * j) / n
          open = onCampus(x, z) && near(lotGaps, x, z) && !near(existing, x, z) ? open + len / n : 0
          if (open > 2.2) {
            lot.access = null
            break outer
          }
        }
      }
    }
    function clear(x, z) {
      if (type === 'works') return true
      if (lot && lot.access && Math.hypot(x - lot.access[0], z - lot.access[1]) < 2.6) return false
      if (lot && near(existing, x, z)) return false
      return (
        !near(lot ? lotGaps : gaps, x, z) &&
        !buildings.atEntry(x, z) &&
        !buildings.grid.at(x, z).some((o) => inside(o.rings, x, z))
      )
    }
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i],
        steps = Math.ceil(Math.hypot(c - a, d - b) / 0.26)
      let start = null
      for (let j = 0; j <= steps; j++) {
        const x = a + ((c - a) * j) / steps,
          z = b + ((d - b) * j) / steps
        const cut = !clear(x, z)
        if (start && (cut || j === steps)) {
          const back = cut && lot ? 1 / steps : 0
          span(type, h, ...start, x - (c - a) * back, z - (d - b) * back)
          start = null
        }
        if (!cut && !start) start = [x, z]
      }
    }
    for (let i = first; i < tracks.length; i++) insert(existing, ...tracks[i], 0.64)
    if (lot) {
      lot.metres = metres - before
      lot.spans = tracks.slice(first)
    }
  }
  ;[steel, iron, silver, screen].forEach((p, i) => {
    const model = p.mesh(),
      list = sets[i]
    if (!list.length) return
    const group = new T.InstancedMesh(model.geometry, model.material, list.length)
    list.forEach((m, k) => group.setMatrixAt(k, m))
    scene.add(group)
  })
  // Filter the wire diamonds in screen space so distant mesh fades
  // smoothly instead of producing flickering lines.
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const material = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `varying vec2 cell; varying float d;
      void main(){cell=vec2(uv.x+uv.y*.84,uv.x-uv.y*.84)*9.5;
        vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 cell; varying float d;
      void main(){
        vec2 w=max(fwidth(cell),vec2(.001));
        vec2 a=abs(fract(cell)-.5);
        vec2 line=1.-smoothstep(.031-w*.5,.031+w*.5,a);
        float mask=mix(max(line.x,line.y),.17,smoothstep(.16,.83,max(w.x,w.y)));
        gl_FragColor=vec4(.175,.21,.24,mask*.93*(1.-smoothstep(58.,188.,d)));
        #include <colorspace_fragment>
      }`,
  })
  scene.add(new T.Mesh(geo, material))
  // Project motion onto the rail so a bicycle can take a tight turn
  // without repeatedly backing up against the same post.
  buildings.slideFence = (pos, velocity) => {
    for (const [a, b, c, d, r] of solids.at(pos.x, pos.z)) {
      const [x, z, d2] = closest(pos.x, pos.z, a, b, c, d)
      if (d2 >= r || d2 < 1e-9) continue
      const nx = (pos.x - x) / Math.sqrt(d2),
        nz = (pos.z - z) / Math.sqrt(d2)
      const inward = Math.min(0, velocity.x * nx + velocity.z * nz)
      velocity.x -= nx * inward
      velocity.z -= nz * inward
      const radius = Math.sqrt(r) + 0.001
      pos.x = x + nx * radius
      pos.z = z + nz * radius
    }
  }
  return { metres, tracks, lots, blocked: (x, z) => near(solids, x, z) }
}
