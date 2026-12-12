// The Warden. All coordinates are in metres, with +Z towards the player.
// The exposed plates are cool verdigris. Deep fissures expose the fire beneath.
import {
  sin,
  cos,
  hypot,
  sqrt,
  min,
  max,
  atan2,
  PI,
  tau as TAU,
  sub,
  dot,
  along as mix,
  axes,
  pt,
  smooth,
} from './shape.js'
const leftRight = [-1, 1]
const skin = '345052',
  ridge = '476561',
  dark = '192c30',
  scale = '233e42',
  deep = '0b191e'
const bone = 'dbc498',
  root = '785942',
  ivory = 'f5e1b4',
  bronze = '946039',
  gold = 'ddb36c'
const soot = '22262b',
  iron = '424247',
  lip = '60362b',
  cave = '160f15'
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (a) => sqrt(dot(a, a))
const unit = (a) => {
  const k = 1 / (length(a) || 1)
  return [a[0] * k, a[1] * k, a[2] * k]
}
const circles = []
function ring(n) {
  return (circles[n] ??= Array.from({ length: n }, (_, i) => [cos((TAU * i) / n), sin((TAU * i) / n)]))
}

// Parallel-transport the section as the spine turns. A fourth coordinate
// sets each radius and an optional fifth changes the following band's colour.
function spine(g, color, path, n = 6) {
  const directions = ring(n)
  let prev, v
  for (let i = 0; i < path.length; i++) {
    const p = path[i]
    const normal = unit(sub(path[min(i + 1, path.length - 1)], path[max(i - 1, 0)]))
    const u = unit(cross(v || (Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]), normal))
    v = cross(normal, u)
    const row = []
    for (const [x, y] of directions) row.push(add(add(p, u, x * p[3]), v, y * p[3]))
    if (i) {
      const c = path[i - 1][4] || color
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n
        if (p[3]) g.quad(c, prev[j], prev[k], row[k], row[j])
        else g.tri(c, prev[j], prev[k], row[j])
      }
    }
    prev = row
  }
}

