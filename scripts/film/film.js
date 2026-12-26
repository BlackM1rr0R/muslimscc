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

const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dawn: { value: 0 }, sun: { value: new THREE.Vector3(1, 0.1, 0) }, tt: { value: 0 }, ct: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float dawn,tt,ct;uniform vec3 sun;float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return r;}
  void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 ng=mix(vec3(.05,.10,.20),vec3(.006,.016,.05),pow(h,.5));vec3 dy=mix(vec3(.80,.30,.09),vec3(.035,.13,.34),pow(h,.42));
  vec3 c=mix(ng,dy,dawn);float s=max(dot(n,normalize(sun)),0.);c+=vec3(1.,.62,.28)*(pow(s,22.)*.42+pow(s,900.)*4.)*dawn;
  vec3 q=n*170.;vec3 id=floor(q);float r=hs(id);float st=step(.9965,r)*smoothstep(.45,.0,length(fract(q)-.5));c+=st*(.7+.3*sin(tt*3.+r*900.))*pow(1.-dawn,3.)*vec3(1.,.95,.85)*1.6;
  if(n.y>.0){vec2 p=n.xz/(n.y+.12)*.9+vec2(ct,ct*.35);float cl=smoothstep(.48,.78,fb(p+fb(p*1.6+ct*.4)*.5))*smoothstep(.0,.14,n.y);vec3 lit=mix(vec3(.05,.08,.15),mix(vec3(.20,.10,.12),vec3(1.0,.46,.18),pow(s,5.)*.9+.1),dawn);c=mix(c,lit,cl*mix(.55,.85,dawn));}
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
    sky.material.uniforms.ct.value = t * 0.14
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
const T1 = terrain(D1, { size: 70, exag: 5.5, seg: 1650, sea: true, rough: [3.2, 0.1], tint: [[0, '#b99263'], [300, '#a87c4e'], [800, '#8a6241'], [1400, '#6d4c37'], [2200, '#59443a'], [3000, '#8b7a6b']] })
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
const T2 = terrain(D2, { size: 90, exag: 2.6, seg: 1200, rough: [1.6, 0.22], tint: [[0, '#b58d5e'], [120, '#c19a69'], [240, '#94694a'], [600, '#634634'], [1200, '#57453c']] })
B.s.add(T2.mesh)
const C = T2.pos(F.dem.center[0], F.dem.center[1])
{
  const N = 12000, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xb08a62, roughness: 1 }), N), o = new THREE.Object3D()
  for (let i = 0; i < N; i++) { const x = C.x + (rnd() - 0.5) * 56, z = C.z + (rnd() - 0.5) * 56, r = 0.02 + rnd() ** 5 * 0.1; o.position.set(x, T2.ground(x, z) + r * 0.3, z); o.scale.set(r * (0.7 + rnd()), r * (0.5 + rnd() * 0.6), r); o.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); o.updateMatrix(); m.setMatrixAt(i, o.matrix) }
  m.castShadow = m.receiveShadow = true; B.s.add(m)
}
const pts = (n, size, color) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; B.s.add(m); return m }
// İşıq dəstəsi: hər nöqtənin yeri yalnız t-dən asılıdır, ona görə iz = keçmiş yerlərə çəkilən xətt
function host(n, color, cx, cz, sx, sz, size, move) {
  const home = Array.from({ length: n }, () => [cx + (rnd() - 0.5) * sx * 1.2, cz + (rnd() - 0.5) * sz, rnd() * 6.28, rnd()])
  const m = pts(n, size, color), tail = new THREE.BufferGeometry(), col = new Float32Array(n * 6), c = new THREE.Color(color)
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 6)
  tail.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); tail.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const ln = new THREE.LineSegments(tail, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ln.frustumCulled = false; B.s.add(ln)
  const lamp = new THREE.PointLight(color, 1, 14, 1.6); B.s.add(lamp)
  const pos = (i, t, o, a) => { const [x, z, f, r] = home[i], [dx, spread, lift] = move(t, r, z), X = C.x + x + dx + Math.sin(z * 1.1 + t * 2.4) * 0.18, Z = C.z + z * (1 + spread) + Math.sin(t * 1.7 + f) * 0.07; a[o] = X; a[o + 1] = T2.ground(X, Z) + 0.17 + Math.abs(Math.sin(t * 6 + f)) * 0.07 + lift; a[o + 2] = Z }
  return (t, bright) => {
    const p = m.geometry.attributes.position, q = tail.attributes.position
    for (let i = 0; i < n; i++) { pos(i, t, i * 3, p.array); pos(i, t, i * 6, q.array); pos(i, t - 0.3, i * 6 + 3, q.array) }
    p.needsUpdate = q.needsUpdate = true; m.material.opacity = bright; ln.material.opacity = bright * 0.75; m.visible = ln.visible = bright > 0.01
    const X = C.x + cx + move(t, 0.5, 0)[0]; lamp.position.set(X, T2.ground(X, C.z + cz) + 1.6, C.z + cz); lamp.intensity = 8 * bright
  }
}
const S = F.time, LX = V ? -3 : -5, QX = V ? 3.3 : 6
const L = host(F.hosts[0], 0xffd77e, LX, 0, 2.2, 6, 0.27, (t, r, z) => [-5 * (1 - ss(S.plain - 0.6, S.host2, t)) * (t > S.map ? 1 : 0) + (V ? 1.6 : 3.4) * ss(S.host2, S.clash, t) + (V ? 3 : 6) * ss(S.clash, S.crit, t) * (0.7 + r * 0.6), 0.12 * ss(S.clash, S.crit, t), (0.5 + r * 7) * ss(S.up + 0.6, S.map + 2, t) * (t < S.map ? 1 : 0) + z * 0])
const Q = host(F.hosts[1], 0xff5a30, QX, 0, V ? 3.4 : 5, 13, 0.24, (t, r) => [(t > S.map ? 7 * (1 - ss(S.plain, S.clash - 0.3, t)) : 0) + 16 * ss(S.clash + 0.35, S.crit + 0.6, t) * (0.4 + r), 0.9 * ss(S.clash + 0.35, S.crit, t) * r, 0])
const ring = pts(2600, 0.26, 0xffc870), ringA = Array.from({ length: 2600 }, () => [rnd() * 6.2832, rnd() ** 2, rnd()])
const flare = sprite(0xffe6b0, 1); B.s.add(flare)
const DN = 1600, dust = pts(DN, 0.09, 0xffd9a0), dustA = Array.from({ length: DN }, () => [rnd(), rnd(), rnd(), rnd()])

