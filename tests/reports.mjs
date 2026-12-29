import assert from 'node:assert/strict'
import { database } from '../server/local.mjs'
import { reports } from '../server/reports.mjs'

const db = await database(':memory:')
const url = 'http://localhost/api/bugs'
const env = { BUG_REPORT_TO: 'test@example.com', BREVO_API_KEY: 'fake', CRON_SECRET: 'test-secret' }
const post = (message, ip = 'local', site = 'same-origin') =>
  new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-vercel-forwarded-for': ip,
      'sec-fetch-site': site,
    },
    body: JSON.stringify({ message, to: 'other@example.com' }),
  })
const retry = () => new Request(url, { headers: { authorization: 'Bearer test-secret' } })
const sent = []
const transport = async (endpoint, options) => {
  assert.equal(endpoint, 'https://api.brevo.com/v3/smtp/email')
  sent.push(JSON.parse(options.body))
  return Response.json({ messageId: 'accepted' }, { status: 201 })
}
try {
  assert.equal((await reports(post('  '), db, env, transport)).status, 400)
  assert.equal((await reports(post('x'.repeat(1001)), db, env, transport)).status, 400)
  assert.equal(
    (await reports(post('hey', 'outside', 'cross-site'), db, env, transport)).status,
    403,
  )
  assert.equal((await reports(new Request(url), db, env, transport)).status, 401)
  assert.equal(
    (await reports(post('Problem on the bridge'), db, { CRON_SECRET: env.CRON_SECRET }, transport))
      .status,
    202,
  )
  assert.equal((await reports(post('repeat'), db, env, transport)).status, 429)
  assert.equal(
    (
      await reports(
        post('retry this', 'second'),
        db,
        env,
        async () => new Response(null, { status: 401 }),
      )
    ).status,
    202,
  )
  assert.equal((await reports(retry(), db, env, transport)).status, 204)
  assert.equal(sent.length, 0)
  assert.equal((await reports(post('  Jump & land  ', 'third'), db, env, transport)).status, 200)
  assert.deepEqual(sent[0].to, [{ email: env.BUG_REPORT_TO }])
  assert(sent[0].textContent.endsWith('Jump & land'))
  await db.execute('UPDATE bug_reports SET created=created-120000')
  assert.equal((await reports(retry(), db, env, transport)).status, 200)
  assert(sent[1].textContent.includes('Problem on the bridge'))
  assert(sent[1].textContent.includes('retry this'))
  assert.equal((await reports(retry(), db, env, transport)).status, 204)
  assert.equal(sent.length, 2)
  assert.equal(
    (await db.execute('SELECT * FROM bug_reports WHERE message IS NOT NULL')).rows.length,
    0,
  )
  console.log('Reports passed validation, fixed recipient, rate limit, queue, delivery and cleanup')
} finally {
  db.close()
}
