// ═══════════════════════════════════════════════════════
// /round-city-baghdad — three.js səhnəsi: altı addımda yığılan sxematik şəhər.
// • Hər addım öz qrupunda; addım açılanda qrup yerdən qalxır (scale.y 0 → 1). Evlər və dişlər InstancedMesh.
// • Dönmə: üfüqi sürüşdürmə (touch-action: pan-y — şaquli sürüşmə səhifənindir); düymə və klaviatura React-dədir.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'
import { makeStage, disposeScene, dragOn, clamp } from '../space3d/stageCore'
import { RC, RC_GATES, RC_STEPS, atAz, ringSlots } from './rcData'

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o })
const DEG = Math.PI / 180

/** Yüksək halqa divar: xarici / daxili radius, hündürlük; darvaza boşluqları gap (dərəcə) */
function wallRing(r, t, h, gap, mat) {
  const g = new THREE.Group()
  RC_GATES.forEach((gt, i) => {
    const next = RC_GATES[(i + 1) % 4]
    const a0 = gt.az + gap, a1 = next.az + (i === 3 ? 360 : 0) - gap
    const sh = new THREE.Shape()
    // azimut → THREE bucağı: x = sin(az), z = −cos(az); forma (x, y) → (x, −z)
    const th0 = (90 - a1) * DEG, th1 = (90 - a0) * DEG
    sh.absarc(0, 0, r + t / 2, th0, th1, false); sh.absarc(0, 0, r - t / 2, th1, th0, true)
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 40 })
    geo.rotateX(-Math.PI / 2)
    g.add(new THREE.Mesh(geo, mat))
  })
  return g
}
const flatRing = (r0, r1, mat, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 120), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m }

export function buildCity(scene) {
  const brick = M('#c89b6a'), brick2 = M('#b98554'), stone = M('#e0cda8'), roadM = M('#e3d3ad'), water = M('#4f8fb8', { roughness: 0.4 })
  const groups = RC_STEPS.map(() => { const g = new THREE.Group(); scene.add(g); return g })
  const box = (i, w, h, d, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; groups[i].add(m); return m }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), M('#b9a274')); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; scene.add(ground)
  // 0 — yerdə dairələrin izi və iki kəsişən yol
  groups[0].add(flatRing(0, RC.main, M('#cdb888'), 0))
  for (const r of [RC.main, RC.ringIn, RC.inner, 3]) groups[0].add(flatRing(r - 0.05, r + 0.05, M('#7d5c33'), 0.012))
  for (const gt of RC_GATES) {
    const [x, z] = atAz(gt.az, 7), m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 11.4), roadM)
    m.rotation.set(-Math.PI / 2, 0, -gt.az * DEG); m.position.set(x, 0.008, z); groups[0].add(m)
  }
  // 1 — xəndək və rıhtım
  groups[1].add(flatRing(RC.moatIn, RC.moatOut, water, 0.02), flatRing(RC.moatIn - 0.16, RC.moatIn, stone, 0.03), flatRing(RC.moatOut, RC.moatOut + 0.16, stone, 0.03))
  // 2 — qabaq divar və əsas sur (dişlər InstancedMesh)
  groups[2].add(wallRing(RC.wall1, 0.16, 0.5, 2.6, brick2), wallRing(RC.main, 0.4, 1.15, 3, brick))
  const slots = ringSlots(220, 3.4)
  const mer = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.4), brick, slots.length)
  const tow = ringSlots(60, 5), towers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.34, 1.4, 10), brick2, tow.length)
  const o = new THREE.Object3D()
  slots.forEach((az, i) => { const [x, z] = atAz(az, RC.main); o.position.set(x, 1.23, z); o.rotation.y = -az * DEG; o.updateMatrix(); mer.setMatrixAt(i, o.matrix) })
  tow.forEach((az, i) => { const [x, z] = atAz(az, RC.main + 0.25); o.position.set(x, 0.7, z); o.rotation.y = 0; o.updateMatrix(); towers.setMatrixAt(i, o.matrix) })
  groups[2].add(mer, towers)
  // 3 — dörd darvaza: xəndək körpüsü, giriş, üstündə gözətçi otağı (günbəzli)
  for (const gt of RC_GATES) {
    const ry = -gt.az * DEG
    const put = (r, w, h, d, mat, y) => { const [x, z] = atAz(gt.az, r); return box(3, w, h, d, mat, x, y, z, ry) }
    put((RC.moatIn + RC.moatOut) / 2, 0.6, 0.08, 1.1, stone, 0.07)
    const [tx, tz] = atAz(gt.az + 90, 1)
    for (const s of [-1, 1]) for (const r of [RC.wall1, RC.main]) {
      const [x, z] = atAz(gt.az, r)
      box(3, 0.5, r === RC.main ? 1.7 : 0.9, 0.6, stone, x + tx * s * 0.5, r === RC.main ? 0.85 : 0.45, z + tz * s * 0.5, ry)
    }
    put(RC.main, 1.5, 0.4, 0.62, stone, 1.55)
    const [x, z] = atAz(gt.az, RC.main)
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stone); d.position.set(x, 1.75, z); groups[3].add(d)
    // daxili yol boyu tağlı dükanlar (ilk bazarlar — TDV)
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const [px, pz] = atAz(gt.az, RC.ringIn + 0.35 + k * 0.42)
      box(3, 0.26, 0.4, 0.34, brick, px + tx * s * 0.5, 0.2, pz + tz * s * 0.5, ry)
    }
  }
  // 4 — evlər halqası: iki cərgə blok + daxili divar
  const hs = ringSlots(96, 4.5)
  const houses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.55), M('#d7b98a'), hs.length * 2)
  let n = 0
  hs.forEach((az, i) => {
    for (const r of [RC.ringIn + 0.42, RC.ringOut - 0.42]) {
      const h = 0.34 + ((i * 37 + (r > 9.5 ? 11 : 0)) % 10) * 0.028
      const [x, z] = atAz(az, r); o.position.set(x, h / 2, z); o.rotation.y = -az * DEG; o.scale.set(1, h, 1); o.updateMatrix(); houses.setMatrixAt(n++, o.matrix)
    }
  })
  o.scale.set(1, 1, 1)
  groups[4].add(houses, wallRing(RC.inner, 0.26, 0.8, 4, brick))
  // 5 — mərkəz: Qızıl qapı sarayı (günbəz) və yanında məscid (sütunlu həyət), divan binaları
  box(5, 3.2, 0.8, 3.2, stone, 0, 0.4, 0); box(5, 1.5, 1.5, 1.5, stone, 0, 0.9, 0)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.5, 24), stone); drum.position.y = 1.85; groups[5].add(drum)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.64, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#b7b9ad', { roughness: 0.5 })); dome.scale.y = 1.25; dome.position.y = 2.1; groups[5].add(dome)
  const mx = 2.7
  box(5, 1.9, 0.12, 1.9, stone, mx, 0.06, 0)
  for (const [w, d, x, z] of [[1.9, 0.12, mx, -0.95], [1.9, 0.12, mx, 0.95], [0.12, 1.9, mx - 0.95, 0], [0.12, 1.9, mx + 0.95, 0]]) box(5, w, 0.6, d, brick, x, 0.3, z)
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), stone, 25)
  let k = 0
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { o.position.set(mx - 0.7 + i * 0.35, 0.3, 0.1 + j * 0.17); o.rotation.y = 0; o.updateMatrix(); pil.setMatrixAt(k++, o.matrix) }
  groups[5].add(pil)
  box(5, 1.75, 0.06, 0.85, brick2, mx, 0.6, 0.46)
  for (const az of ringSlots(20, 14)) { const [x, z] = atAz(az, 6.4); box(5, 1.1, 0.5, 0.6, M('#d2b184'), x, 0.25, z, -az * DEG) }
  return { groups }
}

