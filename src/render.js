import { clamp, max, min } from './shape.js'
// Per-face normals let either winding work on torn cloth and thin gothic tracery.
const vertex = `
attribute vec3 p,col,n;
uniform vec3 eye,right,up,forward,scale;
varying vec3 P,C,N;
void main(){
 vec3 a=p-eye;float z=dot(a,forward);
 gl_Position=vec4(dot(a,right)*scale.x+z*scale.y,dot(a,up)*scale.z+z*vertical,z*1.001-.16,z);
 P=p;C=col;N=n;
}`
const frag = `
precision highp float;
varying vec3 P,C,N;
uniform vec3 eye,boss,hero,fx;
uniform float time;
uniform sampler2D grain;
float sq(vec2 v){return dot(v,v);}
float blot(vec2 v,vec2 size){return exp(-sq(v/size));}
void main(){
 vec3 v=eye-P;
 if(C.r>3.){
   vec2 q=P.xy*vec2(.014,.007)-vec2(.0,time*.004);
   float warp=texture2D(grain,q*.47+vec2(time*.001,0.)).r;
   q+=vec2(.004,.003)*warp;
   float w=0.,amp=.54;
   for(int i=0;i<5;i++){
     float layer=texture2D(grain,q).r;
     w+=amp*layer;
     q=mat2(1.64,1.05,-1.05,1.64)*q+.002*layer+vec2(.0,time*.002);
     amp*=.61;
   }
   vec2 d=(P.xy-vec2(.49,1.64))*vec2(1.,.75);
   float ring=abs(length(d)-fx.b*2.35);
   float light=smoothstep(.22,1.,w)+.28*exp(-ring*12.)*step(.01,fx.b);
   gl_FragColor=vec4(vec3(.21,.26,.33)+vec3(.85,.83,.78)*light,1.);
   return;
 }
 float dist=length(v);
 if(fx.b<0. && dist<length(eye-hero)-1.04 && mod(gl_FragCoord.x+gl_FragCoord.y*2.,5.)>1.) discard;
 v/=dist;
 vec3 n=N*sign(dot(v,N));
 bool glow=C.r>1.5;
 vec3 albedo=glow?C-vec3(2.,0.,0.):C;
 vec2 p=P.xz+P.yy*vec2(.55,.93);
 float grit=texture2D(grain,p*.52).r-.5;
 float rough=texture2D(grain,p*.063).r-.5;
 float cloud=texture2D(grain,p*.016).r-.5;
 float fleck=sin(P.y*125.+rough*50.)*.06;
 vec3 moon=normalize(vec3(-.6,.87,.49));
 float rim=pow(clamp(1.-dot(n,v),.0,1.),3.);
 float cool=clamp(dot(n,moon),.0,1.);
 float warm=max(0.,dot(n,normalize(vec3(.86,.64,-.42))));
 float hemi=n.y*.5+.5;
 float radial=length(P.xz);
 float fire=pow(max(0.,1.-abs(radial-13.6)*.18),3.)*(.92+.08*sin(time*6.+P.x*1.5));
 float spec=pow(max(0.,dot(n,normalize(moon+v))),18.);
 float metal=smoothstep(.15,.43,albedo.r);
 vec3 light=vec3(.22,.235,.31)+vec3(.24,.27,.32)*hemi
  +vec3(.66,.8,1.)*cool+vec3(.72,.46,.22)*warm;
 vec3 gold=vec3(1.,.51,.165);
 vec3 lit=albedo*light;
 lit*=max(.25,1.+grit*.39+rough*.36+cloud*.31+fleck);
 lit+=vec3(.73,.86,1.)*spec*(.06+.35*metal)*(.87+grit*.83);
 lit+=albedo*gold*fire*3.1;
 vec2 b=P.xz-boss.xz;
 vec2 h=P.xz-hero.xz;
 if(P.y<.18){
   float wet=clamp(.27+cloud*.62+rough*.43+grit*.23,.0,1.);
   float bounce=pow(max(0.,1.-abs(v.x+rough*.12)),6.);
   lit*=.73;
   lit+=wet*(vec3(.12,.2,.26)*(.55+grit)+gold*(.17+.28*cloud)*bounce);
   float shadow=.73*blot(b,vec2(1.95,1.42))+.49*blot(b-vec2(1.29,-1.34),vec2(2.42,1.68));
   shadow*=1./(1.+boss.y*.52);
   shadow+=.72*blot(h,vec2(.58,.46))+.55*blot(h-vec2(.51,-.72),vec2(.72,.93));
   lit*=1.-min(.87,shadow);
 }else{
   float edge=rim*(.25+.75*max(cool,warm));
   lit+=mix(vec3(.33,.56,.78),gold,clamp(n.x*.85+.44,0.,1.))*edge*(.23+metal*.52);
   lit*=.7+.3*smoothstep(.0,1.,P.y);
 }
 lit+=gold*fx.r*.86/(1.+sq(b)+.55*(P.y-2.)*(P.y-2.)) + vec3(1.,.39,.21)*fx.g*.29/(.43+sq(h)+.77*(P.y-1.)*(P.y-1.));
 if(glow)lit=albedo*1.22;
 float fog=smoothstep(7.,42.,dist)*.81;
 fog+=.18*exp(-abs(P.y-.35))*(.5+cloud)*smoothstep(3.,11.,dist);
 vec3 sky=mix(vec3(.22,.285,.32),vec3(.43,.50,.53),smoothstep(2.,18.,P.y));
 lit=mix(lit,sky,clamp(fog,0.,.89)*(glow?.4:1.));
 gl_FragColor=vec4(max(vec3(.0),lit*1.075-.026),1.);
}`

