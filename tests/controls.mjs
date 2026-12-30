import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  headless: true,
})
try {
  for (const [width, height, touch] of [
    [360, 740, true],
    [812, 375, true],
    [1200, 680, false],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch })
    p.setDefaultTimeout(3500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (route) => {
      const u = new URL(route.request().url())
      if (u.origin !== 'http://fixture.test') return route.abort()
      if (u.pathname === '/')
        return route.fulfill({
          body: fs
            .readFileSync('dist/index.html', 'utf8')
            .replace(/<script type="module".*?<\/script>/g, '')
            .replace('id="hud" hidden', 'id="hud"')
            .replace('id="loading"', 'id="loading" hidden'),
          contentType: 'text/html',
        })
      if (!fs.existsSync('dist' + u.pathname) || /\/(game|main)\.js/.test(u.pathname))
        return route.abort()
      return route.fulfill({ path: 'dist' + u.pathname })
    })
    await p.goto('http://fixture.test/')
    await p.evaluate(async () => {
      const { movementControls } = await import('/src/movementControls.js')
      const { createPlayer } = await import('/src/player.js')
      const T = await import('three')
      const pl = (window.pl = createPlayer({
        camera: new T.PerspectiveCamera(),
        dom: document.getElementById('view'),
        heightAt: () => 0,
        buildings: { grid: { at: () => [] } },
      }))
      pl.dress({ coat: '#1664d9', hair: '#432d28', skin: '#c67d53', hat: true })
      pl.go(-550, -500)
      Object.assign(pl.state, { running: true, allowed: () => true })
      movementControls(
        pl,
        (m) => pl.setMode(m),
        () => {},
      )
      window.step = (n) => {
        while (n-- > 0) pl.update(1 / 60)
      }
    })
    await p.evaluate(() => {
      document.querySelector('#hudTime').textContent = '10:15 AM'
      document.querySelector('#hudDate').textContent = 'Sun, Dec 27, 2026'
      document.querySelector('#online').textContent = '2 online'
    })
    await p.screenshot({ path: 'test-results/hud' + width + '.png' })
    const modes = () =>
      p.locator('[data-mode]:visible').evaluateAll((a) => a.map((e) => e.dataset.mode))
    const box = (id) => p.locator('#' + id).boundingBox()
    const tap = (id) => p.locator(id)[touch ? 'tap' : 'click']()
    assert.deepEqual(await modes(), ['Bike', 'Scooter', 'Jetpack'])
    const controls = await box('modes'),
      pause = await box('pause'),
      map = await box('radar')
    console.log(width, controls, pause, map)
    assert(map.x > width / 2 && map.y < 40)
    assert.equal(await p.locator('#lowellClock').isVisible(), true)
    assert(controls.y > height / 2)
    if (touch) {
      const stick = await box('stick')
      assert(
        controls.x > stick.x + stick.width && Math.abs(pause.x + pause.width / 2 - width / 2) < 5,
      )
    } else assert(Math.abs(controls.x + controls.width / 2 - width / 2) < 5)
    await p.locator('#modes').screenshot({ path: 'test-results/newControls' + width + '.png' })
    await tap('[data-mode=Bike]')
    assert.deepEqual(await modes(), ['Walk'])
    await tap('#jump')
    await p.evaluate(() => step(4))
    await tap('#jump')
    assert.equal(await p.evaluate(() => pl.state.trick), 'Tabletop')
    await p.evaluate(() => step(22))
    assert.equal(await p.locator('#trickName').textContent(), 'Tabletop')
    assert.equal(await p.locator('#trickCount').textContent(), '×1')
    assert.equal(await p.locator('#mega').count(), 0)
    await p.mouse.move(1, 1)
    await p.evaluate(async () => {
      await Promise.all(document.getAnimations().map((a) => a.finished))
    })
    assert.equal(
      await p.locator('#jump').evaluate((el) => getComputedStyle(el).backgroundColor),
      await p.locator('[data-mode=Walk]').evaluate((el) => getComputedStyle(el).backgroundColor),
    )
    if (!touch) {
      assert.equal((await box('jump')).width, 82)
      assert.equal(pause.x + pause.width / 2, width / 2)
      const bars = await p.locator('#pause svg path').boundingBox()
      assert.equal(bars.x + bars.width / 2, width / 2)
      assert.equal(bars.y + bars.height / 2, pause.y + pause.height / 2)
      await p.evaluate(() => {
        step(160)
        pl.pos.y = 52
        step(1)
        for (let i = 0; i < 25; i++) {
          pl.jump()
          step(21)
        }
      })
      assert.equal(await p.locator('#trickCount').textContent(), '×25')
      await p.evaluate(async () => {
        await Promise.all(document.getAnimations().map((a) => a.finished))
      })
      await p.screenshot({
        path: 'test-results/macCombo.png',
        clip: { x: width / 2 - 180, y: 0, width: 360, height: 170 },
      })
      await p.evaluate(() => step(160))
      assert(await p.evaluate(() => pl.state.ground && !pl.state.tumble))
      await p.locator('#trickToast').waitFor({ state: 'hidden' })
    }
    await p.evaluate(() => {
      document.getElementById('shuttleRoute').textContent = 'South to Broadway / Riverview'
      for (const id of ['shuttleRoute', 'exitNow']) document.getElementById(id).hidden = false
    })
    const route = await box('shuttleRoute'),
      exit = await box('exitNow')
    assert.equal((await box('pause')).x, pause.x)
    const clock = await box('lowellClock')
    assert.equal(route.x, clock.x)
    assert.equal(route.width, clock.width)
    assert(route.y > clock.y + clock.height && route.y < clock.y + clock.height + 12)
    assert(await p.locator('#shuttleRoute').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    assert(route.x + route.width <= map.x || route.y >= map.y + map.height)
    assert(
      exit.y > height * 0.7 &&
        exit.y + exit.height <= height &&
        exit.x + exit.width / 2 === width / 2,
    )
    await p.evaluate(() => {
      for (const id of ['shuttleRoute', 'exitNow']) document.getElementById(id).hidden = true
    })
    if (!touch) {
      await p.evaluate(() => {
        step(160)
        for (let i = 0; i < 6000 && pl.state.combo < 125; i++) {
          if (i % 10 === 0) pl.jump()
          step(1)
        }
      })
      assert.equal(await p.locator('#trickCount').textContent(), '×125')
      assert(await p.locator('#trickToast').isVisible())
      await p.evaluate(async () => {
        await Promise.all(document.getAnimations().map((a) => a.finished))
      })
      await p.screenshot({
        path: 'test-results/longCombo.png',
        clip: { x: width / 2 - 180, y: 0, width: 360, height: 170 },
      })
      await p.evaluate(() => step(160))
      assert.equal(await box('trickToast'), null)
    }
    await p.evaluate(() => step(120))
    await tap('[data-mode=Walk]')
    await tap('[data-mode=Scooter]')
    await p.keyboard.press('Space')
    await p.evaluate(() => step(5))
    await p.keyboard.press('Space')
    await p.evaluate(() => step(22))
    assert.equal(await p.locator('#trickName').textContent(), 'Tailwhip')
    assert.equal(await p.locator('#trickCount').textContent(), '×1')
    await p.evaluate(() => step(120))
    await tap('[data-mode=Walk]')
    assert.equal(await box('trickToast'), null)
    await tap('[data-mode=Jetpack]')
    assert.deepEqual(await modes(), ['Walk'])
    assert.equal(await box('jump'), null)
    await p.evaluate(() => step(120))
    const down = await box('down')
    await p.mouse.move(down.x + down.width / 2, down.y + down.height / 2)
    await p.mouse.down()
    await p.evaluate(() => step(180))
    await p.mouse.up()
    assert.deepEqual(await modes(), ['Bike', 'Scooter', 'Jetpack'])
    if (touch) {
      const session = await p.context().newCDPSession(p)
      const point = async (sel, id) => {
        const { x, y, width, height } = await p.locator(sel).boundingBox()
        return { x: x + width / 2, y: y + height / 2, id }
      }
      const finger = await point('#stick', 1)
      const send = (type, ...touchPoints) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints })
      await send('touchStart', finger)
      finger.y -= 41
      await send('touchMove', finger)
      const press = async (sel) => {
        const button = await point(sel, 2)
        await send('touchStart', finger, button)
        await send('touchEnd', button)
        assert(await p.evaluate(() => pl.state.dy < -0.8))
      }
      await press('[data-mode=Bike]')
      assert.equal(await p.evaluate(() => pl.state.mode), 'Bike')
      await press('#jump')
      await p.evaluate(() => step(5))
      await press('#jump')
      await p.evaluate(() => step(22))
      assert.equal(await p.evaluate(() => pl.state.combo), 1)
      await p.evaluate(() => step(160))
      await press('[data-mode=Walk]')
      await press('[data-mode=Jetpack]')
      const up = await point('#up', 3)
      await send('touchStart', finger, up)
      assert.equal(await p.evaluate(() => pl.state.climb), 1)
      await send('touchEnd', up)
      await send('touchEnd')
      assert.deepEqual(await p.evaluate(() => [pl.state.dy, pl.state.climb]), [0, 0])
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
