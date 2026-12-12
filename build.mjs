import { build, transform } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import wabt from 'wabt'
import { unpack } from './src/unpack.js'

// Greedy LZ77 for repeated CSS selectors and declarations. The output remains
// synchronous and portable to browsers without streaming decompression APIs.
function pack(css) {
  if (css.includes('~')) throw Error('Reserved CSS escape')
  const digit = (n) => String.fromCharCode(35 + n)
  let result = ''
  for (let i = 0; i < css.length;) {
    const history = css.slice(Math.max(0, i - 8100), i)
    let n = 5,
      where = -1
    while (n <= 94 && i + n <= css.length) {
      const idx = history.lastIndexOf(css.slice(i, i + n))
      if (idx === -1) break
      where = history.length - 1 - idx
      n++
    }
    if (where === -1) result += css[i++]
    else {
      result += '~' + digit(Math.floor(where / 90)) + digit(where % 90) + digit(n - 6)
      i += n - 1
    }
  }
  if (unpack(result) !== css) throw Error('CSS round trip failed')
  return JSON.stringify(result)
}

const wasm = (await wabt()).parseWat('duel.wat', await readFile('src/duel.wat', 'utf8'))
wasm.validate()
const { buffer } = wasm.toBinary({ write_debug_names: false })
const css = await transform(await readFile('src/style.css', 'utf8'), {
  loader: 'css',
  minify: true,
  target: 'safari14',
})
const js = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2019',
  legalComments: 'none',
  define: { STYLE: pack(css.code), DUEL: JSON.stringify(Buffer.from(buffer).toString('base64')) },
})
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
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
