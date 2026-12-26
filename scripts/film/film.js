// Animasiyalı film — brauzerdə kadr çəkən hissə (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// CANLI VARLIQ YOXDUR: qoşunlar yalnız işıq nöqtələridir. Relyef realdır (AWS Terrain Tiles), hündürlük şişirdilib.
// Bütün yazılar film.json-dan gəlir (saytın öz məlumatı); burada mətn yoxdur.
/* global document, window, OffscreenCanvas, createImageBitmap */
import * as THREE from 'three'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, V = H > W
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25
const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))

// ── Relyef ──
const merc = (lat, lon, z) => { const n = 256 * 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n] }
async function dem({ z, x0, y0, nx, ny }) {
  const c = new OffscreenCanvas(nx * 256, ny * 256), x = c.getContext('2d', { willReadFrequently: true })
  await Promise.all(Array.from({ length: nx * ny }, async (_, i) => {
    const tx = i % nx, ty = (i / nx) | 0
    x.drawImage(await createImageBitmap(await (await fetch(`/tiles/${z}-${x0 + tx}-${y0 + ty}.png`)).blob(), { colorSpaceConversion: 'none' }), tx * 256, ty * 256)
  }))
  const d = x.getImageData(0, 0, c.width, c.height).data, h = new Float32Array(c.width * c.height)
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768
  return { h, w: c.width, hh: c.height, z, x0, y0 }
}
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ss(0, 1, x - i), b = ss(0, 1, y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b) }
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3) * 0.22
function terrain(D, { size, exag, seg, sea = false, tint, rough }) {
  const depth = size * D.hh / D.w, mpp = 156543 * Math.cos(23.5 * Math.PI / 180) / 2 ** D.z
  const k = size / D.w / mpp * exag
  const at = (px, py) => {
    const x = clamp(px, 0, D.w - 1.001), y = clamp(py, 0, D.hh - 1.001), i = x | 0, j = y | 0, u = x - i, v = y - j, r = D.w
    return lerp(lerp(D.h[j * r + i], D.h[j * r + i + 1], u), lerp(D.h[(j + 1) * r + i], D.h[(j + 1) * r + i + 1], u), v)
  }
  const sz = Math.round(seg * D.hh / D.w), geo = new THREE.PlaneGeometry(size, depth, seg, sz); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color()
  const ramp = tint.map(([m, x]) => [m, new THREE.Color(x)])
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Z = p.getZ(i), m = at((X / size + 0.5) * D.w, (Z / depth + 0.5) * D.hh), land = m > 5
    p.setY(i, (sea && !land ? -6 : m) * k + (sea && !land ? 0 : (fbm(X * rough[0], Z * rough[0]) - 0.5) * rough[1]))
    let a = 0; while (a < ramp.length - 2 && m > ramp[a + 1][0]) a++
    c.copy(ramp[a][1]).lerp(ramp[a + 1][1], clamp((m - ramp[a][0]) / (ramp[a + 1][0] - ramp[a][0])))
    if (sea && !land) c.set('#0d4a5a')
    if (!sea || land) c.offsetHSL(0, 0, (fbm(X * rough[0] * 1.7 + 9, Z * rough[0] * 1.7) - 0.5) * 0.13 + (rnd() - 0.5) * 0.02); col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }))
  mesh.receiveShadow = mesh.castShadow = true
  const pos = (lat, lon, up = 0) => { const [x, y] = merc(lat, lon, D.z), px = x - D.x0 * 256, py = y - D.y0 * 256; return new THREE.Vector3((px / D.w - 0.5) * size, Math.max(0, at(px, py)) * k + up, (py / D.hh - 0.5) * depth) }
  const ground = (x, z) => Math.max(0, at((x / size + 0.5) * D.w, (z / depth + 0.5) * D.hh)) * k
  return { mesh, pos, ground }
}

