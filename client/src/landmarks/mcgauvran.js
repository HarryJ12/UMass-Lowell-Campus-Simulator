import { plazaSteps } from '../southWalks.js'
import { cafe } from './cafe.js'
// The blue lobby and the recessed doors behind its cylinder open onto
// the lower plaza. The long glazed wing leads uphill to the market doors.
export function mcgauvran({ ctx, b, edges, h, add, door: f, floor, put, column, shrub, ground }) {
  const T = ctx.THREE,
    slate = '#39434a',
    blue = '#0069db',
    trim = '#c7bfb1',
    ink = '#262f35'
  // Marker for the warm, occupied curtain-wall bays in the architecture shader.
  const glass = '#2756ff',
    brick = '#994d43'
  const side = edges[29],
    wing = edges[30],
    center = side.L * (b.portals[1][1] - 0.5)
  const landing = Math.max(ground(side, center, 1.34) + 0.045, ground(side, center, 0.2) + 0.055)
  function glazing(a, x, w, bottom, top, n) {
    const y = (top + bottom) / 2,
      t = top - bottom
    a.pane(x, y, 0.045, w, t, glass)
    for (let j = 0; j <= n; j++) {
      const v = x + (j / n - 0.5) * w
      a.box(v, y, 0.114, 0.079, t, 0.146, ink)
      a.pane(v + 0.026, y, 0.191, 0.018, t, trim)
    }
    a.box(x, y, 0.101, w, 0.081, 0.167, ink)
    a.box(x, bottom, 0.087, w, 0.19, 0.22, slate)
  }
  function panel(a, x, y, w, t, d) {
    a.box(x, y, d / 2, w, t, d, blue)
    for (let i = 1; i < Math.ceil(w); i++)
      a.pane(x + w * (i / Math.ceil(w) - 0.5), y, d + 0.007, 0.018, t, '#164879')
  }
  plazaSteps(ctx, add)
  // The sheltered entry is a separate pair of doors beyond the round core.
  const link = edges[1],
    post = link.L * (b.portals.find(([i]) => i === 1)[1] - 0.5)
  for (const a of [edges[0], link]) {
    a.box(0, h / 2 - 0.27, 0.054, a.L, h + 0.64, 0.11, trim)
    for (let j = 1; j < 9; j++) a.pane(0, j * 1.67, 0.118, a.L, 0.027, '#867f77')
  }
  const threshold = ground(link, post, 1) + 0.055
  link.box(post, threshold + 3.31, 0.145, 4.49, 0.79, 0.31, '#174378')
  link.label('McGAUVRAN CENTER', post, threshold + 3.31, 0.313, 4.19, 'white')
  cafe(T, add, link.at(-3.89, 1.37), ground(link, -3.89, 1.37), link.angle)
  for (const x of [-4.42, 3.1]) {
    const y = ground(f, x, 2.35)
    cafe(T, add, f.at(x, 2.35), y + 0.014, f.angle)
  }
  // Full-height lobby. Offset the doors toward the concrete stair core.
  const c = -1.41,
    w = 9.77
  f.box(c, h - 0.95, 0.1, w, 2.11, 0.32, trim)
  glazing(f, c, w, floor + 4.7, h - 1.97, 10)
  f.box(c, floor + 8.66, 0.118, w, 0.36, 0.22, '#788689')
  for (const x of [-3.94, -2, 0, 2, 3.94]) {
    for (const y of [floor + 7.88, floor + 11.87]) {
      f.pane(c + x, y + 0.27, 0.061, 0.025, 0.5, ink)
      f.pane(c + x, y, 0.069, 0.45, 0.12, '#fff3ce')
    }
  }
  // Deep blue surround with a dark aluminum transom. Glazing on either
  // side stops at the door jambs so mullions do not cross the handles.
  const middle = f.L * (b.portals[0][1] - 0.5)
  for (const [a, z, n] of [
    [c - w / 2, middle - 1.53, 5],
    [middle + 1.53, c + w / 2, 2],
  ]) {
    glazing(f, (a + z) / 2, z - a, floor, floor + 2.99, n)
    f.box((a + z) / 2, floor + 1.05, 0.206, z - a, 0.08, 0.096, ink)
  }
  f.box(c, floor + 2.98, 0.29, w, 0.18, 0.68, ink)
  panel(f, c, floor + 3.87, w, 1.78, 0.68)
  panel(f, c + w / 2 - 0.31, floor + 1.4, 0.62, 3.28, 0.59)
  f.label('McGAUVRAN  CENTER', c - 1.67, floor + 3.44, 0.709, 6.02, '#ffffff')
  f.box(c - w / 2 + 0.1, floor + 1.4, 0.34, 0.29, 3.3, 0.76, trim)
  column(f, 5.09, 0.27, -0.52, h + 1.34, 1.64, trim)
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.225
    column(
      f,
      5.09 + 1.639 * Math.sin(a),
      0.27 + 1.639 * Math.cos(a),
      -0.25,
      h + 0.98,
      0.012,
      '#897d6f',
    )
  }
  f.box(5.09, h * 0.51, 1.91, 0.116, h * 0.91, 0.08, ink)
  for (let j = 0; j < 7; j++) column(f, 5.09, 0.27, j * 2.23, 0.039, 1.65, '#978e82')
  f.box(c, h + 1.28, -4.5, 9.74, 2.74, 9.1, trim)
  f.box(c, h + 1.22, 0.1, 9.12, 2.21, 0.14, ink)
  for (let i = 0; i < 18; i++) f.box(c, h + 0.24 + i * 0.115, 0.21, 9.12, 0.045, 0.15, '#697378')
  // The long wing has a continuous two-storey glass wall with blue piers,
  // interrupted by brick spandrels in the top ribbon.
  for (const a of [side, wing]) {
    const L = a.L,
      n = Math.round(L / 3.24),
      unit = L / n
    a.box(0, h - 0.99, 0.14, L, 2.01, 0.44, trim)
    a.box(0, h - 5.74, 0.24, L, 0.51, 0.6, trim)
    for (let i = 0; i < n; i++) {
      const x = unit * (i + 0.5 - n * 0.5)
      if (i % 2) a.box(x, h - 3.83, 0.031, unit, 3.28, 0.14, brick)
      else glazing(a, x, unit, h - 5.48, h - 1.97, 4)
      if (a === side && x < center + 3.8) continue
      glazing(a, x, unit, -0.45, h - 5.97, 3)
      a.box(x + unit * 0.5, h * 0.29, 0.24, 0.18, h * 0.64, 0.53, '#184885')
      if (a === wing && i > n - 4) continue
      const y = ground(a, x, 1.01)
      a.box(x, y + 0.27, 1.01, unit, 0.75, 1.07, trim)
      for (const v of [-0.89, 0, 0.89]) shrub(a, x + v, 1, 0.74, 1.37)
    }
  }
  // Blue post and low, planted concrete return where the level walk
  // skirts the stair. The long planter stops short of the glazed corner.
  const pole = wing.L * 0.5 - 2.1,
    py = ground(wing, pole, 1.9)
  wing.box(pole, py + 1.55, 1.9, 0.255, 3.15, 0.255, blue)
  wing.box(pole, py + 3.18, 1.9, 0.271, 0.25, 0.271, '#dcedfa')
  for (let k = 0; k < 7; k++) wing.pane(pole, py + 1.36 + k * 0.16, 2.033, 0.117, 0.046, '#d2e3ff')
  // Market canopy and lettering above the right half of the doors.
  const end = -side.L * 0.5,
    span = center - end - 2.45
  side.box(end + span * 0.5, 4.36, 0.086, span, 10.93, 0.24, slate)
  for (let x = end + 1.7; x < center - 2.55; x += 2.68)
    side.box(x, 4.46, 0.26, 0.082, 10.45, 0.21, '#202b30')
  for (const [line, y] of [
    ['McGAUVRAN', 4.95],
    ['CENTER', 4.22],
  ]) {
    side.label(line, center - 3.42, landing + y, 0.397, 7.96, '#fff4e0')
  }
  glazing(side, center + 0.3, 5.84, landing + 3.21, h - 1.97, 5)
  side.box(center, landing + 1.5, 0.053, 5.77, 3.15, 0.135, '#183448')
  for (const k of [-1, 1]) {
    side.box(center + k * 2.37, landing + 1.48, 0.145, 1.06, 2.86, 0.144, '#254a59')
    side.box(center + k * 2.89, landing + 1.48, 0.25, 0.113, 3.05, 0.4, ink)
  }
  panel(side, center + 3.36, h * 0.5, 1.94, h + 0.1, 1.06)
  side.box(center - 1.14, landing + 3.16, 1.26, 9.86, 0.31, 2.79, ink)
  for (const v of [-4.54, 1.96]) {
    put(
      side,
      center + v,
      landing + 4.62,
      1.37,
      new T.BoxGeometry(0.043, 3.69, 0.043).rotateX(0.689),
      slate,
    )
  }
  side.box(center - 4.35, landing + 0.146, 1.03, 3.98, 0.64, 1.48, trim)
  for (let j = 0; j < 4; j++) shrub(side, center - 3.03 - j * 0.84, 1.02, 0.68, 1.58 - j * 0.15)
  for (const [i, text, color] of [
    [0, 'SUBWAY', '#254931'],
    [1, 'fresh', '#488139'],
    [2, 'MRKT', '#ce6a21'],
  ]) {
    const x = center - 6.48 - i * 2.26
    side.box(x, landing + 2.56, 0.65, 1.28, 1.14, 0.25, color)
    side.label(text, x, landing + 2.51, 0.79, 3.94, '#fff2cd')
  }
  for (let i = 0; i < 6; i++) {
    const x = center - 7.32 - i * 1.11,
      d = 1.18,
      y = ground(side, x, d)
    put(side, x, y + 0.59, d, new T.TorusGeometry(0.31, 0.037, 6, 16, Math.PI), '#bec5c6')
    for (const s of [-1, 1]) column(side, x + 0.31 * s, d, y - 0.06, 0.65, 0.036, '#bec5c6')
  }
}
