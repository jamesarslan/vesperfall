import { build, transform } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import wabt from 'wabt'
import { markers, unpack } from './src/unpack.js'

// Printable LZ77 for static data. Work backwards to find the cheapest series of
// literals and references. Taking the longest match can hide a better one.
function pack(input) {
  const digit = (n) => String.fromCharCode(35 + n + (n >= 57)) // Skip JS string escape
  const long = markers.length + 2
  const last = new Map()
  const previous = new Int32Array(input.length).fill(-1)
  for (let i = 0; i + 4 <= input.length; i++) {
    const prefix = input.slice(i, i + 4)
    previous[i] = last.get(prefix) ?? -1
    last.set(prefix, i)
  }
  const best = []
  best[input.length] = { cost: 0 }
  for (let i = input.length - 1; i >= 0; i--) {
    const c = input[i]
    const literal = markers.includes(c) ? markers[0] + c : c
    best[i] = { token: literal, size: 1, cost: literal.length + best[i + 1].cost }
    for (let j = previous[i]; j >= 0 && i - j <= 8100; j = previous[j]) {
      // References must already be fully present in the decoded string.
      const limit = Math.min(input.length - i, i - j, long + 89)
      for (let n = 4; n <= limit; n++) {
        if (input[i + n - 1] !== input[j + n - 1]) break
        const cost = best[i + n].cost + (n < long ? 3 : 4)
        if (cost >= best[i].cost) continue
        const distance = i - j - 1
        const pair = digit(Math.floor(distance / 90)) + digit(distance % 90)
        const token = n < long ? markers[n - 2] + pair : markers[1] + pair + digit(n - long)
        best[i] = { token, size: n, cost }
      }
    }
  }
  let result = ''
  for (let i = 0; i < input.length; i += best[i].size) result += best[i].token
  if (unpack(result) !== input) throw Error('Asset round trip failed')
  return JSON.stringify(result)
}

const wasm = (await wabt()).parseWat('duel.wat', await readFile('src/duel.wat', 'utf8'))
wasm.validate()
const { buffer } = wasm.toBinary({ write_debug_names: false })
wasm.destroy()
const css = await transform(await readFile('src/style.css', 'utf8'), {
  loader: 'css',
  minify: true,
  target: 'safari14',
})
// Only replace named, unescaped template literals without interpolation.
// The game logic stays ordinary bundled JavaScript. No runtime code generation.
const assets = {
  name: 'static-assets',
  setup(ctx) {
    ctx.onLoad({ filter: /[\\/]src[\\/](main|render|ui)\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8')
      if (path.endsWith('main.js')) {
        const duel = pack(Buffer.from(buffer).toString('base64'))
        return { contents: `const DUEL = unpack(${duel})\n${source}` }
      }
      const contents = source.replace(
        /\bconst (vertex|frag|help)\s*=\s*`([^`\\$]*)`/g,
        (_, name, text) => `const ${name} = unpack(${pack(text.replace(/\r\n?/g, '\n'))})`,
      )
      return { contents: "import { unpack } from './unpack.js'\n" + contents }
    })
  },
}

// Exact names of internal mesh methods, pose fields and simulation counters.
// Keep DOM, audio, Wasm, uniform and string-indexed properties out of this list.
// In particular, "rage" is also a HUD message selected by the event type.
const internal = [
  'ball',
  'rod',
  'box',
  'tri',
  'quad',
  'draw',
  'webgl',
  'obstructed',
  'capture',
  'yaw',
  'pitch',
  'arm',
  'aim',
  'tilt',
  'offset',
  'view',
  'walk',
  'lift',
  'hand',
  'tip',
  'grip',
  'head',
  'practice',
  'phase',
  'stage',
  'move',
  'gate',
  'spent',
  'recover',
  'ticks',
  'live',
  'fall',
  'plunge',
  'hits',
  'evades',
  'events',
  'damage',
  'hitstop',
  'blocks',
  'drinks',
  'death',
  'flash',
  'life',
  'owner',
  'power',
]
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2019',
  legalComments: 'none',
  charset: 'utf8',
  mangleProps: new RegExp(`^(${internal.join('|')})$`),
  plugins: [assets],
  define: { STYLE: pack(css.code) },
})
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#102535">
<title>Vesperfall · The Asylum Warden</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23122539'/%3E%3Cpath fill='%23e6bd77' d='M2 5h10l4 15 4-15h10L16 30Z'/%3E%3C/svg%3E">
<style>body{background:#12141b;color:#efe5cc}</style><style id="skin"></style>
</head>
<body><div id="root"></div>
<script>${js.outputFiles[0].text}</script>
</body></html>
`
const size = Buffer.byteLength(html)
if (size > 100000) throw Error('100 kB limit exceeded: ' + size)
if (/<\/script/i.test(js.outputFiles[0].text)) throw Error('Inline script contains closing tag')
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
console.log(
  `Vesperfall: ${size} bytes, ${gzipSync(html, { level: 9 }).length} gzip. Combat core: ${buffer.length} bytes.`,
)