function skull(g, open, fire, cold) {
  // Deep-set eyes under a divided brow. The gemstone between the brows
  // is the keystone of the cracked bronze diadem.
  g.ball(skin, [0, 0.02, 0], [0.666, 0.647, 0.547], 12, 8)
  g.ball(dark, [0, -0.125, 0.324], [0.574, 0.495, 0.313], 10, 6)
  g.ball(cave, [0, -0.262, 0.528], [0.436, 0.152 + open, 0.136], 12, 5)
  const lower = -0.344 - open
  g.ball('655943', [0, lower - 0.117, 0.347], [0.515, 0.235, 0.355])
  g.ball(lip, [0, lower - 0.041, 0.559], [0.414, 0.116, 0.173], 10, 4)
  g.ball('8b7451', [0, lower - 0.173, 0.546], [0.31, 0.129, 0.167], 8, 5)
  g.ball(scale, [0, -0.03, 0.583], [0.174, 0.194, 0.121], 8, 5)
  for (const s of leftRight) {
    const p = (x, y, z) => [x * s, y, z]
    const brow = g.at(p(0.247, 0.081, 0.535), s * 0.39, 0, s * 0.5)
    brow.ball(deep, [0, -0.028, 0.051], [0.216, 0.143, 0.098], 8, 5)
    brow.ball(cold ? cave : '!ff4d0f', [0, -0.041, 0.148], [0.083, 0.041, 0.026], 8, 4)
    brow.ball(cold ? cave : '!fff0a1', [-s * 0.018, -0.042, 0.174], [0.031, 0.026, 0.008], 6, 4)
    brow.ball(cave, [-s * 0.017, -0.044, 0.183], [0.007, 0.03, 0.004], 5, 3)
    spine(
      g,
      ridge,
      [
        [s * 0.048, 0.054, 0.678, 0.076],
        [s * 0.221, 0.143, 0.623, 0.109],
        [s * 0.488, 0.303, 0.431, 0.174],
        [s * 0.797, 0.53, 0.157, 0],
      ],
      7,
    )
    spine(
      g,
      bronze,
      [
        [s * 0.04, 0.094, 0.743, 0.023],
        [s * 0.251, 0.221, 0.713, 0.015],
        [s * 0.598, 0.411, 0.477, 0],
      ],
      4,
    )
    spine(g, skin, [
      [s * 0.49, 0.01, 0.46, 0.149],
      [s * 0.632, 0.064, 0.272, 0.152],
      [s * 0.956, 0.156, -0.162, 0],
    ])
    spine(g, ridge, [
      [s * 0.14, -0.098, 0.636, 0.066],
      [s * 0.386, -0.062, 0.57, 0.093],
      [s * 0.583, 0.029, 0.352, 0.104],
    ])
    spine(g, '566359', [
      [s * 0.116, -0.094, 0.63, 0.079],
      [s * 0.322, -0.104, 0.597, 0.072],
      [s * 0.497, -0.029, 0.471, 0.126],
      [s * 0.692, 0.015, 0.279, 0],
    ])
    spine(g, skin, [
      [s * 0.526, 0.041, 0.279, 0.151],
      [s * 0.481, -0.166, 0.429, 0.169],
      [s * 0.43, lower - 0.055, 0.414, 0.157],
      [s * 0.233, lower - 0.186, 0.445, 0.152],
    ])
    spine(g, '8e704f', [
      [s * 0.069, -0.095, 0.665, 0.038],
      [s * 0.273, -0.148, 0.624, 0.063],
      [s * 0.41, -0.279, 0.565, 0.046],
      [s * 0.468, lower, 0.548, 0],
    ])
    spine(g, ridge, [
      [s * 0.026, 0.131, 0.654, 0.044],
      [s * 0.102, -0.043, 0.697, 0.065],
      [s * 0.161, -0.089, 0.677, 0.041],
    ])
    g.ball(deep, p(0.094, -0.067, 0.735), [0.029, 0.042, 0.027], 6, 3)
    spine(g, lip, [
      [s * 0.013, -0.137, 0.646, 0.064],
      [s * 0.218, -0.157, 0.648, 0.061],
      [s * 0.409, -0.229, 0.521, 0.098],
    ])
    // Both rows of teeth are set into the lips. The long lower tusks curl
    // out and around them, leaving the pupils unobscured as the jaw opens.
    for (let i = 0; i < 5; i++) {
      const x = 0.038 + i * 0.072,
        z = 0.694 - 0.089 * (i / 4) ** 2
      g.rod(
        i === 3 ? ivory : bone,
        p(x, -0.154 - i * 0.007, z),
        p(x * 1.004, -0.244 - (i === 3 ? 0.108 : 0.028 * cos(i * 4 + s)), z + 0.036),
        0.045,
        0.019,
        5,
      )
      g.rod(
        bone,
        p(x, lower - 0.03, z + 0.028),
        p(x * 0.951, lower + 0.105 + 0.023 * sin(i * 5 + s), z + 0.031),
        0.041,
        0.014,
        4,
      )
    }
    spine(
      g,
      bone,
      [
        [s * 0.33, lower - 0.072, 0.45, 0.089, root],
        [s * 0.427, lower + 0.012, 0.579, 0.105],
        [s * 0.477, lower + 0.157, 0.705, 0.068, ivory],
        [s * 0.47, lower + 0.292, 0.782, 0.039],
        [s * 0.431, lower + 0.404, 0.794, 0],
      ],
      7,
    )
    for (let i = 0; i < 3; i++) {
      const x = 0.082 + 0.112 * i
      g.rod(
        root,
        p(x, lower - 0.095, 0.536),
        p(x * 1.41, lower - 0.331 + 0.031 * i, 0.6 - i * 0.073),
        0.069,
        0,
        5,
      )
    }

    // Two pairs of antler-like, chipped horns rise through the old crown.
    spine(
      g,
      bone,
      [
        [s * 0.391, 0.351, -0.004, 0.243, dark],
        [s * 0.632, 0.541, 0.026, 0.197, root],
        [s * 0.81, 0.686, 0.033, 0.171, bronze],
        [s * 0.872, 0.735, 0.034, 0.165, 'aa865c'],
        [s * 1.036, 0.991, 0.096, 0.112],
        [s * 1.102, 1.243, 0.146, 0.069, ivory],
        [s * 1.059, 1.515, 0.201, 0.038],
        [s * 0.952, 1.756, 0.267, 0],
      ],
      8,
    )
    spine(
      g,
      bone,
      [
        [s * 0.687, 0.556, 0.056, 0.145, root],
        [s * 1.016, 0.688, 0.102, 0.115],
        [s * 1.248, 0.859, 0.167, 0.085],
        [s * 1.478, 1.239, 0.189, 0.051, ivory],
        [s * 1.632, 1.377, 0.154, 0],
      ],
      7,
    )
    g.rod(root, p(0.923, 0.877, 0.082), p(0.815, 1.101, 0.229), 0.082, 0, 5)
    g.rod(bone, p(1.283, 0.929, 0.165), p(1.465, 0.912, 0.31), 0.043, 0, 5)
    g.rod(deep, p(0.45, 0.27, 0.15), p(0.926, 0.376, -0.207), 0.149, 0, 7)
  }

  for (let j = 0; j < 12; j++) {
    const a = (TAU * (j - 0.5)) / 12,
      b = a + TAU / 12
    const point = (angle, y, d) => [sin(angle) * d, y, 0.047 + cos(angle) * d * 0.873]
    const u = point(a, 0.331, 0.594),
      v = point(b, 0.331, 0.594),
      l = point(a, 0.532, 0.579),
      r = point(b, 0.532, 0.579)
    const middle = point((a + b) * 0.5, 0.424, 0.668)
    const high = point((a + b) * 0.5, j === 0 ? 1.04 : 0.671 + 0.226 * sin(j * 3.46) ** 4, 0.614)
    g.tri(bronze, u, v, middle)
    g.tri('714224', l, u, middle)
    g.tri(gold, r, middle, v)
    g.tri(bronze, l, middle, high)
    g.tri('c28a49', middle, r, high)
    g.rod(gold, u, v, 0.021, 0.022, 4)
    if (!(j % 2)) g.ball(fire, add(middle, [0, 0, 0.017]), [0.044, 0.054, 0.04], 5, 3)
  }
  g.tri(gold, [-0.108, 0.398, 0.596], [0.109, 0.398, 0.596], [0, 0.029, 0.739])
  g.tri(fire, [-0.041, 0.374, 0.624], [0.04, 0.374, 0.624], [0, 0.169, 0.711])
}

