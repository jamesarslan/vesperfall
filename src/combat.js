import { ease, mix, along, min, max, cos, sin, abs, atan2, hypot, PI, world, turn } from './shape.js'

import { dodge, follow } from './camera.js'

const restHead = [-3.15, 2.82, 1.66],
  restGrip = [0, 2.26, 1.65]
// Windup, swing, recovery in simulation ticks. Commitment starts before the swing.
export const moves = {
  sweep: [112, 55, 121, 26, 'Moon sweep'],
  reverse: [84, 46, 99, 23, 'Backswing'],
  crush: [151, 44, 174, 42, 'Cathedral fall'],
  leap: [135, 55, 185, 36, 'Wingfall'],
  stagger: [0, 0, 146, 0, 'Staggered'],
  dead: [0, 0, 230, 0, 'Fallen'],
}
const active = (b) => b.phase === 'strike' && b.move !== 'leap'
const rest = (s) => s.phase === 'rest'
export function arms(b) {
  const { phase: f, u, move } = b
  const wind = f === 'wind',
    strike = f === 'strike',
    v = wind ? 0 : strike ? u : 1
  let grip = restGrip,
    head = restHead
  const rise = wind ? ease(0, 0.82, u) : rest(b) ? 1 - ease(0.21, 0.98, u) : 1
  b.lift = 0
  if (move === 'sweep' || move === 'reverse') {
    const sign = move === 'sweep' ? 1 : -1
    const a = sign * mix(-1.73, 1.78, v * v * (2.45 - 1.45 * v))
    const d = mix(2.42, 1.16, ease(0, 0.34, v))
    grip = [1.54 * sin(a), 1.58 + 0.28 * (1 - v), 1.34 + 0.48 * cos(a)]
    head = [sin(a) * 4.04, d, cos(a) * 4.04]
  } else if (move === 'crush') {
    const k = ease(0.03, 0.93, v)
    grip = [0, mix(3.98, 1.55, k), 1.26 + k * 0.38 + 0.45 * sin(k * PI)]
    head = [0, mix(6.45, 0.83, k) + 0.74 * sin(PI * k), mix(0.25, 4.12, k) + 1.4 * sin(PI * k)]
  } else if (move === 'leap') {
    b.lift = wind ? 3.5 * ease(0.24, 0.91, u) : strike ? 3.5 * (1 - u * u) : 0
    head = [-3.16, 3.54, 1.52]
    grip = [0, 2.4, 1.66]
  }
  b.head = along(restHead, head, rise)
  b.grip = along(restGrip, grip, rise)
  if ((move === 'reverse' && wind) || (move === 'sweep' && rest(b))) b.head[2] += 4.22 * sin(PI * rise)
}
// The exact same endpoints drive the animated blade and the collision capsule.
export function blade(p) {
  const { action: a, u } = p
  let k = 0,
    theta = 0.59,
    angle = 0.92,
    y = 1.04
  if (a === 2 || a === 7) {
    const t = a === 7 ? ease(0.09, 0.47, u) : ease(0.21, 0.59, u)
    k = ease(0, 0.14, u) * (1 - ease(0.62, 1, u))
    theta = mix(theta, mix(1.82, -1.47, t), k)
    angle = mix(angle, mix(0.29, -0.19, t), k)
    y += k * (0.32 - 0.46 * t)
  } else if (a === 3) {
    k = ease(0, 0.34, u) * (1 - ease(0.68, 1, u))
    const t = ease(0.39, 0.66, u)
    theta = mix(theta, 0.05, k)
    angle = mix(angle, mix(1.94, -0.35, t), k)
    y += k * (1.07 - 1.45 * t)
  } else if (p.guard) {
    theta = 1
    angle = 1.39
  }
  const sn = sin(theta),
    cs = cos(theta)
  p.hand = [mix(0.45, 0.24, k) + 0.43 * sn, y, 0.17 + 0.51 * cs]
  const r = 1.39 * cos(angle)
  p.tip = [p.hand[0] + sn * r, y + 1.39 * sin(angle), p.hand[2] + cs * r]
  p.live =
    (a === 2 && u >= 0.245 && u <= 0.56) ||
    (a === 3 && u >= 0.46 && u <= 0.66) ||
    (a === 7 && u >= 0.13 && u <= 0.45)
}

