import { registerHooks } from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { walkEast, eastRoutes } from './east.mjs'
import { applySurvey } from '../dist/src/survey.js'
import { obstacles } from '../dist/src/obstacles.js'
import { bankRails, canal, gateT, schoolDecks } from '../dist/src/bridgeDecks.js'
import { fieldBuildings, poles } from '../dist/src/broadway.js'
import { roadClearance } from '../dist/src/curbs.js'
const read = (f) => fs.readFileSync('dist/' + f, 'utf8')
const imports = JSON.parse(
  read('index.html').match(/<script type="importmap">(.+)<\/script>/)[1],
).imports
registerHooks({
  resolve(s, c, next) {
    return imports[s]
      ? { shortCircuit: true, url: new URL('../dist/' + imports[s], import.meta.url).href }
      : next(s, c)
  },
})
const T = await import('three')
const { makeHeightField, terrainGeometry } = await import('../dist/src/terrain.js')
const { createPlayer } = await import('../dist/src/player.js')
const { streets } = await import('../dist/src/streets.js')
const { checkTraffic } = await import('./traffic.mjs')
const { hammocks } = await import('../dist/src/eastFurniture.js')
const data = JSON.parse(read('data/lowell.json'))
const raw = Uint8Array.from(fs.readFileSync('dist/data/relief.bin')).buffer
const water = applySurvey(data, JSON.parse(read('data/survey.json')), raw)
const field = { ...makeHeightField(data.terrain), water: makeHeightField(water).heightAt }
// Check the batched normals against Three.js on the actual campus mesh.
const terrain = await terrainGeometry(field)
const batched = terrain.attributes.normal.array.slice()
terrain.computeVertexNormals()
assert.ok(batched.every((value, i) => value === terrain.attributes.normal.array[i]))
terrain.dispose()
const scene = new T.Scene(),
  solids = obstacles(),
  buildings = {
    obstacles: solids,
    grid: { at: () => [] },
    atEntry: () => false,
    records: [],
    decks: [],
  }
