import { sin, cos, max, PI, tau, ease, along, sub, hypot } from './shape.js'
const steel = '72818e',
  mail = '343846',
  ash = '222631',
  highlight = 'b1c2cf',
  copper = 'a37945',
  gold = 'edc47a',
  red = '9d2024',
  leather = '45272a',
  dark = '140f1b'
const sides = [-1, 1]
export function knight(g, p, t) {
  const a = p.action,
    u = p.u,
    s = p.walk,
    walking = p.move,
    dead = p.death || 0,
    roll = a === 1
  const curl = roll ? sin(PI * u) : 0,
    spin = roll ? ease(0.07, 0.92, u) : 0
  const hit = a === 5 || a === 6 ? sin(PI * u) : 0,
    drink = a === 4 ? ease(0, 0.35, u) * (1 - ease(0.68, 1, u)) : 0
  const angle = p.stride || 0,
    forward = cos(angle),
    side = sin(angle) * walking,
    run = p.run ? walking : 0,
    stride = walking * sin(s) * forward,
    spread = 0.134 * Math.abs(side) + 0.214 * side * sin(s) * (1 + 0.59 * cos(s) ** 2),
    bob = (0.024 * walking - 0.06 * run) * cos(s * 2) + 0.012 * sin(t * 2.7)
  const tuck = sin(PI * spin) ** 2
  const hip =
    0.92 +
    bob -
    0.3 * curl +
    0.365 * tuck +
    0.126 * Math.exp(-((u - 0.425) ** 2) / 0.0025) * curl -
    0.133 * ease(0.62, 0.74, u) * (1 - ease(0.74, 0.87, u)) * curl -
    hit * 0.11 -
    dead * 0.64
  const body = g.at([0, hip, 0], 0, roll ? -spin * tau : hit * 0.4 - dead * 1.5)
  const frame = body.at([0, -0.92, 0])
  let model = frame
  for (const k of sides) {
    // Swing the foot with the direction of travel. During stance cancel
    // the hip bob so the sole stays planted, including on backsteps.
    const swing = max(0, k * cos(s)),
      lift = swing * (0.16 * walking + 0.115 * run),
      thigh = [0.148 * k, 0.91, 0],
      knee = [
        k * (0.18 + spread * 0.54) + side * 0.055,
        0.52 + curl * 0.33 + lift * 0.48,
        0.095 + k * stride * 0.21 + lift * 0.82 + curl * 0.31,
      ],
      ankle = [
        k * (0.2 + spread),
        0.136 - bob + lift + curl * 0.41 - 0.42 * dead,
        k * (0.05 + stride * (p.guard ? 0.21 : 0.39 + run * 0.05)) + curl * 0.07,
      ]
    model.rod(mail, thigh, knee, 0.143, 0.119)
    model.ball(steel, knee, [0.13, 0.124, 0.144], 8, 5)
    model.rod(ash, knee, ankle, 0.12, 0.08)
    model.rod(steel, along(knee, ankle, 0.2), along(knee, ankle, 0.78), 0.133, 0.091)
    for (const j of [0.21, 0.66])
      model.rod(
        copper,
        along(knee, ankle, j),
        along(knee, ankle, j + 0.05),
        0.141 - j * 0.055,
        0.138 - j * 0.055,
      )
    const boot = model.at(ankle, k * 0.14 + side * 0.38, -1.72 * lift * forward)
    boot.ball(leather, [0, -0.046, 0.05], [0.107, 0.09, 0.19], 8, 5)
    boot.ball(steel, [0, -0.044, 0.13], [0.113, 0.083, 0.15], 8, 4)
  }
  // Counter-rotate the shoulders above the pelvis. Leave the attack and
  // guard poses in the collision frame.
  if (!a && !p.guard && walking)
    model = body.at([0, 0, 0], 0.117 * stride, -0.114 * run * forward, -0.099 * side).at([0, -0.92, 0])
  // Layered breastplate, fluted tassets, leather crossbelt.
  model.rod(mail, [0, 0.78, 0], [0, 1.42, 0], 0.25, 0.285, 10)
  for (let j = 0; j < 12; j++) {
    const plate = model.at([0, 0.95, 0], (j * tau) / 12, -0.28)
    plate.box(j % 2 ? steel : mail, [0, -0.143, 0.256], [0.071, 0.153, 0.022])
    plate.box(copper, [0, -0.279, 0.254], [0.072, 0.014, 0.025])
  }
  model.ball(steel, [0, 1.266, 0.019], [0.342, 0.339, 0.244], 12, 7)
  for (let j = 0; j < 3; j++)
    model.rod(
      j === 1 ? leather : copper,
      [0, 0.92 + j * 0.049, 0],
      [0, 0.969 + j * 0.049, 0],
      0.289,
      0.287,
      12,
    )
  model.box(gold, [0, 0.992, 0.292], [0.069, 0.052, 0.013])
  model.rod(copper, [-0.216, 1.44, 0.15], [0.19, 1.02, 0.224], 0.037, 0.04, 5)
  // Enclosed barbute, swept crest, and the red plume.
  const helm = model.at(
    [0.067 * side, 1.744 - 0.29 * tuck, 0.044 + curl * 0.13 + 0.215 * tuck + 0.1 * run * forward],
    0.08 * sin(t * 1.8),
    -0.085 + drink * 0.47 - curl * 0.63 - 0.31 * tuck,
  )
  helm.rod(ash, [0, -0.228, 0], [0, 0.078, 0], 0.166, 0.177, 12)
  helm.ball(steel, [0, 0.05, 0], [0.202, 0.21, 0.205], 12, 7)
  for (let j = 0; j < 3; j++)
    helm.rod(
      j === 1 ? copper : steel,
      [0, -0.142 + j * 0.065, -0.028],
      [0, -0.078 + j * 0.065, -0.028],
      0.207,
      0.182,
      12,
    )
  helm.box(dark, [0, -0.032, 0.177], [0.136, 0.045, 0.02])
  helm.box(copper, [0, 0.008, 0.201], [0.155, 0.011, 0.014])
  helm.rod(gold, [0, -0.152, 0.218], [0, 0.193, 0.171], 0.014, 0.022, 5)
  for (const k of sides) {
    helm.rod(copper, [k * 0.162, -0.042, 0], [k * 0.203, -0.042, 0], 0.08, 0.06, 8)
    helm.rod(gold, [k * 0.178, -0.036, -0.018], [k * 0.254, 0.21, -0.127], 0.049, 0, 5)
  }
  for (let i = 0; i < 9; i++) {
    const point = (u) => [
      0.028 * sin(3 * u + t * 4) - 0.156 * u * side,
      0.256 + 0.142 * sin(u * 4.2) - 0.126 * u,
      0.048 - (0.437 + run * 0.11) * u,
    ]
    helm.rod(i < 2 ? gold : red, point(i / 9), point((i + 1) / 9), 0.064, 0.065 - i * 0.005, 6)
  }
  // Swept pieces of the mantle flex independently along the lower edge.
  model.ball(red, [0, 1.511, -0.043], [0.397, 0.151, 0.323], 12, 6)
  const cape = (i, j) => {
    let x = i / 5,
      v = j / 9
    return [
      x * (0.331 + 0.123 * v) + 0.07 * sin(5 * v - 3 * t) * v - side * v * v * 0.48,
      1.521 -
        v * (1.03 + cos(x * 12) * 0.043 - (j === 9 && i % 2 ? 0.098 : 0) - curl * 0.56) +
        v * v * run * (0.22 + 0.09 * sin(7 * v + x - 2 * s)),
      -0.238 -
        0.111 * v -
        (0.073 + 0.057 * v) * cos(x * 12) -
        v * (walking * (0.188 + 0.107 * forward) + 0.13 * sin(t * 3 + x * 1.8) + run * v * 0.21) -
        0.14 * curl,
    ]
  }
  for (let i = -5; i < 5; i++)
    for (let j = 0; j < 9; j++)
      model.quad(
        j === 7 || ((i === 4 || i === -5) && j < 7) ? 'b27337' : i % 2 ? '87232b' : 'b32d2c',
        cape(i, j),
        cape(i + 1, j),
        cape(i + 1, j + 1),
        cape(i, j + 1),
      )
  const center = cape(0, 2.7)
  center[2] -= 0.034
  const emblem = model.at(center, 0, -0.2 - 0.28 * walking - 0.18 * run)
  for (let i = 0; i < 4; i++) {
    const q = emblem.at([0, 0, 0], 0, 0, (i * PI) / 2)
    q.tri(gold, [-0.039, 0, 0], [0.039, 0, 0], [0, i === 2 ? 0.22 : 0.104, 0])
  }
  const gate = p.gate ?? 1,
    reach = ease(0, 0.4, gate) * (1 - ease(0.65, 0.89, gate)),
    draw = ease(0.87, 1, gate)
  for (let k of sides) {
    // Keep the sword arm in the simulation's frame even as the chest turns.
    if (k > 0) model = frame
    let shoulder = [0.39 * k, 1.438, 0]
    let hand =
      k === 1
        ? drink
          ? [0.12, 1.172 + drink * 0.46, 0.33]
          : p.hand
        : p.guard
          ? [0.017, 1.19, 0.524]
          : [-0.515, 1 + run * 0.061, 0.08 + stride * 0.173]
    if (k > 0 && gate < 1)
      hand = along(
        [0.49, 0.91 + 0.736 * reach, 0.14 + reach * (0.328 + 0.295 * ease(0.4, 0.65, gate))],
        hand,
        draw,
      )
    if (roll) hand = along(hand, [k * 0.32, 1.1, 0.328], curl)
    let elbow = along(shoulder, hand, 0.49)
    elbow[0] += 0.144 * k
    elbow[1] -= 0.148
    elbow[2] -= 0.136
    model.rod(mail, shoulder, elbow, 0.127, 0.096)
    model.rod(steel, elbow, hand, 0.134, 0.078)
    model.rod(copper, along(elbow, hand, 0.69), along(elbow, hand, 0.82), 0.11, 0.1)
    model.ball(ash, hand, 0.106, 7, 5)
    model.ball(steel, shoulder, [0.214, 0.172, 0.231], 10, 6)
    model.rod(copper, [shoulder[0], 1.427, 0], [shoulder[0], 1.465, 0], 0.236, 0.224, 10)
    model.ball(gold, [shoulder[0], 1.596, 0], [0.074, 0.039, 0.08], 7, 4)
    if (k < 0) {
      const shield = model.at(hand, p.guard ? 0 : -1.21, 0.086, 0.07)
      const ring = (u, r, z) => [0.41 * cos(u) * r, (sin(u) < 0 ? 0.669 : 0.38) * sin(u) * r, z]
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6,
          b = a + PI / 6
        shield.tri('202d3f', ring(a, 1, 0.062), ring(b, 1, 0.062), [0, 0, 0.236])
        shield.quad(
          gold,
          ring(a, 1, 0.066),
          ring(b, 1, 0.066),
          ring(b, 0.91, 0.086),
          ring(a, 0.91, 0.086),
        )
        if (j % 3 === 0)
          shield.tri(
            copper,
            ring(a, 0.94, 0.102),
            ring(a - 0.95, 0.22, 0.218),
            ring(a + 0.95, 0.22, 0.218),
          )
      }
      shield.ball(gold, [0, 0, 0.23], [0.086, 0.086, 0.044], 9, 4)
    } else if (!draw) {
      const palm = model.at(hand, 0, (1 - reach) * 1.97)
      for (let i = -2; i < 2; i++)
        palm.rod(
          steel,
          [0.039 * i, 0.044, 0],
          [0.061 * i, 0.177 - 0.012 * i * i, 0.036],
          0.026,
          0.017,
          5,
        )
      palm.rod(copper, [-0.06, 0, 0], [-0.158, 0.068, 0.05], 0.039, 0.024, 5)
    } else if (drink) {
      model.ball('!ff9a22', hand, 0.113, 8, 5)
      model.rod(copper, hand, [hand[0], hand[1] + 0.163, 0.262], 0.064, 0.087)
    } else {
      let tip = roll ? along(p.tip, [0.52, 1.36, -0.833], curl) : p.tip
      if (draw < 1) tip = along(hand, tip, draw)
      const v = sub(tip, hand)
      const h = [v[2], 0, -v[0]],
        l = hypot(...h) || 1
      const at = (u, side = 0) => hand.map((x, j) => x + u * v[j] + (side * h[j]) / l)
      model.rod(leather, at(-0.21), at(0.13), 0.037, 0.029, 6)
      model.ball(copper, at(-0.19), 0.064, 7, 4)
      for (let side of sides) {
        model.rod(gold, at(0.094), at(0.058, 0.208 * side), 0.042, 0.022, 6)
        model.rod(copper, at(0.058, 0.208 * side), at(0.114, 0.242 * side), 0.024, 0.004, 6)
        model.quad(
          side < 0 ? 'c0d0e0' : 'e9f2f9',
          at(0.108),
          at(0.119, 0.064 * side),
          at(0.841, 0.038 * side),
          tip,
        )
      }
      model.rod(highlight, at(0.09), tip, 0.038, 0.006, 5)
    }
  }
}