function chest(g, fire) {
  g.ball(scale, [0, 0.049, -0.129], [1.405, 1.189, 1.158], 14, 9)
  g.ball(skin, [0, 0.944, -0.014], [1.526, 0.803, 1.047], 13, 8)
  // Overlapping vertebral plates above the tail, with glowing fractures
  // exposed at their edges. Visible while circling outside the wings.
  for (let i = 0; i < 8; i++) {
    const y = 1.42 - 0.231 * i
    const z = [-0.852, -0.988, -1.051, -1.034, -1.144, -1.251, -1.291, -1.267][i]
    const spineTop = [0, y + 0.021, z - 0.172],
      spineEnd = [0, y - 0.213, z - 0.117]
    for (const s of leftRight) {
      const edge = [s * 0.181, y - 0.048, z - 0.047]
      g.tri(skin, edge, [0, y + 0.139, z - 0.011], spineTop)
      g.tri(ridge, edge, spineEnd, spineTop)
      g.tri(dark, edge, spineEnd, [s * 0.195, y - 0.195, z + 0.096])
      g.tri(fire, edge, [s * 0.043, y - 0.161, z - 0.142], [s * 0.071, y - 0.121, z - 0.147])
      g.tri(scale, edge, [s * 0.528, y + 0.128, z + 0.197], [s * 0.117, y + 0.146, z + 0.052])
      if (i < 7) g.tri(dark, edge, [s * 0.528, y + 0.128, z + 0.197], [s * 0.471, y - 0.028, z + 0.041])
    }
    if (i < 6)
      spine(
        g,
        bone,
        [
          [0, y, z - 0.072, 0.097, root],
          [0, y + 0.057, z - 0.249, 0.053],
          [0, y + 0.177, z - 0.472 + 0.03 * i, 0],
        ],
        5,
      )
  }
  // Arcs of loose hide drape over the gut. Their rolled profile rises
  // at the flanks, with a matching crease between the two abdominal lobes.
  const folds = [
    [-0.781, 0.893, 0.766],
    [-0.481, 1.139, 1.036],
    [-0.122, 1.308, 1.23],
    [0.234, 1.186, 1.184],
    [0.545, 1.034, 1.026],
    [0.841, 1.028, 0.914],
  ]
  let i = 0
  for (const [height, width, depth] of folds) {
    let prev
    for (let j = -11; j <= 11; j++) {
      const a = j / 11,
        n = Math.abs(a),
        q = sin(1.37 * a)
      const x = width * q,
        y =
          height +
          (0.162 + 0.133 * cos(i * 2.1)) * a * a +
          0.013 * sin(j * 1.14 + i) +
          0.068 * (1 - n) ** 7
      const z = depth * cos(a * 1.147) - 0.057 * (1 - n) ** 7 + 0.032 * sin(1.48 * i + a * 6.1)
      const p = [
        [x * 0.89, y - 0.214, z - 0.103],
        [x * 0.982, y - 0.161, z + 0.023],
        [x * 1.011, y - 0.083, z + 0.093],
        [x * 1.018, y + 0.027, z + 0.111],
        [x, y + 0.124, z + 0.076],
        [x * 0.962, y + 0.209, z - 0.076],
      ]
      if (prev) {
        const tones = [
          '4c4330',
          '695e47',
          n > 0.78 ? '706649' : '827654',
          n > 0.62 ? '827656' : '908568',
          '968863',
        ]
        for (let l = 0; l < 5; l++) g.quad(tones[l], prev[l], p[l], p[l + 1], prev[l + 1])
      }
      prev = p
    }
    i++
  }
  for (const s of leftRight) {
    g.ball(skin, [s * 0.634, 1.125, 0.416], [0.728, 0.468, 0.551], 9, 5)
    for (let j = 0; j < 4; j++) {
      const y = 0.903 - j * 0.278
      spine(
        g,
        j === 0 ? ridge : skin,
        [
          [s * 1.016, y - 0.243, 0.683, 0.092],
          [s * 1.254, y, 0.4, 0.128],
          [s * 1.243, y + 0.151, -0.201, 0.13],
          [s * 0.956, y + 0.193, -0.593, 0],
        ],
        5,
      )
    }
    for (let i = 0; i < 5; i++) {
      const h = i * 0.219 - 0.25
      spine(
        g,
        i % 2 ? ridge : skin,
        [
          [s * 1.065, h - 0.388, 0.618, 0.038],
          [s * 1.315, h - 0.111, 0.489, 0.119],
          [s * 1.38, h + 0.076, 0.027, 0.134],
          [s * 1.193, h + 0.181, -0.541, 0.121],
          [s * 0.683, h + 0.261, -0.986, 0],
        ],
        5,
      )
    }
    // A bronze gorget, fractured along the sternum.
    spine(
      g,
      bronze,
      [
        [s * 0.022, 0.722, 0.997, 0.081],
        [s * 0.592, 0.845, 0.966, 0.095],
        [s * 1.148, 1.192, 0.657, 0.12],
        [s * 1.206, 1.467, 0.013, 0.105],
      ],
      7,
    )
    spine(
      g,
      fire,
      [
        [s * 0.041, 0.731, 1.083, 0.019],
        [s * 0.595, 0.846, 1.062, 0.021],
        [s * 0.928, 1.061, 0.885, 0.013],
        [s * 1.186, 1.164, 0.773, 0],
      ],
      4,
    )
  }
  g.ball(bronze, [0, 0.723, 0.981], [0.205, 0.309, 0.115], 6, 5)
  g.ball(fire, [0, 0.731, 1.101], [0.086, 0.164, 0.035], 5, 4)
}

