// Klient: öz Core Web Vitals hesablamamız (src/utils/webVitals.js) — CLS sessiya pəncərəsi, INP, marşrut qrupu
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { clsFrom, inpFrom, routeGroup, shouldMeasure } from '../../src/utils/webVitals.js'

describe('webVitals hesablamaları', () => {
  it('CLS: 1 s fasilə / 5 s pəncərə, ən böyük pəncərə; istifadəçi girişindən sonrakı sürüşmə sayılmır', () => {
    expect(clsFrom([])).toBe(0)
    const e = (t, v, h = false) => ({ startTime: t, value: v, hadRecentInput: h })
    // pəncərə 1: 0.05 + 0.05 (0.5 s arayla); 3 s fasilə; pəncərə 2: 0.03
    expect(clsFrom([e(100, 0.05), e(600, 0.05), e(3600, 0.03)])).toBeCloseTo(0.1)
    expect(clsFrom([e(100, 0.2, true), e(200, 0.01)])).toBeCloseTo(0.01)
    // 5 s-dən uzun ardıcıl sürüşmələr yeni pəncərəyə keçir
    const long = Array.from({ length: 12 }, (_, i) => e(i * 600, 0.01))
    expect(clsFrom(long)).toBeLessThan(0.12)
  })

  it('INP: ən uzun təsir; hər 50 təsirdən biri atılır', () => {
    expect(inpFrom([])).toBeNull()
    expect(inpFrom([40, 300, 120])).toBe(300)
    const many = Array.from({ length: 100 }, (_, i) => (i < 2 ? 900 : 100))
    expect(inpFrom(many)).toBe(100)
  })

  it('marşrut qrupu: səhifə açarı, detalda ":d", dil prefiksi atılır', () => {
    expect(routeGroup('/')).toBe('home')
    expect(routeGroup('/ru/quran')).toBe('quran')
    expect(routeGroup('/quran/36-yasin')).toBe('quran:d')
    expect(routeGroup('/no-such-page-xyz')).toBe('notfound')
  })

  it('Node mühitində (brauzer yoxdur) ölçülmür; nümunə ~10% main.jsx-də, chunk yalnız onda yüklənir', () => {
    expect(shouldMeasure()).toBe(false)
    const main = fs.readFileSync('src/main.jsx', 'utf8')
    expect(main).toMatch(/if \(Math\.random\(\) < 0\.1\) \{\s*whenIdle\([^)]*\)\.then\(\(\) => import\('\.\/utils\/webVitals'\)\)/)
  })

  it('mayakda ID, URL, vaxt yoxdur — yalnız { g, m }', () => {
    const src = fs.readFileSync('src/utils/webVitals.js', 'utf8')
    expect(src).toMatch(/JSON\.stringify\(\{ g: group, m \}\)/)
    expect(src).not.toMatch(/localStorage|document\.cookie|sessionStorage/)
  })
})
