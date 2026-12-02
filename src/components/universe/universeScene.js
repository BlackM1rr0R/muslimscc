// ═══════════════════════════════════════════════════════
// /universe-to-kaaba — three.js səhnəsi: 7 kiçik səhnə, hər biri öz miqyasında; qonşu ikisi çarpaz keçidlə
// (ikincisi render hədəfinə çəkilib üstə qoyulur), ona görə yaxınlaşma fasiləsiz görünür.
// • Yer kürəsi: QiblaGlobe-un quru məlumatı (loadLand — world-atlas land-110m), Kəbə: Kaaba3D-nin modeli (buildScene).
// • Ulduz, qalaktika və orbitlər sxematikdir (orbitlərin məsafəsi loqarifmik); Məkkə relyefi şərtidir — şəhər xəritəsi deyil.
// • Hər səhnə: { scene, camera, at(s) } — s ∈ [-1, 1], 0 = həmin pillənin öz görünüşü.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'
import { geoEquirectangular, geoPath, geoGraticule10 } from 'd3-geo'
import { loadLand } from '../QiblaGlobe'
import { buildScene as buildKaaba } from '../media/Kaaba3D'
import { makeStage, disposeScene, isCoarse, smooth, clamp } from '../space3d/stageCore'
import { MAKKAH, UV_LAST } from './uvData'

// Təkrarlanan təsadüf — hər açılışda eyni göy
function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296 } }
const Z = new THREE.Vector3(0, 0, 0)

// Yumru nöqtə (kvadrat yox)
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d'), rg = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  rg.addColorStop(0, '#fff'); rg.addColorStop(0.45, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = rg; g.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(c)
}
function points(n, fn, size, opacity = 0.9) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color()
  for (let i = 0; i < n; i++) { const p = fn(i, c); pos.set(p, i * 3); col.set([c.r, c.g, c.b], i * 3) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return new THREE.Points(g, new THREE.PointsMaterial({ size, map: dotTexture(), vertexColors: true, transparent: true, opacity, depthWrite: false, sizeAttenuation: true }))
}
function base(bg) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg)
  return { scene, camera: new THREE.PerspectiveCamera(45, 1, 0.05, 2000) }
}
/** Sadə yaxınlaşma: məsafə d·k^(−s), hədəf from → to */
function zoomer({ camera }, { d, k, dir, from = Z, to = Z }) {
  const t = new THREE.Vector3(), dv = new THREE.Vector3(...dir).normalize()
  return (s) => {
    t.lerpVectors(from, to, smooth(-0.1, 0.7, s))
    camera.position.copy(dv).multiplyScalar(d * Math.pow(k, -s)).add(t)
    camera.lookAt(t)
  }
}

function cosmos() {
  const o = base('#04060f'), r = rng(7)
  // Qalaktikalar lifləri xatırladan zəncirlərdə — şərti
  const nodes = Array.from({ length: 46 }, () => new THREE.Vector3().randomDirection().multiplyScalar(0))
  nodes.forEach(v => v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).multiplyScalar(26))
  const v = new THREE.Vector3()
  o.scene.add(points(isCoarse() ? 3500 : 7000, (i, c) => {
    const a = nodes[Math.floor(r() * nodes.length)], b = nodes[Math.floor(r() * 8 + (i % 38))]
    v.lerpVectors(a, b, r()).add({ x: (r() - 0.5) * 2.4, y: (r() - 0.5) * 2.4, z: (r() - 0.5) * 2.4 })
    c.set(r() < 0.6 ? '#b9c7ff' : r() < 0.5 ? '#ffe3b0' : '#ffffff')
    return [v.x, v.y, v.z]
  }, 0.42))
  o.at = zoomer(o, { d: 46, k: 5, dir: [0.2, 0.25, 1] })
  return o
}

const SUN = new THREE.Vector3(8 / 15 * 10, 0, 0)   // Günəş mərkəzdən ~8 kpk, diskin radiusu ~15 kpk (NASA)
function galaxy() {
  const o = base('#04060f'), r = rng(21)
  o.scene.add(points(isCoarse() ? 6000 : 12000, (i, c) => {
    const bulge = i % 6 === 0
    const R = bulge ? Math.pow(r(), 2) * 2.2 : 1 + Math.pow(r(), 0.8) * 9
    const arm = (i % 4) * (Math.PI / 2)
    const a = bulge ? r() * 6.283 : arm + R * 0.42 + (r() - 0.5) * (0.25 + 1.6 / R)
    c.set(bulge ? '#ffdca0' : r() < 0.5 ? '#a9bdff' : '#fff2dc')
    return [Math.cos(a) * R, (r() - 0.5) * (bulge ? 1.2 : 0.35), Math.sin(a) * R]
  }, 0.14))
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd76a' }))
  m.position.copy(SUN); o.scene.add(m)
  o.at = zoomer(o, { d: 24, k: 14, dir: [0.15, 0.9, 1], to: SUN })
  return o
}

