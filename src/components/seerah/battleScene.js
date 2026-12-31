// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri — three.js səhnəsi (Stage3D → mount). Bax: BattleMap.jsx, choreo.js
//
// • Relyef: hazır şəkil (public/images/seerah-map) + hündürlük cədvəli → 181×113 nöqtəli səth; kənarında yan divar.
// • Dəstələr — InstancedMesh nöqtələr (insan / heyvan təsviri YOXDUR); oxlar relyefin üstünə sərilən lentlər;
//   toz, külək, ocaq — bir-iki çəkiliş çağırışı. Nöqtələr yeni vəziyyətə yumşaq axır, addım geri gedəndə də sıçramır.
// • Kadr yalnız nəsə tərpənəndə çəkilir (stageCore.onFrame) — addım bitəndə GPU dayanır.
// • Döndərmə: üfüqi sürüşdürmə. touch-action: pan-y — şaquli sürüşmə səhifənindir, xəritə onu tutmur;
//   yaxınlaşdırma iki barmaqla və ya düymə ilə. Siçanla şaquli sürüşdürmə baxış bucağını dəyişir. Çarx — səhifənindir.
// • Etiketlər HTML-dir (oxunaqlı, dilə görə); yerləri kadr başına bir dəfə yazılır, ölçü yalnız yaradılanda oxunur.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'
import { makeStage, disposeScene, dragOn, isCoarse, clamp } from '../space3d/stageCore'
import { WORLD, filmOf, groupAt, dotAt, arrowAt, lightAt, labelsAt, sideColor, ss } from './choreo'
import { GRID, HMIN, HMAX, reliefUrl, heightUrl } from './mapData'
import { SEERAH_MAPS } from '../../data/seerahMaps'

const K = 100, ELEV = 3.1, CX = WORLD.w / 2, CY = WORLD.h / 2   // 1 vahid = 100 dünya vahidi
const FOV = 34, PITCH = 54
const rad = (d) => d * Math.PI / 180
// xətti (linear) rəng fəzasında çarpanlar
const DAY = new THREE.Color(1, 1, 1), DUSK = new THREE.Color(0.95, 0.62, 0.4), NIGHT = new THREE.Color(0.13, 0.18, 0.4)
const tintOf = (v, out) => (v <= 1 ? out.copy(DAY).lerp(DUSK, clamp(v, 0, 1)) : out.copy(DUSK).lerp(NIGHT, clamp(v - 1, 0, 1)))

/** Relyef şəkli + hündürlük; alınmasa xəta → Stage3D statik xəritədə qalır */
export async function loadRelief(id) {
  const [tex, data] = await Promise.all([
    new THREE.TextureLoader().loadAsync(reliefUrl(id)),
    fetch(heightUrl(id)).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }),
  ])
  const raw = atob(data.h)
  if (raw.length !== GRID.nx * GRID.ny) throw new Error('hündürlük cədvəli')
  const h = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) h[i] = (HMIN + raw.charCodeAt(i) / 255 * (HMAX - HMIN)) * ELEV
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return { tex, h }
}

function terrain(scene, { tex, h }) {
  const { nx, ny } = GRID
  const g = new THREE.PlaneGeometry(WORLD.w / K, WORLD.h / K, nx - 1, ny - 1); g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, h[i])
  const mat = new THREE.MeshBasicMaterial({ map: tex })
  scene.add(new THREE.Mesh(g, mat))
  // Yan divar: xəritə masa üstündəki relyef maketi kimi görünür
  const ring = []
  for (let i = 0; i < nx; i++) ring.push(i)
  for (let j = 1; j < ny; j++) ring.push(j * nx + nx - 1)
  for (let i = nx - 2; i >= 0; i--) ring.push((ny - 1) * nx + i)
  for (let j = ny - 2; j >= 0; j--) ring.push(j * nx)
  const pos = [], col = [], idx = [], a = new THREE.Color('#8d6a44'), b = new THREE.Color('#4a3421')
  ring.forEach((v, k) => {
    pos.push(p.getX(v), h[v], p.getZ(v), p.getX(v), -0.9, p.getZ(v)); col.push(a.r, a.g, a.b, b.r, b.g, b.b)
    if (k) { const q = k * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1) }
  })
  const s = new THREE.BufferGeometry()
  s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.setIndex(idx)
  const side = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
  scene.add(new THREE.Mesh(s, side))
  const at = (x, y) => {   // dünya (x, y) → səthin hündürlüyü (iki xətli)
    const fx = clamp(x / WORLD.w, 0, 1) * (nx - 1), fy = clamp(y / WORLD.h, 0, 1) * (ny - 1)
    const i = Math.min(nx - 2, fx | 0), j = Math.min(ny - 2, fy | 0), u = fx - i, v = fy - j, o = j * nx + i
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + nx] * (1 - u) + h[o + nx + 1] * u) * v
  }
  return { at, mats: [mat, side] }
}

