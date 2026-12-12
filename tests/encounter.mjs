import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import wabt from 'wabt'
import { encounter, moves } from '../src/combat.js'

// Exercise the real JavaScript animation, AI and contacts together with the
// WebAssembly simulation. Every encounter starts from the normal spawn points.
const wat = await readFile(new URL('../src/duel.wat', import.meta.url), 'utf8')
const source = (await wabt()).parseWat('duel.wat', wat)
source.validate()
const module = new WebAssembly.Module(source.toBinary({}).buffer)
source.destroy()

const HZ = 120
const ROLL = 1,
  LIGHT = 2,
  HEAVY = 3,
  HEAL = 4,
  FOLLOW = 7

function fight(practice = false) {
  const { s, step, queue } = encounter(module, practice)
  const { p, b } = s
  const distance = () => Math.hypot(b.x - p.x, b.z - p.z)
  const count = (type) => s.events.filter((event) => event.type === type).length
  // Bound every wait so broken actions and stalled AI fail quickly.
  function until(done, seconds = 5, input = step) {
    for (let i = 0; i < seconds * HZ && !done(); i++) input()
    assert.ok(
      done(),
      `Timed out waiting for ${done} at ${s.time.toFixed(2)}s, ${s.stage}, ${b.move} ${b.phase}`,
    )
  }
  return { s, step, queue, distance, count, until }
}

test('an idle player falls, and neither damage nor the clock continues after defeat', () => {
  const { s, step, queue, until, count } = fight()
  until(() => s.stage === 'lost', 30)
  const time = s.time
  assert.equal(s.e.hp.value, 0)
  assert.ok(s.damage > 1)
  assert.equal(count('hurt'), s.damage)
  assert.equal(s.hits, 0)
  queue(HEAL)
  for (let i = 0; i < HZ * 3; i++) step(0, 1)
  assert.equal(s.time, time)
  assert.equal(s.p.death, 1)
  assert.equal(s.e.hp.value, 0)
  assert.equal(count('lost'), 1)
  assert.equal(s.events.at(-1).type, 'lost')
})

test('practice keeps running through repeated lethal hits', () => {
  const { s, until, count } = fight(true)
  until(() => s.e.hp.value === 1, 30)
  const hits = s.damage
  until(() => s.damage >= hits + 3, 30)
  assert.equal(s.stage, 'play')
  assert.equal(s.e.hp.value, 1)
  assert.equal(count('lost'), 0)
})

test('the opening sweep still connects once at minimum separation', () => {
  const { s, step, until, count, distance } = fight()
  until(
    () => s.b.phase === 'strike',
    5,
    () => step(0, 1),
  )
  assert.equal(s.b.move, 'sweep')
  assert.ok(Math.abs(distance() - 1.57) < 1e-8)
  until(() => s.b.phase === 'rest')
  assert.equal(count('hurt'), 1)
  assert.equal(s.e.hp.value, 100 - moves.sweep[3])
})

test('holding guard stops one sweep contact but the next overhead strike gets through', () => {
  const { s, step, until, count } = fight()
  const guard = () => step(0, 0, true)
  until(() => s.blocks > 0, 5, guard)
  assert.equal(s.b.move, 'sweep')
  assert.equal(s.e.hp.value, 100)
  assert.ok(s.e.sta.value < 100)
  until(() => s.damage > 0, 6, guard)
  assert.equal(s.b.move, 'crush')
  assert.equal(s.e.hp.value, 100 - moves.crush[3])
  assert.equal(count('block'), 1)
  assert.equal(count('hurt'), 1)
  assert.equal(count('guardbreak'), 0)
})

test('an interrupted flask is preserved and a later sip restores health only once', () => {
  const { s, queue, step, until, count } = fight()
  const start = s.e.flasks.value
  until(() => s.b.move === 'crush' && s.b.phase === 'wind' && s.b.u > 0.8, 8)
  assert.ok(s.e.hp.value < 100)
  queue(HEAL)
  step()
  assert.equal(s.p.action, HEAL)
  until(() => s.p.action === 0)
  assert.equal(s.damage, 2)
  assert.equal(s.drinks, 0)
  assert.equal(s.e.flasks.value, start)
  const wounded = s.e.hp.value
  queue(HEAL)
  step()
  assert.equal(s.p.action, HEAL)
  until(() => s.p.action === 0)
  assert.equal(s.e.hp.value, Math.min(100, wounded + 52))
  assert.equal(s.e.flasks.value, start - 1)
  assert.equal(s.drinks, 1)
  assert.equal(count('heal'), 1)
})

