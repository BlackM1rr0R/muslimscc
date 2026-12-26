import { expect, it } from 'vitest'
import { scan } from '../../scripts/check-secrets.mjs'

// Nümunələr hissə-hissə yığılır ki, yoxlayıcı bu faylın özünü tutmasın
it('açar formalarını tanıyır, adi mətnə toxunmur, dəyəri qaytarmır', () => {
  const x = (n) => 'a1B2'.repeat(n)
  for (const s of ['GOCSPX' + '-' + x(7), 'gh' + 'p_' + x(9), 'AK' + 'IA' + 'ABCD1234EFGH5678', 'sk' + '-or-' + x(8), '-----BEGIN ' + 'PRIVATE KEY-----\n' + x(12)]) {
    const r = scan('birinci\n' + s)
    expect(r, s.slice(0, 6)).toHaveLength(1)
    expect(r[0].line).toBe(2)
    expect(JSON.stringify(r)).not.toContain(x(4))
  }
  expect(scan('YOUTUBE_CLIENT_SECRET=…  sk-something  re_turn')).toEqual([])
})