// ── Kamera ──
const cam = new THREE.PerspectiveCamera(V ? 52 : 38, W / H, 0.05, 900)
const at = (v, x, y, z) => v.clone().add(new THREE.Vector3(x, y, z))
const M = pl.madinah.v, Bd = pl.badr.v, K = pl.makkah.v, mid = K.clone().add(M).multiplyScalar(0.5)
const mix3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k))
const near = (a, b, k) => { const [px, py, pz, lx, ly, lz] = mix3(a, b, k), p = at(C, px, 0, pz); p.y = Math.max(C.y + py, T2.ground(p.x, p.z) + 0.75); return [p, at(C, lx, ly, lz)] }
// Planlar: kəskin keçid, hər planda daim hərəkət. [başlanğıc, son, kamera(k, t), işıq, günəş, linza]
const FRONT = [-0.3, 0.16, -1], SIDE = [-0.95, 0.45, -0.5]
const shots = [
  [0, S.badr, (k) => near([V ? 1.5 : 3, 1.8, 25, 0, 2.4, 0], [V ? -0.4 : -1, 2.6, 11, 0, 1.6, -6], k ** 0.8), 0.75, FRONT, [66, 48]],
  [S.badr, S.few, (k) => near([V ? 7 : 12, 15, 9, 0, 0, 0], [V ? 3 : 6, 6.5, 12, -1, 0.4, 0], 1 - (1 - k) ** 2.4), 0.85, SIDE, [60, 46]],
  [S.few, S.up, (k) => { const a = lerp(2.5, 0.95, k), r = lerp(V ? 8.5 : 7.5, V ? 7 : 6, k); return near([LX + Math.cos(a) * r, 2.6, Math.sin(a) * r, LX + 1.6, 0.7, -0.4], [LX + Math.cos(a) * r, 2, Math.sin(a) * r, LX + 1.8, 0.9, -0.4], k) }, 0.7, FRONT, [52, 46]],
  [S.up, S.map, (k) => near([LX - 1, 1.7, 9, LX + 1, 1.4, 0], [0, 6, 15, 0.5, 9.5, -8], ss(0, 1, k)), (k) => lerp(0.7, 0, ss(0.05, 0.7, k)), FRONT, [54, 58]],
  [S.map, S.plain, (k) => { const top = [at(mid, V ? 3 : 7, V ? 27 : 43, V ? 15 : 12), at(mid, V ? -0.5 : 6, 0, V ? 0.5 : -0.4)], a = [at(M, 5, 2.4, -4), at(M, -1, 0.3, 1)], b = [at(Bd, 0.3, 2.2, 2.6), Bd.clone()], j = k < 0.8 ? ss(0, 0.45, k) : 1, e = ss(0.8, 1, k); return [0, 1].map((i) => a[i].clone().lerp(top[i], j).lerp(b[i], e)) }, 0.9, [0.9, 0.5, 0.75], [V ? 52 : 45, V ? 52 : 45]],
  [S.plain, S.host2, (k) => near([LX - 5.5, 1.5, V ? 7.5 : 5.5, LX - 0.5, 0.8, 0], [LX + 4, 1.9, V ? 8.5 : 6.5, LX + 1, 0.8, 0], k), 0.9, FRONT, [50, 50]],
  [S.host2, S.clash, (k) => near([QX + 7, 2, V ? 11 : 9, QX + 3, 0.8, -1], [V ? 1.5 : 1, 6.5, V ? 16 : 14, V ? 0.6 : 1, 0.6, 0], ss(0, 1, k)), 0.95, SIDE, [54, 48]],
  [S.clash, S.crit, (k) => { const a = lerp(1.95, 1.2, k), r = lerp(V ? 14 : 11, V ? 17 : 15, k); return near([Math.cos(a) * r, 4, Math.sin(a) * r, 0.6, 0.6, 0], [Math.cos(a) * r, 8.5, Math.sin(a) * r, 1.4, 0.4, 0], 1 - (1 - k) ** 2) }, 0.95, SIDE, [58, 50]],
  [S.crit, S.total + 0.1, (k) => near([V ? 2 : 4, 1.7, 17, 1, 2.4, 0], [V ? 0 : -1, 5.4, 9, 0, 7.4, -10], ss(0, 1, k * 0.95)), (k) => lerp(0.55, 1, ss(0, 0.5, k)), FRONT, [56, 60]],
]

