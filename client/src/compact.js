import { Int16BufferAttribute } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Use only on reusable local models. Respect colour, UV and hard normal seams.
// World-space positions retain full precision for contact and shadows.
export function compact(source) {
  const g = mergeVertices(source, 1e-5),
    norm = g.attributes.normal
  const packed = Int16Array.from(norm.array, (v) =>
    Math.round(32767 * Math.max(-1, Math.min(1, v))),
  )
  g.setAttribute('normal', new Int16BufferAttribute(packed, 3, true))
  return g
}
