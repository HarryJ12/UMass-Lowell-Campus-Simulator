import { registerHooks } from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { play } from '../server/play.mjs'
import { database } from '../server/local.mjs'
const imports = JSON.parse(
  fs.readFileSync('dist/index.html', 'utf8').match(/<script type="importmap">(.+)<\/script>/)[1],
).imports
registerHooks({
  resolve(s, c, next) {
    return imports[s]
      ? { shortCircuit: true, url: new URL('../dist/' + imports[s], import.meta.url).href }
      : next(s, c)
  },
})
const T = await import('three')
const { pitches, bounce, strike, sports } = await import('../dist/src/football.js')
const { railPath } = await import('../dist/src/grinds.js')
const { createPlayer } = await import('../dist/src/player.js')
const { trafficSignals } = await import('../dist/src/signals.js')
const { tricks } = await import('../dist/src/stunts.js')
const fieldScene = new T.Scene()
sports(fieldScene, () => 0, { pos: new T.Vector3() })
for (const ball of fieldScene.children) {
  const shades = ball.geometry.attributes.color.array
  assert(
    ball.material.isMeshBasicMaterial && Math.max(...shades) > 0.9 && Math.min(...shades) < 0.01,
  )
}
for (const pitch of pitches)
  for (const dir of [-1, 1]) {
    const ball = {}
    strike(ball, [0, (pitch[1] - 10) * dir, 0, 12 * dir, 0, 2])
    let up = 0,
      prev = 0
    for (let i = 0; i < 600 && !ball.goal; i++) {
      bounce(ball, pitch)
      if (prev < 0 && ball.lift > 0) up++
      prev = ball.lift
    }
    assert(up > 0 && ball.goal)
    strike(ball, [0, (pitch[1] - 10) * dir, pitch[3] + 1, 12 * dir, 0, 2])
    for (let i = 0; i < 400; i++) bounce(ball, pitch)
    assert(!ball.goal && Math.abs(ball.u) > pitch[1])
    strike(ball, [0, 0, 0, 12.08, 0, 1.93])
    let peak = 0
    for (let i = 0; i < 600; i++) {
      bounce(ball, pitch)
      peak = Math.max(peak, ball.h)
    }
    assert(ball.u > 14 && ball.u < 27 && peak < 0.21)
    ball.fences = [[-10, pitch[2] + 4, 10, pitch[2] + 4]]
    strike(ball, [0, 0, pitch[2] - 1, 0, 9, 1])
    for (let i = 0; i < 120 && ball.b > 0; i++) bounce(ball, pitch)
    assert(ball.v > pitch[2] + 3 && ball.b < 0 && ball.b > -3)
  }
globalThis.addEventListener = () => {}
railPath([0, 1, 0], [0, 1, -23], [0, 0.5, -29], [0, 0.5, -60])
for (const mode of ['Scooter', 'Bike']) {
  const craft = createPlayer({
    camera: new T.PerspectiveCamera(),
    heightAt: () => 0,
    dom: { addEventListener() {} },
    buildings: { grid: { at: () => [] } },
  })
  craft.dress({ coat: '#1664d9', hair: '#432d28', skin: '#c67d53', hat: true })
  craft.go(0.4, 0)
  craft.setMode(mode)
  const { state: s } = craft
  Object.assign(s, { allowed: () => true, running: true, dy: -1 })
  craft.jump()
  for (let i = 0; i < 260 && craft.pos.z > -35; i++) craft.update(1 / 60)
  assert(s.grind && s.metres > 20 && s.combo === 1 && Math.abs(craft.pos.y - 0.5) < 0.01)
  craft.jump()
  craft.jump()
  for (let i = 0; i < 23; i++) craft.update(1 / 60)
  assert(!s.grind && s.combo === 2)
  assert.equal(new Set(tricks[mode].map((v) => v[0])).size, 14)
}
const signals = trafficSignals(new T.Scene(), () => 0)
assert.equal(signals.intersections.length, 16)
for (const j of signals.intersections) {
  const { dx, dz } = j.arms[0],
    vehicle = {
      position: { x: j.x + dx * 15, z: j.z + dz * 15 },
      rotation: { y: Math.atan2(dx, dz) },
      userData: { halfLength: 2 },
    }
  const colors = new Set()
  for (let t = 0; t < 32; t++) {
    const light = j.arms[0].light
    colors.add(light)
    if (light === 0) assert(signals.gap(vehicle) <= 3.01)
    if (light === 2) assert(signals.gap(vehicle) > 10)
    signals.advance(1)
  }
  assert.equal(colors.size, 3)
}
const file = 'test-' + process.pid + '.sqlite'
let db = await database(file)
const post = async (body, t = 1000) =>
  play(
    new Request('http://localhost/api/play', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    db,
    t,
  )
const a = 'a'.repeat(32),
  b = 'b'.repeat(32),
  visit = 'c'.repeat(32)
for (const token of [a, a, b]) assert.equal((await post({ token, visit })).status, 200)
db.close()
db = await database(file)
const row = (await db.execute('select visits,browsers from visits')).rows[0]
assert.equal(row.visits, 2)
assert.equal(row.browsers, 1)
const pose = Array(15).fill(0),
  style = ['woman', 'hoodie', '#123abc', '#aaa', '#fff', 'false']
assert.equal((await post({ token: a, pose: [], style })).status, 400)
const packet = (token, t) => post({ token, pose, style }, t).then((r) => r.json())
assert.equal((await packet(a)).online, 1)
assert.equal((await packet(b)).online, 2)
assert.equal((await packet(a, 8000)).online, 1)
db.close()
fs.unlinkSync(file)
console.log('Passed all six goals, grinds, jumps, signals, reconnect, visit persistence and expiry')