const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dawn: { value: 0 }, sun: { value: new THREE.Vector3(1, 0.1, 0) }, tt: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float dawn,tt;uniform vec3 sun;float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 ng=mix(vec3(.05,.10,.20),vec3(.006,.016,.05),pow(h,.5));vec3 dy=mix(vec3(1.25,.60,.24),vec3(.10,.30,.62),pow(h,.36));
  vec3 c=mix(ng,dy,dawn);float s=max(dot(n,normalize(sun)),0.);c+=vec3(1.,.62,.28)*(pow(s,9.)*.38+pow(s,900.)*4.)*dawn;
  vec3 q=n*170.;vec3 id=floor(q);float r=hs(id);float st=step(.9965,r)*smoothstep(.45,.0,length(fract(q)-.5));c+=st*(.7+.3*sin(tt*3.+r*900.))*pow(1.-dawn,3.)*vec3(1.,.95,.85)*1.6;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })
function stage(R) {
  const s = new THREE.Scene(); s.fog = new THREE.FogExp2(0x000000, R)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), skyMat()); s.add(sky)
  const hemi = new THREE.HemisphereLight(0x9fc4e8, 0x6b4a2c, 0.5); s.add(hemi)
  const sun = new THREE.DirectionalLight(0xffc88a, 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); s.add(sun, sun.target)
  const light = (dawn, dir, t) => {
    sky.material.uniforms.dawn.value = dawn; sky.material.uniforms.tt.value = t; sky.material.uniforms.sun.value.copy(dir)
    sun.position.copy(dir).multiplyScalar(70); sun.intensity = lerp(1.5, 4.2, dawn); sun.color.set(0x8fb0e0).lerp(new THREE.Color(0xffd9ad), dawn)
    hemi.intensity = lerp(0.8, 1.5, dawn); s.fog.color.set(0x0a1626).lerp(new THREE.Color(0xe0a068), dawn)
  }
  return { s, sky, light }
}

const glowTex = (() => { const c = new OffscreenCanvas(128, 128), x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.5, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t })()
const sprite = (color, size) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); m.scale.setScalar(size); return m }

// ── 1: Hicaz ──
const D1 = await dem(F.dem.wide), A = stage(0.012)
const T1 = terrain(D1, { size: 60, exag: 5.5, seg: 1500, sea: true, rough: [3.2, 0.1], tint: [[0, '#b99263'], [300, '#a87c4e'], [800, '#8a6241'], [1400, '#6d4c37'], [2200, '#59443a'], [3000, '#8b7a6b']] })
A.s.add(T1.mesh)
const pl = Object.fromEntries(F.places.map((p) => [p.id, { ...p, v: T1.pos(p.at[0], p.at[1], 0.12) }]))
function road(a, b, bend, color) {
  const pts = Array.from({ length: 90 }, (_, i) => { const t = i / 89, x = lerp(a.x, b.x, t) + Math.sin(t * Math.PI) * bend + Math.sin(t * 17) * 0.12 * Math.sin(t * Math.PI), z = lerp(a.z, b.z, t); let y = 0; for (let j = -3; j <= 3; j++) y += T1.ground(x, z + j * 0.12) / 7; return new THREE.Vector3(x, Math.max(y, T1.ground(x, z)) + 0.08, z) })
  const c = new THREE.CatmullRomCurve3(pts), geos = [0.014, 0.055].map((r) => new THREE.TubeGeometry(c, 500, r, 8))
  const mat = new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }), [m, far] = geos.map((x) => new THREE.Mesh(x, mat)), head = sprite(color, 0.9)
  A.s.add(m, far, head)
  return { c, set: (k, high) => { geos.forEach((x) => x.setDrawRange(0, Math.floor(500 * clamp(k)) * 8 * 6)); head.position.copy(c.getPointAt(clamp(k, 0.0001, 1))); head.scale.setScalar(high ? 1.7 : 0.8); const on = k > 0.001; head.visible = on && k < 0.995; m.visible = on && !high; far.visible = on && high } }
}
const r1 = road(pl.madinah.v, pl.badr.v, -0.5, 0xffd98a), r2 = road(pl.makkah.v, pl.badr.v, -1.3, 0xe08f6a)
const beams = Object.fromEntries(Object.values(pl).map((p) => { const b = sprite(p.id === 'makkah' ? 0xffb48a : 0xffe3a0, 1.8); b.position.copy(p.v); A.s.add(b); return [p.id, b] }))

