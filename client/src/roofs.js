import { Vector3, Ray } from 'three'
import { Grid } from './geom.js'

// Index the upward-facing surfaces on first approach, using the actual
// geometry so a low wing remains distinct from a tower on the same lot.
const decks = new WeakMap()
function index(root) {
  const grid = new Grid(6)
  root.updateWorldMatrix(true, true)
  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    const {
      index,
      attributes: { position },
    } = mesh.geometry
    const vertex = (v, i) =>
      v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld)
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3()
    for (let i = 0; i < (index || position).count; i += 3) {
      vertex(a, i)
      vertex(b, i + 1)
      vertex(c, i + 2)
      const area = (b.z - a.z) * (c.x - a.x) - (c.z - a.z) * (b.x - a.x)
      if (Math.abs(area) < 0.008) continue
      grid.add(
        [a.clone(), b.clone(), c.clone()],
        Math.min(a.x, b.x, c.x),
        Math.min(a.z, b.z, c.z),
        Math.max(a.x, b.x, c.x),
        Math.max(a.z, b.z, c.z),
      )
    }
  })
  decks.set(root, grid)
  return grid
}
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0)),
  point = new Vector3()
export function roofHeight(b, x, z) {
  if (!b.roofMesh) return b.top
  const grid = decks.get(b.roofMesh) || index(b.roofMesh)
  ray.origin.set(x, b.top + 100, z)
  let y = -Infinity
  for (const [a, c, d] of grid.at(x, z)) {
    if (ray.intersectTriangle(a, c, d, false, point)) y = Math.max(y, point.y)
  }
  return y > b.base + 1.9 ? y : b.top
}
