import { descend } from './gate.js'
import { unpack } from './unpack.js'
import { audio } from './audio.js'
import { attach, orbit, lock } from './camera.js'
import { tape } from './replay.js'
import { encounter, moves } from './combat.js'
import { scene } from './scene.js'
import { fitGame } from './viewport.js'
import { layout, button, help, links } from './ui.js'
import { clamp, max, min, hypot } from './shape.js'

const el = (id) => document.getElementById(id)
el('skin').textContent = unpack(STYLE)
const root = el('root')
root.innerHTML = layout()
if (!window.WebAssembly)
  root.innerHTML = '<p>Vesperfall needs a current browser with JavaScript and WebAssembly enabled.</p>'
else start(new WebAssembly.Module(Uint8Array.from(atob(DUEL), (v) => v.charCodeAt(0))))
function start(core) {
  const stage = scene(el('world'), el('fx')),
    box = el('panel')
  if (!box.showModal) {
    box.classList.add('sheet')
    box.showModal = () => {
      box.open = true
      box.setAttribute('open', '')
    }
    box.close = () => {
      box.open = false
      box.removeAttribute('open')
    }
  }
  const hasTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
  const screenScale = fitGame(root)
  root.classList.toggle('touch', hasTouch)
  const get = (k, fallback = 0) => {
    try {
      return Number(localStorage.getItem('vf1.' + k) ?? fallback)
    } catch {
      return fallback
    }
  }
  const save = (k, v) => {
    try {
      localStorage.setItem('vf1.' + k, v)
    } catch {}
  }
  const clock = (n) =>
    Math.floor(n / 60) +
    ':' +
    String(Math.floor(n) % 60).padStart(2, '0') +
    '.' +
    String(Math.floor(n * 100) % 100).padStart(2, '0')
  const { enable, cue, update } = audio()
  const footfall = (p) => Math.floor(p.walk / Math.PI + 0.5)
  let sound = get('sound', 1),
    music = get('music', sound),
    muted = get('muted'),
    boots = get('boots', 75),
    volume = get('volume', 75),
    crossing = false,
    stair = 0
  let calm = get('calm', +matchMedia('(prefers-reduced-motion: reduce)').matches)
  let slow = get('slow', 1),
    assist = get('assist', 1),
    debug = false,
    quality = 1
  let reel,
    playhead = 0,
    run = false,
    prevMode,
    prevDebug
  let game,
    s,
    mode,
    modal = '',
    tick = 0,
    last = 0,
    painted = 0,
    elapsed = 0,
    dirty = true,
    remainder = 0,
    frames = 0,
    frameTime = 0,
    ending = 0
  let attempts = get('attempts'),
    wins = get('wins'),
    best = get('best'),
    hint = 0
  let keys = new Set(),
    heldGuard = false,
    guard = false,
    stickId = null,
    sx = 0,
    sz = 0
  let padPrev = 0,
    padGuard = false,
    padSprint = false,
    gx = 0,
    gz = 0,
    padActive = false,
    rx = 0,
    ry = 0,
    lookId = null,
    lastX = 0,
    lastY = 0
  const surface = el('surface')
  const text = (k, v) => {
    if (el(k).textContent !== v) el(k).textContent = v
  }
  const write = (k, v) => {
    el(k).innerHTML = v
  }
  const setMode = (m) => {
    mode = m
    root.dataset.mode = m
    dirty = true
  }
  const meter = (id, ratio) => {
    const v = 'scaleX(' + clamp(ratio) + ')',
      m = el(id)
    if (m.lastChild.style.transform !== v) {
      m.firstChild.style.transform = v
      m.lastChild.style.transform = v
    }
  }
  function clear() {
    keys.clear()
    if (document.pointerLockElement === surface) document.exitPointerLock()
    lookId = null
    heldGuard = false
    rx = ry = 0
    guard = padGuard = padSprint = false
    stickId = null
    sx = sz = gx = gz = 0
    el('stick').firstChild.style.transform = ''
    root.querySelectorAll('.held').forEach((x) => x.classList.remove('held'))
    if (s) s.buffer = 0
  }
  function reset(m, skip = false) {
    dismiss()
    clear()
    stage.clear()
    setMode(m === 'home' ? 'menu' : m === 'begin' && !skip ? 'gate' : 'play')
    heldGuard = false
    reel = tape()
    game = encounter(core, m === 'train')
    s = game.s
    attach(s)
    crossing = false
    stair = 0
    if (mode !== 'menu') applyAudio()
    if (mode === 'gate') {
      cue('gate')
      s.gate = s.p.gate = 0
      el('cross').hidden = false
      text('cross', 'Cross the mist')
    }
    debug = s.practice && assist
    hint = 0
    ending = 0
    tick = 0
    last = 0
    remainder = 0
    write('notice', '')
    write('practice', '')
    if (mode === 'play' && !s.practice) save('attempts', ++attempts)
    write(
      'records',
      '<span>Attempts <b>' +
        attempts +
        '</b></span><span>Victories <b>' +
        wins +
        '</b></span><span>Best <b>' +
        (best ? clock(best) : '—') +
        '</b></span>',
    )
    if (s.practice) notice('Practice · You cannot fall', 1.8)
    hud()
  }
  function dismiss() {
    if (box.open) box.close()
    if (root.contains(document.activeElement)) document.activeElement.blur()
    modal = ''
    last = 0
    clear()
    dirty = true
  }
  function notice(label, seconds = 1.1) {
    write('notice', '<span>' + label + '</span>')
    hint = elapsed + seconds
  }
  const row = (id, label, state) =>
    '<button class="row" data-act="' + id + '">' + label + '<span>' + state + '</span></button>'
  const footer = (act, name, back, txt) =>
    '<footer>' + button(act, name, 'gold') + button(back, txt) + '</footer>'
  function panel(which) {
    if (mode === 'end' && which !== 'result') return
    const watch =
      reel.length > 1
        ? button('review', 'Review last ' + (reel.length / 120).toFixed(1) + ' s', 'row', 'drill')
        : ''
    modal = which
    clear()
    const home = mode === 'menu'
    let title, body, bottom
    if (which === 'result') {
      const won = s.stage === 'won'
      title = won ? 'Warden fallen' : 'You fell'
      const pct = Math.round((1 - s.e.foe.value / 1100) * 100)
      body =
        '<p>' +
        (won
          ? s.practice
            ? 'Practice complete'
            : s.damage
              ? 'The abbey is silent.'
              : 'Flawless victory'
          : 'You took ' +
            pct +
            '% of the Warden’s health. ' +
            (s.b.move === 'leap'
              ? 'Roll as the wings fold for landing.'
              : s.b.move === 'crush'
                ? 'Dodge the descending hammer sideways.'
                : 'Roll into the swing or hold guard.')) +
        '</p>' +
        '<div class="stats"><div>Time<b>' +
        clock(s.time) +
        '</b></div><div>Hits<b>' +
        s.hits +
        '</b></div><div>Dodges<b>' +
        s.evades +
        '</b></div><div>Blocks<b>' +
        s.blocks +
        '</b></div></div>' +
        (s.practice
          ? '<p>Practice runs do not affect your record.</p>'
          : won
            ? '<p>Personal best · ' + clock(best) + '</p>'
            : '')
      body += watch
      bottom = footer('retry', won ? 'Fight again' : 'Retry', 'home', 'Title screen')
    } else if (which === 'pause') {
      title = 'Paused'
      body =
        '<div class="options">' +
        watch +
        button('help', 'How to play', '', 'help') +
        button('opts', 'Settings', '', 'opts') +
        button('retry', 'Restart duel', '', 'roll') +
        '</div>'
      bottom = footer('resume', 'Resume', 'home', 'Title screen')
    } else {
      title = which === 'help' ? 'How to play' : 'Settings'
      body =
        which === 'help'
          ? help
          : '<div class="options">' +
            row('sound', 'Sound effects', sound ? 'On' : 'Off') +
            row('boots', 'Footsteps', boots ? boots + '%' : 'Off') +
            row('music', 'Music', music ? 'On' : 'Off') +
            row('volume', 'Music volume', volume + '%') +
            row('mute', 'Mute all', muted ? 'On' : 'Off') +
            row('calm', 'Reduced motion', calm ? 'On' : 'Off') +
            row(
              'boxes',
              'Hitboxes' + (home ? ' in practice' : ''),
              (home ? assist : debug) ? 'Shown' : 'Hidden',
            ) +
            row('slow', 'Practice speed', slow ? '65%' : '100%') +
            '</div><p>Practice offers slower attacks and visible hitboxes. Regular duels always run at full speed.</p>' +
            links +
            '<div class="details">Vesperfall · ' +
            (stage.webgl ? 'WebGL' : 'Software 3D') +
            ' + WebAssembly<br>James Arslan · MITNC-1.0</div>'
      bottom = home
        ? footer('begin', 'Begin duel', 'back', 'Back')
        : footer('resume', 'Resume', 'pause', 'Pause menu')
    }
    box.innerHTML =
      '<header><h2 id="modalName">' +
      title +
      '</h2>' +
      button('back', 'Close', 'ico', 'close') +
      '</header>' +
      body +
      bottom
    if (!box.open) box.showModal()
    box.scrollTop = 0
    if (which === 'result') box.querySelector('[data-act=retry]').focus()
  }
  const slider = el('scrub')
  function setRun(on) {
    run = on
    text('run', on ? 'Pause' : 'Play')
  }
  function seek(n) {
    playhead = clamp(n, 0, reel.length - 1)
    slider.value = Math.floor(playhead)
    text('stamp', ((playhead + 1 - reel.length) / 120).toFixed(2) + ' s')
    dirty = true
  }
  slider.oninput = () => {
    setRun(false)
    seek(+slider.value)
  }
  function aim() {
    if (mode === 'play' && !modal && s.stage === 'play') notice(lock(s), 0.7)
  }
  function cross(strike = true) {
    if (mode !== 'gate') return
    if (s.gate === 1) {
      s.plunge ||= strike
      if (!s.fall) {
        s.fall = 1
        cue('swing')
        el('cross').hidden = true
      }
      return
    }
    if (!crossing) {
      crossing = true
      text('cross', 'Skip entrance')
    } else s.skip = true
  }
  function applyAudio() {
    enable(!muted && sound, !muted && music, volume / 75, boots / 100)
  }
  function toggleSound(k) {
    if (k === 'sound') sound = +!sound
    else if (k === 'music') music = +!music
    else if (k === 'boots') save(k, (boots = (boots + 25) % 125))
    else if (k === 'volume') save(k, (volume = (volume % 100) + 25))
    else muted = +!muted
    if ((k === 'sound' && sound) || (k === 'music' && music)) muted = 0
    save('sound', sound)
    save('music', music)
    save('muted', muted)
    applyAudio()
  }
  function act(k) {
    if (k === 'cross') return cross()
    if (k === 'lock') return aim()
    if (k === 'review') {
      prevMode = mode
      prevDebug = debug
      debug = true
      dismiss()
      setMode('review')
      stage.clear()
      slider.max = reel.length - 1
      write('notice', '')
      seek(0)
      setRun(true)
      return
    }
    if (mode === 'review') {
      if (k === 'exit') {
        debug = prevDebug
        setMode(prevMode)
        stage.clear()
        hud()
        panel(prevMode === 'end' ? 'result' : 'pause')
        dirty = true
      } else if (k === 'run') {
        if (playhead >= reel.length - 1) seek(0)
        setRun(!run)
      } else if (k === 'trace') {
        debug = !debug
        dirty = true
      } else if (k === 'prev' || k === 'next') {
        setRun(false)
        seek(Math.floor(playhead) + (k === 'next' ? 1 : -1))
      }
      return
    }
    if (['begin', 'train', 'home', 'retry'].includes(k)) {
      reset(k === 'retry' ? (s.practice ? 'train' : 'begin') : k, k === 'retry')
      return
    }
    if (k === 'back' || k === 'resume') {
      if (mode === 'end') return reset('home')
      dismiss()
      return
    }
    if (k === 'full') {
      const p = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen?.()
      p?.catch(() => {})
      return
    }
    if (['sound', 'music', 'mute', 'volume', 'boots'].includes(k)) toggleSound(k)
    else if (k === 'calm') {
      calm = +!calm
      save(k, calm)
      dirty = true
    } else if (k === 'slow') {
      slow = +!slow
      save(k, slow)
    } else if (k === 'boxes') {
      debug = !debug
      if (mode === 'menu' || s.practice) {
        assist = mode === 'menu' ? +!assist : +debug
        save('assist', assist)
      }
      dirty = true
    } else {
      panel(k)
      return
    }
    panel('opts')
    box.querySelector('[data-act=' + k + ']')?.focus()
  }
  box.addEventListener('cancel', (e) => {
    e.preventDefault()
    act('back')
  })
  const inputs = { roll: 1, light: 2, heavy: 3, flask: 4 }
  function command(code) {
    if (mode !== 'play' || modal || s.stage !== 'play') return
    if (code === 4) {
      if (!s.e.flasks.value) return notice('No flasks left')
      if (s.e.hp.value === 100) return notice('Health is full')
    }
    if (s.e.sta.value < [0, 24, 18, 34, 0][code]) notice('Low stamina', 0.74)
    game.queue(code, held('KeyD') - held('KeyA') || sx || gx, held('KeyW') - held('KeyS') || sz || gz)
  }
  // A second finger can pause while the other is still holding the stick.
  root.querySelector('[data-act=pause]').onpointerdown = (e) => {
    if (e.pointerType === 'touch') {
      e.preventDefault()
      panel('pause')
    }
  }
  root.addEventListener('click', (e) => {
    const tag = e.target.closest('button[data-act]')
    if (!tag || (modal && !box.contains(tag))) return
    if (e.detail) tag.blur()

    const k = tag.dataset.act
    // WebKit can label the click following a touch as a mouse click.
    // Pointer presses already toggled lock. Keyboard clicks still reach act.
    if (e.detail && k === 'lock') return
    if (tag.classList.contains('padkey')) {
      if (!e.detail && inputs[k]) command(inputs[k])
      return
    }
    act(k)
  })
  const bind = { KeyJ: 2, KeyK: 3, KeyE: 4, Space: 1 }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const code = e.code
    if (mode === 'review' && code !== 'Tab') {
      const k = { Escape: 'exit', Space: 'run', KeyX: 'trace', ArrowLeft: 'prev', ArrowRight: 'next' }[
        code
      ]
      if (k) {
        e.preventDefault()
        act(k)
      }
      return
    }
    if (code === 'KeyF' && mode === 'play' && !modal) heldGuard = true
    if (
      code === 'Tab' ||
      ((code === 'Enter' || code === 'Space') &&
        e.target.tagName === 'BUTTON' &&
        e.target.id !== 'cross')
    )
      return
    if (code === 'Escape' || code === 'Space' || code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (modal) {
      if (code === 'Escape' || code === 'KeyP' || (code === 'KeyH' && modal === 'help')) act('back')
      else if (code === 'KeyR' && mode !== 'menu') act('retry')
      return
    }
    if (mode === 'end') return
    if (code === 'KeyM') {
      toggleSound()
      if (mode === 'play')
        notice(muted ? 'Muted' : sound || music ? 'Sound on' : 'Audio off in Settings')
      return
    }
    if (mode === 'gate') {
      e.preventDefault()
      if (code === 'Escape') act('home')
      if (['Enter', 'Space', 'KeyQ', 'KeyW', 'KeyJ', 'KeyK'].includes(code))
        cross(!['KeyW', 'Space'].includes(code))
      return
    }
    if (code === 'KeyH') return panel('help')
    if (mode === 'menu') {
      if (code === 'Enter' || code === 'Space') act('begin')
      else if (code === 'KeyP') act('train')
      else if (code === 'Escape') act('opts')
      return
    }
    if (code === 'KeyQ' || code === 'KeyO') return aim()
    if (code === 'KeyC') return captureMouse()
    if (code === 'KeyP' || code === 'Escape') return panel('pause')
    if (code === 'KeyR') return act('retry')
    if (code === 'KeyX') {
      debug = !debug
      return notice(debug ? 'Hitboxes visible' : 'Hitboxes hidden')
    }
    if (bind[code]) command(bind[code])
    keys.add(code)
  })
  addEventListener('keyup', (e) => {
    keys.delete(e.code)
    if (e.code === 'KeyF') heldGuard = false
  })
  const pause = () => {
    update(false)
    clear()
    heldGuard = false
    last = 0
    if (mode === 'review') setRun(false)
    if (!modal && mode === 'play' && s.stage === 'play') panel('pause')
  }
  addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    last = 0
  })
  function captureMouse() {
    if (!document.pointerLockElement && mode === 'play' && !modal) {
      try {
        surface.requestPointerLock?.()?.catch(() => {})
      } catch {}
    }
  }
  let captured = false
  document.addEventListener('pointerlockchange', () => {
    const had = captured
    captured = document.pointerLockElement === surface
    if (had && !captured && mode === 'play' && !modal) pause()
  })
  surface.oncontextmenu = (e) => e.preventDefault()
  surface.onpointerdown = (e) => {
    if (mode === 'gate' && s.gate === 1) return cross()
    if (mode !== 'play' || modal) return
    if (e.pointerType === 'mouse') {
      if (e.button === 1) {
        e.preventDefault()
        return aim()
      }
      if (e.button === 0 || e.button === 2) {
        captureMouse()
        command(e.button === 2 ? 3 : 2)
      }
    } else if (lookId === null) {
      surface.setPointerCapture((lookId = e.pointerId))
      lastX = e.clientX
      lastY = e.clientY
    }
  }
  surface.onpointermove = (e) => {
    if (mode !== 'play' || modal) return
    if (e.pointerType === 'mouse') orbit(s, e.movementX * 0.004, e.movementY * 0.003)
    else if (e.pointerId === lookId) {
      const k = screenScale()
      orbit(s, ((e.clientX - lastX) * 0.009) / k, ((e.clientY - lastY) * 0.005) / k)
      lastX = e.clientX
      lastY = e.clientY
    }
  }
  surface.onlostpointercapture = (e) => {
    if (lookId === e.pointerId) lookId = null
  }
  el('lock').onpointerdown = (e) => {
    if (e.button === 0) {
      e.preventDefault()
      aim()
    }
  }
  for (const btn of el('commands').children) {
    const code = btn.dataset.act
    btn.onpointerdown = (e) => {
      btn.setPointerCapture(e.pointerId)
      btn.classList.add('held')
      if (code === 'guard') guard = true
      else command(inputs[code])
    }
    btn.onlostpointercapture = () => {
      btn.classList.remove('held')
      if (code === 'guard') guard = false
    }
  }
  const stick = el('stick')
  function move(e) {
    if (stickId !== e.pointerId) return
    const a = stick.getBoundingClientRect(),
      r = a.width * 0.39
    sx = (e.clientX - a.left - a.width * 0.5) / r
    sz = (a.top + a.height * 0.5 - e.clientY) / r
    let l = max(1, hypot(sx, sz))
    sx /= l
    sz /= l
    const knob = (r * 0.84) / screenScale()
    stick.firstChild.style.transform = 'translate(' + sx * knob + 'px,' + -sz * knob + 'px)'
  }
  stick.onpointerdown = (e) => {
    stickId = e.pointerId
    stick.setPointerCapture(stickId)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture = () => {
    sx = sz = 0
    stickId = null
    stick.firstChild.style.transform = ''
  }
  function poll() {
    if (!document.hasFocus()) return
    let pad
    try {
      pad = navigator.getGamepads?.().find((x) => x?.mapping === 'standard')
    } catch {}
    if (!pad) {
      if (padActive) pause()
      padActive = false
      padPrev = 0
      return
    }
    const mask = pad.buttons.reduce((m, b, i) => (b.pressed ? m | (1 << i) : m), 0)
    const down = mask & ~padPrev
    padPrev = mask
    if (!mask && !padActive && hypot(...pad.axes) < 0.18) return
    padActive = true
    if (modal) {
      if (down & 2) act('back')
      else if (down & 61440) {
        const choices = [...box.querySelectorAll('button')]
        const next = down & 20480 ? -1 : 1
        const target =
          choices[(choices.indexOf(document.activeElement) + next + choices.length) % choices.length]
        target.focus()
        target.scrollIntoView({ block: 'nearest' })
      } else if (
        down & 1 &&
        box.contains(document.activeElement) &&
        document.activeElement.tagName === 'BUTTON'
      )
        document.activeElement.click()
      else if (down & 513) act(modal === 'result' ? 'retry' : 'resume')
      else if (down & 4 && mode === 'play') act('home')
    } else if (mode === 'review') {
      if (down & 2) act('exit')
      else if (down & 1) act('run')
      else if (down & 4) act('trace')
      else if (down & 16384) act('prev')
      else if (down & 32768) act('next')
    } else if (mode === 'gate') {
      if (down & 161) cross()
      else if (s.gate === 1 && pad.axes[1] < -0.6) cross(false)
      if (down & 2) act('home')
    } else if (mode === 'menu') {
      if (down & 1) act('begin')
      else if (down & 4) act('train')
      else if (down & 8) panel('opts')
      else if (down & 512) panel('help')
    } else if (mode === 'play') {
      if (down & 512) return panel('pause')
      if (down & 2048) aim()
      const axis = (k) => (Math.abs(pad.axes[k]) > 0.16 ? pad.axes[k] : 0)
      rx = axis(2)
      ry = axis(3)
      gx = pad.axes[0]
      gz = -pad.axes[1]
      if (hypot(gx, gz) < 0.18) gx = gz = 0
      if (down & 1) command(1)
      if (down & 32) command(2)
      if (down & 128) command(3)
      if (down & 4) command(4)
      padGuard = !!(mask & 16)
      padSprint = !!(mask & 2)
    }
  }

  function hud(state = s) {
    const { p, b, e } = state
    el('lock').setAttribute('aria-pressed', String(state.view.lock))
    meter('hp', e.hp.value * 0.01)
    meter('stamina', e.sta.value * 0.01)
    meter('boss', e.foe.value / 1100)
    el('posture').style.transform = 'scaleX(' + e.poise.value * 0.01 + ')'
    text('vitalText', e.hp.value + ' / 100' + (hasTouch ? '  ·  ' + e.flasks.value + ' flasks' : ''))
    text('enemyHP', e.foe.value + ' / 1100')
    text('flasks', String(e.flasks.value))
    text(
      'guide',
      padActive
        ? 'RS  Look     R3  Lock     A  Roll     RB  Quick     RT  Heavy     LB  Guard     X  Heal'
        : 'WASD  Move　 Mouse  Look　 Q  Lock　 Space  Roll　 J  Quick　 K  Heavy　 F  Guard　 E  Heal',
    )
    let status =
      mode === 'review' ? 'Replay · ½×' : s.practice ? 'Practice' + (slow ? ' · 65%' : '') : ''
    if (debug) {
      const label = p.safe
        ? 'Safe roll'
        : p.action === 1
          ? 'Recovery'
          : p.guard
            ? 'Guard'
            : b.phase === 'wind'
              ? moves[b.move][4]
              : b.phase === 'strike'
                ? 'Strike'
                : b.phase === 'rest'
                  ? 'Opening'
                  : 'Tracking'
      status += (status ? '  ·  ' : '') + label
    }

    if (el('practice').textContent !== status)
      write('practice', status ? '<span>' + status + '</span>' : '')
    if (mode === 'review') return
    for (const ev of s.events) {
      cue(ev.type)
      stage.event(ev)
      const msg = {
        break: 'Warden staggered',
        rage: 'The Warden awakens',
        guardbreak: 'Guard broken',
        block: 'Blocked',
        heal: 'Health restored',
        evade: 'Evaded',
      }[ev.type]
      if (msg && (ev.type !== 'evade' || debug)) notice(msg, 0.84)
    }
    s.events.length = 0
    if (s.stage !== 'play' && mode === 'play') {
      setMode('end')
      clear()
      ending = 1.45
      if (s.stage === 'won' && !s.practice) {
        save('wins', ++wins)
        if (!best || s.time < best) save('best', (best = s.time))
      }
    }
  }
  function resize() {
    const w = max(1, root.clientWidth),
      h = max(1, root.clientHeight)
    const scale = stage.webgl
      ? quality * min(devicePixelRatio, 1.7, Math.sqrt(2025000 / w / h))
      : min(1, 790 / max(w, h))
    for (const id of ['world', 'fx']) {
      const canvas = el(id),
        k = id === 'fx' ? min(1.5, devicePixelRatio) : scale
      canvas.width = max(1, Math.round(w * k))
      canvas.height = max(1, Math.round(h * k))
    }
    dirty = true
  }
  addEventListener('resize', resize)
  const held = (a, b) => +(keys.has(a) || keys.has(b))
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden) return
    poll()
    const playing = mode === 'play'
    update(
      !modal && document.hasFocus() && (playing || mode === 'gate' || mode === 'end'),
      playing || s.gate >= 0.75,
      s.b.rage,
      mode === 'menu',
    )
    const delta = last ? clamp((now - last) / 1000, 0, 0.12) : 0
    last = now
    if (mode === 'gate') {
      if (!document.hasFocus()) return
      if (!crossing && Math.floor(tick / 1.82) !== Math.floor((tick + delta) / 1.82)) cue('draft')
      tick += delta
      if (tick > 1.08 && crossing && s.gate < 1) {
        if (!s.gate) cue('cross')
        s.gate = Math.min(1, s.gate + delta / 2.42)
        if (s.gate === 1)
          text(
            'cross',
            hasTouch ? 'Plunge attack' : padActive ? 'Plunge attack · RB' : 'Plunge attack · J',
          )
      }
      let landed = false
      if (s.skip) {
        s.p.z = -4
        s.p.move = s.p.walk = s.p.lift = 0
        attach(s)
        delete s.p.gate
      } else if (s.gate >= 0.75) {
        delete s.p.gate
        if (!s.fall) descend(s)
        else {
          remainder += delta
          while (remainder >= 1 / 120 && !landed) {
            landed = descend(s)
            remainder -= 1 / 120
          }
          hud()
        }
      } else s.p.gate = s.gate
      if (s.skip || landed) {
        remainder = 0
        delete s.gate
        setMode('play')
        cue('rage')
        if (s.hits) notice('Plunging strike · 208')
        save('attempts', ++attempts)
      }
      stage.draw(s, tick, delta, false, calm, false)
      if (s.gate < 0.75 && footfall(s.p) > stair) {
        stair = footfall(s.p)
        cue('step', 0.79)
      }
      return
    }
    if (mode === 'review') {
      if (run) {
        seek(playhead + delta * 60)
        if (playhead >= reel.length - 1) setRun(false)
      }
      if (!dirty) return
      const pose = reel.at(Math.floor(playhead))
      dirty = false
      hud(pose)
      stage.draw(pose, pose.t, 0, false, true, debug)
      return
    }
    if (modal && !dirty) return
    const home = mode === 'menu'
    if (!dirty && home && (calm || now - painted < 32)) return
    const dt = modal
      ? 0
      : home
        ? min(0.06, (now - painted) / 1000)
        : delta * (s.practice && slow ? 0.65 : 1)
    painted = now
    dirty = false
    elapsed += delta
    if (hint && elapsed > hint) {
      hint = 0
      write('notice', '')
    }
    if (!home && !modal) {
      const x = held('KeyD') - held('KeyA') || sx || gx
      const z = held('KeyW') - held('KeyS') || sz || gz
      const sprint = held('ShiftLeft', 'ShiftRight') || padSprint || hypot(sx, sz) > 0.97
      orbit(
        s,
        (held('ArrowRight') - held('ArrowLeft') + rx) * delta * 3.35,
        (held('ArrowDown') - held('ArrowUp') + ry) * delta * 1.86,
      )
      remainder += dt
      while (remainder >= 1 / 120) {
        const capture = s.stage === 'play'
        const { p, b } = s
        const action = p.action,
          phase = b.phase,
          foot = footfall(p)
        game.step(x, z, guard || heldGuard || padGuard, !!sprint)
        if (capture) {
          if (action !== p.action && [1, 2, 3, 7].includes(p.action))
            cue(p.action === 1 ? 'roll' : 'swing')
          if (phase !== b.phase && b.phase === 'strike') cue('roar')
          if (foot < footfall(p) && !p.action && p.move > 0.12)
            cue('step', p.run ? 1.12 : p.guard ? 0.69 : 0.91)
        }
        if (capture) reel.capture(s, tick)
        remainder -= 1 / 120
      }
      hud()
      if (ending > 0 && (ending -= delta) <= 0) panel('result')
      if (stage.webgl) {
        frameTime += delta
        if (++frames === 54) {
          const q =
            frameTime > 1.92
              ? max(0.55, quality - 0.15)
              : frameTime < 1.035
                ? min(1, quality + 0.08)
                : quality
          if (q !== quality) {
            quality = q
            resize()
          }
          frameTime = frames = 0
        }
      }
    }
    if (!s.hitstop) tick += dt
    stage.draw(s, tick, dt, home, calm, debug)
  }
  resize()
  reset('home')
  requestAnimationFrame(frame)
}
