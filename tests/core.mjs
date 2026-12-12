import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import wabt from 'wabt'

// Compile the actual duel, with fresh globals for each case. No browser,
// animation clock, external assets or prebuilt HTML required.
const wat = await readFile(new URL('../src/duel.wat', import.meta.url), 'utf8')
const source = (await wabt()).parseWat('duel.wat', wat)
source.validate()
const module = new WebAssembly.Module(source.toBinary({}).buffer)
source.destroy()

const FREE = 0,
  ROLL = 1,
  LIGHT = 2,
  HEAVY = 3,
  HEAL = 4,
  HURT = 5,
  BROKEN = 6,
  FOLLOW = 7
const HZ = 120

function duel() {
  const core = new WebAssembly.Instance(module).exports
  function tick(key = FREE, { x = 0, z = 0, block = false, sprint = false } = {}) {
    return core.step(key, x, z, +block, +sprint, 0, 0, 0)
  }
  function advance(ticks, input) {
    for (let i = 0; i < ticks; i++) tick(FREE, input)
  }
  return { ...core, tick, advance }
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `Expected ${expected}, got ${actual}`)
}

test('a roll has 44 safe ticks and 36 exposed ticks, including the first input frame', () => {
  const d = duel()
  assert.equal(d.tick(ROLL, { x: 1 }), ROLL)
  assert.equal(d.sta.value, 76)
  assert.equal(d.length.value, 80)
  for (let age = 0; age < 80; age++) {
    // Holding another action and reversing direction cannot cancel the roll.
    if (age) assert.equal(d.tick(HEAVY, { x: -1, block: true }), FREE)
    assert.equal(d.action.value, ROLL)
    assert.equal(d.age.value, age)
    assert.equal(d.safe.value, Number(age < 44), `roll tick ${age}`)
    if (age < 44) assert.equal(d.hit(25, 1, 0), 2)
    assert.equal(d.guard.value, 0)
  }
  near(d.x.value, (10.3 * 40.5) / HZ)
  assert.equal(d.hp.value, 100)
  assert.equal(d.sta.value, 76)
  d.tick()
  assert.equal(d.action.value, FREE)
  assert.equal(d.safe.value, 0)
})

test('a hit on the first exposed tick interrupts recovery and locks actions for 47 ticks', () => {
  const d = duel()
  d.tick(ROLL)
  d.advance(44)
  assert.equal(d.hit(25, 1, 0), 1)
  assert.equal(d.action.value, HURT)
  assert.equal(d.hp.value, 75)
  d.advance(45)
  assert.equal(d.tick(ROLL), FREE)
  assert.equal(d.tick(ROLL), ROLL)
})

test('a light attack becomes a shorter follow-up only in the 28 ticks after rolling', () => {
  for (const wait of [0, 27, 28]) {
    const d = duel()
    d.tick(ROLL)
    d.advance(79 + wait)
    const before = d.sta.value
    assert.equal(d.tick(LIGHT), wait < 28 ? FOLLOW : LIGHT)
    assert.equal(d.length.value, wait < 28 ? 60 : 66)
    near(d.sta.value, before - 18)
    assert.equal(d.safe.value, 0)
  }
})

test('walk, guard and sprint speeds use the same fixed clock, with a delay after sprinting', () => {
  const d = duel()
  d.advance(HZ, { x: 1 })
  near(d.x.value, 4.65)
  d.advance(HZ, { x: -1, block: true, sprint: true })
  near(d.x.value, 4.65 - 2.45)
  near(d.sta.value, 100)
  d.advance(HZ, { z: 1, sprint: true })
  near(d.z.value, -4 + 7.65)
  near(d.sta.value, 100 - 19.2)
  d.advance(29)
  near(d.sta.value, 80.8)
  d.tick()
  near(d.sta.value, 80.8 + 0.375)
})

test('stamina gates each action, and a committed attack keeps its original heading', () => {
  for (const [key, cost, duration] of [
    [ROLL, 24, 80],
    [LIGHT, 18, 66],
    [HEAVY, 34, 119],
  ]) {
    const d = duel()
    d.sta.value = cost - 0.01
    assert.equal(d.tick(key), FREE)
    assert.equal(d.action.value, FREE)
    d.sta.value = cost
    assert.equal(d.tick(key, { z: 1 }), key)
    assert.equal(d.sta.value, 0)
    assert.equal(d.length.value, duration)
    d.advance(duration - 1, { x: 1, sprint: true })
    assert.equal(d.sta.value, 0)
    assert.equal(d.x.value, 0)
    assert.ok(d.z.value > -4)
    d.tick()
    assert.equal(d.action.value, FREE)
    assert.ok(d.sta.value > 0)
  }
})

test('a guarded hit spends stamina and delays its slower recovery', () => {
  const d = duel()
  const guard = { block: true }
  d.tick(FREE, guard)
  assert.equal(d.hit(40, 1, 0), 3)
  assert.equal(d.hp.value, 100)
  assert.equal(d.sta.value, 40)
  assert.equal(d.guard.value, 1)
  d.advance(56, guard)
  near(d.sta.value, 40)
  d.advance(HZ, guard)
  near(d.sta.value, 50.2)
  d.advance(HZ)
  near(d.sta.value, 95.2)
  d.advance(HZ)
  assert.equal(d.sta.value, 100)
})

