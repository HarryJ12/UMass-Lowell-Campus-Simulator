import * as T from 'three'
import { U } from './look.js'

// A cached static map and a smaller, independently updated actor pass. Keep its projection on a fixed texel
// grid, independent of the main view and stable between travel updates.
export function sunShadows({
  scene,
  renderer,
  camera,
  field,
  buildings,
  landmarks,
  trees,
  player,
  city,
  lines,
}) {
  const casters = new Set([
    buildings.group,
    landmarks.group,
    trees.group,
    ...scene.children.filter((o) => o.userData.vehicle || o.userData.staticCaster),
  ])
  const sunCamera = new T.OrthographicCamera(-105, 105, 105, -105, 0.1, 520)
  const material = new T.MeshDepthMaterial({ side: T.DoubleSide })
  const anchor = new T.Vector3(1e6, 0, 0),
    center = new T.Vector3(),
    last = new T.Vector3()
  const right = new T.Vector3(),
    up = new T.Vector3()
  let map,
    quality,
    season,
    foliage,
    actorMap,
    stamp = -1
  const actors = new Set([
    player.rig,
    ...city.people.map((p) => p.root),
    ...city.cars.map((c) => c.mesh),
    ...lines.map((l) => l.bus),
  ])
  const actorCamera = new T.OrthographicCamera(-21, 21, 21, -21, 0.1, 120)
  function dynamic(p, sun, enabled) {
    if (!enabled) {
      U.uActorStep.value = 0
      return
    }
    const now = U.uTime.value
    if (U.uActorStep.value && now - stamp < 1 / 24 && now >= stamp) return
    stamp = now
    if (!actorMap)
      actorMap = new T.WebGLRenderTarget(768, 768, {
        depthTexture: new T.DepthTexture(768, 768, T.UnsignedIntType),
      })
    U.uActors.value = actorMap.depthTexture
    U.uActorStep.value = 1 / 768
    actorCamera.position.copy(p).addScaledVector(sun, 60)
    actorCamera.lookAt(p)
    actorCamera.updateMatrixWorld()
    U.uActorTransform.value.multiplyMatrices(
      actorCamera.projectionMatrix,
      actorCamera.matrixWorldInverse,
    )
    const hidden = [],
      previous = renderer.getRenderTarget(),
      override = scene.overrideMaterial
    try {
      for (const o of scene.children)
        if (o.visible && (!actors.has(o) || o.position.distanceToSquared(p) > 36 * 36)) {
          o.visible = false
          hidden.push(o)
        }
      scene.overrideMaterial = material
      renderer.setRenderTarget(actorMap)
      renderer.render(scene, actorCamera)
    } finally {
      renderer.setRenderTarget(previous)
      scene.overrideMaterial = override
      for (const o of hidden) o.visible = true
    }
  }
  return (tier) => {
    U.uEco.value = tier === 2 || tier === 4
    const sun = U.uSunDir.value,
      p = camera.position
    const altitude = p.y - field.heightAt(p.x, p.z)
    if (sun.y <= 0.005 || altitude > 155) {
      U.uShadowAmount.value = 0
      U.uActorStep.value = 0
      return
    }
    dynamic(p, sun, tier !== 2 && tier !== 4 && altitude < 23 && U.uCloud.value < 0.84)
    const size = tier === 2 || tier === 4 ? 1024 : tier === 3 ? 3072 : tier === 1 ? 2048 : 1536
    U.uShadowAmount.value =
      (1 - T.MathUtils.smoothstep(altitude, 80, 155)) * (1 - U.uCloud.value * 0.8)
    if (
      foliage === trees.group.userData.foliage &&
      season === U.uSeason.value &&
      quality === size &&
      anchor.distanceToSquared(p) < 34 ** 2 &&
      last.equals(sun)
    )
      return
    if (quality !== size) {
      map?.dispose()
      quality = size
      map = new T.WebGLRenderTarget(size, size, {
        depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType),
      })
      U.uDepth.value = map.depthTexture
      U.uStep.value = 1 / size
    }
    anchor.copy(p)
    last.copy(sun)
    season = U.uSeason.value
    foliage = trees.group.userData.foliage
    center.set(p.x, field.heightAt(p.x, p.z) + 9, p.z)
    right.set(sun.z, 0, -sun.x).normalize()
    up.crossVectors(sun, right)
    for (const axis of [right, up]) {
      const u = center.dot(axis),
        unit = 210 / size
      center.addScaledVector(axis, Math.round(u / unit) * unit - u)
    }
    sunCamera.position.copy(center).addScaledVector(sun, 260)
    sunCamera.lookAt(center)
    sunCamera.updateMatrixWorld()
    U.uShadowTransform.value.multiplyMatrices(
      sunCamera.projectionMatrix,
      sunCamera.matrixWorldInverse,
    )
    const cores = [],
      hidden = [],
      previous = renderer.getRenderTarget(),
      override = scene.overrideMaterial
    try {
      for (const o of scene.children)
        if (o.visible && !casters.has(o)) {
          o.visible = false
          hidden.push(o)
        }
      for (const tree of trees.group.children) {
        const core = tree.geometry.userData.shadowCore
        if (core && tree.visible) {
          cores.push([tree, tree.geometry])
          tree.geometry = core
        }
      }
      scene.overrideMaterial = material
      renderer.setRenderTarget(map)
      renderer.render(scene, sunCamera)
    } finally {
      renderer.setRenderTarget(previous)
      scene.overrideMaterial = override
      for (const o of hidden) o.visible = true
      for (const [tree, g] of cores) tree.geometry = g
    }
  }
}
