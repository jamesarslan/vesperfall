const icons = {
  roll: 'M21 7a10 10 0 1 0 0 10M21 2v6h-6M15 12a3 3 0 1 0 0 .1',
  guard: 'M12 2l9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6zM12 3v18',
  light: 'M3 21l6-6m-2-4 6 6m-5-4L18 3l3-.2-.3 3.5L11 16m-9 3 3 3',
  heavy: 'M2 21l7-7m-4-3 8 8m-6-6L17 2h5v5L11 17m-9 2 3 3M10 14l9-9',
  flask: 'M8 3h8m-6 1v5c-1 2-6 3-6 8 0 3 2 5 5 5h6c3 0 5-2 5-5 0-5-5-6-6-8V4M6 14q4-2 6 0t6 0',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  lock: 'M12 1V6M12 18v5M1 12h5m12 0h5M12 4a8 8 0 1 0 .01 0M12 11a1 1 0 1 0 .01 0',
  pause: 'M8 5v14M16 5v14',
  close: 'M5 5l14 14m0-14L5 19',
  source: 'M8 6l-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
  save: 'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
  opts: 'M3 7h3m4 0h11m-18 10h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  sword: 'M10 3l2-2 2 2-1 12h-2L10 3zm-4 14 2-2h8l2 2m-6-2v7m-1 0h2',
  drill:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v5m0 12v5M1 12h5m12 0h5',
}
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[k] +
  '"/></svg>'
export const button = (act, txt, cls = '', img = '') =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  act +
  '" aria-label="' +
  txt +
  '" title="' +
  txt +
  '">' +
  (img ? icon(img) : '') +
  (cls.includes('ico') ? '' : txt) +
  '</button>'
function crest() {
  const rays = Array.from(
    { length: 48 },
    (_, i) =>
      '<path d="M0 -33v-' +
      (i % 6 === 0 ? 18 : i % 2 ? 5 : 10) +
      '" transform="rotate(' +
      i * 7.5 +
      ')"/>',
  ).join('')
  return `<svg class="crest" viewBox="-110 -61 220 122" fill="none" stroke="currentColor" aria-hidden="true">
 <g stroke-width=".92">${rays}<circle r="30"/><circle r="25" stroke-width=".46"/>
 <path d="M-104 0h65m143 0H39M-76-3l11 3-11 3-11-3zM76-3l11 3-11 3-11-3z"/></g>
 <path fill="currentColor" d="M0 59L-4-13l4-9 4 9zM-22-21l22 4 22-4-7 6H-15zM-1-18v-26l-3-5 4-9 4 9-3 5v27z"/>
 <path d="M-19-9L-7-3l7 36L7-3l12-6-7 13-12 33-12-33zM-25 6L0 32 25 6M-29 12L0 38l29-26"/>
 </svg>`
}
const meter = (name) =>
  '<div class="meter" id="' + name + '"><div class="trail"></div><div class="now"></div></div>'
