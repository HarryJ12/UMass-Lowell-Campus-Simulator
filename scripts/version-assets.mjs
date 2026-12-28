import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

// A query on the HTML or the entry module does not propagate to its imports.
// Map each resolved module URL to the same build, including nested landmarks.
export function versionAssets(html) {
  // Delta-code the two centimetre-precision terrain grids along each row.
  // Split low/high bytes so stretches of flat water compress to runs.
  const bytes = fs.readFileSync('dist/data/relief.bin')
  const packed = Buffer.alloc(bytes.length)
  for (let i = 0; i < bytes.length / 2; i++) {
    const d = bytes.readInt16LE(i * 2) - (i % 481 ? bytes.readInt16LE(i * 2 - 2) : 0)
    packed[i] = d
    packed[i + bytes.length / 2] = d >> 8
  }
  fs.writeFileSync('dist/data/relief-delta.bin', gzipSync(packed, { level: 9 }))
  const list = (dir) =>
    fs
      .readdirSync('dist/' + dir, { recursive: true })
      .filter((f) => fs.statSync('dist/' + dir + '/' + f).isFile())
      .sort()
      .map((f) => './' + dir + '/' + f)
  const modules = list('src').filter((f) => f.endsWith('.js'))
  const hash = createHash('sha256')
  for (const file of [
    ...modules,
    ...list('data'),
    './game.css',
    './typography.css',
    ...[500, 600, 700, 900].map((w) => './vendor/barlow-' + w + '.woff2'),
  ]) {
    hash
      .update(file)
      .update('\0')
      .update(fs.readFileSync('dist/' + file))
  }
  const suffix = '?v=' + hash.digest('hex').slice(0, 12)
  const imports = {
    three: './vendor/three.module.min.js',
    'three/addons/utils/BufferGeometryUtils.js': './vendor/BufferGeometryUtils.js',
  }
  for (const file of modules) imports[file] = file + suffix
  return html
    .replace(
      /<script type="importmap">.*?<\/script>/,
      '<script type="importmap">' + JSON.stringify({ imports }) + '</script>',
    )
    .replace(
      /(src="\.\/src\/main\.js|href="\.\/game\.css)(?:\?v=[0-9a-f]+)?"/g,
      '$1' + suffix + '"',
    )
}
