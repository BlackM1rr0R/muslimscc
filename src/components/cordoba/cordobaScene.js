// ═══════════════════════════════════════════════════════
// /cordoba-mosque — three.js səhnəsi: ikiqat qırmızı-ağ tağların altında gəzinti.
// • Hər element bir InstancedMesh (sütun, başlıq, dirək, qırmızı daşlar, ağ daşlar) — ~6 çəkiliş çağırışı.
// • Duman uzaq sıraları gizlədir («meşə» təsiri); mərhələ dəyişəndə nümunə sayı və qiblə divarı dəyişir.
// • Kitabə və mozaika yoxdur: mehrab sadə nal tağı yuvasıdır.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three'
import { makeStage, disposeScene, dragOn, isCoarse, clamp } from '../space3d/stageCore'
import { BAY, H, LOWER, UPPER, NAVE, rowXs, hallLength, voussoirAngles, lowerY, upperY, CB_PHASES } from './cordobaData'

/** Tağın bir rəngli daşları — bir həndəsə (z–y müstəvisində, qalınlıq x boyunca) */
function archGeometry({ r, t, below, n }, red, depth) {
  const pos = [], idx = []
  for (const v of voussoirAngles(n, below)) {
    if (v.red !== red) continue
    const b = pos.length / 3
    for (const x of [-depth / 2, depth / 2]) {
      for (const [R, a] of [[r, v.a0], [r + t, v.a0], [r + t, v.a1], [r, v.a1]]) pos.push(x, Math.sin(a) * R, Math.cos(a) * R)
    }
    const q = (a, c, d, e) => idx.push(b + a, b + c, b + d, b + a, b + d, b + e)
    q(0, 1, 2, 3); q(7, 6, 5, 4); q(0, 4, 5, 1); q(1, 5, 6, 2); q(2, 6, 7, 3); q(3, 7, 4, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals()
  return flat
}

export function buildHall(scene) {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o })
  const few = isCoarse()
  const lo = { ...LOWER, n: few ? 9 : LOWER.n }, up = { ...UPPER, n: few ? 11 : UPPER.n }
  const redM = M('#a8412c', { side: THREE.DoubleSide }), whiteM = M('#efe3cb', { side: THREE.DoubleSide })
  const maxRows = rowXs(19).length, maxBays = 32
  const colMat = M('#ffffff', { roughness: 0.45 })
  const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m }
  const nCol = maxRows * (maxBays + 1), nArch = maxRows * maxBays
  const cols = mk(new THREE.CylinderGeometry(0.24, 0.27, H.col, few ? 10 : 14), colMat, nCol)
  const caps = mk(new THREE.CylinderGeometry(0.42, 0.25, H.cap, 8), M('#cdb894'), nCol)
  const imps = mk(new THREE.BoxGeometry(0.72, H.imp, 0.72), M('#d9c7a4'), nCol)
  const piers = mk(new THREE.BoxGeometry(0.62, H.pier, 0.56), M('#d8c6a2'), nCol)
  const arches = [
    mk(archGeometry(lo, true, 0.5), redM, nArch), mk(archGeometry(lo, false, 0.5), whiteM, nArch),
    mk(archGeometry(up, true, 0.7), redM, nArch), mk(archGeometry(up, false, 0.7), whiteM, nArch),
  ]
  const tops = mk(new THREE.BoxGeometry(0.7, 1, BAY), M('#d9c7a4'), nArch)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M('#b9a688', { roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor)
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M('#6b4526', { roughness: 1 })); roof.rotation.x = Math.PI / 2; scene.add(roof)
  const beams = mk(new THREE.BoxGeometry(NAVE - 0.6, 0.22, 0.3), M('#573618'), 200)
  // Qiblə divarı: sadə nal tağı yuvası (kitabəsiz)
  const wall = new THREE.Group(); scene.add(wall)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, H.roof, 0.6), M('#d8c6a2')); slab.position.y = H.roof / 2; wall.add(slab)
  const niche = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), M('#3b2a1c')); niche.position.set(0, 2.5, 0.33); wall.add(niche)
  const jamb = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.1), M('#3b2a1c')); jamb.position.set(0, 1.05, 0.33); wall.add(jamb)
  const nr = new THREE.Mesh(archGeometry({ r: 1.15, t: 0.5, below: 0.42, n: 17 }, true, 0.12), redM), nw = new THREE.Mesh(archGeometry({ r: 1.15, t: 0.5, below: 0.42, n: 17 }, false, 0.12), whiteM)
  for (const m of [nr, nw]) { m.rotation.y = Math.PI / 2; m.position.set(0, 2.5, 0.38); wall.add(m) }

  const m4 = new THREE.Matrix4(), color = new THREE.Color()
  const tints = ['#c9c2b8', '#8f6f63', '#a7a39c', '#7d8a86', '#d8cfc0', '#9b7f8a']   // təkrar işlənmiş müxtəlif daşlar
  const set = (ph) => {
    const xs = rowXs(ph.naves), L = hallLength(ph.bays)
    let c = 0, a = 0
    xs.forEach((x, i) => {
      for (let j = 0; j <= ph.bays; j++) {
        const z = -j * BAY
        cols.setMatrixAt(c, m4.makeTranslation(x, H.col / 2, z)); cols.setColorAt(c, color.set(tints[(i * 7 + j * 3) % tints.length]))
        caps.setMatrixAt(c, m4.makeTranslation(x, H.col + H.cap / 2, z))
        imps.setMatrixAt(c, m4.makeTranslation(x, H.col + H.cap + H.imp / 2, z))
        piers.setMatrixAt(c, m4.makeTranslation(x, H.col + H.cap + H.imp + H.pier / 2, z))
        c++
        if (j < ph.bays) {
          arches[0].setMatrixAt(a, m4.makeTranslation(x, lowerY(), z - BAY / 2)); arches[1].setMatrixAt(a, m4)
          arches[2].setMatrixAt(a, m4.makeTranslation(x, upperY(), z - BAY / 2)); arches[3].setMatrixAt(a, m4)
          tops.setMatrixAt(a, m4.makeTranslation(x, upperY() + UPPER.r + UPPER.t + 0.42, z - BAY / 2))
          a++
        }
      }
    })
    for (const m of [cols, caps, imps, piers]) { m.count = c; m.instanceMatrix.needsUpdate = true }
    if (cols.instanceColor) cols.instanceColor.needsUpdate = true
    for (const m of [...arches, tops]) { m.count = a; m.instanceMatrix.needsUpdate = true }
    // Tavan tirləri yalnız əsas nefin və iki qonşusunun üstündə
    let b = 0
    for (let j = 0; j < ph.bays * 2 && b < 198; j++) for (const x of [-NAVE, 0, NAVE]) { if (b < 200) beams.setMatrixAt(b++, m4.makeTranslation(x, H.roof - 0.2, -j * BAY / 2)) }
    beams.count = b; beams.instanceMatrix.needsUpdate = true
    const x0 = Math.min(...xs) - NAVE, x1 = Math.max(...xs) + NAVE
    for (const p of [floor, roof]) { p.scale.set(x1 - x0, L + 30, 1); p.position.set((x0 + x1) / 2, p === roof ? H.roof : 0, -L / 2 + 6) }
    slab.scale.x = x1 - x0; slab.position.x = (x0 + x1) / 2
    wall.position.z = -L - BAY
    return { length: L }
  }
  return { set }
}

