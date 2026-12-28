import { extent } from './atlas.js'
import { onCampus } from './campus.js'
import { closedAreas } from './north.js'
import { inside } from './geom.js'
import { platforms } from './riverview.js'
export const einstein = ['Einstein Bros. Bagels', 'North Campus', -502.52, -782.32, -1.897, 0.09]
export const places = [
  ['Lydon Library', 'North Campus', -553, -462.2, 0.806, -0.065],
  ['Fox Hall', 'East Campus', -72.3, -447.4, 3.05, 0.16],
  ['Tsongas Center', 'East Campus', 523, -99, 0.245, 0.13],
  ['McGauvran Center', 'South Campus', -1214, 603.4, -2.062, 0.21],
  ['Meehan Student Center', 'East Campus', -377.94, -201.7, -2.242, 0.06],
]
export function makeMap({ atlas: town, buildings, lines, city, player }, travel, visit) {
  const { x0, z0, size: W } = extent
  const map = document.querySelector('#map'),
    mini = document.querySelector('#mini')
  let zoom = 1,
    left = x0,
    top = z0,
    transit = true,
    drag = null
  function locate(x, z, factor) {
    zoom = Math.min(10, Math.max(1, factor))
    const s = W / zoom
    left = Math.max(x0, Math.min(x0 + W - s, x - s / 2))
    top = Math.max(z0, Math.min(z0 + W - s, z - s / 2))
    paint(true)
  }
  const el = (id) => document.getElementById(id)
  const prompt = el('mapPrompt'),
    status = el('mapStatus')
  let pin = null
  function cancel() {
    const pending = !!pin
    pin = null
    prompt.hidden = true
    status.textContent = ''
    if (pending) paint(true)
    return pending
  }
  el('cancelPin').onclick = cancel
  el('goPin').onclick = () => {
    if (!pin) return
    const { go } = pin
    cancel()
    go()
  }
  function confirm(x, z, go) {
    pin = { x, z, go }
    paint(true)
    el('goPin').focus({ preventScroll: true })
  }
  for (const [id, m] of [
    ['in', 1.6],
    ['out', 1 / 1.6],
  ])
    el(id).onclick = () => locate(left + W / zoom / 2, top + W / zoom / 2, zoom * m)
  el('district').onchange = () => {
    cancel()
    const n = el('district').selectedIndex,
      p = places[[0, 0, 1, 3][n]]
    locate(n ? p[2] : 0, n ? p[3] : 0, n ? 3.2 : 1)
  }
  el('locate').onclick = () => {
    cancel()
    locate(player.pos.x, player.pos.z, 5)
  }
  el('transit').onclick = () => {
    transit = !transit
    el('transit').setAttribute('aria-pressed', String(transit))
    paint(true)
  }
  map.onwheel = (e) => {
    e.preventDefault()
    const box = map.getBoundingClientRect(),
      s = W / zoom
    locate(
      left + s * (e.deltaY < 0 ? e.offsetX / box.width : 0.5),
      top + s * (e.deltaY < 0 ? e.offsetY / box.height : 0.5),
      zoom * (e.deltaY < 0 ? 1.3 : 1 / 1.3),
    )
  }
  map.onpointerdown = (e) => {
    map.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, left, top }
  }
  function coords(e) {
    const box = map.getBoundingClientRect(),
      span = W / zoom
    return [
      left + ((e.clientX - box.left) / box.width) * span,
      top + ((e.clientY - box.top) / box.height) * span,
    ]
  }
  map.onpointermove = (e) => {
    if (!drag) {
      map.style.cursor = onCampus(...coords(e)) ? 'pointer' : 'grab'
      return
    }
    map.style.cursor = 'grabbing'
    const dx = e.clientX - drag.x,
      dz = e.clientY - drag.y
    if (Math.hypot(dx, dz) > 5) drag.moved = true
    if (drag.moved) {
      const s = W / zoom
      locate(
        drag.left + s * (0.5 - dx / map.clientWidth),
        drag.top + s * (0.5 - dz / map.clientHeight),
        zoom,
      )
    }
  }
  map.onpointercancel = () => {
    drag = null
    map.style.cursor = ''
  }
  const g = town.getContext('2d'),
    scale = town.width / W
  g.save()
  g.scale(scale, scale)
  g.translate(-x0, -z0)
  g.strokeStyle = '#687f80'
  g.lineWidth = 1.1
  g.beginPath()
  for (const [a, b, c, d] of city.fences.tracks) {
    g.moveTo(a, b)
    g.lineTo(c, d)
  }
  g.stroke()
  g.lineWidth = 1.45
  function path(c, pts) {
    c.beginPath()
    for (const q of pts) c.lineTo(...q)
  }
  for (const b of buildings.records) {
    g.fillStyle = b.name || b.arcade ? '#ffda99' : '#eee4d3'
    g.strokeStyle = b.name || b.arcade ? '#93754d' : '#ac9e88'
    if (b.overhead) continue
    for (const ring of b.arcade?.walls || (b.id === 'w371252439' ? b.rings : [b.rings[0]])) {
      path(g, ring)
      g.closePath()
      g.fill()
      g.stroke()
    }
  }
  g.restore()
  function circle(c, x, z, r, color) {
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = 'white'
    c.lineWidth = 4
    c.stroke()
  }
  function paint(full) {
    const { x, z } = player.pos
    const c = (full ? map : mini).getContext('2d'),
      size = c.canvas.width
    const span = full ? W / zoom : 250,
      s = size / span,
      ox = full ? left : x - span / 2,
      oz = full ? top : z - span / 2
    c.fillStyle = '#cbd8bd'
    c.fillRect(0, 0, size, size)
    c.save()
    if (!full) {
      const rotation = player.state.heading ? player.state.camYaw : 0
      c.translate(size / 2, size / 2)
      c.rotate(rotation)
      c.translate(-size / 2, -size / 2)
      el('radar').querySelector('b').hidden = !!player.state.heading
    }
    c.drawImage(
      town,
      (ox - x0) * scale,
      (oz - z0) * scale,
      span * scale,
      span * scale,
      0,
      0,
      size,
      size,
    )
    const point = ([a, b]) => [(a - ox) * s, (b - oz) * s]
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (full && zoom >= 4) {
      c.strokeStyle = '#1b4661'
      c.lineWidth = 5
      c.beginPath()
      for (const b of buildings.records)
        for (const e of b.visits || [b.arcade || b.entry]) {
          if (!e || e.id !== b.id) continue
          const [u, v] = point([e.x, e.z])
          if (u < 0 || v < 0 || u > size || v > size) continue
          const r = Math.max(4, Math.min(e.width * s * 0.5, 14))
          c.moveTo(u - r * e.nz, v + r * e.nx)
          c.lineTo(u + r * e.nz, v - r * e.nx)
        }
      c.stroke()
    }
    if (full && zoom >= 3) {
      c.save()
      for (const zone of closedAreas) {
        path(c, zone.map(point))
        c.closePath()
        c.fillStyle = 'rgba(193,111,38,.4)'
        c.fill()
        c.lineWidth = 2.5
        c.setLineDash([6, 4])
        c.strokeStyle = '#7a3715'
        c.stroke()
      }
      const [x, y] = point([-444, -758])
      c.font = '700 17px Barlow'
      c.textAlign = 'center'
      c.lineWidth = 4
      c.strokeStyle = '#fff2dd'
      c.strokeText('Construction', x, y)
      c.fillStyle = '#703915'
      c.fillText('Construction', x, y)
      c.restore()
    }
    if (transit && full)
      for (const l of lines) {
        path(c, l.path.map(point))
        c.closePath()
        c.lineWidth = 14
        c.strokeStyle = '#ffffffe0'
        c.stroke()
      }
    if (transit)
      for (const l of lines) {
        path(c, l.path.map(point))
        c.closePath()
        c.lineWidth = full ? 9 : 5
        c.strokeStyle = l.color
        c.stroke()
        for (const stop of l.stations)
          circle(c, ...point(stop.platform || l.path[stop.index]), full ? 10 : 7, l.color)
        circle(c, ...point([l.bus.position.x, l.bus.position.z]), full ? 14 : 9, l.color)
      }
    c.textAlign = 'center'
    c.font = '700 32px Barlow'
    for (let i = 0; i < places.length; i++) {
      const [name, , a, b] = places[i],
        [u, v] = point([a, b])
      if (u < 0 || v < 0 || u > size || v > size) continue
      if (full) {
        const pad = Math.max(170, (c.measureText?.(name)?.width || 0) / 2 + 10)
        const cx = Math.max(pad, Math.min(size - pad, u))
        const cy = Math.max(38, Math.min(size - 26, v + (i === 0 || i === 4 ? 65 : -43)))
        c.strokeStyle = '#11284a'
        c.lineWidth = 10
        c.strokeText(name, cx, cy)
        c.fillStyle = 'white'
        c.fillText(name, cx, cy)
      }
      circle(c, u, v, 12, '#102952')
    }
    if (full) {
      const [rx, rz] = point([-1505, 1006])
      if (zoom >= 3 && rx > -178 && rz > 0 && rx < size + 178 && rz < size) {
        const label = 'Riverview Suites',
          cx = Math.max(152, Math.min(size - 152, rx))
        c.strokeStyle = '#11284a'
        c.lineWidth = 12
        c.strokeText(label, cx, rz - 28)
        c.fillStyle = 'white'
        c.fillText(label, cx, rz - 28)
      }
      if (zoom >= 3) {
        const [u, v] = point([-424, -105])
        c.font = '700 25px Barlow'
        c.strokeStyle = '#11284a'
        c.lineWidth = 8
        c.strokeText('Salem Street Lot', u, v)
        c.fillStyle = 'white'
        c.fillText('Salem Street Lot', u, v)
      }
      const metres = zoom > 4 ? 50 : 200
      c.font = '700 25px Barlow'
      c.fillStyle = '#11284acc'
      c.fillRect(20, size - 76, Math.max(124, metres * s + 32), 56)
      c.fillStyle = '#fff'
      c.fillRect(36, size - 33, metres * s, 4)
      c.textAlign = 'left'
      c.fillText(metres + ' m', 36, size - 44)
    }
    for (const peer of player.state.peers || []) {
      const [a, b] = point(peer)
      circle(c, a, b, full ? 15 : 10, '#053546')
      circle(c, a, b, full ? 9 : 6, '#19dcd0')
    }
    c.save()
    c.translate(...point([x, z]))
    c.rotate(-player.state.camYaw)
    path(c, [
      [0, -23],
      [16, 16],
      [0, 10],
      [-16, 16],
    ])
    c.closePath()
    c.fillStyle = '#0a1938'
    c.strokeStyle = '#fff'
    c.lineWidth = 5
    c.fill()
    c.stroke()
    c.restore()
    c.restore()
    if (full && pin) {
      const [a, b] = point([pin.x, pin.z])
      prompt.hidden = a < 0 || a > size || b < 0 || b > size
      if (prompt.hidden) return
      prompt.style.setProperty('--x', (100 * a) / size + '%')
      prompt.style.setProperty('--y', (100 * b) / size + '%')
      prompt.classList.toggle('below', (b * map.clientHeight) / size < 98)
      c.save()
      c.translate(a, b)
      const r = size / map.clientWidth
      c.scale(r, r)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-10, -15)
      c.arc(0, -21, 12, Math.PI * 0.83, Math.PI * 2.17)
      c.closePath()
      c.fillStyle = '#cf1837'
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = '#fff'
      c.stroke()
      c.beginPath()
      c.arc(0, -21, 4, 0, 2 * Math.PI)
      c.fillStyle = '#fff'
      c.fill()
      c.restore()
    }
  }
  map.onpointerup = (e) => {
    map.style.cursor = ''
    const tap = drag && !drag.moved
    drag = null
    if (!tap) return
    cancel()
    const [x, z] = coords(e)
    if (!onCampus(x, z)) {
      status.textContent = 'Outside campus. Choose a nearby building, street or shuttle stop.'
      return
    }
    const building = buildings.grid.at(x, z).find((b) => b.entry && inside(b.rings, x, z))
    if (building) {
      const distance = (e) => Math.hypot(x - e.x, z - e.z)
      const nearest = building.visits?.reduce((a, b) => (distance(a) < distance(b) ? a : b))
      return confirm(x, z, () => visit(building, nearest))
    }
    if (buildings.grid.at(x, z).some((b) => b.scenery && inside(b.rings, x, z))) {
      status.textContent = 'Choose a location on campus.'
      return
    }
    if (transit)
      for (const stop of city.stops) {
        if (stop.platform && Math.hypot(stop.x - x, stop.z - z) < 33 / zoom)
          return confirm(x, z, () =>
            travel(stop.x, stop.z, Math.atan2(...(platforms[stop.station]?.face || [0, 1])), -0.12),
          )
      }
    for (const p of places)
      if (Math.hypot(x - p[2], z - p[3]) < 65 / zoom)
        return confirm(x, z, () => travel(...p.slice(2)))
    confirm(x, z, () => travel(x, z, 0, -0.15))
  }
  paint.cancel = cancel
  return paint
}
