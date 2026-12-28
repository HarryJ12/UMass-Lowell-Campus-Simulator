// The Salem Street café and the recessed shop entrance occupy different
// faces of University Crossing. Coordinates along each wall grow to the left.
export function meehan(ctx, kit) {
  const { building: b, THREE: T, heightAt } = ctx,
    { points: p, wall, add } = kit
  const silver = '#b6bdbd',
    red = '#ac3e42',
    white = '#fff8e4',
    lead = '#384854'
  b.forecourt = []
  function face(j) {
    const a = p[j],
      q = p[j + 1],
      f = wall(a, q),
      dx = (q[0] - a[0]) / f.length,
      dz = (q[1] - a[1]) / f.length
    const at = (u, d) => [(a[0] + q[0]) / 2 + dx * u + dz * d, (a[1] + q[1]) / 2 + dz * u - dx * d]
    const angle = -Math.atan2(dz, dx)
    const solid = (u, d, w, t) => b.forecourt.push([...at(u, d), angle, w / 2, t / 2])
    function column(u, d, h) {
      const [x, z] = at(u, d)
      add(new T.CylinderGeometry(0.18, 0.19, h, 14).translate(x, h / 2, z), silver)
      solid(u, d, 0.38, 0.38)
    }
    function hedge(u, d, w, depth) {
      const y = heightAt(...at(u, d)) - b.base
      f.box(u, y + 0.19, d, w, 0.55, depth, '#686b64')
      solid(u, d, w, depth)
      for (let i = 0; i < w; i += 0.7) {
        const [x, z] = at(u - w / 2 + 0.34 + i, d)
        add(
          new T.IcosahedronGeometry(1, 1)
            .scale(0.63, 0.55 + 0.13 * Math.sin(i * 3), depth * 0.53)
            .translate(x, y + 0.84, z),
          i % 2 < 1 ? '#466139' : '#627841',
        )
      }
    }
    return { ...f, at, solid, column, hedge }
  }
  const cafe = face(6),
    hall = face(8),
    shop = face(9)
  // Slim coloured storefront mullions below the reflective curtain wall.
  for (let u = -12.8; u <= 13; u += 1.53)
    if (Math.abs(u) > 2.65) cafe.box(u, 2.69, 0.265, 0.074, 4.58, 0.12, red)
  cafe.box(0, 4.34, 1.12, 7.94, 0.34, 2.36, red)
  cafe.box(0, 4.99, 2.17, 7.82, 0.98, 0.09, '#303d46')
  cafe.sign('Crossroads', 7.58, 4.98, 2.23, white)
  cafe.sign('C A F E', 3.5, 4.35, 2.32, white)
  for (const side of [-1, 1]) {
    cafe.hedge(side * 8.45, 5.42, 9, 1.68)
    const [x, z] = cafe.at(side * 5.04, 0.31)
    add(
      new T.CylinderGeometry(0.49, 0.49, 0.09, 24)
        .rotateX(Math.PI / 2)
        .rotateY(Math.atan2(-0.725, -0.688))
        .translate(x, 3.12, z),
      red,
    )
    cafe.sign('CAFE', 1.04, 3.12, 0.39, white, side * 5.04)
  }
  // Campus wayfinding pylon beside the foot of the stair.
  cafe.box(5.1, 1.9, 8.21, 1.62, 3.32, 0.38, '#dadad2')
  cafe.box(5.1, 3.25, 8.21, 1.63, 0.16, 0.4, '#1f6096')
  cafe.solid(5.1, 8.21, 1.62, 0.38)
  for (const [i, name] of [
    'University Crossing',
    'Admissions',
    'Visitor Parking',
    'University Police',
  ].entries())
    cafe.sign(name, 1.52, 2.86 - i * 0.43, 8.415, lead, 5.1)

  const center = hall.length * 0.24
  hall.box(0, 4.05, 1.65, hall.length, 0.33, 3.69, silver)
  hall.box(center, 4.61, 3.32, 10.25, 0.96, 0.38, '#62727b')
  hall.sign('MEEHAN STUDENT CENTER', 10.05, 4.56, 3.53, white, center)
  hall.sign('100 MEEHAN WAY', 4.72, 3.54, 0.43, white, center)
  hall.column(center - 3.55, 3.1, 4.05)
  hall.column(center + 3.53, 3.1, 4.05)
  hall.hedge(-4.42, 4.72, 6.48, 1.28)
  shop.box(0, 4, 1.1, shop.length, 0.34, 2.31, silver)
  shop.box(0, 3.44, 0.32, shop.length, 0.79, 0.22, '#123967')
  shop.sign('RIVER HAWK SHOP', 6.6, 3.44, 0.45, white)
}
