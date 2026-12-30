import { yieldIfBusy } from './startup.js'
import { roadClearance } from './curbs.js'
import { characterScale, student, cycle } from './rider.js'
import { inside, rng, toPts } from './geom.js'
import { fieldFloor } from './eastWalks.js'
import { olsenFloor } from './olsenWalk.js'
import { millFloor } from './villageWalk.js'
import { tongFloor } from './northSteps.js'
import { plazaFloor } from './southWalks.js'

// Keep a little space between walkers while matching mounted contact to the wheels.
const radius = (mode, scale = characterScale) =>
  mode === 'Bike' ? 0.84 * scale : mode === 'Scooter' ? 0.61 * scale : 0.36

// Circle against the rotated shuttle body. Local -Z is the windshield.
// Return the outward normal and correction, including starts inside a bus.
export function shuttleContact(pos, r, bus) {
  const x = pos.x - bus.position.x,
    z = pos.z - bus.position.z,
    y = pos.y - bus.position.y
  if (Math.abs(x) > 6 || Math.abs(z) > 6 || y > 3.15 || y < -1.85) return null
  const c = Math.cos(bus.rotation.y),
    s = Math.sin(bus.rotation.y)
  const u = c * x - s * z,
    v = s * x + c * z
  const du = Math.abs(u) - (bus.userData?.halfWidth ?? 1.35),
    dv = Math.abs(v) - (bus.userData?.halfLength ?? 4.17)
  if (du >= r || dv >= r) return null
  let a = 0,
    b = 0,
    depth
  if (du > 0 && dv > 0) {
    const d = Math.hypot(du, dv)
    if (d >= r) return null
    a = (Math.sign(u) * du) / d
    b = (Math.sign(v) * dv) / d
    depth = r - d
  } else if (du > dv) {
    a = u < 0 ? -1 : 1
    depth = r - du
  } else {
    b = v < 0 ? -1 : 1
    depth = r - dv
  }
  return { nx: c * a + s * b, nz: c * b - s * a, depth }
}

