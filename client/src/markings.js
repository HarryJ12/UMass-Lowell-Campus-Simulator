import { canal, howe } from './bridgeDecks.js'
import { riversideDrive } from './north.js'
import { crossings } from './crosswalkData.js'
export function paintStreets(ctx, field, s, detail, asphalt = '#646976') {
  ctx.save()
  ctx.scale(s, s)
  ctx.translate(-field.x0, -field.z0)
  ctx.lineCap = 'butt'
  const white = '#ede8d8'
  for (const [x, z, angle, width, style] of crossings) {
    if (detail && (Math.abs(x - field.x0 - 72) > 84 || Math.abs(z - field.z0 - 72) > 84)) continue
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(angle)
    // Road caps are round. Inset at narrow joins to keep all four
    // corners on asphalt even where two road segments change direction.
    const r = width / 2,
      edge = Math.sqrt(r * r - 1.35 ** 2) - 0.04
    // Interrupt the lane divider inside the pedestrian crossing.
    ctx.fillStyle = asphalt
    ctx.fillRect(-1.34, -edge, 2.68, edge * 2)
    ctx.fillStyle = white
    if (style === 'white') {
      const n = Math.max(3, Math.round((2 * edge) / 0.95))
      for (let i = 0; i < n; i++)
        ctx.fillRect(-1.32, ((i + 0.5) * 2 * edge) / n - edge - 0.215, 2.64, 0.43)
    } else {
      if (style !== 'lines') {
        ctx.fillStyle = style === 'brick' ? '#ad7463' : '#4089db'
        ctx.fillRect(-1.2, -edge, 2.4, 2 * edge)
      }
      ctx.fillStyle = white
      for (const side of [-1, 1]) {
        ctx.fillRect(side * 1.2 - 0.095, -edge, 0.19, 2 * edge)
        if (style === 'yield')
          for (const n of [0.78, 1.74, 2.7]) {
            ctx.beginPath()
            ctx.moveTo(side * 2, side * (-n - 0.34))
            ctx.lineTo(side * 2, side * (-n + 0.34))
            ctx.lineTo(side * 2.86, -side * n)
            ctx.fill()
          }
      }
    }
    ctx.restore()
  }
  // Short double yellow lead-in under the Ball–Olney skybridge.
  if (!detail || (Math.abs(field.x0 + 72 + 510) < 100 && Math.abs(field.z0 + 72 + 691) < 100)) {
    ctx.save()
    ctx.strokeStyle = '#e8be64'
    ctx.lineWidth = 0.12
    for (const off of [-0.145, 0.145]) {
      ctx.beginPath()
      for (const [x, z] of riversideDrive.slice(2, 5)) ctx.lineTo(x - off * 0.67, z + off * 0.74)
      ctx.stroke()
    }
    ctx.restore()
  }
  // The deck paint also masks the round caps of the wider roads at the joins.
  for (const d of [howe, canal]) {
    const { length: L, left, right, curb } = d
    if (
      detail &&
      (Math.abs(d.x - field.x0 - 72) > L + 92 || Math.abs(d.z - field.z0 - 72) > L + 92)
    )
      continue
    ctx.save()
    ctx.translate(d.x, d.z)
    ctx.rotate(Math.atan2(d.dz, d.dx))
    ctx.fillStyle = '#60636a'
    ctx.fillRect(0, -curb, L, 2 * curb)
    for (const [n, w] of [
      [left, -curb - left],
      [curb, right - curb],
    ]) {
      ctx.fillStyle = '#d1c9bb'
      ctx.fillRect(0, n, L, w)
      if (!detail) continue
      for (let t = 2.2; t < L; t += 2.2) {
        ctx.fillStyle = '#817e78'
        ctx.fillRect(t, n, 0.042, w)
        ctx.fillStyle = '#ece6d8'
        ctx.fillRect(t + 0.042, n, 0.035, w)
      }
    }
    ctx.lineWidth = 0.14
    if (d === canal) {
      ctx.fillStyle = white
      ctx.fillRect(0, -1.94, L, 0.13)
      ctx.fillStyle = '#ebc66d'
      ctx.fillRect(0, 1.81, L, 0.13)
      ctx.fillStyle = white
      for (let n = -1.55; n < 1.8; n += 0.62) {
        ctx.beginPath()
        ctx.moveTo(-1.5, n - 0.25)
        ctx.lineTo(-1.5, n + 0.25)
        ctx.lineTo(-0.6, n)
        ctx.fill()
      }
    } else {
      // Two lanes leave each end. The double yellow shifts smoothly through
      // the centre, opening the opposite left-turn pocket as the first ends.
      ctx.strokeStyle = '#f2c456'
      for (const off of [-0.15, 0.15]) {
        ctx.beginPath()
        ctx.moveTo(0, 1.86 + off)
        ctx.lineTo(61, 1.86 + off)
        ctx.bezierCurveTo(77, 1.86 + off, L - 77, -1.86 + off, L - 61, -1.86 + off)
        ctx.lineTo(L, -1.86 + off)
        ctx.stroke()
      }
      ctx.fillStyle = ctx.strokeStyle = white
      for (const sign of [1, -1]) {
        ctx.save()
        if (sign < 0) {
          ctx.translate(L, 0)
          ctx.rotate(Math.PI)
        }
        ctx.fillRect(0, 6.93, L, 0.14)
        ctx.fillRect(L - 26, 1.84, 26, 0.14)
        for (let i = 30; i <= 56; i += 8) ctx.fillRect(L - i, 1.84, 3, 0.14)
        for (const offset of [13, 40]) {
          ctx.save()
          ctx.translate(L - offset, 0)
          ctx.lineWidth = 0.24
          ctx.beginPath()
          ctx.moveTo(-2, 0)
          ctx.lineTo(0.45, 0)
          ctx.quadraticCurveTo(1, 0, 1, -0.65)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(0.38, -0.54)
          ctx.lineTo(1, -1.32)
          ctx.lineTo(1.62, -0.54)
          ctx.fill()
          ctx.fillRect(-2, 4.04, 3.25, 0.24)
          ctx.beginPath()
          ctx.moveTo(0.91, 3.62)
          ctx.lineTo(2.1, 4.16)
          ctx.lineTo(0.91, 4.7)
          ctx.fill()
          if (detail) {
            ctx.translate(-6, 0)
            ctx.rotate(Math.PI / 2)
            ctx.scale(0.02, 0.057)
            ctx.font = '800 80px Barlow'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('ONLY', 0, 0, 119)
          }
          ctx.restore()
        }
        ctx.restore()
      }
      ctx.fillRect(L + 0.35, -1.8, 0.42, 8.86)
    }
    // Skewed expansion strips, with a dark gasket between the metal edges.
    for (const t of d === canal ? [2.8, L - 4] : [2, L - 2]) {
      const skew = d === canal ? 0.48 : -0.095
      for (const [off, color, width] of [
        [0, '#353942', 0.19],
        [-0.08, '#adaea8', 0.045],
        [0.08, '#adaea8', 0.045],
      ]) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(t + left * skew + off, left)
        ctx.lineTo(t + right * skew + off, right)
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  ctx.restore()
}
