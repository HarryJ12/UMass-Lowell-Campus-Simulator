import { createClient } from '@libsql/client/web'
import { initialize } from '../server/database.mjs'
import { reports } from '../server/reports.mjs'

let connection
export default {
  async fetch(request) {
    const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken, CRON_SECRET } = process.env
    try {
      if (!url || !authToken || !CRON_SECRET) return new Response(null, { status: 503 })
      connection ??= initialize(createClient({ url, authToken }))
      return await reports(request, await connection, process.env)
    } catch {
      connection = undefined
      return new Response(null, { status: 503 })
    }
  },
}
