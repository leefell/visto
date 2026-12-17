import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseNubankCsv } from '../readers/nubank-csv'
import { parseExistingExpenses } from './existing-expenses'
import { computeLineId } from './ids'
import {
  findPending,
  remainingCandidates,
  suggestExpenseLinks,
  suggestHistoryOverlap,
  validateDecisions,
} from './matching'
import type { Decisions, HistoryEntry, ReviewLine } from './review'

function readFixture(path: string): string {
  return readFileSync(new URL(`../../fixtures/${path}`, import.meta.url), 'utf8')
}

function readLines(name: string): ReviewLine[] {
  const { lines, errors } = parseNubankCsv(readFixture(`nubank/${name}.csv`))
  expect(errors).toEqual([])
  return lines.map((line) => ({ ...line, id: computeLineId(name, line.sourceLine) }))
}

function readHistory(batchId: string): HistoryEntry[] {
  return readLines(batchId).map(({ id, date, amountCents, normalizedDescription }) => ({
    id, batchId, date, amountCents, normalizedDescription,
  }))
}

function readExpenses() {
  const result = parseExistingExpenses(readFixture('existing-expenses.json'))
  expect(result.errors).toEqual([])
  return result.expenses
}

const card = '  NÚBANK ALEXANDRE '

describe('histórico da fatura', () => {
  it('sugere as três compras anteriores e deixa só as duas novas após confirmação', () => {
    const history = readHistory('aberta-retrato-1')
    const lines = readLines('aberta-retrato-2')
    const suggestions = suggestHistoryOverlap(lines, history)
    const repeated = lines.slice(0, 3)
    expect(history).toHaveLength(3)
    expect(suggestions).toEqual(Object.fromEntries(repeated.map(({ id }, index) => [
      id, { strong: [history[index]!.id], weak: [] },
    ])))
    expect(findPending(lines, {}, {}, suggestions)).toEqual(repeated.map(({ id }) => ({
      lineId: id, reasons: ['possivel-repeticao'],
    })))

    const decisions: Decisions = {}
    for (const [index, line] of repeated.entries()) {
      decisions[line.id] = { action: 'already-imported', historyId: history[index]!.id }
    }
    expect(validateDecisions(lines, decisions)).toEqual([])
    expect(findPending(lines, decisions, {}, suggestions)).toEqual([])
    expect(lines.filter(({ id }) => !decisions[id]).map(({ sourceLine }) => sourceLine)).toEqual([5, 6])
  })

  it('permite associar somente um dos dois cafés ao lançamento anterior', () => {
    const history = readHistory('cafe-retrato-1')
    const lines = readLines('cafe-retrato-2')
    const [first, second] = lines
    const [previous] = history
    assert(first && second && previous)
    const suggestions = suggestHistoryOverlap(lines, history)
    const firstSuggestion = suggestions[first.id]
    const secondSuggestion = suggestions[second.id]
    assert(firstSuggestion && secondSuggestion)
    expect(first.id).not.toBe(second.id)
    expect(firstSuggestion.strong).toEqual([previous.id])
    expect(secondSuggestion.strong).toEqual([previous.id])

    const decisions: Decisions = { [first.id]: { action: 'already-imported', historyId: previous.id } }
    expect(remainingCandidates(first.id, firstSuggestion.strong, decisions, 'history')).toEqual([previous.id])
    expect(remainingCandidates(second.id, secondSuggestion.strong, decisions, 'history')).toEqual([])
    expect(findPending(lines, decisions, {}, suggestions)).toEqual([])
    expect(validateDecisions(lines, { ...decisions, [second.id]: { action: 'add' } })).toEqual([])
    expect(validateDecisions(lines, { ...decisions, [second.id]: decisions[first.id] })).toEqual([
      'Linha 3: lançamento do histórico já associado a outra linha.',
    ])
  })

  it('pede confirmação para a descrição alterada e preserva a ordem em cada grupo', () => {
    const [previous] = readHistory('pendente-retrato-1')
    const lines = readLines('pendente-retrato-2')
    const [current] = lines
    assert(previous && current)
    const weak = suggestHistoryOverlap(lines, [previous])
    expect(weak[current.id]).toEqual({ strong: [], weak: [previous.id] })
    expect(findPending(lines, {}, {}, weak)).toEqual([
      { lineId: current.id, reasons: ['possivel-repeticao'] },
    ])

    const sameDescription = { ...previous, normalizedDescription: current.normalizedDescription }
    const mixed = suggestHistoryOverlap(lines, [
      previous,
      { ...sameDescription, id: 'forte-a' },
      { ...previous, id: 'fraca-b' },
      { ...sameDescription, id: 'forte-b' },
      { ...sameDescription, id: 'outra-data', date: '2026-11-23' },
      { ...sameDescription, id: 'outro-valor', amountCents: previous.amountCents + 1 },
    ])
    expect(mixed[current.id]).toEqual({ strong: ['forte-a', 'forte-b'], weak: [previous.id, 'fraca-b'] })
    expect(suggestHistoryOverlap([], [previous])).toEqual({})
  })
})

