import * as T from 'three'
import { U } from './look.js'

// One local mirror plane, chosen from the nearest reach ahead of the lens.
// Project with the saved matrix so camera movement between updates does not drag the reflection.
export function mirror({ renderer, scene, camera, field, land }) {
  const uniforms = land.children[1].material.uniforms
  const view = new T.PerspectiveCamera(),
    direction = new T.Vector3(),
    up = new T.Vector3(),
    target = new T.Vector3()
  const lastEye = new T.Vector3(),
    lastDir = new T.Vector3()
  let buffer,
    stamp = -1,
    season,
    night,
    weather,
    cloud
  const lastSun = new T.Vector3()
  return function update(tier, force = false) {
    const active = uniforms.uMirrorStrength
    if (tier === 2 || tier === 4) {
      active.value = 0
      return
    }
    const pos = camera.position
    camera.getWorldDirection(direction)
    if (pos.y > 105 || direction.y > 0.35) {
      active.value = 0
      return
    }
    let plane
    search: for (let r = 3; r < 160; r += 6)
      for (const side of [0, -0.48, 0.48]) {
        const x = pos.x + (direction.x + direction.z * side) * r,
          z = pos.z + (direction.z - direction.x * side) * r
        if (
          x < field.x0 ||
          x > field.x0 + field.W ||
          z < field.z0 ||
          z > -field.z0 ||
          !field.wet(x, z)
        )
          continue
        plane = field.level(x, z)
        break search
      }
    if (plane === undefined || pos.y <= plane + 0.04) {
      active.value = 0
      return
    }
    // Surface waves stay live. Reuse the planar image until the lens moves
    // or the next update for drifting clouds, pedestrians and buses is due.
    const moved = lastEye.distanceToSquared(pos) > 0.0064 || lastDir.dot(direction) < 0.99999
    const interval = moved ? (tier === 0 ? 0.1 : 1 / 20) : 0.24
    const unchanged =
      season === U.uSeason.value &&
      night === U.uNight.value &&
      weather === U.uWeather.value &&
      cloud === U.uCloud.value &&
      lastSun.equals(U.uSunDir.value) &&
      Math.abs(plane - uniforms.uPlane.value) < 0.18
    if (
      !force &&
      unchanged &&
      active.value &&
      U.uTime.value - stamp < interval &&
      U.uTime.value >= stamp
    )
      return
    season = U.uSeason.value
    night = U.uNight.value
    weather = U.uWeather.value
    cloud = U.uCloud.value
    lastSun.copy(U.uSunDir.value)
    lastEye.copy(pos)
    lastDir.copy(direction)
    stamp = U.uTime.value
    const width = tier === 0 ? 384 : 640
    if (!buffer) buffer = new T.WebGLRenderTarget(width, (width * 9) / 16, { depthBuffer: true })
    buffer.setSize(width, (width * 9) / 16)
    view.copy(camera)
    view.clearViewOffset()
    view.position.y = 2 * plane - pos.y
    direction.y *= -1
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    up.y *= -1
    view.up.copy(up)
    target.copy(view.position).add(direction)
    view.lookAt(target)
    view.updateMatrixWorld()
    uniforms.uMirrorMatrix.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    uniforms.uPlane.value = plane
    const previous = renderer.getRenderTarget()
    try {
      land.visible = false
      U.uClip.value = plane - 0.04
      renderer.setRenderTarget(buffer)
      renderer.render(scene, view)
    } finally {
      renderer.setRenderTarget(previous)
      land.visible = true
      U.uClip.value = -9999
    }
    uniforms.uMirror.value = buffer.texture
    active.value = 1
  }
}
