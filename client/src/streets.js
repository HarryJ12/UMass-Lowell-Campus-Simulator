import { yieldIfBusy } from './startup.js'
import { trafficSignals } from './signals.js'
import { railPath, railAt } from './grinds.js'
import { addMonuments } from './monuments.js'
import { streetCars } from './cars.js'
import { onSeatingBank } from './cushing.js'
import { villageEntry } from './villageEntry.js'
import { athletics } from './athletics.js'
import { northDetails } from './northDetails.js'
import { fieldHouses } from './fieldHouses.js'
import { serviceWalk } from './serviceWalk.js'
import { hoops } from './hoops.js'
import { banner } from './umlMark.js'
import { onCampus } from './campus.js'
import { shuttleLanes } from './shuttleLanes.js'
import { canal, pavedDecks } from './bridgeDecks.js'
import { deckAllows, onHowe, slideHowe, span, edge } from './howe.js'
import { howeModel } from './howeModel.js'
import { closedNorth } from './north.js'
import { roadClearance, streetLights } from './curbs.js'
import { shelter } from './shelter.js'
import { fenceNetwork } from './fences.js'
import { eastFurniture } from './eastFurniture.js'
import { traffic } from './traffic.js'
import { channels } from './channel.js'
import * as T from 'three'
import { U, solidMaterial } from './look.js'
import { lampAtlas } from './surfaces.js'
import { pieces } from './rider.js'
import { inside, toPts, rng } from './geom.js'

function makeBus(color) {
  const p = pieces()
  p.box(color, 0, 1.34, 0, 2.52, 2.12, 8.15)
  p.box('#ece7db', 0, 2.67, 0, 2.53, 0.55, 8.18)
  p.box('#c2c9cf', 0, 3.04, 0.26, 1.88, 0.28, 3.8)
  p.box('#183041', 0, 1.97, -4.09, 2.36, 1.23, 0.095)
  p.box('#1f2b40', 0, 2.742, -4.11, 2.22, 0.28, 0.07)
  p.box('#232d3a', 0, 0.52, 0, 2.59, 0.25, 8.32)
  for (const s of [-1, 1]) {
    p.box('#e8ede9', s * 1.265, 0.95, 0, 0.065, 0.16, 8.12)
    p.box('#ffe6ac', s * 0.86, 0.82, -4.1, 0.44, 0.22, 0.1)
    p.box('#bd3029', s * 0.91, 0.92, 4.1, 0.27, 0.51, 0.08)
    for (let i = 0; i < 7; i++) {
      p.box('#1a2938', s * 1.26, 1.972, i * 1.1 - 3.24, 0.063, 1.17, 1.054)
      p.box('#4c7380', s * 1.292, 2.094, i * 1.1 - 3.24, 0.035, 0.831, 0.955)
    }
    for (const z of [-2.55, 2.55]) {
      p.beam('#20222d', [s * 1.08, 0.461, z], [s * 1.35, 0.461, z], 0.467)
      p.beam('#bcc4cc', [s * 1.35, 0.461, z], [s * 1.37, 0.461, z], 0.262)
    }
  }
  p.box('#152739', 0, 1.94, 4.09, 2.28, 1.25, 0.065)
  p.box('#477186', 0, 1.94, 4.132, 2.09, 1.1, 0.035)
  p.box('#f8f2dc', 0, 0.67, 4.13, 0.62, 0.26, 0.05)
  p.box('#22313e', 0, 1.94, 4.16, 0.05, 1.1, 0.045)
  for (let i = 0; i < 4; i++) p.box('#233648', 0, 1.06 + i * 0.07, 4.134, 1.07, 0.035, 0.05)
  for (const side of [-1, 1]) {
    p.box('#f9f4e7', side * 0.92, 0.98, 4.155, 0.172, 0.12, 0.043)
    p.box('#fe9f25', side * 0.92, 1.15, 4.155, 0.172, 0.12, 0.043)
    p.box('#17263a', side * 1.48, 2.05, -3.92, 0.15, 0.41, 0.18)
    p.box('#17263a', side * 1.35, 2.23, -3.92, 0.28, 0.044, 0.044)
  }
  p.box('#213340', 1.31, 1.49, -2.29, 0.057, 2.14, 1.1)
  p.box('#dfe6de', 1.34, 1.49, -2.29, 0.043, 2.15, 0.045)
  const bus = p.mesh()
  bus.material = solidMaterial()
  bus.material.defines.SHUTTLE = 1
  return bus
}

