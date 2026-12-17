import { describe, expect, it } from 'vitest'
import { loadInvoice } from './session'

const bytes = (s: string) => new TextEncoder().encode(s)

describe('loadInvoice', () => {
  it('mascara número de cartão colado no rótulo', async () => {
    const r = await loadInvoice(bytes('date,title,amount\n2026-11-01,Padaria,10.00'), 'f.csv', {
      cardLabel: 'Meu 4111 1111 1111 1111',
      referenceMonth: '2026-11',
    })
    expect(r.ok && r.session.cardLabel).toBe('Meu [removido]')
  })

  it('usa o mês do nome do arquivo quando o mês não é informado', async () => {
    const r = await loadInvoice(bytes('date,title,amount\n2026-10-01,Padaria,10.00'), 'Nubank_2026-10-22.csv', { referenceMonth: '' })
    expect(r.ok && r.session.referenceMonth).toBe('2026-10')
  })

  it('cabeçalho certo sem nenhuma linha válida devolve os erros por linha', async () => {
    const r = await loadInvoice(bytes('date,title,amount\n2026-13-01,Padaria,10.00'), 'f.csv')
    expect(r).toMatchObject({ ok: false, reason: 'sem-linhas', errors: [{ sourceLine: 2 }] })
  })

  it('binário ou outro formato vira não reconhecido', async () => {
    expect(await loadInvoice(new Uint8Array([0xff, 0xfe, 0x00, 0x41]), 'x.xlsx')).toMatchObject({ ok: false, reason: 'nao-reconhecido' })
    expect(await loadInvoice(bytes('Data;Valor\n01/11;10'), 'x.csv')).toMatchObject({ ok: false, reason: 'nao-reconhecido' })
  })
})

describe('loadInvoice — PDF', () => {
  const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])
  it('lê PDF do Nubank pelo leitor injetado e usa o mês do vencimento', async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const lines = readFileSync(resolve(__dirname, '../../fixtures/nubank/fatura-ficticia-pdf.txt'), 'utf8').split(/\r?\n/).filter(Boolean)
    const r = await loadInvoice(pdfBytes, 'fatura.pdf', { readPdfLines: async () => lines })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.session.referenceMonth).toBe('2027-01')
    expect(r.session.lines).toHaveLength(9)
    expect(r.session.lines[0]!.id).toBe(`${r.session.batchId}_l1`)
  })

  it('PDF que não é fatura do Nubank, ou que falha ao abrir, não é reconhecido', async () => {
    expect(await loadInvoice(pdfBytes, 'x.pdf', { readPdfLines: async () => ['Extrato da conta'] })).toMatchObject({ ok: false, reason: 'nao-reconhecido' })
    expect(await loadInvoice(pdfBytes, 'x.pdf', { readPdfLines: async () => { throw new Error('senha') } })).toMatchObject({ ok: false, reason: 'nao-reconhecido' })
  })
})
