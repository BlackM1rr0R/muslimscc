// Animasiyalı film — brauzerdə kadr çəkən hissə (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// CANLI VARLIQ YOXDUR: qoşunlar yalnız əşyalardır — bayraq, nizə, qalxan, ox, işıq və toz. Relyef realdır (AWS Terrain Tiles), hündürlük şişirdilib.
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

const S = F.time, B = stage(0.014), LX = V ? -3 : -4.6, QX = V ? 3.3 : 5.4
const D2 = await dem(F.dem), T2 = terrain(D2, { size: 90, exag: 2.6, seg: 1200, rough: [1.6, 0.22], tint: [[0, '#b58d5e'], [120, '#c19a69'], [240, '#94694a'], [600, '#634634'], [1200, '#57453c']] })
B.s.add(T2.mesh)
const C = T2.pos(F.center[0], F.center[1]), gy = T2.ground, o3 = new THREE.Object3D()
const lit = (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...x })
const inst = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.frustumCulled = false; B.s.add(m); return m }
{
  const N = 12000, m = inst(new THREE.IcosahedronGeometry(1, 1), lit(0xb08a62, { roughness: 1 }), N)
  for (let i = 0; i < N; i++) { const x = C.x + (rnd() - 0.5) * 56, z = C.z + (rnd() - 0.5) * 56, r = 0.02 + rnd() ** 5 * 0.09; o3.position.set(x, gy(x, z) + r * 0.3, z); o3.scale.set(r * (0.7 + rnd()), r * (0.5 + rnd() * 0.6), r); o3.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix) }
  m.receiveShadow = true
}
const pts = (n, size, color, x = {}) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...x })); m.frustumCulled = false; B.s.add(m); return m }
const segs = (n, color) => { const geo = new THREE.BufferGeometry(), col = new Float32Array(n * 6), c = new THREE.Color(color); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 6); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; B.s.add(m); return m }