export function mount(host, params, { onLost }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#2a1c12')
  scene.fog = new THREE.Fog('#2a1c12', 12, isCoarse() ? 52 : 68)
  scene.add(new THREE.HemisphereLight('#fff0d6', '#7a5a3a', 1.5))
  const key = new THREE.DirectionalLight('#ffe9c4', 1.3); key.position.set(6, 9, 10); scene.add(key)
  const lamp = new THREE.PointLight('#ffcf8a', 60, 26, 1.6); scene.add(lamp)
  const hall = buildHall(scene)
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 120)
  let cur = params, len = hall.set(CB_PHASES[params.phase]).length
  let z = 0, yaw = 0
  const goalZ = () => 5 - cur.p * (len + 1)
  z = goalZ()
  const st = makeStage(host, {
    onLost,
    onResize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix() },
    onFrame(dt) {
      const gz = goalZ(), gy = cur.yaw * Math.PI / 180, k = Math.min(1, dt * 7)
      z += (gz - z) * k; yaw += (gy - yaw) * k
      const done = Math.abs(gz - z) < 0.005 && Math.abs(gy - yaw) < 0.001
      if (done) { z = gz; yaw = gy }
      camera.position.set(0, 1.9, z)
      camera.rotation.set(0.1, yaw, 0, 'YXZ')
      lamp.position.set(0, 5.2, z - 3)
      st.renderer.render(scene, camera)
      return !done
    },
  })
  st.el.style.touchAction = 'pan-y'
  const undrag = dragOn(st.el, (dx) => cur.onYaw?.(clamp(dx * 0.25, -40, 40)))
  return {
    update(p) { const ch = p.phase !== cur.phase; cur = p; if (ch) len = hall.set(CB_PHASES[p.phase]).length; st.kick() },
    dispose() { undrag(); disposeScene(scene); st.dispose() },
  }
}
