import { yieldIfBusy } from './startup.js'
import { arenaSteps } from './landmarks/tsongas.js'
import { railPath, railAt } from './grinds.js'
import { lydonGarden } from './lydonGarden.js'
import { olsenFloor, landing } from './olsenWalk.js'
import { fieldFloor } from './eastWalks.js'
import { cafeEntrance } from './cafe.js'
import { lower, millFloor } from './villageWalk.js'
import { tongFloor } from './northSteps.js'
import { plazaFloor } from './southWalks.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Grid } from './geom.js'
import { pieces } from './rider.js'
import { solidMaterial } from './look.js'

// Local X follows the wall, -Z faces the approach. All meshes share the
// architecture shader. Hardware, reveals and glass have real depth.
function doorway(style) {
  const p = pieces(),
    box = p.box
  const light = '#e4d7bc',
    iron = '#293338',
    brass = '#d6ab61',
    silver = '#afbfbd',
    oak = '#733f29'
  const wood = style === 'stone' || style === 'porch' || style === 'panel',
    single = style === 'porch' || style === 'panel' || style === 'utility'
  const triple = style === 'atrium'
  const frame =
    style === 'vestibule'
      ? '#1b282e'
      : triple
        ? '#c0ccce'
        : wood
          ? oak
          : style === 'mill' || style === 'village'
            ? '#53302a'
            : iron
  const span = single ? 1.35 : triple ? 3.38 : 3.2
  if (style === 'recess') {
    for (const s of [-1, 1]) {
      box('#c4b397', s * 1.49, 1.52, -0.55, 0.207, 3.06, 1.21)
      box('#8c7863', s * 1.49, 0.15, -0.59, 0.229, 0.3, 1.28)
    }
    box('#847063', 0, 3.07, -0.55, 3.39, 0.236, 1.43)
    box('#ddd0bd', 0, 3.19, -0.58, 3.51, 0.081, 1.46)
    box('#ffe4b3', 0, 2.93, -0.92, 1.46, 0.045, 0.21)
  }
  if (style === 'curtain') {
    for (const s of [-1, 1]) {
      box('#416780', s * 1.63, 1.51, -0.113, 1.23, 3.03, 0.19)
      for (const k of [1.8, 2.25]) box(iron, s * k, 1.51, -0.267, 0.054, 3.06, 0.119)
      for (const y of [0.16, 2.39]) box(iron, s * 1.76, y, -0.264, 1.05, 0.1, 0.12)
      p.beam(iron, [s * 1.71, 3.73, 0], [s * 1.71, 2.98, -1.56], 0.021)
    }
    box('#6699a9', 0, 2.97, -0.84, 4.61, 0.097, 1.8)
    box('#ccd8da', 0, 2.95, -1.726, 4.66, 0.166, 0.082)
  }
  box('#29272a', 0, 1.41, -0.049, span, 2.84, 0.16)
  const jamb = style === 'vestibule' ? '#232b31' : triple ? '#263d79' : wood ? light : silver
  for (const s of [-1, 1]) {
    box(jamb, s * (span / 2 - 0.076), 1.42, -0.14, 0.152, 2.86, 0.28)
    box(iron, s * (span / 2 - 0.164), 1.29, -0.158, 0.036, 2.59, 0.115)
    if (!single && !triple) {
      box('#304457', s * 1.23, 1.28, -0.145, 0.39, 2.5, 0.055)
      box(jamb, s * 1.23, 0.22, -0.2, 0.42, 0.39, 0.08)
      box(jamb, s * 1.23, 1.08, -0.2, 0.42, 0.046, 0.08)
    }
  }
  box(jamb, 0, 2.825, -0.155, span + 0.05, 0.14, 0.34)
  box('#405967', 0, 2.566, -0.148, span - 0.39, 0.325, 0.062)
  box(jamb, 0, 2.37, -0.19, span - 0.3, 0.072, 0.115)
  box(silver, 0, 0.029, -0.21, span - 0.28, 0.058, 0.42)
  for (const s of single ? [0] : triple ? [-2, 0, 2] : [-1, 1]) {
    const x = 0.5 * s
    box(frame, x, 1.19, -0.179, 0.979, 2.32, 0.084)
    if (wood) {
      for (const t of [-1, 1]) {
        box('#502d21', x + t * 0.197, 0.536, -0.227, 0.351, 0.76, 0.041)
        box('#8b4b2c', x + t * 0.197, 0.536, -0.256, 0.288, 0.69, 0.035)
      }
      box('#223745', x, 1.65, -0.23, 0.739, 1.11, 0.062)
      box(frame, x, 1.65, -0.266, 0.042, 1.12, 0.048)
      box(frame, x, 1.65, -0.266, 0.76, 0.046, 0.048)
    } else {
      box(s === 1 ? '#334e60' : '#243c50', x, 1.255, -0.23, 0.838, 2.035, 0.044)
      box(silver, x, 1.015, -0.272, 0.88, 0.069, 0.084)
      box('#bbc5c2', x, 0.143, -0.24, 0.906, 0.16, 0.033)
    }
    const h = x - Math.sign(s || 1) * 0.369
    box(iron, h, 1.19, -0.276, 0.099, 0.54, 0.065)
    box(wood ? brass : silver, h, 1.19, -0.333, 0.044, 0.46, 0.067)
    for (const y of [0.98, 1.4]) box(wood ? brass : silver, h, y, -0.301, 0.053, 0.044, 0.119)
  }
  if (style === 'stone' || style === 'porch') {
    box(light, 0, 2.985, -0.314, span + 0.18, 0.25, 0.74)
    box('#92785f', 0, 3.118, -0.353, span + 0.25, 0.066, 0.87)
    for (const s of [-1, 1]) {
      const x = s * (span / 2 - 0.091)
      box(light, x, 1.43, -0.44, 0.187, 2.86, 0.25)
      for (const y of [0.15, 2.76]) box('#f5ead4', x, y, -0.44, 0.266, 0.23, 0.323)
    }
  } else if (style === 'glass' || style === 'mill') {
    box(iron, 0, 2.97, -0.62, span + 0.24, 0.141, 1.4)
    box(style === 'mill' ? '#963e28' : '#174e7e', 0, 3.041, -1.31, span + 0.24, 0.197, 0.086)
    for (const s of [-1, 1]) box('#ffedba', s * 0.98, 2.89, -0.98, 0.46, 0.042, 0.095)
  }
  return p.mesh().geometry
}

