// Long axes in survey metres. The blue field is angled toward the river
// relative to the soccer field by the North Garage.
function field(x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, v) => [x + c * u - s * v, z + s * u + c * v]
  const local = (a, b) => [(a - x) * c + (b - z) * s, (b - z) * c - (a - x) * s]
  return { x, z, angle, at, local }
}
export const soccer = field(-354.4, -930.5, Math.PI / 2 + 0.153)
export const hockey = field(-239.6, -986.3, Math.PI / 2 + 0.548)
const radius = 35.5,
  half = (400 - 2 * Math.PI * (radius + 0.3)) / 4,
  lane = 1.22
const outside = radius + 8 * lane
export function trackDistance(x, z) {
  const [u, v] = hockey.local(x, z)
  return Math.hypot(Math.max(0, Math.abs(u) - half), v) - outside
}
// Keep fence posts beyond lane eight and clear of the walking paths.
export function sportsFences(span) {
  const side = (a, b, h = 2.05) => span('wire', h, ...soccer.at(...a), ...soccer.at(...b))
  for (const end of [-59, 59]) side([end, -36.55], [end, 36.55], 3.6)
  side([-59, -36.55], [-1.5, -36.55])
  side([1.5, -36.55], [59, -36.55])
  side([-59, 36.55], [59, 36.55])
  // The road sits above the stands. Return its fence down the bank to
  // the existing sideline at each end, following the change in grade.
  const stations = [-59, ...drive.map((q) => q[0]).filter((u) => Math.abs(u) < 59), 59]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    side([a, curb(a)], [b, curb(b)], 1.45)
  }
  for (const u of [-59, 59]) {
    const n = Math.ceil(curb(u) - 36.55),
      v = (i) => 36.55 + ((curb(u) - 36.55) * i) / n
    for (let i = 0; i < n; i++) side([u, v(i)], [u, v(i + 1)], 1.45)
  }
  const r = outside + 0.54
  for (const end of [-1, 1]) {
    const arc = (a) => hockey.at(end * (half + r * Math.cos(a)), end * r * Math.sin(a))
    for (let j = -32; j < 32; j++)
      span('wire', 1.81, ...arc((j * Math.PI) / 64), ...arc(((j + 1) * Math.PI) / 64))
  }
  for (const [a, b, v] of [
    [-half, -21, r],
    [-18, 18, r],
    [21, half, r],
    [-half, half, -r],
  ])
    span('wire', 1.81, ...hockey.at(a, v), ...hockey.at(b, v))
}
export function cushing(data) {
  const oval = []
  for (const side of [1, -1])
    for (let j = -32; j <= 32; j++) {
      const a = (j * Math.PI) / 64
      oval.push(...hockey.at(side * (half + outside * Math.cos(a)), side * outside * Math.sin(a)))
    }
  data.areas.push({ k: 'pitch', name: 'Cushing running track', rings: [oval] })
  // Keep trees and the old player path off the outside lane.
  const clear = (x, z) => {
    const [u, v] = soccer.local(x, z)
    return trackDistance(x, z) > 1.1 && (Math.abs(u) > 58.5 || Math.abs(v) > 37.5)
  }
  data.trees = data.trees.filter((_, i, p) => clear(p[i & ~1], p[i | 1]))
  data.canopy = data.canopy.filter((p) => clear(...p))
  for (const a of data.paths)
    if (a.k === 'path') {
      for (let i = 0; i < a.p.length; i += 2) {
        const x = a.p[i],
          z = a.p[i + 1],
          d = trackDistance(x, z)
        if (d >= 1.45) continue
        const [u, v] = hockey.local(x, z),
          t = Math.max(-half, Math.min(half, u))
        const m = (outside + 1.45) / (outside + d)
        ;[a.p[i], a.p[i + 1]] = hockey.at(t + (u - t) * m, v * m)
      }
    }
  // Remove the hillside route, its bleacher spurs and the short link
  // drawn across the North Garage driveway. Keep the pedestrian approach.
  const retired = new Set([
    '-391.2,-975.1',
    '-390.1,-950.1',
    '-402.4,-900.6',
    '-401.9,-919.9',
    '-388.5,-848.8',
    '-391.8,-842.9',
  ])
  data.paths = data.paths.filter((a) => a.k !== 'path' || !retired.has(a.p.slice(0, 2).join()))
  data.terrain.cushingDrive = true
  const { h, x0, z0, dx, dz, nx, nz } = data.terrain
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx,
        z = z0 + j * dz
      if (x < -420 || x > -145 || z < -1090 || z > -850) continue
      const [u, v] = soccer.local(x, z)
      // Extend the level pad by one terrain cell beyond the back rows so
      // interpolation cannot lift the lawn through the seats or press box.
      const seats = Math.max(Math.abs(u) - 46, v - 48, 36 - v)
      const dist = Math.min(
        trackDistance(x, z),
        Math.max(Math.abs(u) - 58, Math.abs(v) - 37),
        seats,
      )
      if (dist < 14) h[j * nx + i] += (-8.1 - h[j * nx + i]) * Math.min(1, (14 - dist) / 10)
    }
}

