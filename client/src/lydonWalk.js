// The sidewalk junction is the survey origin. u increases toward Alumni
// Hall, d toward the glazed link between Saab and the library.
export const walkAt = (u, d) => [-527.8 - (u + d) * Math.SQRT1_2, -487.6 + (d - u) * Math.SQRT1_2]
export const walkWidth = 4.5
const sidewalk = [
  [-25, -4.94],
  [-12, -5.15],
  [1, -5.31],
  [14, -5.28],
  [14, 0.45],
  [0, 1.27],
  [-25, 2.85],
]
export const lydonGrove = [
  [-6.3, 7.9, 11.8],
  [-12.6, 10.8, 11],
  [-8.1, 18.8, 12.8],
  [-7.3, 26.4, 10.8],
  [-15.8, 26, 11.7],
  [5.75, 5.8, 15.5],
  [5.55, 14.1, 10.5],
  [5.95, 25.6, 12.2],
]
export function inLydonGarden(x, z) {
  const u = -(x + 527.8 + z + 487.6) * Math.SQRT1_2,
    d = (z + 487.6 - x - 527.8) * Math.SQRT1_2
  return u >= -17 && u <= 12 && d >= 0 && d <= 30
}
export function lydonApproach(data) {
  const path = data.paths.find((a) => a.k === 'path' && a.p[0] === -527.8 && a.p[2] === -551.1)
  if (!path) return
  // Two imports describe the same walk. Keep the cross-street approach
  // and the perpendicular stair connection, remove the diagonal on the lawn.
  const duplicate = data.paths.find((a) => a.p[0] === -567.7 && a.p[2] === -552.2)
  if (duplicate) {
    duplicate.p = [-515.7, -489.2, ...walkAt(-8.67, 0.58)]
    duplicate.crossing = true
  }
  path.w = walkWidth
  const footprint = (coords) => coords.flatMap((q) => walkAt(...q))
  data.areas.push({
    k: 'paving',
    surface: 'court',
    name: 'University Avenue sidewalk at Lydon',
    rings: [footprint(sidewalk)],
  })
}

// Draw onto the terrain texture itself. The concrete and its joints follow
// the exact same triangles as the player, with no overlaid plane to flicker.
export function paintLydon(ctx, x0, z0, s, detail, mask) {
  if (detail && (Math.abs(x0 + 72 + 549) > 114 || Math.abs(z0 + 72 + 468) > 114)) return
  ctx.save()
  ctx.translate((-527.8 - x0) * s, (-487.6 - z0) * s)
  ctx.rotate((-3 * Math.PI) / 4)
  ctx.scale(s, -s)
  function polygon(points, paint) {
    ctx.fillStyle = mask ? '#fff' : paint
    ctx.beginPath()
    for (const p of points) ctx.lineTo(...p)
    ctx.closePath()
    ctx.fill()
  }
  polygon(sidewalk, '#c4af99')
  if (detail && !mask) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#846e59'
    for (let j = 0; j < 37; j++) {
      const d = -5.4 + j * 0.23
      ctx.fillRect(-25, d, 39, 0.048)
      for (let u = -25 + (j % 2) * 0.23; u < 14; u += 0.46) ctx.fillRect(u, d, 0.041, 0.23)
    }
    ctx.restore()
  }
  polygon(
    [
      [-25, -4.94],
      [-12, -5.15],
      [1, -5.31],
      [14, -5.28],
      [14, -5.02],
      [1, -5.05],
      [-12, -4.89],
      [-25, -4.68],
    ],
    '#ada090',
  )
  polygon(
    [
      [2.23, 1.16],
      [14, 0.46],
      [14, 11.8],
      [8.1, 13.5],
      [7.6, 28],
      [2.22, 29.5],
    ],
    '#675144',
  )
  ctx.fillStyle = mask ? '#fff' : '#d6c6ac'
  ctx.fillRect(-13, 51.2, 11.1, 7.9)
  ctx.fillRect(-7.7, 90, 9.5, 5.88)
  ctx.fillRect(-walkWidth / 2, 1.19, walkWidth, 31.85)
  if (detail && !mask) {
    ctx.fillStyle = '#a89783'
    ctx.fillRect(-0.024, 1.2, 0.048, 31.82)
    for (let j = 0; j < 14; j++) ctx.fillRect(-walkWidth / 2, 1.2 + 2.37 * j, walkWidth, 0.042)
  }
  ctx.restore()
}
