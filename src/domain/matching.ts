import type {
  Decisions,
  ExpenseSuggestion,
  HistoryEntry,
  HistorySuggestion,
  Pending,
  PendingReason,
  ReviewLine,
} from './review'
import type { ExistingExpense } from './types'

function normalizeCard(label: string): string {
  return label.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function dateAndAmount({ date, amountCents }: { date: string; amountCents: number }): string {
  return `${date}:${amountCents}`
}

function indexByDateAndAmount<T extends { date: string; amountCents: number }>(items: T[]): Map<string, T[]> {
  const index = new Map<string, T[]>()
  for (const item of items) {
    const key = dateAndAmount(item)
    const group = index.get(key)
    if (group) group.push(item)
    else index.set(key, [item])
  }
  return index
}

export function suggestExpenseLinks(
  lines: ReviewLine[],
  expenses: ExistingExpense[],
  cardLabel: string,
): Record<string, ExpenseSuggestion> {
  const card = normalizeCard(cardLabel)
  const index = indexByDateAndAmount(expenses.filter((expense) =>
    expense.card === undefined || normalizeCard(expense.card) === card,
  ))
  const suggestions: Record<string, ExpenseSuggestion> = Object.create(null)

  for (const line of lines) {
    if (line.kind !== 'compra') continue
    const matches = index.get(dateAndAmount(line))
    if (matches) suggestions[line.id] = { candidates: matches.map(({ id }) => id) }
  }
  return suggestions
}

export function suggestHistoryOverlap(
  lines: ReviewLine[],
  history: HistoryEntry[],
): Record<string, HistorySuggestion> {
  const index = indexByDateAndAmount(history)
  const suggestions: Record<string, HistorySuggestion> = Object.create(null)

  for (const line of lines) {
    const matches = index.get(dateAndAmount(line))
    if (!matches) continue
    const suggestion: HistorySuggestion = { strong: [], weak: [] }
    for (const entry of matches) {
      const candidates = entry.normalizedDescription === line.normalizedDescription
        ? suggestion.strong
        : suggestion.weak
      candidates.push(entry.id)
    }
    suggestions[line.id] = suggestion
  }
  return suggestions
}

export function remainingCandidates(
  lineId: string,
  candidates: string[],
  decisions: Decisions,
  kind: 'expense' | 'history',
): string[] {
  const used = new Set<string>()
  for (const [id, decision] of Object.entries(decisions)) {
    if (id === lineId) continue
    if (kind === 'expense' && decision?.action === 'link') used.add(decision.expenseId)
    if (kind === 'history' && decision?.action === 'already-imported') used.add(decision.historyId)
  }
  return candidates.filter((id) => !used.has(id))
}

export function findPending(
  lines: ReviewLine[],
  decisions: Decisions,
  expenseSugs: Record<string, ExpenseSuggestion>,
  historySugs: Record<string, HistorySuggestion>,
): Pending[] {
  const usedExpenses = new Set<string>()
  const usedHistory = new Set<string>()
  for (const decision of Object.values(decisions)) {
    if (decision?.action === 'link') usedExpenses.add(decision.expenseId)
    if (decision?.action === 'already-imported') usedHistory.add(decision.historyId)
  }

  const pending: Pending[] = []
  for (const line of lines) {
    if (decisions[line.id] || line.kind === 'estorno' || line.kind === 'pagamento') continue

    const reasons: PendingReason[] = []
    if (line.kind === 'desconhecido') reasons.push('tipo-desconhecido')
    if (line.kind === 'tarifa') reasons.push('tarifa')

    const expenseCount = expenseSugs[line.id]?.candidates.filter((id) => !usedExpenses.has(id)).length ?? 0
    if (expenseCount === 1) reasons.push('gasto-sugerido')
    if (expenseCount > 1) reasons.push('gasto-ambiguo')

    const history = historySugs[line.id]
    if (history && [...history.strong, ...history.weak].some((id) => !usedHistory.has(id))) {
      reasons.push('possivel-repeticao')
    }

    if (reasons.length > 0) pending.push({ lineId: line.id, reasons })
  }
  return pending
}

export function validateDecisions(lines: ReviewLine[], decisions: Decisions): string[] {
  const errors: string[] = []
  const expenses = new Set<string>()
  const history = new Set<string>()

  for (const line of lines) {
    const decision = decisions[line.id]
    if (!decision) continue

    if ((line.kind === 'estorno' || line.kind === 'pagamento') &&
        (decision.action === 'add' || decision.action === 'link')) {
      errors.push(`Linha ${line.sourceLine}: ${line.kind} não pode ser adicionado nem vinculado a um gasto.`)
    }
    if (line.kind === 'desconhecido' && (decision.action === 'add' || decision.action === 'link')) {
      errors.push(`Linha ${line.sourceLine}: lançamento de tipo desconhecido só pode ser ignorado.`)
    }
    if (decision.action === 'link') {
      if (expenses.has(decision.expenseId)) {
        errors.push(`Linha ${line.sourceLine}: gasto existente já vinculado a outra linha.`)
      }
      expenses.add(decision.expenseId)
    }
    if (decision.action === 'already-imported') {
      if (history.has(decision.historyId)) {
        errors.push(`Linha ${line.sourceLine}: lançamento do histórico já associado a outra linha.`)
      }
      history.add(decision.historyId)
    }
  }
  return errors
}
