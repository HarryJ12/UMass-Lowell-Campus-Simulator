import { tricks, pose, rollDuration } from './stunts.js'
import { followRail } from './grinds.js'
// player.js: a simple character and a third-person camera.
//
// - WASD / arrows to walk (relative to where the camera looks), Shift to sprint, Space to jump. Click the canvas for
//   drag to turn the camera on a touchscreen or desktop.
// - Collision is 2D against building footprints (cheap, exact enough), plus terrain height from heightAt(), so the
//   player walks on the same surface the GPU draws.
// - The step phase advances by distance walked, not by time, so the feet never slide whatever the speed.
// - The camera sits over the shoulder at ~4.5 m and pulls in when a building or the ground is in the way (a short
//   march along the view ray against the same footprints), snapping in fast and easing back out.

import * as THREE from 'three'
import { roofHeight } from './roofs.js'
import { onCampus } from './campus.js'
import { characterScale, student, cycle, jetpack } from './rider.js'
import { inside, closest } from './geom.js'

const BIKE_SPEED = 13,
  SCOOTER_SPEED = 2 * BIKE_SPEED
const R = 0.35,
  WALK = 4.2,
  SPRINT = 9,
  STRIDE = 1.5,
  DIST = 4.5,
  EYE = 1.55 * characterScale

