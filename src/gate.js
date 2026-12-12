import { portal } from './portal.js'
import { blade } from './combat.js'
import { batch, PI, world, sin, cos, ease, mix, axes, min } from './shape.js'

// The vestibule is a separate set. Switch to the nave while the eye is inside the mist.
export function vestibule() {
  const mesh = batch()
  portal(mesh.g)
  mesh.g.quad([4, 0.68, 0.78], [-1.77, 0, 0], [1.77, 0, 0], [1.77, 6.6, 0], [-1.77, 6.6, 0])
  return mesh.data()
}
export function approach({ p }, t, w, h) {
  const u = p.gate
  const forward = ease(0.42, 0.87, u)
  const walk = ease(0, 1.08, t)
  p.z = -2.53 + 1.91 * walk + 2.35 * forward
  p.move = (1 - ease(0.64, 1.09, t)) * 0.81 + sin(PI * forward) * 0.96
  p.walk = (p.z + 2.53) * 3.35
  const distance = 4.46 - 0.87 * walk - 2.44 * ease(0.24, 0.81, u)
  const side = 0.26 * (1 - walk) + 0.91 * sin(PI * u)
  const pos = [side, 2.5 - 0.56 * walk + cos(p.walk * 2) * 0.027 * p.move, p.z - distance]
  const [r, up, d] = axes(-Math.atan2(side, distance), -0.125 + 0.056 * walk)
  return {
    r,
    u: up,
    d,
    w,
    h,
    pos,
    cx: w * 0.5,
    cy: h * (w < h ? 0.46 : 0.54),
    f: min(h * 0.92, w * 1.04),
    time: t,
  }
}
// The ledge is a cinematic set above the entrance. During the fall, simulation
// ticks trace the actual blade just like an ordinary strike in the nave.
export function balcony(g) {
  for (const [color, y, r, h] of [
    ['35313a', 4.72, 2.66, 0.61],
    ['be9651', 5.31, 2.69, 0.06],
    ['625e64', 5.37, 2.74, 0.13],
    ['b89155', 5.5, 2.46, 0.01],
    ['373744', 5.51, 2.4, 0.01],
  ]) {
    g.rod(color, [0, y, -3.55], [0, y + h, -3.55], r, r, 28)
  }
  for (const x of [-1.52, 1.52]) {
    g.rod('47434b', [x, 5.48, -1.81], [x, 6.12, -1.81], 0.16, 0.11, 8)
    g.rod('d4ac68', [x, 6.12, -1.81], [x, 6.46, -1.81], 0.13, 0, 8)
  }
}
export function descend(s) {
  const { p, b, e, view: v } = s
  const n = s.fall || 0,
    u = min(1, n / 105)
  const k = 1 - ease(0.23, 1, u)
  p.z = -1.24 + 2.64 * u
  p.lift = 5.52 * (1 - u * u)
  p.move = sin(u * PI) * 0.92
  p.walk = 2.2 + u * 3
  v.pitch = -0.19 - k * 0.71
  v.arm = 4.85 - 2.04 * k
  v.yaw = -0.48 * k
  v.offset = 0.14 * k
  if (s.plunge && n > 0) {
    p.action = 3
    p.u = 0.18 + 0.49 * u
    blade(p)
    const tip = world(p, p.tip)
    if (!s.hits && p.live && e.touch(b.x, 1.02, 2.55, b.z, ...world(p, p.hand), ...tip, 1.46)) {
      e.strike(208, 64)
      b.flash = 1
      s.hits++
      s.events.push({ type: 'heavy', q: tip, power: 2 })
    }
  }
  if (n) {
    s.time += 1 / 120
    if (n === 105) {
      e.z.value = p.z
      p.action = p.u = p.move = 0
      blade(p)
      s.events.push({ type: 'land', q: [0, 0.1, p.z], power: 1 })
      return true
    }
    s.fall++
  }
  return false
}
export function veil(c, w, h, t, u) {
  const crossed = ease(0.44, 0.74, u) * (1 - ease(0.765, 1, u))
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = crossed
  c.fillStyle = '#ced9df'
  c.fillRect(0, 0, w, h)
  // Low rolling wisps lift as the knight crosses.
  for (let i = 0; i < 32; i++) {
    const x = (0.5 + 0.62 * sin(i * 93 + 0.46 * t)) * w,
      y = h * mix(0.81 + 0.12 * cos(i * 83 + t), 0.5 + 0.48 * sin(i * 7 + t), crossed)
    const radius = h * (0.16 + 0.2 * crossed)
    const grad = c.createRadialGradient(x, y, 0, x, y, radius)
    const color = i % 3 ? '#fbfeff' : '#495467'
    grad.addColorStop(0, color)
    grad.addColorStop(1, color + '00')
    c.fillStyle = grad
    c.globalAlpha = (0.065 + crossed * 0.19) * (1 - ease(0.78, 1, u))
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  c.globalAlpha = 1
}