describe('gastos existentes', () => {
  it('sugere o jantar, mantém o mercado ambíguo e exclui a farmácia de outro cartão', () => {
    const lines = readLines('fatura-ficticia')
    const suggestions = suggestExpenseLinks(lines, readExpenses(), card)
    const market = computeLineId('fatura-ficticia', 6)
    const restaurant = computeLineId('fatura-ficticia', 9)
    const pharmacy = computeLineId('fatura-ficticia', 14)
    const decisions: Decisions = {}
    expect(suggestions[restaurant]).toEqual({ candidates: ['gasto-jantar'] })
    expect(suggestions[market]).toEqual({ candidates: ['gasto-mercado-a', 'gasto-mercado-b'] })
    expect(suggestions).not.toHaveProperty(pharmacy)
    expect(findPending(lines, decisions, suggestions, {})).toEqual(expect.arrayContaining([
      { lineId: restaurant, reasons: ['gasto-sugerido'] },
      { lineId: market, reasons: ['gasto-ambiguo'] },
    ]))
    expect(decisions).toEqual({})
  })

  it('aceita gasto sem cartão e compara o rótulo sem alterar pontuação', () => {
    const lines = readLines('fatura-ficticia')
    const expenses = readExpenses()
    const dinner = expenses[0]
    const restaurant = computeLineId('fatura-ficticia', 9)
    const refund = lines.find(({ kind }) => kind === 'estorno')
    assert(dinner && refund)
    const suggestions = suggestExpenseLinks(lines, [
      { ...dinner, id: 'sem-cartao', card: undefined },
      { ...dinner, id: 'rotulo-diferente', card: 'Nubank-Alexandre' },
      { ...dinner, id: 'data-diferente', date: '2026-10-28' },
      { ...dinner, id: 'valor-diferente', amountCents: dinner.amountCents + 1 },
      { ...dinner, id: 'estorno', date: refund.date, amountCents: refund.amountCents },
      dinner,
    ], card)
    expect(suggestions).toEqual({ [restaurant]: { candidates: ['sem-cartao', 'gasto-jantar'] } })
  })

  it('retira o gasto do segundo café quando o primeiro confirma o vínculo', () => {
    const lines = readLines('fatura-ficticia').filter(({ sourceLine }) => sourceLine === 3 || sourceLine === 4)
    const [first, second] = lines
    assert(first && second)
    const suggestions = suggestExpenseLinks(lines, readExpenses(), card)
    const firstSuggestion = suggestions[first.id]
    const secondSuggestion = suggestions[second.id]
    assert(firstSuggestion && secondSuggestion)
    const decisions: Decisions = { [first.id]: { action: 'link', expenseId: 'gasto-cafe' } }
    expect(firstSuggestion.candidates).toEqual(['gasto-cafe'])
    expect(secondSuggestion.candidates).toEqual(['gasto-cafe'])
    expect(remainingCandidates(first.id, firstSuggestion.candidates, decisions, 'expense')).toEqual(['gasto-cafe'])
    expect(remainingCandidates(second.id, secondSuggestion.candidates, decisions, 'expense')).toEqual([])
    expect(findPending(lines, decisions, suggestions, {})).toEqual([])
    expect(validateDecisions(lines, { ...decisions, [second.id]: decisions[first.id] })).toEqual([
      'Linha 4: gasto existente já vinculado a outra linha.',
    ])
  })
})

describe('pendências e decisões', () => {
  it('exige decisão explícita para tarifas e tipo desconhecido, mas pula créditos identificados', () => {
    const lines = readLines('fatura-ficticia')
    const id = (position: number) => computeLineId('fatura-ficticia', position)
    const history = { strong: ['anterior'], weak: [] }
    const historySuggestions = { [id(7)]: history, [id(8)]: history, [id(11)]: history }
    expect(findPending(lines, {}, {}, historySuggestions)).toEqual([
      { lineId: id(11), reasons: ['tarifa', 'possivel-repeticao'] },
      { lineId: id(13), reasons: ['tipo-desconhecido'] },
      { lineId: id(15), reasons: ['tarifa'] },
    ])

    const decisions: Decisions = {
      [id(11)]: { action: 'add' },
      [id(13)]: { action: 'ignore' },
      [id(15)]: { action: 'ignore' },
    }
    expect(findPending(lines, decisions, {}, historySuggestions)).toEqual([])
    expect(validateDecisions(lines, decisions)).toEqual([])
  })

  it.each([7, 8])('rejeita adicionar ou vincular o crédito da linha %i', (position) => {
    const lines = readLines('fatura-ficticia')
    const id = computeLineId('fatura-ficticia', position)
    expect(validateDecisions(lines, { [id]: { action: 'add' } })).toHaveLength(1)
    expect(validateDecisions(lines, { [id]: { action: 'link', expenseId: 'gasto' } })).toHaveLength(1)
    expect(validateDecisions(lines, { [id]: { action: 'ignore' } })).toEqual([])
  })
})
