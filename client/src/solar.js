// Apparent solar longitude and equation of time, local civil input, east/up/south output.
const rad = Math.PI / 180,
  s = (x) => Math.sin(x * rad),
  c = (x) => Math.cos(x * rad)
const eastern = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/New_York',
})
function clock(date, minute) {
  const utc = Date.parse(date + 'T00:00:00Z') / 60000
  let offset = 300
  for (let i = 0; i < 2; i++) {
    const at = utc + minute + offset
    offset = ((Math.floor(at / 60) - Number(eastern.format(at * 60000)) + 24) % 24) * 60
  }
  return { offset, days: (utc + minute + offset) / 1440 - 10957.5 }
}
// Low-order geocentric lunar orbit. Intended as a visual approximation.
export function lunar(date, minute) {
  const { days: d } = clock(date, minute),
    l = 218.316 + 13.176396 * d
  const lon = l + 6.289 * s(134.963 + 13.064993 * d),
    lat = 5.128 * s(93.272 + 13.22935 * d)
  const x = c(lat) * c(lon),
    y = c(lat) * s(lon) * c(23.439) - s(lat) * s(23.439)
  const z = c(lat) * s(lon) * s(23.439) + s(lat) * c(23.439)
  const angle = (280.460618 + 360.98564737 * d - 71.3195) % 360
  const meridian = x * c(angle) + y * s(angle),
    east = y * c(angle) - x * s(angle)
  return {
    starAngle: angle * rad,
    moon: [east, z * s(42.6485) + meridian * c(42.6485), meridian * s(42.6485) - z * c(42.6485)],
  }
}
export function solar(date, minute) {
  const { offset, days } = clock(date, minute),
    t = days / 36525
  const L = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360
  const M = 357.52911 + t * (35999.05029 - 0.0001537 * t),
    e = 0.016708634 - 0.000042037 * t
  const omega = 125.04 - 1934.136 * t,
    ob = 23.439291 - 0.0130042 * t + 0.00256 * c(omega)
  const lambda =
    L +
    (1.914602 - 0.004817 * t) * s(M) +
    0.019993 * s(2 * M) +
    0.000289 * s(3 * M) -
    0.00569 -
    0.00478 * s(omega)
  const dec = Math.asin(s(ob) * s(lambda)) / rad,
    y = Math.tan((ob * rad) / 2) ** 2
  const eq =
    (4 / rad) *
    (y * s(2 * L) -
      2 * e * s(M) +
      4 * e * y * s(M) * c(2 * L) -
      0.5 * y * y * s(4 * L) -
      1.25 * e * e * s(2 * M))
  const H = (minute + offset + eq) / 4 - 71.3195 - 180,
    p = 42.6485
  return [
    -c(dec) * s(H),
    s(p) * s(dec) + c(p) * c(dec) * c(H),
    s(p) * c(dec) * c(H) - c(p) * s(dec),
  ]
}
export function horizon(date, evening) {
  let a = evening ? 720 : 0,
    b = a + 720
  for (let i = 0; i < 16; i++) {
    const m = (a + b) / 2
    if (solar(date, m)[1] < s(-0.833) !== evening) a = m
    else b = m
  }
  return Math.round(a)
}

const local = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export function lowellNow(now = new Date()) {
  const t = Object.fromEntries(local.formatToParts(now).map((part) => [part.type, part.value]))
  return {
    date: t.year + '-' + t.month + '-' + t.day,
    minute: Number(t.hour) * 60 + Number(t.minute),
  }
}
