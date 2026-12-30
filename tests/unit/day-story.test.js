// Ana səhifənin «Bir gün» hekayəsi (components/home/DayStory): addımların vaxtı, SSR = ilk render (vaxt/şəhər yoxdur)
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'

let DayStory, DayStoryCard, stepTimes, DAY_STEPS, ORB_DEG

describe('DayStory', () => {
  beforeAll(async () => {
    globalThis.React = React
    const m = await import('../../src/components/home/DayStory.jsx')
    ;({ default: DayStory, ORB_DEG } = m)
    ;({ stepTimes, DAY_STEPS } = await import('../../src/components/home/dayStoryData.js'))
    ;({ default: DayStoryCard } = await import('../../src/components/home/DayStoryCard.jsx'))
  })
  it('stepTimes: yalnız beş fərz namaz, düzgün HH:MM', () => {
    const prayers = [
      { key: 'fajr', adhan: '05:41' }, { key: 'sunrise', adhan: '07:10' }, { key: 'dhuhr', adhan: '12:31' },
      { key: 'asr', adhan: '' }, { key: 'maghrib', adhan: '17:02' }, { key: 'isha', adhan: '18:32' },
    ]
    expect(stepTimes(prayers)).toEqual({ fajr: '05:41', dhuhr: '12:31', maghrib: '17:02', isha: '18:32' })
    expect(stepTimes(null)).toEqual({})
    expect(DAY_STEPS).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'])
    expect(ORB_DEG).toHaveLength(5)
  })
  it('SSR: 5 addım, yer tutucu vaxt, şəhər adı yoxdur (yaddaş mount-dan sonra)', () => {
    for (const lang of ['en', 'ar']) {
      const html = renderToString(h(DayStory, { lang }))
      expect((html.match(/data-ds="/g) || []).length).toBe(5)
      expect(html).toContain('data-step="0"')
      expect(html).toContain('ds__layer--4')
      expect(html).not.toMatch(/<time/)
      expect(html).toContain(lang === 'en' ? 'Today’s times' : 'مواقيت اليوم')
      expect(html).not.toContain('role="alert"')
    }
  })
  it('yığcam kart (ana səhifə): SSR-də 5 keçid, yer tutucu vaxt; tam ekran hekayə yalnız düymə ilə', () => {
    const html = renderToString(h(DayStoryCard, { lang: 'en' }))
    expect((html.match(/class="dsc__it"/g) || []).length).toBe(5)
    expect(html).not.toMatch(/<time/)
    expect(html).toContain('data-testid="ds-open"')
    expect(html).not.toContain('ds__stage')
  })
  it('CSS: sürüşməyə bağlı animasiya yalnız dəstək və hərəkət icazəsi olanda; sinif adlarında stat/num/count yoxdur', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../src/styles/DayStory.css'), 'utf8')
    const sup = css.indexOf('@supports (animation-timeline: view())')
    expect(sup).toBeGreaterThan(0)
    expect(css.indexOf('view-timeline: --ds-day')).toBeGreaterThan(sup)
    expect(css.slice(sup)).toMatch(/prefers-reduced-motion: no-preference/)
    const classes = [...css.matchAll(/\.(ds__[\w-]+)/g)].map(m => m[1])
    for (const c of classes) expect(c).not.toMatch(/stat|num|count/)
  })
})
