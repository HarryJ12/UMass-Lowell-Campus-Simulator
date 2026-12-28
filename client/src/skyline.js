// Visible beyond the main campus. Roof centres and rises use local class 6
// survey peaks. Secondary detailing is estimated from exterior photographs.
import * as T from 'three'

export const finishes = {
  w127798950: '#a59b8b',
  w127798987: '#9c9489',
  w214328470: '#867d77',
  w214328085: '#a66750',
  w98059986: '#984d3c',
  r3587819: '#cebba1',
  r3587819_1: '#cebba1',
}
const peaks = {
  //          x      z      yaw    half width  rise
  w127798987: [451, 242, -0.59, 4.73, 34.7],
  w214328470: [95.6, 339, 0.177, 3.52, 32.7],
  w127798950: [383.6, 219, -0.56, 5.55, 12.4],
  w214328085: [214.3, 307, 0.177, 4.6, 3.55],
}

// Append to the same static batches as the rest of the street. The tower
// walls, stone belts, clock dials and lanterns need no update or draw loop.
export function skylinePeak(B, id, top, rgb) {
  const peak = peaks[id]
  if (!peak) return top
  const [x, z, yaw, r, h] = peak,
    stone = finishes[id],
    trim = '#c9bfae',
    copper = '#547f77'
  function part(g, color, y, u = 0, v = 0, side = 0) {
    const angle = yaw + (side * Math.PI) / 2
    g.translate(u, y, -v).rotateY(angle).translate(x, top, z)
    const p = g.attributes.position,
      idx = g.index.array,
      c = rgb(color)
    const a = new T.Vector3(),
      b = new T.Vector3(),
      q = new T.Vector3(),
      n = new T.Vector3()
    for (let j = 0; j < idx.length; j += 3) {
      a.fromBufferAttribute(p, idx[j])
      b.fromBufferAttribute(p, idx[j + 1])
      q.fromBufferAttribute(p, idx[j + 2])
      T.Triangle.getNormal(a, b, q, n)
      B.tri([[a.toArray()], [b.toArray()], [q.toArray()]], n.toArray(), c, [0, -1])
    }
  }
  const belt = (a, b, w, color) => part(new T.BoxGeometry(w * 2, b - a, w * 2), color, (a + b) / 2)
  if (id === 'w214328085') {
    part(
      new T.SphereGeometry(r, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1),
      copper,
      0,
    )
  } else if (id === 'w127798950') {
    belt(-0.1, 3, r, stone)
    part(new T.ConeGeometry(r * 1.48, h - 3, 4).rotateY(Math.PI / 4), '#535662', (h + 3) / 2)
  } else {
    const clock = id === 'w127798987',
      base = clock ? 21.8 : 12.2
    belt(-0.15, base, r, stone)
    for (const y of [base - 9, base - 6, base - 0.45]) belt(y, y + 0.5, r + 0.29, trim)
    for (let s = 0; s < 4; s++) {
      for (const u of [-r * 0.48, 0, r * 0.48]) {
        part(new T.BoxGeometry(r * 0.31, 4.21, 0.13), '#32383b', base - 3.35, u, r, s)
        part(new T.CircleGeometry(r * 0.155, 12), '#32383b', base - 1.27, u, r + 0.08, s)
      }
      if (clock) {
        for (const [size, d, c] of [
          [2.56, 0.05, '#45463f'],
          [2.24, 0.1, '#eee2c8'],
        ])
          part(new T.CircleGeometry(size, 24), c, base - 12.5, 0, r + d, s)
        for (const a of [0.94, -1.17])
          part(
            new T.BoxGeometry(0.18, 1.88, 0.11).translate(0, 0.85, 0).rotateZ(a),
            '#393730',
            base - 12.5,
            0,
            r + 0.16,
            s,
          )
      }
      const l = clock ? 3.39 : 4.5
      part(new T.ConeGeometry(0.76, l, 8), copper, base + l / 2, r - 0.42, r - 0.42, s)
    }
    part(
      new T.ConeGeometry(r * (clock ? 1.47 : 1.09), h - base, clock ? 4 : 8).rotateY(Math.PI / 4),
      copper,
      (h + base) / 2,
    )
  }
  return top + h
}
