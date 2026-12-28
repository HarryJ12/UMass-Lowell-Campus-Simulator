import { versionAssets } from './version-assets.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const read = (file) => fs.readFileSync(file, 'utf8')
import { extendCampus, platforms } from '../dist/src/riverview.js'
const data = JSON.parse(read('dist/data/lowell.json'))
assert.equal(data.buildings.length, 6481)
assert.equal(data.paths.length, 4678)
extendCampus(data)
const plans = JSON.parse(read('dist/data/entrances.json'))
assert.equal(Object.keys(plans).length, data.buildings.length)
for (const b of data.buildings) {
  const rows = plans[b.id],
    edges = new Map()
  assert(Array.isArray(rows), b.id)
  for (const [edge, t, width, count, clear] of rows) {
    assert(Number.isInteger(edge) && edge >= 0 && edge * 2 < b.rings[0].length, b.id)
    assert(t > 0 && t < 1 && width > 0 && clear > 0 && Number.isInteger(count) && count >= 0, b.id)
    edges.set(edge, (edges.get(edge) || 0) + 1)
    assert(edges.get(edge) <= 2, 'Exceeded facade shader slots on ' + b.id)
  }
}
const routes = JSON.parse(read('dist/data/routes.json'))
const edges = new Set()
for (const { k, p } of data.paths) {
  if (k !== 'road') continue
  for (let i = 2; i < p.length; i += 2) {
    const a = p.slice(i - 2, i).join(),
      b = p.slice(i, i + 2).join()
    edges.add(a + '|' + b)
    edges.add(b + '|' + a)
  }
}
assert.equal(routes.length, 3)
const blue = routes.find((l) => l.name === 'Blue')
assert.deepEqual(
  blue.stations.map((s) => s.station),
  ['North', 'South', 'Broadway / Riverview'],
)
assert(!routes.some((l) => l.stations.some((s) => /cumnock|comnock|lydon/i.test(s.station))))
assert(blue.path.slice(0, blue.stations[1].index).some(([x, z]) => x === -429.6 && z === -353.6))
for (const l of routes) {
  assert(l.stations.length >= 2)
  assert(l.stations.every((s) => l.path[s.index]))
  assert(l.stations.every((s, i) => !i || s.index > l.stations[i - 1].index))
  for (let i = 0; i < l.path.length; i++)
    assert(edges.has(l.path[i] + '|' + l.path[(i + 1) % l.path.length]), l.name + ' edge ' + i)
}
const registry = read('dist/src/landmarks/index.js')
for (const id of ['w107092377', 'w34088795', 'w107095652', 'w722075198', 'r21916555']) {
  assert(data.buildings.find((b) => b.id === id))
  assert(registry.includes(id))
}
assert.equal(data.buildings.filter((b) => b.id.startsWith('r21916555')).length, 8)
// Riverview Suites added, two superseded Olney outbuildings removed.
assert.equal(data.buildings.length, 6480)
for (const line of routes)
  for (const s of line.stations) {
    const stop = platforms[s.station]
    if (!stop) continue
    assert.deepEqual(s.platform, stop.platform)
    assert.deepEqual(line.path[s.index], stop.lane)
  }
const html = read('dist/index.html'),
  ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
assert(html === versionAssets(html), 'Stale browser asset versions. Run npm run build.')
const imports = JSON.parse(html.match(/<script type="importmap">(.+)<\/script>/)[1]).imports
const checked = new Set()
function check(f) {
  if (checked.has(f)) return
  checked.add(f)
  const src = read(f)
  if (f.includes('/vendor/')) return
  for (const [, id] of src.matchAll(/\$\('([^']+)'\)/g)) assert(ids.has(id), id)
  for (const [, file] of src.matchAll(/from\s*['"]([^'"]+)['"]/g)) {
    check(imports[file] ? path.join('dist', imports[file]) : path.join(path.dirname(f), file))
  }
}
check('dist/src/main.js')
check('dist/src/groundWorker.js')
console.log(
  'Validated all route edges, landmark IDs, DOM bindings and ' + checked.size + ' modules.',
)
const survey = JSON.parse(read('dist/data/survey.json'))
const keys = new Set(data.buildings.map((b) => b.id))
const codes = JSON.parse(read('dist/data/directory.json'))
for (const id of Object.keys(codes)) assert(keys.has(id), id)
for (const [id, [height, covered, total]] of Object.entries(survey.roofs)) {
  assert(keys.has(id) && height > 0 && height < 100 && covered <= total, id)
}
for (const [id, parts] of Object.entries(survey.upper)) {
  assert(
    keys.has(id) &&
      parts.every(([ring, h]) => ring.length === 4 && h > 0 && ring.flat().every(Number.isFinite)),
  )
}
assert.equal(fs.statSync('dist/data/relief.bin').size, 481 * 481 * 4)
assert(survey.trees.every(([x, z, h]) => Math.abs(x) <= 1432.9 && Math.abs(z) <= 1382.2 && h > 0))
assert.equal(Object.keys(JSON.parse(read('tests/shots.json'))).length, 40)
console.log('Validated terrain, roof estimates, canopy, building directory and shot list.')
