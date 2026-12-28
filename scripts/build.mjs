import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { versionAssets } from './version-assets.mjs'

// Only generated files live in dist. Serve this directory, never the project root.
rmSync('dist', { recursive: true, force: true })
cpSync('client', 'dist', { recursive: true, filter: (path) => !path.endsWith('.DS_Store') })
let html = readFileSync('dist/index.html', 'utf8')
// Local games and preview builds should not count as production visits.
if (process.env.VERCEL_ENV === 'production') {
  cpSync('node_modules/@vercel/analytics/dist/index.mjs', 'dist/vendor/analytics.mjs')
  html = html.replace('</head>', `<script type="module">
  import { inject } from './vendor/analytics.mjs'
  inject({ mode: 'production' })
</script>
</head>`)
}
writeFileSync('dist/index.html', versionAssets(html))
