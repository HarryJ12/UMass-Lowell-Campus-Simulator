// Origin at the road centre lines. u runs southeast down University,
// d runs northeast along Riverside, toward Ball Hall.
export const cornerPoint = (u, d) => [
  -614.2 + (u + d) * Math.SQRT1_2,
  -587.8 + (u - d) * Math.SQRT1_2,
]
export const cornerTrees = [
  [18.9, 13.15, 16.8, 0, 2.21],
  [26.6, 13.3, 8.1, 0],
  [28.4, 25, 8.4, 1, 1.24],
  [35, 29.5, 7.7, 0],
  [25.4, 34, 9.4, 0],
]
export function paintCorner(ctx, x0, z0, s, detail, mask) {
  if (detail && (Math.abs(x0 + 72 + 591) > 107 || Math.abs(z0 + 72 + 583) > 107)) return
  ctx.save()
  ctx.translate((-614.2 - x0) * s, (-587.8 - z0) * s)
  ctx.rotate(Math.PI / 4)
  ctx.scale(s, -s)
  function fill(points, color) {
    ctx.beginPath()
    for (const q of points) ctx.lineTo(...q)
    ctx.closePath()
    ctx.fillStyle = mask ? '#fff' : color
    ctx.fill()
  }
  // Paver return follows the angled curb. Keep all fork branches open.
  fill(
    [
      [5.23, 6.04],
      [6.08, 4.83],
      [15.5, 4.78],
      [15.5, 7.94],
      [10.05, 10.85],
      [10.01, 19.7],
      [9.8, 24.4],
      [9.75, 26.95],
      [7.9, 26.95],
    ],
    '#c1b19a',
  )
  if (detail && !mask) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#94846e'
    for (let i = 0; i < 93; i++) {
      const d = 4.8 + i * 0.24
      ctx.fillRect(4.9, d, 11.5, 0.037)
      for (let u = 4.9 + 0.22 * (i % 2); u < 16; u += 0.44) ctx.fillRect(u, d, 0.032, 0.24)
    }
    ctx.restore()
    fill(
      [
        [5.23, 6.04],
        [6.08, 4.83],
        [15.5, 4.78],
        [15.5, 4.99],
        [6.19, 5.05],
        [5.45, 6.1],
        [8.09, 26.95],
        [7.9, 26.95],
      ],
      '#aaa497',
    )
    fill(
      [
        [5.46, 7.78],
        [5.69, 6.03],
        [6.75, 5.81],
        [7.83, 7.59],
        [7, 8.96],
      ],
      '#dfd5c1',
    )
    fill(
      [
        [5.65, 7.74],
        [5.83, 6.35],
        [6.34, 6.27],
        [6.24, 7.77],
      ],
      '#b9765e',
    )
  }
  const mulch = '#644a37'
  fill(
    [
      [10.22, 10.7],
      [12.4, 10.01],
      [17.3, 10],
      [16.4, 11.7],
      [14.3, 13.9],
      [11, 14.83],
      [10.1, 13],
    ],
    mulch,
  )
  fill(
    [
      [8.7, 26.9],
      [9.63, 23.4],
      [11.3, 21.5],
      [13.18, 21.45],
      [15.36, 23.2],
      [16.8, 26.96],
    ],
    mulch,
  )
  fill(
    [
      [10.7, 18.4],
      [11, 16.55],
      [13.7, 15.9],
      [14.47, 17.3],
      [12.8, 18.9],
    ],
    mulch,
  )
  fill(
    [
      [25, 22.3],
      [26.7, 21.3],
      [32.3, 25.15],
      [31.4, 30.8],
      [25.8, 29.1],
    ],
    mulch,
  )
  ctx.restore()
}