// Relyefin üstünə sərilən ox: tünd kənar + rəngli lent + uc. Uzanma drawRange ilə.
function makeArrow(scene, a, at) {
  const n = a.line.length, V = (x, y, lift) => [(x - CX) / K, at(x, y) + lift, (y - CY) / K]
  const dir = a.line.map((q, i) => { const p = a.line[Math.max(0, i - 1)], r = a.line[Math.min(n - 1, i + 1)], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; return [(r[0] - p[0]) / l, (r[1] - p[1]) / l] })
  const strip = (w, lift, color) => {
    const pos = [], idx = []
    for (let i = 0; i < n; i++) {
      const [x, y] = a.line[i], [dx, dy] = dir[i]
      for (const s of [-1, 0, 1]) pos.push(...V(x - dy * s * w / 2, y + dx * s * w / 2, lift))
      if (i && !(a.dashed && i % 4 === 3)) { const q = i * 3; for (const c of [0, 1]) idx.push(q - 3 + c, q + c, q - 2 + c, q - 2 + c, q + c, q + 1 + c) }
      else if (i) idx.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)   // qırıq xəttin boşluğu (hissə başına indeks sayı sabit qalsın)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    m.frustumCulled = false; scene.add(m)
    return m
  }
  const c = new THREE.Color(sideColor(a.side)), dark = c.clone().multiplyScalar(0.35)
  const rim = strip(a.w + 12, 0.1, dark), body = strip(a.w, 0.13, c)
  rim.renderOrder = 2; body.renderOrder = 3
  const head = (w, color, order) => {
    const s = new THREE.Shape([new THREE.Vector2(w * 1.9, 0), new THREE.Vector2(-w * 0.5, w * 1.4), new THREE.Vector2(-w * 0.5, -w * 1.4)])
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    m.geometry.rotateX(-Math.PI / 2); m.renderOrder = order; scene.add(m)
    return m
  }
  const parts = [rim, body], heads = [head((a.w + 9) / K, dark, 4), head(a.w / K, c, 5)]
  return {
    set(k, op) {
      const on = op > 0.01 && k > 0
      for (const m of [...parts, ...heads]) { m.visible = on; m.material.opacity = op * 0.95 }
      if (!on) return
      const i = clamp(Math.round(k * (n - 1)), 2, n - 1), [x, y] = a.line[i], [dx, dy] = dir[i]
      for (const m of parts) m.geometry.setDrawRange(0, i * 12)
      heads.forEach((m, q) => { m.position.set((x - CX) / K, at(x, y) + 0.2 + q * 0.03, (y - CY) / K); m.rotation.y = -Math.atan2(dy, dx) })
    },
  }
}

// Yumşaq dairəvi zərrəciklər (toz, ocaq): ölçü və şəffaflıq nöqtə başına
function makeSoft(scene, n, additive) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(sz, 1)); g.setAttribute('al', new THREE.BufferAttribute(al, 1))
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { c: { value: new THREE.Color(additive ? '#ff9a3c' : '#f4e8cd') }, px: { value: 1 } },
    vertexShader: 'attribute float size; attribute float al; varying float v; uniform float px; void main(){ v = al; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * px / -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; varying float v; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = v * pow(max(0.0, 1.0 - d), 1.4); if (a < 0.004) discard; gl_FragColor = vec4(c, a); }',
  })
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = additive ? 7 : 6; scene.add(o)
  return { o, m, pos, sz, al, flush() { for (const k of ['position', 'size', 'al']) g.attributes[k].needsUpdate = true } }
}

