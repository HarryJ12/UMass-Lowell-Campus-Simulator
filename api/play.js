import { createClient } from '@libsql/client/web'
import { initialize } from '../server/database.mjs'
import { play } from '../server/play.mjs'

let connection
export default {
  async fetch(request) {
    const url = process.env.TURSO_DATABASE_URL
    const authToken = process.env.TURSO_AUTH_TOKEN
    const unavailable = () =>
      Response.json(
        { error: 'Multiplayer unavailable' },
        {
          status: 503,
          headers: { 'Cache-Control': 'no-store' },
        },
      )
    if (!url || !authToken) return unavailable()
    try {
      connection ??= initialize(createClient({ url, authToken }))
      return await play(request, await connection)
    } catch (error) {
      connection = undefined
      console.error('Campus sync failed', error.code ?? error.name)
      return unavailable()
    }
  },
}