function gpu(gl, stone, gate) {
  const program = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, 'uniform float vertical;' + vertex],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const attr = ['p', 'col', 'n'].map((k) => gl.getAttribLocation(program, k))
  for (let i of attr) gl.enableVertexAttribArray(i)
  const loc = Object.fromEntries(
    'eye right up forward scale vertical boss hero fx time'
      .split(' ')
      .map((k) => [k, gl.getUniformLocation(program, k)]),
  )
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  let seed = 327
  const noise = Uint8Array.from(
    { length: 256 * 256 },
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24,
  )
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const doorway = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, doorway)
  gl.bufferData(gl.ARRAY_BUFFER, gate, gl.STATIC_DRAW)
  const fixed = gl.createBuffer(),
    stream = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, fixed)
  gl.bufferData(gl.ARRAY_BUFFER, stone, gl.STATIC_DRAW)
  function send(buf, arr) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    if (buf === stream) gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STREAM_DRAW)
    attr.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12))
    gl.drawArrays(gl.TRIANGLES, 0, arr.length / 9)
  }
  return ({ pos, r, u, d, w, h, cx, cy, f, time, obstructed }, b, p, move) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform3fv(loc.eye, pos)
    gl.uniform3fv(loc.right, r)
    gl.uniform3fv(loc.up, u)
    gl.uniform3fv(loc.forward, d)
    gl.uniform3f(loc.scale, (2 * f) / w, (2 * cx) / w - 1, (2 * f) / h)
    gl.uniform1f(loc.vertical, 1 - (2 * cy) / h)
    gl.uniform3f(loc.boss, b.x, b.lift, b.z)
    gl.uniform3f(loc.hero, p.x, 1.22, p.z)
    gl.uniform3f(loc.fx, b.flash + (b.rage ? 0.11 : 0), p.flash, obstructed ? -1 : p.gate || 0)
    gl.uniform1f(loc.time, time)
    if (p.gate != null) send(doorway, gate)
    else send(fixed, stone)
    send(stream, move)
  }
}

