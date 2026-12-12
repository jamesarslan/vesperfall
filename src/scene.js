import {
  batch,
  clamp,
  sin,
  cos,
  hypot,
  min,
  max,
  PI,
  tau,
  world,
  axes,
  dot,
  sub,
  along,
} from './shape.js'
import { vestibule, approach, veil, balcony } from './gate.js'
import { framing } from './camera.js'
import { renderer } from './render.js'
import { abbey, fires } from './abbey.js'
import { knight } from './knight.js'
import { warden } from './warden.js'

function camera(s, t, w, h, opening, shake) {
  const ratio = w / h,
    small = ratio < 0.94
  let yaw,
    tilt = 0,
    x,
    z,
    y,
    cx = w * 0.5,
    cy = h * 0.5,
    f
  if (opening) {
    yaw = sin(t * 0.19) * 0.031
    x = 0
    z = -5.7 + 0.23 * sin(t * 0.27)
    y = 2.29 + 0.075 * sin(t * 0.48)
    if (!small) {
      f = min(1.095 * h, 0.572 * w)
      cx = w * 0.666
      cy = h * 0.555
    } else {
      f = min(1.025 * w, h * 0.845)
      cy = h * 0.496
      cx = w * 0.5
    }
  } else {
    ;({ x, y, z, yaw, tilt, f, cx, cy } = framing(s, w, h))
  }
  cx += shake * sin(183 * t)
  cy += shake * cos(141 * t)
  const [r, u, d] = axes(yaw, tilt)
  return { pos: [x, y, z], r, u, d, w, h, cx, cy, f, time: t }
}