function flight(count, finish = 'standard') {
  const p = pieces(),
    stone = '#b9afa0',
    rail = finish === 'silver' ? '#bac4c6' : '#34383c'
  // Horizontal scaling applies to the entire stair. Compensate for the
  // extra-wide landing so the outer rail posts stay slender.
  const gauge = finish === 'wide' ? 0.005 : 0.022
  // Nominal 1 m landing, .34 m treads, .15 m rise.
  p.box(stone, 0, -0.89, -0.477, 1, 1.78, 1.046)
  for (let i = 0; i < count; i++) {
    const y = -0.15 * i,
      d = 1 + 0.34 * (i + 0.5)
    p.box(i % 2 ? stone : '#b0a699', 0, y - 0.89, -d, 1, 1.78, 0.34)
    p.box('#d4cbb9', 0, y - 0.027, -d - 0.163, 1, 0.054, 0.056)
  }
  if (count >= 3)
    for (const s of [-1, 1]) {
      const x = s * 0.457,
        foot = 1 + count * 0.34
      for (const [d, y] of [
        [0.61, 0],
        [1, 0],
        [foot - 0.11, -(count - 1) * 0.15],
      ]) {
        p.box(rail, x, y + 0.44, -d, gauge, 0.91, 0.061)
      }
      for (const y of [0.51, 0.91]) {
        p.box(rail, x, y, -0.79, gauge, 0.054, 0.45)
        p.beam(rail, [x, y, -1], [x, y - count * 0.15, -foot], gauge)
      }
    }
  return p.mesh().geometry
}

