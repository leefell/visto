import { describe, expect, it } from 'vitest'
import { buildConferenceCsv, buildExportV1, effectiveDecision, spreadsheetText } from './export'
import type { ReviewLine } from './review'

const line = (over: Partial<ReviewLine> & Pick<ReviewLine, 'id'>): ReviewLine => ({
  sourceLine: 2,
  date: '2026-10-16',
  description: 'Padaria',
  normalizedDescription: 'padaria',
  amountCents: 1250,
  kind: 'compra',
  ...over,
})

const lines: ReviewLine[] = [
  line({ id: 'b_l2' }),
  line({ id: 'b_l3', description: 'Café', amountCents: 890 }),
  line({ id: 'b_l4', description: 'Loja - Parcela 2/6', amountCents: 14990, installment: { n: 2, total: 6 } }),
  line({ id: 'b_l5', description: 'Estorno de "X"', amountCents: -5990, kind: 'estorno' }),
  line({ id: 'b_l6', description: 'Pagamento recebido', amountCents: -85000, kind: 'pagamento' }),
  line({ id: 'b_l7', description: 'IOF', amountCents: 117, kind: 'tarifa' }),
  line({ id: 'b_l8', description: 'Jantar', amountCents: 8790 }),
]
const ctx = { batchId: 'b', bank: 'nubank' as const, card: 'Nubank Alexandre', referenceMonth: '2026-11' }

describe('effectiveDecision', () => {
  it('compra sem decisão vira adicionar; tarifa sem decisão fica sem; estorno e pagamento nunca', () => {
    expect(effectiveDecision(lines[0]!, {})).toEqual({ action: 'add' })
    expect(effectiveDecision(lines[5]!, {})).toBeUndefined()
    expect(effectiveDecision(lines[3]!, { b_l5: { action: 'add' } })).toBeUndefined()
    expect(effectiveDecision(lines[4]!, { b_l6: { action: 'add' } })).toBeUndefined()
  })
})

describe('buildExportV1', () => {
  const out = buildExportV1(ctx, lines, {
    b_l3: { action: 'ignore' },
    b_l7: { action: 'add' },
    b_l8: { action: 'link', expenseId: 'gasto-jantar' },
  })

  it('cabeçalho do contrato', () => {
    expect(out).toMatchObject({ schemaVersion: 1, batchId: 'b', bank: 'nubank', card: 'Nubank Alexandre', referenceMonth: '2026-11' })
  })

  it('exporta compras adicionadas e tarifa escolhida, sem estorno, pagamento ou ignorada', () => {
    expect(out.items.map((i) => i.id)).toEqual(['b_l2', 'b_l4', 'b_l7'])
  })

  it('parcela 2 de 6 exporta só o valor do ciclo, com metadado, sem gerar as próximas', () => {
    const parcela = out.items.filter((i) => i.description.startsWith('Loja'))
    expect(parcela).toEqual([
      { id: 'b_l4', date: '2026-10-16', description: 'Loja - Parcela 2/6', amountCents: 14990, kind: 'compra', installment: { n: 2, total: 6 } },
    ])
  })

  it('vínculos vão em links, não em items', () => {
    expect(out.links).toEqual([{ lineId: 'b_l8', existingExpenseId: 'gasto-jantar' }])
  })

  it('é determinístico: exportar de novo gera o mesmo conteúdo', () => {
    const again = buildExportV1(ctx, lines, {
      b_l3: { action: 'ignore' },
      b_l7: { action: 'add' },
      b_l8: { action: 'link', expenseId: 'gasto-jantar' },
    })
    expect(JSON.stringify(again)).toBe(JSON.stringify(out))
  })
})

describe('spreadsheetText', () => {
  it.each([
    ['=HYPERLINK("x")', `"'=HYPERLINK(""x"")"`],
    ['+55 loja', "'+55 loja"],
    ['-desconto', "'-desconto"],
    ['@conta', "'@conta"],
    ['Restaurante Sabor; Arte', '"Restaurante Sabor; Arte"'],
    ['Loja comum', 'Loja comum'],
  ])('%s', (input, expected) => {
    expect(spreadsheetText(input)).toBe(expected)
  })
})

describe('buildConferenceCsv', () => {
  const csv = buildConferenceCsv(lines.slice(0, 5), { b_l2: 'conferido', b_l3: 'nao-reconheco' }, 'Ourocard Mãe')

  it('começa com BOM e usa ; e CRLF', () => {
    expect(csv.startsWith('﻿Data;Descrição;Parcela;Cartão;Tipo;Valor (R$);Situação\r\n')).toBe(true)
  })

  it('data dd/mm/aaaa, vírgula decimal, situação legível', () => {
    const rows = csv.slice(1).trim().split('\r\n')
    expect(rows[1]).toBe('16/10/2026;Padaria;;Ourocard Mãe;Compra;12,50;Conferido')
    expect(rows[2]).toBe('16/10/2026;Café;;Ourocard Mãe;Compra;8,90;Não reconheço')
    expect(rows[3]).toBe('16/10/2026;Loja - Parcela 2/6;2 de 6;Ourocard Mãe;Compra;149,90;Não conferido')
    expect(rows[4]).toBe('16/10/2026;"Estorno de ""X""";;Ourocard Mãe;Estorno;-59,90;Não conferido')
  })
})

describe('tipo desconhecido', () => {
  const unknown = line({ id: 'b_l9', description: 'Crédito de ajuste', amountCents: -1000, kind: 'desconhecido' })
  it('nunca é exportado como despesa, mesmo com decisão de adicionar ou vincular', () => {
    expect(effectiveDecision(unknown, { b_l9: { action: 'add' } })).toBeUndefined()
    expect(effectiveDecision(unknown, { b_l9: { action: 'link', expenseId: 'x' } })).toBeUndefined()
    const out = buildExportV1(ctx, [unknown], { b_l9: { action: 'add' } })
    expect(out.items).toEqual([])
    expect(out.links).toEqual([])
  })
  it('pode ser ignorado', () => {
    expect(effectiveDecision(unknown, { b_l9: { action: 'ignore' } })).toEqual({ action: 'ignore' })
  })
})