export async function traffic(scene, data, buildings, heightAt, allowed, lines, cars = []) {
  const random = rng(73),
    clear = roadClearance(data.paths)
  // Check the final scene, after shelters and parked cars have been placed.
  // Split at obstacles rather than spawning a walker in a fenced pocket.
  const floor = (x, z) =>
    olsenFloor(x, z, millFloor(x, z, tongFloor(x, z, plazaFloor(x, z, fieldFloor(x, z, heightAt)))))
  // Wheels need space beyond the rider at both ends. Avoid stairs, steep
  // banks, narrow bridges and paths hemmed in by street furniture.
  function rideable(x, z, dx, dz, run) {
    if (run < 22) return false
    let last = floor(x, z)
    for (let d = 0.6; d < run; d += 0.6) {
      const a = x + d * dx,
        b = z + d * dz,
        y = floor(a, b)
      if (
        Math.abs(y - last) > 0.075 ||
        !free(a + 0.55 * dz, b - 0.55 * dx) ||
        !free(a - 0.55 * dz, b + 0.55 * dx)
      )
        return false
      last = y
    }
    return true
  }
  let routes
  function buildRoutes() {
    const spans = []
    for (const path of data.paths) {
      if (path.k !== 'path' || path.crossing) continue
      const pts = toPts(path.p)
      for (let i = 1; i < pts.length; i++) {
        const [x, z] = pts[i - 1],
          [a, b] = pts[i],
          length = Math.hypot(a - x, b - z)
        if (length < 13 || random() > 0.49) continue
        const dx = (a - x) / length,
          dz = (b - z) / length,
          count = Math.ceil(length / 0.46)
        let start = 0
        for (let j = 0; j <= count; j++) {
          const d = (length * j) / count
          if (j < count && free(x + dx * d, z + dz * d)) continue
          const run = d - start - 0.5
          if (run >= 10)
            spans.push({
              x: x + dx * start,
              z: z + dz * start,
              dx,
              dz,
              length: run,
              canRide: path.w >= 2.35 && rideable(x + dx * start, z + dz * start, dx, dz, run),
              speed: 1.25 + 0.5 * random(),
              offset: random() * run * 2,
            })
          start = d + 0.5
        }
      }
    }
    return spans
  }
  const modes = ['Walk', 'Walk', 'Walk', 'Walk', 'Walk', 'Walk', 'Walk', 'Bike', 'Scooter', 'Bike']
  const people = []
  for (const [i, mode] of modes.entries()) {
    await yieldIfBusy()
    const actor = student({
      gender: i % 2 ? 'woman' : 'man',
      outfit: i % 4 < 2 ? 'hoodie' : 'jacket',
      skin: ['#eeae84', '#ac683c', '#7b462c', '#fac9aa'][i % 4],
      hair: ['#231a1d', '#4a3029', '#b27b48'][i % 3],
      coat: ['#b23931', '#dce2ed', '#18345c', '#efaf4d', '#2b7569'][i % 5],
      hat: i % 3 === 0,
    })
    scene.add(actor.root)
    actor.root.visible = false
    actor.root.scale.setScalar(characterScale * (0.89 + random() * 0.14))
    actor.mode = mode
    if (actor.mode !== 'Walk') {
      actor.vehicle = cycle(actor.mode === 'Bike')
      actor.root.rotation.order = 'YXZ'
      actor.root.add(actor.vehicle)
    }
    actor.radius = actor.vehicle ? radius(actor.mode, actor.root.scale.x) : 0.34
    people.push(actor)
  }
  function free(x, z) {
    return (
      clear(x, z, 0.08) &&
      allowed(x, z) &&
      !buildings.grid.at(x, z).some((b) => inside(b.rings, x, z))
    )
  }
  let nextSelection = 0
  function select(pos, time) {
    routes ??= buildRoutes()
    const active = new Set()
    for (const person of people) {
      if (!person.route) continue
      const { x, z } = person.root.position
      if (person.root.visible && Math.hypot(pos.x - x, pos.z - z) < 72) {
        active.add(person.route)
      } else {
        person.route = null
        person.root.visible = false
      }
    }
    // Give riders first choice of long, wide paths. Everyone shares the
    // same pool of ten students and each span has at most one traveller.
    for (const person of assignmentOrder) {
      if (person.route) continue
      let nearest = 98,
        match
      for (const route of routes) {
        if (active.has(route) || (person.vehicle && !route.canRide)) continue
        const { x, z, dx, dz, length, offset } = route
        const margin = person.vehicle ? 1.2 : 0
        const run = length - 2 * margin
        const speed =
          route.speed * (person.mode === 'Bike' ? 3.2 : person.mode === 'Scooter' ? 2.65 : 1)
        const t = (time * speed + offset) % (run * 2),
          d = margin + Math.min(t, 2 * run - t)
        const a = x + dx * d,
          b = z + dz * d,
          distance = Math.hypot(pos.x - a, pos.z - b)
        if (distance < nearest && distance > 2 && free(a, b)) {
          nearest = distance
          match = { route, speed, d, margin, direction: t < run ? 1 : -1 }
        }
      }
      if (!match) continue
      active.add(match.route)
      Object.assign(person, match, { pause: 0, dodge: 0, shift: 0, target: 0, phase: 0 })
      person.root.rotation.y = Math.atan2(
        -match.route.dx * match.direction,
        -match.route.dz * match.direction,
      )
    }
  }
  const assignmentOrder = [...people].sort((a, b) => Number(!!b.vehicle) - Number(!!a.vehicle))

  function yieldToPlayer(person, pos) {
    if (person.dodge > 0) return
    const { route: r, root } = person
    if (person.vehicle) {
      // Brake and turn away instead of sliding a bicycle sideways.
      const ahead = (pos.x - root.position.x) * r.dx + (pos.z - root.position.z) * r.dz
      if (ahead * person.direction >= 0) person.direction *= -1
      person.pause = 0.45
      person.dodge = 1.1
      return
    }
    const side = (root.position.x - pos.x) * r.dz - (root.position.z - pos.z) * r.dx
    for (const sign of [side >= 0 ? 1 : -1, side >= 0 ? -1 : 1]) {
      const offset = sign * 1.36
      if (
        [0.5, 1].every((t) =>
          free(
            r.x + r.dx * person.d + r.dz * offset * t,
            r.z + r.dz * person.d - r.dx * offset * t,
          ),
        )
      ) {
        person.target = offset
        break
      }
    }
    person.pause = 0.5
    person.dodge = 1.65
  }

  function pedestrians(pos, time, dt) {
    if (time >= nextSelection) {
      select(pos, time)
      nextSelection = time + 0.5
    }
    for (const person of people) {
      const { route: r, root } = person
      if (!r) continue
      person.pause = Math.max(0, person.pause - dt)
      person.dodge = Math.max(0, person.dodge - dt)
      if (!person.dodge) person.target = 0
      const room = (person.direction > 0 ? r.length - person.d : person.d) - person.margin
      const step = person.pause
        ? 0
        : person.speed * dt * (person.vehicle ? Math.min(1, 0.28 + room * 0.42) : 1)
      const d = person.d + step * person.direction
      const shift = person.shift + Math.max(-dt * 3, Math.min(dt * 3, person.target - person.shift))
      const x = r.x + r.dx * d + r.dz * shift,
        z = r.z + r.dz * d - r.dx * shift
      const y = floor(x, z)
      let pace = 0
      if (step > room || !free(x, z)) {
        person.direction *= -1
        person.target = 0
        if (person.vehicle) person.pause = 0.42
      } else if (
        !lines.some((l) => shuttleContact({ x, y, z }, person.radius, l.bus)) &&
        !cars.some((c) => shuttleContact({ x, y, z }, person.radius, c.mesh))
      ) {
        pace = step ? 0.75 : Math.abs(shift - person.shift) > 0.01 ? 0.5 : 0
        person.d = d
        person.shift = shift
        person.phase = (person.phase + (person.vehicle ? step / 6.1 : pace * dt) / root.scale.x) % 1
        person.vehicle?.roll(step / root.scale.x, person.phase)
        root.position.set(x, y, z)
        root.visible = true
      }
      if (!root.visible) continue
      const bearing =
        person.pause && !person.vehicle
          ? Math.atan2(root.position.x - pos.x, root.position.z - pos.z)
          : Math.atan2(-r.dx * person.direction, -r.dz * person.direction)
      const turn = bearing - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 13)
      if (person.vehicle) {
        const wheelbase = root.scale.x,
          a = wheelbase * 0.5 * Math.sin(root.rotation.y),
          b = wheelbase * 0.5 * Math.cos(root.rotation.y)
        const slope = Math.atan2(
          floor(root.position.x - a, root.position.z - b) -
            floor(root.position.x + a, root.position.z + b),
          wheelbase,
        )
        root.rotation.x += (slope - root.rotation.x) * Math.min(1, dt * 14)
      }
      person.animate(
        {
          ground: true,
          mode: person.mode,
          phase: person.phase,
          react: !person.vehicle && person.pause > 0.12,
        },
        pace,
        dt,
      )
    }
  }

  // A shuttle yields before entering the player's space. A passenger or
  // flying character cannot stop traffic. Do not block an already separating bus.
  function blocksBus(player, bus, position, yaw) {
    if (!player || player.state.bus) return false
    const r = radius(player.state.mode) + 0.12
    const hit = shuttleContact(player.pos, r, { position, rotation: { y: yaw } })
    if (!hit) return false
    const old = shuttleContact(player.pos, r, bus)
    return !old || hit.depth > old.depth + 1e-6
  }

  function resolve(pos, velocity, mode) {
    const r = radius(mode)
    let contact = null
    function separate(nx, nz, depth, kind) {
      const closing = Math.max(0, -velocity.x * nx - velocity.z * nz)
      pos.x += nx * depth
      pos.z += nz * depth
      velocity.x += nx * closing
      velocity.z += nz * closing
      if (closing > 0.2) {
        const drag = closing > 4 ? 0.25 : 0.76
        velocity.x *= drag
        velocity.z *= drag
      }
      contact = kind
    }
    for (const actor of people) {
      if (!actor.root.visible) continue
      const q = actor.root.position,
        x = pos.x - q.x,
        z = pos.z - q.z,
        d = Math.hypot(x, z)
      if (
        d >= r + actor.radius ||
        Math.abs(pos.y - q.y) > 1.72 * (pos.y > q.y ? actor.root.scale.y : characterScale)
      )
        continue
      yieldToPlayer(actor, pos)
      separate(
        d ? x / d : actor.route.dz,
        d ? z / d : -actor.route.dx,
        r + actor.radius - d,
        'person',
      )
    }
    for (const { mesh } of cars) {
      const hit = shuttleContact(pos, r, mesh)
      if (hit) separate(hit.nx, hit.nz, hit.depth, 'car')
    }
    for (const line of lines) {
      const hit = shuttleContact(pos, r, line.bus)
      if (hit) separate(hit.nx, hit.nz, hit.depth, 'bus')
    }
    return contact
  }
  return { people, pedestrians, blocksBus, resolve }
}

