import { patch } from './umlMark.js'
import { clothing, portrait, form, shade } from './studentDesign.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint, solidMaterial } from './look.js'

const material = solidMaterial()
const navy = '#192644',
  white = '#fff6e1',
  denim = '#334762',
  black = '#19222f'
export function pieces() {
  const geometries = []
  function add(geo, color, x, y, z) {
    const g = geo.index ? geo.toNonIndexed() : geo
    geometries.push(paint(g.translate(x, y, z), color))
  }
  function oval(c, x, y, z, w, h, d) {
    add(new T.SphereGeometry(1, 14, 10).scale(w, h, d), c, x, y, z)
  }
  function beam(c, a, b, r, r2 = r) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      axis = end.clone().sub(start)
    const g = new T.CylinderGeometry(r2, r, axis.length(), 10)
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()),
    )
    add(g, c, ...start.lerp(end, 0.5).toArray())
  }
  function box(c, x, y, z, w, h, d) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  function mesh() {
    return new T.Mesh(mergeGeometries(geometries), material)
  }
  return { add, oval, beam, box, mesh }
}

const cloth = solidMaterial()
cloth.defines.STUDENT = 1
// Apply once at the feet of each world rig, including any attached gear.
// The character editor displays the original model in its own camera.
export const characterScale = 0.7

