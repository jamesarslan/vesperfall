// The threshold uses its own masonry so the nave can be unloaded.
export function portal(g) {
  const dark = '292935',
    slate = '525362',
    edge = '76727b',
    gold = 'ae8151',
    fire = '!ff8827'
  const rock = (i) => [slate, '494a55', '555660', '424553', '595964'][i % 5]
  g.box(dark, [0, -0.17, -4], [14, 0.16, 8])
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 20; j++) {
      const x = (j - 10) * 1.3 - 0.65 * (i % 2),
        z = i * 0.89 - 12
      g.quad(rock(i * i + j * 3), [x, 0, z], [x, 0, z + 0.87], [x + 1.28, 0, z + 0.87], [x + 1.28, 0, z])
    }
  for (const s of [-1, 1]) {
    g.box(dark, [s * 7, 6, 0.86], [5.3, 6, 0.75])
    for (let i = 0; i < 19; i++)
      for (let j = 0; j < 9; j++)
        g.box(
          rock(i + j * j),
          [s * (2.5 + j * 1.35 + 0.59 * (i % 2)), i * 0.64 + 0.32, 0.1],
          [0.666, 0.31, 0.21 + 0.027 * ((i + j) % 3)],
        )

    // Three recessed orders of stone, with a gilt inner moulding.
    for (let k = 0; k < 3; k++) {
      const r = 3.7 + k * 0.43,
        z = -0.29 - k * 0.19,
        w = k === 1 ? 0.061 : 0.173,
        c = k === 1 ? gold : edge
      const step = Math.acos(1.7 / r) / 10
      const point = (i) => [s * (r * Math.cos(i * step) - 1.7), 3.8 + r * Math.sin(i * step), z]
      const x = point(0)[0]
      g.rod(c, [x, 0, z], point(0), w, w, 7)
      for (let i = 0; i < 10; i++) {
        const a = point(i),
          b = point(i + 1)
        if (!k) g.quad(slate, a, b, [b[0], 12, 0], [a[0], 12, 0])
        g.rod(c, a, b, w, w, 7)
      }
      for (const y of [0.23, 0.55, 3.54, 3.79])
        g.box(y === 3.54 ? gold : slate, [x, y, z], [0.283, y === 0.23 ? 0.23 : 0.09, 0.29])
    }

    // Caged votives and the tall flanking buttresses.
    for (const x of [3.77, 6.41, 9.1]) {
      g.box(slate, [s * x, 5, -0.4], [0.42, 5, 0.43])
      for (const y of [0.31, 0.76, 3.64, 4])
        g.box(edge, [s * x, y, -0.4], [0.56, y === 0.31 ? 0.31 : 0.1, 0.56])
    }
    for (const x of [4.85, 5.31]) {
      const shaft = (r, z, c) =>
        g.quad(c, [s * x - r, 1, z], [s * x, 3.83, z], [s * x + r, 1, z], [s * x, 0.78, z])
      shaft(0.23, -0.2, dark)
      shaft(0.092, -0.21, '!b3592a')
    }
    g.box(gold, [s * 1.72, 0.002, -4], [0.034, 0.002, 4])
    g.rod(dark, [s * 2.75, 1, -0.38], [s * 2.75, 1.96, -1.12], 0.09, 0.128, 6)
    const light = (y, h, r, d, c) => g.rod(c, [s * 2.75, y, -1.12], [s * 2.75, h, -1.12], r, d, 8)
    light(1.47, 2, 0.046, 0.26, gold)
    light(2, 2.24, 0.23, 0.37, dark)
    light(2.2, 2.29, 0.38, 0.38, gold)
    light(2.28, 2.88, 0.27, 0.01, fire)
    light(2.29, 2.72, 0.29, 0.03, '!fff4b1')
    for (let j = 0; j < 8; j++) {
      const a = j * 0.785
      const ray = (y, r) => [s * 2.75 + Math.sin(a) * r, y, -1.12 + Math.cos(a) * r]
      g.rod(gold, ray(2.17, 0.29), ray(2.78, 0.41), 0.047, 0.005, 4)
    }
  }
}
