import { U } from '../look.js'
import { banner } from '../umlMark.js'

// One atlas for the curved entrance graphics, marquee and tower. The mural
// is original vector art, drawn once, with a seeded crowd behind the athletes.
function draw(ctx) {
  const ink = '#061935',
    navy = '#0d2b59',
    blue = '#3965a0',
    ice = '#c2d6ef'
  function shape(fill, d) {
    ctx.fillStyle = fill
    ctx.fill(new Path2D(d))
  }
  function oval(fill, x, y, rx, ry) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }
  function type(word, x, y, font, color, width) {
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.fillText(word, x, y, width)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, 2048, 432)
  ctx.clip()
  ctx.fillStyle = navy
  ctx.fillRect(0, 0, 2048, 432)
  let seed = 91
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 2900; i++) {
    const x = rand() * 2048,
      y = rand() * 445
    ctx.globalAlpha = x > 683 && x < 1365 ? 0.76 : 0.16
    const c = [ink, blue, '#6b8fc0', ice, navy][Math.floor(5 * rand())]
    oval(c, x, y, 5, 6)
    oval(c, x, y + 13, 11, 8)
    ctx.strokeStyle = c
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x - 15, y - 6)
    ctx.lineTo(x, y + 17)
    ctx.lineTo(x + 16, y - 3)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // Goalie in profile, mask and shoulder stripes.
  shape(
    ice,
    'M10 450 L103 330 Q158 288 215 246 L343 182 L438 166 L516 118 L580 141 L709 251 L642 332 L544 308 L490 459Z',
  )
  shape(blue, 'M97 340 L186 301 L238 290 L350 202 L439 176 L408 207 L297 238 L199 348 L92 385Z')
  shape(
    navy,
    'M105 320 L300 193 L433 163 L427 177 L302 210 L187 295Z M554 131 L610 166 Q536 265 649 322 L634 353 Q505 289 554 131',
  )
  shape(ink, 'M363 158 L289 139 L254 76 Q273 10 372 18 Q477 20 456 111 L428 192 L361 217Z')
  shape(blue, 'M254 76 Q273 -5 384 17 L441 52 L334 51 L306 91Z M297 123 L382 90 L372 145 L323 162Z')
  ctx.strokeStyle = '#88a7c9'
  ctx.lineWidth = 5
  ctx.stroke(
    new Path2D(
      'M333 83 L244 96 L263 191 L342 169 L369 92Z M265 93 L286 184 M300 88 L316 173 M249 120 L365 103 M256 150 L354 137',
    ),
  )
  ctx.save()
  ctx.translate(382, 338)
  ctx.rotate(-0.26)
  type('UMASS', 0, 0, '900 51px Arial', navy, 190)
  type('LOWELL', 0, 57, '900 51px Arial', navy, 190)
  ctx.restore()
  // Two players at the basket.
  shape(
    blue,
    'M1483 245 L1428 150 L1417 48 L1432 18 L1445 58 L1468 139 L1529 192 L1583 173 L1537 111 L1491 49 L1509 32 L1581 84 L1652 171 L1602 259Z',
  )
  oval('#b2c5dc', 1465, 30, 35, 35)
  shape(
    navy,
    'M1430 26 Q1460 8 1498 41 L1497 47 Q1462 17 1430 33Z M1471 0 L1463 65 L1457 64 L1465 0Z',
  )
  oval(blue, 1540, 157, 37, 49)
  shape(ink, 'M1501 159 Q1495 95 1556 110 L1579 128 L1575 157 L1554 134 L1519 140Z')
  shape(
    ice,
    'M1480 200 L1504 190 Q1541 243 1586 187 L1610 192 L1598 266 L1629 451 L1463 451 L1472 262Z',
  )
  type('LOWELL', 1543, 272, '900 28px Arial', navy, 123)
  type('0', 1543, 364, '900 102px Arial', navy, 110)
  oval('#557ca7', 1841, 151, 38, 47)
  shape(ink, 'M1801 149 Q1798 82 1871 112 L1882 142 L1832 132Z')
  shape(
    '#7594bb',
    'M1664 346 L1742 229 L1801 194 L1886 202 L1936 246 L2010 348 L1980 366 L1914 302 L1894 435 L1738 449 L1765 285 L1708 366Z',
  )
  shape(
    blue,
    'M1742 224 L1797 187 L1838 224 L1881 190 L1925 229 L1894 279 L1932 442 L1721 442 L1771 277Z',
  )
  type('LOWELL', 1834, 279, '900 33px Arial', ice, 136)
  type('24', 1834, 367, '900 93px Arial', ice, 120)
  ctx.shadowColor = ink
  ctx.shadowBlur = 7
  ctx.shadowOffsetY = 5
  type('Tsongas Center', 1024, 164, 'italic 900 74px Arial', '#f6fbff', 574)
  ctx.restore()

  ctx.fillStyle = '#f9faf6'
  ctx.fillRect(0, 444, 2048, 72)
  type(
    'P A U L   E .   T S O N G A S   C E N T E R   A T   U M A S S   L O W E L L',
    1024,
    496,
    '900 41px Arial',
    '#124886',
    1160,
  )
  ctx.save()
  ctx.shadowColor = '#311e20'
  ctx.shadowOffsetY = 12
  ctx.shadowBlur = 8
  type('Tsongas', 482, 762, 'italic 900 239px Arial', ink, 901)
  type('Center', 527, 954, 'italic 900 222px Arial', '#0059ad', 734)
  shape(
    ink,
    'M200 609 Q562 505 915 606 L950 552 L957 604 L1020 602 L967 634 L986 688 L931 653 L890 687 L898 638 Q637 539 200 609',
  )
  ctx.restore()
  ctx.save()
  ctx.translate(1140, 550)
  banner(ctx, 390, 460, '#073e82', '#faf9ef')
  ctx.restore()
}

export function arenaGraphics(T) {
  if (typeof Path2D === 'undefined' || typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  draw(ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const hawk = new Image()
  hawk.onload = () => {
    ctx.drawImage(hawk, 878, 213, 292, 132)
    map.needsUpdate = true
  }
  hawk.src = '/river-hawks.svg'
  const positions = [],
    uv = [],
    indices = []
  // Edges run right to left as viewed from the plaza.
  function panel([x, z], [bx, bz], bottom, top, left, right, y, h) {
    const n = positions.length / 3
    positions.push(bx, bottom, bz, x, bottom, z, x, top, z, bx, top, bz)
    const v = 1 - y / 1024,
      base = v - h / 1024
    uv.push(left, base, right, base, right, v, left, v)
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  function mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    const art = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ map, alphaTest: 0.35, side: T.DoubleSide, toneMapped: false }),
    )
    art.onBeforeRender = () => art.material.color.setScalar(1 - U.uNight.value * 0.55)
    return art
  }
  return { panel, mesh }
}