export const links = `<div class="links">${location.protocol === 'file:' ? '' : '<a href="./index.html" download="Vesperfall.html">' + icon('save') + 'Save offline</a>'}<a href="https://github.com/jamesarslan/vesperfall" target="_blank" rel="noopener noreferrer">${icon('source')}Source</a></div>`
export function layout() {
  const top = (act, label, img = act) => button(act, label, 'ico', img)
  return `<canvas id="world" aria-label="Vesperfall 3D duel"></canvas><canvas id="fx"></canvas>
 <div id="veil"></div>
 <div id="surface"></div>
 <div class="tools">${top('help', 'How to play (H)')}${top('opts', 'Settings')}${document.fullscreenEnabled ? top('full', 'Full screen') : ''}${top('pause', 'Pause (Esc)')}</div>
 <main id="menu">
   <div class="title">${crest()}<h1>Vesperfall</h1><div class="sub">The Asylum Warden</div></div>
   <div class="actions">
     ${button('begin', 'Begin duel', 'gold', 'sword')}
     ${button('train', 'Practice', '', 'drill')}
   </div>
 </main>
 <div id="footer"><div id="records"></div>${links}</div>
 <div id="threshold"><button data-act="home" aria-label="Return to title">‹ Back</button><button id="cross" data-act="cross">Cross the mist</button></div>
 <div id="hud"><button class="ico" id="lock" data-act="lock" aria-label="Target lock (Q)" title="Target lock (Q)">${icon('lock')}</button>
 <div id="vitals">
   <div class="seal">${icon('sword')}</div>
   <div id="gauges">${meter('hp')}${meter('stamina')}<span id="vitalText"></span></div>
 </div>
 <div id="practice"></div>
 <div id="notice" role="status"></div>
 <div id="foe"><div class="who">The Asylum Warden <span id="enemyHP"></span></div>${meter('boss')}<div id="posture"></div></div>
 <div id="belt">${icon('flask')}<span id="flasks"></span><kbd>E</kbd></div>
 <div id="guide"></div>
 <div id="pad">
 <div id="stick"><i></i></div>
 <div id="commands">${[
   ['guard', 'Guard'],
   ['flask', 'Heal'],
   ['heavy', 'Heavy'],
   ['roll', 'Dodge'],
   ['light', 'Attack'],
 ]
   .map(([a, b]) => button(a, b, 'padkey', a))
   .join('')}</div>
 </div>
 </div>
 <section id="replay" aria-label="Fight replay">
 <button data-act="run" id="run">Pause</button>
 <button data-act="prev" aria-label="Previous tick">‹</button>
 <input id="scrub" aria-label="Replay timeline" type="range" min="0" max="719" step="1">
 <button data-act="next" aria-label="Next tick">›</button>
 <output id="stamp"></output>
 <button data-act="trace">Hitboxes</button>
 <button data-act="exit">Back</button>
 </section>
 <dialog id="panel" aria-labelledby="modalName"></dialog>`
}
export const help = `<div class="help"><p>Cross the mist with Enter. Press J on the ledge to plunge, or walk off with W. Move to face your attack. Lock onto the Warden to strafe around him. Roll in four directions while locked, or freely when unlocked.</p>
<dl><dt>Look around</dt><dd>Mouse · arrows</dd><dt>Capture mouse</dt><dd>C or attack click</dd><dt>Lock · recenter</dt><dd>Q · O · middle click</dd><dt>Move · sprint</dt><dd>WASD · Shift</dd><dt>Dodge roll</dt><dd>Space</dd>
<dt>Quick cut</dt><dd>J · left click</dd><dt>Heavy attack</dt><dd>K · right click</dd>
<dt>Hold guard</dt><dd>F</dd><dt>Drink a flask</dt><dd>E</dd>
<dt>Toggle sound</dt><dd>M</dd><dt>Pause · retry</dt><dd>Esc · R</dd><dt>Show hitboxes</dt><dd>X</dd></dl>
<p><strong>Touch</strong> Drag the view to look around. Tap the crosshair to lock on. Drag the left stick to move. Push it to the edge to sprint. Hold Guard or tap an action with your other thumb.</p>
<p><strong>Controller</strong> A to cross the mist, RB to plunge. Left stick to move, right stick to look, R3 to lock, A to roll, RB to cut, RT for heavy, LB to guard, X to heal, B to sprint and Start to pause. Use the D-pad and A in menus.</p>
<p><strong>Timing</strong> A roll protects you for its first 0.37 seconds. Roll without moving to retreat. Tap attack at the end of a roll for a quick follow-up. Stop guarding to refill stamina faster.</p>
<p><strong>Read the Warden</strong> Block sideways swings. Dodge a raised hammer or a landing. The Warden can chain swings at half health. Heavy hits fill the thin gold bar and stagger him.</p>
<p><strong>Practice</strong> You keep one point of health. Open Settings to change speed or hide hitboxes. Blue marks your body, green a safe roll, red an active strike. Practice never counts toward your record.</p><p><strong>Replay</strong> Review the last six seconds from Pause or the results screen. Space pauses the replay. The arrow keys step through each tick.</p></div>`
