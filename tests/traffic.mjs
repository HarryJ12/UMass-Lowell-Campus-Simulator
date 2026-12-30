import assert from 'node:assert/strict'
import { traffic, shuttleContact } from '../dist/src/traffic.js'

export async function checkTraffic({ T, createPlayer, city, lines }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const buildings = { grid: { at: () => [] } },
    heightAt = () => 0,
    allowed = () => true
  const player = createPlayer({ camera, dom: { addEventListener() {} }, buildings, heightAt })
  player.dress({ coat: '#1664d9', hair: '#432d28', skin: '#c67d53', hat: true })
  const bus = new T.Group(),
    dt = 1 / 60
  const paths = Array.from({ length: 12 }, (_, i) => ({ k: 'path', p: [i * 15, 0, i * 15, 60] }))
  const crowd = await traffic(scene, { paths }, buildings, heightAt, allowed, [{ bus }])
  for (const actor of crowd.people) {
    assert(actor.root.scale.y >= 0.89 * 0.7 && actor.root.scale.y <= 1.03 * 0.7)
  }
  const { state, pos } = player
  let hits = []
  Object.assign(state, {
    allowed,
    running: true,
    view: 2,
    dy: -0.7,
    resolve: crowd.resolve,
    onContact: (k) => hits.push(k),
  })
  let time = 0
  for (const mode of ['Walk', 'Bike', 'Scooter']) {
    state.mode = mode
    bus.position.set(500, 0, 500)
    player.go(60, 30)
    time += 2
    crowd.pedestrians(pos, time, dt)
    const actor = crowd.people.find(
      (a) => a.root.visible && !a.dodge && a.d > 6 && a.d < a.route.length - 6,
    )
    assert(actor)
    const { root, route } = actor
    player.go(root.position.x, root.position.z + actor.direction * 4)
    player.look(actor.direction === 1 ? 0 : Math.PI)
    hits = []
    for (let j = 0; j < 90 && !hits.length; j++) {
      crowd.pedestrians(pos, (time += dt), dt)
      player.update(dt)
      assert(root.visible && actor.route === route, 'Lost the walker at close range')
      assert(pos.distanceTo(root.position) >= 0.699, 'Passed through a walker')
    }
    assert.deepEqual(hits, ['person'])
    assert(state.brace > 0, 'Missing silent pedestrian reaction')
    assert(actor.pause > 0)
    const before = root.position.clone()
    for (let i = 0; i < 28; i++) {
      crowd.pedestrians(pos, (time += dt), dt)
      player.update(dt)
    }
    assert(
      root.visible && actor.route === route && root.position.distanceTo(before) > 1,
      'No sidestep',
    )
    hits = []
    bus.position.set(250, 0, 250)
    bus.rotation.y = 0.87
    const normal = new T.Vector3(Math.cos(0.87), 0, -Math.sin(0.87))
    player.go(250 + normal.x * 6, 250 + normal.z * 6)
    player.look(0.87 + Math.PI / 2)
    for (let i = 0; i < 115; i++) {
      player.update(dt)
      assert(!shuttleContact(pos, 0.359, bus), 'Crossed shuttle body')
    }
    assert.deepEqual(hits, ['bus'])
    assert.equal(state.brace, 0, 'Sustained contact must settle')
    state.bus = bus
    player.update(dt)
    assert.equal(pos.distanceTo(bus.position), 0)
    assert.equal(state.contact, null)
    state.bus = null
  }
  // A yielding shuttle elsewhere on campus must never brace the player.
  const vehicle = new T.Group()
  Object.assign(vehicle.userData, { halfWidth: 0.97, halfLength: 2.15 })
  const road = await traffic(
    scene,
    { paths: [] },
    buildings,
    heightAt,
    allowed,
    [{ bus, yielding: true }],
    [{ mesh: vehicle }],
  )
  Object.assign(state, { resolve: road.resolve, dy: 0 })
  for (const mode of ['Walk', 'Bike', 'Scooter']) {
    state.mode = mode
    player.go(0, 20)
    player.update(dt)
    assert.equal(state.contact, null)
    assert.equal(state.brace, 0)
    player.go(0, 2.3)
    player.update(dt)
    assert.equal(state.contact, 'car')
    assert(state.brace > 0)
    for (let j = 0; j < 30; j++) player.update(dt)
    assert.equal(state.brace, 0)
  }
  Object.assign(state, { resolve: crowd.resolve, dy: -0.7 })
  // Mount other students on suitable campus paths and verify the rolling
  // wheels, forward motion, clear endpoints and reaction to the player.
  const mixed = await traffic(
    scene,
    { paths: paths.map((p) => ({ ...p, w: 3 })) },
    buildings,
    heightAt,
    allowed,
    [],
  )
  const observer = new T.Vector3(65, 0, 30)
  mixed.pedestrians(observer, 0, dt)
  const riders = mixed.people.filter((a) => a.root.visible && a.vehicle)
  assert(riders.some((a) => a.mode === 'Bike') && riders.some((a) => a.mode === 'Scooter'))
  assert(mixed.people.some((a) => a.root.visible && a.mode === 'Walk'))
  for (const actor of riders) {
    const wheel = actor.vehicle.children[0],
      start = wheel.rotation.x
    const p = actor.root.position
    let distance = 0
    for (let j = 0; j < 240; j++) {
      const before = p.clone()
      mixed.pedestrians(observer, (time += dt), dt)
      assert(actor.root.visible && actor.route.canRide && p.z > 1 && p.z < 59)
      distance += before.distanceTo(p)
    }
    assert(distance > 9 && Math.abs(wheel.rotation.x - start) > 15)
    const probe = p.clone()
    // Check both sides of the contact boundary for each rider's actual size.
    probe.z += actor.direction * (actor.radius + 0.37)
    assert.equal(mixed.resolve(probe, new T.Vector3(), 'Walk'), null)
    probe.z -= actor.direction * 0.02
    assert.equal(mixed.resolve(probe, new T.Vector3(), 'Walk'), 'person')
    assert(probe.distanceTo(p) >= actor.radius + 0.359 && actor.pause > 0)
  }
  // Real route and clock. Do not skip a station or jump forward after yielding.
  for (const line of lines) {
    const index = line.path.findIndex(([x, z], i) => {
      const [a, b] = line.path[i + 1] || [x, z]
      return (
        Math.hypot(x - a, z - b) > 12 &&
        Math.hypot(x + 1174, z - 553) > 60 &&
        Math.hypot(x - 126, z + 402) > 60
      )
    })
    assert(index >= 0, line.name)
    Object.assign(line, { index, elapsed: 2, dwell: 0 })
    city.advance(0)
    const { bus } = line
    const front = new T.Vector3(0, 0, -5).applyQuaternion(bus.quaternion)
    const blocker = { pos: bus.position.clone().add(front), state: { mode: 'Walk' } }
    for (let i = 0; i < 12; i++) city.advance(dt, blocker)
    assert(line.yielding, line.name + ' did not yield')
    const paused = line.elapsed
    for (let i = 0; i < 60; i++) city.advance(dt, blocker)
    assert.equal(line.elapsed, paused)
    assert(!shuttleContact(blocker.pos, 0.36, bus))
    blocker.pos.x += 20
    city.advance(dt, blocker)
    assert(!line.yielding && line.elapsed > paused && line.elapsed - paused < 0.19)
    const delta = line.elapsed - paused
    blocker.pos.copy(bus.position).add(front)
    blocker.state.bus = bus
    for (let i = 0; i < 12; i++) city.advance(dt, blocker)
    assert(!line.yielding && Math.abs(line.elapsed - paused - 13 * delta) < 1e-6)
  }
  const speeds = []
  for (const mode of ['Bike', 'Scooter']) {
    state.mode = mode
    player.go(-500, 0)
    player.look(0)
    for (let i = 0; i < 180; i++) player.update(dt)
    const start = pos.z
    for (let i = 0; i < 60; i++) player.update(dt)
    speeds.push(Math.round((start - pos.z) * 100) / 100)
  }
  assert.deepEqual(speeds, [13, 26])
  return { speeds, pedestrianRuns: 3, stoppedShuttleRuns: 3, yielding: lines.map((l) => l.name) }
}
