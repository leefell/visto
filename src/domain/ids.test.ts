import { describe, expect, it } from 'vitest'
import { type BatchContext, computeBatchId, computeLineId, hashFileBytes } from './ids'

const ctx: BatchContext = { profileId: 'p1', bank: 'nubank', cardLabel: 'Nubank Alexandre', referenceMonth: '2026-11' }
const bytes = (s: string) => new TextEncoder().encode(s)

describe('IDs estáveis', () => {
  it('mesmo arquivo no mesmo contexto gera o mesmo lote', async () => {
    const h = await hashFileBytes(bytes('date,title,amount\n2026-11-01,Café,8.90'))
    expect(await computeBatchId(h, ctx)).toBe(await computeBatchId(h, { ...ctx }))
  })

  it('o hash é dos bytes: um byte diferente muda o lote', async () => {
    const a = await hashFileBytes(bytes('x\n'))
    const b = await hashFileBytes(bytes('x\r\n'))
    expect(a).not.toBe(b)
  })

  it.each([
    ['perfil', { profileId: 'p2' }],
    ['cartão', { cardLabel: 'Outro' }],
    ['mês', { referenceMonth: '2026-12' }],
  ])('mesmo arquivo com outro %s gera outro lote', async (_, change) => {
    const h = await hashFileBytes(bytes('abc'))
    expect(await computeBatchId(h, ctx)).not.toBe(await computeBatchId(h, { ...ctx, ...change }))
  })

  it('não colide por concatenação de campos', async () => {
    const h = await hashFileBytes(bytes('abc'))
    const a = await computeBatchId(h, { ...ctx, profileId: 'a', cardLabel: 'b|c' })
    const b = await computeBatchId(h, { ...ctx, profileId: 'a|b', cardLabel: 'c' })
    expect(a).not.toBe(b)
  })

  it('ignora espaços nas pontas do rótulo do cartão', async () => {
    const h = await hashFileBytes(bytes('abc'))
    expect(await computeBatchId(h, { ...ctx, cardLabel: '  Nubank Alexandre ' })).toBe(await computeBatchId(h, ctx))
  })

  it('vetor fixo: a fórmula documentada em docs/contracts.md gera este ID', async () => {
    const h = await hashFileBytes(bytes('abc'))
    expect(h).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(await computeBatchId(h, ctx)).toMatchInlineSnapshot(`"b_25aa69d2601d02dadb6739f0"`)
  })

  it('linhas idênticas em posições diferentes têm IDs diferentes e reprodutíveis', () => {
    expect(computeLineId('b_1', 3)).not.toBe(computeLineId('b_1', 4))
    expect(computeLineId('b_1', 3)).toBe(computeLineId('b_1', 3))
  })
})