function frame([ax, az], [bx, bz], t = 0.5) {
  const L = Math.hypot(bx - ax, bz - az)
  return {
    x: ax + t * (bx - ax),
    z: az + t * (bz - az),
    nx: (bz - az) / L,
    nz: (ax - bx) / L,
    width: L,
  }
}
// One texture atlas for campus transoms. Use the local directory for names.
function nameplates(rows) {
  const paper = document.createElement('canvas')
  paper.width = 1024
  paper.height = 64 * Math.ceil(rows.length / 2)
  const ctx = paper.getContext('2d'),
    panels = []
  for (const [i, { e, label, offset, h, span }] of rows.entries()) {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 64
    ctx.fillStyle = '#123655'
    ctx.fillRect(x, y, 512, 64)
    ctx.fillStyle = '#c74942'
    ctx.fillRect(x + 12, y + 10, 5, 44)
    ctx.fillStyle = '#fff7e6'
    ctx.font = '800 33px Barlow'
    ctx.textAlign = 'center'
    ctx.fillText(label.toUpperCase(), x + 263, y + 44, 471)
    const face = new T.PlaneGeometry(span, 0.273 * h),
      uv = face.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(
        j,
        (x + 2 + 508 * uv.getX(j)) / paper.width,
        1 - (y + 62 - 60 * uv.getY(j)) / paper.height,
      )
    face
      .rotateY(Math.atan2(e.nx, e.nz))
      .translate(e.x + e.nx * offset, e.level + h * 2.565, e.z + e.nz * offset)
    panels.push(face)
  }
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.Mesh(mergeGeometries(panels), new T.MeshBasicMaterial({ map }))
}

