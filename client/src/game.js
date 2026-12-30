import { yieldIfBusy } from './startup.js'
import { setupReports } from './report.js'
import { multiplayer } from './online.js'
import { sports } from './football.js'
import { movementControls } from './movementControls.js'
import { shuttleExit } from './traffic.js'
import { onCampus } from './campus.js'
import { approaches, bridgeEnds, platforms } from './riverview.js'
import { display } from './display.js'
import { sunShadows } from './shadows.js'
import { visibility } from './visibility.js'
import { mirror } from './reflection.js'
import { solar, horizon, lunar, lowellNow } from './solar.js'
import { exploration } from './explore.js'
import * as T from 'three'
import { U } from './look.js'
import { student } from './rider.js'
import { inside } from './geom.js'
import { places, makeMap, einstein } from './map.js'

const $ = (id) => document.getElementById(id)
const themes = [
  ['#306bb0', '#9cc6e5', '#ffd3ad', '#ffb268', '#ffdf95', [1.24, 1.01, 0.84], [0.51, 0.62, 0.87]],
  ['#4386dc', '#96cdfb', '#deecff', '#fff4d9', '#fff6dc', [1.1, 1.03, 0.96], [0.61, 0.71, 0.84]],
  ['#081434', '#1d3264', '#684e77', '#bd6674', '#ffbd94', [1, 1, 1], [0.6, 0.7, 0.84]],
  ['#172957', '#556aaa', '#c6b0cb', '#ffa57f', '#ffbe9b', [0.72, 0.77, 1], [0.5, 0.64, 0.95]],
  ['#548ed0', '#facba1', '#ffe3c3', '#ff975a', '#fff8bf', [1.28, 0.93, 0.68], [0.57, 0.65, 0.91]],
]
const prefs = {
  gender: 'man',
  outfit: 'hoodie',
  coat: '#1664d9',
  hair: '#432d28',
  skin: '#c67d53',
  hat: true,
  quality: 0,
  camera: 0,
}
// Carry over the character and minimap orientation. Retired
// graphics controls should not leave an unchangeable setting on an old save.
try {
  const stored = JSON.parse(localStorage.getItem('lowell.student'))
  for (const key of [
    'gender',
    'outfit',
    'coat',
    'hair',
    'skin',
    'hat',
    'camera',
    'wind',
    'heading',
  ]) {
    if (stored?.[key] != null) prefs[key] = stored[key]
  }
} catch {}
function save() {
  const { season, weather, ...saved } = prefs
  try {
    localStorage.setItem('lowell.student', JSON.stringify(saved))
  } catch {}
}
// Date and light overrides last for this session. Always start on Lowell civil time.
let clock = lowellNow(),
  live = true
function lighting(i = 5) {
  const { date } = clock
  if (i !== 5)
    clock.minute = [
      horizon(date, true) - 45,
      750,
      1320,
      horizon(date, true) + 19,
      horizon(date, false) + 22,
    ][i]
  const { minute } = clock
  $('date').value = date
  $('hudTime').textContent =
    (Math.floor(minute / 60) % 12 || 12) +
    ':' +
    String(minute % 60).padStart(2, '0') +
    (minute < 720 ? ' AM' : ' PM')
  $('hudDate').textContent = new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  $('weekday').textContent = new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  })
  $('clock').value = [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  const sun = solar(date, minute),
    night = lunar(date, minute)
  U.uMoon.value.fromArray(night.moon)
  U.uStars.value = night.starAngle
  U.uSunDir.value.fromArray(sun)
  if (i === 5) i = sun[1] < -0.13 ? 2 : sun[1] < 0 ? 3 : sun[1] < 0.22 ? (minute < 720 ? 4 : 0) : 1
  $('light').selectedIndex = live ? 5 : i
  const colors = themes[i]
  ;['uSkyTop', 'uSkyMid', 'uHorizon', 'uHorizonSun', 'uSunColor'].forEach((k, j) =>
    U[k].value.set(colors[j]),
  )
  U.uSunTint.value.set(...colors[5])
  U.uShadeMul.value.set(...colors[6])
  U.uNight.value = i === 2 ? 1 : i === 3 ? 0.54 : 0
}
function btn(parent, txt, fn) {
  const b = document.createElement('button')
  b.textContent = txt
  b.onclick = fn
  $(parent).append(b)
  return b
}
async function warmView(scene, camera, renderer) {
  // Upload large static textures in batches before the first scene draw.
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const textures = new Set()
  scene.traverseVisible((object) => {
    const material = object.material
    if (!material || (!object.isMesh && !object.isPoints)) return
    if (object.frustumCulled && !frustum.intersectsObject(object)) return
    if (material.map) textures.add(material.map)
    for (const uniform of Object.values(material.uniforms || {})) {
      if (uniform.value?.isTexture) textures.add(uniform.value)
    }
  })
  for (const texture of textures) {
    const image = texture.image
    if (
      !texture.isTexture ||
      texture.isRenderTargetTexture ||
      texture.isDepthTexture ||
      !image ||
      !texture.version ||
      image.width * image.height < 65536 ||
      image.complete === false
    )
      continue
    await yieldIfBusy()
    renderer.initTexture(texture)
  }
}

