import { describe, expect, it } from 'vitest'
import { classifyKind, isValidIsoDate, normalizeDescription, parseInstallment, redactSensitive } from './normalize'

describe('normalizeDescription', () => {
  it('remove acentos, pontuação e caixa', () => {
    expect(normalizeDescription('  Padaria Pão-Quente  *SP ')).toBe('padaria pao quente sp')
    expect(normalizeDescription('Farmácia Saúde Já')).toBe('farmacia saude ja')
  })

  it('torna equivalentes descrições que só diferem em formatação', () => {
    expect(normalizeDescription('Mp *Loja')).toBe(normalizeDescription('MP*LOJA'))
  })
})

describe('parseInstallment', () => {
  it.each([
    ['Loja - Parcela 2/6', { n: 2, total: 6 }],
    ['Mlp *Kabum-Kabum - Parcela 7/10', { n: 7, total: 10 }],
    ['Loja parcela 1 / 3', { n: 1, total: 3 }],
  ])('%s', (title, expected) => {
    expect(parseInstallment(title)).toEqual(expected)
  })

  it.each(['Loja', 'Parcela 0/6', 'Parcela 7/6', 'Parcelamento 2/6'])('ignora %j', (title) => {
    expect(parseInstallment(title)).toBeUndefined()
  })
})

describe('classifyKind', () => {
  it.each([
    ['Padaria', 1250, 'compra'],
    ['Loja - Parcela 2/6', 14990, 'compra'],
    ['Estorno de "Loja"', -5990, 'estorno'],
    ['Pagamento recebido', -85000, 'pagamento'],
    ['Pagamento em 15 OUT', -15777, 'pagamento'],
    ['IOF de "Loja Internacional"', 117, 'tarifa'],
    ['Juros de mora', 412, 'tarifa'],
    ['Multa por atraso', 200, 'tarifa'],
    ['Anuidade 3/12', 1500, 'tarifa'],
    ['Encargos', 300, 'tarifa'],
  ] as const)('%s (%i) -> %s', (title, cents, kind) => {
    expect(classifyKind(title, cents)).toBe(kind)
  })

  it('crédito sem tipo reconhecido exige revisão', () => {
    expect(classifyKind('Crédito de ajuste', -1000)).toBe('desconhecido')
  })

  it('sinal incoerente com o tipo exige revisão', () => {
    expect(classifyKind('Estorno de "Loja"', 5990)).toBe('desconhecido')
    expect(classifyKind('Pagamento recebido', 85000)).toBe('desconhecido')
    expect(classifyKind('IOF', -117)).toBe('desconhecido')
  })

  it('valor zero exige revisão', () => {
    expect(classifyKind('Padaria', 0)).toBe('desconhecido')
  })

  it('não confunde loja que começa com palavra parecida', () => {
    expect(classifyKind('Jurosmania Brinquedos', 5000)).toBe('compra')
    expect(classifyKind('Pagamentos Fáceis Ltda', 5000)).toBe('compra')
    expect(classifyKind('Pagamento Recebidores Ltda', 500)).toBe('compra')
    expect(classifyKind('Pagamento Faturamento Ltda', 500)).toBe('compra')
  })
})

describe('redactSensitive', () => {
  it('mantém descrições normais, inclusive com números curtos', () => {
    for (const text of ['Loja 123', 'Parcela 2/6', 'Posto BR 101 km 23', 'Pedido 2026110512']) {
      expect(redactSensitive(text)).toBe(text)
    }
  })
  it('mascara CNPJ formatado', () => {
    expect(redactSensitive('Loja 11.222.333/0001-81')).toBe('Loja [removido]')
  })
})

describe('isValidIsoDate', () => {
  it.each(['2026-11-25', '2024-02-29', '2026-12-31'])('aceita %s', (d) => {
    expect(isValidIsoDate(d)).toBe(true)
  })
  it.each(['2026-02-29', '2026-13-01', '2026-11-31', '2026-11-00', '25/11/2026', '2026-1-5', '0000-02-28', '1899-12-31'])('rejeita %s', (d) => {
    expect(isValidIsoDate(d)).toBe(false)
  })
})
