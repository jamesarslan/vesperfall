# Vesperfall

**[Play the duel](https://jamesarslan.com/fun/vesperfall/)** · [Download Vesperfall.html](https://github.com/jamesarslan/vesperfall/releases/latest/download/Vesperfall.html) · [MITNC-1.0 license](LICENSE)

One knight, one ruined abbey and one very large problem. The Asylum Warden stands between you and the rose window. Everything you need to fight him fits in a **90,367-byte HTML file**.

[![A knight in a red cloak faces the horned Asylum Warden beneath a glowing rose window](docs/preview.webp)](https://jamesarslan.com/fun/vesperfall/)

| Cross the mist | Above the Warden |
| --- | --- |
| ![The knight reaches into an animated curtain of fog](docs/mist.webp) | ![The knight stands on the upper gallery looking down into the nave](docs/ledge.webp) |

## Your first duel

Press **Enter** to start and again to cross the mist. On the ledge, tap **J** to open with a plunging strike. You can also walk off with **W** and decide whether to strike in midair. The sword can deal 208 damage on the way down. Choose **Skip entrance** during the crossing to start on the floor. Restarts and practice start on the floor too.

**Free look** starts behind the knight. Look around with the mouse or arrows. Walk in the direction you want to attack. Press **Q** with the Warden in view to lock on. The ring marks his chest. While locked you face him, strafe and roll in four directions. Unlock to roll in any direction or run past him. When facing away from the target, Q brings the camera behind you.

Close the distance and watch the Warden’s hands. Roll as the first swing comes across. Tap a quick attack near the end of your roll to follow up. Leave enough stamina to get out again.

- Hold guard against sideways swings. An overhead crush or a landing breaks through your defense. At half health the Warden can chain swings.
- Heavy attacks build stagger. When the thin gold bar fills, the Warden is vulnerable for a moment. A hit from behind does extra damage.
- You have three flasks. A drink restores 52 health if you finish the sip. An interruption before that point preserves the flask.
- **Practice** starts at 65% speed with visible hitboxes and a minimum of one health. Change speed or hide hitboxes in Settings. Practice runs are excluded from records.
- Choose **Review** while paused or after the fight. Play the last six seconds at half speed or step through them one simulation tick at a time. Blue marks your body, green shows a protected roll, amber shows the Warden and red marks an active attack.

## Controls

| Action | Keyboard or mouse | Standard controller |
| --- | --- | --- |
| Start / practice | Enter / P | A / X |
| Cross the mist / skip | Enter or on-screen button | A |
| Plunging attack | J or click | RB |
| Move | WASD | Left stick |
| Look | Mouse or arrow keys | Right stick |
| Lock on / release / recenter | Q, O or middle click | R3 |
| Capture mouse for continuous turns | C or attack click | — |
| Mute all / restore | M | Settings |
| Sprint | Hold Shift | Hold B |
| Roll | Space | A |
| Quick attack | J or left click | RB |
| Heavy attack | K or right click | RT |
| Guard | Hold F | Hold LB |
| Drink | E | X |
| Show hitboxes | X | Settings |
| Pause | Escape or P | Start |
| Restart | R | Pause menu |
| Replay, play or pause | Space | A |
| Replay, single tick | ← / → | D-pad left / right |

In menus, use the D-pad to focus a button and A to activate it. B closes the panel. On the title screen, Y opens settings.

On a touchscreen, use the left stick for movement and the right buttons for actions. Push the stick to its edge to sprint. Drag the open view to look around. Tap the crosshair next to Pause to toggle target lock. Roll without moving to retreat. You can move and attack together without pinching the page. If the browser restores a zoomed tab, the [viewport code](src/viewport.js) fits the fight and menus back on screen.

## Engineering notes

| Measurement | Bytes |
| --- | ---: |
| Complete offline release | 90,367 |
| Gzip at level 9 | 47,962 |
| Compiled combat module, included in the release | 1,570 |

[Handwritten WebAssembly](src/duel.wat) advances the knight at 120 Hz. It handles movement, arena bounds, action locks, health, stamina, guard breaks, poise, roll protection and segment-to-capsule contact. [JavaScript](src/combat.js) handles the opponent’s decisions, poses, attack windows and input queue. The hit test samples the same endpoints used to draw each swing. Each attack can register one contact. Hit stop freezes the combat clock.

The [abbey](src/abbey.js), [Warden](src/warden.js) and [knight](src/knight.js) are procedural meshes. WebGL draws the static geometry and articulated figures. A [software depth buffer](src/render.js) renders the same triangle data to a 2D canvas when WebGL is unavailable. The [replay](src/replay.js) holds at most 720 poses in memory. It never writes a video file or uploads your input.

### Camera and atmosphere

The [camera](src/camera.js) casts a retracting arm against the circular wall and brazier positions. Heading stays independent of that collision response. The [entrance](src/gate.js) switches between two 3D sets while mist fills the view. A shader warps multiple layers of seeded noise.

### Sound and music

**[Vigil at the West Door](src/score.js)** is an original 32-bar piece in 6/8. It enters as the mist clears. A low string pulse and a synthesized choir lead the first half. When the Warden awakens, the tempo rises, the upper strings enter and the drums play a denser rhythm.

[Web Audio](src/audio.js) generates eight boot sounds, each with a heel impact, a scuff and a brief rattle of mail. The game alternates feet as they touch down. A stereo impulse response gives the room its echo. No recordings or music files are bundled.

Press **M** to mute everything or restore your mix. **Settings** lets you toggle music and effects separately and cycle the music and footstep levels. Set footsteps to Off to silence movement without losing other effects. Pause, replay and leaving the tab fade out the mix. Some browsers require a click or keypress for audio when using a controller.

### Packing the game

A [small decoder](src/unpack.js) expands repeated fragments of CSS, shaders, help text and encoded WebAssembly before the menu opens. The build verifies an exact round trip. JavaScript runs directly, without dynamic code evaluation.

The build checks the raw file against a 100,000-byte budget. The portfolio version includes additional search metadata under the same limit. The README artwork is separate from the playable file.

### Design references

Vesperfall is an independent, single-encounter interpretation inspired by *Dark Souls*. The Asylum Warden is a new procedural interpretation of a supplied visual reference. The arena, animations, balance and action timings were built for this game. No original game files are included.

- The [fog and ledge sequence](https://www.youtube.com/watch?v=TIsyXRrWgkM&t=5s) and [melee gameplay](https://www.youtube.com/watch?v=oTkyVTn4yDs&t=31s) informed camera placement and pacing. All geometry, motion and sound in the build are generated locally.
- The [PC manual](https://cdn.cloudflare.steamstatic.com/steam/apps/211420/manuals/DarkSouls_PC_Manual_Online_GB.pdf#page=4) and [community camera guide](https://steamcommunity.com/sharedfiles/filedetails/?id=607353362) informed the targeting controls.
- The [Asylum Demon encounter notes](https://darksouls.wikidot.com/asylum-demon) informed the contrast between blockable sweeps, overhead attacks and landings. The [controls guide](https://darksouls.wikidot.com/controls) inspired the quick follow-up after rolling.
- The [stamina reference](https://darksouls.wikidot.com/stamina) informed the resting recovery rate of 45 units per second. Vesperfall uses its own action costs and guard recovery.
- Community sources give different roll timings. Compare the [rolling guide](https://darksouls.fandom.com/wiki/Rolling) and the [frame analysis on page six](https://tom-baas.nl/wp-content/uploads/2024/01/Game_Research_DS1.pdf#page=6). Vesperfall uses one roll with 44 protected ticks and 36 recovery ticks, about 367 ms and 300 ms respectively.
- The [Souls Modding reference for attack parameters](https://soulsmodding.wikidot.com/param:atkparam) describes how pairs of points and a radius define hit volumes. Vesperfall uses its own geometry and collision code.

## Run or self-host

Open the release HTML directly in a modern browser with JavaScript and WebAssembly enabled. No account or network is required. Browser storage, when available, keeps preferences and personal records. Local file execution and controller support vary by browser.

To build from source, use Node.js 24 and npm.

```sh
npm ci
npm test
npm run build
npm start
```

Open [the local preview](http://127.0.0.1:8322/) or serve `dist/index.html` on a static host. WABT and esbuild are the only build dependencies. The game has no runtime dependencies.

The tests cover hit volumes, action timing, interrupted healing, guard breaks, a complete win and loss, practice, mesh integrity, ledge drops, camera clearance, targeting, replay history, footstep envelopes and music scheduling.

Made by [James Arslan](https://jamesarslan.com/).