function wing(g, s, t, fire) {
  // The wrist leads. Each finger is a curved spar, with a different
  // amount of slack in the torn scallops of the membrane between them.
  const wrist = [s * 1.17, 1.77, -0.64]
  spine(
    g,
    skin,
    [
      [0, 0, 0, 0.269],
      [s * 0.64, 0.768, -0.839, 0.192],
      [...wrist, 0.14, ridge],
      [s * 1.236, 2.214, -0.348, 0.08, bone],
      [s * 1.162, 2.538, -0.032, 0],
    ],
    8,
  )
  g.rod(bone, wrist, [s * 0.741, 2.1, -0.369], 0.097, 0, 6)
  g.rod(dark, [s * 0.66, 0.74, -0.84], [s * 0.65, 0.75, -1.342], 0.141, 0, 6)
  const tips = [
    [0.181, -0.279, -0.459],
    [0.886, -0.591, -0.801],
    [1.88, -0.411, -1.126],
    [2.615, -0.115, -1.216],
    [3.028, 0.511, -0.948],
  ]
  const ray = (j, v) => {
    const [x, y, z] = tips[j],
      a = sin(PI * v)
    return [
      s * (1.17 + (x - 1.17) * v + a * j * 0.088),
      1.77 + (y - 1.77) * v + a * j * 0.171,
      -0.64 + (z + 0.64) * v + 0.126 * sin(t + j * 0.481) * v * v,
    ]
  }
  for (let j = 0; j <= 4; j++) {
    const rib = []
    for (let i = 0; i <= 6; i++) {
      const v = i / 6,
        r = (1.03 - v) * 0.051 + (j === 4 ? 0.059 : 0.023)
      rib.push([...ray(j, v), r])
    }
    const last = rib[6]
    rib.push([last[0] + s * (j - 2) * 0.035, last[1] - 0.246, last[2] + 0.051, 0])
    spine(g, j === 4 ? ridge : skin, rib, 5)
    if (j === 4) break
    let prev
    for (let i = 0; i <= 6; i++) {
      const u = i / 6
      const row = []
      for (let k = 0; k <= 6; k++) {
        const v = k / 6
        const p = mix(ray(j, v), ray(j + 1, v), u)
        p[1] += sin(u * PI) * v ** 3 * (0.491 + 0.098 * sin(i * 8 + s * 5 + j))
        p[2] -= sin(u * PI) * sin(v * PI) * 0.286
        if (k === 6 && i === 2 && j % 2) p[1] += 0.392
        row.push(p)
        if (i && k) {
          const c = i === 1 || i === 6 ? '352d32' : k <= 2 ? '433337' : i % 2 ? '644440' : '543c3a'
          if (k === 5 && i === 3 && j === (s < 0 ? 2 : 1)) g.tri(c, prev[k - 1], prev[k], p)
          else if (k === 6 && i === 2 && j % 2) g.tri(c, prev[k - 1], p, row[k - 1])
          else g.quad(c, prev[k - 1], prev[k], p, row[k - 1])
        }
      }
      if (i === 1) {
        const points = row.slice(1, 5).map(([x, y, z], i) => [x, y, z + 0.016, 0.015 - i * 0.004])
        spine(g, fire, points, 3)
      }
      prev = row
    }
  }
}

