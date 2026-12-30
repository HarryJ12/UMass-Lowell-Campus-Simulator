import { BufferAttribute } from 'three'
import { yieldIfBusy } from './startup.js'

// Area-weighted vertex normals for the large indexed terrain and shoreline.
// Keep the same triangle order and float rounding as computeVertexNormals,
// but give the browser a chance to draw between blocks of triangles.
export async function buildNormals(geometry) {
  const positions = geometry.attributes.position.array
  const indices = geometry.index.array
  const normals = new Float32Array(positions.length)
  function add(i, x, y, z) {
    normals[i] += x
    normals[i + 1] += y
    normals[i + 2] += z
  }
  for (let k = 0; k < indices.length; k += 3) {
    if (k % 98304 === 0) await yieldIfBusy()
    const a = 3 * indices[k],
      b = 3 * indices[k + 1],
      c = 3 * indices[k + 2]
    const ux = positions[c] - positions[b],
      uy = positions[c + 1] - positions[b + 1],
      uz = positions[c + 2] - positions[b + 2]
    const vx = positions[a] - positions[b],
      vy = positions[a + 1] - positions[b + 1],
      vz = positions[a + 2] - positions[b + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    add(a, x, y, z)
    add(b, x, y, z)
    add(c, x, y, z)
  }
  for (let i = 0; i < normals.length; i += 3) {
    if (i % 98304 === 0) await yieldIfBusy()
    const x = normals[i],
      y = normals[i + 1],
      z = normals[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    normals[i] *= scale
    normals[i + 1] *= scale
    normals[i + 2] *= scale
  }
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
}
