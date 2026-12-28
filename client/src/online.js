import * as T from 'three'
import { characterScale, student, cycle, jetpack } from './rider.js'
import { pose, rollDuration } from './stunts.js'

const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
const token = random(),
  modes = ['Walk', 'Bike', 'Scooter', 'Jetpack']
async function send(body, closing = false) {
  const r = await fetch('/api/play', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, ...body }),
    keepalive: closing,
    signal: AbortSignal.timeout(4800),
  })
  if (!r.ok) throw Error('Campus offline')
  return r.json()
}
export function arrive() {
  let visit = random()
  try {
    const key = 'campus-browser',
      saved = localStorage.getItem(key)
    if (saved) visit = saved
    else localStorage.setItem(key, visit)
  } catch {}
  send({ visit }).catch(() => setTimeout(() => send({ visit }).catch(() => {}), 8000))
}
function avatar(scene, style) {
  const [gender, outfit, coat, hair, skin, hat] = style
  const rig = new T.Group(),
    pivot = new T.Group(),
    body = new T.Group()
  rig.name = 'Online player'
  rig.scale.setScalar(characterScale)
  rig.add(pivot)
  pivot.add(body)
  body.position.y = -0.91
  const model = student({ gender, outfit, coat, hair, skin, hat: hat === 'true' }),
    pack = jetpack(),
    bike = cycle(true),
    scooter = cycle(false)
  model.torso.add(pack.root)
  body.add(model.root, bike, scooter)
  const light = new T.MeshBasicMaterial({ color: 0x56fff2, toneMapped: false })
  const halo = new T.Mesh(new T.TorusGeometry(0.56, 0.022, 6, 32), light)
  halo.rotation.x = Math.PI / 2
  halo.position.y = 0.09
  rig.add(halo)
  scene.add(rig)
  let snapshot, start, gap
  const to = new T.Vector3(),
    from = new T.Vector3()
  return {
    style: style.join(),
    dispose() {
      scene.remove(rig)
      rig.traverse((o) => o.geometry?.dispose())
      light.dispose()
    },
    update(p) {
      const first = !snapshot
      snapshot = p
      const now = performance.now()
      gap = Math.min(450, Math.max(80, now - (start || 0)))
      start = now
      to.fromArray(p)
      if (first || rig.position.distanceToSquared(to) > 625) rig.position.copy(to)
      from.copy(rig.position)
    },
    frame(dt) {
      const [
        ,
        ,
        ,
        yaw,
        mode,
        phase,
        ground,
        pace,
        index,
        progress,
        tumble,
        grind,
        landing,
        sprint,
        pitch,
      ] = snapshot
      const age = performance.now() - start,
        f = Math.min(1, age / gap)
      const moved = rig.position.distanceTo(to)
      rig.position.lerpVectors(from, to, f)
      rig.rotation.order = 'YXZ'
      rig.rotation.x = pitch
      rig.rotation.y +=
        Math.atan2(Math.sin(yaw - rig.rotation.y), Math.cos(yaw - rig.rotation.y)) *
        Math.min(1, dt * 15)

      const st = {
        mode: modes[mode],
        phase: phase + pace * age * 0.001,
        ground,
        sprint,
        landing,
        grind,
        trickIndex: index,
        progress: Math.min(1, progress + age / 350),
        tumble: tumble ? Math.min(1, tumble + age / (rollDuration * 1000)) : 0,
      }
      bike.visible = mode === 1
      scooter.visible = mode === 2
      pack.root.visible = mode === 3
      if (mode === 3) pack.thrust(dt, pace, 0)
      if (mode === 1 || mode === 2)
        (bike.visible ? bike : scooter).roll(
          (moved - rig.position.distanceTo(to)) / characterScale,
          phase,
        )
      pose(st, pivot, bike, scooter)
      model.animate(st, pace, dt)
    },
  }
}
export function multiplayer(scene, player, prefs, sports) {
  const peers = new Map(),
    label = document.getElementById('online'),
    st = player.state,
    p = player.pos
  let last = p.clone(),
    busy = false,
    next = 0,
    joined = false,
    stamp = 0,
    retry = 0,
    failures = 0
  function clear() {
    for (const peer of peers.values()) peer.dispose()
    peers.clear()
  }
  function exit() {
    if (joined) send({ leave: true }, true).catch(() => {})
    joined = false
    stamp++
    clear()
    label.textContent = ''
    next = retry = failures = 0
    st.peers = []
  }
  addEventListener('pagehide', exit)
  async function sync(now) {
    if (!joined) label.textContent = 'Connecting…'
    busy = true
    joined = true
    const epoch = stamp
    const pace = Math.min(
      1,
      (p.distanceTo(last) * 1000) / (Math.max(1, now - (sync.last || 0)) * 4),
    )
    last.copy(p)
    sync.last = now
    const pose = [
      p.x,
      p.y,
      p.z,
      st.yaw,
      modes.indexOf(st.mode),
      st.phase,
      +st.ground,
      pace,
      st.trickIndex ?? -1,
      st.progress || 0,
      st.tumble || 0,
      +!!st.grind,
      st.landing || 0,
      +st.sprint,
      player.rig.rotation.x,
    ].map((v) => Math.round(v * 1000) / 1000)
    const style = ['gender', 'outfit', 'coat', 'hair', 'skin', 'hat'].map((k) => String(prefs[k]))
    try {
      const data = await send({ pose, style, kick: sports.take() })
      if (stamp !== epoch) return
      retry = failures = 0
      label.textContent = data.online + ' online'
      st.peers = data.peers.map(([, sample]) => [sample[0], sample[2]])
      const active = new Set()
      for (const [key, sample, look] of data.peers) {
        if (Math.hypot(sample[0] - p.x, sample[2] - p.z) > 230) continue
        active.add(key)
        let a = peers.get(key)
        if (!a || a.style !== look.join()) {
          a?.dispose()
          a = avatar(scene, look)
          peers.set(key, a)
        }
        a.update(sample)
      }
      for (const [key, peer] of peers)
        if (!active.has(key)) {
          peer.dispose()
          peers.delete(key)
        }
      for (const [when, key, kick] of data.balls)
        sports.receive(when, data.key === key, kick, data.now - when)
      next = now + (data.online > 1 ? 135 : 1250)
    } catch {
      if (epoch !== stamp) return
      // Keep the last frame on a single dropped poll. Retry from the time
      // the request failed, even if the browser was busy rendering the map.
      failures++
      if (failures === 1) {
        label.textContent = 'Reconnecting…'
        retry = next = performance.now() + 250
        return
      }
      st.peers = []
      clear()
      label.textContent = 'Offline'
      retry = next = performance.now() + Math.min(5500, 1000 * (failures - 1))
    } finally {
      busy = false
    }
  }
  return {
    exit,
    frame(dt) {
      const now = performance.now()
      if (!busy && now >= retry && (now >= next || sports.pending())) sync(now)
      for (const a of peers.values()) a.frame(dt)
    },
  }
}