export async function launch(world) {
  const { scene, camera, renderer, player, city, lines, buildings, sky, trees, field } = world
  const st = player.state,
    pos = player.pos
  let screen = 'home',
    back = 'home',
    active = false,
    line = null,
    near = null,
    time = 0
  let destination = null
  const previous = { camera: new T.Vector3(), rotation: new T.Quaternion(), rig: new T.Vector3() }
  const current = { camera: new T.Vector3(), rotation: new T.Quaternion(), rig: new T.Vector3() }
  function snapshot(out) {
    out.camera.copy(camera.position)
    out.rotation.copy(camera.quaternion)
    out.rig.copy(player.rig.position)
  }
  function restore(pose) {
    camera.position.copy(pose.camera)
    camera.quaternion.copy(pose.rotation)
    player.rig.position.copy(pose.rig)
  }
  let accumulator = 0,
    lastMap = -1,
    last = performance.now(),
    orbit = 0
  st.allowed = city.allowed
  st.resolve = city.resolve
  const touch = matchMedia('(pointer:coarse)').matches
  // Change resolution only after sustained load, with a longer recovery
  // window. Simulation and input remain on the same fixed time step.
  let scale = 1,
    samples = 0,
    elapsed = 0,
    headroom = 0
  prefs.quality = touch ? 2 : 0
  function budget(dt) {
    if (dt <= 0 || document.hidden) return
    samples++
    elapsed += dt
    if (elapsed < 2) return
    const fps = samples / elapsed,
      goal = touch ? 30 : 60
    samples = elapsed = 0
    const old = scale
    if (fps < goal * 0.79) {
      scale = Math.max(0.67, scale - 0.11)
      headroom = 0
    } else if (fps > goal * 0.96) {
      if (++headroom >= 4) {
        scale = Math.min(1, scale + 0.11)
        headroom = 0
      }
    } else headroom = 0
    if (Math.abs(old - scale) < 0.01) return
    prefs.quality = touch || scale < 0.75 ? 2 : 0
    resize()
  }
  const cull = await visibility(scene, world.land)
  await yieldIfBusy()
  const reflect = mirror(world),
    shadows = sunShadows(world)
  world.reflect = (tier, force) => {
    world.entrances.update(camera.position)
    cull(camera)
    shadows(tier)
    world.ground.refresh(camera.position)
    reflect(tier, force)
  }
  world.cull = cull
  world.draw = display(world, prefs)
  await yieldIfBusy()
  const explore = exploration(world, prefs, save)
  explore.setDate(clock.date)
  const paint = makeMap(world, travel, visit)
  const quality = () =>
    Math.min(
      devicePixelRatio,
      [
        1.25,
        1.65,
        Math.min(1, Math.max(0.75, 720 / Math.min(innerWidth, innerHeight))),
        2,
        matchMedia('(pointer:coarse)').matches ? 0.85 : 1.25,
      ][prefs.quality],
    )
  let resizePending = false
  function resize() {
    resizePending = true
    renderer.setPixelRatio(quality() * scale)
    renderer.setSize(innerWidth || 1280, innerHeight || 800)
    camera.aspect = (innerWidth || 1280) / (innerHeight || 800)
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()
  function syncClock() {
    if (!live || document.activeElement === $('date') || document.activeElement === $('clock'))
      return
    const now = lowellNow()
    if (clock.date === now.date && clock.minute === now.minute) return
    if (now.date !== clock.date) explore.setDate(now.date)
    clock = now
    lighting()
  }
  $('date').onchange = () => {
    if ($('date').value) {
      clock.date = $('date').value
      live = false
      explore.setDate(clock.date)
    }
    lighting()
  }
  $('clock').onchange = () => {
    if ($('clock').value) {
      const [h, m] = $('clock').value.split(':').map(Number)
      clock.minute = h * 60 + m
      live = false
    }
    lighting()
  }
  $('light').onchange = () => {
    const i = $('light').selectedIndex
    live = i === 5
    if (live) {
      clock = lowellNow()
      explore.setDate(clock.date)
    }
    lighting(i)
  }
  lighting()
  setInterval(syncClock, 1000)
  $('camera').selectedIndex = st.view = prefs.camera
  $('camera').onchange = () => {
    st.view = prefs.camera = $('camera').selectedIndex
    save()
  }
  const portrait = new T.Scene(),
    lens = new T.PerspectiveCamera(39, 1, 0.1, 12)
  lens.position.set(0, 1.29, 2.97)
  lens.lookAt(0, 0.98, 0)
  const avatar = document.createElement('canvas')
  avatar.width = avatar.height = 440
  $('preview').append(avatar)
  let portraitRenderer
  let model,
    angle = 0,
    dirty = true
  function updateOutfit() {
    if (model) {
      portrait.remove(model.root)
      model.root.traverse((o) => o.geometry?.dispose())
    }
    model = student(prefs)
    portrait.add(model.root)
    model.animate({ mode: 'Walk', ground: true, phase: 0.25 }, 0, 1)
    player.dress(prefs)
    save()
    dirty = true
  }
  for (const [key, label, options] of [
    ['coat', 'Outfit color', ['#1664d9', '#df4037', '#ebe7da', '#142238', '#238172']],
    ['skin', 'Skin tone', ['#f4ccb1', '#dca17a', '#c67d53', '#925834', '#563124']],
    ['hair', 'Hair color', ['#191522', '#432d28', '#93402a', '#dfb078', '#e2d9cc']],
  ]) {
    const row = document.createElement('div')
    row.textContent = label
    const names = {
      coat: ['Blue', 'Red', 'Ivory', 'Navy', 'Teal'],
      skin: ['Light', 'Tan', 'Medium', 'Brown', 'Deep brown'],
      hair: ['Black', 'Brown', 'Auburn', 'Blond', 'Gray'],
    }
    const group = document.createElement('div')
    row.append(group)
    $('colors').append(row)
    for (const color of options) {
      const b = document.createElement('button')
      group.append(b)
      b.className = 'swatch'
      b.style.background = color
      b.setAttribute('aria-label', label + ', ' + names[key][options.indexOf(color)])
      b.setAttribute('aria-pressed', String(prefs[key] === color))
      b.onclick = () => {
        prefs[key] = color
        for (const node of group.children) node.setAttribute('aria-pressed', String(node === b))
        updateOutfit()
      }
    }
  }
  const genderButtons = document.querySelectorAll('[data-gender]')
  function genderChoice() {
    for (const b of genderButtons)
      b.setAttribute('aria-pressed', String(prefs.gender === b.dataset.gender))
  }
  genderChoice()
  for (const b of genderButtons)
    b.onclick = () => {
      prefs.gender = b.dataset.gender
      genderChoice()
      updateOutfit()
    }
  $('outfit').value = prefs.outfit
  $('outfit').onchange = () => {
    prefs.outfit = $('outfit').value
    updateOutfit()
  }
  $('cap').checked = prefs.hat
  $('cap').onchange = () => {
    prefs.hat = $('cap').checked
    updateOutfit()
  }
  updateOutfit()
  avatar.style.touchAction = 'none'
  avatar.onpointerdown = (e) => avatar.setPointerCapture(e.pointerId)
  avatar.onpointermove = (e) => {
    if (avatar.hasPointerCapture(e.pointerId)) {
      angle += e.movementX * 0.025
      dirty = true
    }
  }
  function renderPortrait() {
    model.root.rotation.y = Math.PI + 0.24 + angle
    const night = U.uNight.value
    U.uNight.value = 0
    if (!portraitRenderer) {
      portraitRenderer = new T.WebGLRenderer({ canvas: avatar, alpha: true, antialias: true })
      portraitRenderer.setSize(440, 440, false)
    }
    const actorMap = U.uActors.value,
      oldMap = U.uDepth.value,
      amount = U.uShadowAmount.value
    U.uShadowAmount.value = 0
    U.uDepth.value = null
    U.uActors.value = null
    portraitRenderer.render(portrait, lens)
    U.uActors.value = actorMap
    U.uShadowAmount.value = amount
    U.uDepth.value = oldMap
    U.uNight.value = night
    dirty = false
  }
  const fields = sports(scene, field.heightAt, player, city.fences.tracks),
    room = multiplayer(scene, player, prefs, fields)
  const openReport = setupReports()
  function show(id) {
    if (st.running && id !== 'hud') room.exit()
    if (id === 'home') st.peers = []
    if (id !== 'home' && id !== 'hud' && id !== 'pauseMenu') back = screen
    syncClock()
    if (screen === 'atlas') paint.cancel()
    screen = id
    st.running = id === 'hud'
    player.clear()
    $('home').hidden = id !== 'home'
    $('hud').hidden = !st.running
    $('overlay').hidden = st.running || id === 'home'
    for (const el of document.querySelectorAll('.panel')) el.hidden = el.id !== id
    if (id === 'atlas') {
      $('search').value = ''
      $('matches').replaceChildren()
      $('mapStatus').textContent = ''
      paint(true)
    }
    if (id === 'settings') $('settings').scrollTop = 0
    if (id === 'pauseMenu') $('menuStatus').hidden = true
    if (id === 'closet') dirty = true
    if (id === 'hud') {
      active = true
      lastMap = -1
      player.update(0)
      snapshot(previous)
      snapshot(current)
    }
    document.activeElement?.blur()
    if (id === 'report') openReport()
  }
  function close() {
    show(screen === 'pauseMenu' ? 'hud' : back)
  }
  for (const el of document.querySelectorAll('[data-open]'))
    el.onclick = () => show(el.dataset.open)
  for (const el of document.querySelectorAll('[data-back]')) el.onclick = close
  for (const id of ['settings', 'atlas', 'closet', 'report']) {
    const b = btn(id, '', close)
    b.className = 'icon'
    b.setAttribute('aria-label', 'Close')
    b.innerHTML = '<svg><use href="#close"/></svg>'
  }
  $('overlay').onclick = (e) => {
    if (e.target === $('overlay')) close()
  }
  $('pause').onclick = () => show('pauseMenu')
  $('menu').onclick = () => show('home')
  $('start').onclick = () => {
    show('hud')
  }
  const fullscreen = $('fullscreen'),
    message = $('menuStatus')
  fullscreen.hidden = !document.fullscreenEnabled
  const fullscreenLabel = () =>
    (fullscreen.querySelector('span').textContent = document.fullscreenElement
      ? 'Exit fullscreen'
      : 'Enter fullscreen')
  document.addEventListener('fullscreenchange', fullscreenLabel)
  fullscreenLabel()
  fullscreen.onclick = async () => {
    message.hidden = true
    fullscreen.disabled = true
    fullscreen.setAttribute('aria-busy', 'true')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      message.textContent = 'Your browser blocked fullscreen. You can keep playing in this window.'
      message.hidden = false
    } finally {
      fullscreen.disabled = false
      fullscreen.removeAttribute('aria-busy')
      fullscreenLabel()
    }
  }
  function placeAt(x, z) {
    if (!onCampus(x, z)) return false
    for (let i = 0; i < 3000; i++) {
      const r = Math.sqrt(i) * 2.6,
        a = x + r * Math.cos(i * 2.4),
        b = z + r * Math.sin(i * 2.4)
      if (city.allowed(a, b) && !buildings.grid.at(a, b).some((o) => inside(o.rings, a, b))) {
        player.go(a, b)
        return true
      }
    }
    return false
  }
  function switchMode(mode) {
    if (line || (st.mode !== 'Walk' && mode !== 'Walk')) return
    if (
      st.mode === 'Jetpack' &&
      mode === 'Walk' &&
      !field.openWater(pos.x, pos.z) &&
      !city.allowed(pos.x, pos.z) &&
      !buildings.grid.at(pos.x, pos.z).some((o) => inside(o.rings, pos.x, pos.z))
    )
      placeAt(pos.x, pos.z)
    player.setMode(mode)
  }
  function endRide() {
    line = null
    st.bus = null
    $('exitNow').hidden = $('shuttleRoute').hidden = true
    $('stick').hidden = false
    $('modes').hidden = false
    switchMode('Walk')
  }
  function travel(x, z, yaw, pitch) {
    if (!placeAt(x, z)) {
      $('mapStatus').textContent = 'Choose a nearby street or building entrance.'
      return
    }
    player.setMode('Walk')
    destination = null
    endRide()
    st.yaw = yaw
    st.camDist = 4.5
    player.look(yaw, pitch)
    world.ground.refresh(pos)
    trees.update(pos)
    if (screen === 'atlas' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      renderer.domElement.animate(
        [
          { opacity: 0.35, transform: 'scale(1.045)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          duration: 290,
          easing: getComputedStyle(document.documentElement).getPropertyValue('--ease').trim(),
        },
      )
    }
    show('hud')
  }
  for (const [name, area, ...p] of places) {
    const b = btn('destinations', name, () => travel(...p))
    const small = document.createElement('small')
    small.textContent = area
    b.append(small)
  }
  // The full building directory is derived from the local import. For regular
  // buildings prefer a clear approach to their actual modeled entrance.
  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const directory = buildings.records.filter(
    (b) => (b.name || world.directory[b.id]) && !b.id.startsWith('r21916555_'),
  )
  for (const b of directory) {
    const title = {
      w107775296: 'Moloney Performing Arts Center',
      w178747938: 'Saab Emerging Technologies and Innovation Center',
    }[b.id]
    const entries = world.directory[b.id] || []
    b.codes = entries.map((row) => normalize(row[0]))
    b.alias = [b.name, ...entries.flatMap((row) => row.slice(0, 4))].join(' ')
    const alternate = {
      w214333488: 'Tacos Lupita University Ave',
      w214333508: 'University Convenience University Ave',
      w214333193: 'Eggroll Cafe University Ave',
      w214333300: 'U Cha University Ave',
      w1133577799: 'Computer Repairs University Ave',
      w622726132: "University Suites Hawk's Nest East Campus fields Orange shuttle",
      w107656835: 'East Campus Recreation Center Red shuttle',
      w34098642:
        'Olney Science Center Einstein Bros Bagels Einsteins Bagels Einstein Bagels North shuttle bus stop construction',
      w371252439: 'RIV River View Suites 1291 Middlesex Street',
      w722007099:
        'ALU Alumni Hall Independent University Alumni Association at Lowell Memorial Library Center',
      r10205698_1: 'Pinanski/Costello Lot Riverside Drive skybridge Ball Hall',
      w107273947: 'KFAC Kennedy Family Athletic Complex',
      w107275177: 'NPP North Power Plant FAA Falmouth Annex',
    }[b.id]
    if (alternate) b.alias += ' ' + alternate
    if (b.id === 'w107095652' || b.id === 'w558548711') {
      b.visits = world.entrances.all.filter((e) => e.id === b.id)
    }
    if (b.id === 'w107665710') {
      b.visits = world.entrances.all.filter((e) => e.id === b.id).slice(0, 2)
      b.alias += ' McGauvern McGovern'
    }
    if (!b.name) b.name = entries[0][1]
    if (title) b.name = title
    if (b.codes.includes('msc')) {
      b.name = 'Meehan Student Center'
      b.alias += ' 220 Pawtucket Street'
    }
    b.estimated = entries.some((row) => row[4] === 'address estimate')
  }
  const specials = { w34088795: 2, w107095652: 0, w107665710: 3, r21916555: 1, w477047747: 4 }
  function visit(b, entry = b.entry) {
    if (b.id === 'w477047747' && entry === b.entry) return travel(...places[4].slice(2))
    if (b.arcade) {
      const { x, z, nx, nz } = b.arcade
      travel(x + nx * 14, z + nz * 14, Math.atan2(nx, nz), 0.076)
      destination = { name: b.name, x: pos.x, z: pos.z }
      return
    }
    const e = entry
    if (e) {
      const mc = b.id === 'w107665710' && (e === b.entry || e.source === 'photo')
      if (e.source === 'einstein') return travel(...einstein.slice(2))
      const distance =
        e.source === 'side'
          ? 2.4
          : b.id === 'w34098642'
            ? 4.6
            : b.id === 'w371252439'
              ? 9
              : mc
                ? 14
                : e.kind === 'coburn'
                  ? 24
                  : e.kind === 'cumnock'
                    ? 19
                    : b.visits
                      ? 10
                      : Math.max(7, e.end + 5)
      for (const d of [distance, 6, 4, 2, 1]) {
        let open = true
        for (let t = 0.5; t < d + 0.5; t += 0.5) {
          const x = e.x + t * e.nx,
            z = e.z + t * e.nz
          if (!city.allowed(x, z) || buildings.grid.at(x, z).some((r) => inside(r.rings, x, z))) {
            open = false
            break
          }
        }
        if (!open) continue
        const x = e.x + d * e.nx,
          z = e.z + d * e.nz
        const pitch = Math.atan2(
          e.level -
            world.entrances.floor(x, z) +
            (b.id === 'w371252439'
              ? 1.69
              : mc
                ? 2.28
                : e.kind === 'coburn'
                  ? 4.7
                  : e.kind === 'cumnock'
                    ? 2.14
                    : b.visits
                      ? 1.89
                      : 0.16),
          d,
        )
        travel(x, z, Math.atan2(e.nx, e.nz), pitch)
        destination = { name: b.name || 'Building entrance', x: pos.x, z: pos.z }
        return
      }
    }
    if (b.id in specials) return travel(...places[specials[b.id]].slice(2))
    const ring = b.rings[0],
      options = []
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length],
        dx = u - x,
        dz = v - z
      const len = Math.hypot(dx, dz)
      if (len < 0.1) continue
      for (const d of [18, 10, 5]) {
        const a = (x + u) / 2 + (d * dz) / len,
          c = (z + v) / 2 - (d * dx) / len
        if (!city.allowed(a, c) || buildings.grid.at(a, c).some((r) => inside(r.rings, a, c)))
          continue
        let space = 0
        for (let m = 1; m <= 8; m++) {
          const ex = a + (m * dz) / len,
            ez = c - (m * dx) / len
          if (buildings.grid.at(ex, ez).some((r) => inside(r.rings, ex, ez))) break
          space = m
        }
        options.push({
          score: Math.min(45, len) + d + Math.min(6, space) * 8,
          view: [a, c, Math.atan2(dz, -dx), Math.min(0.3, b.h * 0.009)],
        })
      }
    }
    options.sort((a, b) => b.score - a.score)
    const [x, z] = ring[0]
    travel(...(options[0]?.view || [x, z, 0, 0.08]))
    destination = { name: b.name || 'Building entrance', x: pos.x, z: pos.z }
  }
  $('search').oninput = () => {
    const query = normalize($('search').value),
      box = $('matches')
    box.replaceChildren()
    if (!query) return
    const found = directory
      .filter((b) => normalize(b.alias).includes(query))
      .sort((a, b) => Number(b.codes.includes(query)) - Number(a.codes.includes(query)))
    const lot = ['Salem Street Lot', 'University Crossing parking', 'Meehan Student Center parking']
    if (lot.some((term) => normalize(term).includes(query))) {
      btn('matches', 'Salem Street Lot · University Crossing', () =>
        travel(-399.6, -134.7, 0.59, -0.11),
      )
    } else if (!found.length) box.textContent = 'No results. Try a building code or address.'
    for (const b of found) {
      const button = btn(
        'matches',
        b.name +
          (b.codes.length ? ' · ' + b.codes.join(' / ') : '') +
          (b.estimated ? ' · Approx.' : ''),
        () => visit(b),
      )
      const distance = document.createElement('small')
      distance.textContent = Math.round(Math.hypot(pos.x - b.box[0], pos.z - b.box[1])) + ' m'
      button.append(distance)
      if (b.id === 'r10205698_1')
        btn('matches', 'Pinanski/Costello Lot · Riverside entrance', () =>
          travel(...approaches.pinanskidrive),
        )
      for (const e of world.entrances.all)
        if (e.id === b.id && (e.source === 'einstein' || e.source === 'side'))
          btn(
            'matches',
            e.source === 'einstein'
              ? 'Einstein Bros. Bagels · Riverside'
              : 'River Hawk Village · Side entrance',
            () => visit(b, e),
          )
      if (b.id === 'w34098642')
        btn('matches', 'North · Olney shuttle', () => travel(...approaches.northstop))
      if (b.id === 'w34088795')
        btn('matches', 'Canal footbridge · Riverwalk', () => travel(...approaches.canalbridge))
      if (b.id === 'w622726132') {
        btn('matches', 'Hawk’s Nest · Ballpark side', () => travel(...approaches.hawksnest))
        btn('matches', 'University Suites · Orange shuttle', () => travel(...approaches.suitesstop))
        btn('matches', 'East Campus fields', () => travel(...approaches.eastfield))
      }
      if (b.id === 'w107656835') {
        btn('matches', 'East Campus · Lawn', () => travel(...approaches.eastcampus))
        btn('matches', 'East · Red shuttle', () => travel(...approaches.eaststop))
      }
      if (b.id === 'w371252439') {
        btn('matches', 'Riverview Suites · Parking view', () => travel(...approaches.riverview))
        btn('matches', 'Broadway / Riverview · Blue shuttle', () =>
          travel(...approaches.riverviewstop),
        )
      }
      if (b.visits?.[1])
        btn(
          'matches',
          b.name + (b.id === 'w107665710' ? ' · Lawn entrance' : ' · Courtyard entrance'),
          () => visit(b, b.visits[1]),
        )
    }
  }
  const rideLabel = (line) => 'Ride ' + line.name + ' shuttle'
  function board(stop) {
    switchMode('Walk')
    line = stop.line
    line.index = stop.index
    line.elapsed = 0
    line.dwell = 4
    city.advance(0)
    st.bus = line.bus
    player.look(line.bus.rotation.y + 0.49, -0.28)
    st.camDist = 15
    $('stick').hidden = true
    $('modes').hidden = true
    show('hud')
    updateHUD()
  }
  for (const l of lines) {
    const stop = city.stops.find((s) => s.line === l)
    const b = btn('routes', rideLabel(l), () => board(stop))
    b.title = stop.station + ' to ' + l.stations[1].station
    b.style.setProperty('--line', l.color)
  }
  function exitNow() {
    if (!line) return
    if (line.dwell > 0 && leaveAtStop()) return
    const yaw = line.bus.rotation.y
    const landing = shuttleExit(line.bus, city, lines, buildings, world.entrances.floor)
    if (!landing) {
      // A crowded bridge may have no space beside the bus. Let the normal
      // placement search expand out from its current passenger side.
      const { x, z } = line.bus.position
      travel(x + 2.5 * Math.cos(yaw), z - 2.5 * Math.sin(yaw), yaw, -0.12)
      return
    }
    travel(...landing, yaw, -0.12)
  }
  $('exitNow').onclick = exitNow
  function leaveAtStop() {
    const { x, z } = line.bus.position,
      yaw = line.bus.rotation.y
    const platform = line.stations.find((s) => s.index === line.index)?.platform
    if (
      (platform && placeAt(...platform)) ||
      placeAt(x + 2.5 * Math.cos(yaw), z - 2.5 * Math.sin(yaw)) ||
      placeAt(x - 3, z)
    ) {
      endRide()
      player.look(yaw + 0.37, -0.18)
      st.yaw = yaw
      st.camDist = 4.5
      lastMap = -1
      return true
    }
  }
  function bridgeTarget() {
    const end = bridgeEnds.findIndex(({ door: [x, z] }) => Math.hypot(pos.x - x, pos.z - z) < 4.6)
    return end < 0 ? null : bridgeEnds[1 - end]
  }
  function interact() {
    if (!line && st.elevated) return
    if (line) exitNow()
    else if (near) board(near)
    else {
      const target = bridgeTarget()
      if (target) travel(...target.arrival)
    }
  }
  $('board').onclick = interact
  const localNames = [...places, einstein]
  function updateHUD() {
    const route = $('shuttleRoute')
    $('exitNow').hidden = route.hidden = !line
    if (line) {
      // The last reached platform starts the current leg, even on a loop.
      const stops = line.stations
      const next = stops.findIndex((stop) => stop.index > line.index)
      const to = next < 0 ? 0 : next,
        from = (to + stops.length - 1) % stops.length
      const label = stops[from].station + ' to ' + stops[to].station
      if (route.textContent !== label) route.textContent = label
    }
    let best = Infinity,
      place = ''
    for (const [name, area, x, z] of localNames) {
      const d = Math.hypot(pos.x - x, pos.z - z)
      if (name === einstein[0] && d > 22) continue
      if (d < best) {
        place = d < 86 ? name : d < 395 ? area : 'Lowell'
        best = d
      }
    }
    if (best > 28)
      for (const b of directory) {
        const [x, z, u, v] = b.box
        const d = Math.hypot(Math.max(x - pos.x, 0, pos.x - u), Math.max(z - pos.z, 0, pos.z - v))
        if (d < Math.min(27, best)) {
          best = d
          place = b.name
        }
      }
    if (destination) {
      if (Math.hypot(pos.x - destination.x, pos.z - destination.z) > 24 || line) destination = null
      else place = destination.name
    }
    const edge = Math.min(pos.x - field.x0, field.x0 + field.W - pos.x, -field.z0 - Math.abs(pos.z))
    if (Math.hypot(pos.x + 1500, pos.z - 923) < 98) place = 'Riverview Suites'
    $('place').textContent = edge < 21 ? 'Map edge' : place
    near = null
    if (line || st.mode === 'Jetpack' || st.elevated) {
      $('board').hidden = true
      paint(false)
      return
    }
    let dist = 18
    for (const stop of city.stops) {
      // Blue and Red share the shelter. Each end of the bench serves
      // one line, with Blue nearest the approach from the north.
      const offset =
        stop.station === 'North'
          ? stop.line.name === 'Orange'
            ? 1.75
            : -1.75
          : stop.station === 'South'
            ? stop.line.name === 'Red'
              ? 1.7
              : -1.7
            : 0
      const d =
        stop.station === 'North'
          ? Math.hypot(
              stop.x + offset * platforms.North.face[1] - pos.x,
              stop.z - offset * platforms.North.face[0] - pos.z,
            )
          : Math.hypot(stop.x + offset * 0.227 - pos.x, stop.z + offset * 0.974 - pos.z)
      if (d < dist) {
        near = stop
        dist = d
      }
    }
    const bridge = bridgeTarget()
    $('board').hidden = !near && !bridge
    if (near && platforms[near.station])
      $('place').textContent = near.station === 'South' ? 'South · Wilder St' : near.station
    if (bridge) $('board').textContent = 'Cross skybridge · ' + bridge.name
    else if (near) $('board').textContent = rideLabel(near.line)
    paint(false)
  }
  movementControls(player, switchMode, () => {
    lastMap = -1
  })
  addEventListener('keydown', (e) => {
    if (e.target === $('search') && e.code !== 'Escape') return
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape' && screen === 'atlas' && paint.cancel()) return
    if (e.code === 'Escape') {
      if (st.running) show('pauseMenu')
      else if (screen !== 'home') close()
      return
    }
    if (e.code === 'KeyM' && screen === 'atlas') {
      close()
      return
    }
    if (!st.running) return
    if (e.code === 'KeyM') {
      show('atlas')
      return
    }
    if (e.code === 'KeyF') switchMode(st.mode === 'Jetpack' ? 'Walk' : 'Jetpack')
    if (e.code === 'KeyC') {
      $('camera').selectedIndex = (st.view + 1) % 3
      $('camera').onchange()
    }
    if (e.code === 'KeyB') switchMode(st.mode === 'Bike' ? 'Walk' : 'Bike')
    if (e.code === 'KeyR') switchMode(st.mode === 'Scooter' ? 'Walk' : 'Scooter')
    if (e.code === 'KeyE' && st.mode !== 'Jetpack') interact()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && st.running) show('pauseMenu')
  })
  travel(...places[0].slice(2))
  active = false
  show('home')
  const requested = new URLSearchParams(location.search).get('place')
  const landing =
    requested &&
    (buildings.records.find((b) => b.id === requested) ||
      directory.find((b) => normalize(b.name) === normalize(requested)))
  if (Object.hasOwn(approaches, requested)) travel(...approaches[requested])
  if (landing) {
    const index = Number(new URLSearchParams(location.search).get('entrance')) - 1
    const door =
      index > 0 ? world.entrances.all.filter((e) => e.id === landing.id)[index] : undefined
    visit(landing, door)
  }
  const intro = new T.CatmullRomCurve3(
    [
      [0.56, 245, 102],
      [0.85, 228, 87],
      [1.02, 245, 110],
      [0.69, 255, 136],
      [0.27, 268, 124],
      [0.11, 251, 99],
      [0.31, 230, 90],
    ].map((p) => new T.Vector3(...p)),
    true,
  )
  function aerial(dt) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) orbit += dt * 0.025
    const { x: a, y: distance, z: alt } = intro.getPoint((orbit * 0.48) % 1),
      h = field.heightAt(-70, -400)
    const portrait = camera.aspect < 1,
      offset = portrait ? 0 : Math.min(110, camera.aspect * 57)
    const r = portrait ? 260 : distance
    camera.position.set(-70 + r * Math.sin(a), h + alt, -400 + r * Math.cos(a))
    camera.lookAt(
      -70 - offset * Math.cos(a),
      h + (portrait ? -33 : 13),
      -400 + offset * Math.sin(a),
    )
    camera.fov = portrait ? 74 : 51
    camera.updateProjectionMatrix()
  }
  function frame(t) {
    const dt = Math.min(0.12, Math.max(0, (t - last) * 0.001))
    last = t
    U.uTime.value = t * 0.001
    if (screen === 'closet' && dirty) renderPortrait()
    if (!st.running && screen !== 'home' && active && !resizePending) return
    resizePending = false
    if (st.running) {
      budget(dt)
      accumulator += dt
      while (accumulator >= 1 / 60) {
        accumulator -= 1 / 60
        time += 1 / 60
        snapshot(previous)
        city.advance(1 / 60, st.mode === 'Jetpack' || st.elevated ? null : player)
        city.pedestrians(pos, time, 1 / 60)
        player.update(1 / 60)
        fields.step()
      }
      room.frame(dt)
      snapshot(current)
      if (
        previous.camera.distanceToSquared(current.camera) < 2 &&
        previous.rig.distanceToSquared(pos) < 1
      ) {
        const blend = 1 - accumulator * 60
        camera.position.lerp(previous.camera, blend)
        camera.quaternion.slerp(previous.rotation, blend)
        player.rig.position.lerp(previous.rig, blend)
      }
      if (time - lastMap > 0.1) {
        lastMap = time
        updateHUD()
      }
    } else if (screen === 'home' || !active) aerial(dt)
    city.glow.visible = U.uNight.value > 0.5
    sky.update(camera.position)
    trees.update(camera.position)
    explore.air(dt)
    world.reflect(prefs.quality)
    world.draw()
    explore.capture()
    if (st.running) restore(current)
  }
  await yieldIfBusy()
  if (screen === 'home') {
    aerial(0)
    world.ground.refresh(camera.position)
    await warmView(scene, camera, renderer)
  }
  await yieldIfBusy()
  frame(last)
  await yieldIfBusy()
  renderer.setAnimationLoop(frame)
}