// Qalxan: yastı disk — dəri üz, metal haşiyə və halqa, ortada göbək
function shieldGeo(face, dir) {
  const prof = [[0.0001, 0.05, 1], [0.028, 0.042, 1], [0.034, 0.024, 1], [0.036, 0.022, 0], [0.078, 0.018, 0], [0.08, 0.023, 1], [0.088, 0.022, 1], [0.09, 0.016, 0], [0.128, 0.006, 0], [0.13, 0.014, 1], [0.146, 0.008, 1], [0.146, -0.006, 1]]
  const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 22), n = geo.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(face), b = new THREE.Color(0xc9a45c)
  for (let i = 0; i < n; i++) { const c = prof[i % prof.length][2] ? b : a; col.set([c.r, c.g, c.b], i * 3) }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo.rotateZ(-Math.PI / 2 * dir)
}
// Qoşun = əşyalar: nizə + qalxan sıraları, bayraqlar, işıq və arxada qalxan toz. Hər şey yalnız t-dən asılıdır.
function host(n, { color, shield, cloth, flags, x: cx, sx, sz, dir }, move) {
  const cols = Math.round(Math.sqrt(n * sx / sz)), home = Array.from({ length: n }, (_, i) => [cx + ((i % cols) / cols - 0.5) * sx + (rnd() - 0.5) * 0.12, (Math.floor(i / cols) / (n / cols) - 0.5) * sz + (rnd() - 0.5) * 0.12, rnd() * 6.28, rnd()])
  const spear = inst(new THREE.CylinderGeometry(0.007, 0.011, 1, 5).translate(0, 0.5, 0), lit(0x6b4a2e), n), tip = inst(new THREE.ConeGeometry(0.022, 0.1, 5).translate(0, 1.04, 0), lit(0xf2ede0, { metalness: 0.7, roughness: 0.25, emissive: color, emissiveIntensity: 0.5 }), n, false)
  const disc = inst(shieldGeo(shield, dir), lit(0xffffff, { vertexColors: true, metalness: 0.25, roughness: 0.55, side: THREE.DoubleSide }), n)
  const glow = pts(n, 0.13, color), fg = Array.from({ length: flags }, (_, fi) => { const geo = new THREE.PlaneGeometry(0.85, 0.46, 18, 8); const m = new THREE.Mesh(geo, lit(cloth, { side: THREE.DoubleSide, emissive: cloth, emissiveIntensity: dir > 0 ? 0.3 : 0.08 })), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 1.9, 6), lit(0x4a3320)); m.castShadow = pole.castShadow = true; B.s.add(m, pole); return { geo, m, pole, base: geo.attributes.position.array.slice(), i: Math.floor((fi + 0.2 + rnd() * 0.6) / flags * n) } })
  const DN = 620, dust = pts(DN, 1.7, 0xc9a273, { blending: THREE.NormalBlending, fog: true, vertexColors: true }), dc = new Float32Array(DN * 4).fill(1); dust.geometry.setAttribute('color', new THREE.BufferAttribute(dc, 4))
  const lamp = new THREE.PointLight(color, 1, 12, 1.6); B.s.add(lamp)
  const pos = (i, t) => { const [x, z, f, r] = home[i], [dx, spread] = move(t, r), X = C.x + x + dx + Math.sin(z * 1.1 + t * 2.4) * 0.12, Z = C.z + z * (1 + spread) + Math.sin(t * 1.7 + f) * 0.05; return [X, gy(X, Z), Z] }
  return (t, on, light) => {
    const speed = Math.abs(move(t + 0.05, 0.5)[0] - move(t - 0.05, 0.5)[0]) * 10, vis = on > 0.01; for (const m of [spear, tip, disc, glow]) m.visible = vis
    for (let i = 0; vis && i < n; i++) {
      const [X, Y, Z] = pos(i, t), f = home[i][2], hop = Math.abs(Math.sin(t * 7 + f)) * Math.min(0.09, speed * 0.05), k = clamp(on * 1.6 - home[i][3] * 0.6)
      o3.position.set(X, Y + hop, Z); o3.rotation.set(Math.sin(f * 3) * 0.09, 0, -dir * (0.06 + Math.min(0.5, speed * 0.16) + Math.sin(t * 5 + f) * 0.05) - (1 - k) * 1.3 * dir); o3.scale.set(k, k * (0.95 + Math.sin(f * 5) * 0.12), k); o3.updateMatrix(); spear.setMatrixAt(i, o3.matrix); tip.setMatrixAt(i, o3.matrix)
      o3.position.set(X + dir * 0.13, Y + hop + 0.36 * k, Z + 0.06); o3.rotation.set(0, Math.sin(f) * 0.25 + Math.sin(t * 4 + f) * 0.08, 0); o3.scale.setScalar(Math.max(0.001, k)); o3.updateMatrix(); disc.setMatrixAt(i, o3.matrix)
      glow.geometry.attributes.position.array.set([X, Y + hop + 0.98 * k, Z], i * 3)
    }
    spear.instanceMatrix.needsUpdate = tip.instanceMatrix.needsUpdate = disc.instanceMatrix.needsUpdate = glow.geometry.attributes.position.needsUpdate = true; glow.material.opacity = 0.75 * on
    for (const w of fg) {
      const [X, Y, Z] = pos(w.i, t), f = home[w.i][2], p = w.geo.attributes.position; w.m.visible = w.pole.visible = on > 0.3
      w.pole.position.set(X, Y + 0.95, Z); w.m.position.set(X - dir * 0.43, Y + 1.64, Z)
      for (let j = 0; j < p.count; j++) { const x = w.base[j * 3], y = w.base[j * 3 + 1], u = 0.5 - dir * x / 0.85, a = u * (0.13 + 0.05 * Math.sin(t * 2 + f)); p.setXYZ(j, x, y + Math.sin(u * 5 - t * 9 + f) * a * 0.35 - u * u * 0.06, Math.sin(u * 7 - t * 11 + f + y * 1.5) * a) }
      p.needsUpdate = true; w.geo.computeVertexNormals()
    }
    const q = dust.geometry.attributes.position
    for (let i = 0; i < DN; i++) { const h = i % n, r = h2(i, 3), a = (t * 0.45 + r) % 1, [X, , Z] = pos(h, t - a * 1.4), sp = Math.abs(move(t - a * 1.4 + 0.05, 0.5)[0] - move(t - a * 1.4 - 0.05, 0.5)[0]) * 10, x = X - dir * a * 0.5 + (h2(i, 5) - 0.5) * 0.8, z = Z + (h2(i, 7) - 0.5) * 0.8; q.setXYZ(i, x, gy(x, z) + 0.1 + a * 0.75, z); dc[i * 4 + 3] = Math.sin(a * Math.PI) * Math.min(0.5, 0.05 + sp * 0.2) * (on > 0.02 ? 1 : 0.0) }
    q.needsUpdate = dust.geometry.attributes.color.needsUpdate = true; dust.material.color.set(0x3b3a4a).lerp(new THREE.Color(0xe0b27c), light)
    const [X, Y, Z] = pos(n >> 1, t); lamp.position.set(X, Y + 1.8, Z); lamp.intensity = 6 * on
  }
}
const story = (t) => (t > S.story ? 1 : 0)
const L = host(F.hosts[0], { color: 0xffd98a, shield: 0x4f2f18, cloth: 0xd9c9a4, flags: 6, x: LX, sx: 2.6, sz: 6.4, dir: 1 }, (t, r) => [-5 * (1 - ss(S.story - 0.6, S.enemy, t)) * story(t) + (V ? 1.2 : 2.2) * ss(S.volley + 1, S.clash, t) + (V ? 2 : 3.4) * ss(S.clash, S.calm - 0.6, t) * (0.85 + r * 0.3), 0.1 * ss(S.clash, S.calm, t)])
const Q = host(F.hosts[1], { color: 0xff6a3c, shield: 0x3a1512, cloth: 0x7d1d16, flags: 14, x: QX, sx: V ? 4 : 5, sz: 13, dir: -1 }, (t, r) => [8 * (1 - ss(S.enemy - 0.5, S.volley - 0.5, t)) * story(t) - (V ? 0.6 : 1.4) * ss(S.volley + 1, S.clash, t) + 15 * ss(S.clash + 0.7, S.calm + 0.4, t) * (0.4 + r), 0.7 * ss(S.clash + 0.7, S.calm, t) * r])
// Oxlar: iki tərəfdən qövslə uçur, qalxana/yerə sancılır
const AN = 420, arrow = inst(new THREE.CylinderGeometry(0.006, 0.006, 0.62, 4).rotateX(Math.PI / 2), lit(0x2b1c12), AN), trail = segs(AN, 0xffc27a)
const arrows = Array.from({ length: AN }, (_, i) => { const side = i % 5 < 2 ? 1 : -1, wave = Math.floor(rnd() * 4); return { side, t0: S.volley + 0.1 + wave * 0.95 + rnd() * 0.35, a: [side > 0 ? LX + 1 + rnd() * 1.6 : QX - 1 + rnd() * 2, (rnd() - 0.5) * 7], b: [side > 0 ? QX - 1.5 + rnd() * 3 : LX + 1.4 + rnd() * 2.6, (rnd() - 0.5) * 8], h: 2 + rnd() * 1.4, d: 1.15 + rnd() * 0.3 } })
function fly(t) {
  const on = t > S.volley && t < S.calm; arrow.visible = trail.visible = on; if (!on) return
  const at = (w, k) => { const x = C.x + lerp(w.a[0], w.b[0], k), z = C.z + lerp(w.a[1], w.b[1], k); return new THREE.Vector3(x, gy(x, z) + 0.7 * (1 - k) + 4 * w.h * k * (1 - k) + 0.12, z) }
  arrows.forEach((w, i) => { const k = (t - w.t0) / w.d, q = clamp(k), p = at(w, q); o3.position.copy(p); o3.scale.setScalar(k > 0 ? 1 : 0.0001); o3.lookAt(at(w, q > 0.985 ? 1.02 : q + 0.015)); o3.updateMatrix(); arrow.setMatrixAt(i, o3.matrix); const e = at(w, Math.max(0, q - 0.09)), a = trail.geometry.attributes.position.array; a.set(k > 0 && k < 1 ? [p.x, p.y, p.z, e.x, e.y, e.z] : [0, -9, 0, 0, -9, 0], i * 6) })
  arrow.instanceMatrix.needsUpdate = trail.geometry.attributes.position.needsUpdate = true; trail.material.opacity = 0.7
}
// Zərbə qığılcımları və işıq dalğası
const KN = 1100, spark = segs(KN, 0xffd08a), sparks = Array.from({ length: KN }, () => [rnd(), rnd(), rnd(), rnd(), rnd()])
const ring = pts(2600, 0.24, 0xffc870), ringA = Array.from({ length: 2600 }, () => [rnd() * 6.2832, rnd() ** 2, rnd()])
const flare = sprite(0xffe6b0, 1); B.s.add(flare)
const DN = 1600, motes = pts(DN, 0.07, 0xffd9a0), moteA = Array.from({ length: DN }, () => [rnd(), rnd(), rnd(), rnd()])