const ORBITS = [0.39, 0.72, 1, 1.52, 5.2, 9.5, 19.2, 30]   // AV; səhnədə loqarifmik
const orbR = (au) => 1 + Math.log(au / 0.39) / Math.log(30 / 0.39) * 9
function solar() {
  const o = base('#04060f'), r = rng(5)
  o.scene.add(points(1400, (i, c) => { const p = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(60 + r() * 60); c.set('#cfd8ff'); return [p.x, p.y, p.z] }, 0.35, 0.8))
  o.scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), new THREE.MeshBasicMaterial({ color: '#ffd76a' })))
  const earth = new THREE.Vector3()
  ORBITS.forEach((au, i) => {
    const R = orbR(au), pts = []
    for (let k = 0; k <= 128; k++) { const a = (k / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)) }
    o.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: i === 2 ? '#7cc0f5' : '#56648f', transparent: true, opacity: i === 2 ? 0.95 : 0.6 })))
    const a = 0.9 + i * 1.7
    const p = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)
    const pl = new THREE.Mesh(new THREE.SphereGeometry(i === 2 ? 0.16 : 0.12 + (i > 3 && i < 6 ? 0.12 : 0), 18, 14), new THREE.MeshBasicMaterial({ color: ['#c9b29a', '#e8cf9f', '#5aa7e6', '#d9825b', '#d9b48a', '#e3cf9a', '#a8d8dc', '#6f8fe0'][i] }))
    pl.position.copy(p); o.scene.add(pl)
    if (i === 2) earth.copy(p)
  })
  o.at = zoomer(o, { d: 24, k: 12, dir: [0.1, 0.75, 1], to: earth })
  return o
}

/** Quru → düzbucaqlı (equirectangular) tekstura: bütün kürə və ya [lon0, lat0, lon1, lat1] parçası */
function landTexture(land, w, h, box, dark) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')
  const [x0, y0, x1, y1] = box
  const k = w / ((x1 - x0) * Math.PI / 180)
  const proj = geoEquirectangular().scale(k).translate([w / 2 - ((x0 + x1) / 2) * Math.PI / 180 * k, h / 2 + ((y0 + y1) / 2) * Math.PI / 180 * k]).precision(0.2)
  const path = geoPath(proj, g)
  g.fillStyle = dark ? '#123a63' : '#1d4f7d'; g.fillRect(0, 0, w, h)
  if (land) {
    g.beginPath(); path(land); g.fillStyle = dark ? '#8f9a5f' : '#cdb07a'; g.fill()
    g.strokeStyle = 'rgba(255,245,215,.55)'; g.lineWidth = w > 1500 ? 1.2 : 2; g.stroke()
  }
  g.beginPath(); path(geoGraticule10()); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.stroke()
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