// The access road is only a few metres behind the stands. Give its
// pavement a single longitudinal grade, with the bank on the field side.
const drive = [
  [-394.8, -1012.4],
  [-400.4, -980.4],
  [-403.6, -970.4],
  [-407.8, -945.2],
  [-411.8, -900.7],
  [-410.3, -883.8],
  [-409.8, -875.3],
  [-410.3, -868.5],
  [-409.5, -861.9],
].map((q) => soccer.local(...q))
function roadCenter(u) {
  const k = drive.findIndex((q) => q[0] > u)
  const i = k < 0 ? drive.length - 1 : Math.max(1, k)
  const [a, b] = drive[i - 1],
    [c, d] = drive[i]
  return b + ((d - b) * (u - a)) / (c - a)
}
const curb = (u) => roadCenter(u) - 2.93
export function onSeatingBank(x, z) {
  if (x < -420 || x > -375 || z < -1000 || z > -870) return false
  const [u, v] = soccer.local(x, z)
  return Math.abs(u) <= 59 && v >= 36.55 && v <= curb(u)
}
export function driveGrade(x, z, base) {
  const [u, v] = soccer.local(x, z)
  if (u < -85 || u > 86 || v < 36 || v > 70) return base
  const center = roadCenter(u)
  const clamp = (t) => Math.min(1, Math.max(0, t))
  const road = -5.58 + (u + 75) * 0.0215
  // Leave level grass under the seats and the deeper press box.
  const toe = Math.min(
    center - 4.2,
    40 + 4.1 * clamp((54 - Math.abs(u)) / 10) + 3.45 * clamp((14 - Math.abs(u - 6.36)) / 7),
  )
  const bank = clamp((v - toe) / (center - 3.55 - toe))
  const weight = Math.min(
    clamp((v - 36) / 3),
    clamp((70 - v) / 5),
    clamp((u + 85) / 10),
    clamp((86 - u) / 10),
  )
  // Blend the ends back into the original lot entrances.
  const low = base + (-8.1 - base) * clamp((70 - Math.abs(u)) / 10)
  const uphill = clamp((v - center - 4) / 10) * Math.max(0, base - road)
  return base + weight * (low + (road - low) * bank + uphill - base)
}

