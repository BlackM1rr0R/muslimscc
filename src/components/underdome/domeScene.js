// ═══════════════════════════════════════════════════════
// /under-the-dome — three.js səhnəsi: döşəmədən yuxarı baxış (Səlimiyyə — 8 dayaq, Süleymaniyyə — 4 dayaq və 2 yarımqübbə).
// • Qübbə: içəridən görünən yarımkürə (diametr və hündürlük udData), dilimli kətan teksturası: pəncərə, boş qurşaq,
//   həndəsi və nəbati naxış. YAZI YOXDUR; zirvə dairəsi boşdur.
// • Süleymaniyyə: yelkənlər — radiusu R√2 olan kürə, tağlar radiusu R yarımdairə, iki yarımqübbə (TDV: eyni diametr).
// • Səlimiyyə: 8 dayaq, 8 sivri tağ; mehrab yarımgünbəzi; künc yarımgünbəzləri şərtidir (mənbələr fərqlidir).
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'
import { makeStage, disposeScene, dragOn } from '../space3d/stageCore'
import { UD_DOMES, springY } from './udData'

const PAL = {
  selimiye: { ground: '#efe4cc', a: '#8e2f25', b: '#24507c', c: '#b98b2f', wall: '#e9dcc0', arch1: '#f4ead4', arch2: '#b4604a' },
  suleymaniye: { ground: '#f0e7d2', a: '#24507c', b: '#8e2f25', c: '#b98b2f', wall: '#ece0c6', arch1: '#f4ead4', arch2: '#a8503e' },
}
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }

function windowPath(g, x, y, w, h) {   // yuvarlaq tağlı pəncərə: (x, y) alt mərkəz
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath()
}
/** Bir dilim: aşağıda pəncərə, üstündə boş qurşaq, sonra yarpaq və rozet cərgələri, zirvəyə doğru sadələşir */
function sectorTexture(p) {
  const [c, g] = canvas(256, 1024)
  const sh = g.createLinearGradient(0, 0, 0, 1024); sh.addColorStop(0, '#fff6e0'); sh.addColorStop(1, p.ground)
  g.fillStyle = sh; g.fillRect(0, 0, 256, 1024)
  // dilim xətləri (sxematik bölgü)
  g.strokeStyle = p.c; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 1024); g.moveTo(256, 0); g.lineTo(256, 1024); g.stroke()
  // pəncərə
  windowPath(g, 128, 1000, 118, 190); g.fillStyle = '#fdfcf4'; g.fill(); g.strokeStyle = p.a; g.lineWidth = 8; g.stroke()
  g.strokeStyle = 'rgba(120,140,160,.6)'; g.lineWidth = 3
  for (let y = 840; y < 1000; y += 28) { g.beginPath(); g.moveTo(72, y); g.lineTo(184, y); g.stroke() }
  for (const x of [100, 128, 156]) { g.beginPath(); g.moveTo(x, 815); g.lineTo(x, 1000); g.stroke() }
  // boş qurşaq (yazısız)
  g.fillStyle = p.b; g.fillRect(0, 720, 256, 58); g.fillStyle = p.c; g.fillRect(0, 714, 256, 6); g.fillRect(0, 778, 256, 6)
  // nəbati motiv: gövdə və qoşa yarpaqlar
  const leaf = (x, y, dx, dy, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.2, y + dy, x + dx, y + dy); g.quadraticCurveTo(x + dx * 0.9, y + dy * 0.1, x, y); g.fill() }
  g.strokeStyle = p.b; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 712); g.lineTo(128, 190); g.stroke()
  for (let k = 0; k < 6; k++) {
    const y = 690 - k * 88, s = 1 - k * 0.08
    leaf(128, y, 84 * s, -52, k % 2 ? p.b : p.a); leaf(128, y, -84 * s, -52, k % 2 ? p.b : p.a)
  }
  // rozet: səkkizguşəli ulduz
  const star = (x, y, r, col) => { g.fillStyle = col; for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore() } }
  star(128, 470, 22, p.c); star(128, 250, 26, p.a); star(128, 250, 11, p.ground)
  for (const x of [0, 256]) { star(x, 600, 20, p.a); star(x, 400, 18, p.b) }
  g.fillStyle = p.a; g.fillRect(0, 130, 256, 26); g.fillStyle = p.c; g.fillRect(0, 122, 256, 6); g.fillRect(0, 156, 256, 6)
  const t = tex(c); t.wrapS = THREE.RepeatWrapping
  return t
}
function apexTexture(p) {
  const [c, g] = canvas(512, 512)
  g.translate(256, 256)
  g.fillStyle = p.b; g.beginPath(); g.arc(0, 0, 254, 0, 7); g.fill()
  for (let i = 0; i < 16; i++) {
    g.save(); g.rotate(i * Math.PI / 8)
    g.fillStyle = i % 2 ? p.c : '#f4ead4'; g.beginPath(); g.moveTo(0, -236); g.quadraticCurveTo(44, -190, 0, -138); g.quadraticCurveTo(-44, -190, 0, -236); g.fill()
    g.restore()
  }
  g.strokeStyle = p.c; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 248, 0, 7); g.stroke()
  g.fillStyle = '#f7efdc'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill(); g.lineWidth = 6; g.stroke()   // boş dairə
  return tex(c)
}
function wallTexture(p, cols, rows, ratio = 1) {
  const [c, g] = canvas(1024, Math.round(1024 * ratio))
  g.fillStyle = p.wall; g.fillRect(0, 0, c.width, c.height)
  const cw = c.width / cols, rh = c.height / rows
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const w = Math.min(cw, rh) * 0.42, h = Math.min(rh * 0.7, w * 1.8)
    windowPath(g, (i + 0.5) * cw, (j + 0.85) * rh, w, h); g.fillStyle = '#fdfcf4'; g.fill(); g.strokeStyle = p.b; g.lineWidth = 5; g.stroke()
  }
  return tex(c)
}
/** Alternativ rəngli tağ lenti (yarımdairə və ya sivri): xy müstəvisində, kənar radius r, qalınlıq t */
function archBand(r, t, rise, mats) {
  const g = new THREE.Group(), n = 23
  const P = (f, R) => { const a = Math.PI * f; return [Math.cos(a) * R, Math.pow(Math.sin(a), 0.92) * R * rise] }
  for (let i = 0; i < n; i++) {
    const s = new THREE.Shape(), f0 = i / n, f1 = (i + 1) / n
    s.moveTo(...P(f0, r)); s.lineTo(...P(f0, r + t)); s.lineTo(...P(f1, r + t)); s.lineTo(...P(f1, r)); s.closePath()
    const geo = new THREE.ShapeGeometry(s)
    g.add(new THREE.Mesh(geo, mats[i % 2]))
  }
  return g
}
const basic = (o) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o })

function addDome(scene, dome, p) {
  const R = dome.d / 2, y0 = springY(dome)
  const t = sectorTexture(p); t.repeat.set(dome.windows, 1)
  const d = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 40, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }))
  d.position.y = y0; scene.add(d)
  const ap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.2, 64), basic({ map: apexTexture(p) }))
  ap.rotation.x = Math.PI / 2; ap.position.y = y0 + R * Math.cos(0.2) - 0.05; scene.add(ap)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.1, 0.35, 10, 96), new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.5 }))
  rim.rotation.x = Math.PI / 2; rim.position.y = y0; scene.add(rim)
  return { R, y0 }
}
/** Azimut üzrə səth: lo(a) və hi(a) → [radius, y]; aradakı nöqtələr fn(a, f) */
function loft(fn, mat, seg = 160, steps = 8) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= steps; j++) {
    const a = (i / seg) * Math.PI * 2, [r, y] = fn(a, j / steps)
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(i / seg, j / steps)
    if (i < seg && j < steps) { const k = i * (steps + 1) + j; idx.push(k, k + 1, k + steps + 2, k, k + steps + 2, k + steps + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  return new THREE.Mesh(g, mat)
}
const floorMesh = (r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ color: '#8c3b33', roughness: 1 })); m.rotation.x = -Math.PI / 2; return m }
const halfDomeTex = (p) => { const t = sectorTexture(p); t.repeat.set(16, 1); return t }

