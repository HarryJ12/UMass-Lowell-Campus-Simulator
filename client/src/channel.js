import { buildNormals } from './normals.js'
import { yieldIfBusy } from './startup.js'
import { canal, underPavedDeck } from './bridgeDecks.js'
import { underHowe } from './howe.js'
import * as T from 'three'
import { paint, solidMaterial } from './look.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Distance in raster metres. The DEM and footprint import contain no bathymetry.
export async function channels(field, mask, raw, cleared, scene) {
  const w = mask.width,
    h = mask.height,
    dist = new Uint8Array(w * h),
    rgba = new Uint8Array(w * h * 4)
  // Keep the inner loops synchronous so the browser can optimize the
  // millions of pixel reads. Only yield at a batch boundary.
  async function scan(length, visit, reverse = false) {
    const batch = 131072
    for (let offset = 0; offset < length; offset += batch) {
      await yieldIfBusy()
      const end = Math.min(offset + batch, length)
      if (reverse) visit(length - end, length - offset)
      else visit(offset, end)
    }
  }
  await scan(dist.length, (start, end) => {
    for (let i = start; i < end; i++) if (raw[i * 4] > 128) dist[i] = 32
  })
  await scan(dist.length, (start, end) => {
    for (let i = Math.max(w, start); i < end; i++)
      if (dist[i]) dist[i] = Math.min(dist[i], dist[i - w] + 1, dist[i - 1] + 1)
  })
  await scan(
    dist.length - w,
    (start, end) => {
      for (let i = end - 1; i >= start; i--)
        if (dist[i]) dist[i] = Math.min(dist[i], dist[i + w] + 1, dist[i + 1] + 1)
    },
    true,
  )
  await scan(dist.length, (start, end) => {
    for (let i = start; i < end; i++) {
      if (!dist[i]) continue
      rgba[i * 4] = 255
      rgba[i * 4 + 1] = Math.min(255, dist[i] * 18)
      rgba[i * 4 + 2] = !cleared[i * 4] ? 255 : 0
      // Encode a downstream bearing in the previously unused alpha channel.
      // Follow the Merrimack around the dam, then east past the mill canals.
      const x = field.x0 + (i % w),
        z = field.z0 + Math.floor(i / w)
      const bend = T.MathUtils.smoothstep
      let angle =
        -1.22 + 1.08 * bend(x, -960, -620) - 0.98 * bend(x, -630, -240) + 1.52 * bend(x, -280, 140)
      if (z > 170 || (z > -140 && x > -710)) angle = 0.24 + 0.72 * bend(x, 180, 890)
      // Tangent to the nearest bank, oriented with the main flow.
      if (dist[i] < 14) {
        const u = (dist[i + 3] || 0) - (dist[i - 3] || 0),
          v = (dist[i + 3 * w] || 0) - (dist[i - 3 * w] || 0)
        if (u || v) {
          const a = Math.atan2(-u, v) - angle
          angle += 0.5 * Math.atan2(Math.sin(2 * a), Math.cos(2 * a)) * (1 - bend(dist[i], 3, 14))
        }
      }
      rgba[i * 4 + 3] = Math.round(255 * (0.5 + angle / 6.283185))
    }
  })
  await yieldIfBusy()
  const map = new T.DataTexture(rgba, w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearFilter
  map.needsUpdate = true
  field.channel = map
  const { x0, z0, heightAt } = field
  const index = (x, z) => Math.floor(z - z0) * w + Math.floor(x - x0)
  field.wet = (x, z) => dist[index(x, z)] > 0
  field.level = field.water
  field.section = (x, z) => ({
    deck: heightAt(x, z),
    underside: heightAt(x, z) - 1.1,
    water: field.level(x, z),
    bed: field.level(x, z) - 5.5,
  })
  // Thin vertical strips along the raster shoreline close the space between meshes.
  const pos = [],
    colors = [],
    idx = []
  // Match the 50% contour of the bilinear water mask. Mean gradients
  // keep the inclined banks facing the reach around one-pixel bends.
  const grad = new Map()
  function direction(x, z) {
    const id = index(x, z) * 4 + ((x - x0) % 1 > 0.25 ? 1 : 0) + ((z - z0) % 1 > 0.25 ? 2 : 0)
    if (grad.has(id)) return grad.get(id)
    let u = 0,
      v = 0
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const f = dist[index(x + i, z + j)] || 0
        u += i * f
        v += j * f
      }
    const m = Math.max(0.1, Math.hypot(u, v)),
      result = [u / m, v / m]
    grad.set(id, result)
    return result
  }
  function wall(x, z, u, v) {
    const n = pos.length / 3
    for (const [a, b] of [
      [x, z],
      [u, v],
    ]) {
      // The raster bank runs across both abutments. Tuck its cap under
      // the deck so the retaining wall never pokes through the asphalt.
      const t = canal.along(a, b),
        n = canal.across(a, b)
      const below = t > -5 && t < canal.length + 4 && n > canal.left - 1 && n < canal.right + 1
      const top = heightAt(a, b) - (underHowe(a, b) || below || underPavedDeck(a, b) ? 0.85 : 0),
        low = field.level(a, b)
      // Move the toe toward open water using a shared gradient at each corner.
      const [gx, gz] = direction(a, b),
        scale = Math.min(3.9, Math.max(0, top - low) * 0.68)
      const dx = gx * scale,
        dz = gz * scale
      pos.push(
        a - gx * 0.34,
        top + 0.065,
        b - gz * 0.34,
        a + gx * 0.16,
        top + 0.064,
        b + gz * 0.16,
        a + dx,
        low + 0.38,
        b + dz,
        a + dx,
        low - 6,
        b + dz,
      )
      const rock = 0.135 + 0.023 * Math.sin(a * 0.28 + b * 0.31)
      colors.push(
        0.27,
        0.244,
        0.199,
        0.31,
        0.274,
        0.22,
        rock,
        rock * 0.91,
        rock * 0.81,
        0.03,
        0.05,
        0.038,
      )
    }
    for (let k = n; k < n + 3; k++) idx.push(k, k + 1, k + 4, k + 4, k + 1, k + 5)
  }
  await scan(w * (h - 1), (start, end) => {
    for (let i = start; i < end; i++) {
      const a = !!dist[i],
        b = !!dist[i + 1],
        c = !!dist[i + w + 1],
        d = !!dist[i + w]
      if ((a === b && b === c && c === d) || i % w === w - 1) continue
      const x = (i % w) + x0 + 0.5,
        z = Math.floor(i / w) + z0 + 0.5,
        edges = []
      if (a !== b) edges.push([x + 0.5, z])
      if (b !== c) edges.push([x + 1, z + 0.5])
      if (c !== d) edges.push([x + 0.5, z + 1])
      if (d !== a) edges.push([x, z + 0.5])
      if (edges.length === 4 && a) edges.push(edges.shift())
      for (let j = 0; j < edges.length; j += 2) wall(...edges[j], ...edges[j + 1])
    }
  })
  await yieldIfBusy()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  await buildNormals(geo)
  const mat = solidMaterial()
  mat.side = T.DoubleSide
  mat.defines.BANK = 1
  scene.add(new T.Mesh(geo, mat))
  await yieldIfBusy()
  const beams = []
  function beam(x, y, z, width, height, length, yaw, slope, color) {
    beams.push(
      paint(
        new T.BoxGeometry(width, height, length)
          .rotateX(-slope)
          .rotateY(yaw)
          .translate(x, y, z)
          .toNonIndexed(),
        color,
      ),
    )
  }
  for (const path of field.crossings) {
    await yieldIfBusy()
    const [x, z, u, v, width] = path,
      len = Math.hypot(u - x, v - z)
    if (len < 0.1) continue
    const dx = (u - x) / len,
      dz = (v - z) / len,
      yaw = Math.atan2(dx, dz)
    for (let t = 0; t < len; t += 4) {
      const l = Math.min(4, len - t),
        a = x + dx * (t + l / 2),
        b = z + dz * (t + l / 2)
      if (!field.wet(a, b)) continue
      const H = heightAt(a, b),
        slope = Math.atan2(
          heightAt(a + (dx * l) / 2, b + (dz * l) / 2) -
            heightAt(a - (dx * l) / 2, b - (dz * l) / 2),
          l,
        )
      // Keep structural caps below the walking surface, even on
      // the sloped last segment where the chord can cross the terrain.
      const inset = underPavedDeck(a, b) ? 0.26 : 0
      beam(a, H - 0.39 - inset, b, width, 0.75, l + 0.23, yaw, slope, '#7d7668')
      if (width < 5) continue
      for (const s of [-1, 1]) {
        const off = s * width * 0.49
        beam(a + dz * off, H - 0.62, b - dx * off, 0.38, 0.92, l + 0.23, yaw, slope, '#395566')
        beam(
          a + dz * off,
          H - 0.12 - inset,
          b - dx * off,
          0.64,
          0.33,
          l + 0.23,
          yaw,
          slope,
          '#dfcfb6',
        )
      }
      if (width > 10) {
        for (const f of [-0.39, -0.195, 0, 0.195, 0.39]) {
          const off = width * f
          beam(a + dz * off, H - 0.91, b - dx * off, 0.15, 0.3, l + 0.19, yaw, slope, '#455566')
          beam(a + dz * off, H - 1.06, b - dx * off, 0.46, 0.08, l + 0.19, yaw, slope, '#516577')
        }
      }
      if (t % 32 === 16) {
        const low = field.level(a, b) - 6
        beam(a, (H + low) / 2 - 0.5, b, width * 0.7, H - low - 1, 2.2, yaw, 0, '#918b79')
        beam(a, H - 1.45, b, width * 0.92, 0.85, 3.1, yaw, 0, '#b6a789')
        beam(a, field.level(a, b) + 0.21, b, width * 0.74, 0.48, 2.58, yaw, 0, '#615d51')
        for (const s of [-1, 1])
          beam(
            a + dz * s * width * 0.315,
            (H + low) * 0.5 - 1,
            b - dx * s * width * 0.315,
            0.58,
            H - low - 2.04,
            2.38,
            yaw,
            0,
            '#a29883',
          )
      }
    }
  }
  if (beams.length) {
    const bridge = solidMaterial()
    bridge.defines.BRIDGE = 1
    scene.add(new T.Mesh(mergeGeometries(beams), bridge))
  }
}