export async function buildEntrances(buildings, landmarks, { heightAt }, plans, directory = {}) {
  const signs = []
  const walks = []
  const grid = new Grid(12),
    batches = new Map(),
    material = solidMaterial(true),
    all = []
  const records = new Map(buildings.records.map((b) => [b.id, b]))
  function place(e, key, sx, sy, sz, offset = 0) {
    if (!batches.has(key)) batches.set(key, [])
    const transform = new T.Matrix4()
      .makeRotationY(-Math.atan2(e.nx, -e.nz))
      .scale(new T.Vector3(sx, sy, sz))
      .setPosition(e.x + offset * e.nx, e.level, e.z + offset * e.nz)
    const steps = Number(String(key).split('/').pop())
    if (steps >= 3)
      for (const x of [-0.457, 0.457])
        railPath(
          ...[
            [x, 0.91, -0.565],
            [x, 0.91, -1],
            [x, 0.91 - steps * 0.15, -1 - steps * 0.34],
          ].map((p) => new T.Vector3(...p).applyMatrix4(transform).toArray()),
        )
    batches.get(key).push(transform)
  }
  function register(b, e) {
    e.end = e.landing + e.run * e.count
    b.entry ??= e
    e.id = b.id
    // Keep the avatar in front of the door face and projecting hardware.
    e.stop =
      e.kind === 'cumnock' ? 1 : e.kind === 'library' ? 0.99 : e.kind === 'arena' ? 0.64 : 0.7
    all.push(e)
    const r = (e.deckWidth ?? e.width) * 0.5 + Math.max(e.end + 2, 8)
    grid.add(e, e.x - r, e.z - r, e.x + r, e.z + r)
  }
  let batch = 0
  for (const b of buildings.records) {
    if (batch++ % 64 === 0) await yieldIfBusy()
    const p = b.rings[0],
      id = b.id
    if (b.shopDoor) {
      const [i, t, width] = b.shopDoor
      const e = frame(p[i], p[(i + 1) % p.length], t)
      register(b, {
        ...e,
        width,
        level: heightAt(e.x, e.z),
        landing: 0,
        run: 0.34,
        count: 0,
        step: 0,
        kind: 'storefront',
      })
      for (const vehicle of b.shopCars || []) buildings.obstacles?.car(...vehicle)
      continue
    }
    if (id === 'w107092377') register(b, b.entry)
    if (id === 'w34088795') {
      for (const i of [23, 24, 22, 25]) {
        const e = frame(p[i], p[i + 1])
        register(b, {
          ...e,
          kind: 'arena',
          level: b.doorLevel,
          ...arenaSteps,
        })
      }
    }
    for (const door of b.sideDoors || []) {
      const e = {
        ...door,
        kind: 'lobby',
        source: 'arenaExit',
        width: 3.22,
        count: 0,
        run: 0.34,
        step: 0.15,
        landing: 1.05,
      }
      register(b, e)
      e.stop = 0.81
      place(e, 'lobby', 0.94, 1, 1, 0.36)
      place(e, 0, e.width, 1, e.landing)
    }
    if (id === 'w107095652') {
      lydonGarden(landmarks.group, heightAt, buildings.obstacles)
      const e = {
        ...frame(p[0], p[5]),
        width: 10.9,
        level: b.base + 0.78,
        landing: 1.74,
        run: 0.42,
        count: 8,
        step: b.stair.step,
        kind: 'library',
      }
      register(b, e)
      register(b, b.courtEntry)
      walks.push({
        k: 'path',
        w: 5.8,
        p: [e.x + e.nx * 4.95, e.z + e.nz * 4.95, -561, -471.9, -553, -462.2],
      })
    }
    if (b.terrace) {
      const { flights, solids, center, front } = b.terrace
      for (const e of flights) register(b, e)
      register(b, {
        ...flights[0],
        x: center[0],
        z: center[1],
        width: 6.4,
        count: 0,
        landing: front,
      })
      for (const box of solids) buildings.obstacles?.box(...box)
    }
    if (id === 'r21916555_1') {
      const porch = frame(p[2], p[4])
      const e = { ...porch, ...b.stair, deckWidth: porch.width, width: 7.1, kind: 'fox' }
      register(b, e)
      place(e, 'glass', 1.66, 1.14, 1)
    }
    if (id === 'w722075198') {
      const e = {
        ...frame(p[13], p[22]),
        width: 5.8,
        level: Math.max(b.base + 0.18, heightAt(...p[13]) + 0.17),
        landing: 1.25,
        run: 0.425,
        count: 1,
        step: 0.15,
        kind: 'library',
      }
      register(b, e)
      place(e, 'lobby', 1.31, 0.98, 1, 0.4)
      place(e, 1, e.width, 1, 1.25)
    }
    for (const [i, t, width, count, clear, style, source, join] of plans[id]) {
      const e = {
        ...frame(p[i], p[(i + 1) % p.length], t),
        width,
        count,
        kind: style,
        source,
        clear,
      }
      const reach =
        source === 'einstein'
          ? 1.14
          : Math.min(1, Math.max(0.46, (clear - 0.04) / (1 + count * 0.34)))
      e.landing = reach
      e.run = 0.34 * reach
      e.step = 0.15
      const sample = (d) => heightAt(e.x + d * e.nx, e.z + d * e.nz)
      // Low door sills at the plaza. The broad change in grade is outside
      // the café seating, where the path climbs to the lawn.
      const grade = sample(reach * (1 + 0.34 * count))
      const vestibule = id === 'w107665710' && i !== 28
      const sill = vestibule ? 0.045 : 0.15
      e.level = Math.max(sample(0.2) + 0.055, grade + (count ? sill * count : 0.038))
      if (count) {
        const rise = e.level - grade
        e.count = Math.max(count, Math.ceil(rise / 0.19))
        // Keep the stair foot fixed if a steep slope needs extra treads.
        e.landing = (reach * (1 + count * 0.34)) / (1 + e.count * 0.34)
        e.run = 0.34 * e.landing
        e.step = rise / e.count
      }
      if (id === 'w477047747' && i === 6) {
        // The café terrace connects to the street and both side walks.
        // Only the storefront is a door. All three stair runs share its sill.
        Object.assign(e, {
          width: 5.8,
          landing: 5.4,
          count: 5,
          run: 0.34,
          step: 0.15,
          level: sample(7.1) + 0.75,
        })
        register(b, e)
        e.stop = 1.03
        place(e, 'lobby', 1.26, 1, 1, 0.37)
        place(e, 0, e.width, 1, 4.42)
        place(e, 'silver/5', e.width, 1, 1, 4.4)
        const at = (u, d) => [e.x - e.nz * u + e.nx * d, e.z + e.nx * u + e.nz * d]
        for (const side of [-1, 1]) {
          const [x, z] = at(side * 1.9, 2.21)
          const stair = {
            x,
            z,
            nx: -side * e.nz,
            nz: side * e.nx,
            width: 3.18,
            landing: 1,
            count: 5,
            run: 0.34,
            end: 2.7,
            level: e.level,
            step: (e.level - heightAt(...at(side * 4.6, 2.21))) / 5,
            stop: 0,
          }
          grid.add(stair, x - 5, z - 5, x + 5, z + 5)
          place(stair, 'silver/5', stair.width, stair.step / 0.15, 1)
          const yaw = Math.atan2(e.nx, e.nz)
          buildings.obstacles?.box(...at(side * 2.65, 5.65), yaw, 0.055, 1.47)
          for (const d of [0.76, 3.66])
            buildings.obstacles?.box(...at(side * 3.28, d), yaw, 1.27, 0.05)
        }
        walks.push({ k: 'path', w: 5.8, p: [...at(0, 7), ...at(0, 12.58)] })
        continue
      }
      if (source === 'village') e.level = lower
      if (source === 'olsenSide') e.level = landing
      register(b, e)
      if (source === 'einstein') {
        cafeEntrance(landmarks.group, e, buildings.obstacles)
        for (const u of [-3.56, 0, 3.56])
          place({ ...e, x: e.x - e.nz * u, z: e.z + e.nx * u }, 'lobby', 0.94, 1, 1)
        continue
      }
      const single = ['porch', 'panel', 'utility'].includes(style)
      const skin = width < 1.85 && !single ? 'panel' : style
      const h = Math.max(0.48, Math.min(1, (b.top - e.level - 0.08) / 3.2))
      const offset =
        source === 'olsenSide' || /^w(477047747|722319990|107092377|722075198|722761161)$/.test(id)
          ? 0.37
          : style === 'mill'
            ? 0.18
            : 0
      e.stop = Math.min(e.landing - 0.035, 0.66 + offset)
      const model =
        source === 'village'
          ? 'village'
          : vestibule
            ? 'vestibule'
            : id === 'w107656835' && e === b.entry
              ? 'atrium'
              : skin === 'curtain' && width < 4
                ? 'glass'
                : skin
      const scale = width / (single || model === 'panel' ? 1.6 : model === 'curtain' ? 4.72 : 3.65)
      if (model === 'coburn') {
        for (const dx of [-4.52, 0, 4.52]) {
          place({ ...e, x: e.x - dx * e.nz, z: e.z + dx * e.nx }, 'lobby', 1.016, 1, reach, 0.064)
        }
      } else place(e, model, scale, h, reach, offset)
      if (
        !/^w(138068111|106992324|107092367|1133577810|107665710|107656835|107092369|107656838|107656836|107656837|622726132|97905640|34098642)$/.test(
          id,
        ) &&
        directory[id] &&
        e === b.entry &&
        !single &&
        width > 2.4
      ) {
        signs.push({
          e,
          label: directory[id][0][1],
          offset: offset + 0.215 * reach,
          h,
          span: scale * 2.72,
        })
      }
      if (join)
        walks.push({
          k: 'path',
          w: Math.min(2.75, width * 0.89),
          p: [e.x + e.end * e.nx, e.z + e.end * e.nz, ...join],
        })
      if (source === 'side')
        signs.push({ e, label: 'River Hawk Village', offset: 0.265, h, span: width * 0.8 })
      const finish =
        model === 'coburn' ? 'wide' : id === 'w106992324' || id === 'w107092367' ? 'silver' : null
      place(e, finish ? finish + '/' + e.count : e.count, width, e.step / 0.15, e.landing)
    }
  }
  // Resolve portal indices against the original roof perimeter first.
  for (const b of buildings.records) if (b.groundRing) b.rings = [b.groundRing]
  for (const b of buildings.records)
    if (b.arcade) {
      b.rings = b.arcade.walls
      walks.push(...b.arcade.walks)
    }
  const garages = buildings.records.filter((b) => b.driveWalls)
  for (const b of garages) b.rings = b.driveWalls
  // Joined structures use the same physical entry as their parent building.
  for (const [part, main] of [
    ['w107278769', 'w106992324'],
    ['w1154132659', 'w1154132658'],
    ['r15535455_2', 'r15535455_4'],
  ]) {
    if (records.has(part) && records.has(main)) records.get(part).entry = records.get(main).entry
  }
  for (const b of buildings.records)
    if (b.id.startsWith('r21916555')) b.entry = records.get('r21916555_1').entry
  if (signs.length) landmarks.group.add(nameplates(signs))
  for (const [key, list] of batches) {
    await yieldIfBusy()
    const [type, count] = String(key).split('/')
    const geo =
      typeof key === 'number' ? flight(key) : count ? flight(Number(count), type) : doorway(key)
    const mesh = new T.InstancedMesh(geo, material, list.length)
    mesh.name = 'entrance:' + key
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    landmarks.group.add(mesh)
    list.mesh = mesh
  }
  let lastX = Infinity,
    lastZ = Infinity
  function update({ x, z }) {
    if ((x - lastX) ** 2 + (z - lastZ) ** 2 < 12 ** 2) return
    lastX = x
    lastZ = z
    for (const list of batches.values()) {
      const { mesh } = list
      let n = 0
      for (const m of list)
        if ((m.elements[12] - x) ** 2 + (m.elements[14] - z) ** 2 < 180 ** 2)
          mesh.setMatrixAt(n++, m)
      mesh.count = n
      mesh.visible = !!n
      mesh.boundingSphere = null
      mesh.instanceMatrix.clearUpdateRanges()
      if (n) {
        mesh.instanceMatrix.addUpdateRange(0, 16 * n)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  function floor(x, z) {
    let y = tongFloor(x, z, plazaFloor(x, z, fieldFloor(x, z, heightAt)))
    for (const e of grid.at(x, z)) {
      const a = x - e.x,
        b = z - e.z,
        d = a * e.nx + b * e.nz
      const width = e.deckWidth && d < e.landing ? e.deckWidth : e.width
      if (d < 0 || d >= e.end || Math.abs(b * e.nx - a * e.nz) > width * 0.5) continue
      const i = Math.max(0, Math.floor((d - e.landing) / e.run))
      y = Math.max(y, e.level - i * e.step)
    }
    for (const b of garages) {
      const [l, t, r, bottom] = b.box
      if (x >= l - 10 && x <= r + 10 && z >= t - 10 && z <= bottom + 10) y = b.driveFloor(x, z, y)
    }
    return olsenFloor(x, z, millFloor(x, z, y))
  }
  buildings.stopAtDoor = (pos) => {
    for (const e of grid.at(pos.x, pos.z)) {
      const a = pos.x - e.x,
        b = pos.z - e.z,
        d = a * e.nx + b * e.nz
      if (!e.stop || d < -0.15 || d >= e.stop || Math.abs(b * e.nx - a * e.nz) > e.width * 0.5)
        continue
      pos.x += (e.stop - d) * e.nx
      pos.z += (e.stop - d) * e.nz
    }
  }
  buildings.atEntry = (x, z) =>
    grid.at(x, z).some((e) => {
      const a = x - e.x,
        b = z - e.z,
        d = a * e.nx + b * e.nz
      return (
        d > -0.3 &&
        d < Math.max(8, e.end + 2) &&
        Math.abs(b * e.nx - a * e.nz) < e.width * 0.5 + 0.85
      )
    })
  buildings.decks = all.filter((e) => e.source === 'deck')
  return { floor, update, all, walks }
}
