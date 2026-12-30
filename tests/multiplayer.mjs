import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  headless: true,
})
const errors = [],
  url = process.argv[2] || 'http://127.0.0.1:5132/'
try {
  const pages = []
  for (let i = 0; i < 2; i++) {
    const p = await browser.newPage()
    pages.push(p)
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route(url, async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(/<script type="module".*?<\/script>/g, ''),
      })
    })
    await p.goto(url, {waitUntil: 'domcontentloaded', timeout: 45000})
    await p.evaluate(async (i) => {
      const T = await import('three')
      const { arrive, multiplayer } = await import('/src/online.js')
      const { createPlayer } = await import('/src/player.js')
      const { sports, pitches } = await import('/src/football.js')
      const prefs = {
        gender: 'man',
        outfit: 'hoodie',
        coat: i ? '#ff7777' : '#146af0',
        hair: '#432d28',
        skin: '#c67d53',
        hat: true,
      }
      const scene = (window.scene = new T.Scene())
      const pl = (window.pl = createPlayer({
        camera: new T.PerspectiveCamera(),
        dom: document.getElementById('view'),
        heightAt: () => 0,
        buildings: { grid: { at: () => [] } },
      }))
      pl.dress(prefs)
      Object.assign(pl.state, { running: true, allowed: () => true })
      const f = pitches[0][0]
      window.f = f
      pl.go(...f.at(-4, i ? 4 : 0))
      arrive()
      const game = sports(scene, () => 0, pl)
      const room = (window.room = multiplayer(scene, pl, prefs, game))
      window.peer = () => scene.getObjectByName('Online player')
      window.timer = setInterval(() => {
        pl.update(1 / 60)
        game.step()
        room.frame(1 / 60)
        if (Math.abs(peer()?.children[0].rotation.x) > 0.2) window.flipped = true
      }, 1000 / 60)
    }, i)
  }
  const [a, b] = pages
  for (const p of pages)
    await p.waitForFunction(
      () => document.getElementById('online').textContent === '2 online' && peer(),
    )
  for (const page of pages) assert.equal(await page.evaluate(() => peer().scale.y), 0.7)
  console.log('Both online, both have peer')
  // A single dropped snapshot should not destroy or respawn the other rider.
  await a.evaluate(() => {
    window.firstRider = peer()
  })
  const lost = a.waitForResponse((r) => r.url().endsWith('/api/play') && r.status() === 503)
  await a.route('**/api/play', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await lost
  await a.waitForResponse((r) => r.url().endsWith('/api/play') && r.ok())
  await a.waitForFunction(() => document.getElementById('online').textContent === '2 online')
  assert.equal(await a.evaluate(() => peer() === window.firstRider), true)
  console.log('Recovered from a dropped update with the same rider')
  await a.evaluate(() => {
    pl.setMode('Bike')
    pl.jump()
    pl.jump()
    for (let i = 0; i < 5; i++) pl.jump()
  })
  await b.waitForFunction(() => peer()?.children[0].children[0].children[0].visible)
  await a.evaluate(() => {
    pl.setMode('Walk')
    pl.setMode('Bike')
    pl.pos.y = 25
    pl.state.ground = false
    for (let i = 0; i < 10; i++) pl.jump()
  })
  await b.waitForFunction(() => window.flipped)
  console.log('Remote bike and flip verified')
  await a.evaluate(() => {
    pl.setMode('Walk')
    pl.go(...f.at(-4, 0))
    pl.look(Math.atan2(-Math.cos(f.angle), -Math.sin(f.angle)))
    pl.state.dy = -1
  })
  await b.waitForFunction(
    () => scene.children[0].position.distanceTo({ x: f.x, y: 0.21, z: f.z }) > 3,
  )
  console.log('Shared ball moves')
  await a.waitForFunction(
    () => document.getElementById('goalToast').textContent.includes('1 goal'),
    null,
    { timeout: 19000 },
  )
  console.log('Scored!')
  await b.evaluate(() => {
    clearInterval(timer)
    room.exit()
  })
  await a.waitForFunction(
    () => !peer() && document.getElementById('online').textContent === '1 online',
  )
  await a.evaluate(() => {
    clearInterval(timer)
    room.exit()
  })
  assert.deepEqual(errors, [])
  console.log('Clean departure')
} finally {
  console.log(errors.slice(0, 2))
  await browser.close()
}