export function encounter(bytes, practice = false) {
  const e = new WebAssembly.Instance(
    bytes instanceof WebAssembly.Module ? bytes : new WebAssembly.Module(bytes),
  ).exports
  const p = {
    x: 0,
    z: -4,
    yaw: 0,
    walk: 0,
    move: 0,
    action: 0,
    guard: false,
    safe: false,
    u: 0,
    flash: 0,
    roll: 0,
    live: false,
    spent: false,
  }
  const b = {
    x: 0,
    z: 3,
    yaw: PI,
    walk: 0,
    move: 'idle',
    phase: 'idle',
    ticks: 0,
    u: 0,
    flash: 0,
    rage: false,
    lift: 0,
    recover: 65,
    spent: false,
  }
  arms(b)
  blade(p)
  const s = {
    p,
    b,
    e,
    practice,
    stage: 'play',
    time: 0,
    hitstop: 0,
    hits: 0,
    evades: 0,
    damage: 0,
    blocks: 0,
    drinks: 0,
    events: [],
    attack: 0,
    buffer: 0,
    aim: 0,
  }
  const tell = (type, q, power = 1) => s.events.push({ type, q, power })
  const center = (v, y) => [v.x, y, v.z]
  // Latch roll direction on the input edge. A short tap can end before the next paint.
  const queue = (k, x, z) => {
    s.attack = k
    s.buffer = 20
    s.direction = k === 1 && x !== undefined ? dodge(s, x, z) : null
  }
  let sequence = 0,
    combo = false,
    knock = 0,
    shove = 0
  function prepare(move) {
    b.move = move
    b.phase = move === 'stagger' || move === 'dead' ? 'rest' : 'wind'
    b.ticks = b.u = 0
    b.spent = false
    if (move === 'leap') b.ground = false
  }
  function finish(won) {
    s.stage = won ? 'won' : 'lost'
    if (won) prepare('dead')
    tell(won ? 'won' : 'lost', center(won ? b : p, 1.4))
  }
  function fight(dist, dir) {
    const diff = abs(atan2(sin(dir - b.yaw), cos(dir - b.yaw)))
    if (b.phase === 'idle') {
      b.yaw = turn(b.yaw, dir, 0.023)
      b.recover--
      if (b.recover <= 0 && dist < 5.02 && (diff < 0.48 || b.recover < -90)) {
        const set = b.rage
          ? ['reverse', 'crush', 'sweep', 'leap', 'crush', 'sweep']
          : ['sweep', 'crush', 'reverse', 'leap', 'sweep', 'crush']
        const move = diff > 1.3 ? 'leap' : set[sequence++ % set.length]
        combo = b.rage && move === 'sweep'
        prepare(move)
      } else {
        b.move = dist > 3.18 && b.recover < 36 ? 'walk' : 'idle'
        if (b.move === 'walk') {
          b.walk += 0.048
          shove = (b.rage ? 2.74 : 2.31) / 120
        }
      }
    } else {
      const [wind, swing, cool] = moves[b.move]
      const n = b.phase === 'wind' ? wind : b.phase === 'strike' ? swing : combo ? 43 : cool
      b.u = min(1, ++b.ticks / n)
      if (b.phase === 'wind' && b.u < (b.move === 'leap' ? 0.27 : 0.62)) {
        b.yaw = turn(b.yaw, dir, 0.015)
        if (dist > 3.5) shove = 0.007
      }
      if (b.move === 'leap' && b.phase === 'wind' && b.u > 0.34 && dist > 1.04) shove = 0.031
      if (b.move === 'crush' && b.phase === 'strike' && b.u < 0.62 && dist > 2.65) shove = 0.035
      if (b.u >= 1) {
        b.ticks = b.u = 0
        if (b.phase === 'wind') b.phase = 'strike'
        else if (b.phase === 'strike') {
          b.phase = 'rest'
          if (b.move === 'crush' || b.move === 'leap')
            tell(
              'land',
              b.move === 'leap' ? center(b, 0.1) : world(b, [0, 0.1, 4.1]),
              b.move === 'leap' ? 2 : 1.28,
            )
        } else if (combo) {
          combo = false
          prepare('reverse')
        } else {
          b.phase = 'idle'
          b.move = 'idle'
          b.recover = b.rage ? 13 : 27
        }
      }
    }
    if (shove) {
      b.x += sin(b.yaw) * shove
      b.z += cos(b.yaw) * shove
      const r = max(1, hypot(b.x, b.z) / 10.38)
      b.x /= r
      b.z /= r
      shove = 0
    }
    arms(b)
  }
  function update() {
    p.action = e.action.value
    p.safe = !!e.safe.value
    p.guard = !!e.guard.value
    p.u = e.age.value / e.length.value
    p.x = e.x.value
    p.z = e.z.value
    blade(p)
  }
  function step(ix = 0, iz = 0, block = false, sprint = false) {
    const dt = 1 / 120
    p.flash = max(0, p.flash - 0.046)
    b.flash = max(0, b.flash - 0.044)
    if (s.hitstop > 0) {
      s.hitstop--
      return
    }
    if (s.stage !== 'play') {
      if (s.stage === 'won') {
        b.u = min(1, b.u + 0.005)
        arms(b)
      } else p.death = min(1, (p.death || 0) + 0.009)
      return
    }
    s.time += dt
    const dir = atan2(p.x - b.x, p.z - b.z),
      dist = hypot(p.x - b.x, p.z - b.z)
    fight(dist, dir)
    const target = atan2(b.x - p.x, b.z - p.z)
    const free = s.view && !s.view.lock
    if (s.view?.lock) s.aim = target
    const mag = hypot(ix, iz),
      d = atan2(ix, iz) + s.aim
    const aim = free ? (mag > 0.15 ? d : p.yaw) : target
    if (!p.action || p.action === 4) p.yaw = turn(p.yaw, aim, 0.16)
    let dx = sin(d) * min(1, mag),
      dz = cos(d) * min(1, mag)
    if (s.buffer > 0 && s.attack === 1) {
      const a = s.direction ?? (s.view ? dodge(s, ix, iz) : mag > 0.15 ? d : aim + PI)
      dx = sin(a)
      dz = cos(a)
    } else if (s.buffer > 0 && s.attack < 4) {
      dx = sin(aim)
      dz = cos(aim)
    }
    if (knock > 0) {
      e.x.value -= sin(target) * knock
      e.z.value -= cos(target) * knock
      knock = max(0, knock - 0.0024)
    }
    const started = e.step(
      s.buffer > 0 ? s.attack : 0,
      dx,
      dz,
      +block,
      +(sprint && mag > 0.1),
      b.x,
      b.z,
      b.lift > 2.1 ? 0.24 : 1.57,
    )
    if (s.buffer > 0) s.buffer--
    if (started) {
      if (started === 1) p.roll = atan2(dx, dz)
      p.yaw = free && started === 1 && mag > 0.15 ? p.roll : aim
      p.spent = false
      s.buffer = 0
    }
    update()
    if (mag > 0.15) p.stride = d - p.yaw
    p.run = !!sprint && !p.guard && e.sta.value > 0.5
    p.move = mix(p.move, p.action ? 0 : min(1, mag), 0.13)
    p.walk += p.move * (p.run ? 0.098 : p.guard ? 0.051 : 0.076)
    if (p.action === 4 && e.age.value === 90) {
      s.drinks++
      tell('heal', center(p, 1))
    }
    const reach = (a, q, r) => e.touch(p.x, 0.4, 1.39, p.z, ...a, ...q, r + 0.37)
    if (p.live && !p.spent) {
      const x = world(p, p.hand),
        y = world(p, p.tip)
      if (e.touch(b.x, b.lift + 1.02, b.lift + 2.55, b.z, ...x, ...y, 1.46)) {
        p.spent = true
        s.hits++
        const heavy = p.action === 3,
          behind = cos(dir - b.yaw) < -0.54
        const power = heavy ? 144 : p.action === 7 ? 91 : 76
        const stun = e.strike(
          Math.round(power * (behind ? 1.27 : b.move === 'stagger' ? 1.18 : 1)),
          heavy ? 53 : 19,
        )
        b.flash = 1
        s.hitstop = heavy ? 10 : 5
        tell(heavy ? 'heavy' : 'cut', along(x, y, 0.76), heavy ? 1.6 : 1)
        if (e.foe.value <= 0) {
          finish(true)
          return
        }
        if (stun && b.lift === 0) {
          combo = false
          prepare('stagger')
          tell('break', center(b, 2.4))
        }
        if (!b.rage && e.foe.value <= 550) {
          b.rage = true
          tell('rage', center(b, 2.8), 1.35)
        }
      }
    }
    const leap = b.move === 'leap'
    const impact = leap && b.phase === 'rest' && b.ticks <= 8
    if (!b.spent && (active(b) || impact)) {
      const a = world(b, b.head),
        h = world(b, b.grip)
      const hit = impact
        ? hypot(p.x - b.x, p.z - b.z) < 3.42
        : reach(along(h, a, 0.87), along(h, a, 1.12), 0.86) || reach(along(h, a, -0.08), a, 0.205)
      if (hit) {
        const result = e.hit(
          moves[b.move][3],
          +((!free || cos(target - p.yaw) > 0.2) && (b.move === 'sweep' || b.move === 'reverse')),
          +practice,
        )
        b.spent = true
        update()
        if (result === 2) {
          s.evades++
          tell('evade', center(p, 0.9))
        } else if (result === 3) {
          s.blocks++
          s.hitstop = 4
          knock = 0.04
          tell('block', world(p, [0, 1, 0.6]))
        } else {
          p.flash = 1
          knock = 0.073
          s.hitstop = 9
          s.damage++
          tell(result === 4 ? 'guardbreak' : 'hurt', center(p, 1), 1.4)
          if (!e.hp.value) {
            finish(false)
            return
          }
        }
      }
    }
  }
  return {
    s,
    queue,
    step(...args) {
      step(...args)
      if (s.view) follow(s)
    },
  }
}
