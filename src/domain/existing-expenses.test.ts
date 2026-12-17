import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseExistingExpenses } from './existing-expenses'

describe('parseExistingExpenses', () => {
  it('lê a fixture da demo', () => {
    const json = readFileSync(resolve(__dirname, '../../fixtures/existing-expenses.json'), 'utf8')
    const result = parseExistingExpenses(json)
    expect(result.errors).toEqual([])
    expect(result.expenses).toHaveLength(5)
    expect(result.expenses[0]).toEqual({
      id: 'gasto-jantar',
      date: '2026-10-27',
      description: 'Jantar de aniversário',
      amountCents: 8790,
      card: 'Nubank Alexandre',
    })
  })

  it('rejeita JSON inválido e versão errada', () => {
    expect(parseExistingExpenses('{').errors[0]?.index).toBe(-1)
    expect(parseExistingExpenses('{"schemaVersion":2,"expenses":[]}').errors[0]?.index).toBe(-1)
  })

  it('aponta o item com problema e mantém os válidos', () => {
    const doc = {
      schemaVersion: 1,
      expenses: [
        { id: 'a', date: '2026-11-01', description: 'ok', amountCents: 100 },
        { id: 'b', date: '01/11/2026', description: 'data', amountCents: 100 },
        { id: 'c', date: '2026-11-01', description: 'float', amountCents: 1.5 },
        { id: 'a', date: '2026-11-01', description: 'repetido', amountCents: 100 },
        { date: '2026-11-01', description: 'sem id', amountCents: 100 },
      ],
    }
    const result = parseExistingExpenses(JSON.stringify(doc))
    expect(result.expenses.map((e) => e.id)).toEqual(['a'])
    expect(result.errors.map((e) => e.index)).toEqual([1, 2, 3, 4])
  })

  it('mensagem de ID repetido não ecoa o valor recebido', () => {
    const doc = {
      schemaVersion: 1,
      expenses: [
        { id: '529.982.247-25', date: '2026-11-01', description: 'x', amountCents: 1 },
        { id: '529.982.247-25', date: '2026-11-01', description: 'y', amountCents: 1 },
      ],
    }
    const result = parseExistingExpenses(JSON.stringify(doc))
    expect(JSON.stringify(result.errors)).not.toContain('529')
  })
})
