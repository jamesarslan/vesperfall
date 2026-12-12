// Store six seconds of poses at the physics rate, including hit stop.
// The snapshot only borrows immutable endpoint arrays, never a live Wasm global.
export function tape(limit = 720) {
  const frames = []
  let head = 0
  function capture(s, t) {
    const e = {}
    for (const key of ['hp', 'sta', 'foe', 'poise', 'flasks']) e[key] = { value: s.e[key].value }
    frames[head] = {
      p: { ...s.p },
      b: { ...s.b },
      e,
      view: s.view && { ...s.view },
      aim: s.aim,
      time: s.time,
      stage: s.stage,
      t,
    }
    head = (head + 1) % limit
  }
  return {
    capture,
    get length() {
      return frames.length
    },
    at(i) {
      return frames[(head - frames.length + limit + i) % limit]
    },
  }
}
