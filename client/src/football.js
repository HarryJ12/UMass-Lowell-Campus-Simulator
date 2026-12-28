import { closest } from './geom.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { soccer, hockey } from './cushing.js'

const east = { x: 143.79962, z: -249.32844, angle: Math.PI / 2 + 0.5743 }
export const pitches = [
  [soccer, 53, 33, 3.66, 2.44],
  [hockey, 45.7, 27.5, 1.83, 2.14],
  [east, 52.5, 34, 3.66, 2.44],
]
const radius = 0.21
const start = () => ({
  u: 0,
  v: 0,
  h: 0,
  a: 0,
  b: 0,
  lift: 0,
  age: 0,
  resetAt: 0,
  goal: false,
  active: false,
})
export function strike(ball, [, u, v, a, b, lift]) {
  const k = Math.min(1, 14 / Math.hypot(a, b))
  Object.assign(ball, start(), {
    u,
    v,
    a: a * k,
    b: b * k,
    lift: Math.min(2.15, lift),
    active: true,
  })
}
// A kick is one timestamped event. Replay the same 60 Hz trajectory on every device.
export function bounce(ball, [, length, width, mouth, bar]) {
  if (!ball.active) return
  if (++ball.age >= 1200) {
    Object.assign(ball, start())
    return
  }
  const previous = ball.u
  ball.u += ball.a / 60
  ball.v += ball.b / 60
  ball.lift -= 9.81 / 60
  ball.h += ball.lift / 60
  if (ball.h <= 0) {
    ball.h = 0
    ball.lift = ball.lift < -0.65 ? -ball.lift * 0.31 : 0
  }
  const speed = Math.hypot(ball.a, ball.b)
  const drag = ball.h ? 0.998 : Math.max(0, 0.993 - 0.013 / (speed || 1))
  ball.a *= drag
  ball.b *= drag
  if (
    Math.abs(previous) < length &&
    Math.abs(ball.u) >= length &&
    Math.abs(ball.v) < mouth - radius &&
    ball.h + 2 * radius < bar
  ) {
    ball.goal = true
    ball.active = false
    ball.resetAt = ball.age + 65
    ball.u = Math.sign(ball.u) * (length + 0.52)
    return true
  }
  // White lines have no collision. Use the same fence segments as the
  // player, including openings and the curved ends of the track.
  for (const edge of ball.fences || []) {
    const [x, z, d2] = closest(ball.u, ball.v, ...edge)
    if (d2 >= radius * radius || d2 === 0) continue
    const d = Math.sqrt(d2),
      nx = (ball.u - x) / d,
      nz = (ball.v - z) / d
    const toward = nx * ball.a + nz * ball.b
    if (toward >= 0) continue
    ball.u = x + radius * nx
    ball.v = z + radius * nz
    ball.a = 0.72 * ball.a - 1.04 * toward * nx
    ball.b = 0.72 * ball.b - 1.04 * toward * nz
  }
}
function football() {
  // Project twelve pentagons onto the sphere. Campus shaders supply
  // their own lighting, so use a self-shaded ball in all weather.
  const geometry = new T.SphereGeometry(radius, 40, 28)
  const points = new T.IcosahedronGeometry(1).attributes.position
  const faces = []
  const patches = new T.CircleGeometry(radius * 0.37, 5)
  for (let i = 1; i < patches.attributes.position.count; i++)
    patches.attributes.position.setZ(i, -radius * 0.033)
  const seen = new Set()
  for (let i = 0; i < points.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(points, i),
      key = v.toArray().join()
    if (seen.has(key)) continue
    seen.add(key)
    const patch = patches.clone()
    patch.setAttribute(
      'color',
      new T.Float32BufferAttribute(Array(patch.attributes.position.count * 3).fill(0.005), 3),
    )
    patch.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v))
    patch.translate(...v.multiplyScalar(radius + 0.003).toArray())
    faces.push(patch)
  }
  const skin = new T.MeshBasicMaterial({ color: 0xffffff })
  const shades = []
  for (let i = 0; i < geometry.attributes.normal.count; i++) {
    const shade = 0.84 + 0.16 * geometry.attributes.normal.getY(i)
    shades.push(shade, shade, shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  skin.vertexColors = true
  return new T.Mesh(mergeGeometries([geometry, ...faces]), skin)
}
export function sports(scene, height, player, tracks = []) {
  let goals = 0,
    hide,
    send = null
  const last = player.pos.clone(),
    model = football()
  const balls = pitches.map(([f]) => {
    const mesh = model.clone()
    scene.add(mesh)
    mesh.position.set(f.x, height(f.x, f.z) + radius, f.z)
    const c = Math.cos(f.angle),
      s = Math.sin(f.angle)
    const local = (x, z) => [(x - f.x) * c + (z - f.z) * s, (z - f.z) * c - (x - f.x) * s]
    const fences = tracks
      .filter((edge) => closest(f.x, f.z, ...edge)[2] < 110 ** 2)
      .map(([x, z, a, b]) => [...local(x, z), ...local(a, b)])
    return { mesh, c, s, fences, ...start(), stamp: 0, mine: false }
  })
  function receive(stamp, own, kick, age) {
    const b = balls[kick[0]]
    if (stamp <= b.stamp) return
    b.stamp = stamp
    if (own) return
    b.mine = false
    strike(b, kick)
    for (let i = 0; i < Math.min(1200, Math.round(age * 0.06)); i++) bounce(b, pitches[kick[0]])
    if (b.goal) Object.assign(b, start())
  }
  function step() {
    const { pos, state } = player,
      dx = pos.x - last.x,
      dz = pos.z - last.z,
      speed = 60 * Math.hypot(dx, dz)
    last.copy(pos)
    balls.forEach((ball, i) => {
      const { mesh, c, s } = ball,
        [f] = pitches[i]
      const x = pos.x - mesh.position.x,
        z = pos.z - mesh.position.z
      if (
        !state.bus &&
        state.mode !== 'Jetpack' &&
        speed > 0.6 &&
        speed < 32 &&
        x * x + z * z < 0.84 &&
        x * dx + z * dz < 0 &&
        Math.abs(pos.y + radius - mesh.position.y) < 0.74 &&
        (!ball.active || ball.age > 15)
      ) {
        const power = Math.min(14, 2 + speed * 1.12),
          p = (power * 60) / speed
        const kick = [
          i,
          ball.u,
          ball.v,
          (dx * c + dz * s) * p,
          (dz * c - dx * s) * p,
          Math.min(2.15, power * 0.16),
        ]
        strike(ball, kick)
        ball.mine = true
        send = kick
      }
      if (bounce(ball, pitches[i]) && ball.mine) {
        const toast = document.getElementById('goalToast')
        toast.textContent = 'Goal!  ·  ' + ++goals + (goals === 1 ? ' goal' : ' goals')
        toast.hidden = false
        clearTimeout(hide)
        hide = setTimeout(() => (toast.hidden = true), 3000)
        toast.animate(
          [{ transform: 'scale(.72)' }, { transform: 'scale(1.1)' }, { transform: 'none' }],
          { duration: 330 },
        )
      }
      if (ball.goal && ++ball.age > ball.resetAt) Object.assign(ball, start())
      const X = f.x + ball.u * c - ball.v * s,
        Z = f.z + ball.u * s + ball.v * c
      if (ball.active) {
        mesh.rotation.x += (Z - mesh.position.z) / radius
        mesh.rotation.z -= (X - mesh.position.x) / radius
      }
      mesh.position.set(X, height(X, Z) + radius + ball.h, Z)
    })
  }
  return {
    step,
    receive,
    pending: () => !!send,
    take() {
      const k = send
      send = null
      return k
    },
  }
}
