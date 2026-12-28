// Universal ayə filmi — KİNEMATİK 3D MÖVZU SİSTEMİ (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// Badr mühərrikini (film.js) təkrar işlədir: prosedural terrain() + fbm küyü, səma şeyderi (dawn/sun), kamera near/orbit,
// işıq zərrələri. film.json-dakı `theme` sahəsi səhnəni seçir. Hamısı qaydalara uyğun:
//   REAL XƏRİTƏ/DEM YOX (relyef proseduraldır), CANLI VARLIQ YOX (insan/heyvan/mələk), QOŞUN/SİLAH/DÖYÜŞ YOX, MUSİQİ YOX.
// Mövzular: dawn (gecə→gün doğuşu, dağlar), cosmos (ulduz/dumanlıq), water (yağış+işıq), mountains (gündüz dağlar),
//   desert (qum təpələri), sea (qızıl saatda sakit dəniz), garden (abstrakt yaşıl vadi, yalnız bitki siluetləri).
// Bütün yazılar film.json-dan gəlir (saytın öz, mənbəli mətni); burada heç bir dini mətn yoxdur.
/* global document, window, OffscreenCanvas */
import * as THREE from 'three'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, V = H > W, S = F.time, THEME = F.theme || 'dawn'
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const wr = (x) => x - Math.floor(x)

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22
const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))

// ── Küy (film.js ilə eyni) ──
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ss(0, 1, x - i), b = ss(0, 1, y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b) }
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.28 + vn(x * 4.3, y * 4.3) * 0.22

// ── Prosedural relyef (DEM YOX) ──
function heightField(w, hh, o) {
  const h = new Float32Array(w * hh), ridge = (n) => { const r = 1 - Math.abs(2 * n - 1); return r * r }
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
    const x = i / w * o.freq, y = j / hh * o.freq
    let e = 0, a = 1, f = 1
    for (let k = 0; k < o.oct; k++) { e += a * (o.ridged ? ridge(vn(x * f + 3.1, y * f + 7.7)) : vn(x * f + 3.1, y * f + 7.7)); f *= 2.03; a *= 0.5 }
    const front = o.front ? (0.5 + 0.5 * clamp((j / hh - 0.15) / 0.85)) : 1
    h[j * w + i] = Math.pow(clamp(e / o.norm), o.powr) * o.amp * front
  }
  return { h, w, hh, z: 12, x0: 0, y0: 0 }
}
function terrain(D, { size, exag, seg, tint, rough }) {
  const depth = size * D.hh / D.w, mpp = 156543 * Math.cos(23.5 * Math.PI / 180) / 2 ** D.z, k = size / D.w / mpp * exag
  const at = (px, py) => { const x = clamp(px, 0, D.w - 1.001), y = clamp(py, 0, D.hh - 1.001), i = x | 0, j = y | 0, u = x - i, v = y - j, r = D.w; return lerp(lerp(D.h[j * r + i], D.h[j * r + i + 1], u), lerp(D.h[(j + 1) * r + i], D.h[(j + 1) * r + i + 1], u), v) }
  const sz = Math.round(seg * D.hh / D.w), geo = new THREE.PlaneGeometry(size, depth, seg, sz); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), ramp = tint.map(([m, x]) => [m, new THREE.Color(x)])
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Z = p.getZ(i), m = at((X / size + 0.5) * D.w, (Z / depth + 0.5) * D.hh)
    p.setY(i, m * k + (fbm(X * rough[0], Z * rough[0]) - 0.5) * rough[1])
    let a = 0; while (a < ramp.length - 2 && m > ramp[a + 1][0]) a++
    c.copy(ramp[a][1]).lerp(ramp[a + 1][1], clamp((m - ramp[a][0]) / (ramp[a + 1][0] - ramp[a][0])))
    c.offsetHSL(0, 0, (fbm(X * rough[0] * 1.7 + 9, Z * rough[0] * 1.7) - 0.5) * 0.12 + (rnd() - 0.5) * 0.02); col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }))
  mesh.receiveShadow = mesh.castShadow = true
  return { mesh, ground: (x, z) => at((x / size + 0.5) * D.w, (z / depth + 0.5) * D.hh) * k }
}

// ── Səma şeyderi (film.js ilə eyni) ──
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