export function mount(host, id, relief, params, { onLost }) {
  const { steps, below } = SEERAH_MAPS[id]
  const scene = new THREE.Scene()
  // Fon mövzudan gəlir (--srm-sky, SeerahMap3D.css); tünd / işıqlı dəyişəndə yenilənir
  const sky = () => { scene.background = new THREE.Color(getComputedStyle(host).getPropertyValue('--srm-sky').trim() || '#e4dcc9') }
  sky()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200)
  const land = terrain(scene, relief)
  const hemi = new THREE.HemisphereLight('#fff6e4', '#8b6a48', 2.2), sun = new THREE.DirectionalLight('#fff0d2', 1.9)
  sun.position.set(-8, 14, -6); scene.add(hemi, sun)

  // ── Nöqtələr: eyni adlı dəstə bütün filmlərdə eyni nöqtələrdir ──
  const films = [...new Set(steps.map(s => s.film))].map(filmOf)
  const pool = new Map()
  for (const f of films) for (const g of f.groups) { const p = pool.get(g.id); if (p) p.n = Math.max(p.n, g.offs.length); else pool.set(g.id, { n: g.offs.length, side: g.side }) }
  let N = 0
  for (const p of pool.values()) { p.at = N; N += p.n }
  const cur = new Float32Array(N * 3), goal = new Float32Array(N * 3)   // x, y, ölçü (0 — gizli)
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshLambertMaterial(), N)
  const shade = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1e140a', transparent: true, opacity: 0.38, depthWrite: false }), N)
  dots.frustumCulled = shade.frustumCulled = false; shade.renderOrder = 1
  const c0 = new THREE.Color()
  for (const p of pool.values()) for (let k = 0; k < p.n; k++) dots.setColorAt(p.at + k, c0.set(sideColor(p.side)).multiplyScalar(0.92 + (k * 37 % 17) / 100))
  scene.add(shade, dots)
  const arrows = new Map(films.map(f => [f.id, f.arrows.map(a => ({ a, m: makeArrow(scene, a, land.at) }))]))

  // ── Nəbz halqaları, toz, ocaq, külək ──
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 6; scene.add(m); return m })
  const DN = 70, dust = makeSoft(scene, DN, false), seeds = Array.from({ length: DN }, (_, i) => [1, 2, 3, 4].map(k => { const v = Math.sin(i * 12.9898 * k + k * 78.233) * 43758.5453; return v - Math.floor(v) }))
  const FN = Math.max(1, ...films.map(f => f.fires.length)), fire = makeSoft(scene, FN, true)
  const WN = 110, wPos = new Float32Array(WN * 6), wGeo = new THREE.BufferGeometry(); wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3))
  const wind = new THREE.LineSegments(wGeo, new THREE.LineBasicMaterial({ color: '#e8eefc', transparent: true, opacity: 0, depthWrite: false })); wind.frustumCulled = false; wind.visible = false; scene.add(wind)

  // ── Etiketlər ──
  const layer = document.createElement('div'); layer.className = 'srm-labels'; host.appendChild(layer)
  const labs = new Map()
  const labelEl = (l) => {
    let o = labs.get(l.key)
    if (o) return o
    const el = document.createElement('span')
    el.className = `srm-lab srm-lab--${l.flag ? `flag is-${l.side}${l.down ? ' is-down' : ''}` : l.region ? 'region' : 'place'}`
    el.dir = 'auto'; el.textContent = prm.words[l.text] || l.text; layer.appendChild(el)
    o = { el, w: el.offsetWidth, h: el.offsetHeight, op: -1, slot: 0 }
    labs.set(l.key, o)
    return o
  }

  // ── Vəziyyət ──
  let clock = 0, prm = params, step = null, film = films[0], t = 0, playing = false, dirty = true
  let W = 1, H = 1, light = 0, lightGoal = 0, dustK = 1   // dustK — addım bitəndə toz havada donmur, dağılır
  const cam = { x: CX, y: CY, d: 30, yaw: 0, pitch: PITCH }, to = { ...cam }
  let uYaw = 0, uPitch = 0, uZoom = 1, first = true

  // Kamera məsafəsi: view-un eni, həm də (perspektivdə qısalmış) hündürlüyü kadra sığır
  const aim = () => {
    const [x, y, w0] = step.view, w = w0 * (camera.aspect < 1.1 ? 0.88 : 1), v = Math.tan(rad(FOV) / 2), pitch = clamp(PITCH + uPitch, 24, 86)
    const dw = w / K / 2 / (v * camera.aspect), dh = w * 0.6 / K * Math.sin(rad(pitch)) / 2 / v
    to.x = x; to.y = y; to.yaw = rad(step.yaw + uYaw); to.pitch = pitch
    to.d = clamp(Math.max(dw, dh) * 1.06 / uZoom, 7, 90)
  }
  const start = () => {
    step = steps[prm.step]; film = filmOf(step.film)
    t = film.T(step.from); playing = true; clock = 0; uYaw = uPitch = 0; uZoom = 1
    aim()
  }

  function setGoals() {
    for (const p of pool.values()) for (let k = 0; k < p.n; k++) goal[(p.at + k) * 3 + 2] = 0
    for (const g of film.groups) {
      const p = pool.get(g.id), s = groupAt(g, t), a = step.hide?.includes(g.id) ? 0 : s.a ?? 1
      for (let k = 0; k < p.n; k++) {
        const o = (p.at + k) * 3
        if (k < g.offs.length) { const q = dotAt(g, s, k); goal[o] = q[0]; goal[o + 1] = q[1]; goal[o + 2] = ss(0, 0.6, a) }
        else { goal[o] = s.x; goal[o + 1] = s.y }
      }
    }
  }
  const m4 = new THREE.Matrix4()
  function moveDots(dt) {
    const k = first ? 1 : 1 - Math.exp(-dt * 7), upx = cam.d * 2 * Math.tan(rad(FOV) / 2) / H * K   // dünya vahidi / CSS piksel
    const R = clamp(upx * 3, 9, 13) / K
    let busy = false
    for (let i = 0; i < N; i++) {
      const o = i * 3
      if (cur[o + 2] < 0.02 && goal[o + 2] > 0) { cur[o] = goal[o]; cur[o + 1] = goal[o + 1] }   // yeni görünən nöqtə öz yerində böyüyür
      for (let c = 0; c < 3; c++) { const d = goal[o + c] - cur[o + c]; if (Math.abs(d) > (c === 2 ? 0.01 : 0.4)) { cur[o + c] += d * k; busy = true } else cur[o + c] = goal[o + c] }
      const s = R * cur[o + 2], x = (cur[o] - CX) / K, z = (cur[o + 1] - CY) / K, y = s ? land.at(cur[o], cur[o + 1]) : 0
      m4.makeScale(s, s * 0.9, s); m4.setPosition(x, y + s * 0.5, z); dots.setMatrixAt(i, m4)
      m4.makeScale(s * 1.35, 1, s * 1.35); m4.setPosition(x + s * 0.35, y + 0.05, z + s * 0.4); shade.setMatrixAt(i, m4)
    }
    dots.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true
    return busy
  }
  function effects() {
    for (const [fid, list] of arrows) for (const { a, m } of list) { const s = fid === film.id ? arrowAt(a, t) : { k: 0, op: 0 }; m.set(s.k, s.op) }
    rings.forEach((r, i) => {
      const live = film.pulses.filter(p => t >= p.t && t < p.t + 1.8), p = live[i]
      r.visible = !!p
      if (!p) return
      const k = (t - p.t) / 1.8, q = p.r * (0.3 + k) / K
      r.position.set((p.x - CX) / K, land.at(p.x, p.y) + 0.2, (p.y - CY) / K); r.scale.set(q, 1, q); r.material.color.set(p.color); r.material.opacity = (1 - k) * 0.95
    })
    const d = film.dust[0]; let any = false
    if (d && dustK > 0 && t > d.t0 && t < d.t1 + 2.6) for (let i = 0; i < DN; i++) {
      const [a, b, c, e] = seeds[i], age = t - (d.t0 + (d.t1 - d.t0) * a), k = age / 2.6, on = k > 0 && k < 1
      dust.al[i] = on ? Math.sin(k * Math.PI) * 0.5 * dustK : 0
      if (!on) continue
      any = true
      const x = d.x + (b - 0.5) * d.w, y = d.y + (c - 0.5) * d.h
      dust.pos.set([(x - CX) / K, land.at(x, y) + 0.15 + k * 0.7, (y - CY) / K], i * 3); dust.sz[i] = d.r / K * (0.9 + k * 1.8) * (0.7 + e * 0.6) * 2
    }
    dust.o.visible = any; if (any) dust.flush()
    const night = clamp(light - 1, 0, 1)
    fire.o.visible = night > 0.05 && film.fires.length > 0
    if (fire.o.visible) {
      film.fires.forEach((q, i) => { fire.pos.set([(q.x - CX) / K, land.at(q.x, q.y) + 0.15, (q.y - CY) / K], i * 3); fire.sz[i] = 2.2 * (0.9 + 0.1 * Math.sin(t * 9 + i * 3)); fire.al[i] = night * (1 - ss(q.t1, q.t1 + 1.5, t)) })
      for (let i = film.fires.length; i < FN; i++) fire.al[i] = 0
      fire.flush()
    }
    const w = film.wind[0], e = w ? ss(w.t0, w.t0 + 1.5, t) * (1 - ss(w.t1 - 1.5, w.t1, t)) : 0
    wind.visible = e > 0.01
    if (wind.visible) {
      wind.material.opacity = e * 0.55
      const an = rad(w.angle), dx = Math.cos(an), dy = Math.sin(an)
      for (let i = 0; i < WN; i++) {
        const [a, b, c] = seeds[i % DN], q = ((a + i * 0.0137 + t * (0.28 + c * 0.2)) % 1) * WORLD.w, x = q * dx, y = ((b + i * 0.173) % 1) * (WORLD.h - 500) + 100 + q * dy * 0.4, l = 90 + c * 170, z = land.at(x, y) + 0.5 + c * 1.1
        wPos.set([(x - CX) / K, z, (y - CY) / K, (x - l * dx - CX) / K, z, (y - l * dy - CY) / K], i * 6)
      }
      wGeo.attributes.position.needsUpdate = true
    }
  }

  // Yazılar: əvvəl bayraqlar (dəstə adı və sayı), sonra yer adları; üst-üstə düşən bir pillə yuxarı / aşağı çəkilir
  const v3 = new THREE.Vector3()
  const TRY = [0, -1, 1, -2]
  function placeLabels() {
    const list = labelsAt(film, t, step, below), boxes = [], seen = new Set()
    for (const l of list) {
      if (!prm.words[l.text] || seen.has(l.key)) continue
      const o = labelEl(l)
      v3.set((l.x - CX) / K, land.at(l.x, l.y) + (l.flag ? 0.35 : 0.1), (l.y - CY) / K).project(camera)
      const px = (v3.x + 1) / 2 * W, py = (1 - v3.y) / 2 * H
      if (v3.z > 1 || px < -30 || px > W + 30 || py < -10 || py > H + 20) continue
      const x = clamp(px - o.w / 2, 4, Math.max(4, W - o.w - 4)), y0 = l.down ? py + 14 : l.flag ? py - o.h - 10 : py - o.h / 2
      const order = o.slot ? [o.slot, ...TRY.filter(s => s !== o.slot)] : TRY   // əvvəlki pillədə qalmağa çalışır (titrəmə olmasın)
      for (const s of order) {
        const y = clamp(y0 + s * (o.h + 3), 4, H - o.h - 4)
        if (boxes.some(b => x < b[2] + 3 && x + o.w > b[0] - 3 && y < b[3] + 2 && y + o.h > b[1] - 2)) continue
        boxes.push([x, y, x + o.w, y + o.h]); o.slot = s; seen.add(l.key)
        o.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        break
      }
    }
    for (const [k, o] of labs) { const op = seen.has(k) ? 1 : 0; if (op !== o.op) { o.el.style.opacity = op; o.op = op } }
  }

  const tint = new THREE.Color(), ratio = Math.min(isCoarse() ? 1.5 : 2, window.devicePixelRatio || 1)   // makeStage ilə eyni hədd
  const st = makeStage(host, {
    onLost, tone: false,
    onResize(w, h) {
      W = w; H = h; camera.aspect = w / h; camera.updateProjectionMatrix()
      dust.m.uniforms.px.value = fire.m.uniforms.px.value = h * ratio / (2 * Math.tan(rad(FOV) / 2))
      dirty = true
      if (step) aim()
    },
    onFrame(dt) {
      if (!step) return false
      if (playing) {
        // Öz saatı: zəif cihazda kadr az olsa da addım vaxtında bitir (stageCore dt-ni 0.05-də kəsir)
        const t1 = film.T(step.to), now = performance.now(), real = clock ? Math.min(0.25, (now - clock) / 1000) : dt
        clock = now
        t = Math.min(t1, t + real * (t1 - film.T(step.from)) / step.sec)
        if (t >= t1) playing = false
        dustK = 1; setGoals(); lightGoal = lightAt(film, t)
      }
      if (!playing) dustK = Math.max(0, dustK - dt * 0.8)
      const busy = moveDots(dt), k = first ? 1 : 1 - Math.exp(-dt * 3.2)
      let moving = false
      for (const f of ['x', 'y', 'd', 'yaw', 'pitch']) {
        const d = to[f] - cam[f], eps = f === 'x' || f === 'y' ? 0.5 : f === 'pitch' ? 0.05 : f === 'd' ? 0.01 : 0.0008
        if (Math.abs(d) > eps) { cam[f] += d * k; moving = true } else cam[f] = to[f]
      }
      light += (lightGoal - light) * (first ? 1 : 1 - Math.exp(-dt * 4))
      const dimming = Math.abs(lightGoal - light) > 0.004
      tintOf(light, tint); for (const m of land.mats) m.color.copy(tint)
      hemi.intensity = 2.2 - 0.8 * light; sun.intensity = 1.9 - 0.8 * light
      const p = rad(cam.pitch), tx = (cam.x - CX) / K, tz = (cam.y - CY) / K, ty = 1.2
      camera.position.set(tx + Math.sin(cam.yaw) * Math.cos(p) * cam.d, ty + Math.sin(p) * cam.d, tz + Math.cos(cam.yaw) * Math.cos(p) * cam.d)
      camera.lookAt(tx, ty, tz); camera.updateMatrixWorld()
      effects(); placeLabels()
      if (prm.north?.current) prm.north.current.style.transform = `rotate(${(cam.yaw * 180 / Math.PI).toFixed(1)}deg)`
      st.renderer.render(scene, camera)
      first = false
      const again = playing || busy || moving || dimming || dirty || dust.o.visible
      dirty = false
      return again
    },
  })
  const kick = () => st.kick()

  // ── Jestlər ──
  st.el.style.touchAction = 'pan-y'
  let pinch = 0, finger = false
  const onDown = (e) => { finger = e.pointerType === 'touch' }
  const undrag = dragOn(st.el, (dx, dy) => {
    if (pinch) return
    uYaw -= dx * 0.28
    if (!finger) uPitch = clamp(uPitch + dy * 0.2, 24 - PITCH, 86 - PITCH)
    aim(); kick()
  })
  const zoomBy = (q) => { uZoom = clamp(uZoom * q, 0.7, 3); aim(); kick() }
  const gap = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
  const tStart = (e) => { if (e.touches.length === 2) { pinch = gap(e); e.preventDefault() } }
  const tMove = (e) => { if (pinch && e.touches.length === 2) { e.preventDefault(); const g = gap(e); zoomBy(g / pinch); pinch = g } }
  const tEnd = (e) => { if (e.touches.length < 2) pinch = 0 }
  st.el.addEventListener('pointerdown', onDown, true)
  st.el.addEventListener('touchstart', tStart, { passive: false }); st.el.addEventListener('touchmove', tMove, { passive: false })
  st.el.addEventListener('touchend', tEnd); st.el.addEventListener('touchcancel', tEnd)

  const theme = new MutationObserver(() => { sky(); dirty = true; kick() })
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  start(); kick()
  return {
    update(p) {
      const old = prm; prm = p
      if (p.words !== old.words) { layer.replaceChildren(); labs.clear() }
      if (p.step !== old.step || p.replay !== old.replay) start()
      if (p.cmd !== old.cmd && p.cmd) {
        const c = p.cmd.type
        if (c === 'left') uYaw += 30
        if (c === 'right') uYaw -= 30
        if (c === 'in') uZoom = clamp(uZoom * 1.3, 0.7, 3)
        if (c === 'out') uZoom = clamp(uZoom / 1.3, 0.7, 3)
        if (c === 'north') { uYaw = -step.yaw; uPitch = 0; uZoom = 1 }
        aim()
      }
      dirty = true; kick()
    },
    dispose() {
      theme.disconnect(); undrag(); st.el.removeEventListener('pointerdown', onDown, true)
      st.el.removeEventListener('touchstart', tStart); st.el.removeEventListener('touchmove', tMove); st.el.removeEventListener('touchend', tEnd); st.el.removeEventListener('touchcancel', tEnd)
      layer.remove(); disposeScene(scene); st.dispose()
    },
  }
}