test('swinging out of range does not score a hit', () => {
  const { s, queue, step, until } = fight()
  const start = s.e.foe.value
  queue(LIGHT)
  step()
  until(() => s.p.live)
  until(() => !s.p.live)
  assert.equal(s.hits, 0)
  assert.equal(s.e.foe.value, start)
})

for (const [action, type] of [
  [LIGHT, 'cut'],
  [HEAVY, 'heavy'],
]) {
  test(`one ${type} connects only once, including across hitstop and the remaining swing`, () => {
    const { s, distance, queue, step, until, count } = fight()
    const start = s.e.foe.value
    until(
      () => distance() < 2.32,
      3,
      () => step(0, 1),
    )
    queue(action)
    until(() => s.hits > 0)
    assert.equal(s.p.action, action)
    assert.ok(s.p.live && s.p.spent)
    assert.ok(s.hitstop > 0)
    const { time, b, e } = s
    const age = e.age.value,
      bossTicks = b.ticks,
      after = e.foe.value
    assert.ok(after < start)
    until(() => s.hitstop === 0)
    assert.equal(s.time, time)
    assert.equal(e.age.value, age)
    assert.equal(b.ticks, bossTicks)
    until(() => !s.p.live)
    assert.equal(e.foe.value, after)
    assert.equal(count(type), 1)
    assert.equal(s.hits, 1)
  })
}

test('roll direction survives a key release in the same display frame', () => {
  const { s, queue, step } = fight()
  queue(ROLL, 0, 1)
  step(0, 0)
  assert.ok(s.p.z > -4)
  assert.equal(s.p.roll, 0)
})
test('a forward roll evades the opening sweep and buffers a single follow-up', () => {
  const { s, queue, step, until, count } = fight()
  until(() => s.b.phase === 'strike' && s.b.ticks === 9)
  queue(ROLL)
  step(0, 1)
  assert.equal(s.p.action, ROLL)
  until(() => s.p.u >= 0.9)
  assert.equal(s.evades, 1)
  assert.equal(s.damage, 0)
  queue(LIGHT)
  step()
  assert.equal(s.p.action, ROLL)
  until(() => s.p.action === FOLLOW)
  until(() => s.p.action === 0)
  assert.equal(count('evade'), 1)
  assert.equal(count('cut'), 1)
  assert.equal(s.hits, 1)
})

test('a player can win with directional rolls and timed light and heavy attacks', () => {
  const { s, queue, step, until, count, distance } = fight()
  const { b, p, e } = s
  let lateral = 0
  function play() {
    // Only use player inputs. Close distance, roll diagonally into the
    // incoming swing, then respond during recovery. Wingfall lands late.
    const gap = distance()
    const x = (b.x - p.x) / gap,
      z = (b.z - p.z) / gap
    if (p.action || s.hitstop) step()
    else if (b.phase === 'strike' && b.ticks >= (b.move === 'leap' ? 24 : 9)) {
      const side = b.move === 'reverse' ? -2 : 2
      queue(ROLL)
      step((x + side * z) / Math.sqrt(5), (z - side * x) / Math.sqrt(5))
    } else if (gap > 2.3) step(x, z)
    else {
      if (b.phase === 'rest' && b.ticks < 85) {
        const heavy = ['crush', 'leap', 'stagger'].includes(b.move)
        if (e.sta.value >= (heavy ? 34 : 18)) queue(heavy ? HEAVY : LIGHT)
      }
      step()
    }
    lateral = Math.max(lateral, Math.abs(p.x))
    assert.ok(Math.hypot(p.x, p.z) <= 12.5 + 1e-8)
    assert.ok(e.sta.value >= 0 && e.sta.value <= 100)
  }
  until(() => s.stage !== 'play', 90, play)
  assert.equal(s.stage, 'won')
  assert.equal(e.foe.value, 0)
  assert.ok(e.hp.value > 0)
  assert.ok(lateral > 1 && s.evades > 0)
  assert.ok(count('cut') > 0 && count('heavy') > 0)
  assert.equal(s.hits, count('cut') + count('heavy'))
  assert.equal(count('rage'), 1)
  assert.ok(count('break') > 0)
  assert.equal(b.move, 'dead')
  const time = s.time
  for (let i = 0; i < HZ * 3; i++) step()
  assert.equal(s.time, time)
  assert.equal(b.u, 1)
  assert.equal(count('won'), 1)
  assert.equal(s.events.at(-1).type, 'won')
})
