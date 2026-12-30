// ground.js: paint land cover into one canvas texture that the terrain shader samples in world space.
//
// Order matters (later paints over earlier): base ground, lawns and parks, woods, pitches, paving, water, then paths,
// steps and roads as round-capped strokes of their real width. Variation at two scales (big soft patches, small dabs)
// keeps large lawns from reading as flat fills. A second, coarse mask (1 px per metre) records where trees must not
// grow (paths, roads, water, pitches, paving); trees.js asks it through blocked(x, z).
import { yieldIfBusy } from './startup.js'
import { paint, paintDetail } from './groundPaint.js'
import * as THREE from 'three'
import { U, palette } from './look.js'
import { toPts, rng } from './geom.js'

export async function paintGround(data, field, renderer, preload = false) {
  const s = Math.min(
    2,
    (matchMedia('(pointer:coarse)').matches ? 2048 : 4096) / Math.max(field.W, field.D),
  ) // pixels per metre
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(field.W * s)
  canvas.height = Math.ceil(field.D * s)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = palette.ground
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  paint(ctx, data, field, s, false, palette)
  // variation: big soft patches, then small dabs, both faint so the palette still reads
  await yieldIfBusy()
  const r = rng(1)
  for (let i = 0; i < (canvas.width * canvas.height) / 9000; i++) {
    const x = r() * canvas.width,
      y = r() * canvas.height,
      rad = (8 + r() * 30) * s
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,240,0.06)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  for (let i = 0; i < (canvas.width * canvas.height) / 120; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)'
    ctx.fillRect(r() * canvas.width, r() * canvas.height, 1 + r() * 2 * s, 1 + r() * 2 * s)
  }
  // Regenerate projected silhouettes only when the solar vector changes.
  await yieldIfBusy()
  const base = document.createElement('canvas')
  base.width = canvas.width
  base.height = canvas.height
  base.getContext('2d').drawImage(canvas, 0, 0)
  let sx, sz, shade
  function shadows() {
    const sun = U.uSunDir.value
    sx = -sun.x / Math.max(0.34, sun.y)
    sz = -sun.z / Math.max(0.34, sun.y)
    shade = sun.y > 0 ? 1 - U.uCloud.value * 0.72 : 0.13
    ctx.drawImage(base, 0, 0)
    ctx.globalAlpha = shade
    ctx.save()
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = 'rgba(77,92,139,.43)'
    for (const building of data.buildings) {
      const ring = toPts(building.rings[0])
      const dx = building.h * sx,
        dz = building.h * sz
      ctx.beginPath()
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i],
          b = ring[(i + 1) % ring.length]
        if ((b[1] - a[1]) * dx - (b[0] - a[0]) * dz <= 0) continue
        const ax = (a[0] - field.x0) * s,
          az = (a[1] - field.z0) * s,
          bx = (b[0] - field.x0) * s,
          bz = (b[1] - field.z0) * s
        ctx.moveTo(ax, az)
        ctx.lineTo(bx, bz)
        ctx.lineTo(bx + dx * s, bz + dz * s)
        ctx.lineTo(ax + dx * s, az + dz * s)
        ctx.closePath()
      }
      ctx.fill()
    }
    ctx.restore()
    ctx.fillStyle = 'rgba(24,38,63,.26)'
    for (const [x, z, , h] of shadeTrees) {
      ctx.beginPath()
      const d = (h || 7) * 0.58
      ctx.ellipse(
        (x - field.x0 + sx * d) * s,
        (z - field.z0 + sz * d) * s,
        (2.7 + Math.hypot(sx, sz) * 1.42) * s,
        2.45 * s,
        Math.atan2(sz, sx),
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.globalAlpha = 1
    tex.needsUpdate = true
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy()

  // tree mask, 1 px per metre
  await yieldIfBusy()
  const m = document.createElement('canvas')
  m.width = Math.ceil(field.W)
  m.height = Math.ceil(field.D)
  const mc = m.getContext('2d', { willReadFrequently: true })
  paint(mc, data, field, 1, true, palette)
  await yieldIfBusy()
  const px = mc.getImageData(0, 0, m.width, m.height).data
  const blocked = (x, z) => {
    const i = Math.floor(x - field.x0),
      j = Math.floor(z - field.z0)
    return i < 0 || j < 0 || i >= m.width || j >= m.height || px[(j * m.width + i) * 4] > 127
  }
  // Draw a 144 m neighbourhood at sidewalk resolution. The ring outside it blends
  // into the full map, so the detail buffer can stay small even on a phone.
  const detail = document.createElement('canvas')
  detail.width = detail.height = matchMedia('(pointer:coarse)').matches ? 896 : 1152
  const dc = detail.getContext('2d')
  const local = new THREE.CanvasTexture(detail),
    center = new THREE.Vector2(1e5, 1e5)
  local.colorSpace = THREE.SRGBColorSpace
  local.anisotropy = Math.min(8, tex.anisotropy)
  function index(records, get) {
    return records.map((item) => {
      const pts = get(item)
      let x1 = Infinity,
        z1 = Infinity,
        x2 = -Infinity,
        z2 = -Infinity
      for (let i = 0; i < pts.length; i += 2) {
        x1 = Math.min(x1, pts[i])
        x2 = Math.max(x2, pts[i])
        z1 = Math.min(z1, pts[i + 1])
        z2 = Math.max(z2, pts[i + 1])
      }
      return { item, x1, z1, x2, z2 }
    })
  }
  const skyline = index(data.skylineRoads || [], (p) => p.p)
  const streets = index(data.paths, (p) => p.p),
    covers = index(data.areas, (a) => a.rings[0]),
    blocks = index(data.buildings, (b) => b.rings[0])
  const shadeTrees = []
  const stats = { hits: 0, misses: 0, requested: 0, failures: 0 }
  let lighting = '',
    dynamic,
    worker,
    ready,
    serial = 0,
    pending = 0
  function patch(x, y) {
    const near = (list, pad) =>
      list
        .filter((q) => q.x1 < x + pad && q.x2 > x - pad && q.z1 < y + pad && q.z2 > y - pad)
        .map((q) => q.item)
    return {
      center: { x, y },
      width: detail.width,
      sx,
      sz,
      shade,
      dynamic,
      season: U.uSeason.value,
      palette,
      paths: near(streets, 105),
      skylineRoads: near(skyline, 90),
      areas: near(covers, 74),
      blocks: near(blocks, 155),
      shadeTrees: shadeTrees.filter((t) => Math.abs(t[0] - x) <= 85 && Math.abs(t[1] - y) <= 85),
    }
  }
  function drop() {
    pending = 0
    ready?.image.close()
    ready = null
  }
  function fail() {
    worker?.terminate()
    worker = null
    stats.failures++
    drop()
  }
  // Keep predictive painting off until the bridge replay is stable.
  if (preload && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    try {
      const script = new URL('./groundWorker.js', import.meta.url)
      script.search = new URL(import.meta.url).search
      worker = new Worker(script, { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (data.id !== pending) {
          data.image?.close()
          return
        }
        if (!data.image) {
          fail()
          return
        }
        ready = data
        pending = 0
      }
    } catch {
      fail()
    }
  }
  function refresh(cam) {
    const key = U.uSunDir.value.toArray().join() + ',' + U.uCloud.value + ',' + U.uSeason.value
    if (key !== lighting) {
      lighting = key
      shadows()
      center.x = Infinity
    }
    if (dynamic !== U.uShadowAmount.value > 0.2) {
      dynamic = U.uShadowAmount.value > 0.2
      center.x = Infinity
    }
    const dx = cam.x - center.x,
      dz = cam.z - center.y,
      d = Math.max(Math.abs(dx), Math.abs(dz))
    if (d < 20) {
      // Prepare one 144 m surface ahead. Keep location and texture paired.
      if (worker && d > 12 && !pending && !ready) {
        const data = patch(
          Math.round(center.x + (20 * dx) / d),
          Math.round(center.y + (20 * dz) / d),
        )
        pending = ++serial
        stats.requested++
        try {
          worker.postMessage({ id: pending, data })
        } catch {
          fail()
        }
      }
      return
    }
    if (ready && Number.isFinite(d) && Math.hypot(ready.x - cam.x, ready.y - cam.z) < 5) {
      dc.drawImage(ready.image, 0, 0)
      center.set(ready.x, ready.y)
      stats.hits++
    } else {
      center.set(Math.round(cam.x), Math.round(cam.z))
      paintDetail(dc, patch(center.x, center.y))
      stats.misses++
    }
    drop()
    local.needsUpdate = true
  }
  return { texture: tex, blocked, canvas, scale: s, shadeTrees, refresh, local, center, stats }
}