// ── Yazı ──
const wrap = (words, font, max) => { // sətirlər bərabər: say artmayana qədər daraldılır
  let best = wrapTo(words, font, max); const n = best.length
  for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, font, m); if (l.length > n) break; best = l }
  return best
}
const wrapTo = (words, font, max) => { g.font = font; const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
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
// Ərəb ayəsi: hər söz tilavətdə oxunduğu anda yanır
function karaoke(words, times, t, { y, size, op, max }) {
  if (op <= 0) return
  const font = `${size}px AQ`, lines = wrap(words, font, max), lh = size * 2.08; let n = 0, yy = y - (lines.length - 1) * lh / 2
  g.save(); g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = 'rtl'; const sp = g.measureText(' ').width
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width); let x = W / 2 + (ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1)) / 2
    l.forEach((w, i) => {
      const [a, b] = times[n++], on = ss(a - 0.12, a + 0.1, t), cur = on * (1 - ss(b, b + 0.35, t))
      g.save(); g.translate(x - ws[i] / 2, yy); g.scale(1 + cur * 0.09, 1 + cur * 0.09); g.globalAlpha = op * lerp(0.42, 1, on); g.fillStyle = cur > 0.5 ? '#fffbe9' : on > 0.5 ? '#ffd98a' : '#fff'
      g.shadowColor = cur > 0.05 ? `rgba(255,190,70,${cur})` : 'rgba(0,0,0,.9)'; g.shadowBlur = size * (cur > 0.05 ? 0.55 : 0.3); g.fillText(w, 0, 0); if (cur > 0.05) g.fillText(w, 0, 0); g.restore(); x -= ws[i] + sp
    }); yy += lh
  }
  g.restore()
}
// Latın mətni: sözlər bir-bir sıçrayıb gəlir. items: [söz, görünmə anı, rəng]
function pop(items, t, { y, size, op = 1, max = W * 0.86, dim = null, cx = W / 2 }) {
  if (op <= 0) return
  const font = `${size}px MS`, lines = wrap(items.map((x) => x[0]), font, max); let n = 0, yy = y - (lines.length - 1) * size * 1.26 / 2
  g.save(); g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round'; const sp = g.measureText(' ').width
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width); let x = cx - (ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1)) / 2
    l.forEach((w, i) => {
      const [, a, color, end] = items[n++], k = clamp((t - a) / 0.26), z = k < 1 ? 1 + 0.35 * (1 - k) * Math.cos(k * 4) : 1
      if (k > 0) { g.save(); g.translate(x + ws[i] / 2, yy + (1 - k) * size * 0.4); g.scale(z, z); g.globalAlpha = op * Math.min(1, k * 1.6) * (dim && t > end ? lerp(1, dim, ss(end, end + 0.4, t)) : 1); g.strokeStyle = 'rgba(8,10,16,.78)'; g.lineWidth = size * 0.13; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = size * 0.3; g.strokeText(w, 0, 0); g.fillStyle = color; g.fillText(w, 0, 0); g.restore() }
      x += ws[i] + sp
    }); yy += size * 1.26
  }
  g.restore()
}
function label(v, text, op, color = '#ffe9bd') {
  if (op <= 0) return
  const p = v.clone().project(cam); if (p.z > 1) return
  const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, s = u * 40; g.save(); g.globalAlpha = op; g.strokeStyle = color; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(x, y - 10 * u); g.lineTo(x, y - 74 * u); g.stroke()
  g.font = `${s}px MS`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 16 * u; g.fillText(text, x, y - 90 * u); g.restore()
}
const u = Math.min(W, H) / 1080
const win = (t, a, b, f = 0.5) => ss(a, a + f, t) * (1 - ss(b - f, b, t))

