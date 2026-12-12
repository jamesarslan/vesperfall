import { clamp, sin, cos, atan2, hypot, turn, mix, min, max, sqrt, abs, PI } from './shape.js'
import { fires } from './abbey.js'

const bearing = ({ p, b }) => atan2(b.x - p.x, b.z - p.z)
const range = ({ p, b }) => hypot(b.x - p.x, b.z - p.z)
export function attach(s) {
  s.view = { yaw: s.aim, pitch: -0.19, arm: 4.85, lock: false, offset: 0, reset: 0 }
}
export function lock(s) {
  const v = s.view
  if (v.lock) {
    s.aim = v.yaw
    v.lock = false
    return 'Free look'
  }
  if (range(s) > 20 || cos(bearing(s) - v.yaw) < 0.32) {
    v.reset = 48
    return range(s) > 20 ? 'Out of range' : 'Camera centered'
  }
  v.lock = true
  s.aim = bearing(s)
  v.reset = 0
  return 'Target locked'
}
export function orbit(s, x, y) {
  const v = s.view
  if (v.lock || s.stage !== 'play' || !(x || y)) return
  v.reset = 0
  s.aim = v.yaw += x
  v.pitch = clamp(v.pitch - y, -1, 0.19)
}
export function dodge(s, x, z) {
  const a = atan2(x, z)
  const moving = hypot(x, z) > 0.15
  if (s.view?.lock) {
    // Commit at the input edge, even if the target crosses behind us before recovery.
    return bearing(s) + (moving ? (abs(x) >= abs(z) ? (Math.sign(x) * PI) / 2 : z > 0 ? 0 : PI) : PI)
  }
  return moving ? s.aim + a : (s.view ? s.p.yaw : s.aim) + PI
}

// Cast the horizontal camera arm against the nave and the individual braziers.
// Compress immediately and ease out. Never rotate the player's movement basis here.
function clearance(p, yaw) {
  const x = sin(yaw),
    z = cos(yaw),
    dot = x * p.x + z * p.z
  let free = dot + sqrt(15.85 ** 2 - (x * p.z - z * p.x) ** 2)
  if (hypot(p.x, p.z) > 7.8) {
    for (const [a, , b] of fires) {
      const u = p.x - a,
        w = p.z - b,
        across = abs(u * z - w * x),
        ahead = u * x + w * z
      if (ahead > 0 && across < 1.6) {
        const r = sqrt(max(0, 0.82 ** 2 - across ** 2))
        free = min(free, ahead - r + max(0, across - 0.82) ** 2 * 8)
      }
    }
  }
  return free
}
export function follow(s) {
  const { p, b, view: v } = s
  const dist = range(s)
  if (v.lock && (s.stage !== 'play' || dist > 20)) lock(s)
  const close = clamp((7 - dist) / 5)
  if (v.lock) {
    s.aim = bearing(s)
    v.yaw = mix(v.yaw, turn(v.yaw, s.aim - 0.18 - 0.1 * close, 0.53), 0.134)
    v.pitch = mix(v.pitch, -0.2 + 0.15 * close + 0.05 * b.lift, 0.078)
  } else if (v.reset) {
    v.reset--
    s.aim = v.yaw = turn(v.yaw, p.yaw, 0.088)
    v.pitch = mix(v.pitch, -0.19, 0.12)
  }
  v.offset = mix(v.offset, v.lock ? 0.066 : 0, 0.11)
  const length = (4.85 + (v.lock ? close * 0.36 : 0)) * cos(v.pitch)
  v.arm = min(clearance(p, v.yaw), mix(v.arm, length, 0.068))
}
export function framing({ p, view: v, stage, b }, w, h) {
  const { yaw, arm, pitch } = v
  const x = p.x - arm * sin(yaw),
    z = p.z - arm * cos(yaw)
  const y = max(
    0.39 + 0.75 * clamp((hypot(x, z) - 13) / 2),
    1.22 + (p.lift || 0) - arm * Math.tan(pitch),
  )
  // Re-aim at a fixed point on the knight when the floor lifts the camera.
  const tilt = atan2(1.22 + (p.lift || 0) - y, arm)
  const f = min(0.956 * h, 1.08 * w, (0.213 * h * arm) / cos(tilt))
  const cx = w * 0.5 - f * v.offset
  const cy = h * ((w / h < 0.94 ? 0.475 : 0.59) + (stage === 'won' ? 0.035 * b.u : 0))
  return { x, y, z, yaw, tilt, f, cx, cy }
}