export function scene(el, fx) {
  const staticBatch = batch(),
    actors = batch()
  abbey(staticBatch.g)
  const render = renderer(el, staticBatch.data(), vestibule())
  const c = fx.getContext('2d')
  let sparks = [],
    trails = [],
    waves = [],
    shake = 0,
    stain = 0
  function clear() {
    sparks = []
    trails = []
    waves = []
    shake = stain = 0
  }
  const random = () => Math.random() - 0.5
  function event({ type, q, power }) {
    const hurt = type === 'hurt' || type === 'guardbreak',
      heal = type === 'heal',
      dodge = type === 'evade'
    const ground = type === 'land' || type === 'won'
    if (hurt) stain = 0.64
    if (!dodge && !heal) shake = max(shake, 4.6 * power)
    if (ground || type === 'block') waves.push([q, 0, power])
    const count = type === 'won' ? 185 : heal ? 54 : ground ? 70 : 28
    for (let i = 0; i < count; i++) {
      sparks.push({
        x: q[0],
        y: q[1],
        z: q[2],
        dx: random() * power * (heal ? 1.42 : 6),
        dy: heal ? 2.16 : (random() + 0.66) * power * 4,
        dz: random() * 5 * power,
        life: 0.23 + Math.random() * 0.54,
        color: hurt ? '#fc5431' : dodge || type === 'block' ? '#a1e2ff' : i % 3 ? '#ffc763' : '#fff0c9',
        heal,
      })
    }
  }
  function draw(s, t, dt, opening, calm, debug) {
    const { p, b } = s,
      w = fx.clientWidth,
      h = fx.clientHeight
    if (!w || !h) return
    const gate = s.gate
    const entering = gate != null && gate < 0.75
    const frame = entering ? approach(s, t, w, h) : camera(s, t, w, h, opening, calm ? 0 : shake)
    const { pos, r, d, u, cx, cy, f } = frame
    const project = (q) => {
      const v = sub(q, pos),
        z = dot(v, d),
        k = f / max(0.12, z)
      return [cx + dot(v, r) * k, cy - dot(v, u) * k, z, k]
    }
    const g = actors.g
    actors.clear()
    // Fade geometry between the eye and the knight when orbiting through the Warden.
    const delta = sub([b.x, 2, b.z], pos)
    frame.obstructed =
      gate == null &&
      !opening &&
      dot(delta, d) < dot(sub([p.x, 1.22, p.z], pos), d) - 0.72 &&
      Math.abs(dot(delta, r)) < 2.35
    if (!entering && (render.webgl || !frame.obstructed)) warden(g.at([b.x, b.lift, b.z], b.yaw), b, t)
    const hero = opening ? { ...p, x: -1.39, z: -1.3, yaw: 0.39 } : p
    if (!entering && gate != null && p.lift > 3.1) balcony(g)
    knight(g.at([hero.x, hero.lift || 0, hero.z], p.action === 1 ? p.roll : hero.yaw), hero, t)
    if (!entering)
      for (const [x, y, z, k] of fires)
        for (let i = 0; i < 5; i++) {
          const a = i * 2.35 + t * 1.2
          g.rod(
            i % 2 ? '!ff6b10' : '!ffce62',
            [x + 0.16 * sin(a), y, z + 0.16 * cos(a)],
            [x + 0.233 * sin(a + t * 2.9), y + (0.63 + 0.27 * sin(a + t * 8)) * k, z + 0.22 * cos(a)],
            0.14 * k,
            0,
            5,
          )
        }
    render.draw(frame, b, hero, actors.data())
    c.setTransform(fx.width / w, 0, 0, fx.height / h, 0, 0)
    c.clearRect(0, 0, w, h)
    c.globalCompositeOperation = 'lighter'
    const glow = (x, y, k, col, strength) => {
      if (x < -k || y < -k || x > w + k || y > h + k || k < 0.32 || k > w * 2) return
      c.globalAlpha = clamp(strength)
      const grad = c.createRadialGradient(x, y, 0, x, y, k)
      grad.addColorStop(0, col)
      grad.addColorStop(0.31, col + '70')
      grad.addColorStop(1, col + '00')
      c.fillStyle = grad
      c.fillRect(x - k, y - k, 2 * k, 2 * k)
    }
    const halo = ([x, y, z], size, col, strength) => {
      const [a, b, d, f] = project([x, y, z])
      if (d > 0.32) glow(a, b, size * f, col, strength)
    }
    if (entering) {
      for (const x of [-2.75, 2.75]) halo([x, 2.38, -1.12], 1.84, '#ff7b2c', 0.97 + 0.026 * sin(t * 9))
      halo([0, 1.4, 0], 3.2, '#d7eaff', 0.17)
      veil(c, w, h, t, gate)
      return
    }
    halo([0, 10.6, 20], 8.17, '#ffb14d', 0.31)
    for (let [x, y, z, k] of fires) {
      const light = project([x, y + 0.38, z])
      // Suppress screen-space glow where a foreground figure covers its source.
      const covered = (o, H, W) => {
        const q = project([o.x, (o.lift || 0) + H * 0.5, o.z])
        const cap = (v) => clamp(v, 0, 1)
        return light[2] > q[2] && q[2] > 0
          ? cap(
              (Math.hypot((q[0] - light[0]) / (W * q[3]), (q[1] - light[1]) / (H * 0.58 * q[3])) -
                0.86) *
                2.5,
            )
          : 1
      }
      const flicker = (0.86 + 0.13 * sin(t * 10 + x)) * covered(b, 4.14, 1.98) * covered(hero, 2, 0.56)
      if (!flicker) continue
      halo([x, y + 0.38, z], 2.42 * k, '#ff641c', flicker * 0.65)
      halo([x, y + 0.41, z], 0.62 * k, '#ffbb51', flicker * 0.86)
    }
    if (b.move !== 'dead') {
      const hot = b.phase === 'wind' ? b.u * b.u : b.phase === 'strike' ? 1 : 0
      const [x, y, z] = world(b, b.head)
      halo([x, y, z], 1.61, '#ff6014', 0.16 + 0.42 * hot)
      if (b.rage) halo(world(b, [0, 2.7, 0.96]), 3, '#ec3d0c', 0.16)
    }
    if (p.action === 4) halo([p.x, 1.27, p.z], 1.23, '#f8b334', sin(p.u * PI) * 0.57)
    // Ash floats in the world. The brighter flecks closer to the lens drift faster.
    if (!calm)
      for (let i = 0; i < 221; i++) {
        const x = sin(i * 508.6) * 11 + 0.54 * sin(t * 0.44 + i),
          z = cos(i * 33.571) * 11
        const [a, y, D, k] = project([x, (t * (0.24 + 0.19 * sin(i)) + 17.7 * i) % 6, z])
        if (D < 1 || y > h || a < 0 || a > w) continue
        const size = clamp(k * 0.014, 0.67, 2.45)
        c.globalAlpha = 0.6 + 0.39 * sin(1.7 * t + i)
        c.fillStyle = i % 4 ? '#ffa23d' : '#fff1c8'
        c.fillRect(a, y, size, size * (1.72 + sin(i)))
        if (i % 6 === 0) glow(a, y, size * 6, '#ff7014', 0.37)
      }
    function line(q, end, col, width, alpha) {
      const [x, y, z] = project(q),
        [X, Y, Z] = project(end)
      if (z < 0.23 || Z < 0.23) return
      c.lineWidth = width
      c.globalAlpha = clamp(alpha)
      c.strokeStyle = col
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    if (!opening) {
      const swinging = b.phase === 'strike' && b.move !== 'leap'
      const tracks = (live, q, end, owner, col) => {
        if (!live || dt <= 0) return
        const prev = trails.findLast
          ? trails.findLast((k) => k.owner === owner)
          : trails
              .slice()
              .reverse()
              .find((k) => k.owner === owner)
        if (prev && prev.life > 0.085) line(prev.q, q, col, 3, 0.69)
        trails.push({ q, end, life: 0.17, owner, col })
      }
      tracks(p.live, world(p, p.tip), world(p, p.hand), p, '#ffe4ac')
      tracks(swinging, world(b, b.head), world(b, b.grip), b, '#ff681e')
      for (let j = trails.length - 1; j >= 0; j--) {
        const k = trails[j]
        if ((k.life -= dt) <= 0) {
          trails.splice(j, 1)
          continue
        }
        let n = j - 1
        while (n >= 0 && trails[n].owner !== k.owner) n--
        const prev = trails[n]
        if (!prev) continue
        const poly = [prev.q, k.q, along(k.q, k.end, 0.73), along(prev.q, prev.end, 0.73)].map(project)
        if (poly.some((a) => a[2] < 0.23)) continue
        c.beginPath()
        for (const [x, y] of poly) c.lineTo(x, y)
        c.fillStyle = k.col
        c.globalAlpha = k.life * 1.3
        c.fill()
        line(prev.q, k.q, k.col, 2, k.life * 3)
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const a = sparks[i]
        if ((a.life -= dt) <= 0) {
          sparks.splice(i, 1)
          continue
        }
        a.x += a.dx * dt
        a.y += a.dy * dt
        a.z += a.dz * dt
        if (!a.heal) a.dy -= dt * 11
        if (a.y < 0) {
          a.y = 0.05
          a.dy *= -0.33
        }
        line(
          [a.x, a.y, a.z],
          [a.x - 0.032 * a.dx, a.y - 0.036 * a.dy, a.z - 0.032 * a.dz],
          a.color,
          1.77,
          a.life * 2,
        )
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const v = waves[i],
          q = v[0],
          a = (v[1] += dt * 2.28)
        if (a >= 1) {
          waves.splice(i, 1)
          continue
        }
        const pt = (j) => [
          q[0] + sin((j * tau) / 56) * a * v[2] * 2.33,
          0.047,
          q[2] + cos((j * tau) / 56) * a * v[2] * 2.33,
        ]
        for (let j = 0; j < 56; j++) line(pt(j), pt(j + 1), '#ffa13b', 3, (1 - a) * 0.78)
      }
      if (debug) {
        // The core tests upright body capsules and the very same moving segments.
        function show(a, b, r, color) {
          const A = project(a),
            B = project(b)
          if (min(A[2], B[2]) < 0.25) return
          c.lineCap = 'round'
          line(a, b, color, (A[3] + B[3]) * r, 0.18)
          line(a, b, color, 1, 0.76)
          for (const pt of [A, B]) {
            c.beginPath()
            c.arc(pt[0], pt[1], r * pt[3], 0, tau)
            c.stroke()
          }
        }
        show([p.x, 0.4, p.z], [p.x, 1.39, p.z], 0.37, p.safe ? '#4efcc9' : '#b9d1ff')
        show([b.x, b.lift + 1.02, b.z], [b.x, b.lift + 2.55, b.z], 1.32, '#ffbc5a')
        if (p.live) show(world(p, p.hand), world(p, p.tip), 0.14, '#adfff7')
        if (swinging || (b.phase === 'wind' && b.move !== 'leap')) {
          const h = world(b, b.grip),
            a = world(b, b.head),
            color = swinging ? '#ff3a22' : '#ffb548'
          show(along(h, a, -0.08), a, 0.205, color)
          show(along(h, a, 0.87), along(h, a, 1.12), 0.86, color)
        }
        if (b.move === 'leap' && b.phase !== 'idle' && (b.phase !== 'rest' || b.ticks <= 8)) {
          const edge = (i) => [b.x + 3.42 * sin((i * tau) / 48), 0.078, b.z + 3.42 * cos((i * tau) / 48)]
          for (let j = 0; j < 48; j++) line(edge(j), edge(j + 1), '#ff6542', 3, 0.97)
        }
        c.lineCap = 'butt'
      }
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    if (gate != null && gate < 1) veil(c, w, h, t, gate)
    if (!opening && s.view?.lock) {
      const [x, y, d] = project([b.x, b.lift + 2.7, b.z])
      if (d > 0.15) {
        const size = clamp(h * 0.011, 5, 11)
        glow(x, y, 2.4 * size, '#ffd989', 0.78)
        c.globalAlpha = 1
        c.beginPath()
        c.arc(x, y, size, 0, tau)
        c.lineWidth = 3.5
        c.strokeStyle = '#170f0ab3'
        c.stroke()
        c.lineWidth = 1.5
        c.strokeStyle = c.fillStyle = '#fffae5'
        c.stroke()
        c.beginPath()
        c.arc(x, y, size * 0.27, 0, tau)
        c.fill()
      }
    }
    if (stain > 0) {
      const v = c.createRadialGradient(w / 2, h / 2, 0.27 * h, w / 2, h / 2, 0.54 * hypot(w, h))
      v.addColorStop(0, '#a11b0a00')
      v.addColorStop(1, '#b20f05')
      c.fillStyle = v
      c.globalAlpha = stain
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
    }
    shake = max(0, shake - dt * 42)
    stain = max(0, stain - dt * 1.19)
  }
  return { draw, clear, event, webgl: render.webgl }
}
