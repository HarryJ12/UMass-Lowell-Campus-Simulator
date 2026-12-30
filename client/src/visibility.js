import { yieldIfBusy } from './startup.js'
import * as T from 'three'

// Keep source geometry and engine-computed normals intact. Only change which
// triangles of the large, static, world-space batches are submitted each frame.
async function partition(mesh) {
  const geo = mesh.geometry,
    pos = geo.attributes.position,
    idx = geo.index?.array
  const count = idx?.length || pos.count
  const bins = new Map()
  for (let k = 0; k < count; k += 3) {
    if (k % 98304 === 0) await yieldIfBusy()
    const a = idx ? idx[k] : k,
      b = idx ? idx[k + 1] : k + 1,
      c = idx ? idx[k + 2] : k + 2
    const key = Math.floor(pos.getX(a) / 153) * 4096 + Math.floor(pos.getZ(a) / 153)
    let cell = bins.get(key)
    if (!cell) {
      cell = { list: [], box: new T.Box3(), active: false }
      bins.set(key, cell)
    }
    cell.list.push(a, b, c)
  }
  // The culling frustum is in world space, while large props (including
  // the grill trailer) are authored around a translated, rotated origin.
  // A single compact batch is already covered by Three's bounding sphere.
  if (bins.size === 1) return () => {}
  mesh.updateWorldMatrix(true, false)
  const v = new T.Vector3()
  const bounds = new T.Box3()
  for (const cell of bins.values()) {
    await yieldIfBusy()
    cell.list = new Uint32Array(cell.list)
    for (const i of cell.list) cell.box.expandByPoint(v.fromBufferAttribute(pos, i))
    bounds.union(cell.box)
    cell.box.applyMatrix4(mesh.matrixWorld).expandByScalar(2)
  }
  // Reuse bounds computed for culling instead of scanning the complete
  // geometry again during the first render.
  geo.boundingBox = bounds
  geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  const cells = Array.from(bins.values())
  const index = new T.BufferAttribute(new Uint32Array(count), 1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(index)
  geo.setDrawRange(0, 0)
  return (frustum) => {
    let changed = false
    for (const cell of cells) {
      const show = frustum.intersectsBox(cell.box)
      if (show !== cell.active) {
        changed = true
        cell.active = show
      }
    }
    if (!changed) return
    let n = 0
    for (const cell of cells)
      if (cell.active) {
        index.array.set(cell.list, n)
        n += cell.list.length
      }
    geo.setDrawRange(0, n)
    index.clearUpdateRanges()
    if (n) {
      index.addUpdateRange(0, n)
      index.needsUpdate = true
    }
  }
}

function cluster(mesh) {
  const source = mesh.instanceMatrix.array.slice(),
    cells = new Map(),
    v = new T.Vector3()
  mesh.geometry.computeBoundingSphere()
  const radius = mesh.geometry.boundingSphere.radius
  for (let i = 0; i < source.length; i += 16) {
    v.fromArray(source, i + 12)
    const key = Math.floor(v.x / 70) * 4096 + Math.floor(v.z / 70)
    let cell = cells.get(key)
    if (!cell) {
      cell = { list: [], box: new T.Box3(), active: false }
      cells.set(key, cell)
    }
    cell.list.push(i)
    cell.box.expandByPoint(v)
  }
  for (const cell of cells.values())
    cell.box.expandByScalar(radius + mesh.geometry.boundingSphere.center.length() + 1)
  const groups = Array.from(cells.values())
  const proxy = mesh.userData.proxy
  const levels = proxy ? [mesh, proxy] : [mesh]
  for (const level of levels) {
    level.instanceMatrix.setUsage(T.DynamicDrawUsage)
    level.frustumCulled = false
    level.count = 0
  }
  return (frustum, eye) => {
    let changed = false
    for (const cell of groups) {
      let level = -1
      if (frustum.intersectsBox(cell.box)) {
        level = 0
        if (proxy) {
          const distance = cell.box.distanceToPoint(eye)
          // Hysteresis keeps whole rows from flickering between models.
          if (distance > 520) level = -1
          else if (distance > (cell.level === 0 ? 78 : 66)) level = 1
        }
      }
      if (level !== cell.level) {
        changed = true
        cell.level = level
      }
    }
    if (!changed) return
    for (const level of levels) level.count = 0
    for (const cell of groups)
      if (cell.level >= 0) {
        const dst = levels[cell.level]
        for (const i of cell.list) {
          let n = dst.count++ * 16
          for (let j = 0; j < 16; j++) dst.instanceMatrix.array[n++] = source[i + j]
        }
      }
    for (const level of levels) {
      level.visible = level.count > 0
      level.instanceMatrix.clearUpdateRanges()
      if (level.count) {
        level.instanceMatrix.addUpdateRange(0, level.count * 16)
        level.instanceMatrix.needsUpdate = true
      }
    }
  }
}

export async function visibility(scene, land) {
  const jobs = []
  for (const mesh of [...scene.children, ...land.children]) {
    if (!mesh.isMesh) continue
    await yieldIfBusy()
    if (mesh.isInstancedMesh && (mesh.count >= 60 || mesh.userData.proxy) && !mesh.instanceColor)
      jobs.push(cluster(mesh))
    else if (
      !mesh.isInstancedMesh &&
      (mesh.geometry.attributes.position.count > 40000 || mesh.geometry.index?.count > 120000)
    )
      jobs.push(await partition(mesh))
  }
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    previous = new T.Matrix4().makeScale(0, 0, 0)
  return (camera) => {
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    // Static batches only depend on the view. Skip all cell tests when stationary.
    if (previous.equals(matrix)) return
    previous.copy(matrix)
    frustum.setFromProjectionMatrix(matrix)
    for (const update of jobs) update(frustum, camera.position)
  }
}