function earth() {
  const o = base('#050914'), r = rng(9)
  o.scene.add(points(1200, (i, c) => { const p = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(40 + r() * 40); c.set('#cfd8ff'); return [p.x, p.y, p.z] }, 0.22, 0.8))
  const mat = new THREE.MeshStandardMaterial({ color: '#2b5f8f', roughness: 0.8 })
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat); o.scene.add(globe)
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.03, 48, 32), new THREE.MeshBasicMaterial({ color: '#8fc6ff', transparent: true, opacity: 0.14, side: THREE.BackSide })); o.scene.add(halo)
  o.scene.add(new THREE.HemisphereLight('#ffffff', '#31507c', 1.5))
  const sun = new THREE.DirectionalLight('#fff4dc', 1.8); sun.position.set(2, 2, 3); o.scene.add(sun)
  // Nişan: Məkkənin koordinatı (Yer mərkəzli iddia yoxdur — sadəcə yer)
  const la = MAKKAH.lat * Math.PI / 180, lo = MAKKAH.lon * Math.PI / 180
  const p = new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd35c' })); pin.position.copy(p).multiplyScalar(1.004); globe.add(pin)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.032, 32), new THREE.MeshBasicMaterial({ color: '#ffd35c', side: THREE.DoubleSide })); ring.position.copy(p).multiplyScalar(1.006); ring.lookAt(p.clone().multiplyScalar(3)); globe.add(ring)
  const yaw = -Math.atan2(p.x, p.z)
  const tgt = new THREE.Vector3(0, p.y, Math.hypot(p.x, p.z))
  const dir = new THREE.Vector3(), tt = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0.12, 1).normalize()
  o.at = (s) => {
    globe.rotation.y = yaw - (1 - smooth(-1, 0.1, s)) * 1.5
    const f = smooth(-0.2, 0.7, s)
    dir.lerpVectors(fwd, tgt, f).normalize()
    tt.copy(tgt).multiplyScalar(f)
    o.camera.position.copy(tt).addScaledVector(dir, 2.9 * Math.pow(5, -s) * (1 - 0.35 * f) + 0.001)
    o.camera.near = 0.005; o.camera.updateProjectionMatrix()
    o.camera.lookAt(tt)
  }
  o.setLand = (land) => { mat.color.set('#ffffff'); mat.map = landTexture(land, 2048, 1024, [-180, -90, 180, 90], true); mat.needsUpdate = true }
  return o
}

// Ərəbistan parçası: 1 vahid = 1° (enlikdə cos ilə); Məkkə başlanğıcda
const BOX = [0, -18, 90, 60], CK = Math.cos(22 * Math.PI / 180)
function arabia() {
  const o = base('#123a63')
  const mat = new THREE.MeshBasicMaterial({ color: '#cdb07a' })
  const pl = new THREE.Mesh(new THREE.PlaneGeometry((BOX[2] - BOX[0]) * CK, BOX[3] - BOX[1]), mat)
  pl.position.set(((BOX[0] + BOX[2]) / 2 - MAKKAH.lon) * CK, (BOX[1] + BOX[3]) / 2 - MAKKAH.lat, 0); o.scene.add(pl)
  const pin = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 40), new THREE.MeshBasicMaterial({ color: '#7a1f12' })); pin.position.z = 0.02; o.scene.add(pin)
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#141414' })); dot.position.z = 0.02; o.scene.add(dot)
  // s=0: yarımada çərçivədə (mərkəzi ~ 46°E 21°N), sonra Məkkəyə
  const mid = new THREE.Vector3((46 - MAKKAH.lon) * CK, 0, 0), t = new THREE.Vector3()
  o.at = (s) => {
    t.lerpVectors(Z, mid, smooth(-0.75, -0.1, s) * (1 - smooth(0.05, 0.6, s)))
    const d = 28 * Math.pow(s < 0 ? 1.6 : 26, -s)
    o.camera.position.set(t.x, t.y - d * 0.22 * smooth(0, 1, s), d)
    o.camera.lookAt(t)
    const k = clamp(d / 28, 0.04, 1); pin.scale.setScalar(k); dot.scale.setScalar(k)
  }
  o.setLand = (land) => { mat.color.set('#ffffff'); mat.map = landTexture(land, 2048, Math.round(2048 * 78 / 90), BOX, false); mat.needsUpdate = true }
  return o
}

function makkah() {
  const o = base('#d8c7a6')
  o.scene.fog = new THREE.Fog('#d8c7a6', 16, 46)
  const g = new THREE.PlaneGeometry(60, 60, 110, 110); g.rotateX(-Math.PI / 2)
  const pa = g.attributes.position
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), d = Math.hypot(x, z)
    const hill = (Math.sin(x * 0.7 + Math.sin(z * 0.9) * 1.1) + Math.sin(z * 0.8 + Math.sin(x * 0.55 + 1) * 1.4) + Math.sin(x * 1.7 + z * 2.2) * 0.4 + Math.sin(x * 3.1 - z * 2.6 + 1) * 0.22) * 0.6
    pa.setY(i, Math.max(0, hill + 0.5) * smooth(1.2, 5.5, d) * 1.5)
  }
  g.computeVertexNormals()
  o.scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b08a5c', roughness: 1, flatShading: true })))
  o.scene.add(new THREE.HemisphereLight('#fff6e2', '#8a6a44', 1.3))
  const sun = new THREE.DirectionalLight('#fff1d6', 1.9); sun.position.set(-14, 18, 8); o.scene.add(sun)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; o.scene.add(floor)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.105), new THREE.MeshStandardMaterial({ color: '#111' })); box.position.y = 0.09; box.rotation.y = Math.PI * 0.75; o.scene.add(box)
  o.at = (s) => {
    const e = smooth(-1, 1, s)
    const d = 20 * Math.pow(s < 0 ? 2.2 : 15, -s)
    const el = 1.45 - e * 0.95   // yuxarıdan → əyilmə
    o.camera.position.set(Math.sin(0.78) * Math.cos(el) * d, Math.sin(el) * d + 0.06, Math.cos(0.78) * Math.cos(el) * d)
    o.camera.lookAt(0, 0.06, 0)
  }
  return o
}

