import { patch } from './umlMark.js'
import * as T from 'three'

const cream = '#fff9ed',
  ink = '#191728',
  navy = '#112344'
export const shade = (c, k) => new T.Color(c).multiplyScalar(k)

// Horizontal elliptical sections shape the chin, jaw and cloth folds.
// Each row stores elevation, half-width, half-depth and front/back offset.
export function form(p, c, rows, x = 0, segments = 20) {
  const g = new T.LatheGeometry(
    rows.map(([y, w]) => new T.Vector2(w, y)),
    segments,
  )
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const [, w, d, z = 0] = rows[i % rows.length]
    pos.setZ(i, (pos.getZ(i) * d) / w + z)
  }
  g.computeVertexNormals()
  p.add(g, c, x, 0, 0)
}

function curve(p, c, r, points, end = 1) {
  const path = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)))
  const n = points.length * 3,
    g = new T.TubeGeometry(path, n, r, 7, false)
  if (end !== 1) {
    const pos = g.attributes.position,
      v = new T.Vector3()
    for (let i = 0; i <= n; i++) {
      const center = path.getPointAt(i / n)
      for (let j = 0; j <= 7; j++) {
        const k = i * 8 + j
        v.fromBufferAttribute(pos, k).lerp(center, (1 - end) * (i / n) ** 1.7)
        pos.setXYZ(k, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
  }
  p.add(g, c, 0, 0, 0)
}

// Face forward is -Z. The eyes sit on the cheek contour, with a separate
// upper lid and catchlight to keep the expression readable at game scale.
export function portrait(p, tail, { gender, hair, skin, coat, hat }) {
  const woman = gender === 'woman',
    dark = shade(hair, 0.64),
    glint = shade(hair, 1.43)
  const lip = new T.Color(skin).lerp(new T.Color('#852e40'), 0.61)
  form(
    p,
    skin,
    [
      [1.49, 0.009, 0.014, -0.071],
      [1.499, 0.055, 0.059, -0.065],
      [1.526, woman ? 0.094 : 0.111, 0.114, -0.04],
      [1.565, woman ? 0.133 : 0.143, 0.151, -0.025],
      [1.617, 0.157, 0.17, -0.016],
      [1.66, 0.16, 0.175, -0.01],
      [1.728, 0.162, 0.173, -0.004],
      [1.784, 0.148, 0.154],
      [1.83, 0.101, 0.113],
      [1.853, 0.01, 0.01],
    ],
    0,
    32,
  )
  for (const s of [-1, 1]) {
    p.oval(skin, s * 0.156, 1.621, -0.002, 0.029, 0.044, 0.025)
    p.oval(shade(skin, 0.71), s * 0.169, 1.62, -0.017, 0.011, 0.022, 0.009)
    if (woman) p.oval('#f8cd80', s * 0.171, 1.586, -0.019, 0.01, 0.012, 0.01)
    const x = s * 0.063,
      y = 1.649
    const eye = (col, u, v, d, w, h, l) =>
      p.add(
        new T.SphereGeometry(1, 16, 12).scale(w, h, l).rotateY(-s * 0.36),
        col,
        x + s * u,
        y + v,
        -0.173 + d,
      )
    eye(cream, 0, 0, 0, 0.033, woman ? 0.022 : 0.019, 0.009)
    eye('#59392e', -0.002, 0.001, -0.007, 0.018, 0.019, 0.007)
    eye(ink, -0.002, 0.003, -0.012, 0.012, 0.015, 0.004)
    eye('#ffffff', s * 0.005, 0.011, -0.016, 0.005, 0.005, 0.002)
    curve(
      p,
      ink,
      woman ? 0.0048 : 0.0037,
      [
        [s * 0.03, y + 0.005, -0.185],
        [s * 0.05, y + 0.02, -0.183],
        [s * 0.074, y + 0.021, -0.169],
        [s * 0.094, y + 0.012, -0.156],
        [s * 0.105, y + 0.014, -0.146],
      ],
      0.22,
    )
    curve(
      p,
      dark,
      woman ? 0.0068 : 0.009,
      [
        [s * 0.031, 1.703, -0.176],
        [s * 0.06, 1.714, -0.168],
        [s * 0.084, 1.712, -0.155],
        [s * 0.107, 1.701, -0.137],
      ],
      0.22,
    )
    if (!woman)
      curve(
        p,
        dark,
        0.022,
        [
          [s * 0.15, 1.743, -0.033],
          [s * 0.159, 1.675, -0.035],
          [s * 0.15, 1.629, -0.037],
        ],
        0.39,
      )
  }
  p.oval(skin, 0, 1.621, -0.182, 0.016, 0.03, 0.014)
  p.oval(shade(skin, 0.98), 0, 1.605, -0.191, 0.021, 0.014, 0.015)
  curve(
    p,
    lip,
    0.007,
    [
      [-0.035, 1.569, -0.173],
      [0, 1.561, -0.176],
      [0.034, 1.57, -0.173],
    ],
    0.76,
  )
  curve(
    p,
    '#532d32',
    0.0038,
    [
      [-0.041, 1.576, -0.172],
      [-0.019, 1.567, -0.177],
      [0.009, 1.566, -0.179],
      [0.041, 1.576, -0.172],
    ],
    0.48,
  )
  // Sweep the hair from a side part, keeping the hairline below the cap.
  p.oval(hair, 0, 1.733, 0.067, 0.176, 0.151, 0.139)
  p.oval(hair, 0, 1.789, 0.003, 0.18, 0.105, 0.181)
  if (woman) {
    p.oval(dark, 0, 1.658, 0.122, 0.168, 0.136, 0.105)
    for (const s of [-1, 1]) {
      curve(
        p,
        hair,
        0.056,
        [
          [0.039, 1.826, -0.111],
          [s * 0.095, 1.784, -0.119],
          [s * 0.154, 1.732, -0.064],
          [s * 0.157, 1.68, 0.07],
          [s * 0.06, 1.675, 0.192],
        ],
        0.72,
      )
      curve(
        p,
        hair,
        0.028,
        [
          [s * 0.124, 1.756, -0.1],
          [s * 0.154, 1.67, -0.076],
          [s * 0.143, 1.58, -0.06],
          [s * 0.162, 1.471, -0.086],
        ],
        0.06,
      )
      curve(
        p,
        glint,
        0.006,
        [
          [s * 0.133, 1.74, -0.116],
          [s * 0.163, 1.664, -0.099],
          [s * 0.148, 1.58, -0.078],
        ],
        0.18,
      )
    }
    p.oval(coat, 0, 1.683, 0.218, 0.078, 0.076, 0.062)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.029
      curve(
        tail,
        i % 2 ? hair : dark,
        0.046,
        [
          [x * 0.5, 0, 0],
          [x, -0.013, 0.072],
          [x * 1.14, -0.128, 0.11],
          [x * 0.91 + 0.027, -0.257, 0.102],
          [x * 0.82 + 0.032, -0.349 + 0.017 * i, 0.144],
        ],
        0.09,
      )
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = i * 0.042
      curve(
        p,
        i % 2 ? hair : glint,
        hat ? 0.029 : 0.043,
        [
          [0.116 - x * 0.42, 1.778, -0.091],
          [0.076 - x * 0.64, hat ? 1.803 : 1.872 - 0.008 * i, -0.133],
          [0.015 - x * 0.7, hat ? 1.772 : 1.844 - 0.009 * i, -0.158 + x * 0.21],
          [-0.084 - x * 0.32, 1.739 - 0.003 * i, -0.128 + x * 0.3],
        ],
        0.16,
      )
    }
  }
  if (hat) {
    form(p, coat, [
      [1.764, 0.203, 0.205],
      [1.79, 0.204, 0.208],
      [1.861, 0.187, 0.19],
      [1.914, 0.135, 0.133],
      [1.942, 0.011, 0.012],
    ])
    p.oval(navy, 0, 1.765, -0.188, 0.173, 0.014, 0.154)
    p.oval(coat, 0, 1.773, -0.188, 0.174, 0.011, 0.154)
    p.oval(navy, 0, 1.943, 0, 0.018, 0.01, 0.018)
    patch(p, 0, 1.833, -0.209, 0.077)
    for (const s of [-1, 1])
      curve(p, shade(coat, 0.68), 0.0026, [
        [0, 1.942, 0],
        [s * 0.092, 1.911, -0.102],
        [s * 0.118, 1.858, -0.154],
        [s * 0.127, 1.781, -0.163],
      ])
  }
}

export function clothing(p, { gender, skin, coat, outfit }) {
  const woman = gender === 'woman',
    jacket = outfit === 'jacket',
    rib = shade(coat, 0.65),
    w = woman ? 0.202 : 0.224
  p.beam(skin, [0, 1.372, 0], [0, 1.57, 0], 0.091, 0.073)
  form(p, coat, [
    [0.84, w - 0.017, 0.145],
    [0.915, w, 0.158],
    [0.949, w + 0.009, 0.165],
    [0.97, w, 0.16],
    [1.031, w - 0.003, 0.154],
    [1.096, w - (woman ? 0.023 : 0.005), 0.15],
    [1.254, w + 0.004, 0.164],
    [1.334, w + 0.023, 0.153],
    [1.383, w + 0.002, 0.137],
    [1.43, 0.107, 0.106],
    [1.43, 0.079, 0.088],
  ])
  form(p, jacket ? navy : rib, [
    [0.842, w, 0.16],
    [0.899, w + 0.007, 0.162],
    [0.913, w + 0.003, 0.159],
  ])
  if (jacket) {
    form(p, cream, [
      [0.866, w + 0.006, 0.163],
      [0.88, w + 0.009, 0.165],
    ])
    form(p, navy, [
      [1.389, 0.144, 0.126],
      [1.433, 0.125, 0.119],
      [1.46, 0.108, 0.106],
      [1.46, 0.087, 0.084],
    ])
    form(p, cream, [
      [1.429, 0.128, 0.122],
      [1.44, 0.124, 0.12],
    ])
    curve(p, navy, 0.012, [
      [0, 0.849, -0.16],
      [0, 0.959, -0.163],
      [0, 1.09, -0.151],
      [0, 1.25, -0.166],
      [0, 1.395, -0.137],
    ])
    for (let i = 0; i < 6; i++)
      p.oval('#c9d6e4', 0, 0.912 + i * 0.087, i === 5 ? -0.165 : -0.172, 0.008, 0.008, 0.006)
    patch(p, 0.082, 1.298, -0.161, 0.087)
  } else {
    p.oval(rib, 0, 1.388, 0.101, 0.206, 0.112, 0.149)
    p.oval(coat, 0, 1.427, 0.084, 0.19, 0.08, 0.147)
    form(p, rib, [
      [1.382, 0.165, 0.148],
      [1.411, 0.144, 0.142],
      [1.442, 0.11, 0.108],
      [1.442, 0.087, 0.089],
    ])
    for (const s of [-1, 1]) {
      curve(p, cream, 0.0053, [
        [s * 0.04, 1.415, -0.139],
        [s * 0.054, 1.343, -0.16],
        [s * 0.058, 1.229 + s * 0.018, -0.173],
      ])
      curve(p, rib, 0.006, [
        [s * 0.096, 1.085, -0.134],
        [s * 0.119, 1.021, -0.13],
        [s * 0.159, 0.96, -0.1],
      ])
    }
  }
  // Fitted webbing, padded zip pocket, pull tab and stitched U patch.
  const pack = '#1d304e',
    pocket = '#385578'
  form(p, pack, [
    [0.947, 0.026, 0.034, 0.18],
    [0.963, 0.145, 0.084, 0.184],
    [1.001, 0.18, 0.114, 0.185],
    [1.305, 0.177, 0.107, 0.181],
    [1.373, 0.139, 0.078, 0.17],
    [1.396, 0.032, 0.04, 0.165],
  ])
  form(p, pocket, [
    [0.979, 0.03, 0.015, 0.269],
    [0.995, 0.126, 0.052, 0.267],
    [1.025, 0.148, 0.069, 0.268],
    [1.125, 0.146, 0.067, 0.268],
    [1.151, 0.116, 0.051, 0.268],
    [1.16, 0.025, 0.017, 0.268],
  ])
  for (const s of [-1, 1]) {
    curve(p, navy, 0.026, [
      [s * 0.144, 1.312, 0.173],
      [s * 0.158, 1.4, 0.042],
      [s * 0.149, 1.386, -0.08],
      [s * 0.149, 1.243, -0.124],
      [s * 0.173, 1.104, -0.092],
      [s * 0.19, 1.005, 0.031],
      [s * 0.143, 1.047, 0.166],
    ])
    p.box('#73819b', s * 0.158, 1.188, -0.135, 0.05, 0.031, 0.021)
  }
  curve(p, '#95a8bf', 0.005, [
    [-0.135, 1.102, 0.297],
    [0, 1.11, 0.338],
    [0.135, 1.102, 0.297],
  ])
  p.box(cream, 0.087, 1.084, 0.328, 0.012, 0.039, 0.013)
  p.box('#195caa', 0, 1.253, 0.294, 0.115, 0.115, 0.009)
  patch(p, 0, 1.253, 0.302, 0.093)
}
