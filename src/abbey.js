// A fallen basilica, its nave long since open to the sky.
const { sin, cos, PI: p, floor } = Math
const tau = p * 2
const polar = (a, r, y) => [sin(a) * r, y, cos(a) * r]
const sides = [-1, 1]
const stone = ['494853', '575761', '595862', '464752', '515260', '61616a', '484955']
const ash = '393b48',
  rim = '76717a',
  shadow = '242630',
  brass = 'a88457',
  gold = 'd1a462',
  iron = '37333a'
const amber = '!ff9837',
  cream = '!ffeab5'

// The sockets and their light emitters share the same coordinates.
export const fires = Array.from({ length: 8 }, (_, i) => [
  ...polar(((i + 0.5) * p) / 4, 14.04, 1.43),
  0.86,
])
for (const side of sides) fires.push([side * 3.43, 2.4, 16.75, 0.71])

export function abbey(g) {
  let seed = 12396
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  const pick = (a) => a[floor(rand() * a.length)]
  const rock = () => pick(stone)

  // Stagger the joints of successive courses. The dark continuous subfloor
  // shows in the mortar and under chipped corners, never the clear color.
  const flat = (x, z) => [x, 0.019, z]
  function inlay(color, a, b, w) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const k = (w * 0.5) / Math.hypot(dx, dz)
    const v = (q, t) => flat(q[0] + t * dz * k, q[1] - t * dx * k)
    g.quad(color, v(a, 1), v(b, 1), v(b, -1), v(a, -1))
  }
  const pt = (a, r) => [sin(a) * r, cos(a) * r]
  function orbit(r, w, color, y = 0.015, n = 96) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        b = ((i + 1) * tau) / n
      g.quad(color, polar(a, r, y), polar(b, r, y), polar(b, r + w, y), polar(a, r + w, y))
    }
  }
  g.box('24252b', [0, -0.18, 0], [50, 0.167, 50])
  const flags = ['545360', '494b57', '525460', '474a56', '5d5c64', '4a4b56', '54545e']
  for (let r = 0; r < 20;) {
    const next = r + 0.53 + rand() * 0.32
    const count = Math.max(9, Math.round(((r + 0.36) * tau) / (0.73 + rand() * 0.45)))
    const start = rand() * tau
    for (let i = 0; i < count; i++) {
      const left = start + (i * tau) / count + 0.008 / next
      const right = start + ((i + 1) * tau) / count - 0.008 / next
      const y = rand() * 0.007
      const a = polar(left, r + 0.01, y),
        b = polar(right, r + 0.01, y),
        c = polar(right, next - 0.01, y),
        d = polar(left, next - 0.01, y)
      const split = rand() < 0.16
      const tone = pick(flags)
      if (split) {
        const m = polar(right, next - rand() * 0.33, y),
          n = polar(right - (rand() * 0.34) / next, next - 0.01, y)
        g.quad(tone, a, b, m, n)
        g.tri(tone, n, d, a)
        g.tri(pick(flags), [m[0], y - 0.008, m[2]], c, n)
      } else g.quad(tone, a, b, c, d)
      if (rand() < 0.38) g.tri('64616a', d, c, polar(left, next - 0.028, y + 0.002))
    }
    r = next
  }

  // A twelve-point solar compass set into an older, much larger dial.
  for (const r of [0.49, 1.05, 3.8, 4.24, 5.08, 11.76, 12.41]) {
    orbit(r - 0.037, 0.145, shadow, 0.01)
    orbit(r, 0.07, brass)
    orbit(r + 0.137, 0.02, '947757')
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * p) / 12,
      b = i % 2 ? 2.77 : 3.72
    for (const s of sides) {
      const corner = pt(a + s * 0.105, 1.2)
      inlay(brass, pt(a, 0.59), corner, 0.041)
      inlay(i % 2 ? brass : gold, corner, pt(a, b), 0.047)
      if (!(i % 2)) {
        inlay(brass, pt(a, 4.4), pt(a + s * 0.11, 4.76), 0.05)
        inlay(gold, pt(a + s * 0.11, 4.76), pt(a, 5.05), 0.036)
        inlay(brass, pt(a + s * 0.124, 4.26), pt(a + s * 0.124, 5.08), 0.045)
      }
    }
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * p) / 60
    inlay(i % 5 ? brass : gold, pt(a, 11.93), pt(a, i % 5 ? 12.14 : 12.41), i % 5 ? 0.046 : 0.106)
    if (i % 5 === 0) continue
    inlay(brass, pt(a, 4.04), pt(a, 4.2), 0.034)
    if (rand() < 0.72) inlay(brass, pt(a, 4.08), pt(a + 0.019, 4.14), 0.036)
    if (rand() < 0.6) inlay('87694a', pt(a, 12.05), pt(a - 0.012, 11.95), 0.038)
  }
  // Fallen masonry, keeping the fighting surface and chase camera clear.
  for (let i = 0; i < 218; i++) {
    const a = rand() * tau,
      r = 14.34 + rand() * 5
    if (cos(a) > 0.94) continue
    const w = 0.026 + rand() ** 3 * 0.49
    g.at(polar(a, r, w * 0.24), rand() * 6, rand() * 0.51, rand() * 0.65).box(
      rock(),
      [0, 0, 0],
      [w, w * 0.51, w * 0.72],
    )
  }
  for (let i = 0; i < 370; i++) {
    const a = rand() * tau,
      r = rand() * 11.8 + 0.65,
      w = 0.015 + 0.068 * rand()
    g.tri(
      i % 4 ? ash : rim,
      polar(a, r, 0.009),
      polar(a + w / r, r, 0.01),
      polar(a + (w * 0.32) / r, r + w * rand() * 1.7, 0.019),
    )
  }

  // A lancet arch drawn with two circular arcs. Its inner return is
  // visible through the opening, including on the ruined side aisles.
  function arch(t, w, h, depth = 0.68, lit = false) {
    const n = w > 3 ? 13 : 7
    const thick = Math.min(w * 0.33, 0.56)
    for (const s of sides) {
      const point = (a, r, z) => [s * ((2 * w + r) * cos(a) - w), h + (2 * w + r) * sin(a), z]
      for (let j = 0; j < n; j++) {
        const a = (j * p) / 3 / n,
          b = ((j + 1) * p) / 3 / n
        const edge = (angle, k, z) => point(angle, k * thick, z)
        t.quad(ash, edge(a, 0, 0), edge(b, 0, 0), edge(b, 0, depth), edge(a, 0, depth))
        t.quad(rock(), edge(a, 0, 0), edge(a, 1, 0), edge(b, 1, 0), edge(b, 0, 0))
        t.quad(rim, edge(a, 0, -0.014), edge(b, 0, -0.014), edge(b, 0.16, -0.014), edge(a, 0.16, -0.014))
        t.quad(
          '63636c',
          edge(a, 0.82, -0.016),
          edge(b, 0.82, -0.016),
          edge(b, 1, -0.016),
          edge(a, 1, -0.016),
        )
        if (lit)
          t.tri(lit === true ? '!c1642d' : lit, [0, h, depth], edge(a, 0, depth), edge(b, 0, depth))
      }
      t.box(rock(), [s * (w + thick * 0.48), h * 0.5, depth * 0.5], [thick * 0.5, h * 0.5, depth * 0.5])
      t.box(rim, [s * (w + thick * 0.5), h, depth * 0.35], [thick * 0.67, thick * 0.18, depth * 0.72])
      if (lit) t.box(lit === true ? amber : lit, [s * w * 0.49, h / 2, depth], [w * 0.5, h / 2, 0.016])
    }
    const y = h + Math.sqrt(3) * w
    if (lit) {
      t.box(iron, [0, h * 0.49 + w * 0.76, depth * 0.8], [w * 0.09, h * 0.49 + w * 0.76, 0.055])
      for (let j = 1; j <= 4; j++) {
        const k = (h * j) / 4
        t.quad(
          iron,
          [-w, k - 0.028, 0.021],
          [w, k - 0.028, 0.021],
          [w, k + 0.028, 0.021],
          [-w, k + 0.028, 0.021],
        )
      }
    } else {
      t.box(rim, [0, y + 0.24, -0.01], [0.22, 0.33, 0.23])
      t.rod(brass, [0, y + 0.24, -0.22], [0, y + 0.24, -0.32], 0.175, 0.113, 4)
      if (w > 2 && w < 3) {
        // An openwork trefoil crowning the middle of the arch.
        for (let i = 0; i < 3; i++) {
          const x = sin((i * tau) / 3) * 0.255,
            v = y - 0.92 + cos((i * tau) / 3) * 0.255
          for (let j = 0; j < 14; j++) {
            const l = (k, r) => [x + r * sin((k * p) / 7), v + r * cos((k * p) / 7), 0.125]
            t.quad(rim, l(j, 0.28), l(j + 1, 0.28), l(j + 1, 0.195), l(j, 0.195))
          }
        }
        for (const s of sides) t.rod(ash, [0, y, 0.125], [s * 0.31, y - 0.91, 0.125], 0.066, 0.042, 4)
      }
    }
  }
  function pinnacle(t, x, y, z, w, h) {
    t.box(ash, [x, y + w * 0.9, z], [w, w * 0.9, w])
    t.box(rim, [x, y + w * 1.8, z], [w * 1.12, w * 0.15, w * 1.12])
    t.rod('373749', [x, y + w * 1.9, z], [x, y + h, z], w * 1.45, 0.02, 6)
    t.rod(brass, [x, y + h - 0.14, z], [x, y + h + w * 1.35, z], w * 0.156, 0.012, 5)
  }
  function pillar(t, x, h, w, z = 0) {
    t.box(ash, [x, h / 2, z], [w * 0.85, h * 0.5, w * 0.8])
    for (const s of sides)
      t.rod(
        '676571',
        [x + s * w * 0.56, 0, z - w * 0.74],
        [x + s * w * 0.56, h, z - w * 0.74],
        w * 0.34,
        w * 0.27,
        6,
      )
    for (const [a, b, c] of [
      [0.28, 0.28, 1.46],
      [0.7, 0.14, 1.2],
      [h - 0.5, 0.14, 1.08],
      [h - 0.2, 0.17, 1.32],
      [h, 0.08, 1.55],
    ]) {
      t.box(rock(), [x, a, z], [w * c, b, w * c])
    }
  }

  // Swallowtail pennants. All seams and embroidery follow the cloth.
  function banner(t, x, y, z, w, h, phase) {
    const fabric = (u, v, d = 0) => [
      x + w * (u + 0.2 * sin(v * 4 + phase) * v),
      y - h * v,
      z - 0.14 * cos(u * 5 + phase + v * 2) - 0.18 * sin(v * 6) * v + d,
    ]
    t.rod(brass, [x - w * 1.34, y, z], [x + w * 1.34, y, z], 0.081, 0.081, 6)
    for (let j = 0; j < 14; j++) {
      const u = j / 7 - 1,
        q = u + 1 / 7
      const end = 1 - rand() ** 2 * 0.16 - 0.119 * (1 - Math.abs(u))
      for (let k = 0; k < 8; k++) {
        const v = k / 8,
          b = k === 7 ? end : v + 0.125
        const c = j === 1 || j === 12 || k === 1 ? 'c08a53' : j % 4 === 0 ? '6d1826' : '932733'
        t.quad(c, fabric(u, v), fabric(q, v), fabric(q, b), fabric(u, b))
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * p) / 4
      const k = (b, r) => fabric(sin(b) * r, 0.428 + (cos(b) * r * w) / h, -0.044)
      t.tri(gold, k(a - 0.78, 0.215), k(a, i % 2 ? 0.427 : 0.624), k(a + 0.78, 0.215))
    }
    for (const s of sides)
      t.tri(brass, fabric(0, 0.68, -0.06), fabric(0.093 * s, 0.538, -0.06), fabric(0, 0.51, -0.06))
  }

  // The choir, a recessed gate and the twin bell towers.
  const nave = g.at([0, 0, 20])
  nave.box('45434e', [0, 8, 1.04], [5.16, 8, 0.68])
  for (const s of sides) {
    nave.tri(ash, [0, 16, 0.33], [s * 5.2, 16, 0.33], [0, 21, 0.33])
    nave.rod(rim, [0, 21, 0.14], [s * 5.46, 15.77, 0.14], 0.21, 0.22, 6)
    const t = nave.at([s * 6.28, 0, -0.95])
    t.box('44434f', [0, 8, 0], [1.49, 8, 1.8])
    for (const y of [2.4, 8.52, 10, 15.34, 15.89]) t.box(rock(), [0, y, 0], [1.7, 0.17, 1.99])
    for (const a of sides) {
      const x = a * 1.22
      pillar(t, x, 15.4, 0.51, -1.96)
      pinnacle(t, x, 15.62, -1.96, 0.51, 5.44)
      arch(t.at([a * 0.45, 10.43, -2.015]), 0.286, 3.43, 0.107, true)
      t.box('2e2f3d', [x, 5.4, -2.5], [0.27, 5.4, 0.28])
      for (const y of [0.5, 2.52, 10.03]) t.box(rock(), [x, y, -2.54], [0.361, 0.115, 0.39])
    }
    pinnacle(t, 0, 15.94, 0, 1.55, 11.5)
    banner(t, 0, 9.79, -2.95, 1.07, 6.6, s * 1.47)
    arch(nave.at([s * 3.32, 1.03, -0.53]), 0.51, 2.63, 0.37, '!d67b35')
    for (let i = 0; i < 6; i++)
      nave.box(rock(), [s * 3.66, i * 0.16, -5.38 + i * 0.52], [0.33, 0.24, 0.31])
  }
  pinnacle(nave, 0, 20, 0.36, 0.33, 4.02)
  for (let i = 0; i < 6; i++)
    nave.box(rock(), [0, i * 0.16, -3.11 + i * 0.5], [3.58, 0.087, 2.62 - i * 0.24])
  for (const s of sides) {
    pillar(nave, s * 2.35, 5.09, 0.29, -0.54)
    pinnacle(nave, s * 2.35, 5.09, -0.54, 0.21, 1.21)
  }
  nave.box(iron, [0, 2.7, 0.2], [2.65, 2.36, 0.1])
  arch(nave.at([0, 0.8, -1.24]), 1.77, 2.44, 1.28)
  for (let i = -6; i <= 6; i++) {
    const h = 5.44 - Math.abs(i) * 0.27
    nave.box(
      i % 2 ? '!ba582a' : '!7b3b22',
      [i * 0.26, (h + 0.84) * 0.5, 0.04],
      [0.053, (h - 0.84) * 0.5, 0.027],
    )
  }
  for (let i = 1; i < 5; i++) nave.box(iron, [0, 1 + i * 0.7, -0.02], [1.8, 0.062, 0.1])

  // Twelve leaded lancets surround an eclipse. Pieces of stained glass
  // are lit individually, with dark lead between the panes.
  const rose = nave.at([0, 10.6, 0])
  arch(nave.at([0, 4.91, -0.56]), 4.38, 6.19, 0.88)
  const uv = (a, r, z) => [r * sin(a), r * cos(a), z]
  const glass = ['!e37832', '!ffb746', '!ffcd66', '!f58e31', '!f7ae4c', '!c55a22']
  function circle(x, y, r, width, z, color, segments) {
    for (let i = 0; i < segments; i++) {
      const at = (k, d) => [
        x + (r + d) * sin((k * tau) / segments),
        y + (r + d) * cos((k * tau) / segments),
        z,
      ]
      rose.quad(color, at(i, 0), at(i + 1, 0), at(i + 1, width), at(i, width))
    }
  }
  for (let i = 0; i < 96; i++) {
    const a = (i * p) / 48,
      b = ((i + 1) * p) / 48
    rose.tri('302933', [0, 0, 0.19], uv(a, 4.43, 0.19), uv(b, 4.43, 0.19))
    rose.quad(rock(), uv(a, 4, -0.23), uv(a, 4.34, -0.23), uv(b, 4.34, -0.23), uv(b, 4, -0.23))
    rose.quad(brass, uv(a, 4, -0.23), uv(b, 4, -0.23), uv(b, 4, 0.12), uv(a, 4, 0.12))
    for (const [r, w] of [
      [0.48, 0.41],
      [0.98, 2.11],
      [3.3, 0.51],
      [3.86, 0.11],
    ]) {
      const c = r === 0.48 ? cream : pick(glass)
      rose.quad(
        c,
        uv(a + 0.005, r, 0.103),
        uv(b - 0.005, r, 0.103),
        uv(b - 0.005, r + w, 0.103),
        uv(a + 0.005, r + w, 0.103),
      )
    }
  }
  for (const [r, w, z, c] of [
    [4, 0.062, -0.25, gold],
    [4.32, 0.081, -0.26, rim],
    [3.23, 0.047, -0.076, cream],
    [3.13, 0.061, -0.075, brass],
    [0.918, 0.062, -0.173, brass],
    [0.413, 0.054, -0.074, cream],
  ]) {
    circle(0, 0, r, w, z, c, 72)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * p) / 6
    const t = rose.at([0, 0, 0], 0, 0, -a)
    const x = sin(a) * 2.435,
      y = cos(a) * 2.435
    circle(x, y, 0.6, 0.096, -0.103, iron, 19)
    circle(x, y, 0.546, 0.034, -0.131, cream, 19)
    circle(x, y, 0.204, 0.043, -0.119, iron, 13)
    t.rod(iron, uv(p / 12, 0.905, -0.027), uv(p / 12, 3.86, -0.027), 0.061, 0.089, 6)
    for (const s of sides) {
      t.tri(cream, [0, 0.9, -0.043], [s * 0.205, 1.63, -0.043], [0, 2.17, -0.043])
      t.tri('!ffd578', [0, 3.31, -0.033], [s * 0.287, 3.51, -0.033], [0, 3.8, -0.033])
      t.rod(iron, [s * 0.235, 0.94, -0.103], [s * 0.593, 2.53, -0.103], 0.044, 0.045, 5)
      t.tri(amber, [0, 0.135, -0.08], [s * 0.038, 0.224, -0.08], [0, 0.37, -0.08])
    }
  }

  // The neighbouring bays survive to different heights. Beyond the piers
  // a second cloister and distant silhouettes give depth through each arch.
  for (let bay = 1; bay < 8; bay++) {
    const a = (bay * p) / 4,
      t = g.at(polar(a, 20, 0), a)
    const h = [0, 5.6, 4.72, 6.5, 7.3, 4.4, 5.1, 6.38][bay]
    for (let j = -1; j <= 1; j++) {
      if ((bay === 2 && j !== 1) || (bay === 5 && j === 0) || (bay === 7 && j === -1)) continue
      const b = t.at([j * 5.45, 0, 0])
      arch(b, 2.24, h)
      if (bay === 3 || bay === 6 || bay === 4) {
        b.box(ash, [0, h + 4.41, 0.4], [2.74, 0.56, 0.59])
        b.box('666571', [0, h + 4.86, 0.4], [2.79, 0.077, 0.736])
        for (let k = -6; k <= 6; k++)
          b.box(k % 2 === 0 ? ash : '575762', [k * 0.4, h + 4.61, -0.223], [0.17, 0.145, 0.122])
        for (const s of sides)
          arch(b.at([s * 1.31, h + 4.93, 0]), 0.989, 2.12, 0.61, bay === 4 ? '!bc632d' : false)
      }
      if ((j + bay) % 2 === 0 && bay !== 4) {
        // Gilt lanterns suspended from the bosses.
        const y = h - 0.24 + rand() * 1.61
        b.rod(iron, [0, h + 2.67, 0.125], [0, y + 0.83, 0.125], 0.028, 0.028, 5)
        b.rod(brass, [0, y + 0.47, 0.125], [0, y + 0.88, 0.125], 0.267, 0.034, 6)
        b.rod('!ffb352', [0, y, 0.125], [0, y + 0.49, 0.125], 0.129, 0.176, 6)
        b.rod(brass, [0, y - 0.312, 0.125], [0, y, 0.125], 0.035, 0.162, 6)
        for (const s of sides)
          b.rod(iron, [s * 0.13, y, 0.04], [s * 0.18, y + 0.51, 0.04], 0.029, 0.029, 4)
      }
      if (bay === 4 && j === 0) banner(b, 0, h + 4.38, -0.65, 1.41, 8.9, 1.5)
    }
    for (let j = 0; j < 3; j++) {
      const x = (j - 1.5) * 5.45
      const top = bay === 2 && j === 1 ? 2.16 : h
      pillar(t, x, top, 0.61)
      if (j === 0 || bay === 4) {
        t.box(ash, [x, h - 0.1, 0.77], [0.76, h, 1.13])
        pinnacle(t, x, 2 * h - 0.1, 0.77, 0.784, 3.8 + rand() * 4)
        t.box(rock(), [x, h * 0.76 + 0.36, -0.53], [0.58, h * 0.76 + 0.36, 0.51])
        for (const y of [0.23, 0.98, h - 0.28, h + 2.7]) t.box(ash, [x, y, -0.55], [0.75, 0.163, 0.61])
        if (bay % 2 === 1) banner(t, x, h + 3, -1.24, 0.748, 4.34, bay)
      } else pinnacle(t, x, top, 0, 0.535, 2.75)
    }
    const rear = t.at([0, 0, 11])
    for (let i = -2; i <= 2; i++) {
      const ruin = (bay * 2 + i + 6) % 4 === 0
      const h = ruin ? 0.75 + rand() * 2.2 : 7 + rand() * 8,
        x = i * 5
      const b = rear.at([x, 0, rand() * 6])
      b.box('333747', [0, h / 2, 0], [2.46, h * 0.5, 2])
      b.box(ash, [0, 0.49, 0], [2.48, 0.5, 2.43])
      if (ruin) {
        for (let j = 0; j < 9; j++)
          b.at([rand() * 4 - 2, h - 0.05, rand() * 3 - 1.6], rand(), rand(), rand()).box(
            rock(),
            [0, 0, 0],
            [0.5, 0.4, 0.7],
          )
        continue
      }
      pinnacle(b, 0, h, 0, 1.77, 5 + rand() * 9)
      for (const y of [h - 4.9, h - 4.35, h - 0.27]) b.box(rock(), [0, y, 0], [2.49, 0.136, 2.23])
      for (const s of sides) {
        b.box(ash, [s * 1.92, h * 0.49, -2], [0.244, h * 0.51, 0.579])
        b.box(rim, [s * 1.92, h - 0.08, -2], [0.37, 0.132, 0.655])
        b.rod(ash, [s * 1.92, h, -2], [s * 1.92, h + rand() * 4 + 1.3, -2], 0.54, 0.019, 4)
        arch(
          b.at([s * 0.76, h - 4.12, -2.22]),
          0.47,
          2,
          0.14,
          pick([shadow, shadow, '!a55525', '!ee943e']),
        )
      }
      const w = h - 6.37
      b.box('1e202b', [0, w * 0.5, -2.04], [1.35, w * 0.5, 0.076])
      b.tri('1e202b', [-1.35, w, -2.11], [0, w + 1.56, -2.11], [1.35, w, -2.11])
      for (const s of sides) {
        b.rod('555561', [s * 1.35, w, -2.12], [0, w + 1.56, -2.12], 0.11, 0.106, 4)
        b.rod('414453', [s * 1.35, 0, -2.12], [s * 1.35, w, -2.12], 0.123, 0.16, 4)
      }
      for (let k = -3; k <= 3; k++) {
        const q = k * 0.324,
          a = w + 1.56 - Math.abs(q) * 1.155
        b.quad(
          ash,
          [q - 0.05, 0, -2.18],
          [q + 0.05, 0, -2.18],
          [q + 0.05, a, -2.18],
          [q - 0.05, a, -2.18],
        )
      }
    }
  }

  // Jagged crags, an uneven roofline and the last spires on the horizon.
  for (let i = 0; i < 108; i++) {
    const a = (i * tau) / 108,
      r = 39 + rand() * 23,
      h = 4 + rand() ** 2 * 21
    const t = g.at(polar(a, r, 0), a)
    t.rod('323949', [0, -3, 0], [rand() * 7 - 3, h, rand() * 5], 3 + rand() * 6, 0.48 + rand() * 1.68, 5)
    if (i % 4 === 0) pinnacle(t, 0, h * 0.41, 0, 2, 10 + rand() * 15)
  }

  // Split trunks growing through the ruined parapets. A few twisting,
  // tapering branches break the straight lines of the skyline.
  for (let i = 0; i < 9; i++) {
    const a = [0.151, -0.151, 0.357, -0.357, 0.628, -0.671, 0.845, -0.909, 0.5][i] * p
    const b = g.at(polar(a, 22.72, 0), a)
    const height = 4.8 + rand() * 3.24
    function twig(start, ang, len, w, n) {
      const end = [start[0] + sin(ang) * len, start[1] + cos(ang) * len, start[2] + (rand() - 0.5) * len]
      b.rod('292630', start, end, w, w * (n ? 0.66 : 0.053), 4)
      if (n) {
        const side = rand() < 0.5 ? 1 : -1
        twig(end, ang + side * (0.14 + rand() * 0.36), len * 0.79, w * 0.72, n - 1)
        twig(end, ang - side * (0.4 + rand() * 0.72), len * 0.64, w * 0.54, n - 1)
      }
    }
    twig([0, 0, 0], rand() * 0.56 - 0.28, height * 0.343, 0.26, 5)
    for (let j = 0; j < 14; j++) {
      const x = rand() * 6 - 3,
        w = 0.24 + rand() * 0.58
      b.at([x, w * 0.14, rand() * 1.8 - 1], rand() * 3, rand(), rand()).box(
        rock(),
        [0, 0, 0],
        [w, w * 0.58, w * 0.81],
      )
    }
  }

  // Bonfires in iron baskets and votive lights on the choir steps.
  for (const [x, y, z, scale] of fires) {
    const t = g.at([x, y, z])
    for (const [a, b, r, w, c] of [
      [-1.87, -1.21, 0.34, 0.34, ash],
      [-1.21, -0.98, 0.36, 0.17, rim],
      [-0.98, -0.44, 0.15, 0.12, iron],
      [-0.54, -0.27, 0.13, 0.29, brass],
      [-0.32, 0, 0.22, 0.52, iron],
      [-0.064, 0.006, 0.524, 0.536, brass],
      [-0.01, 0.026, 0.467, 0.426, amber],
    ]) {
      t.rod(c, [0, a, 0], [0, b, 0], r * scale, w * scale, 8)
    }
    for (let j = 0; j < 8; j++) {
      t.rod(
        iron,
        polar((j * p) / 4, 0.24 * scale, -0.25),
        polar((j * p) / 4, 0.605 * scale, 0.188),
        0.042,
        0.016,
        4,
      )
    }
  }
  for (let i = 0; i < 92; i++) {
    const s = i % 2 ? 1 : -1,
      k = floor(rand() * 5)
    const x = s * (2.33 + rand() * 0.96),
      y = k * 0.16 + 0.083,
      z = 14.52 + k * 0.77 + rand() * 0.32,
      h = 0.083 + 0.35 * rand()
    g.rod('d5ab73', [x, y, z], [x, y + h, z], 0.039, 0.039, 4)
    g.rod(cream, [x, y + h, z], [x + 0.017, y + h + 0.13, z], 0.043, 0.003, 4)
  }
}