test('a guard can spend its final stamina, then breaks on a further hit', () => {
  const d = duel()
  d.tick(FREE, { block: true })
  d.sta.value = 30
  assert.equal(d.hit(20, 1, 0), 3)
  assert.equal(d.sta.value, 0)
  assert.equal(d.hit(20, 1, 0), 4)
  assert.equal(d.sta.value, 0)
  assert.equal(d.hp.value, 80)
  assert.equal(d.guard.value, 0)
  assert.equal(d.action.value, BROKEN)
  d.advance(109, { block: true })
  assert.equal(d.guard.value, 0)
  assert.equal(d.sta.value, 0)
  d.tick(FREE, { block: true })
  assert.equal(d.action.value, FREE)
  assert.equal(d.guard.value, 1)
})

test('unblockable hits bypass guard and practice keeps the player at one health', () => {
  for (const practice of [0, 1]) {
    const d = duel()
    d.tick(FREE, { block: true })
    assert.equal(d.hit(120, 0, practice), 1)
    assert.equal(d.hp.value, practice)
    assert.equal(d.action.value, HURT)
    assert.equal(d.sta.value, 100)
  }
})

test('the flask pays out once at age 90, caps health and requires both injury and a charge', () => {
  const d = duel()
  assert.equal(d.tick(HEAL), FREE)
  d.hp.value = 20
  for (const [target, flasks] of [
    [72, 2],
    [100, 1],
  ]) {
    const before = d.hp.value
    assert.equal(d.tick(HEAL), HEAL)
    d.advance(89)
    assert.equal(d.hp.value, before)
    assert.equal(d.flasks.value, flasks + 1)
    d.tick()
    assert.equal(d.hp.value, target)
    assert.equal(d.flasks.value, flasks)
    d.advance(58)
    assert.equal(d.action.value, FREE)
    assert.equal(d.flasks.value, flasks)
  }
  d.hp.value = 35
  d.flasks.value = 0
  assert.equal(d.tick(HEAL), FREE)
})

test('interrupting a heal just before the payout preserves the flask and cancels healing', () => {
  const d = duel()
  d.hp.value = 50
  d.tick(HEAL)
  d.advance(89)
  assert.equal(d.hit(14, 1, 0), 1)
  d.advance(150)
  assert.equal(d.action.value, FREE)
  assert.equal(d.flasks.value, 3)
  assert.equal(d.hp.value, 36)
})

test('poise decays between hits and stagger triggers at or above 100', () => {
  const d = duel()
  const start = d.foe.value
  assert.equal(d.strike(34, 60), 0)
  d.advance(HZ)
  near(d.poise.value, 54.6)
  assert.equal(d.strike(34, 40), 0)
  near(d.poise.value, 94.6)
  assert.equal(d.strike(50, 20), 1)
  near(d.poise.value, 0)
  assert.equal(d.foe.value, start - 118)
  assert.equal(d.strike(5, 100), 1)
  d.advance(HZ)
  near(d.poise.value, 0)
})

test('overkill leaves the Warden at zero health', () => {
  const d = duel()
  d.strike(d.foe.value - 1, 0)
  assert.equal(d.foe.value, 1)
  d.strike(34, 20)
  assert.equal(d.foe.value, 0)
})

test('capsules detect swept contact, stationary points, cap tangencies and near misses in either direction', () => {
  const { touch } = duel()
  // Upright centre line through (x,z) = (0,0), from y = 1 to y = 3.
  const check = (a, b, radius, expected) => {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      assert.equal(
        touch(0, 1, 3, 0, ...from, ...to, radius),
        expected,
        `${from} to ${to}, radius ${radius}`,
      )
    }
  }
  check([-3, 2, 0.1], [3, 2, 0.1], 0.15, 1)
  check([-3, 2, 0.2], [3, 2, 0.2], 0.15, 0)
  check([0.5, 2, 0], [0.5, 2, 0], 0.5, 1)
  check([0, 2, 0.501], [0, 2, 0.501], 0.5, 0)
  check([0, 0, 0], [0, 0.5, 0], 0.5, 1)
  check([0, 3.501, 0], [0, 5, 0], 0.5, 0)
  check([0.4, -2, 0], [0.4, 6, 0], 0.5, 1)
  // The closest point on this sloping segment to the top cap is
  // (-0.25, 3.25, 0), a distance of sqrt(1/8), not its x=0 crossing.
  check([-2, 1.5, 0], [2, 5.5, 0], 0.354, 1)
  check([-2, 1.5, 0], [2, 5.5, 0], 0.353, 0)
  assert.equal(touch(4, 2, 2, -3, 3, 2, -3, 5, 2, -3, 0.1), 1)
})

test('the Warden pushes the player out of overlap, including identical starting positions', () => {
  const d = duel()
  d.step(FREE, 0, 0, 0, 0, d.x.value, d.z.value, 1.25)
  near(Math.hypot(d.x.value, d.z.value + 4), 1.25)
  d.x.value = 0
  d.z.value = -4
  d.step(FREE, 0, 0, 0, 0, 0.3, -3.6, 2)
  near(Math.hypot(d.x.value - 0.3, d.z.value + 3.6), 2)
})

test('the arena limits radial distance and allows movement back from the edge', () => {
  const d = duel()
  d.x.value = 0
  d.z.value = 0
  d.advance(4 * HZ, { x: 0.6, z: 0.8 })
  near(d.x.value, 7.5)
  near(d.z.value, 10)
  near(Math.hypot(d.x.value, d.z.value), 12.5)
  d.tick(FREE, { x: -0.6, z: -0.8 })
  assert.ok(Math.hypot(d.x.value, d.z.value) < 12.5)
})