function suleymaniye(scene, dome) {
  const p = PAL.suleymaniye, { R, y0 } = addDome(scene, dome, p)
  const yc = y0 - R
  const pend = new THREE.MeshStandardMaterial({ color: p.ground, side: THREE.DoubleSide, roughness: 0.9 })
  scene.add(loft((a, f) => {
    const rs = R / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r = R + (rs - R) * f
    return [r, yc + Math.sqrt(Math.max(0, 2 * R * R - r * r))]
  }, pend, 240, 12))
  // yarımqübbələr (−z mehrab, +z giriş): eyni diametr (TDV)
  for (const s of [-1, 1]) {
    const hd = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 32, s < 0 ? Math.PI : 0, Math.PI, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: halfDomeTex(p), side: THREE.DoubleSide }))
    hd.position.set(0, yc, s * R); scene.add(hd)
    const wl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, yc, 48, 1, true, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), basic({ map: wallTexture(p, 11, 4, 0.6) }))
    wl.position.set(0, yc / 2, s * R); scene.add(wl)
  }
  // yan tərəflər: pəncərəli timpan və altındakı divar
  const mats = [basic({ color: p.arch1 }), basic({ color: p.arch2 })]
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.absarc(0, 0, R, 0, Math.PI, false); sh.closePath()
    const geo = new THREE.ShapeGeometry(sh, 48), u = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < u.count; i++) uv.setXY(i, (u.getX(i) + R) / (2 * R), u.getY(i) / R)
    const ty = new THREE.Mesh(geo, basic({ map: wallTexture(p, 7, 3, 0.5) })); ty.rotation.y = -s * Math.PI / 2; ty.position.set(s * (R + 0.3), yc, 0); scene.add(ty)
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, yc), basic({ map: wallTexture(p, 6, 4, 0.9) })); wl.rotation.y = -s * Math.PI / 2; wl.position.set(s * (R + 6), yc / 2, 0); scene.add(wl)
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2 * R), pend); cap.rotation.set(Math.PI / 2, 0, 0); cap.position.set(s * (R + 3), yc, 0); scene.add(cap)
  }
  for (const [rot, x, z] of [[0, 0, -R], [0, 0, R], [Math.PI / 2, -R, 0], [Math.PI / 2, R, 0]]) {
    const b = archBand(R - 1.5, 1.45, 1, mats); b.rotation.y = rot; b.position.set(x * 0.992, yc, z * 0.992); scene.add(b)
  }
  const pm = new THREE.MeshStandardMaterial({ color: p.arch1, roughness: 0.8 })
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(5, yc, 5), pm); m.position.set(x * (R + 1.2), yc / 2, z * (R + 1.2)); scene.add(m) }
  scene.add(floorMesh(R * 3))
}

