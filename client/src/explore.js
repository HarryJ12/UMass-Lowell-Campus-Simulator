import * as T from 'three'
import { U } from './look.js'
import { airEffects, conditions, treeCover } from './particles.js'
const $ = (id) => document.getElementById(id)
// Meteorological seasons, using the Lowell calendar rather than the device's zone.
export function seasonFor(date) {
  const month = Number(date.slice(5, 7))
  return month === 12 || month <= 2 ? 3 : month <= 5 ? 2 : month <= 8 ? 1 : 0
}
// Fraction of all trees carrying foliage, including evergreens. Interpolate
// across month boundaries using Lowell's civil date (including leap days).
export function foliageFor(date) {
  const [year, month, day] = date.split('-').map(Number)
  const cover = [0.3, 0.35, 0.46, 0.6, 0.82, 0.96, 1, 1, 0.9, 0.74, 0.6, 0.35]
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return T.MathUtils.lerp(cover[month - 1], cover[month % 12], (day - 1) / days)
}
export function exploration({ scene, player, camera, field, renderer, draw, trees }, prefs, save) {
  const s = player.state
  let snap = false
  addEventListener('keydown', (e) => {
    if (s.running && !e.repeat && !e.ctrlKey && !e.metaKey && e.code === 'KeyP') snap = true
  })
  const air = airEffects(scene, field, prefs)
  const fog = U.uFog.value.clone()
  const season = $('season'),
    weather = $('weather'),
    wind = $('wind')
  let manualWeather = false
  s.heading = prefs.heading
  wind.value = U.uWind.value = prefs.wind ?? 1
  wind.oninput = () => {
    U.uWind.value = prefs.wind = Number(wind.value)
    save()
  }
  function setWeather(index) {
    const preset = conditions[index]
    weather.value = prefs.weather = index
    U.uCloud.value = preset.cloud
    U.uWeather.value = preset.mode
    U.uFog.value.copy(fog)
    U.uFog.value.x = preset.fog ?? fog.x
  }
  function setSeason(index, cover = [0.74, 1, 0.6, 0.35][index]) {
    trees?.setFoliage(cover)
    season.value = U.uSeason.value = prefs.season = index
    if (!manualWeather) setWeather(index === 3 ? 4 : 0)
    U.uTreeSnow.value = treeCover(index, conditions[prefs.weather])
  }
  season.oninput = () => setSeason(Number(season.value))
  weather.oninput = () => {
    manualWeather = true
    setWeather(Number(weather.value))
  }
  return {
    setDate(date) {
      manualWeather = false
      setSeason(seasonFor(date), foliageFor(date))
    },
    air(dt) {
      air(dt, camera)
    },
    capture() {
      if (!snap) return
      snap = false
      const size = renderer.getSize(new T.Vector2()),
        ratio = renderer.getPixelRatio()
      const limit = 3840,
        scale = Math.min(
          limit / size.x,
          limit / size.y,
          Math.sqrt((limit * limit * 9) / 16 / (size.x * size.y)),
        )
      const output = document.createElement('canvas')
      output.width = Math.floor(size.x * scale)
      output.height = Math.floor(size.y * scale)
      const ctx = output.getContext('2d'),
        aspect = camera.aspect,
        origin = camera.position.clone()
      try {
        renderer.setPixelRatio(1)
        for (let y = 0; y < output.height; y += 2160)
          for (let x = 0; x < output.width; x += 3840) {
            const w = Math.min(3840, output.width - x),
              h = Math.min(2160, output.height - y)
            renderer.setSize(w, h, false)
            camera.setViewOffset(output.width, output.height, x, y, w, h)
            draw()
            ctx.drawImage(renderer.domElement, x, y)
          }
        output.toBlob((blob) => {
          if (!blob) return
          const link = document.createElement('a')
          link.download = 'Lowell-' + Date.now() + '.png'
          link.href = URL.createObjectURL(blob)
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 5000)
        })
      } finally {
        camera.position.copy(origin)
        camera.aspect = aspect
        camera.clearViewOffset()
        renderer.setSize(size.x, size.y, false)
        renderer.setPixelRatio(ratio)
      }
    },
  }
}