export function student(style) {
  const root = new T.Group(),
    torso = new T.Group(),
    limbs = []
  const { skin, coat } = style
  const woman = style.gender === 'woman',
    jacket = style.outfit === 'jacket'
  const trousers = woman ? '#26304b' : denim,
    sleeveColor = jacket ? white : coat
  const p = pieces(),
    face = pieces(),
    tail = pieces()
  clothing(p, style)
  portrait(face, tail, style)
  const head = face.mesh()
  head.geometry.translate(0, -1.51, 0)
  head.position.y = 1.51
  torso.add(head)
  if (woman) {
    const pony = tail.mesh()
    pony.position.set(0, 0.173, 0.227)
    head.add(pony)
  }
  for (const side of [-1, 1]) {
    const hip = new T.Group(),
      knee = new T.Group(),
      arm = new T.Group(),
      elbow = new T.Group()
    hip.position.set(side * (woman ? 0.092 : 0.103), 0.866, 0)
    knee.position.set(0, -0.391, 0)
    arm.position.set(side * (woman ? 0.213 : 0.238), 1.336, 0)
    elbow.position.set(0, -0.296, 0)
    const thigh = pieces(),
      shin = pieces(),
      sleeve = pieces(),
      wrist = pieces()
    const width = woman ? 0.095 : 0.107
    form(thigh, trousers, [
      [-0.403, 0.071, 0.075],
      [-0.365, 0.078, 0.083],
      [-0.28, 0.082, 0.088],
      [-0.08, width, 0.116],
      [0.005, width, 0.12],
      [0.061, 0.07, 0.078],
    ])
    thigh.oval(trousers, 0, -0.384, 0, 0.079, 0.078, 0.081)
    form(shin, trousers, [
      [-0.352, 0.057, 0.056],
      [-0.304, 0.067, 0.063],
      [-0.272, 0.063, 0.067],
      [-0.12, 0.076, 0.081, 0.01],
      [-0.04, 0.075, 0.075],
      [0, 0.078, 0.078],
    ])
    shin.beam(navy, [0, -0.322, 0], [0, -0.36, 0], 0.065)
    // Low-profile sneakers with a separate sole, laces and heel tab.
    form(shin, white, [
      [-0.474, 0.054, 0.123, -0.047],
      [-0.472, 0.079, 0.153, -0.047],
      [-0.444, 0.081, 0.156, -0.05],
      [-0.435, 0.075, 0.152, -0.048],
    ])
    shin.oval('#d7e1ed', 0, -0.433, -0.052, 0.079, 0.044, 0.147)
    shin.oval(navy, 0, -0.399, -0.016, 0.076, 0.058, 0.112)
    shin.box(coat, 0, -0.393, 0.093, 0.053, 0.058, 0.013)
    for (let j = 0; j < 3; j++)
      shin.box(white, 0, -0.357 - 0.011 * j, -0.087 - j * 0.019, 0.084, 0.009, 0.013)
    const radius = woman ? 0.082 : 0.094
    sleeve.oval(sleeveColor, 0, -0.011, 0, radius, 0.092, 0.097)
    form(sleeve, sleeveColor, [
      [-0.307, 0.073, 0.073],
      [-0.262, 0.079, 0.078],
      [-0.236, 0.074, 0.072],
      [-0.201, 0.081, 0.082],
      [-0.101, radius, 0.087],
      [0, radius, 0.092],
      [0.062, 0.055, 0.062],
    ])
    if (jacket)
      for (const y of [-0.173, -0.198]) sleeve.beam(coat, [0, y, 0], [0, y + 0.013, 0], 0.089)
    wrist.oval(sleeveColor, 0, 0, 0, 0.074, 0.075, 0.078)
    form(wrist, sleeveColor, [
      [-0.241, 0.054, 0.055],
      [-0.212, 0.069, 0.066],
      [-0.191, 0.064, 0.064],
      [-0.166, 0.069, 0.068],
      [-0.074, 0.076, 0.076],
      [0, 0.073, 0.074],
    ])
    wrist.beam(jacket ? coat : shade(coat, 0.68), [0, -0.219, 0], [0, -0.267, 0], 0.059, 0.054)
    wrist.oval(skin, 0, -0.306, -0.003, 0.043, 0.073, 0.049)
    wrist.oval(skin, -side * 0.026, -0.3, -0.038, 0.022, 0.039, 0.023)
    hip.add(thigh.mesh(), knee)
    knee.add(shin.mesh())
    arm.add(sleeve.mesh(), elbow)
    elbow.add(wrist.mesh())
    root.add(hip)
    torso.add(arm)
    limbs.push({ hip, knee, arm, elbow, side })
  }
  torso.add(p.mesh())
  root.add(torso)
  root.traverse((o) => {
    if (o.isMesh) o.material = cloth
  })
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({
      color: 0x162034,
      opacity: 0.28,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.set(0.31, 0.208, 1)
  shadow.position.set(0, 0.012, -0.027)
  root.add(shadow)
  // During a roll the contact moves from soles to hands to back and feet.
  // Project the visible vertices onto the ground normal only during the clip.
  function plantRoll(progress) {
    const pivot = root.parent.parent
    pivot.updateWorldMatrix(true, true)
    const floor = pivot.parent.matrixWorld.elements[13]
    let low = Infinity
    root.traverseVisible((obj) => {
      if (!obj.isMesh) return
      const v = obj.geometry.attributes.position.array,
        m = obj.matrixWorld.elements
      for (let i = 0; i < v.length; i += 3)
        low = Math.min(low, v[i] * m[1] + v[i + 1] * m[5] + v[i + 2] * m[9] + m[13])
    })
    // Convert the world-space contact correction back to local rig units.
    pivot.position.y += (floor - low + 0.003) / pivot.parent.matrixWorld.elements[5]
    // Keep the contact shadow on the turf while the body folds over it.
    shadow.visible = true
    shadow.position.set(0, 0.014 - pivot.position.y, 0)
    shadow.quaternion.copy(pivot.quaternion).invert()
    shadow.position.applyQuaternion(shadow.quaternion)
    shadow.position.y += 0.91
    shadow.rotateX(-Math.PI / 2)
    shadow.scale.set(0.35, 0.26 + 0.26 * Math.sin(Math.PI * progress), 1)
  }
  let elapsed = 0
  function animate(state, pace, dt) {
    const bike = state.mode === 'Bike',
      scoot = state.mode === 'Scooter',
      ride = bike || scoot
    const flying = state.mode === 'Jetpack'
    shadow.visible = !flying && state.ground && !state.tumble
    const phase = state.phase * Math.PI * 2
    elapsed += dt
    const breathe = Math.sin(elapsed * 2.18)
    const bounce = flying
      ? 0.028 * breathe
      : ride
        ? 0
        : Math.abs(Math.cos(phase)) * pace * 0.027 + 0.004 * breathe * (1 - pace)
    const landing = ride && state.ground ? state.landing || 0 : 0
    torso.position.y = bounce + (bike ? 0.035 : scoot ? 0.14 : 0) - 0.055 * landing
    const brace = state.brace || 0,
      tuck = state.tuck || 0,
      release = state.releaseBars || 0
    torso.rotation.x = flying
      ? -0.05 - 0.32 * pace
      : (bike ? -0.24 : -(state.sprint ? 0.112 : 0.036) * pace) + (ride ? -0.085 : 0.13) * brace
    torso.rotation.x -= 0.52 * tuck + 0.1 * landing
    torso.position.z = -Math.sin(torso.rotation.x) * 0.92
    torso.rotation.y = ride || flying ? 0 : Math.sin(phase) * pace * 0.105
    torso.rotation.z = ride || flying ? 0 : 0.024 * Math.cos(phase) * pace
    head.rotation.x = -0.76 * tuck - torso.rotation.x * 0.83 + 0.018 * breathe - 0.17 * brace
    head.rotation.y = -torso.rotation.y * 0.69 + 0.041 * Math.sin(elapsed * 0.84) * (1 - pace)
    const roll = state.roll,
      fall = state.drop || 0,
      gather = state.gather || 0
    const rise = roll ? T.MathUtils.smoothstep(state.tumble, 0.76, 1) : 0
    if (roll) {
      const [, , fold, , , , , twist] = roll
      torso.rotation.set(
        T.MathUtils.lerp(-fold, torso.rotation.x, rise),
        T.MathUtils.lerp(twist, torso.rotation.y, rise),
        T.MathUtils.lerp(-twist * 0.33, torso.rotation.z, rise),
        'XZY',
      )
      const waist = new T.Vector3(0, 0.866, 0)
      torso.position.copy(waist).sub(waist.applyQuaternion(torso.quaternion))
      torso.position.y += bounce * rise
      head.rotation.x = T.MathUtils.lerp(-0.79 * fold, head.rotation.x, rise)
      head.rotation.y = T.MathUtils.lerp(-0.7 * twist, head.rotation.y, rise)
    } else if (fall) {
      torso.rotation.x = -0.12 * fall - 0.22 * gather
      torso.position.z = -Math.sin(torso.rotation.x) * 0.866
      head.rotation.x = -0.1 * fall - 0.17 * gather
    }
    if (woman) {
      const pony = head.children[0]
      pony.rotation.x = -0.105 + 0.067 * breathe - 0.13 * pace * Math.sin(phase * 2)
      pony.rotation.z = 0.095 * Math.sin(elapsed * 1.65) + 0.23 * pace * Math.sin(phase)
    }
    const smooth = (joint, value) =>
      (joint.rotation.x += (value - joint.rotation.x) * (1 - Math.exp(-dt * 22)))
    for (const { side, hip, knee, arm, elbow } of limbs) {
      const swing = side * Math.sin(phase) * pace
      hip.rotation.z = arm.rotation.y = 0
      if (roll) {
        const [, , , thigh, bend, reach, curl, twist, stride, spread] = roll
        hip.position.y = 0.866 + bounce * rise
        hip.rotation.x = thigh + side * stride + rise * (0.58 * swing + 0.14 * pace)
        hip.rotation.z = side * 0.145 * roll[2]
        knee.rotation.x =
          bend - side * stride * 0.67 - rise * 0.86 * Math.max(0, side * Math.cos(phase)) * pace
        arm.rotation.x = reach + side * twist * 0.63 - rise * 0.49 * swing
        arm.rotation.y = -side * twist * 0.54
        arm.rotation.z = side * (spread + rise * 0.026 * pace)
        elbow.rotation.x = curl - side * twist * 0.42 + rise * pace * (state.sprint ? 0.68 : 0.17)
        continue
      }
      if (flying) {
        hip.position.y = 0.866 + bounce
        smooth(hip, 0.12 + side * 0.082 - 0.33 * pace)
        smooth(knee, -0.41 - 0.35 * pace + side * 0.075 * breathe)
        arm.rotation.z = side * (0.29 + 0.13 * pace)
        smooth(arm, -0.29 - 0.32 * pace)
        smooth(elbow, 0.84 + 0.14 * pace)
        continue
      }
      if (fall) {
        hip.position.y = 0.866
        arm.rotation.z = side * (0.1 + 1.15 * fall - 0.82 * gather)
        smooth(hip, 0.49 + side * 0.18 + 0.08 * gather)
        smooth(knee, -0.78 - 0.09 * gather)
        smooth(arm, 0.36 * fall + 0.23 * gather)
        smooth(elbow, 0.32)
        continue
      }
      const drop = 0.866 + 0.035 - 0.32 - 0.12 - side * 0.159 * Math.cos(phase) - 0.055 * landing
      const reach = 0.062 + side * 0.159 * Math.sin(phase)
      const bend = Math.acos(
        T.MathUtils.clamp(
          (drop * drop + reach * reach - 0.391 ** 2 - 0.404 ** 2) / (2 * 0.391 * 0.404),
          -1,
          1,
        ),
      )
      hip.position.y = 0.866 + torso.position.y
      smooth(
        hip,
        1.1 * tuck +
          (bike
            ? Math.atan2(reach, drop) + bend * 0.51
            : scoot
              ? side * 0.2 + 0.31 * landing
              : state.ground
                ? 0.58 * swing + 0.14 * pace
                : 0.64 + side * 0.32),
      )
      smooth(
        knee,
        -1.25 * tuck +
          (bike
            ? -bend
            : scoot
              ? -0.12 - 0.62 * landing
              : state.ground
                ? -0.1 - 0.86 * Math.max(0, side * Math.cos(phase)) * pace
                : -0.91),
      )
      arm.rotation.z = side * (ride ? 0.025 + 0.8 * release : 0.069 + 0.026 * pace)
      smooth(
        arm,
        state.react
          ? 1.12
          : ride
            ? (bike ? 0.51 : 0.36) - 0.17 * brace
            : T.MathUtils.lerp(-0.49 * swing - 0.16, 0.85, brace),
      )
      smooth(
        elbow,
        state.react
          ? 0.95
          : ride
            ? (bike ? 0.7 : 0.75) + 0.32 * brace
            : 0.34 + pace * (state.sprint ? 0.68 : 0.17) + 0.53 * brace,
      )
    }
    if (roll) plantRoll(state.tumble)
    else if (shadow.scale.x !== 0.31) {
      shadow.position.set(0, 0.012, -0.027)
      shadow.rotation.set(-Math.PI / 2, 0, 0)
      shadow.scale.set(0.31, 0.208, 1)
    }
  }
  return { root, torso, animate }
}

export function cycle(bike) {
  const p = pieces(),
    color = bike ? '#f3a334' : '#27c6b5',
    r = bike ? 0.337 : 0.113,
    L = bike ? 0.56 : 0.49
  const group = new T.Group(),
    wheels = [],
    crank = new T.Group()
  const bar = new T.Group(),
    deck = new T.Group()
  group.bar = bar
  group.deck = deck
  bar.position.set(0, 1.037, -0.398)
  deck.position.z = -L
  for (const z of [-L, L]) {
    const p = pieces()
    p.add(new T.TorusGeometry(r, 0.032, 7, 30).rotateY(Math.PI / 2), black, 0, r + 0.035, z)
    p.add(new T.TorusGeometry(r - 0.034, 0.011, 5, 26).rotateY(Math.PI / 2), white, 0, r + 0.035, z)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 8,
        dy = (r - 0.03) * Math.cos(a),
        dz = (r - 0.03) * Math.sin(a)
      p.beam('#8296a5', [0, r + 0.035 - dy, z - dz], [0, r + 0.035 + dy, z + dz], 0.004)
    }
    const disk = p.mesh()
    disk.geometry.translate(0, -r - 0.035, -z)
    disk.position.set(0, r + 0.035, z)
    if (!bike && z > 0) {
      deck.add(disk)
      disk.position.z += L
    } else group.add(disk)
    wheels.push(disk)
  }
  if (bike) {
    const pedals = pieces()
    for (const side of [-1, 1]) {
      pedals.beam(navy, [side * 0.08, 0, 0], [side * 0.08, side * 0.159, 0], 0.018)
      pedals.box(black, side * 0.125, side * 0.159, 0, 0.11, 0.025, 0.065)
    }
    crank.position.set(0, 0.32, 0)
    crank.add(pedals.mesh())
    group.add(crank)
    const frame = [
      [0, 0.37, L],
      [0, 0.77, 0.09],
      [0, 0.32, 0],
      [0, 0.37, L],
      [0, 0.77, 0.09],
      [0, 0.74, -0.429],
      [0, 0.32, 0],
    ]
    frame.slice(1).forEach((end, i) => p.beam(color, frame[i], end, 0.026))
    p.oval(black, 0, 0.813, 0.104, 0.1, 0.037, 0.16)
  } else {
    const board = pieces()
    board.box(navy, 0, 0.121, L, 0.21, 0.081, 1)
    deck.add(board.mesh())
  }
  p.beam(color, [0, r + 0.035, -L], [0, 1.037, -0.398], 0.029)
  const handles = pieces()
  handles.beam(black, [-0.32, 0, 0], [0.32, 0, 0], 0.028)
  for (const side of [-1, 1])
    handles.beam(black, [side * 0.22, 0, 0], [side * 0.32, 0, 0.05], 0.033)
  bar.add(handles.mesh())
  group.add(bar, deck, p.mesh())
  group.roll = (distance, phase) => {
    for (const wheel of wheels) wheel.rotation.x -= distance / (r + 0.032)
    crank.rotation.x = -phase * Math.PI * 2
  }
  return group
}

// Two outboard turbines clip onto the student's existing backpack harness.
// Keep the metal body and the luminous, pulsing exhaust in separate batches.
const exhaustMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  vertexShader: `varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;
 void main(){
   float strength=smoothstep(.0,.94,v.y);
   gl_FragColor=vec4(mix(vec3(.01,.35,1.),vec3(.54,.96,1.),strength)*1.7,strength*.68);
   #include <colorspace_fragment>
 }`,
})
export function jetpack() {
  const p = pieces(),
    metal = '#c3d4de',
    steel = '#465777',
    blue = '#1760bb',
    glow = '#72ecff'
  p.box(navy, 0, 1.18, 0.288, 0.45, 0.39, 0.149)
  p.box(steel, 0, 1.18, 0.372, 0.242, 0.35, 0.06)
  p.box(blue, 0, 1.226, 0.41, 0.21, 0.195, 0.025)
  patch(p, 0, 1.226, 0.425, 0.136)
  for (let i = 0; i < 3; i++)
    p.box(i === 0 ? glow : navy, 0, 1.042 + i * 0.029, 0.407, 0.157, 0.014, 0.02)
  const plumes = []
  for (const side of [-1, 1]) {
    const x = side * 0.233
    p.beam(steel, [side * 0.128, 1.28, 0.246], [x, 1.432, 0.304], 0.043)
    p.oval(metal, x, 1.398, 0.321, 0.107, 0.091, 0.107)
    const ring = (start, end, r, t, c) => p.beam(c, [x, start, 0.321], [x, end, 0.321], r, t)
    ring(1.019, 1.406, 0.105, 0.105, metal)
    ring(1.189, 1.342, 0.109, 0.109, blue)
    ring(1.363, 1.402, 0.112, 0.112, navy)
    ring(1.089, 1.13, 0.11, 0.11, steel)
    ring(0.965, 1.027, 0.085, 0.112, navy)
    ring(0.934, 0.976, 0.086, 0.086, glow)
    ring(0.854, 0.942, 0.117, 0.087, steel)
    ring(0.842, 0.879, 0.121, 0.121, navy)
    ring(0.833, 0.846, 0.089, 0.098, glow)
    const flame = new T.Mesh(
      new T.CylinderGeometry(0.081, 0.005, 1, 14, 1, true).translate(0, -0.5, 0),
      exhaustMaterial,
    )
    flame.position.set(x, 0.84, 0.321)
    plumes.push(flame)
  }
  const root = p.mesh()
  root.name = 'Jetpack'
  root.visible = false
  root.add(...plumes)
  let time = 0
  function thrust(dt, speed, lift) {
    time += dt
    for (const [i, flame] of plumes.entries()) {
      flame.scale.y =
        0.37 +
        speed * 0.23 +
        lift * 0.17 +
        0.046 * Math.sin(31 * time + i * 3) +
        0.025 * Math.sin(49 * time + i)
      flame.rotation.x = -0.09 - speed * 0.17
    }
  }
  return { root, thrust }
}