function tail(g, t, fire) {
  const skinline = []
  for (let j = 0; j <= 14; j++) {
    const u = j / 14,
      a = u * PI
    const x = (1 - cos(a)) * 1.657 + sin(t * 0.91 - a * 1.1) * 0.485 * u
    const y = 0.341 + 0.973 * (1 - u) ** 4 + u ** 5 * (0.86 + 0.43 * sin(t * 2.08 - u * 4.6))
    const z = -0.751 - 2.54 * sin(a * 0.864) + sin(t + a) * 0.353 * u
    skinline.push([x, y, z, 0.082 + 0.335 * (1 - u) ** 1.73, j % 4 ? skin : scale])
    if (j > 0 && j % 2 === 0)
      g.rod(root, [x, y, z], [x + 0.196, y + 0.589 - u * 0.318, z - 0.161], 0.137 - 0.059 * u, 0, 6)
  }
  const [x, y, z] = skinline[14]
  skinline.push([x + 0.124, y + 0.081, z + 0.161, 0.139, root], [x + 0.162, y + 0.234, z + 0.529, 0])
  spine(g, skin, skinline, 8)
  g.ball(fire, [x - 0.051, y + 0.01, z + 0.06], [0.057, 0.128, 0.077], 5, 4)
}

function leg(g, s, hip, lift, stride) {
  const knee = [s * 1.467, 0.829 + lift, 0.326 + stride]
  const foot = [s * 1.188, 0.252 + lift, 0.064 + stride]
  spine(
    g,
    skin,
    [
      [...hip, 0.486],
      [...mix(hip, knee, 0.52), 0.565],
      [...knee, 0.396],
      [...foot, 0.258],
    ],
    10,
  )
  g.ball(scale, knee, [0.498, 0.519, 0.481], 9, 6)
  g.ball(skin, add(foot, [s * 0.146, 0.257, -0.107]), [0.432, 0.437, 0.406], 9, 6)
  const h = g.at(knee, s * 0.293)
  h.ball(skin, [0, 0.043, 0.245], [0.359, 0.316, 0.291], 8, 5)
  for (let i = 0; i < 4; i++) {
    const a = 1.327 - 0.379 * i
    const x = s * sin(a),
      z = cos(a)
    h.ball(ridge, [x * 0.437, 0.124, z * 0.44], [0.119, 0.126, 0.132], 6, 4)
    spine(
      h,
      bone,
      [
        [x * 0.25, 0.142, z * 0.327, 0.134, root],
        [x * 0.489, 0.231, z * 0.42, 0.071],
        [x * (0.821 - i * 0.049), 0.451 + 0.192 * sin(i * 2), z * 0.659, 0],
      ],
      5,
    )
  }
  h.rod(root, [s * 0.38, 0.026, 0.065], [s * 0.683, -0.035, 0.112], 0.099, 0, 6)
  const f = g.at(foot, s * 0.299)
  f.ball(dark, [0, -0.013, 0.044], [0.384, 0.239, 0.458], 9, 6)
  for (let i = -1; i <= 1; i++) {
    f.ball(skin, [i * 0.249, -0.081, 0.341], [0.174, 0.167, 0.276], 7, 4)
    spine(
      f,
      bone,
      [
        [i * 0.241, -0.038, 0.447, 0.12, root],
        [i * 0.316, -0.052, 0.62, 0.082],
        [i * 0.361, -0.21, 0.837 - 0.11 * i * i, 0],
      ],
      6,
    )
  }
}