function kaaba() {
  const o = base('#9fc8ec')
  o.scene.fog = new THREE.Fog('#cfe2f2', 160, 420)
  o.scene.add(new THREE.HemisphereLight('#dfefff', '#8a7a60', 0.9))
  const sun = new THREE.DirectionalLight('#fff3dc', 2.4); sun.position.set(-60, 90, 40); o.scene.add(sun)
  const m = buildKaaba(o.scene)
  o.at = (s) => {
    const d = 62 * Math.pow(s < 0 ? 4 : 1, -s), el = 0.42 + (1 - smooth(-1, 0, s)) * 0.5
    o.camera.position.set(Math.sin(0.78) * Math.cos(el) * d, 5 + Math.sin(el) * d, Math.cos(0.78) * Math.cos(el) * d)
    o.camera.lookAt(0, 5, 0)
  }
  // Təvaf istiqaməti — Kaaba3D ilə eyni (saat əqrəbinin əksinə)
  o.tick = (dt) => {
    for (let i = 0; i < m.COUNT; i++) {
      const r = m.meta[i * 2], a = (m.meta[i * 2 + 1] -= dt * (2.2 / r))
      m.pos[i * 3] = Math.cos(a) * r; m.pos[i * 3 + 2] = Math.sin(a) * r
    }
    m.pts.geometry.attributes.position.needsUpdate = true
  }
  return o
}

export function buildStages() { return [cosmos(), galaxy(), solar(), earth(), arabia(), makkah(), kaaba()] }

export function mount(host, params, { onLost }) {
  const list = buildStages()
  let goal = params.u, u = params.u, dead = false
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 2 })
  const qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const qMat = new THREE.MeshBasicMaterial({ map: rt.texture, transparent: true, depthTest: false, depthWrite: false })
  qScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qMat))
  const st = makeStage(host, {
    onLost, tone: false,
    onResize(w, h) {
      // Dar ekranda obyekt bütöv görünsün: şaquli bucaq böyüyür
      const asp = w / h, fov = asp >= 1 ? 45 : clamp(2 * Math.atan(Math.tan(Math.PI / 8) / asp) * 180 / Math.PI, 45, 78)
      list.forEach(o => { o.camera.aspect = asp; o.camera.fov = fov; o.camera.updateProjectionMatrix() })
      const pr = Math.min(1.5, window.devicePixelRatio || 1)
      rt.setSize(Math.round(w * pr), Math.round(h * pr))
    },
    onFrame(dt) {
      const r = st?.renderer
      if (!r) return true
      u += (goal - u) * Math.min(1, dt * 6)
      if (Math.abs(goal - u) < 0.0008) u = goal
      const i = Math.min(UV_LAST - 1, Math.floor(u)), f = u - i
      const a = list[i], b = list[i + 1], k = smooth(0.42, 0.82, f)
      if (k > 0.55 && b.tick) b.tick(dt)
      if (k < 1) { a.at(f); r.setRenderTarget(null); r.render(a.scene, a.camera) }
      if (k > 0) {
        b.at(f - 1)
        if (k >= 1) { r.setRenderTarget(null); r.render(b.scene, b.camera) } else {
          r.setRenderTarget(rt); r.render(b.scene, b.camera); r.setRenderTarget(null)
          qMat.opacity = k; r.autoClear = false; r.render(qScene, qCam); r.autoClear = true
        }
      }
      return u !== goal || (k > 0.55 && Boolean(b.tick))
    },
  })
  loadLand().then(land => { if (dead) return; list.forEach(o => o.setLand?.(land)); st.kick() }, () => {})
  st.kick()
  return {
    update(p) { goal = p.u; st.kick() },
    dispose() { dead = true; list.forEach(o => disposeScene(o.scene)); qMat.dispose(); rt.dispose(); st.dispose() },
  }
}