// ── Kamera ──
const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 900)
const at = (v, x, y, z) => v.clone().add(new THREE.Vector3(x, y, z))
const near = (a, b, k, low = 0.5) => { const [px, py, pz, lx, ly, lz] = a.map((x, i) => lerp(x, b[i], k)), p = at(C, px, 0, pz); p.y = Math.max(C.y + py, gy(p.x, p.z) + low); return [p, at(C, lx, ly, lz)] }
const orbit = (x, r, h, a) => [x + Math.cos(a) * r, h, Math.sin(a) * r]
const FRONT = [-0.3, 0.17, -1], SIDE = [-0.95, 0.45, -0.5], BACK = [0.9, 0.3, -0.75], eo = (k) => 1 - (1 - k) ** 2.4
// Planlar: kəskin keçid, hər planda daim hərəkət. [son an, kamera(k), işıq, günəş, linza]
const shots = [
  [S.badr, (k) => near([V ? 1.5 : 3, 1.6, 25, 0, 2.2, 0], [V ? -0.4 : -1, 2, 8.5, 0, 1.3, -6], k ** 0.8), 0.75, FRONT, [66, 46]],
  [S.few, (k) => near([V ? 7 : 12, 14, 9, 0, 0, 0], [V ? 3 : 5, 5.5, 11, -0.6, 0.4, 0], eo(k)), 0.85, SIDE, [60, 46]],
  [S.up, (k) => near([...orbit(LX, V ? 7 : 6.4, 1.8, 2.3), LX + 0.8, 0.8, 0], [...orbit(LX, V ? 5.6 : 5, 1.15, 0.9), LX + 1, 0.8, -0.4], k), 0.75, FRONT, [52, 46]],
  [S.story, (k) => near([LX - 1, 1.2, 7.5, LX + 0.6, 1.2, 0], [LX + 0.6, 4.4, 11, 0.5, 5.6, -8], ss(0, 1, k)), (k) => lerp(0.7, 0, ss(0.05, 0.75, k)), FRONT, [54, 58]],
  // təfsir 1: müsəlmanların dəstəsi
  [S.story + (S.enemy - S.story) * 0.5, (k) => near([LX - 4.4, 0.8, V ? 6 : 5, LX - 2.6, 0.75, 0], [LX - 1, 1.1, V ? 6.4 : 5.4, LX - 0.4, 0.75, 0], k, 0.4), 0.85, FRONT, [50, 48]],
  [S.enemy, (k) => near([LX + 5, 1.2, 4.6, LX, 0.75, -0.6], [LX + 2.7, 0.85, 2.2, LX + 0.4, 0.75, -1], k, 0.4), 0.8, [0.35, 0.3, 0.9], [46, 40]],
  // təfsir 2: qarşı qoşun
  [S.enemy + (S.volley - S.enemy) * 0.34, (k) => near([V ? 0.6 : 0, 0.9, V ? 5 : 4, QX + 3, 0.9, -2], [V ? 0.2 : -0.6, 1.2, V ? 4 : 3, QX + 1, 0.8, -1], k, 0.4), 0.85, BACK, [54, 46]],
  [S.enemy + (S.volley - S.enemy) * 0.68, (k) => near([QX + 8, 1.6, V ? 11 : 9.5, QX + 3, 0.5, 0], [QX + 1, 5.6, V ? 11.5 : 10, QX - 0.6, 0.3, 0], ss(0, 1, k)), 0.95, SIDE, [54, 50]],
  [S.volley, (k) => near([V ? -6 : -10, 9, 11, 0, 0, 0], [V ? 2.5 : 3, 7.5, V ? 14 : 12, 0.6, 0.3, 0], ss(0, 1, k)), 0.95, SIDE, [54, 48]],
  // təfsir 3: oxlar → zərbə → dağılma
  [S.volley + (S.clash - S.volley) * 0.52, (k) => near([LX - 3, 1.1, 2.4, QX, 2.4, -1], [LX - 1.6, 1.5, 1.6, QX, 1.9, -0.6], k), 0.9, BACK, [60, 54]],
  [S.clash, (k) => near([0.4, 0.8, V ? 8.5 : 7, 0.4, 1.5, 0], [0.4, 0.95, V ? 6 : 5, 0.4, 1, 0], k ** 1.5, 0.4), 0.9, FRONT, [60, 50]],
  [S.clash + (S.calm - S.clash) * 0.55, (k) => near([...orbit(0.5, V ? 8 : 6.6, 1.8, 1.9), 0.6, 0.6, 0], [...orbit(0.5, V ? 11 : 9.5, 4.4, 1.25), 1.2, 0.4, 0], eo(k)), 0.95, SIDE, [58, 50]],
  [S.calm, (k) => near([LX - 2, 2.6, V ? 9 : 7.5, 1, 0.8, -1], [LX + 1.6, 1.6, V ? 8 : 6.4, 2.6, 0.9, -2], k), 1, FRONT, [52, 48]],
  // təfsir 4: sakitlik, bayraqlar günəşə qarşı
  [S.calm + (S.outro - S.calm) * 0.5, (k) => near([LX + 6.6, 0.8, 5.4, LX + 3.2, 1.2, 0], [LX + 4.4, 1, 4.6, LX + 3.4, 1.35, 0], k, 0.4), 0.9, FRONT, [44, 40]],
  [S.total + 0.1, (k) => near([LX + 3, 1.3, 8, LX + 3, 1.5, 0], [V ? 0 : -1, 4.6, 13, 0, 5.4, -10], ss(0, 1, k)), (k) => lerp(0.9, 0.1, ss(0.3, 0.95, k)), FRONT, [50, 60]],
].map((x, i, all) => [i ? all[i - 1][0] : 0, ...x])

