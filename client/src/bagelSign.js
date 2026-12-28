// Shared artwork for both outward-facing sides of the projecting sign.
// Keep type upright on the lower arc and draw the portraits at texture scale.
export function bagelSign(canvas) {
  canvas.width = canvas.height = 1024
  const g = canvas.getContext('2d')
  g.scale(2, 2)
  const ink = '#131622',
    paper = '#fff7e6',
    gold = '#e6a738'
  function disk(x, y, r, color) {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  function shape(color, start, ...points) {
    g.beginPath()
    g.moveTo(...start)
    for (const p of points) {
      if (p.length === 2) g.lineTo(...p)
      else g.bezierCurveTo(...p)
    }
    g.closePath()
    g.fillStyle = color
    g.fill()
  }
  function arc(text, r, span, size, bottom = false) {
    g.save()
    g.translate(256, 256)
    g.fillStyle = ink
    g.font = '900 ' + size + 'px Barlow, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const advance = [...text].map((c) => (c === ' ' ? 0.54 : c === 'I' ? 0.55 : 1))
    const unit = span / advance.reduce((a, b) => a + b)
    let angle = -span / 2
    for (const [i, c] of [...text].entries()) {
      const step = unit * advance[i]
      g.save()
      g.rotate((bottom ? -1 : 1) * (angle + step / 2))
      g.translate(0, bottom ? r : -r)
      g.fillText(c, 0, 1, step * (r - size * 0.34) * 0.91)
      g.restore()
      angle += step
    }
    g.restore()
  }
  g.fillStyle = gold
  g.fillRect(0, 0, 512, 512)
  disk(256, 256, 248, ink)
  disk(256, 256, 245, gold)
  arc('EINSTEIN BROS', 200, 2.79, 72)
  arc('BAGELS', 202, 1.44, 75, true)
  for (const x of [54, 458]) {
    disk(x, 277, 7, ink)
    disk(x, 277, 3, gold)
  }
  disk(256, 256, 154, ink)
  g.save()
  g.beginPath()
  g.arc(256, 256, 146, 0, Math.PI * 2)
  g.clip()
  disk(256, 256, 146, paper)
  // Dark jackets and contrasting shirt fronts.
  shape(
    ink,
    [84, 181],
    [165, 216],
    [239, 237],
    [277, 223],
    [371, 179],
    [428, 213],
    [427, 420],
    [88, 420],
  )
  shape(
    paper,
    [138, 199],
    [231, 209],
    [235, 271, 223, 341, 184, 351],
    [149, 341, 135, 268, 138, 199],
  )
  shape(
    paper,
    [265, 216],
    [358, 208],
    [346, 278, 337, 323, 311, 359],
    [278, 322, 269, 259, 265, 216],
  )
  // Bow tie, long tie and lapels.
  shape(ink, [156, 258], [183, 266], [210, 258], [207, 286], [183, 278], [158, 286])
  disk(183, 272, 8, ink)
  shape(ink, [293, 261], [325, 261], [316, 278], [324, 320], [311, 347], [300, 320], [306, 278])
  // Cap and profile on the left.
  shape(ink, [115, 165], [149, 166], [156, 224], [111, 214])
  shape(
    ink,
    [111, 162],
    [150, 122, 216, 118, 228, 165],
    [238, 187],
    [213, 191],
    [200, 177],
    [138, 192],
    [115, 189],
  )
  shape(
    ink,
    [131, 186],
    [211, 169],
    [232, 197],
    [258, 216],
    [231, 225],
    [219, 248, 188, 253, 161, 235],
    [139, 223],
  )
  shape(
    paper,
    [149, 190],
    [201, 179],
    [222, 200],
    [245, 214],
    [224, 218],
    [213, 243, 178, 244, 154, 222],
  )
  // Swept hair and inward-facing profile on the right.
  shape(
    ink,
    [252, 193],
    [272, 159, 331, 140, 364, 167],
    [380, 194],
    [361, 214],
    [349, 249, 301, 266, 277, 233],
    [247, 221],
    [239, 211],
  )
  shape(
    paper,
    [259, 198],
    [287, 169, 321, 161, 355, 174],
    [360, 207],
    [345, 243, 304, 258, 280, 226],
    [250, 216],
  )
  shape(ink, [267, 204], [290, 201, 305, 213, 308, 221], [286, 212], [266, 214])
  shape(ink, [191, 205], [209, 198, 217, 204, 221, 210], [202, 210], [190, 215])
  // A second eye, arched brow and smile beside each bagel lens.
  disk(212, 199, 4.5, ink)
  disk(281, 200, 4.5, ink)
  shape(ink, [195, 192], [202, 184, 210, 186, 214, 191], [201, 190])
  shape(ink, [271, 193], [278, 183, 289, 184, 296, 191], [283, 189])
  shape(ink, [194, 225], [203, 228, 211, 228, 218, 224], [213, 234, 201, 234, 194, 225])
  shape(ink, [283, 226], [292, 228, 303, 229, 315, 222], [311, 235, 292, 237, 283, 226])
  for (const [x, y] of [
    [164, 209],
    [337, 199],
  ]) {
    disk(x, y, 30, ink)
    disk(x, y, 24, '#ba7525')
    disk(x, y - 2, 21, gold)
    disk(x, y, 10, ink)
    disk(x, y, 5, paper)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      disk(x + 16 * Math.cos(a), y + 16 * Math.sin(a), 1.8, paper)
    }
  }
  g.restore()
}
