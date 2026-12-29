import { createHmac } from 'node:crypto'

function reply(status) {
  return Response.json(
    { saved: status === 200 || status === 202 },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}

async function deliver(db, reports, env, send) {
  const to = env.BUG_REPORT_TO
  if (!to || !env.BREVO_API_KEY || !reports.length) return false
  try {
    const response = await send('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': env.BREVO_API_KEY },
      signal: AbortSignal.timeout(5500),
      body: JSON.stringify({
        sender: { name: 'UMass Lowell Campus Simulator', email: env.BUG_REPORT_FROM || to },
        to: [{ email: to }],
        subject:
          reports.length === 1 ? 'Campus Simulator bug report' : 'Campus Simulator bug reports',
        textContent: reports
          .map(
            (r) =>
              'Player report #' +
              r.id +
              ' · ' +
              new Date(r.created).toISOString() +
              '\n\n' +
              r.message,
          )
          .join('\n\n----\n\n'),
      }),
    })
    if (!response.ok || !(await response.json()).messageId) {
      console.error('Report delivery deferred', response.status)
      return false
    }
    await db.execute({
      sql:
        'UPDATE bug_reports SET message=NULL WHERE id IN (' +
        reports.map(() => '?').join(',') +
        ')',
      args: reports.map((r) => r.id),
    })
    return true
  } catch {
    console.error('Report delivery deferred')
    return false
  }
}

export async function reports(req, db, env, send = fetch) {
  const now = Date.now()
  if (req.method === 'GET') {
    if (!env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + env.CRON_SECRET)
      return reply(401)
    // Skip fresh submissions, which may still be sending.
    const pending = await db.execute({
      sql: 'SELECT id,created,message FROM bug_reports WHERE message IS NOT NULL AND created < ? ORDER BY created LIMIT 100',
      args: [now - 60000],
    })
    if (!pending.rows.length) return new Response(null, { status: 204 })
    return reply((await deliver(db, pending.rows, env, send)) ? 200 : 503)
  }
  if (req.method !== 'POST') return reply(405)
  if (req.headers.get('sec-fetch-site') === 'cross-site') return reply(403)
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415)
  if (Number(req.headers.get('content-length')) > 6000) return reply(413)
  const data = await req.json().catch(() => null)
  if (typeof data?.message !== 'string' || !data.message.trim() || data.message.length > 1000)
    return reply(400)
  const message = data.message.trim()
  // Rate limit on the server without storing or emailing the player's IP.
  const ip =
    req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || 'local'
  const source = createHmac('sha256', env.CRON_SECRET || 'local')
    .update(ip)
    .digest('hex')
  const [, insert] = await db.batch(
    [
      {
        sql: 'DELETE FROM bug_reports WHERE created < ? AND message IS NULL',
        args: [now - 86400000],
      },
      {
        sql: `INSERT INTO bug_reports (created,source,message)
      SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM bug_reports WHERE source=? AND created>?)
      AND (SELECT count(*) FROM bug_reports WHERE source=? AND created>?) < 5
      AND (SELECT count(*) FROM bug_reports WHERE created>?) < 50
      RETURNING id,created,message`,
        args: [now, source, message, source, now - 30000, source, now - 3600000, now - 86400000],
      },
    ],
    'write',
  )
  if (!insert.rows.length) return reply(429)
  return reply((await deliver(db, insert.rows, env, send)) ? 200 : 202)
}
