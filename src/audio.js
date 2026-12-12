import { orchestra } from './score.js'

// All sound is synthesized at runtime. Build a small pool of independent heel,
// sole and armor sounds once to avoid allocating a chain of nodes on every step.
export function boot(ctx, index) {
  const rate = 24000
  const buffer = ctx.createBuffer(1, rate * 0.32, rate)
  const a = buffer.getChannelData(0)
  const { random, exp, sin, PI } = Math
  const pitch = 0.74 + 0.25 * random() + (index % 2) * 0.1
  function strike(start, body, hz, decay, rough) {
    let low = 0,
      mid = 0
    for (let i = 0; i < rate * decay * 5; i++) {
      const n = i + Math.floor(rate * start)
      if (n >= a.length) break
      const t = i / rate
      const x = random() * 2 - 1
      low += rough * (x - low)
      mid += 0.046 * (low - mid)
      const phase = 2 * PI * hz * pitch * t
      a[n] +=
        body *
        exp(-t / decay) *
        Math.min(1, t * 1200) *
        ((low - mid) * 0.81 + 0.26 * sin(phase) + 0.156 * sin(phase * 1.67) + 0.082 * sin(phase * 2.85))
    }
  }
  // Flat leather impact, toe scuff, then a short, irregular rattle.
  strike(0, 0.97, 119, 0.032, 0.12)
  strike(0.004 + random() * 0.005, 0.61, 301, 0.013, 0.33)
  strike(0.038 + random() * 0.029, 0.4, 174, 0.024, 0.24)
  for (let i = 0; i < 7; i++)
    strike(
      0.036 + random() * 0.1,
      0.061 + random() * 0.079,
      710 + random() * 1200,
      0.004 + random() * 0.007,
      0.78,
    )
  // Pairs of tiny mail links settle after the weight lands. No tuned bell.
  for (let j = 0; j < 2; j++) {
    const off = Math.floor((0.009 + j * 0.081 + random() * 0.031) * rate)
    for (let k = 0; k < 8; k++) {
      const n = off + Math.floor(random() * rate * 0.016),
        f = 1550 + random() * 3560
      for (let i = 0; i < 1450; i++)
        a[n + i] += 0.033 * sin((i * 2 * PI * f) / rate) * exp(-i / (234 + 14 * k))
    }
  }
  // Sparse early reflections of the same impact, below the direct sound.
  for (let i = (rate * 0.21) | 0; i >= 0; i--) {
    a[i + 1080] += 0.21 * a[i]
    a[i + 1721] += 0.145 * a[i]
    a[i + 2383] += 0.073 * a[i]
  }
  return buffer
}
export function audio() {
  let ctx,
    out,
    air,
    score,
    master,
    conductor,
    boots,
    side = 0,
    fx = false,
    music = false,
    playing = false,
    open = false
  const random = Math.random
  let level = 1,
    feet = 1
  function enable(effects, musicOn, loudness = 1, footVolume = 0.75) {
    level = loudness
    feet = footVolume
    fx = effects
    music = musicOn
    try {
      if ((fx || music) && !ctx) {
        ctx = new AudioContext()
        out = ctx.createGain()
        score = ctx.createGain()
        score.gain.value = 0
        master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)
        // A stereo noise impulse disperses reflections instead of a repeating tap.
        const make = (seconds, channels = 1) =>
          ctx.createBuffer(channels, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
        const hall = ctx.createConvolver(),
          response = make(1.74, 2)
        for (let j = 0; j < 2; j++) {
          const data = response.getChannelData(j)
          let last = 0
          for (let i = 0; i < data.length; i++) {
            last += 0.44 * (random() * 2 - 1 - last)
            data[i] = i < ctx.sampleRate * 0.023 ? 0 : last * (1 - i / data.length) ** 4
          }
        }
        hall.buffer = response
        hall.connect(master)
        function route(bus, amount) {
          const send = ctx.createGain()
          send.gain.value = amount
          bus.connect(master)
          bus.connect(send).connect(hall)
        }
        route(out, 0.37)
        route(score, 0.84)
        conductor = orchestra(ctx, score)
        boots = Array.from({ length: 8 }, (_, i) => boot(ctx, i))
        air = make(2)
        const a = air.getChannelData(0)
        for (let i = 0; i < a.length; i++) a[i] = random() * 2 - 1
      }
      if (ctx) {
        out.gain.value = fx ? 0.48 : 0
        if (fx || music) ctx.resume().catch(() => {})
      }
    } catch {
      out = conductor = null
    }
  }
  function update(active, inFight, rage, reset) {
    if (!conductor) return
    const on = !!(active && (fx || music)),
      song = !!(on && music && inFight)
    if (on !== open) {
      open = on
      master.gain.setTargetAtTime(on ? 0.84 : 0, ctx.currentTime, 0.036)
    }
    if (song !== playing) {
      playing = song
      score.gain.setTargetAtTime(song ? 0.48 * level : 0, ctx.currentTime, song ? 0.21 : 0.07)
    }
    conductor(song, rage, reset)
  }
  function cue(k, weight = 1) {
    if (!out?.gain.value) return
    // attack, decay and pitch glide in seconds, with a separate send for the stone echo
    function voice(from, to, duration, level, noise = false, attack = 0.008, delay = 0) {
      const t = ctx.currentTime + delay,
        end = t + duration
      const env = ctx.createGain()
      const src = noise ? ctx.createBufferSource() : ctx.createOscillator()
      let node = src
      if (noise) {
        src.buffer = air
        src.loop = true
        node = ctx.createBiquadFilter()
        node.type = 'bandpass'
        node.Q.value = 0.74
        src.connect(node)
      }
      node.frequency.setValueAtTime(from, t)
      node.frequency.exponentialRampToValueAtTime(to, end)
      env.gain.setValueAtTime(0.0001, t)
      env.gain.linearRampToValueAtTime(level, t + attack)
      env.gain.exponentialRampToValueAtTime(0.0001, end)
      node.connect(env).connect(out)
      if (noise) src.start(t, random())
      else src.start(t)
      src.stop(end)
    }
    const metal = (n, strength) => {
      for (const r of [1, 1.48, 2.13, 3.8]) voice(n * r, n * r * 0.997, 1.3 / r, strength / r)
    }
    if (k === 'draft') voice(160, 610, 3.8, 0.22, true, 0.81)
    else if (k === 'cross') {
      voice(95, 2100, 3.3, 1.25, true, 1.34)
      voice(1040, 130, 3, 0.43, true, 0.72, 0.24)
      voice(79, 35, 3.45, 0.46, false, 1.29)
      voice(160, 105, 3.2, 0.19, false, 1.25)
      metal(349, 0.06)
    } else if (k === 'gate' || k === 'rage' || k === 'won' || k === 'lost') {
      metal(k === 'won' ? 220 : 92, 0.29)
      voice(180, 46, 3.4, 0.84, true, 0.21)
      voice(68, 39, 3.1, 0.42)
    } else if (k === 'step') {
      if (!feet) return
      const heel = ctx.createBufferSource(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner()
      side ^= 1
      heel.buffer = boots[2 * Math.floor(random() * 4) + side]
      heel.playbackRate.value = 0.93 + random() * 0.14
      gain.gain.value = feet * weight * (0.58 + random() * 0.15)
      pan.pan.value = side ? 0.16 : -0.16
      heel.connect(gain).connect(pan).connect(out)
      heel.start(ctx.currentTime)
    } else if (k === 'heal' || k === 'block' || k === 'break') {
      metal(k === 'heal' ? 520 : 780, 0.26)
      voice(1320, 320, 0.49, 0.79, true)
    } else if (k === 'swing' || k === 'roll' || k === 'roar') {
      const big = k === 'roar'
      voice(big ? 410 : 2700, 110, big ? 0.84 : 0.56, big ? 1.12 : 0.45, true, big ? 0.24 : 0.12)
      if (big) voice(122, 38, 0.68, 0.22, false, 0.18)
    } else if (k !== 'evade') {
      voice(171, 43, 0.56, 0.47)
      voice(k === 'land' ? 470 : 1720, 90, 0.74, 1.16, true)
      metal(k === 'land' ? 92 : 255, 0.075)
    }
  }
  return { enable, cue, update }
}
