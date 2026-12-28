// Name, pitch and yaw turns, bar and deck turns, bank and optional barrel roll.
export const tricks = {
  Bike: [
    ['Tabletop', 0, 0, 0, 0, 1.26],
    ['Barspin', 0, 0, 1],
    ['Backflip', 1],
    ['360° Spin', 0, 1],
    ['Front Flip', -1],
    ['Truck Driver', 0, 1, 1],
    ['X-Up', 0, 0, 0, 0, 0.32],
    ['Backflip Barspin', 1, 0, 1],
    ['Double Barspin', 0, 0, -2],
    ['Cork 360', 1, 1, 0, 0, 0.9],
    ['Turndown', 0, 0, 0, 0, -1.18],
    ['720° Spin', 0, -2],
    ['Barrel Roll', 0, 0, 0, 0, 0, 1],
    ['Flair', 1, -1, 0, 0, -0.6],
  ],
  Scooter: [
    ['Tailwhip', 0, 0, 0, 1],
    ['360° Spin', 0, 1],
    ['Barspin', 0, 0, 1],
    ['Front Flip', -1],
    ['Heelwhip', 0, 0, 0, -1],
    ['Backflip', 1],
    ['Double Whip', 0, 0, 0, 2],
    ['Whip Bar', 0, 0, 1, -1],
    ['Bri Flip', 0, 0, 0, 0, 1.3],
    ['Buttercup', 0, 0, -1, 2, 0.45],
    ['Full Whip', 0, 0, 1, 1],
    ['720° Spin', 0, -2],
    ['Flip Whip', 1, 0, 0, 1],
    ['360° Heelwhip', 0, -1, 0, -1],
  ],
}
// Walk-only breakfall. Times are fractions of the same clip for local and
// network players. Angles are relative to the pelvis, in radians.
export const rollDuration = 0.55
const rollKeys = [
  // time, pitch, fold, thigh, knee, reach, elbow, twist, stride, arm spread
  [0, 0, 0.34, 0.57, -0.87, 0.59, 0.32, 0, 0.18, 0.43],
  [0.09, 0.15, 0.78, 1.02, -1.6, 0.96, 0.32, 0.1, 0.18, 0.22],
  [0.18, 0.61, 0.98, 1.2, -1.9, 1.38, 0.55, 0.22, 0.21, 0.15],
  [0.27, 1.28, 1.24, 1.29, -2.2, 1.39, 1.4, 0.55, 0.16, 0.16],
  [0.36, 2.23, 1.38, 1.4, -2.4, 0.68, 1.8, 0.65, 0.1, 0.25],
  [0.45, 3.13, 1.31, 1.57, -2.4, 0.55, 1.7, 0.46, 0.1, 0.27],
  [0.53, 4.06, 1.08, 1.74, -2.5, 0.56, 1.5, 0.32, 0.12, 0.31],
  [0.61, 5.05, 0.97, 1.89, -2.5, 1.16, 0.67, 0.03, 0.19, 0.43],
  [0.72, 5.96, 0.86, 1.65, -2.3, 1.29, 0.43, -0.16, 0.23, 0.36],
  [0.82, 6.22, 0.6, 1.22, -1.9, 0.75, 0.45, -0.12, 0.18, 0.22],
  [1, 2 * Math.PI, 0, 0, -0.1, -0.16, 0.34, 0, 0, 0.07],
]
function rollPose(r) {
  let i = 0
  while (i < rollKeys.length - 2 && rollKeys[i + 1][0] < r) i++
  const a = rollKeys[Math.max(0, i - 1)],
    b = rollKeys[i],
    c = rollKeys[i + 1],
    d = rollKeys[Math.min(i + 2, rollKeys.length - 1)]
  const step = c[0] - b[0],
    u = (r - b[0]) / step
  // Cubic interpolation maintains momentum through the shoulder contact.
  return b.map((v, k) => {
    const m = ((c[k] - a[k]) * step) / (c[0] - a[0]),
      n = ((d[k] - v) * step) / (d[0] - b[0])
    return v + (c[k] - v) * u * u * (3 - 2 * u) + u * (1 - u) * (m * (1 - u) - n * u)
  })
}
export function pose(st, pivot, bike, scooter) {
  const [name, pitch = 0, yaw = 0, bar = 0, whip = 0, bank = 0, barrel = 0] =
    tricks[st.mode]?.[st.trickIndex] || []
  const t = st.progress || 0,
    spin = 2 * Math.PI * t * t * (3 - 2 * t),
    arc = Math.sin(t * Math.PI)
  const roll = (st.roll = st.mode === 'Walk' && st.tumble ? rollPose(st.tumble) : null)
  pivot.rotation.set(
    roll ? -roll[1] : pitch * spin,
    yaw * spin,
    roll ? roll[7] * 0.52 : barrel * spin,
    'YXZ',
  )
  pivot.position.y = 0.91
  st.tuck = whip || pitch || barrel ? 0.86 * arc : 0
  st.releaseBars = bar ? arc : 0
  bike.rotation.z = scooter.rotation.z = bank * arc
  bike.rotation.y = st.grind ? 0.17 : 0
  scooter.rotation.y = st.grind ? 0.68 : 0
  scooter.rotation.x = name === 'Bri Flip' ? spin : 0
  bike.bar.rotation.y = scooter.bar.rotation.y =
    bar * spin + (name === 'X-Up' ? Math.PI : name === 'Turndown' ? -1.48 : 0) * arc
  scooter.deck.rotation.y = whip * spin
}
