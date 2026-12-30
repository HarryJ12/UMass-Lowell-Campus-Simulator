import { reports } from './reports.mjs'
import { fileURLToPath } from 'node:url'
import { createClient } from '@libsql/client'
import { initialize } from './database.mjs'
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { play } from './play.mjs'
export function database(path) {
  return initialize(createClient({ url: 'file:' + path }))
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = await database('local.sqlite'),
    root = resolve('dist')
  createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      if (path === '/api/play' || path === '/api/bugs') {
        let body = ''
        for await (const part of req) {
          body += part
          if (body.length > (path === '/api/bugs' ? 6000 : 1800)) {
            res.writeHead(413).end()
            return
          }
        }
        const handle = path === '/api/play' ? play : (request, db) => reports(request, db, {})
        const r = await handle(
          new Request('http://localhost' + path, {
            method: req.method,
            headers: req.headers,
            body: body || null,
          }),
          db,
        )
        res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text())
        return
      }
      const file = resolve(root, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)))
      if (!file.startsWith(root + '/') || !existsSync(file) || !statSync(file).isFile()) {
        res.writeHead(404).end()
        return
      }
      res
        .writeHead(200, {
          'Content-Type':
            {
              '.html': 'text/html',
              '.mjs': 'text/javascript',
              '.js': 'text/javascript',
              '.css': 'text/css',
              '.svg': 'image/svg+xml',
              '.json': 'application/json',
              '.woff2': 'font/woff2',
              '.mp4': 'video/mp4',
              '.webp': 'image/webp',
              '.jpg': 'image/jpeg',
              '.png': 'image/png',
            }[extname(file)] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        })
        .end(readFileSync(file))
    } catch (e) {
      console.warn(e.message)
      res.writeHead(500).end()
    }
  }).listen(5132, '127.0.0.1')
}
