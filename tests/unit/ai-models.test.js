// server/ai-models.js — əsas model bağlananda ehtiyat modelə keçid
import { describe, it, expect } from 'vitest'
import M from '../../server/ai-models.js'

const res = (status, body = '') => new Response(body, { status })
const make = (answers, opts = {}) => {
  const asked = []
  const client = M.createModelClient({
    url: 'http://x/', key: 'k', model: 'old/model', fallbacks: ['new/a', 'new/b'], log: () => {}, maxTokens: 10,
    fetchFn: async (_u, o) => { const b = JSON.parse(o.body); asked.push(b.model + (b.reasoning ? '' : ' -r')); return answers(b) },
    ...opts,
  })
  return { client, asked }
}

describe('AI model zənciri', () => {
  it('model tapılmır (404) → növbəti model; ölü model sonrakı sorğuda bir də çağırılmır', async () => {
    const { client, asked } = make((b) => (b.model === 'old/model' ? res(404, 'Not Found') : res(200, '{}')))
    expect((await client.call([], false)).ok).toBe(true)
    await client.call([], false)
    expect(asked).toEqual(['old/model', 'new/a', 'new/a'])
    expect(client.status()).toEqual({ ok: true, reason: '' })
  })
  it('400 "not a valid model ID" də model xətasıdır; adi 400 — reasoning-siz təkrar', async () => {
    const a = make((b) => (b.model === 'old/model' ? res(400, 'old/model is not a valid model ID') : res(200)))
    await a.client.call([], false)
    expect(a.asked).toEqual(['old/model', 'new/a'])
    const b = make((x) => (x.reasoning ? res(400, 'reasoning unsupported') : res(200)))
    await b.client.call([], false)
    expect(b.asked).toEqual(['old/model', 'old/model -r'])
  })
  it('müvəqqəti xəta (429/5xx) → növbəti model, amma model ölü sayılmır', async () => {
    let n = 0
    const { client, asked } = make(() => (n++ ? res(200) : res(503)))
    await client.call([], false)
    await client.call([], false)
    expect(asked).toEqual(['old/model', 'new/a', 'old/model'])
  })
  it('balans / açar xətası → zəncir dayanır, səbəb bildirilir', async () => {
    for (const [st, reason] of [[402, 'credit'], [401, 'auth']]) {
      const { client, asked } = make(() => res(st))
      await expect(client.call([], false)).rejects.toMatchObject({ reason })
      expect(asked).toEqual(['old/model'])
      expect(client.status()).toEqual({ ok: false, reason })
    }
  })
  it('kataloqda olmayan model əvvəlcədən ötürülür; hamısı yoxdursa — yenə cəhd olunur', () => {
    const { client } = make(() => res(200))
    client.setCatalog([{ id: 'new/b' }])
    expect(client.current()).toBe('new/b')
    client.setCatalog([{ id: 'başqa' }])
    expect(client.current()).toBe('old/model')
  })
})