export function mount(host, params, { onLost }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e9dcbf'); scene.fog = new THREE.Fog('#e9dcbf', 45, 95)
  scene.add(new THREE.HemisphereLight('#fff8e8', '#9a7a50', 1.25))
  const sun = new THREE.DirectionalLight('#fff0d2', 2); sun.position.set(-18, 24, 12); scene.add(sun)
  const { groups } = buildCity(scene)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200)
  let cur = params, yaw = params.yaw, tilt = params.tilt, dist = 1
  const prog = groups.map((_, i) => (i <= params.step ? 1 : 0))
  const apply = () => groups.forEach((g, i) => { g.visible = prog[i] > 0.001; const e = 1 - Math.pow(1 - prog[i], 3); g.scale.set(1, Math.max(0.001, e), 1) })
  apply()
  const st = makeStage(host, {
    onLost, tone: false,
    onResize(w, h) { camera.aspect = w / h; dist = w < h ? h / w : 1; camera.updateProjectionMatrix() },
    onFrame(dt) {
      let more = false
      groups.forEach((_, i) => {
        const want = i <= cur.step ? 1 : 0
        if (prog[i] !== want) { more = true; prog[i] = clamp(prog[i] + Math.sign(want - prog[i]) * dt * 1.3, 0, 1) }
      })
      if (more) apply()
      const k = Math.min(1, dt * 7)
      yaw += (cur.yaw - yaw) * k; tilt += (cur.tilt - tilt) * k
      if (Math.abs(cur.yaw - yaw) > 0.02 || Math.abs(cur.tilt - tilt) > 0.02) more = true
      const a = yaw * DEG, e = tilt * DEG, d = 31 * Math.min(1.75, dist)
      camera.position.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d)
      camera.lookAt(0, 0, 0)
      st.renderer.render(scene, camera)
      return more
    },
  })
  st.el.style.touchAction = 'pan-y'
  const undrag = dragOn(st.el, (dx) => cur.onYaw?.(-dx * 0.35))
  return {
    update(p) { cur = p; st.kick() },
    dispose() { undrag(); disposeScene(scene); st.dispose() },
  }
}