export function paintFields(g, x0, z0, s, detail = false) {
  if (detail && (x0 > -150 || x0 + 144 < -412 || z0 > -853 || z0 + 144 < -1080)) return
  const pi = Math.PI,
    white = '#f6f4e6'
  function start({ x, z, angle }) {
    g.save()
    g.translate((x - x0) * s, (z - z0) * s)
    g.scale(s, s)
    g.rotate(angle)
    g.lineCap = 'butt'
    g.strokeStyle = white
    g.lineWidth = detail ? 0.12 : 0.34
  }
  function line(x, z, u, v) {
    g.beginPath()
    g.moveTo(x, z)
    g.lineTo(u, v)
    g.stroke()
  }
  function oval(r) {
    g.beginPath()
    g.arc(half, 0, r, -pi / 2, pi / 2)
    g.arc(-half, 0, r, pi / 2, 1.5 * pi)
    g.closePath()
  }
  start(hockey)
  oval(outside)
  g.fillStyle = '#898e96'
  g.fill()
  oval(radius)
  g.fillStyle = '#bfc3c3'
  g.fill()
  for (let j = 0; j <= 8; j++) {
    oval(radius + j * lane)
    g.stroke()
    if (j === 8) break
    const r = radius + lane * j
    line(half, r, half, r + lane)
    const a = (2 * pi * j * lane) / (r + 0.3)
    line(
      -half - r * Math.sin(a),
      r * Math.cos(a),
      -half - (r + lane) * Math.sin(a),
      (r + lane) * Math.cos(a),
    )
    if (detail) {
      g.save()
      g.translate(half - 1.5, r + lane / 2)
      g.rotate(-pi / 2)
      g.fillStyle = white
      g.font = '800 0.79px Barlow'
      g.textAlign = 'center'
      g.fillText(String(j + 1), 0, 0.26)
      g.restore()
      for (let k = -35; k <= 35; k += 10) line(k, -r, k, -r - 0.32)
    }
  }
  // The 91.4 by 55 m hockey field sits inside the white kerb.
  g.fillStyle = '#1256a3'
  g.fillRect(-55, -29.8, 110, 59.6)
  g.strokeRect(-45.7, -27.5, 91.4, 55)
  for (const x of [-22.8, 0, 22.8]) line(x, -27.5, x, 27.5)
  for (const end of [1, -1]) {
    g.save()
    g.translate(-end * 45.7, 0)
    g.scale(end, 1)
    for (const r of [14.63, 19.63]) {
      if (r > 15) g.setLineDash([0.4, 1.35])
      g.beginPath()
      g.arc(0, -1.83, r, -pi / 2, 0)
      g.arc(0, 1.83, r, 0, pi / 2)
      g.stroke()
    }
    g.fillStyle = white
    g.fillRect(6.3, -0.12, 0.24, 0.24)
    g.restore()
  }
  g.restore()
  start(soccer)
  g.fillStyle = '#183e76'
  g.fillRect(-58, -37, 116, 74)
  for (let i = 0; i < 18; i++) {
    g.fillStyle = i % 2 ? '#33785a' : '#378460'
    g.fillRect(-55.8 + i * 6.2, -35, 6.22, 70)
  }
  g.strokeRect(-53, -33, 106, 66)
  line(0, -33, 0, 33)
  g.beginPath()
  g.arc(0, 0, 9.15, 0, 2 * pi)
  g.stroke()
  for (const end of [-1, 1]) {
    g.save()
    g.scale(end, 1)
    g.translate(-53, 0)
    g.strokeRect(0, -20.16, 16.5, 40.32)
    g.strokeRect(0, -9.16, 5.5, 18.32)
    g.beginPath()
    g.arc(11, 0, 9.15, -0.92, 0.92)
    g.stroke()
    g.fillStyle = white
    g.fillRect(10.85, -0.15, 0.3, 0.3)
    g.strokeStyle = '#f3c468'
    g.beginPath()
    g.arc(12, 0, 3, 0, 2 * pi)
    g.stroke()
    line(20, -27, 20, 27)
    g.restore()
  }
  g.fillStyle = '#0b4888'
  g.beginPath()
  g.arc(0, 0, 6.5, 0, pi * 2)
  g.fill()
  g.fillStyle = white
  g.textAlign = 'center'
  g.font = '900 4px Barlow'
  g.fillText('UML', 0, 1.35)
  g.restore()
}
