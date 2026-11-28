// Namaz geri sayımı PiP — format, dəstək aşkarlanması, stil (src/utils/prayerPip.js)
import { describe, it, expect } from 'vitest'
import { formatCountdown, pipSupport, pipCss, readTheme } from '../../src/utils/prayerPip.js'

describe('formatCountdown', () => {
  it('HH:MM:SS, aşağı yuvarlaqlaşdırma', () => {
    expect(formatCountdown(0)).toBe('00:00:00')
    expect(formatCountdown(999)).toBe('00:00:00')
    expect(formatCountdown(1000)).toBe('00:00:01')
    expect(formatCountdown(61_000)).toBe('00:01:01')
    expect(formatCountdown(3_600_000 + 2 * 60_000 + 3_500)).toBe('01:02:03')
    expect(formatCountdown(25 * 3_600_000)).toBe('25:00:00')
  })
  it('keçmiş vaxt 00:00:00, naməlum --:--:--', () => {
    expect(formatCountdown(-5000)).toBe('00:00:00')
    expect(formatCountdown(NaN)).toBe('--:--:--')
    expect(formatCountdown(undefined)).toBe('--:--:--')
  })
})

describe('pipSupport', () => {
  function V() {} ; V.prototype.requestPictureInPicture = () => {}
  function C() {} ; C.prototype.captureStream = () => {}
  it('Document PiP üstündür', () => {
    expect(pipSupport({ documentPictureInPicture: { requestWindow: () => {} }, isSecureContext: true })).toBe('document')
  })
  it('yalnız video PiP + captureStream → video', () => {
    expect(pipSupport({ document: { pictureInPictureEnabled: true }, HTMLVideoElement: V, HTMLCanvasElement: C })).toBe('video')
  })
  it('PiP söndürülüb və ya captureStream yoxdur → null', () => {
    expect(pipSupport({ document: { pictureInPictureEnabled: false }, HTMLVideoElement: V, HTMLCanvasElement: C })).toBeNull()
    function C2() {}
    expect(pipSupport({ document: { pictureInPictureEnabled: true }, HTMLVideoElement: V, HTMLCanvasElement: C2 })).toBeNull()
    expect(pipSupport({ document: {} })).toBeNull()
    expect(pipSupport(undefined)).toBeNull()
  })
})

describe('stil', () => {
  it('sənəd olmadan standart rənglər; CSS-də skript yoxdur', () => {
    const th = readTheme(undefined)
    expect(th.dark).toBe(false)
    const css = pipCss(th)
    expect(css).toContain('color-scheme:light')
    expect(css).toContain(th.brand)
    expect(css).not.toMatch(/<script|javascript:|expression\(/i)
    expect(pipCss({ ...th, dark: true })).toContain('color-scheme:dark')
  })
})