const ctx = new Proxy(
  {},
  { get: (_, k) => (k === 'getImageData' ? () => ({ data: [] }) : () => {}) },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
globalThis.addEventListener = () => {}
const lines = JSON.parse(read('data/routes.json'))
const city = await streets(scene, data, field, buildings, lines)
const clear = roadClearance(data.paths)
const markup = read('index.html')
assert.deepEqual(
  [...markup.matchAll(/data-mode="(.*?)"/g)].map((m) => m[1]),
  ['Walk', 'Bike', 'Scooter', 'Jetpack'],
)
assert(!/Drone|id="(fly|info|pilot|grid|avoid)"|Custom time|Explore from above/.test(markup))
assert.match(markup, /id="radar".*<span id="place">/)
assert(!markup.includes('id="altitude"'))
assert(!markup.includes('id="impact"'))
assert.match(markup, /id="exitNow" hidden>Exit now/)
assert(!markup.includes('Choose a campus building or street.'))
assert.match(markup, /<p role="status" id="mapStatus"><\/p><footer>.*OpenStreetMap contributors/)
assert(!markup.split('id="pauseMenu"')[1].split('</section>')[0].includes('data-open="atlas"'))
// Check the continuous vehicle envelope, including the last/first join.
// Narrow loops and dedicated stop drives already have their own paths.
const widths = new Map()
for (const { k, p, w } of data.paths)
  if (k === 'road')
    for (let j = 2; j < p.length; j += 2) {
      const a = p.slice(j - 2, j),
        b = p.slice(j, j + 2)
      widths.set(a + ',' + b, w)
      widths.set(b + ',' + a, w)
    }
for (const { name, path, stations, lane } of lines) {
  for (const [i, length] of lane.length.entries()) {
    const next = (i + 1) % path.length
    const [x, z] = path[i],
      [u, v] = path[next],
      len = Math.hypot(u - x, v - z)
    const [a, b] = lane.sample(i, length),
      [c, d] = lane.sample(next, 0)
    assert(Math.hypot(a - c, b - d) < 0.001, name + ' lane jump ' + i)
    const wide = widths.get(path[i] + ',' + path[next]) >= 7
    for (let j = 0; j < length; j += 0.4) {
      const [px, pz, yaw] = lane.sample(i, j)
      assert(Number.isFinite(yaw) && !clear(px, pz, -1.3), name + ' off pavement ' + i)
      if (wide && j > 7 && j < length - 7 && !lane.reversals.has(i)) {
        assert(((u - x) * (pz - z) - (v - z) * (px - x)) / len > 1.2, name + ' centerline ' + i)
      }
    }
  }
  for (const { index, platform } of stations)
    if (platform) {
      const [x, z, yaw] = lane.sample(index, 0)
      assert(
        (platform[0] - x) * Math.cos(yaw) - (platform[1] - z) * Math.sin(yaw) > 1.35,
        name + ' platform on wrong side ' + index,
      )
    }
}
assert.equal(hammocks.length, 2)
for (const t of [-2.45, 0, 2.45]) {
  assert(
    !solids.blocked(119.6 + t * Math.cos(0.34), -426.9 + t * Math.sin(0.34)),
    'Stale hammock collision',
  )
}
for (const q of [...fieldBuildings, ...poles, ...hammocks])
  assert(solids.blocked(q[0], q[1]), q.join())
for (const q of [...hammocks, ...poles]) assert(clear(q[0], q[1], 0.1), q.join())
assert(!city.allowed(...canal.at(gateT, -5.57)))
const stairs = scene.getObjectByName('Locked canal maintenance stairs and landing')
stairs.geometry.computeBoundingBox()
assert(stairs.geometry.boundingBox.min.x > -250, 'Service walk still crosses the water')
assert(!city.fences.blocked(...canal.at(48, -8.7)), 'Duplicate mesh at the locked gate')
for (const name of [
  'Locked canal maintenance stairs and landing',
  'Broadway field buildings and overhead utilities',
  'East Campus walks',
]) {
  const mesh = scene.getObjectByName(name)
  assert(mesh.geometry.attributes.position.array.every(Number.isFinite), name)
}
const camera = new T.PerspectiveCamera()
const player = createPlayer({
  camera,
  dom: { addEventListener() {} },
  buildings,
  heightAt: field.heightAt,
})
player.dress({ coat: '#1664d9', hair: '#432d28', skin: '#c67d53', hat: true })
player.state.allowed = city.allowed
const extra = {
  north: data.paths.find((a) => a.p[0] === -458.4 && a.p[2] === -448),
  canalBank: data.paths.find((a) => a.p[0] === -262.7 && a.p[2] === -261.8),
  south: data.paths.find((a) => a.p[0] === -1099.6 && a.p.length > 50),
}
const { toPts } = await import('../dist/src/geom.js')
const routes = Object.fromEntries(
  Object.entries(extra).map(([k, v]) => [
    k,
    toPts(v.p).filter(([x, z]) => k !== 'south' || (z > 670 && z < 930)),
  ]),
)
// Both School Street walks cross two river spans and the bend on the island.
routes.schoolWest = [
  [-845.4, -63],
  [-852.2, -69.5],
  [-891.1, -105.7],
  [-921.6, -129.6],
  [-964.4, -163.2],
  [-970, -167.8],
]
routes.schoolEast = [
  [-842.5, -80.8],
  [-872.1, -108.7],
  [-879, -114.8],
  [-918, -145.5],
  [-962.5, -180.5],
]
for (const d of schoolDecks)
  for (let t = 12; t < d.length - 12; t += 0.5) {
    const h = field.heightAt(...d.at(t))
    for (const n of [-6.6, 6.8, 8.2]) {
      const pt = d.at(t, n)
      assert(!field.openWater(...pt))
      assert(city.allowed(...pt), 'Obstructed School Street sidewalk ' + pt)
      assert(Math.abs(field.heightAt(...pt) - h) < 0.06, 'Uneven School Street deck ' + pt)
    }
  }
// Each movement test has a per-waypoint deadline. Divide the 117 m straight.
routes.canalBank.splice(-1, 0, [-57.1, -249.95])
console.log('Movement runs', walkEast(player, { ...routes, ...eastRoutes }))
await checkTraffic({ T, createPlayer, city, lines })
const { shuttleExit, shuttleContact } = await import('../dist/src/traffic.js')
const circuits = new Set(city.cars.map((v) => v.route))
assert.equal(circuits.size, 3)
for (const route of circuits) {
  assert(route.halts.length > 0)
  for (const [x, z, yaw] of route.points)
    assert(Number.isFinite(yaw) && !clear(x, z, -0.82), 'Car off road ' + [x, z])
}
for (const l of lines)
  for (const i of l.path.keys()) {
    const [x, z, yaw] = l.lane.sample(i, 0)
    l.bus.position.set(x, field.heightAt(x, z), z)
    l.bus.rotation.y = yaw
    const q = shuttleExit(l.bus, city, lines, buildings, field.heightAt)
    assert(q && clear(...q, 0) && city.allowed(...q), 'No safe exit ' + [l.name, i])
  }
city.advance(0)
const lead = city.cars.find((v) => v.nextStop - v.d > 50 && v.route.at(Math.floor(v.d))[3] > 9)
const [px, pz] = lead.route.at(Math.floor(lead.d) + 14)
const walker = { state: { mode: 'Walk' }, pos: new T.Vector3(px, field.heightAt(px, pz), pz) }
const start = lead.d
for (let i = 0; i < 150; i++) {
  city.advance(1 / 30, walker)
  assert(!shuttleContact(walker.pos, 0.36, lead.mesh), 'Car crossed player')
}
assert(lead.d > start + 2 && lead.d < start + 13 && lead.speed < 0.2, 'Car failed to stop')
for (let i = 0; i < 120; i++) city.advance(1 / 30)
assert(lead.d > start + 15, 'Car failed to resume')
// Run the player controller in isolation, including keyboard and touch flight.
const keys = {}
globalThis.addEventListener = (name, fn) => (keys[name] = fn)
let roof = [],
  flooded = false
const followCamera = new T.PerspectiveCamera()
const craft = createPlayer({
  camera: followCamera,
  dom: { addEventListener() {} },
  heightAt: () => 0,
  field: { openWater: (x) => flooded && x > -546, level: () => -2 },
  buildings: { grid: { at: () => roof } },
})
const suit = { coat: '#1664d9', hair: '#432d28', skin: '#c67d53', hat: true }
craft.dress(suit)
Object.assign(craft.state, { running: true, allowed: () => true })
craft.go(-550, -500)
craft.update(1 / 60)
// Measure only visible meshes so hidden jetpack and bike parts cannot change the result.
const bounds = new T.Box3()
craft.rig.updateMatrixWorld(true)
craft.rig.traverseVisible((obj) => {
  if (obj.isMesh && obj.geometry.attributes.color) bounds.expandByObject(obj, true)
})
const { car } = await import('../dist/src/parking.js')
const sedan = new T.Box3().setFromObject(car('#ad3333', false), true)
assert.equal(craft.rig.scale.y, 0.7)
assert(Math.abs(bounds.min.y) < 0.04 && bounds.max.y < sedan.max.y)
console.log('Standing height and sedan roof', bounds.max.y.toFixed(2), sedan.max.y.toFixed(2))
function run(mode, code, shift = false) {
  craft.clear()
  craft.go(-550, -500)
  craft.setMode(mode)
  keys.keydown({ code })
  if (shift) keys.keydown({ code: 'ShiftLeft' })
  for (let i = 0; i < 60; i++) craft.update(1 / 60)
  craft.clear()
  return craft.pos.clone().sub(new T.Vector3(-550, 0, -500))
}
const speed = -run('Scooter', 'KeyW').z
assert(speed > 23 && speed < 26)
assert(Math.abs(run('Jetpack', 'KeyW').z + speed) < 0.001)
assert(Math.abs(run('Jetpack', 'KeyS', true).z - speed) < 0.001)
assert(
  Math.abs(run('Jetpack', 'KeyA').x + speed) < 0.001 &&
    Math.abs(run('Jetpack', 'KeyD').x - speed) < 0.001,
)
assert(craft.pos.y > 10 && craft.rig.getObjectByName('Jetpack').visible)
craft.dress({ ...suit, gender: 'woman' })
keys.keydown({ code: 'KeyE' })
for (let i = 0; i < 60; i++) craft.update(1 / 60)
assert(craft.pos.y > 20 && craft.rig.getObjectByName('Jetpack').visible)
craft.clear()
craft.state.climb = -1
const tick = (n) => {
  for (let i = 0; i < n; i++) craft.update(1 / 60)
}
tick(200)
assert.equal(craft.state.mode, 'Walk')
assert(craft.state.ground && craft.pos.y === 0 && !craft.rig.getObjectByName('Jetpack').visible)
assert.equal(craft.state.climb, 0)
craft.setMode('Jetpack')
roof = [
  {
    top: 32,
    base: 0,
    rings: [
      [
        [-610, -540],
        [-490, -540],
        [-490, -440],
        [-610, -440],
      ],
    ],
  },
]
tick(60)
assert(craft.pos.y > 33)
keys.keydown({ code: 'KeyQ' })
tick(50)
craft.clear()
assert.equal(craft.state.mode, 'Walk')
assert.equal(craft.pos.y, 32)
assert(craft.state.ground)
craft.state.allowed = () => false // Street-level obstacles don't block rooftop travel.
const origin = craft.pos.clone()
keys.keydown({ code: 'KeyW' })
tick(60)
assert(craft.pos.z < origin.z - 3 && craft.pos.y === 32)
craft.state.allowed = () => true
roof = []
tick(135)
assert(craft.state.tumble > 0 && craft.state.ground)
tick(60)
craft.clear()
assert.equal(craft.state.tumble, 0)
const { roofHeight } = await import('../dist/src/roofs.js')
const block = new T.Group()
for (const [x, h] of [
  [0, 9],
  [6, 16],
]) {
  const wing = new T.Mesh(new T.BoxGeometry(6, h, 6))
  wing.position.set(x, h / 2, 0)
  block.add(wing)
}
const b = { top: 16, base: 0, roofMesh: block }
assert.equal(roofHeight(b, 0, 0), 9)
assert.equal(roofHeight(b, 6, 0), 16)
assert(!/Mega Jump|id="mega"/.test(markup))
const results = []
craft.state.onTrick = (name, total) => results.push([name, total])
for (const mode of ['Walk', 'Bike', 'Scooter']) {
  craft.go(-550, -500)
  craft.setMode(mode)
  keys.keydown({ code: 'KeyG' })
  tick(70)
  keys.keyup({ code: 'KeyG' })
  assert(craft.state.ground)
  results.length = 0
  craft.jump()
  tick(5)
  craft.jump()
  craft.jump()
  tick(19)
  assert.equal(results.length, 0)
  tick(25)
  if (mode === 'Walk') assert.equal(results.length, 0)
  else
    assert.deepEqual(
      results.map((r) => r[1]),
      [1, 2],
    )
  tick(120)
  assert(craft.state.ground && !craft.state.trick && !craft.state.combo)
  if (mode === 'Walk') continue
  // A long roof drop can score beyond 25 rotations without renewed lift.
  results.length = 0
  craft.pos.y = 52
  tick(1)
  assert(!craft.state.ground)
  for (let i = 0; i < 900 && !craft.state.ground; i++) {
    if (i % 16 === 0) craft.jump()
    tick(1)
  }
  assert(results.length >= 25)
  assert.equal(new Set(results.map((r) => r[0])).size, 14)
  results.forEach(([, total], i) => assert.equal(total, i + 1))
  assert(craft.state.ground && craft.state.landing > 0 && !craft.state.tumble)
  assert.equal(craft.state.mode, mode)
  tick(30)
  assert.equal(craft.state.landing, 0)
  const roofTotal = results.length
  craft.jump()
  craft.jump()
  tick(22)
  assert.equal(results.at(-1)[1], roofTotal + 1)
  tick(140)
  assert.equal(craft.state.combo, 0)
  // Keep tapping on level ground. Count actual rotations through ×100,
  // then let the connection window expire and start again at ×1.
  results.length = 0
  for (let i = 0; i < 6000 && results.length < 125; i++) {
    if (i % 10 === 0) craft.jump()
    tick(1)
  }
  assert.equal(results.length, 125)
  results.forEach(([, total], i) => assert.equal(total, i + 1))
  console.log(mode, 'flat-ground combo', craft.state.combo)
  tick(160)
  assert(craft.state.ground && !craft.state.combo)
  craft.jump()
  craft.jump()
  tick(22)
  assert.equal(results.at(-1)[1], 1)
  tick(80)
  // Open water restores the last dry landing on foot.
  let splashes = 0
  craft.state.onSplash = () => splashes++
  flooded = true
  craft.go(-550, -500)
  craft.pos.y = 13
  craft.pos.x = -540
  tick(130)
  assert.equal(splashes, 1)
  assert.equal(craft.state.mode, 'Walk')
  assert(craft.state.ground && craft.pos.x === -550 && craft.pos.y === 0 && !craft.state.combo)
  flooded = false
}
craft.setMode('Jetpack')
craft.jump()
tick(60)
assert(!craft.state.trick)
craft.setMode('Walk')
tick(80)
assert.equal(craft.state.mode, 'Walk')
assert(craft.state.ground && craft.state.tumble > 0)
// Check the shoulder roll against rendered vertices, including the cap.
// The invisible bike and jetpack must not prop up the body.
const impact = craft.pos.clone()
let lowest = Infinity
for (let frame = 0; craft.state.tumble; frame++) {
  assert(frame < 80)
  craft.rig.updateMatrixWorld(true)
  let bottom = Infinity
  craft.rig.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.color) return
    const coords = o.geometry.attributes.position,
      point = new T.Vector3()
    for (let i = 0; i < coords.count; i++)
      bottom = Math.min(bottom, point.fromBufferAttribute(coords, i).applyMatrix4(o.matrixWorld).y)
  })
  assert(Math.abs(bottom - craft.pos.y) < 0.01)
  lowest = Math.min(lowest, craft.rig.children[0].position.y)
  tick(1)
}
assert(lowest < 0.36 && craft.pos.distanceTo(impact) > 1 && craft.pos.distanceTo(impact) < 2.3)
assert.equal(craft.rig.children[0].position.y, 0.91)
// A sprinting jetpack dismount should flow straight back into the run.
craft.go(-550, -500)
craft.setMode('Jetpack')
tick(60)
craft.setMode('Walk')
craft.state.dy = -1
for (let i = 0; i < 120 && !craft.state.ground; i++) tick(1)
let rollFrames = 0,
  high = -Infinity,
  low = Infinity