export function createPlayer({ camera, dom, heightAt, buildings, field }) {
  const pos = new THREE.Vector3(0, heightAt(0, 0), 0)
  const st = {
    yaw: 0,
    camYaw: 0,
    camPitch: -0.18,
    vy: 0,
    ground: true,
    phase: 0,
    camDist: DIST,
    sprint: false,
  }
  const keys = new Set()

  const rig = new THREE.Group()
  const pivotRig = new THREE.Group(),
    body = new THREE.Group()
  pivotRig.position.y = 0.91
  body.position.y = -0.91
  rig.scale.setScalar(characterScale)
  rig.add(pivotRig)
  pivotRig.add(body)
  const bike = cycle(true),
    scooter = cycle(false)
  const pack = jetpack()
  let model
  function dress(style) {
    if (model) {
      model.torso.remove(pack.root)
      body.remove(model.root)
      model.root.traverse((obj) => obj.geometry?.dispose())
    }
    model = student(style)
    model.torso.add(pack.root)
    body.add(model.root)
  }
  body.add(bike, scooter)
  st.mode = 'Walk'
  st.view = 0
  st.side = 1
  st.climb = 0
  st.dx = st.dy = 0
  st.running = false
  const turns = { Bike: 0, Scooter: 0 }
  const trickDuration = 0.35,
    safe = pos.clone()
  let queued = 0,
    elapsed = 0,
    launchY = 0,
    rollTime = 0,
    rollSpeed = 0,
    landingTime = 0
  // A combo spans multiple jumps. Only the first trick of each jump
  // can add lift, regardless of how high the running multiplier gets.
  let scoredThisJump = false,
    linkTime = 0
  st.combo = 0
  function endCombo() {
    linkTime = 0
    if (st.combo) {
      st.combo = 0
      st.onComboEnd?.()
    }
  }
  function resetAerial(landed = false) {
    if (landed && scoredThisJump) linkTime = 1.2
    else endCombo()
    queued = 0
    scoredThisJump = false
    st.trick = null
    st.grind = null
    st.metres = 0
    rollTime = 0
    st.tumble = 0
    landingTime = 0
    st.landing = 0
  }
  function beginTrick() {
    // Do not start another rotation if the wheels are about to touch down.
    if (
      scoredThisJump &&
      pos.y - surface(pos.x, pos.z, pos.y + 0.45) <
        Math.min(5.4 * trickDuration, 7 * trickDuration ** 2 - st.vy * trickDuration)
    ) {
      queued = 0
      return
    }
    const list = tricks[st.mode]
    st.trickIndex = turns[st.mode]++ % list.length
    st.trick = list[st.trickIndex][0]
    elapsed = 0
    // A double tap adds lift once. Chaining slows descent without
    // allowing a rider to climb indefinitely by tapping.
    if (!scoredThisJump) st.vy = Math.max(st.vy, 6.7)
  }
  function jump() {
    if (!st.running || st.bus || st.mode === 'Jetpack' || rollTime) return
    if (st.grind) {
      st.grind = null
      st.metres = 0
      scoredThisJump = false
      railCooldown = 0.34
    }
    if (st.ground) {
      launchY = pos.y
      st.vy = st.mode === 'Walk' ? 5.6 : 6.4
      st.ground = false
    } else if (tricks[st.mode]) {
      if (st.trick) queued++
      else beginTrick()
    }
  }
  function advanceTrick(dt) {
    if (!st.trick) return
    elapsed += dt
    if (elapsed + 1e-8 < trickDuration) return
    scoredThisJump = true
    st.combo++
    st.onTrick?.(st.trick, st.combo)
    st.trick = null
    if (queued) {
      queued--
      beginTrick()
    }
  }
  addEventListener('keydown', (e) => {
    if (!st.running || e.metaKey || e.ctrlKey || e.altKey) return
    keys.add(e.code)
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) jump()
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  // Capture only the pointer that started a drag on the canvas. HUD clicks
  // and ordinary mouse movement never change the camera.
  let drag = null
  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.pointerId)) return
    const id = drag.pointerId
    drag = null
    if (dom.hasPointerCapture(id)) dom.releasePointerCapture(id)
  }
  addEventListener('blur', () => {
    keys.clear()
    st.climb = 0
    endDrag()
  })
  dom.addEventListener('pointerdown', (e) => {
    if (!st.running || drag || (e.pointerType === 'mouse' && e.button !== 0)) return
    dom.setPointerCapture(e.pointerId)
    drag = e
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    dom.addEventListener(type, endDrag)
  dom.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return
    if (
      !st.running ||
      (e.pointerType === 'mouse' && !(e.buttons & 1)) ||
      !dom.hasPointerCapture(e.pointerId)
    )
      return endDrag(e)
    const sensitivity = 0.006 * (st.sense || 1)
    st.camYaw -= (e.clientX - drag.clientX) * sensitivity
    st.camPitch = Math.min(
      0.94,
      Math.max(-1.24, st.camPitch - (e.clientY - drag.clientY) * sensitivity),
    )
    drag = e
  })
  // ---- collision: push the circle out of nearby footprint edges (only below the roof)
  const near = (x, z) => {
    const s = new Set()
    for (const [a, b] of [
      [R, R],
      [-R, R],
      [R, -R],
      [-R, -R],
    ])
      for (const r of buildings.grid.at(x + a, z + b)) s.add(r)
    return s
  }
  function collide() {
    for (const b of near(pos.x, pos.z)) {
      if (
        (pos.y > b.base + 1.8 && pos.y >= roofHeight(b, pos.x, pos.z) - 0.44) ||
        pos.y + 1.8 < b.base - 2
      )
        continue
      let best = null
      for (const r of b.rings)
        for (let i = 0; i < r.length; i++) {
          const c = closest(pos.x, pos.z, ...r[i], ...r[(i + 1) % r.length])
          if (!best || c[2] < best[2]) best = c
        }
      if (!best) continue
      const d = Math.sqrt(best[2]),
        into = inside(b.rings, pos.x, pos.z)
      if (!into && d >= R) continue
      const nx = (pos.x - best[0]) / (d || 1),
        nz = (pos.z - best[1]) / (d || 1),
        s = into ? -1 : 1 // inside: out past the nearest edge
      pos.x = best[0] + nx * s * R
      pos.z = best[1] + nz * s * R
    }
  }
  function underVault(b, x, y, z) {
    if (b.overhead) return y >= b.overhead.bottom && inside(b.overhead.rings, x, z)
    if (!b.arcade || y < b.arcade.ceiling) return false
    const a = b.arcade,
      dx = x - a.x,
      dz = z - a.z,
      t = -dx * a.nx - dz * a.nz
    return t > 0 && t < a.len && Math.abs(dz * a.nx - dx * a.nz) < 5
  }
  const solid = (x, y, z) =>
    y < heightAt(x, z) + 0.25 ||
    [...buildings.grid.at(x, z)].some(
      (b) =>
        y > b.base - 3 &&
        (inside(b.rings, x, z) || underVault(b, x, y, z)) &&
        y < roofHeight(b, x, z) + 0.32,
    )

  const fwd = new THREE.Vector3(),
    right = new THREE.Vector3(),
    move = new THREE.Vector3()
  const velocity = new THREE.Vector3()
  let recovery = 0,
    braceTime = 0,
    railCooldown = 0
  let hover = 0,
    groundPitch = 0,
    takeoffTime = 0
  function setMode(mode) {
    if (st.mode === mode) return
    resetAerial()
    launchY = pos.y
    if (mode === 'Jetpack') {
      takeoffTime = 0
      groundPitch = st.camPitch
      st.camPitch = Math.min(-0.32, st.camPitch)
      hover = Math.max(pos.y + 4, heightAt(pos.x, pos.z) + 11)
      st.ground = false
      st.vy = 0
      st.contact = null
      recovery = braceTime = 0
    } else if (st.mode === 'Jetpack') {
      st.camPitch = groundPitch
      st.climb = 0
      st.vy = 0
      velocity.setScalar(0)
    }
    st.mode = mode
    st.onMode?.(mode)
  }
  function surface(x, z, ceiling = Infinity) {
    let y = heightAt(x, z)
    for (const b of buildings.grid.at(x, z)) {
      if (!inside(b.roofRings || b.rings, x, z) && !underVault(b, x, b.top, z)) continue
      const roof = roofHeight(b, x, z)
      if (roof <= ceiling) y = Math.max(y, roof)
    }
    return y
  }
  function airFloor(x, z) {
    const y = surface(x, z)
    return field?.wet?.(x, z) ? Math.max(y, field.level(x, z) + 3.8) : y
  }
  function fly(dt, x, z) {
    // Keep the same horizontal acceleration and terminal speed as a scooter.
    // Anticipate roofs ahead, then ease back to the requested cruising height.
    if (!onCampus(pos.x, pos.z)) {
      if (onCampus(x, pos.z)) {
        pos.x = x
        velocity.x = 0
      } else if (onCampus(pos.x, z)) {
        pos.z = z
        velocity.z = 0
      } else {
        pos.x = x
        pos.z = z
        velocity.setScalar(0)
      }
    }
    const lift = THREE.MathUtils.clamp(
      st.climb + Number(keys.has('KeyE') || keys.has('Space')) - Number(keys.has('KeyQ')),
      -1,
      1,
    )
    takeoffTime += dt
    const floor = airFloor(pos.x, pos.z),
      descending = lift < 0
    const landable =
      descending &&
      ((floor > heightAt(pos.x, pos.z) + 1 && floor === surface(pos.x, pos.z)) ||
        st.allowed(pos.x, pos.z))
    const clearance = descending && landable ? 0 : Math.min(1.8, takeoffTime * 10)
    if (lift !== 0) hover = THREE.MathUtils.clamp(pos.y + lift * 4, floor, 500)
    let target = Math.max(hover, floor + clearance)
    if (!descending && velocity.lengthSq() > 1)
      for (let i = 1; i <= 8; i++) {
        const t = i * 0.11
        const roof = airFloor(pos.x + velocity.x * t, pos.z + velocity.z * t) + 1.8
        target = Math.max(target, hover + (roof - hover) * (1 - t * t))
      }
    const y = pos.y
    pos.y = Math.max(
      floor,
      y + THREE.MathUtils.clamp((target - y) * (1 - Math.exp(-5 * dt)), -19 * dt, 22 * dt),
    )
    if (lift !== 0) hover = pos.y
    st.vy = dt ? (pos.y - y) / dt : 0
    st.ground = false
    if (descending && landable && pos.y <= floor + 0.12) {
      pos.y = floor
      st.ground = true
      setMode('Walk')
      return
    }
    pack.thrust(dt, velocity.length() / SCOOTER_SPEED, THREE.MathUtils.clamp(st.vy / 15, -1, 1))
  }
  function update(dt) {
    dt = Math.min(dt, 0.05)
    fwd.set(-Math.sin(st.camYaw), 0, -Math.cos(st.camYaw))
    right.set(-fwd.z, 0, fwd.x)
    move.set(0, 0, 0)
    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd)
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd)
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right)
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right)
    move.addScaledVector(right, st.dx).addScaledVector(fwd, -st.dy)
    st.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(st.dx, st.dy) > 0.83
    railCooldown = Math.max(0, railCooldown - dt)
    if (st.ground && linkTime > 0) {
      linkTime -= dt
      if (linkTime < 1e-8) endCombo()
    }
    recovery = Math.max(0, recovery - dt)
    braceTime = Math.max(0, braceTime - dt)
    const flying = st.mode === 'Jetpack',
      powered = flying || st.mode === 'Scooter'
    const speed =
      st.mode === 'Bike' ? BIKE_SPEED : powered ? SCOOTER_SPEED : st.sprint ? SPRINT : WALK
    if (st.bus) {
      move.set(0, 0, 0)
      velocity.setScalar(0)
    }
    const braking = !move.lengthSq()
    const response = st.mode === 'Walk' ? 19 : powered ? (braking ? 16 : 10) : braking ? 8 : 5
    move.normalize().multiplyScalar(speed * (1 - recovery))
    if (rollTime) {
      // Carry the approach speed across the shoulder, then blend into the
      // current input as the feet come under the body again.
      const t = 1 - rollTime / rollDuration
      const push = THREE.MathUtils.lerp(
        rollSpeed,
        Math.max(WALK, rollSpeed),
        THREE.MathUtils.smoothstep(t, 0, 0.22),
      )
      velocity
        .set(-Math.sin(st.yaw) * push, 0, -Math.cos(st.yaw) * push)
        .lerp(move, THREE.MathUtils.smoothstep(t, 0.63, 1))
    } else velocity.lerp(move, 1 - Math.exp(-response * dt))
    if (velocity.lengthSq() < 0.001) velocity.setScalar(0)
    move.copy(velocity)
    const x0 = pos.x,
      z0 = pos.z
    let turn = 0
    if (move.lengthSq() > 0) {
      move.multiplyScalar(dt)
      pos.add(move)
      const want = Math.atan2(-move.x, -move.z) // turn toward where it walks
      turn = Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw))
      st.yaw += turn * Math.min(1, dt * 12)
    }
    const riding = tricks[st.mode] && !st.bus
    const ridingRail = st.grind
    const rail =
      riding &&
      !railCooldown &&
      (ridingRail || (!st.ground && st.vy < (st.trick ? 0 : 5))) &&
      followRail(pos, velocity, ridingRail)
    if (ridingRail && !rail) {
      st.ground = false
      st.grind = null
      launchY = pos.y
      st.vy = 0
    }
    if (rail) {
      if (!ridingRail) {
        st.metres = 0
        st.combo++
        scoredThisJump = true
        st.trick = null
        queued = 0
        st.onTrick?.(st.mode === 'Bike' ? 'Double Peg' : 'Boardslide', st.combo)
      }
      st.metres += Math.hypot(pos.x - x0, pos.z - z0)
      st.onGrind?.(Math.floor(st.metres))
      st.grind = rail
      st.ground = true
      st.vy = 0
      st.contact = null
      linkTime = 1.2
      st.yaw = Math.atan2(-rail.dx, -rail.dz)
    } else if (st.bus) {
      st.contact = null
      recovery = braceTime = st.brace = 0
      pos.copy(st.bus.position)
      st.yaw = st.bus.rotation.y
    } else if (flying) {
      fly(dt, x0, z0)
    } else {
      let contact = null
      // At low frame rates a scooter can cross a whole fence in one
      // update. Resolve short steps against both posts and rail segments.
      const steps = Math.max(1, Math.ceil(Math.hypot(pos.x - x0, pos.z - z0) / 0.26))
      const dx = (pos.x - x0) / steps,
        dz = (pos.z - z0) / steps
      pos.x = x0
      pos.z = z0
      for (let i = 0; i < steps; i++) {
        const x = pos.x,
          z = pos.z
        pos.x += dx
        pos.z += dz
        if (pos.y > heightAt(pos.x, pos.z) + 1.85 && onCampus(pos.x, pos.z)) {
          // Stop at a higher wing or parapet without ejecting the rider
          // to the outside of a building with multiple roof levels.
          if (surface(pos.x, pos.z) > pos.y + 0.44) {
            pos.x = x
            pos.z = z
            velocity.setScalar(0)
            break
          }
          continue
        }
        contact = st.resolve?.(pos, velocity, st.mode) || contact
        buildings.obstacles?.slide(pos, velocity, x, z, st.mode)
        buildings.slideFence?.(pos, velocity, x, z)
        collide()
        // Never let a long frame carry the player across a narrow strip
        // of water, a shelter panel or the end of a fence.
        if (!st.allowed(pos.x, pos.z)) {
          if (st.allowed(pos.x, z)) {
            pos.z = z
            velocity.z = 0
          } else if (st.allowed(x, pos.z)) {
            pos.x = x
            velocity.x = 0
          } else {
            pos.x = x
            pos.z = z
            velocity.setScalar(0)
          }
        }
      }
      if (contact && !st.contact) {
        recovery = st.mode === 'Walk' ? 0.25 : 0.85
        if (!braceTime) braceTime = 0.4
        st.onContact?.(contact)
      }
      st.contact = contact
      const high = pos.y > heightAt(pos.x, pos.z) + 1.85 && onCampus(pos.x, pos.z)
      if (!high) buildings.stopAtDoor?.(pos)
      if (!high && !st.allowed(pos.x, pos.z)) {
        // Keep a glancing rider moving along a glass panel or a closed gate.
        // Never accumulate forward speed while pinned against a corner.
        const slideX = st.allowed(pos.x, z0),
          slideZ = st.allowed(x0, pos.z)
        if (slideX && (!slideZ || Math.abs(pos.x - x0) > Math.abs(pos.z - z0))) {
          pos.z = z0
          velocity.z = 0
        } else if (slideZ) {
          pos.x = x0
          velocity.x = 0
        } else {
          pos.x = x0
          pos.z = z0
          velocity.setScalar(0)
        }
      }
    }
    st.drop = st.gather = 0
    if (!flying && !st.bus && !rail) {
      const water = field?.openWater?.(pos.x, pos.z)
      const ground = water ? field.level(pos.x, pos.z) : heightAt(pos.x, pos.z)
      const g = !water && pos.y > ground + 1.8 ? surface(pos.x, pos.z, pos.y + 0.45) : ground
      if (st.ground && pos.y > g + 0.4) {
        launchY = pos.y
        st.ground = false
        rollTime = 0
      }
      st.vy -= 14 * dt
      if (st.trick) st.vy = Math.max(st.vy, -5.4)
      const flightTime = st.vy < 0 ? Math.min(dt, Math.max(0, (pos.y - g) / -st.vy)) : dt
      pos.y += st.vy * dt
      if (st.mode === 'Walk' && !st.ground && launchY - g > 1.3 && pos.y > g) {
        st.drop = THREE.MathUtils.smoothstep(-st.vy, 1.5, 6)
        // Gather the arms just before contact, even on a high-speed fall.
        st.gather =
          st.drop * (1 - THREE.MathUtils.smoothstep((pos.y - g) / Math.max(1, -st.vy), 0, 0.13))
      }
      advanceTrick(flightTime)
      if (water && pos.y <= g) {
        // Return to the last supported position, including rooftops.
        setMode('Walk')
        resetAerial()
        pos.copy(safe)
        velocity.setScalar(0)
        keys.clear()
        st.dx = st.dy = st.vy = 0
        st.ground = true
        st.contact = null
        st.onSplash?.()
      } else if (pos.y <= g || st.ground) {
        if (!st.ground) {
          const fell = launchY - g > 1.3
          resetAerial(true)
          if (tricks[st.mode]) landingTime = 0.26
          else if (fell) {
            rollTime = rollDuration
            rollSpeed = Math.min(SPRINT, velocity.length())
          }
        }
        pos.y = g
        st.vy = 0
        st.ground = true
        if (!water) safe.copy(pos)
      }
    }
    st.elevated = pos.y - heightAt(pos.x, pos.z) > 1.85
    landingTime = st.ground ? Math.max(0, landingTime - dt) : 0
    st.landing = landingTime ? Math.sin((Math.PI * landingTime) / 0.26) : 0
    rollTime = Math.max(0, rollTime - dt)
    st.tumble = rollTime ? 1 - rollTime / rollDuration : 0
    st.progress = st.trick ? elapsed / trickDuration : 0
    if (!st.trick) st.trickIndex = -1
    pose(st, pivotRig, bike, scooter)
    // step phase by distance: one full cycle per two strides
    const moved = Math.hypot(pos.x - x0, pos.z - z0)
    const localDistance = moved / characterScale
    st.phase =
      (st.phase + localDistance / (st.mode === 'Bike' ? 6.1 : STRIDE * (st.sprint ? 1.6 : 1) * 2)) %
      1
    rig.position.copy(pos)
    rig.rotation.y = st.yaw
    pack.root.visible = st.mode === 'Jetpack'
    bike.visible = st.mode === 'Bike'
    scooter.visible = st.mode === 'Scooter'
    const ride = bike.visible || scooter.visible
    if (ride) (bike.visible ? bike : scooter).roll(localDistance, st.phase)
    const wheelbase = 1.04 * characterScale,
      dx = wheelbase * 0.5 * Math.sin(st.yaw),
      dz = wheelbase * 0.5 * Math.cos(st.yaw)
    const slope = rail
      ? Math.atan(rail.slope)
      : ride && st.ground && !st.elevated
        ? Math.atan2(heightAt(pos.x - dx, pos.z - dz) - heightAt(pos.x + dx, pos.z + dz), wheelbase)
        : 0
    rig.rotation.order = 'YXZ'
    rig.rotation.z +=
      ((ride || flying ? THREE.MathUtils.clamp(turn, -0.29, 0.29) : 0) - rig.rotation.z) *
      (1 - Math.exp(-dt * 7))
    rig.rotation.x +=
      (THREE.MathUtils.clamp(slope, -0.6, 0.6) - rig.rotation.x) * (1 - Math.exp(-dt * 16))
    // Quick brace followed by a gradual release. A sustained contact
    // does not restart the pose each frame.
    const pulse = Math.min(1, (0.4 - braceTime + dt) / 0.1, braceTime / 0.3)
    st.brace = pulse * pulse * (3 - 2 * pulse)
    model.animate(
      st,
      flying ? velocity.length() / SCOOTER_SPEED : Math.min(1, moved / Math.max(0.0001, dt) / WALK),
      dt,
    )
    // camera: orbit the pivot, pull in when blocked
    // Soften the vertical stop without following the head around the roll.
    const settle = st.tumble ? 1 - THREE.MathUtils.smoothstep(st.tumble, 0, 0.4) : st.gather
    const dip = st.view === 2 ? 0 : 0.065 * Math.sin(Math.PI * st.tumble) ** 2 - 0.16 * settle
    const pivot = new THREE.Vector3(pos.x, pos.y + (st.bus ? 2.8 : EYE - dip), pos.z)
    const dir = new THREE.Vector3(
      Math.sin(st.camYaw) * Math.cos(st.camPitch),
      -Math.sin(st.camPitch),
      Math.cos(st.camYaw) * Math.cos(st.camPitch),
    )
    const want = st.bus
      ? 15
      : st.view === 1
        ? 8
        : st.view === 2
          ? 0
          : DIST * (st.mode !== 'Walk' ? 1.38 : st.sprint ? 1.12 : 1)
    if (want > 1 && !st.bus) pivot.addScaledVector(right, st.side * 0.28)
    let free = want
    for (let t = 0.3; t <= want; t += 0.25) {
      const p = pivot.clone().addScaledVector(dir, t)
      if (solid(p.x, p.y, p.z)) {
        free = Math.max(0.3, t - 0.3)
        break
      }
    }
    st.camDist = free < st.camDist ? free : st.camDist + (free - st.camDist) * Math.min(1, dt * 3)
    camera.position.copy(pivot).addScaledVector(dir, st.camDist)
    rig.visible = st.camDist > 1.2 // pressed against a wall: don't fill the screen with the back of the character
    if (st.bus) rig.visible = false
    if (want === 0) camera.lookAt(pivot.clone().sub(dir))
    else camera.lookAt(pivot)
    const fov = (camera.aspect < 1 ? 75 : 55) + (st.sprint && moved > 0 ? 4 : 0)
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 6)
      camera.updateProjectionMatrix()
    }
  }

  return {
    rig,
    pos,
    state: st,
    update,
    dress,
    jump,
    setMode,
    clear: () => {
      keys.clear()
      st.climb = 0
      endDrag()
      st.dx = st.dy = 0
    },
    go(x, z) {
      resetAerial()
      st.elevated = false
      st.contact = null
      recovery = braceTime = st.brace = 0
      velocity.setScalar(0)
      st.ground = true
      rig.rotation.x = rig.rotation.z = 0
      pos.set(x, heightAt(x, z), z)
      safe.copy(pos)
      st.vy = 0
    },
    look(yaw, pitch = st.camPitch) {
      st.camYaw = yaw
      st.camPitch = pitch
    },
  }
}
