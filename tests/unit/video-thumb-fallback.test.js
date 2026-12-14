import { describe, it, expect, vi } from 'vitest'
import { thumbFallback, getThumbnail } from '../../src/data/videos.js'

describe('thumbFallback — silinmiş YouTube videosu', () => {
  const img = () => ({ dataset: {}, src: getThumbnail('38Fubex3iaI') })

  it('birinci xətada ikinci ünvana keçir, kartı gizlətmir', () => {
    const el = img(), dead = vi.fn()
    thumbFallback(el, '38Fubex3iaI', dead)
    expect(el.src).toBe('https://img.youtube.com/vi/38Fubex3iaI/hqdefault.jpg')
    expect(dead).not.toHaveBeenCalled()
  })

  it('ikinci xətada onDead bir dəfə çağırılır', () => {
    const el = img(), dead = vi.fn()
    thumbFallback(el, 'x', dead)
    thumbFallback(el, 'x', dead)
    thumbFallback(el, 'x', dead)
    expect(dead).toHaveBeenCalledTimes(1)
    expect(dead).toHaveBeenCalledWith('x')
  })

  it('img yoxdursa heç nə etmir', () => {
    expect(() => thumbFallback(null, 'x', vi.fn())).not.toThrow()
  })
})
