// Hava effekti (components/home/weatherFx): güc və meyl; təkrarlanan CSS naxışı geri qayıtmasın («kvadrat» görünürdü)
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fxLevel, slantOf, startWeatherFx } from '../../src/components/home/weatherFx.js'

describe('weatherFx', () => {
  it('yağıntının gücü WMO koduna görə artır', () => {
    expect(fxLevel(51, 'rain')).toBeLessThan(fxLevel(61, 'rain'))
    expect(fxLevel(61, 'rain')).toBeLessThan(fxLevel(63, 'rain'))
    expect(fxLevel(63, 'rain')).toBeLessThan(fxLevel(65, 'rain'))
    expect(fxLevel(95, 'thunder')).toBeGreaterThan(1)
  })
  it('külək meyli artırır və hədd daxilində qalır', () => {
    expect(slantOf(0)).toBeCloseTo(0.05)
    expect(slantOf(20)).toBeGreaterThan(slantOf(5))
    expect(slantOf(900)).toBeCloseTo(0.42)
    expect(slantOf(undefined)).toBeCloseTo(0.05)
  })
  it('canvas dəstəyi yoxdursa xəta vermir', () => {
    expect(startWeatherFx({ getContext: () => null }, { kind: 'rain' })).toBeTypeOf('function')
  })
  it('hava CSS-ində təkrarlanan naxış yoxdur', () => {
    for (const f of ['vau3.css', 'WeatherDua.css']) {
      const css = fs.readFileSync(path.resolve(import.meta.dirname, '../../src/styles', f), 'utf8')
      const wx = css.split('}').filter((r) => /\.hp-wx|\.wxd/.test(r)).join('}')
      expect(wx).not.toMatch(/repeating-|background-size/)
    }
  })
})