// ── 2: Bədr düzü ──
const D2 = await dem(F.dem.near), B = stage(0.014)
const T2 = terrain(D2, { size: 60, exag: 2.6, seg: 900, rough: [1.6, 0.22], tint: [[0, '#b58d5e'], [120, '#c19a69'], [240, '#94694a'], [600, '#634634'], [1200, '#57453c']] })
B.s.add(T2.mesh)
const C = T2.pos(F.dem.center[0], F.dem.center[1])
function host(n, color, cx, cz, sx, sz, size) {
  const p = new Float32Array(n * 3), home = []
  for (let i = 0; i < n; i++) home.push([cx + (rnd() - 0.5) * sx + (rnd() - 0.5) * sx * 0.2, cz + (rnd() - 0.5) * sz, rnd() * 6.28])
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3))
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; B.s.add(m)
  return { m, set: (dx, k, t, bright = 1) => { home.forEach(([x, z, f], i) => { const X = C.x + x + dx, Z = C.z + z; p.set([X, T2.ground(X, Z) + 0.16 + Math.sin(t * 2 + f) * 0.015, Z], i * 3) }); geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, Math.floor(n * clamp(k))); m.material.opacity = bright } }
}
const L = host(F.hosts[0], 0xffd77e, V ? -2.9 : -5.2, V ? 1 : 0, 2, V ? 6 : 6.5, 0.4), Q = host(F.hosts[1], 0xe0603c, V ? 3.1 : 6.2, V ? -0.5 : 0, V ? 3 : 5, V ? 13 : 12, 0.34)
const flare = sprite(0xffe6b0, 1); B.s.add(flare)
const dust = (() => { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([C.x + (rnd() - 0.5) * 34, C.y + rnd() * 7, C.z + (rnd() - 0.5) * 34], i * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color: 0xffd9a0, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); B.s.add(m); return m })()

// ── Kamera ──
const cam = new THREE.PerspectiveCamera(V ? 52 : 38, W / H, 0.05, 900)
const keys = (ks, t) => { let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], k = ss(a[0], b[0], t); return [a[1].clone().lerp(b[1], k), a[2].clone().lerp(b[2], k)] }
const at = (v, x, y, z) => v.clone().add(new THREE.Vector3(x, y, z))
const M = pl.madinah.v, Bd = pl.badr.v, K = pl.makkah.v, S = F.time
const mid = K.clone().add(M).multiplyScalar(0.5)
const wide = [[0, at(M, 7, 4.4, -7.5), at(M, 0, 0.6, 0)], [S.fly, at(M, 4.2, 2.6, -4.2), at(M, -1, 0.3, 1)], [S.arrive, at(Bd, 2.6, 2.1, -3.2), at(Bd, 0, 0.2, 0)], [S.rise, at(mid, V ? 3 : 2, V ? 27 : 43, V ? 15 : 12), at(mid, -0.5, 0, V ? 0.5 : 0)], [S.near, at(Bd, 0.6, 5, 5), at(Bd, 0, 0, 0)]]
const near = [[S.near, at(C, V ? -9 : -13, 12, 20), at(C, V ? -0.5 : -2, 0, 0)], [S.meet, at(C, -2, V ? 15 : 8.5, V ? 19 : 17), at(C, V ? 0.1 : 0.5, 0, V ? -1 : 0)], [S.verse, at(C, 1, V ? 9.5 : 6, V ? 17 : 15), at(C, 0, 1.4, 0)], [S.end, at(C, 3, 5, 15), at(C, 1, 6.5, -6)], [S.total, at(C, 4, 4.6, 14), at(C, 2, 8, -8)]]