while (craft.state.tumble) {
  assert(++rollFrames < 40)
  const before = craft.pos.clone()
  high = Math.max(high, followCamera.position.y)
  low = Math.min(low, followCamera.position.y)
  tick(1)
  assert(craft.pos.distanceTo(before) > 0.14, 'Sprint stalled during roll')
}
assert(rollFrames >= 30 && rollFrames <= 35)
assert(high - low < 0.25, 'Camera followed the tuck too far')
craft.clear()
for (const name of ['South Campus', 'Recreation Center'])
  assert(scene.getObjectByName(name + ' monument sign'))
const { lowellNow } = await import('../dist/src/solar.js')
assert.deepEqual(lowellNow(new Date('2026-01-01T04:30Z')), { date: '2025-12-31', minute: 1410 })
assert.deepEqual(lowellNow(new Date('2026-07-01T04:30Z')), { date: '2026-07-01', minute: 30 })
assert.equal(lowellNow(new Date('2026-03-08T07:00Z')).minute, 180)
console.log('Jetpack and Lowell clock passed')

const { seasonFor, exploration } = await import('../dist/src/explore.js')
const { U } = await import('../dist/src/look.js')
const menu = markup.split('id="weather">')[1].split('</select>')[0]
const options = [...menu.matchAll(/<option value="(\d+)">([^<]+)/g)]
assert.deepEqual(
  options.map((m) => m[2]),
  ['Clear', 'Fog', 'Rain', 'Snow', 'Light snow', 'Cloudy', 'Drizzle'],
)
const controls = { season: {}, weather: {}, wind: {} }
document.getElementById = (id) => controls[id]
const weatherScene = new T.Scene(),
  prefs = { weather: 8, season: 0 }
