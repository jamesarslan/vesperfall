export const { sin, cos, hypot, atan2, abs, min, max, sqrt, PI } = Math
export const tau = PI * 2
export const clamp = (n, lo = 0, hi = 1) => max(lo, min(hi, n))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (n) => ((n = clamp(n)), n * n * (3 - 2 * n))
export const ease = (a, b, x) => smooth((x - a) / (b - a))
export const turn = (a, b, k) => a + clamp(atan2(sin(b - a), cos(b - a)), -k, k)
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const along = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u]
const unit = ([x, y, z]) => {
  let k = 1 / (sqrt(x * x + y * y + z * z) || 1)
  return [x * k, y * k, z * k]
}
export function axes(yaw, pitch = 0, roll = 0) {
  const a = cos(yaw),
    b = sin(yaw),
    c = cos(pitch),
    d = sin(pitch),
    e = cos(roll),
    f = sin(roll)
  return [
    [a * e - b * d * f, c * f, -b * e - a * d * f],
    [-a * f - b * d * e, c * e, b * f - a * d * e],
    [b * c, d, a * c],
  ]
}
export const pt = ([x, y, z], [a, b, c]) => [
  a[0] * x + b[0] * y + c[0] * z,
  a[1] * x + b[1] * y + c[1] * z,
  a[2] * x + b[2] * y + c[2] * z,
]
export const plus = ([x, y, z], [u, v, w]) => [x + u, y + v, z + w]
export const world = (o, [x, y, z]) => [
  o.x + cos(o.yaw) * x + sin(o.yaw) * z,
  y + (o.lift || 0),
  o.z - sin(o.yaw) * x + cos(o.yaw) * z,
]
const colors = new Map(),
  rings = {}
function rgb(k) {
  if (typeof k !== 'string') return k
  let c = colors.get(k)
  if (!c) {
    let n = parseInt(k.replace(/^[!#]+/, ''), 16)
    colors.set(
      k,
      (c = [((n >> 16) & 255) / 255 + (k[0] === '!' ? 2 : 0), ((n >> 8) & 255) / 255, (n & 255) / 255]),
    )
  }
  return c
}
function circle(n) {
  return (rings[n] ??= Array.from({ length: n }, (_, i) => [cos((tau * i) / n), sin((tau * i) / n)]))
}
function form(emit, origin, axis) {
  const to = origin
    ? ([x, y, z]) => [
        origin[0] + axis[0][0] * x + axis[1][0] * y + axis[2][0] * z,
        origin[1] + axis[0][1] * x + axis[1][1] * y + axis[2][1] * z,
        origin[2] + axis[0][2] * x + axis[1][2] * y + axis[2][2] * z,
      ]
    : (p) => p
  function at(p, y = 0, t = 0, r = 0) {
    let a = axes(y, t, r)
    return form(emit, to(p), origin ? a.map((v) => pt(v, axis)) : a)
  }
  const tri = (k, a, b, c) => emit(k, to(a), to(b), to(c))
  const face = (k, a, b, c, d) => {
    emit(k, a, b, c)
    emit(k, c, d, a)
  }
  const quad = (k, a, b, c, d) => face(k, to(a), to(b), to(c), to(d))
  function join(k, a, b, cap) {
    for (let i = 0, n = a.length; i < n; i++) {
      let j = (i + 1) % n
      face(k, a[i], a[j], b[j], b[i])
      if (cap && i > 0 && i < n - 1) {
        emit(k, a[0], a[i], a[j])
        emit(k, b[0], b[j], b[i])
      }
    }
  }
  function ball(k, [x, y, z], r, n = 9, m = 6) {
    const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r
    let prev
    for (let j = 0; j <= m; j++) {
      const p = PI * (j / m - 0.5),
        s = cos(p),
        h = y + sin(p) * ry
      const row = circle(n).map(([a, b]) => to([x + a * s * rx, h, z + b * s * rz]))
      if (j) join(k, prev, row)
      prev = row
    }
  }
  function rod(k, a, b, r, R = r, n = 8) {
    const v = unit(sub(b, a)),
      u = unit(cross(v, abs(v[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      w = cross(v, u)
    const row = ([x, y, z], r) =>
      circle(n).map(([p, q]) =>
        to([
          x + r * (u[0] * p + w[0] * q),
          y + r * (u[1] * p + w[1] * q),
          z + r * (u[2] * p + w[2] * q),
        ]),
      )
    join(k, row(a, r), row(b, R), true)
  }
  function box(k, [x, y, z], [a, b, c]) {
    const row = (h) => [
      to([x - a, h, z - c]),
      to([x + a, h, z - c]),
      to([x + a, h, z + c]),
      to([x - a, h, z + c]),
    ]
    join(k, row(y - b), row(y + b), true)
  }
  return { at, tri, quad, box, ball, rod, to }
}
export function batch() {
  let data = new Float32Array(27 * 8192),
    i = 0
  function emit(k, p, q, r) {
    const a = q[0] - p[0],
      b = q[1] - p[1],
      c = q[2] - p[2],
      d = r[0] - p[0],
      e = r[1] - p[1],
      f = r[2] - p[2]
    const x = b * f - c * e,
      y = c * d - a * f,
      z = a * e - b * d
    const len = sqrt(x * x + y * y + z * z)
    if (len < 1e-10) return
    if (i + 27 > data.length) {
      let more = new Float32Array(data.length * 2)
      more.set(data)
      data = more
    }
    const col = rgb(k)
    for (let j = 0; j < 3; j++) {
      const v = j === 0 ? p : j === 1 ? q : r
      data[i++] = v[0]
      data[i++] = v[1]
      data[i++] = v[2]
      data[i++] = col[0]
      data[i++] = col[1]
      data[i++] = col[2]
      data[i++] = x / len
      data[i++] = y / len
      data[i++] = z / len
    }
  }
  return { g: form(emit), data: () => data.subarray(0, i), clear: () => (i = 0) }
}