// ── Yazı ──
const wrap = (words, font, max) => { g.font = font; const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
function para(text, { y, size, font, color = '#fff', k = 1, op = 1, rtl = false, max = W * 0.84, lh = 1.32, anchor = 'mid' }) {
  if (op <= 0) return 0
  const f = `${size}px ${font}`, words = text.split(' '), lines = wrap(words, f, max); let n = 0, yy = anchor === 'top' ? y + size * lh / 2 : anchor === 'bot' ? y - (lines.length - 0.5) * size * lh : y - (lines.length - 1) * size * lh / 2
  g.save(); g.font = f; g.textBaseline = 'middle'; g.fillStyle = color; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = size * 0.45; g.direction = rtl ? 'rtl' : 'ltr'
  for (const l of lines) {
    const s = l.join(' '), w = g.measureText(s).width
    if (rtl) { g.textAlign = 'center'; g.globalAlpha = op * ss(0, 1, k * lines.length - lines.indexOf(l)); g.fillText(s, W / 2, yy) } else {
      g.textAlign = 'left'; let x = W / 2 - w / 2
      for (const wd of l) { const a = ss(0, 1, k * (words.length + 3) - n); g.globalAlpha = op * a; g.fillText(wd, x, yy + (1 - a) * size * 0.35); x += g.measureText(wd + ' ').width; n++ }
    }
    yy += size * lh
  }
  g.restore(); return lines.length * size * lh
}
function label(v, text, op, color = '#ffe9bd') {
  if (op <= 0) return
  const p = v.clone().project(cam); if (p.z > 1) return
  const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, s = u * 40; g.save(); g.globalAlpha = op; g.strokeStyle = color; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(x, y - 10 * u); g.lineTo(x, y - 74 * u); g.stroke()
  g.font = `${s}px MS`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 16 * u; g.fillText(text, x, y - 90 * u); g.restore()
}
const u = Math.min(W, H) / 1080
const win = (t, a, b, f = 0.5) => ss(a, a + f, t) * (1 - ss(b - f, b, t))
const shade = (y0, y1, a) => { const r = g.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, 'rgba(4,10,16,0)'); r.addColorStop(1, `rgba(4,10,16,${a})`); g.fillStyle = r; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)) }