const SUB = 4, SHUTTER = 0.5 / F.fps
const small = new OffscreenCanvas(W / 6 | 0, H / 6 | 0), sg = small.getContext('2d')
const shotAt = (t) => shots.find((x) => t < x[1]) || shots.at(-1)
function world(t, sh, first) {
  const [a, b, camera, li, sd, fov] = sh, k = clamp((t - a) / (b - a)), isNear = a !== S.map, st = isNear ? B : A
  const [p, l] = camera(k, t); if (!isNear) p.y = Math.max(p.y, T1.ground(p.x, p.z) + 0.9)
  const hit = Math.exp(-Math.max(0, t - S.clash) * 2.2) * (t >= S.clash ? 1 : 0), sk = (isNear ? 0.035 : 0) + hit * 0.22
  cam.fov = lerp(fov[0], fov[1], ss(0, 1, k)) * (V ? 1.12 : 0.86); cam.updateProjectionMatrix()
  cam.position.copy(p).add(new THREE.Vector3(Math.sin(t * 5.1) + Math.sin(t * 11.3) * 0.5, Math.sin(t * 6.3) + Math.sin(t * 13.7) * 0.5, 0).multiplyScalar(sk)); cam.lookAt(l); cam.rotateZ(Math.sin(t * 1.3) * (isNear ? 0.018 : 0)); cam.updateMatrixWorld(); st.sky.position.copy(p)
  if (first) st.light(typeof li === 'function' ? li(k) : li, new THREE.Vector3(...sd).normalize(), t)
  if (!isNear) {
    const high = p.y > 7; r1.set(ss(0.02, 0.5, k), high); r2.set(ss(0.18, 0.66, k), high)
    for (const id in beams) beams[id].scale.setScalar((high ? 1.7 : 0.6) * (1 + 0.16 * Math.sin(t * 7 + beams[id].position.x)))
  } else {
    L(t, 1); Q(t, t > S.crit ? 0 : t < S.map ? 0.9 * (1 - ss(S.up, S.up + 2, t)) : 0.9 * (1 - ss(S.clash + 0.5, S.crit - 0.4, t)))
    const rk = (t - S.clash) / 1.9; ring.visible = rk > 0 && rk < 1
    if (ring.visible) { const R = (1 - (1 - rk) ** 2) * 19, q = ring.geometry.attributes.position; ringA.forEach(([an, w, h], i) => { const X = C.x + Math.cos(an) * R * (1 - w * 0.22), Z = C.z + Math.sin(an) * R * (1 - w * 0.22); q.array.set([X, T2.ground(X, Z) + 0.15 + h * h * 1.3 * (1 - rk), Z], i * 3) }); q.needsUpdate = true; ring.material.opacity = (1 - rk) * 0.6 }
    const rise = ss(S.up, S.map, t) * (t < S.map ? 1 : 0); flare.visible = rise > 0 || hit > 0.02; flare.position.set(C.x + (rise ? LX : 0), C.y + 1.2, C.z); flare.scale.setScalar(rise ? 6 + rise * 12 : 26); flare.material.opacity = rise ? rise * 0.3 : hit * 0.4
    // küləklə axan toz: kameranın ətrafında dövr edir
    const d = dust.geometry.attributes.position, wr = (x) => x - Math.floor(x)
    dustA.forEach(([x, y, z, r], i) => { d.array.set([p.x + (wr(x + t * (0.07 + r * 0.06) - p.x / 24) - 0.5) * 24, p.y - 2.4 + wr(y + Math.sin(t * 0.8 + r * 9) * 0.04) * 6, p.z + (wr(z - p.z / 24) - 0.5) * 24], i * 3) }); d.needsUpdate = true; dust.material.opacity = 0.7
  }
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = first
  renderer.render(st.s, cam); return isNear
}
window.draw = (t, q = 0.93) => {
  const sh = shotAt(t); let isNear
  for (let i = 0; i < SUB; i++) { isNear = world(t + (i / SUB) * SHUTTER, sh, i === 0); g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0) }
  // parıltı
  sg.filter = 'brightness(.7) contrast(2.3) blur(7px)'; sg.drawImage(out, 0, 0, small.width, small.height); sg.filter = 'none'
  g.globalAlpha = 0.3; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.55); vg.addColorStop(0, 'rgba(5,8,14,0)'); vg.addColorStop(1, 'rgba(5,8,14,.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H)
  // ayə — ilk kadrdan
  const vt = t - S.audio, vo = 1 - ss(S.map - 0.25, S.map, t)
  if (vo > 0) {
    const r = g.createLinearGradient(0, 0, 0, H); for (const [p, a] of V ? [[0.12, 0], [0.3, 0.5], [0.66, 0.5], [0.8, 0]] : [[0, 0.25], [0.3, 0.45], [0.85, 0.5], [1, 0.4]]) r.addColorStop(p, `rgba(5,9,18,${a * vo})`); g.fillStyle = r; g.fillRect(0, 0, W, H)
    karaoke(F.verse.words, F.verse.times, vt, { y: H * (V ? 0.315 : 0.29), size: u * (V ? 98 : 84), op: vo, max: W * (V ? 0.88 : 0.94) })
    const items = F.verse.phrases.flatMap(({ text, from, to }) => { const ws = text.split(' '), step = Math.min(0.2, (to - from) * 0.6 / ws.length); return ws.map((w, i) => [w, from + i * step, vt < to ? '#ffe08f' : '#fff', to]) })
    pop(items, vt, { y: H * (V ? 0.615 : 0.66), size: u * (V ? 66 : 62), op: vo, max: W * (V ? 0.84 : 0.74), dim: 0.82 })
    para(F.verse.ref, { y: H * (V ? 0.75 : 0.89), size: u * 34, font: 'MS', color: '#ffd98a', op: vo, k: 1 })
  }
  if (!isNear) { for (const p of Object.values(pl)) label(p.v, p.name, win(t, S.map + (p.id === 'makkah' ? 1.2 : 0.3), S.plain - 0.5, 0.25)); para(F.note, { y: H * (V ? 0.145 : 0.965), size: u * 25, font: 'MI', color: '#e6dcc8', op: win(t, S.map, S.plain, 0.3) * 0.85, k: 1 }) }
  for (const c of F.captions) if (t >= c.from && t < c.to) {
    const ws = c.text.split(' '), step = Math.min(0.17, (c.to - c.from) * 0.5 / ws.length)
    pop(ws.map((w, i) => [w, c.from + i * step, F.hot.includes(w.replace(/[^A-Za-z]/g, '')) ? '#ffd166' : '#fff']), t, { y: H * (V ? (isNear ? 0.69 : 0.6) : isNear ? 0.84 : 0.5), size: u * (V ? 72 : 66), op: 1 - ss(c.to - 0.15, c.to, t), max: W * (V ? 0.84 : isNear ? 0.76 : 0.44), cx: V || isNear ? W / 2 : W * 0.72 })
  }
  const eo = ss(S.outro, S.outro + 0.4, t)
  if (eo > 0) {
    g.fillStyle = `rgba(6,10,20,${0.45 * eo})`; g.fillRect(0, 0, W, H)
    pop([[F.brand, S.outro, '#ffdf9e']], t, { y: H * 0.42, size: u * 118 }); para(F.url, { y: H * 0.42 + 104 * u, size: u * 42, font: 'MI', op: eo, k: 1 })
    para(F.sources, { y: H * (V ? 0.6 : 0.7), size: u * 32, font: 'MI', color: '#f0e2c4', op: eo, k: 1 }); para(F.credit, { y: H * (V ? 0.68 : 0.86), size: u * 25, font: 'MI', color: '#d2cab9', op: eo, k: 1 })
  } else para(F.head, { y: H * (V ? 0.12 : 0.065), size: u * 38, font: 'MS', color: '#ffe9bd', op: 0.92 * (isNear || V ? 1 : 0), k: 1 })
  // keçid parıltısı
  const fl = Math.max(...shots.slice(1).map((x) => (t >= x[0] ? Math.exp(-(t - x[0]) * 14) * (x[0] === S.clash ? 0.6 : 0.22) : 0)))
  if (fl > 0.01) { g.fillStyle = `rgba(255,236,200,${fl})`; g.fillRect(0, 0, W, H) }
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