function axis(g, a, b) {
  const [x, y, z] = sub(b, a)
  return g.at(a, atan2(x, z), atan2(y, hypot(x, z)))
}

function arm(g, s, base, hand, fire) {
  // Pole vector IK keeps both hands locked to the moving shaft.
  const span = sub(hand, base),
    dir = unit(span),
    pole = [s, -0.612, -0.424]
  const out = unit(add(pole, dir, -dot(pole, dir)))
  const elbow = add(mix(base, hand, 0.467), out, sqrt(max(0.127, 1.927 - dot(span, span) * 0.242)))
  g.ball(skin, base, [0.592, 0.586, 0.591], 10, 6)
  const upper = axis(g, base, elbow),
    u = length(sub(base, elbow))
  spine(
    upper,
    skin,
    [
      [0, 0, 0, 0.402],
      [0, 0.066, 0.447 * u, 0.467],
      [0, 0, u, 0.322],
    ],
    9,
  )
  upper.ball(scale, [0, -0.123, 0.573 * u], [0.371, 0.384, 0.413 * u], 8, 5)
  g.ball(scale, elbow, [0.348, 0.361, 0.369], 8, 5)
  for (let i = 0; i < 3; i++) {
    const p = add(base, [s * (0.22 + i * 0.099), 0.378 - i * 0.11, 0.107])
    spine(g, bone, [
      [...p, 0.142, dark],
      [...add(p, [s * 0.171, 0.103, -0.042]), 0.084, root],
      [...add(p, [s * (0.327 + i * 0.11), 0.41 - i * 0.086, -0.175]), 0],
    ])
    const q = add(elbow, [0, i * 0.148 - 0.151, -0.053])
    g.rod(root, q, add(q, [s * (0.74 - 0.093 * i), 0.187 - i * 0.074, -0.327]), 0.162, 0, 6)
  }
  const f = axis(g, elbow, hand),
    l = length(sub(elbow, hand))
  spine(
    f,
    skin,
    [
      [0, 0, 0, 0.306],
      [0, 0, 0.251 * l, 0.393],
      [0, 0, 0.52 * l, 0.324],
      [0, 0, 0.827 * l, 0.208],
      [0, 0, l, 0.183],
    ],
    9,
  )
  for (let i = 0; i < 6; i++) {
    const x = cos((i * PI) / 3),
      y = sin((i * PI) / 3)
    spine(
      f,
      i % 2 ? ridge : scale,
      [
        [x * 0.24, y * 0.24, 0, 0.094],
        [x * 0.33, y * 0.33, l * 0.255, 0.102],
        [x * 0.252, y * 0.252, l * 0.516, 0.078],
        [x * 0.183, y * 0.183, l * 0.85, 0],
      ],
      5,
    )
  }
  spine(
    f,
    bronze,
    [
      [0, 0, l * 0.621, 0.277],
      [0, 0, l * 0.649, 0.342, gold],
      [0, 0, l * 0.69, 0.334, dark],
      [0, 0, l * 0.745, 0.329, fire],
      [0, 0, l * 0.762, 0.328, bronze],
      [0, 0, l * 0.816, 0.309],
      [0, 0, l * 0.832, 0.191],
    ],
    9,
  )
  return sub(elbow, hand)
}

function claw(g, s) {
  g.ball(skin, [0, 0.071, 0], [0.252, 0.236, 0.319], 8, 6)
  for (let i = -1; i <= 1; i++) {
    const z = i * 0.171
    spine(
      g,
      ridge,
      [
        [0.041, 0.217, z, 0.094],
        [0.198, 0.132, z, 0.113],
        [0.221, -0.062, z, 0.098, skin],
        [0.137, -0.165, z, 0.073, root],
        [0.021, -0.207, z, 0.044, bone],
        [-0.062, -0.197, z, 0],
      ],
      6,
    )
  }
  spine(g, skin, [
    [-0.079, 0.157, 0.18 * s, 0.163],
    [-0.211, 0.073, 0.24 * s, 0.127],
    [-0.212, -0.116, 0.143 * s, 0.093, root],
    [-0.103, -0.193, 0.061 * s, 0],
  ])
}

