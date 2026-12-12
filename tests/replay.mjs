import assert from 'node:assert/strict'
import test from 'node:test'
import { tape } from '../src/replay.js'

test('replay keeps the latest six seconds of poses without borrowing live globals', () => {
  const reel = tape()
  const e = Object.fromEntries(['hp', 'sta', 'foe', 'poise', 'flasks'].map((k) => [k, { value: 100 }]))
  const state = { p: { x: 0 }, b: { head: [1, 2, 3] }, e }
  for (let i = 0; i < 800; i++) {
    e.hp.value = i
    state.p.x = i
    state.b.head = [0, i, 0]
    reel.capture(state, i)
  }
  e.hp.value = 0
  state.p.x = 0
  assert.equal(reel.length, 720)
  assert.equal(reel.at(0).t, 80)
  assert.equal(reel.at(0).b.head[1], 80)
  assert.equal(reel.at(719).p.x, 799)
  assert.equal(reel.at(719).e.hp.value, 799)
})
