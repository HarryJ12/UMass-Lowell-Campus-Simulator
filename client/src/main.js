import { arrive } from './online.js'
arrive()
import { buildEntrances } from './entrances.js'
import { applySurvey, expandRelief } from './survey.js'
import * as THREE from 'three'
import { makeHeightField, buildTerrain } from './terrain.js'
import { paintGround } from './ground.js'
import { buildBuildings } from './buildings.js'
import { buildTrees } from './trees.js'
import { buildSky } from './sky.js'
import { createPlayer } from './player.js'
import { streets } from './streets.js'
import { buildAtlas } from './atlas.js'
import { selectCampus, salemLot } from './campus.js'
import { obstacles } from './obstacles.js'
import { parking } from './parking.js'
import { launch } from './game.js'
import { LANDMARKS, buildLandmarks } from './landmarks/index.js'

const revision = new URL(import.meta.url).search
const $ = (id) => document.getElementById(id)
let progress = 0
const bar = (p, text) => {
  if ($('loading').classList.contains('error')) return
  progress = Math.max(progress, p)
  $('bar').style.transform = 'scaleX(' + progress + ')'
  const percent = Math.round(progress * 100)
  $('bar').parentElement.setAttribute('aria-valuenow', percent)
  $('percent').textContent = percent + '%'
  if (text) $('status').textContent = text
}
$('retry').onclick = () => {
  $('retry').disabled = true
  $('retry').textContent = 'Reloading…'
  location.reload()
}
// Yield a paint before each heavy synchronous build, even on a warm cache.
const tick = () =>
  new Promise((resolve) => {
    if (document.hidden) resolve()
    else requestAnimationFrame(() => setTimeout(resolve, 0))
  })
const video = $('campusLoop')
// HTML video sources are selected once. If a phone rotates out of portrait
// while loading, switch to the full frame. Wide footage also covers portrait.
const wideScreen = matchMedia('(orientation: landscape)')
function useWideVideo() {
  if (wideScreen.matches && video.currentSrc.includes('campus-portrait.mp4')) video.load()
}
function releaseVideo() {
  wideScreen.removeEventListener('change', useWideVideo)
  video.removeEventListener('loadedmetadata', useWideVideo)
  video.pause()
  video.replaceChildren()
  video.removeAttribute('src')
  video.load()
  video.hidden = true
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
if (motion.matches || navigator.connection?.saveData) releaseVideo()
else {
  motion.addEventListener(
    'change',
    (e) => {
      if (e.matches) releaseVideo()
    },
    { once: true },
  )
  wideScreen.addEventListener('change', useWideVideo)
  video.addEventListener('loadedmetadata', useWideVideo)
  useWideVideo()
}
const fail = (msg) => {
  releaseVideo()
  $('status').textContent = msg
  $('loading').classList.add('error')
  $('retry').hidden = false
  throw new Error(msg)
}

async function load(name) {
  // streamed, so the bar moves while the file downloads
  const res = await fetch(`data/${encodeURIComponent(name)}.json${revision}`).catch(() => null)
  if (!res || !res.ok) fail('The campus data could not be loaded. Check your connection.')
  const total = +res.headers.get('Content-Length') || 0,
    reader = res.body.getReader(),
    parts = []
  for (let got = 0; ;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    got += value.length
    if (total && name === 'lowell') bar(Math.min(0.4, (0.4 * got) / total))
  }
  return JSON.parse(await new Blob(parts).text())
}

async function loadRelief() {
  if (typeof DecompressionStream === 'function') {
    try {
      const response = await fetch('data/relief-delta.bin' + revision)
      if (response.ok) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
        return expandRelief(await new Response(stream).arrayBuffer())
      }
    } catch {
      /* Legacy clients can still load the original raster. */
    }
  }
  return fetch('data/relief.bin' + revision).then((r) => r.arrayBuffer())
}

async function main() {
  const canvas = $('view')
  if (!canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }))
    fail('This needs WebGL 2. Try a recent Chrome, Firefox or Safari.')
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    progress = 0
    $('loading').classList.remove('done')
    bar(0.1, 'Graphics interrupted. Waiting for the browser to reconnect…')
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  const name = 'lowell'
  bar(0.02, 'Loading the Lowell map')
  const [data, survey, directory, plans, skyline, raster] = await Promise.all([
    load(name),
    load('survey'),
    load('directory'),
    load('entrances'),
    load('skyline'),
    loadRelief(),
  ])
  // Bake the same local type into the sign atlases and maps on first load.
  const fonts = await Promise.all(
    [500, 600, 700, 900].map((weight) =>
      document.fonts.load(weight + ' 32px Barlow').catch(() => []),
    ),
  )
  if (fonts.some((list) => !list.length)) console.warn('Using the system font for this session.')
  bar(0.42, 'Mapping streets and paths')
  await tick()
  const water = applySurvey(data, survey, raster)
  salemLot(data)
  const atlas = buildAtlas({ ...data, buildings: data.buildings.concat(skyline.extra) })
  selectCampus(data, directory, LANDMARKS, skyline)
  const slow = setTimeout(() => {
    if (progress < 0.6) bar(progress, 'Building the campus map…')
  }, 12000)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(55, 1, 0.3, 9000)

  bar(0.45, 'Building the terrain')
  await tick()
  const field = makeHeightField(data.terrain),
    { heightAt } = field
  field.water = makeHeightField(water).heightAt

  bar(0.6, 'Adding buildings')
  await tick()
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)), plans)
  buildings.obstacles = obstacles()
  bar(0.68, 'Adding campus landmarks')
  await tick()
  const landmarks = buildLandmarks(buildings.records, heightAt)
  const entrances = buildEntrances(buildings, landmarks, field, plans, directory)
  // Paint the short last stretch without adding inferred paths to navigation.
  bar(0.74, 'Drawing roads and paths')
  await tick()
  const ground = paintGround(
    {
      ...data,
      buildings: data.buildings.concat(data.scenery),
      paths: [...data.paths, ...entrances.walks],
    },
    field,
    renderer,
  )
  scene.add(buildings.group, landmarks.group)

  bar(0.8, 'Adding trees and sky')
  await tick()
  const trees = buildTrees(data, heightAt, buildings, ground)
  const sky = buildSky()
  scene.add(trees.group, sky.mesh)

  bar(0.91, 'Connecting campus shuttles')
  await tick()
  const lines = await load('routes')
  const city = streets(scene, data, field, buildings, lines)
  const { floor } = entrances
  bar(0.95, 'Preparing your character')
  await tick()
  const player = createPlayer({ camera, dom: canvas, heightAt: floor, buildings, field })
  const land = buildTerrain(field, ground, player.rig.position)
  scene.add(land)
  city.parking = parking(scene, data, field, buildings, ground, city.fences)
  scene.add(player.rig)
  bar(0.98, 'Preparing the first view')
  await tick()
  launch({
    atlas,
    entrances,
    landmarks,
    land,
    directory,
    renderer,
    scene,
    camera,
    player,
    city,
    lines,
    buildings,
    ground,
    field,
    sky,
    trees,
  })
  clearTimeout(slow)
  bar(1, 'Campus ready')
  $('loading').classList.add('done')
  // Let the last frame fade into the live view without gating Play.
  setTimeout(releaseVideo, motion.matches ? 0 : 300)
}

main().catch((e) => {
  console.error(e)
  if (!$('loading').classList.contains('error'))
    fail('The simulator could not start. Check your connection and try again.')
})