const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x000000, 0.012)
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), skyMat()); scene.add(sky)
const hemi = new THREE.HemisphereLight(0x9fc4e8, 0x4a3a2c, 0.5); scene.add(hemi)
const sun = new THREE.DirectionalLight(0xffc88a, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.06
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 360 }); scene.add(sun, sun.target)

const glowTex = (() => { const c = new OffscreenCanvas(128, 128), x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.72)'); r.addColorStop(0.5, 'rgba(255,255,255,.15)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
const leafTex = (() => { const c = new OffscreenCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#000'; for (let b = 0; b < 7; b++) { x.save(); x.translate(64, 128); x.rotate((b - 3) * 0.33); x.beginPath(); x.ellipse(0, -52, 9, 54, 0, 0, 7); x.fill(); x.restore() } return new THREE.CanvasTexture(c) })()
const pts = (n, size, color, opacity, vcol = false) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (vcol) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity, vertexColors: vcol })); m.frustumCulled = false; scene.add(m); return m }
const segs = (n, color, w = 1) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.0, linewidth: w })); m.frustumCulled = false; scene.add(m); return m }
const sprite = (color, size, opacity) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity })); m.scale.setScalar(size); scene.add(m); return m }

// ── Kamera (film.js near/orbit) ──
const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 2000)
let C = new THREE.Vector3(0, 0, 0), gy = () => 0
const at3 = (v, x, y, z) => v.clone().add(new THREE.Vector3(x, y, z))
const near = (a, b, k, low = 1.2) => { const [px, py, pz, lx, ly, lz] = a.map((x, i) => lerp(x, b[i], k)), p = at3(C, px, 0, pz); p.y = Math.max(C.y + py, gy(p.x, p.z) + low); return [p, at3(C, lx, ly, lz)] }
const orbit = (r, h, a) => [Math.cos(a) * r, h, Math.sin(a) * r]
const eo = (k) => 1 - (1 - k) ** 2.4
// Relyefli mövzular üçün ümumi kinematik planlar (üfüq −Z tərəfdə)
const terrainShots = () => [
  [S.audio + (S.verseEnd - S.audio) * 0.5, (k) => near([-10, 3, 34, -2, 3.5, -30], [-4, 4, 26, 3, 3, -34], eo(k)), [58, 52]],
  [S.verseEnd + 0.4, (k) => near([-4, 4, 26, 3, 3, -34], [6, 11, 20, 2, 4, -40], ss(0, 1, k)), [54, 50]],
  [S.voice + (S.outro - S.voice) * 0.55, (k) => { const [ox, oy, oz] = orbit(V ? 30 : 26, 9, lerp(2.5, 1.7, eo(k))); return near([ox, oy, oz, 0, 3, -18], [ox * 0.9, oy + 2, oz * 0.9, 1, 3.5, -20], eo(k)) }, [52, 48]],
  [S.total + 0.1, (k) => near([2, 9, 16, 0, 4, -22], [-4, 20, 44, 0, 6, -48], ss(0, 1, k)), [50, 58]],
].map((x, i, all) => [i ? all[i - 1][0] : 0, ...x])
// Üfüqə baxan alçaq planlar (dəniz/kosmos üçün — çox səma)
const skyShots = (lowY, horizon) => [
  [S.verseEnd, (k) => [at3(C, lerp(-6, 4, eo(k)), lowY + 0.5, lerp(16, 10, eo(k))), at3(C, 2, lowY + horizon, -40)], [60, 54]],
  [S.voice + (S.outro - S.voice) * 0.55, (k) => [at3(C, lerp(4, -3, eo(k)), lowY + lerp(0.5, 3, eo(k)), lerp(10, 6, eo(k))), at3(C, -1, lowY + horizon + 1, -42)], [56, 50]],
  [S.total + 0.1, (k) => [at3(C, lerp(-3, 2, ss(0, 1, k)), lowY + lerp(3, 7, ss(0, 1, k)), lerp(6, 18, ss(0, 1, k))), at3(C, 0, lowY + horizon + 2, -46)], [52, 58]],
].map((x, i, all) => [i ? all[i - 1][0] : 0, ...x])

