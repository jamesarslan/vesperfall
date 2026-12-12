import test from 'node:test'
import assert from 'node:assert/strict'
import { boot } from '../src/audio.js'
import { orchestra } from '../src/score.js'

test('boots generate finite, short impacts with quiet tails at a fixed sample rate', () => {
  const ctx = {
    createBuffer(channels, n, rate) {
      assert.equal(channels, 1)
      assert.equal(rate, 24000)
      const samples = new Float32Array(n)
      return { getChannelData: () => samples }
    },
  }
  for (let i = 0; i < 8; i++) {
    const a = boot(ctx, i).getChannelData(0)
    assert.ok(a.every(Number.isFinite))
    const energy = (x) => x.reduce((s, n) => s + n * n, 0)
    const front = energy(a.subarray(0, 2400))
    assert.ok(front > 1)
    assert.ok(energy(a.subarray(4800)) < 0.02 * front)
    assert.equal(a.at(-1), 0)
  }
})

// Exercise the Web Audio event schedule without a browser or sound device.
function clock() {
  const events = []
  const node = () => ({
    connect() {
      return this
    },
    pan: {},
  })
  const parameter = () => ({
    setValueAtTime: finite,
    linearRampToValueAtTime: finite,
    exponentialRampToValueAtTime: finite,
  })
  function finite(value, time) {
    assert.ok(Number.isFinite(value) && time >= 0)
  }
  const ctx = {
    currentTime: 0,
    createPeriodicWave(real, imag) {
      assert.ok(imag.every(Number.isFinite))
      return { real, imag }
    },
    createStereoPanner: node,
    createGain() {
      return { ...node(), gain: parameter() }
    },
    createOscillator() {
      return {
        ...node(),
        frequency: parameter(),
        detune: {},
        setPeriodicWave(w) {
          this.wave = w
        },
        start(t) {
          assert.ok(t >= ctx.currentTime)
          events.push({ t, src: this })
        },
        stop(t) {
          this.end = t
        },
      }
    },
  }
  const play = orchestra(ctx, node())
  return { events, ctx, play }
}
test('the score survives a complete phrase and a long tab suspension without a backlog of notes', () => {
  const { ctx, events, play } = clock()
  for (let n = 0; n < 510; n++) {
    ctx.currentTime = n / 10
    play(true, false)
  }
  assert.ok(events.length > 300)
  for (const { t, src } of events) assert.ok(src.end > t && src.end < t + 3)
  const count = events.length
  ctx.currentTime = 105
  play(false, false)
  assert.equal(events.length, count)
  play(true, false)
  assert.ok(events.length > count && events.length - count < 16)
})
test('the awakened Warden brings a denser second movement', () => {
  function count(rage) {
    const { ctx, events, play } = clock()
    for (let n = 0; n < 90; n++) {
      ctx.currentTime = n / 10
      play(true, rage)
    }
    return events.length
  }
  assert.ok(count(true) > count(false))
})
