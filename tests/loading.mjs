import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE })
try {
  for (const blocked of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    // Exercise the real loader while holding back the rest of the game.
    await page.route('**/*', async (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname === '/') {
        let body = fs
          .readFileSync('dist/index.html', 'utf8')
          .replace(/<script type="module" src="\.\/src\/main\.js[^"]*"><\/script>/, '')
        if (blocked) body = body.replace('muted autoplay', 'muted')
        return route.fulfill({ body, contentType: 'text/html' })
      }
      if (!fs.existsSync('dist' + pathname)) return route.abort()
      if (pathname.endsWith('.mp4')) {
        const video = fs.readFileSync('dist' + pathname)
        const range = route.request().headers.range?.match(/bytes=(\d+)-(\d*)/)
        if (range) {
          const start = Number(range[1])
          const end = Math.min(Number(range[2] || video.length - 1), video.length - 1)
          return route.fulfill({
            status: 206,
            contentType: 'video/mp4',
            headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + video.length },
            body: video.subarray(start, end + 1),
          })
        }
      }
      return route.fulfill({ path: 'dist' + pathname })
    })
    if (blocked)
      await page.addInitScript(() => {
        HTMLMediaElement.prototype.play = () =>
          Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
      })
    page.setDefaultTimeout(12000)
    await page.goto('http://fixture.test/', { waitUntil: 'domcontentloaded' })
    const video = page.locator('#campusLoop')
    if (blocked) {
      await page.waitForSelector('#loading.loopFallback')
      assert.equal(await video.evaluate((v) => getComputedStyle(v).opacity), '0')
      // Assert visible movement directly. Cached image requests may not
      // appear in the page's resource timing entries.
      const cover = page.locator('.loopCover')
      assert(await cover.isVisible())
      assert.match(
        await cover.evaluate((el) => getComputedStyle(el).backgroundImage),
        /campus-loop\.webp/,
      )
      const frame = () => page.screenshot({ clip: { x: 40, y: 140, width: 300, height: 400 } })
      let previous = await frame()
      let changes = 0
      for (let i = 0; i < 12 && changes < 3; i++) {
        await page.waitForTimeout(170)
        const next = await frame()
        if (!next.equals(previous)) changes++
        previous = next
      }
      assert.equal(changes, 3, 'Fallback must keep animating without a tap')
    } else {
      await page.waitForFunction(() => {
        const v = document.querySelector('#campusLoop')
        return (
          v.currentTime > 0.2 &&
          !v.paused &&
          v.clientWidth > 0 &&
          v.classList.contains('playing') &&
          getComputedStyle(v).opacity === '1'
        )
      })
      assert(
        await video.evaluate(
          (v) => v.currentSrc.includes('campus-portrait') && v.muted && v.playsInline && v.loop,
        ),
      )
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForFunction(() => {
        const v = document.querySelector('#campusLoop')
        return v.currentSrc.includes('campus-wide') && v.currentTime > 0.2 && !v.paused
      })
    }
    await page.evaluate(async () => (await import('./src/loadingVideo.js')).releaseVideo())
    assert(await video.evaluate((v) => v.hidden && v.paused && !v.querySelector('source')))
    assert.equal(await page.locator('#loading.loopFallback').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      blocked
        ? 'Blocked playback animated without a tap'
        : 'Portrait and landscape autoplay passed',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
