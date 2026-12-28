import * as T from 'three'

// Single-colour version of the campus mark. The slanted strokes are
// cutouts so the garment or banner shows through at any scale.
const outline = new T.Shape()
outline.moveTo(0, 1)
outline.lineTo(0.35, 1)
outline.lineTo(0.5, 0.76)
outline.lineTo(0.65, 1)
outline.lineTo(1, 1)
outline.lineTo(1, 0)
outline.lineTo(0.79, 0)
outline.bezierCurveTo(0.68, 0.025, 0.73, 0.18, 0.77, 0.28)
outline.lineTo(0.92, 0.63)
outline.lineTo(0.78, 0.63)
outline.bezierCurveTo(0.65, 0.35, 0.48, 0.06, 0.33, 0.06)
outline.bezierCurveTo(0.17, 0.06, 0.5, 0.42, 0.5, 0.64)
outline.bezierCurveTo(0.5, 0.95, 0.08, 0.78, 0, 0.48)
outline.closePath()
const sweep = new T.Shape()
sweep.moveTo(0, 0)
sweep.lineTo(0, 0.38)
sweep.bezierCurveTo(0.04, 0.64, 0.41, 0.88, 0.41, 0.69)
sweep.bezierCurveTo(0.41, 0.57, 0.11, 0.24, 0.11, 0.1)
sweep.quadraticCurveTo(0.11, 0.025, 0.19, 0)
sweep.closePath()
const tail = new T.Shape()
tail.moveTo(0.34, 0)
tail.quadraticCurveTo(0.47, 0.03, 0.6, 0.22)
tail.quadraticCurveTo(0.54, 0.06, 0.61, 0)
tail.closePath()
const shapes = [outline, sweep, tail]
const badge = new T.ShapeGeometry(shapes, 8).translate(-0.5, -0.5, 0)
export function patch(p, x, y, z, size, front = z < 0 ? -1 : 1) {
  const g = badge.clone().scale(size, size, 1)
  if (front < 0) g.rotateY(Math.PI)
  p.add(g, '#fffdf7', x, y, z)
}

// Same contour on both faces of a banner, with the stacked wordmark.
export function banner(ctx, w, h, ink = '#ffffff', paper = '#005baa') {
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, w, h)
  const size = w * 0.72,
    top = (h - size - w * 0.43) / 2
  ctx.fillStyle = ink
  ctx.beginPath()
  for (const shape of shapes) {
    const pts = shape.getPoints(16)
    for (const [i, q] of pts.entries()) {
      const x = w * 0.14 + q.x * size,
        y = top + (1 - q.y) * size
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    ctx.closePath()
  }
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = '900 ' + w * 0.223 + 'px Barlow'
  for (const [i, label] of ['UMASS', 'LOWELL'].entries())
    ctx.fillText(label, w / 2, top + size + w * (0.214 + 0.197 * i), size)
}