// ── Yazı ──: konturda deyil, yumşaq kölgədə; bir anda yalnız bir ifadə
const u = Math.min(W, H) / 1080, GOLD = '#ffd27a'
const wrapTo = (words, max) => { const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best } // sətirlər bərabər
function phrase(words, starts, end, t, { y, size, font = 'MS', rtl = false, lh = 1.22, op = 1, max = W * 0.84, solo = GOLD }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr'
  const lines = wrap(words, max), sp = g.measureText(' ').width * (rtl ? 1 : 1.3); let n = 0, yy = y - (lines.length - 1) * size * lh / 2
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1); let x = W / 2 + (rtl ? tot / 2 : -tot / 2)
    l.forEach((w, i) => {
      const a = starts[n], b = starts[n + 1] ?? end, inn = ss(a - 0.1, a + 0.12, t), cur = inn * (1 - ss(b - 0.03, b + 0.16, t)), all = ss(starts[0] - 0.22, starts[0] + 0.06, t); n++
      g.save(); g.translate(x + (rtl ? -1 : 1) * ws[i] / 2, yy + (1 - all) * size * 0.25); const z = 1 + cur * 0.02; g.scale(z, z)
      g.globalAlpha = op * all * lerp(rtl ? 0.5 : 0.62, 1, inn); g.shadowColor = 'rgba(4,8,18,.8)'; g.shadowBlur = size * 0.42; g.shadowOffsetY = size * 0.03; g.fillStyle = '#fff'; g.fillText(w, 0, 0); g.fillText(w, 0, 0)
      if (cur > 0.02) { g.globalAlpha = op * cur; g.shadowColor = rtl ? 'rgba(255,190,80,.75)' : 'rgba(4,8,18,.6)'; g.shadowOffsetY = 0; g.fillStyle = solo; g.fillText(w, 0, 0) }
      g.restore(); x += (rtl ? -1 : 1) * (ws[i] + sp)
    }); yy += size * lh
  }
  g.restore()
}
function line(text, { y, size, font = 'MI', color = '#fff', op = 1, sp = 0, max = W * 0.86 }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = sp + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = op; g.fillStyle = color; g.shadowColor = 'rgba(4,8,18,.75)'; g.shadowBlur = size * 0.5
  wrap(text.split(' '), max).forEach((l, i) => g.fillText(l.join(' '), W / 2 + sp / 2, y + i * size * 1.4)); g.restore()
}
function pill(text, y, op) {
  if (op <= 0) return
  const s = 30 * u; g.save(); g.font = s + 'px MS'; const w = g.measureText(text).width + s * 2.2, h = s * 2.1; g.globalAlpha = op; g.beginPath(); g.roundRect(W / 2 - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = 'rgba(10,16,30,.5)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5 * u; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, y + s * 0.04); g.restore()
}

const SUB = 4, SHUTTER = 0.5 / F.fps, small = new OffscreenCanvas(W / 6 | 0, H / 6 | 0), sg = small.getContext('2d')
function world(t, [a, b, camera, li, sd, fov], first) {
  const k = clamp((t - a) / (b - a)), [p, l] = camera(k), dawn = typeof li === 'function' ? li(k) : li
  const hit = t >= S.clash ? Math.exp(-(t - S.clash) * 2) : 0, run = ss(S.volley, S.clash, t) * (1 - ss(S.calm - 1, S.calm, t)), sk = 0.018 + run * 0.02 + hit * 0.16
  cam.fov = lerp(fov[0], fov[1], ss(0, 1, k)) * (V ? 1.12 : 0.86); cam.updateProjectionMatrix()
  cam.position.copy(p).add(new THREE.Vector3(Math.sin(t * 5.1) + Math.sin(t * 11.3) * 0.5, Math.sin(t * 6.3) + Math.sin(t * 13.7) * 0.5, 0).multiplyScalar(sk)); cam.lookAt(l); cam.rotateZ(Math.sin(t * 1.3) * 0.02); cam.updateMatrixWorld(); B.sky.position.copy(p)
  if (first) { B.light(dawn, new THREE.Vector3(...sd).normalize(), t); if (dawn > 0.3) B.s.fog.color.set(0xc98a5c) }
  L(t, 1, dawn); Q(t, t < S.story ? 1 - ss(S.up, S.up + 2.5, t) : 1 - ss(S.clash + 1.1, S.calm - 0.3, t), dawn); fly(t)
  const so = t > S.clash - 0.05 && t < S.calm; spark.visible = so
  if (so) { const q = spark.geometry.attributes.position, end = 1 - ss(S.clash + 2, S.calm - 0.5, t); sparks.forEach(([a, b, c, d, e], i) => { const cyc = (t - S.clash) / 0.8 + a * (t - S.clash < 0.8 ? 0.2 : 1), age = cyc % 1 * 0.8, on = d < end, x0 = C.x + 0.9 + (h2(i, Math.floor(cyc)) - 0.5) * 1.6 + (t - S.clash) * 0.8, z0 = C.z + (b - 0.5) * 7, P = (s) => [x0 + (c - 0.5) * 4 * s, gy(x0, z0) + 0.55 + (1.2 + e * 2.6) * s - 4.5 * s * s, z0 + (d - 0.5) * 3 * s]; q.array.set(on ? [...P(age), ...P(Math.max(0, age - 0.05))] : [0, -9, 0, 0, -9, 0], i * 6) }); q.needsUpdate = true }
  const rk = (t - S.clash - 0.9) / 1.9; ring.visible = rk > 0 && rk < 1
  if (ring.visible) { const R = eo(rk) * 19, q = ring.geometry.attributes.position; ringA.forEach(([an, w, h], i) => { const X = C.x + Math.cos(an) * R * (1 - w * 0.22), Z = C.z + Math.sin(an) * R * (1 - w * 0.22); q.array.set([X, gy(X, Z) + 0.15 + h * h * 1.3 * (1 - rk), Z], i * 3) }); q.needsUpdate = true; ring.material.opacity = (1 - rk) * 0.6 }
  flare.visible = hit > 0.03; flare.position.set(C.x + 0.8, C.y + 0.9, C.z); flare.scale.setScalar(12); flare.material.opacity = hit * 0.4
  const d = motes.geometry.attributes.position, wr = (x) => x - Math.floor(x)
  moteA.forEach(([x, y, z, r], i) => { d.array.set([p.x + (wr(x + t * (0.08 + r * 0.07) - p.x / 24) - 0.5) * 24, p.y - 2.4 + wr(y + Math.sin(t * 0.8 + r * 9) * 0.04) * 6, p.z + (wr(z - p.z / 24) - 0.5) * 24], i * 3) }); d.needsUpdate = true; motes.material.opacity = 0.55
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = first; renderer.render(B.s, cam)
}
window.draw = (t, q = 0.93) => {
  const sh = shots.find((x) => t < x[1]) || shots.at(-1)
  for (let i = 0; i < SUB; i++) { world(t + (i / SUB) * SHUTTER, sh, i === 0); g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0) }
  g.globalAlpha = 1; g.filter = 'contrast(1.14) saturate(1.12)'; g.drawImage(out, 0, 0); g.filter = 'none'
  sg.filter = 'brightness(.7) contrast(2.3) blur(7px)'; sg.drawImage(out, 0, 0, small.width, small.height); sg.filter = 'none'
  g.globalAlpha = 0.26; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const band = (stops) => { const r = g.createLinearGradient(0, 0, 0, H); for (const [p, a] of stops) r.addColorStop(p, 'rgba(6,10,22,' + a + ')'); g.fillStyle = r; g.fillRect(0, 0, W, H) }
  const vt = t - S.audio, vo = 1 - ss(S.story - 0.2, S.story, t), end = ss(S.outro, S.outro + 0.4, t), nar = t - S.voice
  band(vo > 0 ? [[0, 0.5], [0.28, 0.52], [V ? 0.62 : 0.78, 0.52], [V ? 0.78 : 0.92, 0.2], [1, 0.35]] : V ? [[0, 0.42], [0.2, 0], [0.54, 0], [0.66, 0.56], [0.75, 0.56], [0.88, 0.2], [1, 0.4]] : [[0, 0.42], [0.2, 0], [0.62, 0], [0.8, 0.6], [1, 0.65]])
  // üst başlıq
  const top = H * (V ? 0.115 : 0.075)
  if (end < 1) { line(F.head, { y: top, size: 27 * u, font: 'MS', sp: 5 * u, color: '#f3e6c8', op: 0.92 * (1 - end) }); pill(F.verse.ref, top + 62 * u, vo); pill(F.tafsir.ref, top + 62 * u, (1 - vo) * (1 - end)) }
  // ayə: bir anda bir ifadə — ərəbcə böyük, altında tərcüməsi
  F.verse.phrases.forEach((p, i) => {
    const nx = F.verse.phrases[i + 1], a = p.from - 0.12, b = nx ? nx.from - 0.12 : S.story - S.audio; if (vt < a && i > 0 || vt >= b) return
    const op = vo * (1 - ss(b - 0.14, b, vt)), ar = F.verse.words.slice(p.a, p.b + 1), ts = F.verse.times.slice(p.a, p.b + 1).map((x) => x[0]), en = p.text.split(' '), step = Math.min(0.24, (p.to - p.from) * 0.7 / en.length), tt = i ? vt : vt + 0.3 * (1 - ss(0, 0.5, vt))
    phrase(ar, ts, p.to, tt, { y: H * (V ? 0.4 : 0.4), size: u * (V ? 150 : 158), font: 'AQ', rtl: true, lh: 1.75, op, max: W * 0.9 })
    phrase(en, en.map((_, j) => p.from + j * step), p.to, tt, { y: H * (V ? 0.575 : 0.72), size: u * (V ? 74 : 72), op, max: W * (V ? 0.8 : 0.7) })
  })
  // təfsir: diktorla sinxron, qısa hissələrlə
  for (const c of F.tafsir.chunks) if (nar >= c.from - 0.1 && nar < c.to) phrase(c.words, c.starts, c.end, nar, { y: H * (V ? 0.7 : 0.84), size: u * (V ? 78 : 70), op: 1 - ss(c.to - 0.09, c.to, nar), max: W * (V ? 0.82 : 0.76) })
  if (end > 0) {
    g.fillStyle = 'rgba(6,10,22,' + 0.5 * end + ')'; g.fillRect(0, 0, W, H)
    line(F.brand, { y: H * 0.42, size: 112 * u, font: 'MS', sp: -3 * u, op: end }); line(F.url, { y: H * 0.42 + 100 * u, size: 38 * u, color: GOLD, op: end })
    F.credit.forEach((c, i) => line(c, { y: H * (V ? 0.62 : 0.72) + i * 42 * u, size: 25 * u, color: '#d9d4ca', op: end }))
  }
  // irəliləmə xətti
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, H - 6 * u, W, 6 * u); g.fillStyle = GOLD; g.fillRect(0, H - 6 * u, W * clamp(t / S.total), 6 * u)
  const fl = Math.max(...shots.slice(1).map((x) => (t >= x[0] ? Math.exp(-(t - x[0]) * 16) * (x[0] === S.clash ? 0.55 : 0.14) : 0)))
  if (fl > 0.01) { g.fillStyle = 'rgba(255,236,200,' + fl + ')'; g.fillRect(0, 0, W, H) }
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