function applyLight(dawn, dir, t, cfg) {
  sky.material.uniforms.dawn.value = dawn; sky.material.uniforms.sun.value.copy(dir); sky.material.uniforms.tt.value = t; sky.material.uniforms.ct.value = t * cfg.cloud
  sun.position.copy(dir).multiplyScalar(180); sun.intensity = lerp(cfg.sun0, cfg.sun1, dawn); sun.color.set(cfg.sunColD).lerp(new THREE.Color(cfg.sunColB), dawn)
  hemi.intensity = lerp(cfg.hemi0, cfg.hemi1, dawn); hemi.color.set(cfg.hemiD).lerp(new THREE.Color(cfg.hemiB), dawn)
  scene.fog.color.set(cfg.fogD).lerp(new THREE.Color(cfg.fogB), dawn); scene.fog.density = cfg.fogDen
}
const DEF = { cloud: 0.012, sun0: 0.35, sun1: 3.4, sunColD: 0x5f73b0, sunColB: 0xffd0a0, hemi0: 0.35, hemi1: 1.2, hemiD: 0x5f7bb0, hemiB: 0xbfd0e8, fogD: 0x0a1424, fogB: 0xe0a870, fogDen: 0.011 }

// ── MÖVZULAR ──
const THEMES = {
  dawn() {
    const T = terrain(heightField(220, 220, { freq: 4.5, oct: 6, ridged: true, norm: 1.0, powr: 1.5, amp: 940, front: true }), { size: 150, exag: 0.42, seg: 760, rough: [1.6, 0.22], tint: [[0, '#2b3038'], [140, '#6f5c45'], [340, '#8a6b49'], [640, '#64462f'], [1000, '#4a3a30']] })
    scene.add(T.mesh); gy = T.ground; C = new THREE.Vector3(0, gy(0, 0), 0)
    const mist = pts(520, 2.6, 0x9fb0c8, 0), mistA = Array.from({ length: 520 }, () => [rnd(), rnd(), rnd(), rnd()])
    const emb = pts(460, 0.5, 0xffcf8a, 0), embA = Array.from({ length: 460 }, () => [rnd(), rnd(), rnd(), rnd()])
    return { shots: terrainShots(), shadows: true, cfg: DEF,
      light: (t) => ({ dawn: clamp(0.03 + 0.95 * ss(1.5, S.voice + 4, t)), dir: new THREE.Vector3(0.16, lerp(-0.1, 0.52, ss(2.5, S.voice + 3.5, t)), -1).normalize() }),
      update(t, dawn) {
        const mp = mist.geometry.attributes.position
        mistA.forEach(([x, y, z, r], i) => { const X = cam.position.x + (wr(x + t * 0.01 + r * 0.3) - 0.5) * 120, Z = cam.position.z - 10 - wr(z + r) * 90; mp.array.set([X, gy(X, Z) + 0.4 + wr(y + t * 0.004) * 2.2, Z], i * 3) }); mp.needsUpdate = true; mist.material.opacity = 0.16 * (1 - ss(2, S.voice + 2, t))
        const ep = emb.geometry.attributes.position
        embA.forEach(([x, y, z, r], i) => { ep.array.set([cam.position.x + (wr(x + t * (0.02 + r * 0.03)) - 0.5) * 60, cam.position.y - 6 + wr(y + t * (0.03 + r * 0.04)) * 24, cam.position.z + (wr(z) - 0.5) * 60 - 14], i * 3) }); ep.needsUpdate = true; emb.material.opacity = 0.5 * dawn
      } }
  },
  mountains() {
    const T = terrain(heightField(240, 240, { freq: 4.0, oct: 6, ridged: true, norm: 0.95, powr: 1.7, amp: 1300, front: true }), { size: 150, exag: 0.5, seg: 820, rough: [1.5, 0.25], tint: [[0, '#4a5560'], [160, '#6f7a74'], [420, '#7a6a54'], [760, '#5a4a3c'], [1000, '#efeff5']] })
    scene.add(T.mesh); gy = T.ground; C = new THREE.Vector3(0, gy(0, 0), 0)
    const haze = pts(300, 5, 0xd6e2ee, 0), hazeA = Array.from({ length: 300 }, () => [rnd(), rnd(), rnd(), rnd()])
    const cfg = { ...DEF, cloud: 0.02, hemi1: 1.5, hemiB: 0xcfe0f2, fogB: 0xbcd0e6, fogDen: 0.009, sun1: 3.2, sunColB: 0xfff0d8 }
    return { shots: terrainShots(), shadows: true, cfg,
      light: (t) => ({ dawn: 0.97 + 0.03 * Math.sin(t * 0.1), dir: new THREE.Vector3(0.32, lerp(0.5, 0.58, ss(0, 12, t)), -0.8).normalize() }),
      update(t) { const hp = haze.geometry.attributes.position; hazeA.forEach(([x, y, z, r], i) => { const X = cam.position.x + (wr(x + t * 0.008) - 0.5) * 140, Z = cam.position.z - 14 - wr(z + r) * 80; hp.array.set([X, gy(X, Z) + 1 + wr(y) * 6, Z], i * 3) }); hp.needsUpdate = true; haze.material.opacity = 0.14 }
    }
  },
  desert() {
    const T = terrain(heightField(210, 210, { freq: 1.9, oct: 5, ridged: false, norm: 0.68, powr: 1.6, amp: 820, front: true }), { size: 150, exag: 0.56, seg: 720, rough: [1.2, 0.2], tint: [[0, '#8a6a44'], [180, '#caa165'], [440, '#bd8c4e'], [900, '#8a5c34']] })
    scene.add(T.mesh); gy = T.ground; C = new THREE.Vector3(0, gy(0, 0), 0)
    const sand = pts(600, 1.1, 0xe8c998, 0), sandA = Array.from({ length: 600 }, () => [rnd(), rnd(), rnd(), rnd()])
    const cfg = { ...DEF, cloud: 0.006, hemi1: 1.1, hemiB: 0xe6c08a, fogD: 0x241a14, fogB: 0xe8a860, fogDen: 0.0085, sun1: 3.4, sunColB: 0xffc07a }
    return { shots: terrainShots(), shadows: true, cfg,
      light: (t) => ({ dawn: 0.9 + 0.03 * Math.sin(t * 0.08), dir: new THREE.Vector3(-0.78, lerp(0.1, 0.16, ss(0, 12, t)), -0.5).normalize() }),
      update(t) { const sp = sand.geometry.attributes.position; sandA.forEach(([x, y, z, r], i) => { const X = cam.position.x + (wr(x + t * (0.05 + r * 0.04)) - 0.5) * 90, Z = cam.position.z - 6 - wr(z + r) * 70; sp.array.set([X, gy(X, Z) + 0.2 + wr(y + t * 0.02) * 1.4, Z], i * 3) }); sp.needsUpdate = true; sand.material.opacity = 0.2 }
    }
  },
  water() {
    const T = terrain(heightField(220, 220, { freq: 4.0, oct: 5, ridged: true, norm: 1.0, powr: 1.5, amp: 820, front: true }), { size: 150, exag: 0.42, seg: 760, rough: [1.5, 0.2], tint: [[0, '#2f3a38'], [160, '#4f564a'], [440, '#42463a'], [900, '#33362e']] })
    scene.add(T.mesh); gy = T.ground; C = new THREE.Vector3(0, gy(0, 0), 0)
    const RN = 1700, rain = segs(RN, 0xbfe0ff), rainA = Array.from({ length: RN }, () => [rnd(), rnd(), rnd(), rnd()])
    const riv = pts(700, 1.4, 0xbfe4ff, 0), rivA = Array.from({ length: 700 }, () => [rnd(), rnd(), rnd(), rnd()])
    const cfg = { ...DEF, cloud: 0.03, sun0: 0.3, sun1: 1.9, sunColB: 0xcfd8e0, hemi0: 0.4, hemi1: 1.0, hemiB: 0xaebccb, fogD: 0x0e1820, fogB: 0x8f9aa2, fogDen: 0.02 }
    return { shots: terrainShots(), shadows: true, cfg,
      light: (t) => ({ dawn: 0.46 + 0.05 * Math.sin(t * 0.1), dir: new THREE.Vector3(0.2, 0.32, -1).normalize() }),
      update(t) {
        const q = rain.geometry.attributes.position
        rainA.forEach(([x, y, z, r], i) => { const sp = 22 + r * 10, a = wr(y - t * sp * 0.05), X = cam.position.x + (wr(x + r) - 0.5) * 70, Z = cam.position.z + (wr(z) - 0.5) * 70 - 10, Y = cam.position.y + 16 - a * 32; q.array.set([X, Y, Z, X + 0.2, Y - 1.4, Z], i * 6) }); q.needsUpdate = true; rain.material.opacity = 0.5
        const rp = riv.geometry.attributes.position
        rivA.forEach(([x, , z, r], i) => { const X = cam.position.x + (wr(x + t * 0.03 * (0.5 + r)) - 0.5) * 80, Z = cam.position.z - 6 - wr(z + r) * 70; rp.array.set([X, gy(X, Z) + 0.12 + Math.sin(t * 2 + i) * 0.03, Z], i * 3) }); rp.needsUpdate = true; riv.material.opacity = 0.5 + 0.2 * Math.sin(t * 3)
      } }
  },
  sea() {
    const geo = new THREE.PlaneGeometry(1000, 1000, 180, 180).rotateX(-Math.PI / 2)
    const water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x152736, roughness: 0.18, metalness: 0.55 })); water.receiveShadow = false; scene.add(water)
    gy = () => 0; C = new THREE.Vector3(0, 0, 0)
    const base = geo.attributes.position.array.slice()
    const glint = pts(900, 0.7, 0xffe6b0, 0, true), glintA = Array.from({ length: 900 }, () => [rnd(), rnd(), rnd()])
    const cfg = { ...DEF, cloud: 0.01, sun1: 2.4, sunColB: 0xffcf96, hemi1: 1.0, hemiB: 0xe0c49a, fogB: 0xf0c48c, fogDen: 0.006 }
    return { shots: skyShots(1.2, 0.6), shadows: false, cfg,
      light: (t) => ({ dawn: 0.9 + 0.04 * Math.sin(t * 0.08), dir: new THREE.Vector3(0.05, lerp(0.02, 0.05, ss(0, 14, t)), -1).normalize() }),
      update(t) {
        const p = geo.attributes.position, A = p.array
        for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; A[i * 3 + 1] = Math.sin(x * 0.06 + t * 1.1) * 0.5 + Math.sin(z * 0.045 + t * 0.9) * 0.6 + Math.sin((x + z) * 0.11 + t * 1.7) * 0.22 }
        p.needsUpdate = true; geo.computeVertexNormals()
        const gp = glint.geometry.attributes.position, gc = glint.geometry.attributes.color
        glintA.forEach(([x, y], i) => { const X = cam.position.x + (x - 0.5) * 36, Z = cam.position.z - 4 - y * 60, fl = Math.pow(Math.abs(Math.sin(X * 0.4 + Z * 0.5 + t * 4 + i)), 8); gp.array.set([X, 0.1, Z], i * 3); gc.array.set([fl, fl * 0.85, fl * 0.55], i * 3) }); gp.needsUpdate = gc.needsUpdate = true; glint.material.opacity = 0.9
      } }
  },
  garden() {
    const T = terrain(heightField(200, 200, { freq: 2.6, oct: 5, ridged: false, norm: 0.78, powr: 1.4, amp: 520, front: true }), { size: 150, exag: 0.42, seg: 680, rough: [1.1, 0.14], tint: [[0, '#2c3a26'], [150, '#4c5f33'], [420, '#3e5427'], [820, '#2b3b1d']] })
    scene.add(T.mesh); gy = T.ground; C = new THREE.Vector3(0, gy(0, 0), 0)
    // Bitki siluetləri (abstrakt billboard; CANLI VARLIQ YOX — yalnız yarpaq/kol formaları)
    const FO = 260, foliage = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({ map: leafTex, transparent: true, color: 0x24341c, depthWrite: false, opacity: 0.92, fog: true }), FO)
    foliage.frustumCulled = false; scene.add(foliage); const o3 = new THREE.Object3D()
    for (let i = 0; i < FO; i++) { const x = (rnd() - 0.5) * 120, z = -rnd() * 90 - 4, sc = 0.7 + rnd() * 1.8; o3.position.set(x, gy(x, z) + 1.5 * sc, z); o3.scale.set(sc, sc * (0.8 + rnd() * 0.5), sc); o3.updateMatrix(); foliage.setMatrixAt(i, o3.matrix) }
    const fall = pts(520, 0.7, 0xfff0c0, 0), fallA = Array.from({ length: 520 }, () => [rnd(), rnd(), rnd(), rnd()])
    const cfg = { ...DEF, cloud: 0.012, hemi1: 1.35, hemiB: 0xcfe0b0, fogB: 0xd8e0a0, fogDen: 0.013, sun1: 3.0, sunColB: 0xffe6b0 }
    return { shots: terrainShots(), shadows: true, cfg,
      light: (t) => ({ dawn: 0.93 + 0.04 * Math.sin(t * 0.1), dir: new THREE.Vector3(0.26, lerp(0.34, 0.42, ss(0, 12, t)), -0.9).normalize() }),
      update(t) { foliage.material.color.setHex(0x24341c); const fp = fall.geometry.attributes.position; fallA.forEach(([x, y, z, r], i) => { const X = cam.position.x + (wr(x + t * 0.01) - 0.5) * 70, Z = cam.position.z + (wr(z) - 0.5) * 70 - 12, Y = cam.position.y + 10 - wr(y + t * (0.04 + r * 0.03)) * 26; fp.array.set([X, Y, Z], i * 3) }); fp.needsUpdate = true; fall.material.opacity = 0.55 }
    }
  },
  cosmos() {
    gy = () => 0; C = new THREE.Vector3(0, 0, 0)
    const grp = new THREE.Group(); scene.add(grp)
    const SN = 5200, stars = new THREE.BufferGeometry(), sp = new Float32Array(SN * 3), sc = new Float32Array(SN * 3), col = new THREE.Color()
    for (let i = 0; i < SN; i++) { const th = Math.acos(2 * rnd() - 1), ph = rnd() * 6.2832, R = 260 + rnd() * 120; sp.set([R * Math.sin(th) * Math.cos(ph), R * Math.cos(th), R * Math.sin(th) * Math.sin(ph)], i * 3); const w2 = rnd(); col.setHSL(0.55 + (rnd() - 0.5) * 0.3, 0.5, 0.5 + w2 * 0.5).multiplyScalar(0.4 + w2 * w2); sc.set([col.r, col.g, col.b], i * 3) }
    stars.setAttribute('position', new THREE.BufferAttribute(sp, 3)); stars.setAttribute('color', new THREE.BufferAttribute(sc, 3))
    grp.add(new THREE.Points(stars, new THREE.PointsMaterial({ map: glowTex, size: 2.6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true, opacity: 1 })))
    // dumanlıq (nebula): daha güclü, rəngli, çərçivəni dolduran additiv buludlar
    const neb = [[0x5a3f9e, 300, -20, -150], [0x9e3a74, 360, 40, -170], [0x2f5fa0, 320, -10, -200], [0x7a3fae, 240, 70, -130], [0x3fae9e, 200, -60, -160], [0xae7a3f, 170, 20, -120], [0x8a2f6b, 280, -40, -210]]
    neb.forEach(([c, sz, yy, zz]) => { const m = sprite(c, sz, 0.2 + rnd() * 0.14); m.position.set((rnd() - 0.5) * 300, yy + (rnd() - 0.5) * 60, zz - rnd() * 80); grp.add(m) })
    const cfg = { ...DEF, cloud: 0, sun0: 0.05, sun1: 0.05, hemi0: 0.12, hemi1: 0.12, fogDen: 0.0003 }
    return { shots: [
      [S.verseEnd, (k) => [at3(C, Math.sin(k * 0.3) * 2, 1, 6), at3(C, Math.sin(k * 0.3 + 1) * 10, 2, -40)], [66, 62]],
      [S.voice + (S.outro - S.voice) * 0.55, (k) => [at3(C, lerp(2, -2, k), lerp(1, 2.5, k), lerp(6, 4, k)), at3(C, lerp(4, -6, k), 2, -40)], [62, 58]],
      [S.total + 0.1, (k) => [at3(C, lerp(-2, 1, ss(0, 1, k)), 2.5, lerp(4, 9, ss(0, 1, k))), at3(C, 2, 3, -44)], [58, 64]],
    ].map((x, i, all) => [i ? all[i - 1][0] : 0, ...x]), shadows: false, cfg,
      light: () => ({ dawn: 0.0, dir: new THREE.Vector3(0.2, 0.1, -1).normalize() }),
      update(t) { grp.rotation.y = t * 0.012; grp.rotation.x = Math.sin(t * 0.03) * 0.05 }
    }
  },
}

