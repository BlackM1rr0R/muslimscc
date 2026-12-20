// Fondakı vərəqin başlığı (utils/titleCountdown) — 44 əlavə dil üçün ingiliscə ifadə lüğətlə tərcümə olunur
import { describe, it, expect, afterEach } from 'vitest'
import { countdownLabel } from '../../src/utils/titleCountdown.js'
import { setUiDict } from '../../src/utils/uiText.js'
import { extractUiStrings } from '../../scripts/extract-ui-strings.mjs'

afterEach(() => setUiDict(null, null))

describe('titleCountdown i18n', () => {
  it('5 əsas dil öz cümləsi ilə', () => {
    expect(countdownLabel('Əsr', 85 * 60000, 'az')).toBe('Əsr: 1:25 qaldı')
    expect(countdownLabel('Asr', 85 * 60000, 'en')).toBe('Asr: 1:25 left')
    expect(countdownLabel('Аср', 85 * 60000, 'ru')).toBe('Аср: осталось 1:25')
  })
  it('əlavə dil (interfeys "en" + lüğət): şablon tərcüməsi', () => {
    setUiDict('id', { '{0}: {1} left': '{0}: {1} lagi' })
    expect(countdownLabel('Asr', 85 * 60000, 'en')).toBe('Asr: 1:25 lagi')
  })
  it('çıxarıcı "{0}: {1} left" açarını toplayır', () => {
    expect(extractUiStrings()).toContain('{0}: {1} left')
  }, 120000)
})
