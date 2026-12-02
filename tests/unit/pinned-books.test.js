// Sabit kitablar: həmişə birinci, admin siyahısındakı eyni PDF təkrarlanmır
import { describe, it, expect, vi } from 'vitest'
vi.mock('../../src/api/content', () => ({ getAll: vi.fn(), addDocument: vi.fn(), updateDocument: vi.fn(), deleteDocument: vi.fn(), subscribeToCollection: vi.fn(), COLLECTIONS: { BOOKS: 'books' } }))
import { PINNED_BOOKS, pinBooks } from '../../src/data/books.js'

describe('pinBooks', () => {
  it('sabit kitab birincidir, üz qabığı var, qalan sıra dəyişmir', () => {
    const r = pinBooks([{ id: 'a', pdfUrl: 'x' }, { id: 'b', pdfUrl: '' }])
    expect(r.map(b => b.id)).toEqual([PINNED_BOOKS[0].id, 'a', 'b'])
    expect(r[0].title.az).toBe('Ən mühüm dini bilgilər')
    expect(r[0].coverByLang.az).toMatch(/^data:image\/svg/)
  })
  it('eyni PDF ikinci dəfə göstərilmir', () => {
    expect(pinBooks([{ id: 'dup', pdfUrl: PINNED_BOOKS[0].pdfUrl }]).map(b => b.id)).toEqual([PINNED_BOOKS[0].id])
  })
})