const TH = (THEMES[THEME] || THEMES.dawn)()

function world(t, shot, first) {
  const [a, b, camFn, fov] = shot, k = clamp((t - a) / (b - a)), [p, l] = camFn(k)
  const { dawn, dir } = TH.light(t)
  cam.fov = lerp(fov[0], fov[1], ss(0, 1, k)) * (V ? 1.12 : 0.86); cam.updateProjectionMatrix()
  cam.position.copy(p).add(new THREE.Vector3(Math.sin(t * 0.7) + Math.sin(t * 1.9) * 0.5, Math.sin(t * 0.9) + Math.sin(t * 2.3) * 0.4, 0).multiplyScalar(0.02))
  cam.lookAt(l); cam.rotateZ(Math.sin(t * 0.5) * 0.012); cam.updateMatrixWorld(); sky.position.copy(cam.position)
  if (first) applyLight(dawn, dir, t, TH.cfg)
  TH.update(t, dawn, dir, first)
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = first && TH.shadows; renderer.render(scene, cam)
}

// ── Yazı (film.js phrase/wrap/line/pill — bütün mövzularda eyni mətn qatı) ──
const u = Math.min(W, H) / 1080, GOLD = '#ffd27a'
const wrapTo = (words, max) => { const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best }
// Verilən zonaya (maxH hündürlük, max en) sığışacaq ən böyük şrift ölçüsünü tap — uzun ayələrdə mətni kiçildir.
const fit = (words, { font, max, maxH, lh, start, min, rtl = false }) => {
  for (let size = start; size > min; size -= 2) {
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'
    const n = wrap(words, max).length; g.restore()
    if (n * size * lh <= maxH) return size
  }
  return min
}
function phrase(words, starts, end, t, { y, size, font = 'MS', rtl = false, lh = 1.22, op = 1, max = W * 0.84, solo = GOLD }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr'
  const lines = wrap(words, max), sp = g.measureText(' ').width * (rtl ? 1 : 1.3); let n = 0, yy = y - (lines.length - 1) * size * lh / 2
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1); let x = W / 2 + (rtl ? tot / 2 : -tot / 2)
    l.forEach((w, i) => {
      const a = starts[n], b = starts[n + 1] ?? end, inn = ss(a - 0.1, a + 0.12, t), cur = inn * (1 - ss(b - 0.03, b + 0.16, t)), all = ss(starts[0] - 0.22, starts[0] + 0.06, t); n++
      g.save(); g.translate(x + (rtl ? -1 : 1) * ws[i] / 2, yy + (1 - all) * size * 0.25); const z = 1 + cur * 0.02; g.scale(z, z)
      g.globalAlpha = op * all * lerp(rtl ? 0.5 : 0.62, 1, inn); g.shadowColor = 'rgba(4,8,18,.85)'; g.shadowBlur = size * 0.42; g.shadowOffsetY = size * 0.03; g.fillStyle = '#fff'; g.fillText(w, 0, 0); g.fillText(w, 0, 0)
      if (cur > 0.02) { g.globalAlpha = op * cur; g.shadowColor = rtl ? 'rgba(255,190,80,.75)' : 'rgba(4,8,18,.6)'; g.shadowOffsetY = 0; g.fillStyle = solo; g.fillText(w, 0, 0) }
      g.restore(); x += (rtl ? -1 : 1) * (ws[i] + sp)
    }); yy += size * lh
  }
  g.restore()
}
function line(text, { y, size, font = 'MI', color = '#fff', op = 1, sp = 0, max = W * 0.86 }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = sp + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = op; g.fillStyle = color; g.shadowColor = 'rgba(4,8,18,.8)'; g.shadowBlur = size * 0.5
  wrap(text.split(' '), max).forEach((l, i) => g.fillText(l.join(' '), W / 2 + sp / 2, y + i * size * 1.4)); g.restore()
}
function pill(text, y, op) {
  if (op <= 0) return
  const s = 30 * u; g.save(); g.font = s + 'px MS'; const w = g.measureText(text).width + s * 2.2, h = s * 2.1; g.globalAlpha = op; g.beginPath(); g.roundRect(W / 2 - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = 'rgba(10,16,30,.5)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5 * u; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, y + s * 0.04); g.restore()
}

const SUB = 2, SHUTTER = 0.5 / F.fps, small = new OffscreenCanvas(W / 6 | 0, H / 6 | 0), sg = small.getContext('2d')
window.draw = (t, q = 0.93) => {
  const sh = shotsOf().find((x) => t < x[1]) || shotsOf().at(-1)
  for (let i = 0; i < SUB; i++) { world(t + (i / SUB) * SHUTTER, sh, i === 0); g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0) }
  g.globalAlpha = 1; g.filter = 'contrast(1.12) saturate(1.12)'; g.drawImage(out, 0, 0); g.filter = 'none'
  sg.filter = 'brightness(.72) contrast(2.3) blur(7px)'; sg.drawImage(out, 0, 0, small.width, small.height); sg.filter = 'none'
  g.globalAlpha = 0.26; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const band = (stops) => { const r = g.createLinearGradient(0, 0, 0, H); for (const [p, a] of stops) r.addColorStop(p, 'rgba(6,10,22,' + a + ')'); g.fillStyle = r; g.fillRect(0, 0, W, H) }
  band([[0, 0.52], [0.24, 0.3], [0.5, 0.22], [0.78, 0.36], [1, 0.58]])
  const vt = t - S.audio, vo = 1 - ss(S.voice - 0.3, S.voice, t), end = ss(S.outro, S.outro + 0.5, t)
  const top = H * (V ? 0.115 : 0.075)
  if (end < 1) { line(F.head, { y: top, size: 27 * u, font: 'MS', sp: 4 * u, color: '#f3e6c8', op: 0.92 * (1 - end) }); pill(F.verse.ref, top + 62 * u, vo * (1 - end)); pill(F.tafsir.ref, top + 62 * u, (1 - vo) * (1 - end)) }
  // ── Ayə (ərəbcə, tilavətlə sözbəsöz) — YUXARI zona, tək (tərcümə hələ görünmür) ──
  const arMaxW = W * 0.9, arZoneH = H * (V ? 0.50 : 0.46), arY = H * (V ? 0.42 : 0.44)
  const arFade = 1 - ss(S.trans - 0.25, S.trans + 0.05, t) // tərcümədən əvvəl solur
  F.verse.phrases.forEach((pp, i) => {
    const nx = F.verse.phrases[i + 1], a = pp.from - 0.3, b = nx ? nx.from - 0.3 : (S.verseEnd - S.audio) + 0.35
    if ((vt < a && i > 0) || vt >= b) return
    const op = ss(a, a + 0.35, vt) * (1 - ss(b - 0.3, b, vt)) * arFade, tt = i ? vt : vt + 0.3 * (1 - ss(0, 0.5, vt))
    if (op <= 0) return
    const arSize = u * fit(pp.ar, { font: 'AQ', max: arMaxW, maxH: arZoneH, lh: 1.75, start: V ? 150 : 150, min: 88, rtl: true })
    phrase(pp.ar, pp.arStarts, pp.to, tt, { y: arY, size: arSize, font: 'AQ', rtl: true, lh: 1.75, op, max: arMaxW })
  })
  // ── Tərcümə (Saheeh International) — ərəbcə bitəndən SONRA, tək; ORTA zona, avto-ölçü ──
  if (t >= S.trans - 0.1 && t < S.voice) {
    const enAll = F.verse.phrases.flatMap((pp) => pp.en), enMaxW = W * (V ? 0.84 : 0.72), enZoneH = H * (V ? 0.50 : 0.46), enLh = 1.3
    const twin = Math.max(0.1, S.voice - S.trans), estep = Math.min(0.3, twin * 0.72 / enAll.length)
    const op = ss(S.trans, S.trans + 0.4, t) * (1 - ss(S.voice - 0.5, S.voice - 0.15, t))
    const enSize = u * fit(enAll, { font: 'MS', max: enMaxW, maxH: enZoneH, lh: enLh, start: V ? 74 : 70, min: 40 })
    phrase(enAll, enAll.map((_, j) => j * estep), twin, t - S.trans, { y: H * 0.5, size: enSize, lh: enLh, op, max: enMaxW })
  }
  const nar = t - S.voice
  for (const c of F.tafsir.chunks) if (nar >= c.from - 0.1 && nar < c.to) phrase(c.words, c.starts, c.end, nar, { y: H * (V ? 0.52 : 0.82), size: u * (V ? 72 : 64), op: 1 - ss(c.to - 0.12, c.to, nar), max: W * (V ? 0.82 : 0.76) })
  if (end > 0) {
    g.fillStyle = 'rgba(6,10,22,' + 0.5 * end + ')'; g.fillRect(0, 0, W, H)
    line(F.brand, { y: H * 0.4, size: 112 * u, font: 'MS', sp: -3 * u, op: end }); line(F.url, { y: H * 0.4 + 100 * u, size: 38 * u, color: GOLD, op: end })
    F.credit.forEach((c, i) => line(c, { y: H * (V ? 0.6 : 0.72) + i * 42 * u, size: 25 * u, color: '#d9d4ca', op: end }))
  }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, H - 6 * u, W, 6 * u); g.fillStyle = GOLD; g.fillRect(0, H - 6 * u, W * clamp(t / S.total), 6 * u)
  return out.toDataURL('image/jpeg', q)
}
const shotsOf = () => TH.shots
window.ready = true