function selimiye(scene, dome) {
  const p = PAL.selimiye, { R, y0 } = addDome(scene, dome, p)
  const Rc = R * 1.06, yTop = y0 - 2.4, ap = Rc * Math.cos(Math.PI / 8), chord = 2 * Rc * Math.sin(Math.PI / 8)
  // keçid zonası: səkkizbucaqdan dairəyə (mənbə: muqərnas dolğu) — pilləli səth
  const octR = (a) => ap / Math.cos(((a + Math.PI / 8) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8)
  scene.add(loft((a, f) => { const st = Math.floor(f * 5.999) / 5; return [R + (octR(a) - R) * (1 - st), yTop + (y0 - yTop) * f] }, new THREE.MeshStandardMaterial({ color: p.ground, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 }), 240, 12))
  const mats = [basic({ color: p.arch1 }), basic({ color: p.arch2 })]
  const panelM = new THREE.MeshStandardMaterial({ color: p.wall, side: THREE.DoubleSide, roughness: 0.9 })
  const pm = new THREE.MeshStandardMaterial({ color: p.arch1, roughness: 0.75 })
  const r = chord / 2 - 1.35, rise = 1.2
  for (let k = 0; k < 8; k++) {
    const az = k * Math.PI / 4   // 0 — mehrab (−z)
    const g = new THREE.Group(); g.rotation.y = -az; scene.add(g)
    const low = k === 0 ? 2.6 : 0
    const yA = yTop - r * rise - 0.9 - low
    // panel: sivri tağlı açıqlıq
    const sh = new THREE.Shape(); sh.moveTo(-chord / 2, yA - 6); sh.lineTo(chord / 2, yA - 6); sh.lineTo(chord / 2, yTop); sh.lineTo(-chord / 2, yTop); sh.closePath()
    const ho = new THREE.Path(); ho.moveTo(-r, yA - 5.99)
    ho.lineTo(-r, yA)
    for (let i = 30; i >= 0; i--) { const a = Math.PI * i / 30; ho.lineTo(Math.cos(a) * r, yA + Math.pow(Math.sin(a), 0.92) * r * rise) }
    ho.lineTo(r, yA - 5.99); ho.closePath(); sh.holes.push(ho)
    const pn = new THREE.Mesh(new THREE.ShapeGeometry(sh), panelM); pn.position.z = -ap; g.add(pn)
    const b = archBand(r, 0.95, rise, mats); b.position.set(0, yA, -ap + 0.06); g.add(b)
    if (k % 2 || k === 0) {
      const er = r + 0.1
      const hd = new THREE.Mesh(new THREE.SphereGeometry(er, 48, 20, Math.PI, Math.PI, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: halfDomeTex(p), side: THREE.DoubleSide })); hd.position.set(0, yA, -ap); hd.scale.y = rise; g.add(hd)
      const wl = new THREE.Mesh(new THREE.CylinderGeometry(er, er, yA, 32, 1, true, Math.PI / 2, Math.PI), basic({ map: wallTexture(p, 5, 4, 1) })); wl.position.set(0, yA / 2, -ap); g.add(wl)
    } else {
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(chord, yTop), basic({ map: wallTexture(p, 4, 6, 1.8) })); wl.position.set(0, yTop / 2, -ap - 1.6); g.add(wl)
    }
    const pa = az + Math.PI / 8
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, yTop, 12), pm); pr.position.set(Math.sin(pa) * Rc, yTop / 2, -Math.cos(pa) * Rc); scene.add(pr)
  }
  scene.add(floorMesh(R * 2))
}

export function buildDome(id) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#d9c9a8')
  scene.add(new THREE.HemisphereLight('#fffaf0', '#c9a887', 2.1))
  const key = new THREE.DirectionalLight('#fff2d8', 0.8); key.position.set(8, 30, 14); scene.add(key)
  const dome = UD_DOMES.find(x => x.id === id) || UD_DOMES[0]
  if (dome.id === 'suleymaniye') suleymaniye(scene, dome); else selimiye(scene, dome)
  return scene
}

export function mount(host, params, { onLost }) {
  let cur = params, scene = buildDome(params.dome)
  let yaw = params.yaw, pitch = params.pitch
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 200)
  const look = new THREE.Vector3()
  const st = makeStage(host, {
    onLost, tone: false,
    onResize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 88 : 72; camera.updateProjectionMatrix() },
    onFrame(dt) {
      let more = false
      camera.position.set(0, 1, 0)
      if (cur.sensor) {
        camera.up.fromArray(cur.sensor.u); camera.lookAt(look.fromArray(cur.sensor.f).add(camera.position))
      } else {
        const k = Math.min(1, dt * 8)
        const dy = ((cur.yaw - yaw + 540) % 360) - 180
        yaw += dy * k; pitch += (cur.pitch - pitch) * k
        more = Math.abs(dy) > 0.02 || Math.abs(cur.pitch - pitch) > 0.02
        if (!more) { yaw = cur.yaw; pitch = cur.pitch }
        camera.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0, 'YXZ')
      }
      st.renderer.render(scene, camera)
      return more
    },
  })
  st.el.style.touchAction = 'none'
  const undrag = dragOn(st.el, (dx, dy) => cur.onDrag?.(dx * 0.22, dy * 0.22))
  return {
    update(p) {
      if (p.dome !== cur.dome) { disposeScene(scene); scene = buildDome(p.dome) }
      cur = p; st.kick()
    },
    dispose() { undrag(); disposeScene(scene); st.dispose() },
  }
}
