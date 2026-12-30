import { yieldIfBusy } from '../startup.js'
import { storefronts } from './shops.js'
import { grandstand } from '../athletics.js'
import ballLink from './ballLink.js'
import riverview from './riverview.js'
import { profiles } from './photoProfiles.js'
import { photoBuilding } from './photoBuilding.js'
import cumnock from './cumnock.js'
// landmarks/index.js: the registry of hand-built landmarks. One builder file per landmark, keyed here by the id of
// the map building it replaces (OSM "w<way id>" / "r<relation id>", or "s<n>" in the offline sample). The extruded
// building with that id is skipped (buildings.js), its footprint still blocks the player, and the builder's merged
// mesh stands in its place. See README.md in this folder for the workflow and the budget.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette, paint, solidMaterial } from '../look.js'
import { garage, ballpark, crossing } from './campus.js'
import fox from './fox.js'
import tong from './tong.js'
import lydon from './lydon.js'
import oleary from './oleary.js'
import tsongas from './tsongas.js'

export const LANDMARKS = {
  ...storefronts,
  ...Object.fromEntries(Object.keys(profiles).map((k) => [k, photoBuilding])),
  w214329880: grandstand,
  w214330671: grandstand,
  w107278769: ballLink,
  w371252439: riverview,
  w107092377: cumnock,
  w722761161: ballpark,
  w477047747: crossing,
  w722319990: crossing,
  w558548706: garage,
  w97905640: garage,
  w214327817: garage,
  w371252435: garage,
  w34088795: tsongas,
  w107095652: lydon,
  w558548711: tong,
  w722075198: oleary,
  r21916555: fox,
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['r21916555_' + (i + 1), fox])),
}

export async function buildLandmarks(records, heightAt) {
  const material = solidMaterial(true),
    group = new THREE.Group(),
    built = []
  for (const rec of records) {
    const build = LANDMARKS[rec.id]
    if (!build) continue
    await yieldIfBusy()
    try {
      const obj = build({
        THREE,
        building: rec,
        heightAt,
        palette,
        paint,
        mergeGeometries,
        material,
      })
      obj.name = `landmark:${rec.id}`
      group.add(obj)
      rec.roofMesh = obj
      rec.roofRings = rec.rings
      built.push(rec.id)
    } catch (e) {
      throw new Error('Could not render ' + rec.name + ': ' + e.message)
    }
  }
  let triangles = 0,
    drawCalls = 0
  group.traverse((o) => {
    if (o.isMesh) {
      drawCalls++
      const g = o.geometry
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3
    }
  })
  return { group, stats: { landmarks: built, drawCalls, triangles } }
}
