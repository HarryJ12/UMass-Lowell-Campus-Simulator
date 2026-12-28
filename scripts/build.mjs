import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { versionAssets } from './version-assets.mjs'

// Only generated files live in dist. Serve this directory, never the project root.
rmSync('dist', { recursive: true, force: true })
cpSync('client', 'dist', { recursive: true, filter: (path) => !path.endsWith('.DS_Store') })
const html = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', versionAssets(html))