const effects = exploration(
  { scene: weatherScene, player: { state: {} }, field: {} },
  prefs,
  () => {},
)
for (const [i, season] of [3, 3, 2, 2, 2, 1, 1, 1, 0, 0, 0, 3].entries()) {
  const date = '2026-' + String(i + 1).padStart(2, '0') + '-01'
  assert.equal(seasonFor(date), season)
  effects.setDate(date)
  assert.equal(U.uSeason.value, season)
  assert.equal(prefs.weather, season === 3 ? 4 : 0)
  assert.equal(U.uTreeSnow.value, season === 3 ? 0.68 : 0)
}
effects.setDate('2026-12-26')
assert.equal(U.uSeason.value, 3)
assert.equal(U.uWeather.value, 3)
const counts = [],
  cover = [],
  treeSnow = []
for (const [, value] of options) {
  controls.weather.value = value
  controls.weather.oninput()
  effects.air(60, new T.PerspectiveCamera())
  counts.push(weatherScene.children[0].geometry.drawRange.count)
  cover.push(U.uSnow.value)
  treeSnow.push(U.uTreeSnow.value)
  assert([U.uCloud.value, U.uFog.value.x, U.uWeather.value].every(Number.isFinite))
}
assert(counts[4] > 0 && counts[4] < counts[3] / 4)
assert(counts[6] > 0 && counts[6] < counts[2])
assert(cover[4] > 0 && cover[4] < cover[3] / 4)
assert(treeSnow[0] > 0 && treeSnow[0] < treeSnow[4] && treeSnow[4] < treeSnow[3])
assert.equal(prefs.weather, 6)
effects.setDate('2027-03-01')
assert.equal(prefs.season, 2)
assert.equal(U.uTreeSnow.value, 0)
assert.equal(prefs.weather, 0)
console.log('Season boundaries and seven weather presets passed')
