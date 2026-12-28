// Metal café sets at McGauvran and the Fox dining terrace. Supply a local
// origin and feed the parts to the building's existing geometry batch.
export function cafe(T, add, [x, z], y, angle, enamel) {
  const silver = '#c5cdcc',
    steel = '#839196'
  function part(geometry, c, u, h, v, turn = 0) {
    add(geometry.rotateY(turn).translate(u, h, v).rotateY(angle).translate(x, y, z), c)
  }
  function round(r, h, t, c) {
    part(new T.CylinderGeometry(r, r, t, 18), c, 0, h, 0)
  }
  round(0.33, 0.042, 0.084, steel)
  round(0.06, 0.39, 0.7, silver)
  round(0.515, 0.755, 0.067, silver)
  round(0.491, 0.795, 0.025, '#848e92')
  for (const turn of [0, 2.28, 4.28]) {
    function slat(u, h, v, w, t, d, c) {
      const g = new T.BoxGeometry(w, t, d).translate(u, 0, 0.81 + v)
      part(g, enamel || c, 0, h, 0, turn)
    }
    for (const s of [-1, 1]) {
      slat(s * 0.213, 0.233, -0.18, 0.038, 0.46, 0.038, steel)
      slat(s * 0.213, 0.467, 0.18, 0.038, 0.934, 0.038, silver)
    }
    slat(0, 0.467, 0, 0.478, 0.046, 0.436, steel)
    for (let i = 0; i < 4; i++) slat(0, 0.643 + 0.089 * i, 0.18, 0.446, 0.057, 0.028, silver)
  }
}
