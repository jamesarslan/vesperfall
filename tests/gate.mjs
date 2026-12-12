import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import wabt from 'wabt'
import { attach } from '../src/camera.js'
import { encounter } from '../src/combat.js'
import { descend } from '../src/gate.js'
import { world } from '../src/shape.js'

const wat = await readFile(new URL('../src/duel.wat', import.meta.url), 'utf8')
const source = (await wabt()).parseWat('duel.wat', wat)
const module = new WebAssembly.Module(source.toBinary({}).buffer)
source.destroy()

function ledge() {
  const game = encounter(module)
  attach(game.s)
  assert.equal(descend(game.s), false)
  return game
}

test('waiting on the ledge neither starts the duel clock nor moves the simulation', () => {
  const { s } = ledge()
  const { p, e } = s
  assert.ok(p.lift > 5 && p.z < 0)
  const pose = { ...p }
  for (let i = 0; i < 240; i++) assert.equal(descend(s), false)
  assert.deepEqual(p, pose)
  assert.equal(s.time, 0)
  assert.equal(e.z.value, -4)
  assert.equal(e.foe.value, 1100)
  assert.equal(s.hits, 0)
  assert.deepEqual(s.events, [])
})

for (const [label, strikeAt, miss] of [
  ['a plunge hits once across multiple frames of contact', 1, false],
  ['an ordinary drop deals no damage', 0, false],
  ['a plunge misses when the Warden is out of range', 1, true],
  ['an attack started during the fall can still connect', 60, false],
]) {
  test(label, () => {
    const { s, step } = ledge()
    const { p, b, e } = s
    if (miss) b.x = 6
    s.fall = 1
    let contacts = 0
    for (let tick = 1; tick <= 105; tick++) {
      if (tick === strikeAt) s.plunge = true
      const { lift, z } = p
      assert.equal(descend(s), tick === 105)
      assert.ok(p.lift >= 0 && p.lift < lift && p.z > z)
      assert.ok(Math.abs(s.time - tick / 120) < 1e-10)
      // Check the animated endpoints against the real Wasm capsule on each tick.
      if (p.live && e.touch(b.x, 1.02, 2.55, b.z, ...world(p, p.hand), ...world(p, p.tip), 1.46)) {
        if (++contacts === 1) {
          assert.ok(p.lift > 0)
          assert.deepEqual(s.events[0].q, world(p, p.tip))
        }
      }
      assert.equal(s.hits, contacts ? 1 : 0)
      assert.equal(e.foe.value, contacts ? 892 : 1100)
      assert.equal(e.poise.value, contacts ? 64 : 0)
      assert.equal(e.hp.value, 100)
    }

    assert.ok(strikeAt && !miss ? contacts > 1 : contacts === 0)
    assert.deepEqual(
      s.events.map((event) => event.type),
      contacts ? ['heavy', 'land'] : ['land'],
    )
    assert.equal(s.events.at(-1).q[2], p.z)
    assert.equal(p.lift, 0)
    assert.equal(p.action, 0)
    assert.equal(p.live, false)
    assert.equal(p.move, 0)
    assert.equal(p.x, e.x.value)
    assert.equal(p.z, e.z.value)
    const landing = p.z
    step()
    assert.equal(p.z, landing)
    assert.equal(e.foe.value, contacts ? 892 : 1100)
    assert.equal(s.events.at(-1).type, 'land')
  })
}
