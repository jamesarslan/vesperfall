// A single filtered noise buffer plus pitched partials. No music or sampled recordings.
export function audio() {
  let ctx, out, air
  function enable(on) {
    try {
      if (on && !ctx) {
        ctx = new AudioContext()
        out = ctx.createGain()
        const tail = ctx.createDelay(),
          room = ctx.createGain()
        tail.delayTime.value = 0.138
        room.gain.value = 0.23
        out.connect(tail).connect(room).connect(tail)
        room.connect(ctx.destination)
        out.connect(ctx.destination)
        air = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const a = air.getChannelData(0)
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
      }
      if (ctx) {
        out.gain.value = on ? 0.48 : 0
        if (on) ctx.resume().catch(() => {})
      }
    } catch {}
  }
  function cue(k) {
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
      src.start(t)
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
      voice(121, 49, 0.16, 0.18)
      voice(5000, 710, 0.26, 0.38, true)
      metal(900 + Math.random() * 190, 0.034)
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
  return { enable, cue }
}