// Scanline depth buffer for devices without WebGL.
function software(canvas, stone, gate) {
  const ctx = canvas.getContext('2d')
  let image, pixels, depth
  return ({ pos, r, u, d, w, h, cx, cy, f, time }, boss, hero, move) => {
    const W = canvas.width,
      H = canvas.height,
      rx = W / w,
      ry = H / h
    if (!image || image.width !== W || image.height !== H) {
      image = ctx.createImageData(W, H)
      pixels = new Uint32Array(image.data.buffer)
      depth = new Float32Array(W * H)
    }
    depth.fill(0)
    pixels.fill(0)
    const X = [],
      Y = [],
      Z = []
    function face(i, j, k, c) {
      let a = i,
        b = j,
        q = k
      if (Y[a] > Y[b]) [a, b] = [b, a]
      if (Y[b] > Y[q]) [b, q] = [q, b]
      if (Y[a] > Y[b]) [a, b] = [b, a]
      const start = max(0, Math.ceil(Y[a])),
        end = min(H, Math.ceil(Y[q]))
      if (start >= end) return
      const dy = Y[q] - Y[a],
        dx = (X[q] - X[a]) / dy,
        dz = (Z[q] - Z[a]) / dy
      const across = X[b] - X[a] - (Y[b] - Y[a]) * dx
      if (!across) return
      const grad = (Z[b] - Z[a] - (Y[b] - Y[a]) * dz) / across
      const top = (X[b] - X[a]) / (Y[b] - Y[a]),
        bot = (X[q] - X[b]) / (Y[q] - Y[b])
      for (let y = start; y < end; y++) {
        const l = X[a] + (y - Y[a]) * dx,
          R = y < Y[b] ? X[a] + (y - Y[a]) * top : X[b] + (y - Y[b]) * bot
        let x = max(0, Math.ceil(min(l, R))),
          stop = min(W, Math.ceil(max(l, R)))
        let z = Z[a] + (y - Y[a]) * dz + (x - l) * grad
        for (let i = y * W + x; x < stop; x++, i++, z += grad)
          if (z > depth[i]) {
            depth[i] = z
            if (!c) {
              const value =
                174 +
                42 * Math.sin(x * 0.042 + Math.cos(y * 0.037 + time * 3)) +
                24 * Math.sin(x * 0.23 + y * 0.052 + time * 4)
              pixels[i] = 0xff000000 | (Math.floor(value) * 65793)
            } else pixels[i] = c
          }
      }
    }
    for (const v of [hero.gate == null ? stone : gate, move])
      for (let i = 0; i < v.length; i += 27) {
        let count = 0
        for (let j = 0; j < 3; j++) {
          const a = i + j * 9,
            x = v[a] - pos[0],
            y = v[a + 1] - pos[1],
            z = v[a + 2] - pos[2]
          X[j] = x * r[0] + y * r[1] + z * r[2]
          Y[j] = x * u[0] + y * u[1] + z * u[2]
          Z[j] = x * d[0] + y * d[1] + z * d[2]
          if (Z[j] > 0.09) count++
        }
        if (!count) continue
        const fog = clamp(((Z[0] + Z[1] + Z[2]) / 3 - 6) / 43, 0, 0.8)
        let first = 0,
          last = 3
        if (count < 3) {
          first = 3
          for (let j = 0; j < 3; j++) {
            let k = (j + 1) % 3
            if (Z[j] > 0.09) {
              X[last] = X[j]
              Y[last] = Y[j]
              Z[last++] = Z[j]
            }
            if (Z[j] > 0.09 !== Z[k] > 0.09) {
              let t = (0.09 - Z[j]) / (Z[k] - Z[j])
              X[last] = X[j] + t * (X[k] - X[j])
              Y[last] = Y[j] + t * (Y[k] - Y[j])
              Z[last++] = 0.09
            }
          }
        }
        let l = W,
          L = 0,
          t = H,
          T = 0
        for (let j = first; j < last; j++) {
          Z[j] = 1 / Z[j]
          X[j] = (cx + X[j] * f * Z[j]) * rx
          Y[j] = (cy - Y[j] * f * Z[j]) * ry
          l = min(l, X[j])
          L = max(L, X[j])
          t = min(t, Y[j])
          T = max(T, Y[j])
        }
        if (l >= W || L <= 0 || t >= H || T <= 0) continue
        const x = v[i],
          y = v[i + 1],
          z = v[i + 2],
          a = v[i + 6],
          b = v[i + 7],
          c = v[i + 8]
        const sign = (pos[0] - x) * a + (pos[1] - y) * b + (pos[2] - z) * c > 0 ? 1 : -1
        let light = 0.44 + 0.21 * b * sign + 0.61 * max(0, (-0.57 * a + 0.83 * b + 0.41 * c) * sign)
        if (y < 0.08) light *= 0.65 - 0.43 * max(0, 1 - ((x - boss.x) ** 2 + (z - boss.z) ** 2) / 5)
        let glow = v[i + 3] > 1.5
        if (glow) light = 1.3
        const A = light * (1 - fog),
          red = clamp((v[i + 3] - (glow ? 2 : 0)) * A + 0.25 * fog),
          green = clamp(v[i + 4] * A + 0.32 * fog),
          blue = clamp(v[i + 5] * A + 0.38 * fog)
        const color =
          v[i + 3] > 3 ? 0 : 0xff000000 | (red * 255) | ((green * 255) << 8) | ((blue * 255) << 16)
        face(first, first + 1, first + 2, color)
        if (last === 7) face(3, 5, 6, color)
      }
    ctx.putImageData(image, 0, 0)
  }
}
export function renderer(canvas, ground, gate) {
  let gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' })
  let draw
  if (gl) {
    try {
      draw = gpu(gl, ground, gate)
    } catch {
      const other = canvas.cloneNode()
      canvas.replaceWith(other)
      canvas = other
      gl = null
    }
  }
  if (!gl) draw = software(canvas, ground, gate)
  else {
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
    canvas.addEventListener('webglcontextrestored', () => (draw = gpu(gl, ground, gate)))
  }
  return { webgl: !!gl, draw: (...args) => draw(...args) }
}