export async function streets(scene, data, field, buildings, lines) {
  const { heightAt, x0, z0, W, D } = field
  // Rasterize the water and clear passages on mapped paths and bridges.
  const mask = document.createElement('canvas')
  mask.width = Math.ceil(W)
  mask.height = Math.ceil(D)
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  ctx.translate(-x0, -z0)
  ctx.fillStyle = 'white'
  for (const a of data.areas.filter((a) => a.k === 'water')) {
    ctx.beginPath()
    for (const ring of a.rings) {
      ctx.moveTo(ring[0], ring[1])
      for (let i = 2; i < ring.length; i += 2) ctx.lineTo(ring[i], ring[i + 1])
      ctx.closePath()
    }
    ctx.fill('evenodd')
  }
  await yieldIfBusy()
  const isWater = ctx.getImageData(0, 0, mask.width, mask.height).data
  const pixel = (x, z) => 4 * (Math.floor(z - z0) * mask.width + Math.floor(x - x0))
  const lamps = pieces(),
    rail = pieces(),
    random = rng(2026)
  lamps.beam('#24313a', [0, 0, 0], [0, 4.6, 0], 0.086, 0.054)
  lamps.beam('#202d38', [0, 0, 0], [0, 0.48, 0], 0.167, 0.116)
  lamps.beam('#ffeebb', [0, 4.54, 0], [0, 5, 0], 0.14, 0.25)
  lamps.beam('#25333c', [0, 5, 0], [0, 5.16, 0], 0.3, 0.033)
  for (const h of [2.59, 4.13]) lamps.box('#25333c', 0.46, h, 0, 0.84, 0.031, 0.031)

  field.crossings = []
  const candidates = []
  const elevatedRails = []
  const nearCampus = (x, z) =>
    [
      [-550, -670],
      [-1190, 620],
      [-1492, 915],
      [-60, -400],
      [510, -160],
      [-350, -170],
    ].some(([a, b]) => Math.hypot(a - x, b - z) < 297)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.lineCap = ctx.lineJoin = 'round'
  let pathIndex = 0
  for (const path of data.paths) {
    if (pathIndex++ % 128 === 0) await yieldIfBusy()
    if (path.howe || path.canal) continue
    const pts = toPts(path.p)
    ctx.beginPath()
    ctx.moveTo(...pts[0])
    ctx.lineWidth = path.w + 0.8
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        [ex, ez] = pts[i]
      ctx.lineTo(ex, ez)
      field.crossings.push([x, z, ex, ez, path.w])
      if (path.k !== 'road') continue
      const dx = ex - x,
        dz = ez - z,
        len = Math.hypot(dx, dz)
      if (len < 0.01) continue
      const perpX = -dz / len,
        perpZ = dx / len
      for (let t = 9 + random() * 9; t < len; t += 33) {
        const a = x + (dx * t) / len + perpX * (path.w * 0.5 + 1),
          b = z + (dz * t) / len + perpZ * (path.w * 0.5 + 1)
        if (
          onCampus(a, b) &&
          nearCampus(a, b) &&
          !buildings.atEntry(a, b) &&
          !isWater[pixel(a, b)] &&
          !buildings.grid.at(a, b).some((f) => inside(f.rings, a, b))
        )
          candidates.push([a, b, Math.atan2(-perpZ, perpX)])
      }
      for (let t = 0; t < len; t += 4) {
        const a = x + (dx * t) / len,
          b = z + (dz * t) / len
        if (!isWater[pixel(a, b)]) continue
        for (const sign of [-1, 1]) {
          const offset = (path.w * 0.5 + 0.4) * sign
          const ax = a + perpX * offset,
            az = b + perpZ * offset,
            bx = ax + (dx * Math.min(4, len - t)) / len,
            bz = az + (dz * Math.min(4, len - t)) / len
          const y = heightAt(ax, az),
            y2 = heightAt(bx, bz)
          railPath([ax, y + 1.16, az], [bx, y2 + 1.16, bz])
          elevatedRails.push([ax, az, bx, bz])
          rail.beam('#4c5962', [ax, y - 0.1, az], [ax, y + 1.17, az], 0.072)
          for (const h of [0.54, 1.13])
            rail.beam('#586775', [ax, y + h, az], [bx, y2 + h, bz], 0.06)
        }
      }
    }
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(...onHowe(0))
  ctx.lineTo(...onHowe(span))
  ctx.lineCap = 'butt'
  ctx.lineWidth = 2 * edge
  ctx.stroke()
  ctx.lineCap = 'round'
  const center = (canal.left + canal.right) / 2
  ctx.beginPath()
  ctx.moveTo(...canal.at(-2, center))
  ctx.lineTo(...canal.at(canal.length, center))
  ctx.lineCap = 'butt'
  ctx.lineWidth = canal.right - canal.left
  ctx.stroke()
  ctx.lineCap = 'round'
  for (const d of pavedDecks) {
    const mid = (d.left + d.right) / 2
    ctx.beginPath()
    ctx.moveTo(...d.at(0, mid))
    ctx.lineTo(...d.at(d.length, mid))
    ctx.lineCap = 'butt'
    ctx.lineWidth = d.right - d.left
    ctx.stroke()
    ctx.lineCap = 'round'
  }
  // Join the canal service entrance to the walkway above the water mask.
  for (const e of buildings.decks) {
    ctx.beginPath()
    ctx.moveTo(e.x, e.z)
    const reach = 3.1
    ctx.lineTo(e.x + reach * e.nx, e.z + reach * e.nz)
    ctx.lineWidth = e.width + 1.3
    ctx.stroke()
  }
  await yieldIfBusy()
  const water = ctx.getImageData(0, 0, mask.width, mask.height).data
  await yieldIfBusy()
  await channels(field, mask, isWater, water, scene)
  // The raw river mask also covers bridges. Only open channels trigger a splash.
  field.openWater = (x, z) => field.wet(x, z) && !!water[pixel(x, z)] && !deckAllows(x, z, false)
  await yieldIfBusy()
  const booths = new Map(),
    fences = await fenceNetwork(scene, data, field, buildings)
  const slide = buildings.slideFence
  buildings.slideFence = (pos, v, x, z) => {
    slide(pos, v)
    slideHowe(pos, v, x, z)
    canal.slide(pos, v, x, z)
  }
  await yieldIfBusy()
  const eastBlocked = eastFurniture(scene, heightAt, buildings.obstacles)
  function allowed(x, z) {
    const margin = buildings.atEntry(x, z) ? 0.25 : 3
    return (
      onCampus(x, z) &&
      !buildings.obstacles?.blocked(x, z) &&
      x > x0 + margin &&
      z > z0 + margin &&
      x < x0 + W - margin &&
      z < z0 + D - margin &&
      deckAllows(x, z, !water[pixel(x, z)]) &&
      !onSeatingBank(x, z) &&
      !closedNorth(x, z) &&
      !fences.blocked(x, z) &&
      !atBooth(x, z) &&
      !eastBlocked(x, z)
    )
  }
  function atBooth(x, z) {
    for (const blocked of booths.values()) if (blocked(x, z)) return true
    return false
  }

  await yieldIfBusy()
  villageEntry(scene, buildings.obstacles)
  athletics(scene, heightAt, buildings.obstacles)
  await yieldIfBusy()
  northDetails(scene, heightAt, buildings.obstacles)
  addMonuments(scene, heightAt, buildings.obstacles)
  await yieldIfBusy()
  fieldHouses(scene, heightAt, buildings.obstacles)
  await yieldIfBusy()
  const lighting = streetLights(
    data.paths,
    field,
    buildings,
    (x, z) => isWater[pixel(x, z)],
    fences,
    candidates,
  )
  const solids = buildings.obstacles
  for (const [a, b, c, d] of elevatedRails)
    solids?.box(
      (a + c) / 2,
      (b + d) / 2,
      -Math.atan2(d - b, c - a),
      Math.hypot(d - b, c - a) / 2,
      0.07,
    )
  await yieldIfBusy()
  hoops(scene, heightAt, solids)
  await yieldIfBusy()
  lighting.howe = await howeModel(scene, field, solids)
  serviceWalk(scene, field)
  for (const [x, z] of lighting.accepted) solids?.post(x, z)
  for (const b of buildings.records) {
    for (const [x, z] of b.lamps || []) solids?.post(x, z, 0.21)
    for (const box of b.forecourt || []) solids?.box(...box)
    for (const box of b.arcade?.solids || []) solids?.box(...box)
  }
  await yieldIfBusy()
  const lampPositions = lighting.accepted
  const lamp = lamps.mesh(),
    lights = new T.InstancedMesh(lamp.geometry, lamp.material, lampPositions.length)
  lampPositions.forEach(([x, z, yaw], i) =>
    lights.setMatrixAt(
      i,
      new T.Matrix4().makeRotationY(yaw).setPosition(x, heightAt(x, z) - 0.03, z),
    ),
  )
  lights.userData.staticCaster = true
  scene.add(lights)
  const cloth = document.createElement('canvas')
  cloth.width = 256
  cloth.height = 512
  banner(cloth.getContext('2d'), 256, 512)
  const map = new T.CanvasTexture(cloth)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const flags = new T.InstancedMesh(
    new T.PlaneGeometry(0.77, 1.54),
    new T.MeshBasicMaterial({ map }),
    lampPositions.length * 2,
  )
  lampPositions.forEach(([x, z, yaw], i) => {
    for (const side of [0, 1]) {
      const matrix = new T.Matrix4().makeRotationY(yaw).setPosition(x, heightAt(x, z) - 0.03, z)
      matrix.multiply(new T.Matrix4().makeTranslation(0.46, 3.36, side ? -0.009 : 0.009))
      if (side) matrix.multiply(new T.Matrix4().makeRotationY(Math.PI))
      flags.setMatrixAt(2 * i + side, matrix)
    }
  })
  scene.add(flags)
  const glowGeo = new T.BufferGeometry()
  const emitters = lampPositions.flatMap(([x, z]) => [x, heightAt(x, z) + 4.74, z])
  for (const [x, z, yaw, style] of lighting.tour)
    if (style === 'street')
      emitters.push(x + 2.06 * Math.cos(yaw), heightAt(x, z) + 7.85, z - 2.06 * Math.sin(yaw))
  U.uLamps.value = lampAtlas(field, emitters)
  U.uLampRect.value.set(x0, z0, W, D)
  glowGeo.setAttribute('position', new T.Float32BufferAttribute(emitters, 3))
  const glow = new T.Points(
    glowGeo,
    new T.ShaderMaterial({
      uniforms: { ...U },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying float fade;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        fade=1.-smoothstep(100.,320.,-eye.z);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(1750./max(1.,-eye.z),2.,170.);
      }`,
      fragmentShader: `
      varying float fade;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float halo=pow(max(0.,1.-d),3.);
        float bulb=1.-smoothstep(.035,.11,d);
        gl_FragColor=vec4(vec3(1.,.73,.43)*(1.+bulb*5.),fade*(halo*.52+bulb*.48));
      }`,
    }),
  )
  scene.add(glow)
  if (
    isWater.some(Boolean) &&
    data.paths.some((p) => p.k === 'road' && toPts(p.p).some(([x, z]) => isWater[pixel(x, z)]))
  )
    scene.add(rail.mesh())
  await yieldIfBusy()
  furnish(scene, heightAt, solids)
  tourFurniture(scene, heightAt, lighting.tour, solids)
  await yieldIfBusy()
  const cars = [],
    crowd = await traffic(scene, data, buildings, heightAt, allowed, lines, cars)
  await yieldIfBusy()
  const stops = [],
    makeLane = shuttleLanes(data.paths)
  for (const line of lines) {
    const bus = makeBus(line.color)
    scene.add(bus)
    line.lane = makeLane(line)
    line.bus = bus
    line.index = 0
    line.elapsed = 0
    line.dwell = 12
    line.stations.forEach((s) => {
      if (s.platform) {
        if (!booths.has(s.station))
          booths.set(s.station, shelter(scene, heightAt, s.station, lines, solids))
        const [x, z] = s.platform
        stops.push({ ...s, x, z, line })
        return
      }
      const [x, z] = line.path[s.index]
      const pole = pieces()
      pole.beam('#293643', [0, 0, 0], [0, 3.3, 0], 0.057)
      pole.box(line.color, 0, 2.84, 0, 0.69, 0.92, 0.16)
      pole.box('#fafafa', 0, 2.85, 0, 0.46, 0.42, 0.19)
      const sign = pole.mesh()
      const [, , dir] = line.lane.sample(s.index, 0)
      const curb = lighting.signLocation(x, z, dir)
      if (!curb) {
        stops.push({ ...s, x, z, line })
        return
      }
      const [ax, az] = curb
      solids?.post(ax, az, 0.07)
      // Dismount beside the sign instead of inside the pole.
      const side = [Math.sin(dir), Math.cos(dir)]
      s.platform =
        [1, -1]
          .map((f) => [ax + side[0] * f, az + side[1] * f])
          .find(
            ([a, b]) =>
              allowed(a, b) && !buildings.grid.at(a, b).some((o) => inside(o.rings, a, b)),
          ) || curb
      sign.position.set(ax, heightAt(ax, az), az)
      sign.rotation.y = dir
      scene.add(sign)
      stops.push({ ...s, x: ax, z: az, line })
    })
  }
  await yieldIfBusy()
  const signals = trafficSignals(scene, heightAt, buildings.obstacles, data.paths)
  const motor = streetCars(scene, lines, makeLane, heightAt, crowd.people, signals)
  cars.push(...motor.cars)
  const nextPosition = new T.Vector3(),
    offRoad = roadClearance(data.paths)
  function advance(dt, player) {
    signals.advance(dt)
    motor.advance(dt, player)
    for (const line of lines) {
      const { path, bus, index, elapsed, dwell } = line
      line.yielding = false
      if (line.dwell > 0) line.dwell = Math.max(0, line.dwell - dt)
      else {
        const [x, z] = line.path[line.index]
        const inLoop =
          (x > -494 && x < -406 && z > -850 && z < -803) ||
          (x < -1458 && x > -1498 && z > 834 && z < 867) ||
          (x >= -6 && x <= 14 && z >= -426 && z <= -406)
        line.elapsed += dt * (line.lane.reversals.has(line.index) ? 3.4 : inLoop ? 4.8 : 11)
      }
      for (let i = 0; i < path.length; i++) {
        const next = (line.index + 1) % path.length,
          len = line.lane.length[line.index]
        if (len > 0.001 && line.elapsed < len) {
          const [px, pz, yaw] = line.lane.sample(line.index, line.elapsed)
          nextPosition.set(px, heightAt(px, pz), pz)
          if (
            dt > 0 &&
            (crowd.blocksBus(player, bus, nextPosition, yaw) ||
              motor.blocksBus(bus, nextPosition, yaw))
          ) {
            Object.assign(line, { index, elapsed, dwell, yielding: true })
          } else {
            bus.position.copy(nextPosition)
            bus.rotation.y = yaw
          }
          break
        }
        line.index = next
        line.elapsed -= len
        if (line.stations.some((s) => s.index === next)) {
          line.elapsed = 0
          line.dwell = 10
        }
      }
    }
  }
  advance(0)
  return { advance, cars, offRoad, allowed, stops, fences, lighting, ...crowd, glow }
}

function furnish(scene, heightAt, solids) {
  const bench = pieces(),
    pot = pieces()
  for (const side of [-1, 1]) {
    bench.box('#334754', side * 0.75, 0.235, 0, 0.085, 0.47, 0.55)
    bench.box('#334754', side * 0.75, 0.665, 0.252, 0.078, 0.51, 0.06)
  }
  for (let i = 0; i < 5; i++) bench.box('#a26138', 0, 0.48, (i - 2) * 0.119, 1.93, 0.061, 0.104)
  for (let i = 0; i < 3; i++) bench.box('#b37544', 0, 0.612 + i * 0.127, 0.226, 1.93, 0.104, 0.07)
  pot.beam('#938374', [0, 0, 0], [0, 0.59, 0], 0.43, 0.56)
  pot.beam('#d4c4ae', [0, 0.52, 0], [0, 0.64, 0], 0.57)
  pot.oval('#456838', 0, 0.77, 0, 0.58, 0.37, 0.58)
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = 0.1 + (0.4 * (i % 8)) / 8
    pot.oval(
      i % 2 ? '#df663e' : '#ffc04b',
      r * Math.sin(a),
      1.11 - 0.46 * r * r,
      r * Math.cos(a),
      0.073,
      0.061,
      0.077,
    )
  }
  const seat = bench.mesh(),
    planter = pot.mesh()
  const place = (object, x, z, angle) => {
    if (object === seat) solids?.box(x, z, angle, 0.965, 0.3)
    else solids?.post(x, z, 0.57)
    const item = object.clone()
    item.position.set(x, heightAt(x, z), z)
    item.rotation.y = angle
    scene.add(item)
  }
  for (const side of [-1, 1]) {
    const at = (obj, d, w) =>
      place(
        obj,
        -568.8 + 0.717 * d - 0.697 * side * w,
        -479.65 + 0.697 * d + 0.717 * side * w,
        0.8 + (side === 1 ? -0.5 : 0.5) * Math.PI,
      )
    at(planter, 6, 3.8)
    at(seat, 10, 4.1)
    at(planter, 11.8, 4.1)
  }
}

// Movable furniture is illustrative. Keep the mapped paths and stair lanes
// clear. Use fixed colours so furnishings stay unchanged across seasons.
function tourFurniture(scene, heightAt, row, solids) {
  function cluster({ geometry, material }, locations, w, d) {
    const mesh = new T.InstancedMesh(geometry, material, locations.length)
    locations.forEach(([x, z, angle], i) => {
      if (d) solids?.box(x, z, angle, w, d)
      else if (w) solids?.post(x, z, w)
      mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(angle).setPosition(x, heightAt(x, z), z))
    })
    scene.add(mesh)
  }
  const chair = pieces(),
    white = '#ffffff'
  for (let i = -3; i <= 3; i++) {
    const h = 0.81 - 0.019 * i * i
    chair.add(
      new T.BoxGeometry(0.084, h, 0.052).rotateX(0.31),
      white,
      0.092 * i,
      0.32 + h * 0.48,
      0.39,
    )
    chair.box(white, 0, 0.378 - i * 0.014, 0.084 * i, 0.64, 0.043, 0.078)
  }
  for (const s of [-1, 1]) {
    chair.box(white, s * 0.369, 0.58, 0.024, 0.157, 0.057, 0.78)
    chair.box(white, s * 0.329, 0.285, -0.216, 0.073, 0.59, 0.093)
    chair.add(new T.BoxGeometry(0.066, 0.106, 0.898).rotateX(0.5), white, s * 0.284, 0.24, 0.09)
  }
  const red = '#d53e31',
    orange = '#ed7a21',
    green = '#65a340',
    gold = '#f7b927'
  const seats = [
    // Two open lawns between Dugan and Health Sciences, clear of the
    // McGauvran forecourt, diagonal walks and the roadside tree line.
    [-1246, 686, -2.63, red],
    [-1244, 685, 2.76, orange],
    [-1243, 687, 1.4, gold],
    [-1239, 711, -1.83, orange],
    [-1237, 710, 2.88, gold],
    [-1236, 712, 1.35, red],
    // Southwick, in the open lawn beyond the diagonal walk.
    [-459, -563, -2.25, red],
    [-456, -561.5, 1.46, orange],
    [-449, -557, -2.12, orange],
    [-447, -557.4, 2.67, red],
    [-447.8, -554.9, 0.1, gold],
    // East Rec Center lawn. Leave the path to the rotunda open.
    [67, -434, -2.23, orange],
    [69, -434.7, 2.94, gold],
    [70.1, -432.1, 1.15, red],
    [67.6, -431.8, -0.62, red],
    [49, -430, -1.93, red],
    [51, -430.8, 2.85, orange],
    [51.9, -428.7, 1.14, gold],
    [49.4, -428, -0.54, orange],
    [-126, -491, -1.8, orange],
    [-125, -489.6, -0.6, red],
    [-123.5, -491, 1.88, red],
    [160, -395, 1.4, orange],
    [161.8, -395, -1.35, red],
    [164, -394, 0.7, gold],
    [163, -395.4, 2, green],
    [-109, -497, -1, green],
    [-108, -496, 1.4, gold],
    [-117, -490, 0.81, orange],
    [-118.7, -490.8, -1.9, red],
  ]
  const model = chair.mesh()
  for (const tint of [red, orange, green, gold]) {
    const geometry = model.geometry.clone(),
      color = new T.Color(tint)
    const attr = geometry.attributes.color
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, color.r, color.g, color.b)
    cluster(
      { geometry, material: model.material },
      seats.filter((row) => row[3] === tint),
      0.43,
      0.44,
    )
  }
  const iron = '#272e32',
    seat = pieces(),
    table = pieces()
  for (const s of [-1, 1]) {
    seat.box(iron, s * 0.75, 0.242, 0, 0.067, 0.5, 0.54)
    seat.box(iron, s * 0.75, 0.676, 0.24, 0.067, 0.53, 0.056)
    for (const side of [-1, 1]) {
      table.add(
        new T.BoxGeometry(0.087, 0.96, 0.085).rotateX(s * 0.626),
        iron,
        side * 0.65,
        0.36,
        -s * 0.397,
      )
    }
    table.box(iron, s * 0.65, 0.36, 0, 0.094, 0.093, 1.73)
    table.box('#56413a', 0, 0.456, s * 0.72, 1.99, 0.084, 0.342)
  }
  for (let i = -4; i <= 4; i++) {
    seat.box(iron, 0, 0.49, i * 0.059, 1.9, 0.046, 0.039)
    seat.box(iron, 0, 0.743 + i * 0.052, 0.218, 1.9, 0.037, 0.042)
    table.box('#5e4a3e', 0, 0.761, i * 0.105, 2, 0.092, 0.097)
  }
  cluster(
    seat.mesh(),
    [
      ...Array.from({ length: 4 }, (_, i) => [-72 + 2.5 * i, -454.4 - 0.52 * i, Math.PI + 0.205]),
      [474, -234, 0.21],
      [479, -236.9, 1.14],
      [457, -222, 1.9],
      [174, -389.3, -0.55],
      [-1186.7, 683.7, 1.74],
      [-1185.9, 689.1, 1.74],
      [-1203.8, 789, 0.28],
      [-1156.7, 774.8, 0.32],
    ],
    0.96,
    0.28,
  )
  cluster(
    table.mesh(),
    [
      [-82, -456, 0.19],
      [-113, -491, 0.34],
      [168, -398.9, -0.58],
      [177, -393.5, -0.58],
      [185, -388.5, -0.58],
    ],
    1,
    0.91,
  )
  const rack = pieces()
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.88
    for (const s of [-1, 1]) rack.beam(iron, [x, -0.17, s * 0.39], [x, 0.6, s * 0.39], 0.032)
    for (let j = 0; j < 10; j++) {
      const pos = (t) => [x, 0.6 + 0.39 * Math.sin(t * 0.31416), 0.39 * Math.cos(t * 0.31416)]
      rack.beam(iron, pos(j), pos(j + 1), 0.032)
    }
  }
  cluster(
    rack.mesh(),
    [
      [-154.9, -458.8, -0.56],
      [-105.7, -518, 0.2],
      [-84, -509, 1.77],
      [154.5, -419.8, 1.02],
      [168, -385, -0.46],
      [28, -486, 0.18],
    ],
    2.25,
    0.42,
  )
  const hedge = pieces()
  for (let i = 0; i < 9; i++)
    hedge.add(
      new T.IcosahedronGeometry(0.68, 1).scale(0.99, 0.85, 1),
      i % 3 ? '#3d6535' : '#557541',
      0,
      0.36,
      i * 0.77,
    )
  cluster(hedge.mesh(), [
    [-80.5, -471, 0.2],
    [-82.2, -479, 0.2],
    [-85.1, -492, 0.22],
    [-96, -471, 0.21],
    [469, -226, -0.72],
    [463, -220, -0.65],
    [456, -211, -0.42],
    [454, -203, -0.24],
    [101, -485, 1.6],
    [110, -485, 1.55],
    [118, -485, 1.46],
    [139, -481, 1.25],
  ])
  const lamp = pieces()
  lamp.beam(iron, [0, -0.15, 0], [0, 0.19, 0], 0.26, 0.22)
  lamp.beam(iron, [0, 0.18, 0], [0, 0.84, 0], 0.158, 0.113)
  lamp.beam(iron, [0, 0.84, 0], [0, 3.84, 0], 0.092, 0.053)
  lamp.beam(iron, [0, 3.59, 0], [0, 3.68, 0], 0.136, 0.114)
  for (let i = 0; i < 10; i++) {
    const pt = (j) => [
      0.42 * (1 - Math.cos((j * Math.PI) / 10)),
      3.83 + 0.42 * Math.sin((j * Math.PI) / 10),
      0,
    ]
    lamp.beam(iron, pt(i), pt(i + 1), 0.047)
  }
  lamp.beam(iron, [0.84, 3.83, 0], [0.84, 3.63, 0], 0.079, 0.324)
  lamp.oval('#fff3cb', 0.84, 3.624, 0, 0.197, 0.19, 0.197)
  cluster(
    lamp.mesh(),
    row.filter((p) => p[3] !== 'street'),
    0.26,
  )
  // Taller curved-arm lights over the curb at University Crossing.
  const frontage = row.filter((p) => p[3] === 'street')
  if (frontage.length) {
    const pole = pieces(),
      silver = '#a8afb3'
    pole.beam(silver, [0, -0.12, 0], [0, 0.42, 0], 0.19, 0.15)
    pole.beam(silver, [0, 0.42, 0], [0, 6.45, 0], 0.123, 0.067)
    const arc = (i) => [
      1.52 * (1 - Math.cos((i * Math.PI) / 16)),
      6.45 + 1.52 * Math.sin((i * Math.PI) / 16),
      0,
    ]
    for (let i = 0; i < 8; i++) pole.beam(silver, arc(i), arc(i + 1), 0.068)
    pole.beam(silver, arc(8), [2, 7.97, 0], 0.065)
    pole.oval('#737e86', 2.06, 7.96, 0, 0.42, 0.114, 0.211)
    pole.oval('#fff5ca', 2.06, 7.88, 0, 0.36, 0.092, 0.175)
    cluster(pole.mesh(), frontage, 0.21)
  }
}