// Carved, octagonal slab. Inset faces reflect the diadem's split sun motif.
function stone(g, fire) {
  const rim = [
    [-0.406, -0.71],
    [0.406, -0.71],
    [0.71, -0.406],
    [0.71, 0.406],
    [0.406, 0.71],
    [-0.406, 0.71],
    [-0.71, 0.406],
    [-0.71, -0.406],
  ]
  const section = (z, r) => rim.map(([x, y]) => [x * r, y * r, z])
  for (const s of leftRight) {
    let before = section(0, 0.923)
    for (const [z, r, c] of [
      [0.55, 0.923, soot],
      [0.598, 1, iron],
      [0.625, 1.015, gold],
      [0.733, 1.015, bronze],
      [0.771, 0.977, iron],
      [0.805, 0.977, fire],
      [0.842, 1.057, deep],
      [0.942, 1.057, iron],
      [1, 0.918, '5b5146'],
    ]) {
      const row = section(z * s, r)
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8
        g.quad(c, before[j], before[k], row[k], row[j])
      }
      before = row
    }
    for (let i = 0; i < 8; i++) g.tri(soot, before[i], before[(i + 1) % 8], [0, 0, s])
    const end = [0, 0, s * 1.011]
    g.rod(bronze, end, [0, 0, 0.99 * s], 0.452, 0.49, 8)
    g.rod(iron, end, [0, 0, s * 1.041], 0.408, 0.345, 8)
    g.rod(fire, [0, 0, 1.044 * s], [0, 0, 1.037 * s], 0.189, 0.206, 4)
  }
  for (let i = 0; i < 4; i++) {
    const f = g.at([0, 0, 0], 0, 0, (i * PI) / 2)
    for (const s of leftRight) {
      f.box(iron, [s * 0.355, 0.665, 0], [0.041, 0.039, 0.551])
      f.rod(gold, [0, 0.713, s * 0.68], [0, 0.768, s * 0.68], 0.083, 0.055, 6)
      // Chipped inlays at the bevels, with a split hand-cut rune on each face.
      for (let j = 0; j < 4; j++) {
        const a = 0.313 - j * 0.204,
          b = 0.498 - j * 0.149
        f.tri('605044', [a, 0.711, s * 0.918], [a + 0.018, 0.711, s * 0.849], [b, 0.711, s * 0.933])
        f.tri(deep, [a, 0.717, s * 0.661], [a + 0.026, 0.717, s * 0.735], [b, 0.717, s * 0.692])
      }
      const point = [0, 0.739, 0.521 * s]
      for (const d of leftRight) {
        f.tri(iron, [d * 0.312, 0.665, 0], point, [0, 0.757, 0])
        f.tri(bronze, [d * 0.251, 0.698, 0], point, [0, 0.798, 0])
        f.tri(deep, [d * 0.184, 0.734, 0], [0, 0.76, 0.362 * s], [0, 0.811, 0])
        f.tri(fire, [d * 0.102, 0.782, 0], [0, 0.79, 0.274 * s], [0, 0.831, 0])
        f.tri(soot, [d * 0.041, 0.824, 0], [0, 0.824, 0.189 * s], [0, 0.846, 0])
        f.tri(
          iron,
          [d * 0.279, 0.688, 0.526 * s],
          [d * 0.292, 0.692, 0.141 * s],
          [d * 0.096, 0.749, 0.538 * s],
        )
      }
    }
  }
}

function maul(g, d, fire) {
  stone(g.at([0, 0, d]), fire)
  g.rod('422f29', [0, 0, -1.92], [0, 0, d - 0.892], 0.124, 0.142, 9)
  for (const z of [-1.76, -1.611, -1.012, 0, 1.026, d - 1.397]) {
    g.rod(bronze, [0, 0, z], [0, 0, z + 0.049], 0.155, 0.153, 9)
  }
  g.rod(iron, [0, 0, d - 1.332], [0, 0, d - 0.944], 0.156, 0.267, 9)
  g.rod(soot, [0, 0, -1.867], [0, 0, -2.066], 0.098, 0.298, 8)
  g.rod(bronze, [0, 0, -2.051], [0, 0, -2.103], 0.309, 0.309, 8)
  g.rod(iron, [0, 0, -2.102], [0, 0, -2.561], 0.309, 0.018, 8)
  for (let i = 0; i < 6; i++) {
    const f = g.at([0, 0, -2.145], 0, 0, (i * PI) / 3)
    f.tri(gold, [0, 0.179, 0.153], [0.084, 0.296, 0.074], [0, 0.443, -0.296])
    f.tri(bronze, [0, 0.179, 0.153], [-0.084, 0.296, 0.074], [0, 0.443, -0.296])
    f.tri(soot, [-0.084, 0.296, 0.074], [0.084, 0.296, 0.074], [0, 0.443, -0.296])
  }
}