// Look out from the passenger side, checking the current stretch of road
// even when the shuttle's route index still refers to a previous station.
export function shuttleExit(bus, city, lines, buildings, floor) {
  const { x, y, z } = bus.position,
    s = Math.sin(bus.rotation.y),
    c = Math.cos(bus.rotation.y)
  let fallback
  for (const along of [0, 1.6, -1.6, 3, -3, 5, -5, 8, -8, 12, -12, 18, -18]) {
    for (const side of [1, -1])
      for (let d = 2.35; d <= 12; d += 0.5) {
        const a = x + c * d * side - s * along,
          b = z - s * d * side - c * along
        if (!city.allowed(a, b) || buildings.grid.at(a, b).some((o) => inside(o.rings, a, b)))
          continue
        const pos = { x: a, y: floor(a, b), z: b }
        if (
          Math.abs(pos.y - y) > 1.3 ||
          lines.some((l) => shuttleContact(pos, 0.65, l.bus)) ||
          city.cars.some((v) => shuttleContact(pos, 0.8, v.mesh)) ||
          city.people.some(
            (p) =>
              p.root.visible && Math.hypot(a - p.root.position.x, b - p.root.position.z) < 1.35,
          )
        )
          continue
        if (city.offRoad(a, b, 0.44)) return [a, b]
        fallback ??= [a, b]
      }
  }
  return fallback
}
