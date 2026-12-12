import assert from 'node:assert/strict'
import test from 'node:test'
import { abbey, fires } from '../src/abbey.js'
import { arms, blade, moves } from '../src/combat.js'
import { knight } from '../src/knight.js'
import { batch, sub, world } from '../src/shape.js'
import { warden } from '../src/warden.js'

// Inspect the actual renderer buffer. Each vertex packs position, colour and
// normal. Keep broad spatial envelopes so artists can change the tessellation.
function check(mesh, label, origin, radius, markers = []) {
  const data = mesh.data()
  assert.ok(data.length > 0 && data.length % 27 === 0, label)
  assert.ok(data.every(Number.isFinite), `${label}: non-finite vertex data`)
  const distance2 = (i, p) =>
    (data[i] - p[0]) ** 2 + (data[i + 1] - p[1]) ** 2 + (data[i + 2] - p[2]) ** 2
  let extent = 0,
    bottom = Infinity
  for (let i = 0; i < data.length; i += 9) {
    extent = Math.max(extent, distance2(i, origin))
    bottom = Math.min(bottom, data[i + 1])
    const n2 = data[i + 6] ** 2 + data[i + 7] ** 2 + data[i + 8] ** 2
    if (Math.abs(n2 - 1) > 1e-5) assert.fail(`${label}: invalid normal`)
  }
  assert.ok(extent > 1 && extent < radius ** 2, `${label}: radius ${Math.sqrt(extent)}`)
  for (const [point, tolerance] of markers) {
    let nearest = Infinity
    for (let i = 0; i < data.length; i += 9) nearest = Math.min(nearest, distance2(i, point))
    assert.ok(nearest <= tolerance ** 2, `${label}: no geometry near ${point}`)
  }
  mesh.clear()
  return bottom
}

test('the abbey mesh and fire emitters are finite and confined to the scene', () => {
  const mesh = batch()
  abbey(mesh.g)
  check(mesh, 'abbey', [0, 0, 0], 100)
  for (const [x, y, z, k] of fires) assert.ok(Math.hypot(x, y, z) < 30 && k > 0 && k < 5)
})

test('render and contact transforms agree on yaw, translation and lift', () => {
  const { g } = batch()
  for (const yaw of [0, Math.PI / 2, -1.7, Math.PI]) {
    const actor = { x: 2, z: -4, lift: 3.5, yaw }
    const model = g.at([2, 3.5, -4], yaw)
    for (const point of [
      [0, 0, 0],
      [-2, 3, 1],
      [1, -1, 2],
    ]) {
      assert.ok(Math.hypot(...sub(model.to(point), world(actor, point))) < 1e-8)
    }
  }
})

test('each Warden phase stays bounded and follows the animated contact points', () => {
  const mesh = batch()
  for (const move of ['idle', 'walk', ...Object.keys(moves)]) {
    const phases = moves[move] ? ['wind', 'strike', 'rest'].filter((_, i) => moves[move][i]) : ['idle']
    for (const phase of phases)
      for (const u of [0, 0.5, 1]) {
        const b = { move, phase, u, x: -3, z: 5, yaw: 2.7 - u, walk: 3 * u, rage: u > 0, flash: 0 }
        arms(b)
        const origin = [b.x, b.lift, b.z]
        warden(mesh.g.at(origin, b.yaw), b, u * 2)
        // The defeat animation intentionally drops the prop after combat ends.
        const markers =
          move === 'dead'
            ? []
            : [
                [world(b, b.grip), 0.24],
                [world(b, b.head), 0.9],
              ]
        check(mesh, `${move}/${phase}/${u}`, origin, 10, markers)
      }
  }
})

test('all knight actions render, with the hand and tip aligned at rest and during attacks', () => {
  const mesh = batch()
  for (const action of [0, 1, 2, 3, 4, 5, 6, 7])
    for (const u of [0, 0.38, 0.5, 0.55, 1]) {
      const p = {
        x: 4,
        z: -1,
        yaw: -0.75 + u,
        action,
        u,
        guard: !action && u === 0.38,
        walk: 4 * u,
        move: !action && u === 0.55 ? 1 : 0,
        death: !action && u === 1 ? 1 : 0,
      }
      blade(p)
      const origin = [p.x, 0, p.z]
      knight(mesh.g.at(origin, p.yaw), p, 2 * u)
      // Allow subtle breathing, footfall bob and the radius of the gauntlet.
      const markers =
        (!action && !p.death) || p.live
          ? [
              [world(p, p.hand), 0.16],
              [world(p, p.tip), 0.07],
            ]
          : []
      const bottom = check(mesh, `knight/${action}/${u}`, origin, 5, markers)
      if (action === 1) assert.ok(bottom > -0.1, `Roll clips through floor at ${u}`)
    }
})