export function warden(g, s, t) {
  const { move, phase, u } = s
  const charge = phase === 'wind' ? u : phase === 'strike' ? 1 - u : 0
  const hurt = move === 'stagger' ? sin(PI * u) : 0,
    fall = move === 'dead' ? smooth(u * 1.341) : 0
  // Once combat has ended the mallet falls first, pulling both arms down.
  const drop = smooth(fall * 1.57)
  const grip = mix(s.grip, [0.016, 0.466, 2.447], drop),
    head = mix(s.head, [-3.127, 0.799, 2.195], drop)
  const leap = move === 'leap' && phase === 'strike' ? sin(u * PI) : 0
  const step = move === 'walk' ? 1 : 0
  const breath = sin(t * (s.rage ? 3.9 : 2.44)) * (1 - fall)
  const up = max(0, min(1, (grip[1] - 1.99) * 0.51))
  const low = max(0, min(1, (1.89 - grip[1]) * 2.7))
  const sway = grip[0] * 0.183 + step * cos(s.walk) * 0.096
  const twist = atan2(grip[0], max(0.431, grip[2])) * 0.657 + step * cos(s.walk) * 0.084
  const base = [
    sway,
    1.65 +
      0.045 * breath +
      up * 0.209 -
      low * 0.186 +
      0.045 * step * cos(2 * s.walk) -
      0.26 * hurt -
      fall * 0.577,
    0.048 - up * 0.288 + low * 0.072 - 0.248 * hurt,
  ]
  const bow = -0.966 * fall,
    cant = 0.215 * fall
  const body = g.at(base, twist, bow, cant),
    frame = axes(twist, bow, cant)
  const pos = (x, y, z) => add(base, pt([x, y, z], frame))
  const cold = fall > 0.459
  const fire = cold ? '54342a' : s.rage ? '!ff8222' : charge > 0.63 ? '!ffad47' : '!e94e13'
  tail(g.at([0, -0.214 * fall, 0]), t, fire)
  chest(body, fire)
  skull(
    body.at(
      [-0.235 * up, 1.666 + 0.022 * breath, 0.826 - 0.184 * up + 0.161 * low],
      -0.674 * twist,
      0.025 * breath - 0.106 * low + 0.094 * up + 0.146 * hurt - 0.098 * fall,
      0.093 * hurt - 0.085 * twist,
    ),
    0.021 + 0.018 * breath + 0.146 * charge + 0.042 * hurt,
    fire,
    cold,
  )
  const dir = unit(sub(head, grip)),
    reach = length(sub(head, grip))
  const [right, top] = axes(atan2(dir[0], dir[2]), atan2(dir[1], hypot(dir[0], dir[2])))
  const handle = axis(g, grip, head)
  maul(handle, reach, fire)
  for (const side of leftRight) {
    const spread = 0.215 * charge + 0.246 * leap - 0.395 * fall
    const flick = sin(t * 1.82 + side * 0.372) * 0.051
    wing(
      body.at(
        [side * 0.926, 1.137, -0.429],
        side * (0.013 - spread + flick),
        flick,
        side * (spread + flick - 0.044 * step * cos(s.walk)),
      ),
      side,
      t,
      fire,
    )
    leg(
      g,
      side,
      pos(side * 0.717, -0.359, -0.168),
      0.284 * step * max(0, sin(s.walk) * side) + leap * 0.397,
      side * step * cos(s.walk) * 0.427 + leap * 0.218,
    )
    const hold = -side * min(0.448 + 0.356 * max(0, -dir[0]), max(0.316, reach - 1.433))
    const shoulder = pos(side * 1.31, 1.196 + up * 0.32, 0.053 + low * 0.173)
    const wrist = arm(g, side, shoulder, add(grip, dir, hold), fire)
    // Roll the grip to face the forearm, independent of the maul's yaw.
    claw(handle.at([0, 0, hold], 0, 0, atan2(-dot(right, wrist), dot(top, wrist)) - 0.21), side)
  }
}