window.draw = (t, q = 0.94) => {
  const isNear = t >= S.near, dawn = isNear ? lerp(0.35, 1, ss(S.near, S.meet + 4, t)) * (1 - ss(S.verse - 1.2, S.verse + 3, t)) : ss(1.5, S.arrive, t) * 0.92
  const dir = new THREE.Vector3(isNear ? -0.95 : 0.9, lerp(0.3, 0.5, dawn), isNear ? -0.5 : 0.75).normalize()
  const st = isNear ? B : A; st.light(dawn, dir, t)
  const [p, l] = keys(isNear ? near : wide, t)
  if (!isNear) p.y = Math.max(p.y, T1.ground(p.x, p.z) + 0.9)
  cam.position.copy(p).add(new THREE.Vector3(Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.9) * 0.03, 0)); cam.lookAt(l); cam.updateMatrixWorld(); st.sky.position.copy(p)
  if (!isNear) { const high = p.y > 7; r1.set(ss(S.fly - 0.5, S.arrive - 0.3, t), high); r2.set(ss(S.arrive + 0.5, S.rise - 1.2, t), high); for (const k in beams) beams[k].scale.setScalar(ss(S.fly - 1, S.fly, t) * (high ? 1.7 : 0.5) + 0.08 * Math.sin(t * 3 + beams[k].position.x) * ss(S.fly - 1, S.fly, t) + 0.001) } else {
    const come = ss(S.near, S.meet + 3, t), vic = ss(S.verse, S.verse + 5, t)
    L.set((V ? -1.2 : -3) * (1 - come) + vic * 1.2, ss(S.near + 0.4, S.near + 2.6, t) * 1.01, t, 0.95); Q.set((V ? 1.6 : 4.5) * (1 - come) + vic * 6, ss(S.meet - 0.6, S.meet + 2.2, t) * 1.01, t, 0.85 * (1 - vic * 0.92))
    flare.position.set(C.x - 4, C.y + 1, C.z); flare.scale.setScalar(4 + vic * 14); flare.material.opacity = vic * 0.32
    dust.position.x = Math.sin(t * 0.1) * 1.5; dust.position.y = Math.sin(t * 0.2) * 0.2
  }
  renderer.render(st.s, cam); g.globalAlpha = 1; g.drawImage(renderer.domElement, 0, 0)
  shade(H * 0.55, H, 0.6); shade(H * 0.2, 0, 0.4)
  const low = H * (V ? 0.8 : 0.93), cs = u * (V ? 56 : 50)
  // başlıq
  const to = win(t, 0, S.fly, 0.7) + (t < 0.7 ? 1 - ss(0, 0.7, t) : 0)
  para(F.titleAr, { y: H * (V ? 0.3 : 0.32), size: u * 170, font: 'AB', color: '#ffdf9e', op: to, rtl: true })
  para(F.title, { y: H * (V ? 0.42 : 0.55), size: u * 92, font: 'MS', op: to, k: 1 })
  para(F.sub, { y: H * (V ? 0.48 : 0.67), size: u * 42, font: 'MI', color: '#e9d9b8', op: to, k: 1 })
  if (!isNear) for (const p of Object.values(pl)) label(p.v, p.name, p.id === 'madinah' ? win(t, S.fly, S.near - 0.4) : p.id === 'badr' ? win(t, S.arrive - 2.5, S.near - 0.4) : win(t, S.arrive + 1, S.near - 0.4))
  if (!isNear) para(F.note, { y: H * (V ? 0.955 : 0.975), size: u * 24, font: 'MI', color: '#d8cdb8', op: win(t, S.fly, S.near) * 0.8, k: 1 })
  if (isNear) { label(at(C, V ? -2.7 : -6, 1, -3.4).setY(T2.ground(C.x - (V ? 2.7 : 6), C.z - 3.4) + 0.3), F.hostNames[0], win(t, S.near + 1.6, S.verse), '#ffd77e'); label(at(C, V ? 2.7 : 6.6, 1, -7).setY(T2.ground(C.x + (V ? 2.7 : 6.6), C.z - 7) + 0.3), F.hostNames[1], win(t, S.meet + 1, S.verse), '#ff9d7a') }
  for (const c of F.captions) para(c.text, { y: low, size: cs, font: 'MS', op: win(t, c.from, c.to, 0.35), k: clamp((t - c.from) / Math.min(2.2, (c.to - c.from) * 0.55)), anchor: 'bot' })
  // ayə
  const vo = win(t, S.verse, S.end, 0.6)
  if (vo > 0) {
    g.fillStyle = `rgba(3,14,22,${0.34 * vo})`; g.fillRect(0, 0, W, H); const ak = clamp((t - S.verse - 0.3) / (F.verse.sec * 0.8))
    para(F.verse.ar, { y: H * (V ? 0.36 : 0.36), size: u * (V ? 84 : 80), font: 'AQ', color: '#ffe3a6', op: vo, rtl: true, k: ak * 1.6, lh: 1.95 })
    para(F.verse.tr, { y: H * (V ? 0.62 : 0.68), size: u * 46, font: 'MI', op: vo, k: clamp((t - S.verse - 1) / (F.verse.sec * 0.7)) })
    para(F.verse.ref, { y: H * (V ? 0.75 : 0.85), size: u * 34, font: 'MS', color: '#ffd98a', op: vo * ss(S.verse + 2, S.verse + 3, t), k: 1 })
  }
  // son
  const eo = ss(S.outro, S.outro + 0.8, t)
  if (eo > 0) {
    g.fillStyle = `rgba(4,14,16,${0.3 * eo})`; g.fillRect(0, 0, W, H)
    para(F.brand, { y: H * 0.42, size: u * 96, font: 'MS', color: '#ffdf9e', op: eo, k: 1 }); para(F.url, { y: H * 0.42 + 90 * u, size: u * 40, font: 'MI', op: eo, k: 1 })
    para(F.sources, { y: H * (V ? 0.62 : 0.72), size: u * 32, font: 'MI', color: '#e9d9b8', op: eo, k: 1 }); para(F.credit, { y: H * (V ? 0.7 : 0.88), size: u * 24, font: 'MI', color: '#b9b2a2', op: eo, k: 1 })
  } else para(F.brand, { y: H * 0.05, size: u * 34, font: 'MS', color: '#ffe9bd', op: 0.8 * (V ? 1 : 1 - win(t, S.arrive, S.near, 0.4)), k: 1 })
  const dip = Math.max(1 - ss(0, 0.5, t) * 1, 1 - Math.min(1, Math.abs(t - S.near) / 0.55), ss(S.total - 0.6, S.total, t))
  if (dip > 0) { g.fillStyle = `rgba(4,8,12,${t < 0.5 ? dip * 0.5 : dip})`; g.fillRect(0, 0, W, H) }
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
