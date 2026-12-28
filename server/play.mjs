// libSQL batches are transactional. A retry of the same arrival does not add a visit.
const id = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s)
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const valid = (p, n) =>
  Array.isArray(p) && p.length === n && p.every((x) => Number.isFinite(x) && Math.abs(x) < 100000)
export async function play(req, db, now = Date.now()) {
  const bad = () => json({ error: 'Invalid update' }, 400)
  if (
    req.method !== 'POST' ||
    req.headers.get('sec-fetch-site') === 'cross-site' ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return bad()
  const size = Number(req.headers.get('content-length'))
  if (size > 1800) return bad()
  const raw = await req.text()
  if (raw.length > 1800) return bad()
  let input
  try {
    input = JSON.parse(raw)
  } catch {
    return bad()
  }
  if (!id(input?.token)) return bad()
  const { token, visit, pose, style, kick, leave } = input
  const sql = (sql, ...args) => ({ sql, args })
  if (id(visit)) {
    await db.batch([
      sql(
        "INSERT INTO visits(site,visits,browsers) SELECT 'campus',1,NOT EXISTS(SELECT 1 FROM visitors WHERE id=?) WHERE NOT EXISTS(SELECT 1 FROM visitors WHERE id=? AND last=?) ON CONFLICT(site) DO UPDATE SET visits=visits+1,browsers=browsers+excluded.browsers",
        visit,
        visit,
        token,
      ),
      sql('INSERT OR REPLACE INTO visitors VALUES(?,?,?)', visit, token, now),
      sql('DELETE FROM riders WHERE seen<?', now - 10000),
    ])
    return json({ ok: true })
  }
  // Publish an unrelated opaque handle. Other players cannot overwrite this session.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  const key = Array.from(new Uint8Array(digest).slice(0, 12), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  if (leave) {
    await db.execute(sql('DELETE FROM riders WHERE id=?', key))
    return json({ ok: true })
  }
  if (
    !valid(pose, 15) ||
    !Array.isArray(style) ||
    style.length !== 6 ||
    !style.every((s) => typeof s === 'string' && /^[#a-zA-Z0-9 -]{1,22}$/.test(s))
  )
    return bad()
  const queries = [
    sql('INSERT OR REPLACE INTO riders VALUES (?,?,?)', key, now, JSON.stringify([pose, style])),
    sql(
      'SELECT id,pose FROM riders WHERE seen>? AND id<>? ORDER BY seen DESC LIMIT 64',
      now - 6500,
      key,
    ),
    sql('SELECT count(*) AS n FROM riders WHERE seen>?', now - 6500),
  ]
  if (kick) {
    if (
      !valid(kick, 6) ||
      ![0, 1, 2].includes(kick[0]) ||
      Math.abs(kick[1]) > 102 ||
      Math.abs(kick[2]) > 65 ||
      Math.hypot(kick[3], kick[4]) > 14.01 ||
      kick[5] < 0 ||
      kick[5] > 2.16
    )
      return bad()
    queries.push(
      sql(
        'INSERT INTO balls VALUES (?,?,?) ON CONFLICT(pitch) DO UPDATE SET kick=excluded.kick,stamp=excluded.stamp WHERE balls.stamp < excluded.stamp-120',
        kick[0],
        JSON.stringify([key, kick]),
        now,
      ),
    )
  }
  if (Math.random() < 0.025) queries.push(sql('DELETE FROM riders WHERE seen<?', now - 10000))
  queries.push(sql('SELECT kick,stamp FROM balls WHERE stamp>?', now - 20000))
  const out = await db.batch(queries)
  return json({
    now,
    key,
    online: out[2].rows[0].n,
    peers: out[1].rows.map((r) => [r.id, ...JSON.parse(r.pose)]),
    balls: out.at(-1).rows.map((r) => [r.stamp, ...JSON.parse(r.kick)]),
  })
}
