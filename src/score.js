// "Vigil at the West Door" — 32 measures in 6/8. Notes are semitone offsets
// above low D. Each harmonic field lasts six eighth notes, with three voices.
export function orchestra(ctx, mix) {
  const { exp, random, sin } = Math
  // Small, loopable instrumental wavetables. Emphasize the first two
  // vowel formants for the choir, and the low harmonics for bowed strings.
  const voices = new Map()
  function instrument(note, choir) {
    const id = note + 100 * choir
    if (!voices.has(id)) {
      const freq = 36.708 * 2 ** (note / 12)
      const partials = Float32Array.from({ length: 36 }, (_, k) => {
        const h = freq * k
        const vowel = (f, w) => exp(-(((h - f) / w) ** 2))
        return k
          ? choir
            ? 0.28 / k + vowel(540, 153) * 0.76 + vowel(890, 175) * 0.32 + vowel(2500, 300) * 0.037
            : ((1 + 0.31 * sin(k * 2)) / k ** 1.05) * exp(-h / 2350)
          : 0
      })
      voices.set(id, [freq, ctx.createPeriodicWave(new Float32Array(36), partials)])
    }
    return voices.get(id)
  }
  const banks = [-0.58, 0.54, 0].map((pan) => {
    const node = ctx.createStereoPanner()
    node.pan.value = pan
    node.connect(mix)
    return node
  })
  let next = 0,
    tick = 0
  function play(note, beats, level, choir = 0, attack = 0.07) {
    const [freq, wave] = instrument(note, choir)
    for (let i = 0; i < (beats >= 3 ? 2 : 1); i++) {
      const src = ctx.createOscillator(),
        gain = ctx.createGain()
      const t = next + random() * 0.019,
        end = t + beats * speed
      src.setPeriodicWave(wave)
      src.frequency.value = freq
      src.detune.value = (i ? 5 : -5) + random() * 4 - 2
      const a = gain.gain
      a.setValueAtTime(0, t)
      a.linearRampToValueAtTime(level, t + attack)
      a.linearRampToValueAtTime(level * 0.68, end)
      a.exponentialRampToValueAtTime(0.0001, end + (choir ? 1.13 : beats >= 3 ? 0.56 : 0.15))
      src.connect(gain).connect(banks[beats < 3 ? 2 : i])
      src.start(t)
      src.stop(end + 1.15)
    }
  }
  // Root movement, mode and a two-phrase cantus, with space to hear attack cues.
  const roots = [
    0, 0, -2, -2, -4, -4, -5, -5, 0, 0, 3, -2, -4, -5, -7, -5, 5, 3, -2, 0, -4, -2, 1, -5, 0, -2, -4, -7,
    1, -4, -5, -5,
  ]
  const tune = [
    31, 29, 27, 26, 27, 26, 24, 23, 24, 31, 32, 31, 29, 26, 25, 23, 32, 36, 34, 31, 32, 31, 29, 28, 31,
    26, 27, 26, 25, 24, 23, 19,
  ]
  let speed
  return (active, rage, reset) => {
    const now = ctx.currentTime
    if (!active) {
      next = 0
      if (reset) tick = 0
      return
    }
    if (!next) {
      tick -= tick % 6
      next = now + 0.04
    }
    if (next < now) next = now + 0.015
    while (next < now + 0.185) {
      const bar = Math.floor(tick / 6) % 32,
        beat = tick % 6
      const bass = roots[bar],
        third = [0, 5, -7].includes(bass) ? 3 : 4
      speed = rage ? 0.205 : 0.247
      if (!beat) {
        play(bass, 5.75, 0.112, 0, 0.13)
        play(bass + 12 + third, 5.56, 0.04, 1, 0.29)
        play(bass + 19, 5.38, 0.037, 1, 0.38)
        play(tune[bar], bar % 4 === 3 ? 4.6 : 5.86, 0.044, 1, 0.21)
        if (bar >= 8 || rage) play(tune[bar] + 12, 4.12, 0.021, 0, 0.35)
      }
      if (beat % 3 === 0 || rage || bar % 8 > 5)
        play(
          bass + [12, 19, 24, 12, 12 + third, 19][beat],
          beat % 3 ? 0.53 : 1.04,
          beat % 3 ? 0.072 : 0.124,
          0,
          0.026,
        )
      if (!beat || (rage && [3, 5].includes(beat)) || (beat === 3 && bar % 2)) {
        const src = ctx.createOscillator(),
          a = ctx.createGain()
        src.frequency.setValueAtTime(124, next)
        src.frequency.exponentialRampToValueAtTime(43, next + 0.117)
        a.gain.setValueAtTime(0, next)
        a.gain.linearRampToValueAtTime(beat ? 0.18 : 0.34, next + 0.009)
        a.gain.exponentialRampToValueAtTime(0.0001, next + 0.71)
        src.connect(a).connect(mix)
        src.start(next)
        src.stop(next + 0.72)
      }
      tick++
      next += speed
    }
  }
}
