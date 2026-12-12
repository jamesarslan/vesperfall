import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import wabt from 'wabt'
import { fires } from '../src/abbey.js'
import { attach, dodge, follow, framing, lock, orbit } from '../src/camera.js'
import { encounter } from '../src/combat.js'
import { tape } from '../src/replay.js'

const wat = await readFile(new URL('../src/duel.wat', import.meta.url), 'utf8')
const source = (await wabt()).parseWat('duel.wat', wat)
const module = new WebAssembly.Module(source.toBinary({}).buffer)
source.destroy()

const { atan2, cos, sin, hypot, PI } = Math
const bearing = ({ p, b }) => atan2(b.x - p.x, b.z - p.z)
function facing(actual, expected, tolerance = 1e-6) {
  const delta = actual - expected
  assert.ok(Math.abs(atan2(sin(delta), cos(delta))) < tolerance, `${actual} vs ${expected}`)
}
function start() {
  const game = encounter(module)
  attach(game.s)
  return game
}

test('looking away recenters instead of locking, and manual orbit cancels recentering', () => {
  const { s, step } = start()
  assert.equal(s.view.lock, false)
  orbit(s, PI, 20)
  assert.ok(s.view.pitch > -PI / 2)
  lock(s)
  assert.equal(s.view.lock, false)
  step()
  assert.ok(cos(s.view.yaw) > -1)
  orbit(s, 0.1, -20)
  const { yaw, pitch } = s.view
  assert.ok(pitch < PI / 2)
  step()
  facing(s.view.yaw, yaw)
  facing(s.aim, yaw)
  lock(s)
  for (let i = 0; i < 60; i++) step()
  facing(s.view.yaw, s.p.yaw)
  lock(s)
  assert.ok(s.view.lock)
})

test('lock tracks the Warden, ignores free look and drops on distance or defeat', () => {
  const { s, step } = start()
  lock(s)
  const before = { ...s.view }
  orbit(s, 1, 1)
  assert.deepEqual(s.view, before)
  for (let i = 0; i < 60; i++) step(1, 0)
  assert.ok(s.p.x > 1)
  facing(s.aim, bearing(s))
  facing(s.p.yaw, bearing(s), 0.02)
  lock(s)
  assert.equal(s.view.lock, false)
  facing(s.aim, s.view.yaw)
  lock(s)
  assert.ok(s.view.lock)
  Object.assign(s.p, { x: 0, z: -12 })
  s.b.z = 10
  follow(s)
  assert.equal(s.view.lock, false)
  lock(s)
  assert.equal(s.view.lock, false)
  s.b.z = 2
  lock(s)
  assert.ok(s.view.lock)
  s.stage = 'lost'
  follow(s)
  assert.equal(s.view.lock, false)
  const yaw = s.view.yaw
  orbit(s, 2, 0)
  facing(s.view.yaw, yaw)
})

test('free movement and rolls use camera space, while neutral backsteps use knight facing', () => {
  const { s, step, queue } = start()
  orbit(s, PI / 2, 0)
  for (let i = 0; i < 16; i++) step(0, 1)
  assert.ok(s.p.x > 0.5 && Math.abs(s.p.z + 4) < 1e-6)
  facing(s.p.yaw, PI / 2)
  orbit(s, -PI / 2, 0)
  step()
  facing(s.p.yaw, PI / 2)
  facing(dodge(s, 0, 0), -PI / 2)
  queue(1, 1, 1)
  orbit(s, 1, 0)
  step()
  facing(s.p.roll, PI / 4)
})

test('target lock snaps rolls to cardinal directions at input, even if the target crosses behind', () => {
  const { s, queue, step } = start()
  s.b.x = 2
  lock(s)
  const a = bearing(s)
  for (const [x, z, angle] of [
    [0.2, 1, 0],
    [0.2, -1, PI],
    [1, 0.7, PI / 2],
    [-1, -0.7, -PI / 2],
    [0.04, 0, PI],
  ])
    facing(dodge(s, x, z), a + angle)
  queue(1, -1, 0.5)
  s.b.z = -7
  step()
  facing(s.p.roll, a - PI / 2)
  facing(s.p.yaw, bearing(s), 0.05)
})

test('guard blocks a frontal sweep and fails from behind unless lock turns the knight back', () => {
  for (const [back, locked] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    const { s, step } = start()
    if (back) for (let i = 0; i < 21; i++) step(0, -1)
    if (locked) lock(s)
    for (let i = 0; i < 600 && !s.damage && !s.blocks; i++) step(0, 0, true)
    const exposed = back && !locked
    assert.equal(s.b.move, 'sweep')
    assert.equal(s.damage, +exposed)
    assert.equal(s.blocks, +!exposed)
  }
})

test('a stationary attack follows knight facing in free look and the target when locked', () => {
  for (const locked of [false, true]) {
    const { s, step, queue } = start()
    for (let i = 0; i < 16; i++) step(1, 0)
    if (locked) lock(s)
    queue(2)
    step()
    assert.equal(s.p.action, 2)
    facing(s.p.yaw, locked ? bearing(s) : PI / 2)
  }
})

test('the camera arm stays inside the nave and clear of braziers at the perimeter', () => {
  const { s } = start()
  const { p, view } = s
  for (let i = 0; i < 64; i++) {
    const a = (i * PI) / 32
    p.x = 12.5 * sin(a)
    p.z = 12.5 * cos(a)
    for (let j = 0; j < 32; j++) {
      view.yaw = s.aim = (j * PI) / 16
      view.arm = 5
      follow(s)
      facing(s.aim, view.yaw)
      assert.ok(view.arm > 0.5 && view.arm <= 5)
      const { x, y, z, tilt, f } = framing(s, 390, 844)
      assert.ok(hypot(x, z) <= 15.85 + 1e-6)
      assert.ok(y > 0 && f > 0 && f <= 390 * 1.1)
      facing(tilt, atan2(1.22 - y, hypot(p.x - x, p.z - z)))
      // Check the entire line of sight, including glancing angles to the wall.
      for (const [fx, , fz] of fires) {
        const dx = p.x - fx,
          dz = p.z - fz
        const ux = sin(view.yaw),
          uz = cos(view.yaw)
        const t = Math.min(view.arm, Math.max(0, dx * ux + dz * uz))
        if (hypot(dx - t * ux, dz - t * uz) < 0.81) {
          assert.fail(`Obstructed at (${p.x}, ${p.z}), yaw ${view.yaw}`)
        }
      }
    }
  }
  Object.assign(p, { x: 0, z: -12.5 })
  view.yaw = 0
  follow(s)
  const short = view.arm
  p.z = 0
  follow(s)
  assert.ok(view.arm > short && view.arm < 4)
  for (let i = 0; i < 100; i++) follow(s)
  assert.ok(view.arm > 4)
})

test('replay keeps the original view and framing after the live camera unlocks', () => {
  const { s, step } = start()
  const reel = tape()
  lock(s)
  for (let i = 0; i < 50; i++) step(1, 0)
  const pose = framing(s, 1440, 900)
  const aim = s.aim
  reel.capture(s, 0)
  lock(s)
  orbit(s, 1, 0.5)
  step(0, 1)
  assert.notDeepEqual(framing(s, 1440, 900), pose)
  assert.ok(reel.at(0).view.lock)
  facing(reel.at(0).aim, aim)
  assert.deepEqual(framing(reel.at(0), 1440, 900), pose)
})
