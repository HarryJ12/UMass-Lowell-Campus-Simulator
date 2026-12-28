import { railPath, railAt } from '../grinds.js'
// Dining terrace facing the East Campus turnaround. Distances are measured
// from the outside corner, along the short face and out toward the curb.
export function diningTerrace({ T, face, side, add, base, heightAt, building, cafe }) {
  const { at, angle, detail: box } = face
  const metal = '#aeb8ba',
    sill = '#bdbab1',
    stone = '#aba99f',
    brown = '#493633',
    frame = '#282829'
  const level = 0.105,
    front = 3.43,
    [x, z] = at(0, 0)
  const solids = [],
    flights = []
  function barrier(u, d, w, depth) {
    solids.push([...at(u, d), angle, w / 2, depth / 2])
  }
  function rod(a, b, r = 0.025, c = metal) {
    if (r === 0.039 || r === 0.04)
      railPath(...[a, b].map(([u, y, d]) => railAt(at(u, d), base + y)))
    const pt = ([u, y, d]) => new T.Vector3(u, y, -d)
    const p = pt(a),
      q = pt(b),
      axis = q.clone().sub(p),
      mid = p.lerp(q, 0.5)
    add(
      new T.CylinderGeometry(r, r, axis.length() + 0.02, 7)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()),
        )
        .translate(...mid.toArray())
        .rotateY(angle)
        .translate(x, 0, z),
      c,
    )
  }
  function fence(a, b, d, y) {
    const n = Math.ceil((b - a) / 1.35)
    for (let j = 0; j <= n; j++)
      rod([a + ((b - a) * j) / n, y - 0.08, d], [a + ((b - a) * j) / n, y + 1.05, d], 0.035)
    for (let i = 0; i < 6; i++)
      rod([a, y + 0.19 + 0.17 * i, d], [b, y + 0.19 + 0.17 * i, d], i === 5 ? 0.041 : 0.017)
  }
  // Continuous brick base, projecting concrete belt, and corner glazing.
  for (const [wall, span, sign] of [
    [face, 3.18, 1],
    [side, 3.32, -1],
  ]) {
    const L = wall.length,
      f = wall.detail,
      x = (u) => (sign === 1 ? u : L - u)
    f(L / 2, 0.78, 0.055, L + 0.11, 5.3, 0.13, brown)
    f(L / 2, 3.43, 0.19, L + 0.36, 0.34, 0.45, sill)
    f(L / 2, 3.68, 0.15, L + 0.28, 0.16, 0.36, '#746e66')
    f(L / 2, 6.14, 0.12, L + 0.27, 4.91, 0.28, stone)
    f(L / 2, 8.61, 0.16, L + 0.32, 0.11, 0.35, '#676964')
    for (let u = 2.1; u < L - 0.1; u += 2.1) f(x(u), 6.14, 0.274, 0.025, 4.78, 0.023, '#827f76')
    f(x(span / 2 - 0.13), 6.13, 0.298, span + 0.32, 3.25, 0.105, frame)
    for (let j = 0; j < 2; j++)
      f(x(((j + 0.5) * span) / 2 - 0.11), 6.13, 0.362, span / 2 - 0.055, 3.11, 0.022, '#6488a2')
    f(x(span / 2 - 0.14), 4.5, 0.34, span + 0.42, 0.074, 0.24, metal)
    for (let j = 0; j < 52; j++) {
      const u = (L * (j + 0.45)) / 52,
        h = 0.06 + 0.39 * (0.5 + 0.5 * Math.sin(73 * j)) ** 3
      f(x(u), 8.54 - h / 2, 0.266, L / 53, h, 0.005, '#918f87')
    }
  }
  for (const u of [1.05, 2.85, 4.51, 8.81]) {
    box(u, 1.75, 0.146, 1.02, 3.1, 0.094, frame)
    box(u, 1.84, 0.199, 0.88, 2.85, 0.036, '#223442')
    box(u, 2.53, 0.223, 0.94, 0.055, 0.034, metal)
    box(u, 1.17, 0.254, 0.82, 0.05, 0.065, metal)
    box(u + 0.34, 1.21, 0.268, 0.039, 0.49, 0.05, metal)
    box(u, 3.21, 0.32, 0.53, 0.045, 0.31, '#fff1b8')
  }
  // Each entrance has its own measured ground height. The same dimensions
  // drive the visible treads and the player's floor in entrances.js.
  const lip = 1.44,
    run = (front - lip) / 6
  box(5, level - 1.06, 0.72, 10, 2, 1.46, '#776960')
  box(5, level - 1.06, (lip + front) / 2, 6.42, 2, front - lip, '#685954')
  box(5, level - 0.043, (front + lip) / 2, 6.42, 0.086, front - lip, '#b1a79a')
  box(5, level - 0.043, 0.72, 10, 0.086, 1.44, '#b1a79a')
  for (let i = 0; i < 6; i++)
    box(1.9 + i * 1.21, level - 0.72, front + 0.012, 0.024, 1.35, 0.024, '#463937')
  fence(1.8, 8.2, front, level)
  barrier(5, front, 6.4, 0.07)
  for (const [i, u] of [0.9, 9.1].entries()) {
    const step = (base + level - heightAt(...at(u, front))) / 6
    flights.push({
      x: at(u, 0)[0],
      z: at(u, 0)[1],
      nx: -Math.sin(angle),
      nz: -Math.cos(angle),
      width: 1.8,
      level: base + level,
      landing: lip,
      count: 6,
      run,
      step,
      kind: 'terrace',
    })
    for (let j = 0; j < 6; j++) {
      const y = level - j * step,
        d = lip + (j + 0.5) * run
      box(u, y - 0.8, d, 1.8, 1.6, run, '#948c81')
      box(u, y - 0.025, d + run / 2 - 0.025, 1.8, 0.05, 0.063, sill)
    }
    for (const x of [u - 0.84, u + 0.84]) {
      for (const j of [0, 3, 6])
        rod(
          [x, level - j * step - 0.07, lip + j * run],
          [x, level - j * step + 0.92, lip + j * run],
          0.032,
        )
      rod([x, level + 0.92, lip], [x, level + 0.92 - step * 6, front], 0.039)
      barrier(x, (front + lip) / 2, 0.055, front - lip)
    }
    box(i ? 10.08 : -0.08, -0.83, 1.72, 0.16, 1.88, 3.44, '#736961')
    barrier(i ? 10.08 : -0.08, 1.72, 0.16, 3.44)
  }
  for (const [i, u] of [2.93, 4.99, 7.05].entries()) {
    cafe(T, add, at(u, 2.28), level, angle + Math.PI * 0.5, i % 2 ? '#d7443e' : '#2366af')
    barrier(u, 2.28, 1.8, 1.32)
  }
  building.terrace = { flights, solids, center: at(5, 0), front }
  // The concrete fire escape wraps the end of the dorm wing. Two
  // switchbacks with a shared half landing and open metal inner flights.
  box(11.34, 3.66, -1.27, 0.32, 10, 2.52, stone)
  barrier(13.73, 0.88, 6.94, 1.74)
  for (const start of [level, 4.32]) {
    const rise = (start === level ? 4.32 - level : 8.6 - 4.32) / 2
    box(11.09, start - 0.17, 0.1, 2.22, 0.34, 3.12, sill)
    box(16.38, start + rise - 0.17, 0.1, 1.8, 0.34, 3.12, sill)
    for (const sign of [1, -1]) {
      const d = sign === 1 ? -0.68 : 0.91
      for (let i = 0; i < 12; i++) {
        const u = 12.2 + ((i + 0.5) * 3.28) / 12,
          y = start + rise * (sign === 1 ? (i + 1) / 12 : 2 - i / 12)
        box(u, y - 0.205, d, 3.28 / 12 + 0.006, 0.41, 1.49, sill)
      }
      const pitch = Math.atan2(rise, 3.28)
      add(
        new T.BoxGeometry(Math.hypot(rise, 3.28) + 0.06, 0.22, 1.52)
          .rotateZ(sign * pitch)
          .translate(13.84, start + rise * (sign === 1 ? 0.5 : 1.5) - 0.32, -d)
          .rotateY(angle)
          .translate(x, 0, z),
        sill,
      )
      const edge = d - sign * 0.755,
        y = start + (sign === 1 ? 0 : rise * 2)
      rod([12.19, y + 0.96, edge], [15.48, start + rise + 0.96, edge], 0.04)
      for (let i = 0; i <= 12; i++) {
        const u = 12.2 + (3.28 * i) / 12,
          h = y + (sign * rise * i) / 12
        rod([u, h, edge], [u, h + 0.96, edge], 0.018)
      }
    }
    const slope = Math.atan2(rise, 3.28)
    add(
      new T.BoxGeometry(Math.hypot(3.28, rise) + 0.08, 1.04, 0.18)
        .rotateZ(-slope)
        .translate(13.84, start + rise * 1.5 + 0.22, -1.73)
        .rotateY(angle)
        .translate(x, 0, z),
      stone,
    )
    for (const [a, b, y] of [
      [10, 12.2, start],
      [15.48, 17.28, start + rise],
    ]) {
      box((a + b) / 2, y + 0.245, 1.73, b - a, 1.04, 0.18, stone)
      fence(a, b, 1.73, y)
    }
  }
  box(11.1, 8.43, 0.1, 2.23, 0.34, 3.12, sill)
  box(11.1, 8.78, 1.73, 2.23, 0.95, 0.18, stone)
  fence(10, 12.2, 1.73, 8.6)
  box(16.66, 2.88, 0.11, 0.5, 8.22, 2.88, stone)
  box(11.36, 4.1, 0.38, 0.5, 8.94, 1.98, sill)
  for (const y of [level, 4.32]) {
    box(10.11, y + 1.39, -0.56, 0.11, 2.76, 1.43, frame)
    box(10.18, y + 1.39, -0.56, 0.052, 2.55, 1.23, '#324655')
  }
  barrier(16.66, 0.95, 0.5, 1.55)
}
