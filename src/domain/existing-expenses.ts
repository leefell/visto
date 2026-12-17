/**
 * Leitura e validação do JSON de gastos existentes (contrato em docs/contracts.md).
 *
 * {
 *   "schemaVersion": 1,
 *   "expenses": [
 *     { "id": "g-1", "date": "2026-11-03", "description": "Jantar", "amountCents": 8790, "card": "Nubank" }
 *   ]
 * }
 */

import { isValidIsoDate } from './normalize'
import type { ExistingExpense } from './types'

export interface ExistingExpensesResult {
  expenses: ExistingExpense[]
  /** Erros com o índice (0-based) do item em "expenses", ou -1 para erro no documento. */
  errors: { index: number; reason: string }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseExistingExpenses(json: string): ExistingExpensesResult {
  const result: ExistingExpensesResult = { expenses: [], errors: [] }

  let doc: unknown
  try {
    doc = JSON.parse(json)
  } catch {
    result.errors.push({ index: -1, reason: 'O arquivo não é um JSON válido.' })
    return result
  }

  if (!isRecord(doc) || doc.schemaVersion !== 1 || !Array.isArray(doc.expenses)) {
    result.errors.push({ index: -1, reason: 'Esperava { "schemaVersion": 1, "expenses": [...] }.' })
    return result
  }

  const seenIds = new Set<string>()
  doc.expenses.forEach((item: unknown, index: number) => {
    if (!isRecord(item)) {
      result.errors.push({ index, reason: 'Item não é um objeto.' })
      return
    }
    const { id, date, description, amountCents, card } = item
    if (typeof id !== 'string' || id.trim() === '') {
      result.errors.push({ index, reason: 'Campo "id" ausente ou vazio.' })
      return
    }
    if (seenIds.has(id)) {
      // Não ecoa o valor: o ID vem de fora e pode conter dado pessoal.
      result.errors.push({ index, reason: 'ID repetido (já usado por um item anterior).' })
      return
    }
    if (typeof date !== 'string' || !isValidIsoDate(date)) {
      result.errors.push({ index, reason: 'Campo "date" deve ser AAAA-MM-DD.' })
      return
    }
    if (typeof description !== 'string') {
      result.errors.push({ index, reason: 'Campo "description" deve ser texto.' })
      return
    }
    if (typeof amountCents !== 'number' || !Number.isSafeInteger(amountCents)) {
      result.errors.push({ index, reason: 'Campo "amountCents" deve ser inteiro (centavos).' })
      return
    }
    if (card !== undefined && typeof card !== 'string') {
      result.errors.push({ index, reason: 'Campo "card", se presente, deve ser texto.' })
      return
    }
    seenIds.add(id)
    const expense: ExistingExpense = { id, date, description, amountCents }
    if (card !== undefined) expense.card = card
    result.expenses.push(expense)
  })

  return result
}
