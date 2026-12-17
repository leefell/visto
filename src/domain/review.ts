/**
 * Tipos da revisão (Semana 2). As funções ficam em ./matching.ts.
 * Ver docs/SPEC.md: "Fluxo de uso", "Regras de domínio" e "Critérios de aceite".
 */

import type { NormalizedLine } from './types'

/** Linha da fatura atual, já com ID estável (ver ids.ts). */
export interface ReviewLine extends NormalizedLine {
  id: string
}

/** Lançamento confirmado num lote anterior do mesmo perfil, cartão e mês. */
export interface HistoryEntry {
  /** ID estável do lançamento no lote anterior. */
  id: string
  batchId: string
  date: string
  normalizedDescription: string
  amountCents: number
}

export type Decision =
  | { action: 'add' }
  | { action: 'link'; expenseId: string }
  | { action: 'ignore' }
  | { action: 'already-imported'; historyId: string }

/** Decisões por ID de linha. Linha sem entrada = sem decisão ainda. */
export type Decisions = Record<string, Decision | undefined>

export interface ExpenseSuggestion {
  /** Gastos existentes com mesma data e valor, no mesmo cartão (ou sem cartão). */
  candidates: string[]
}

export interface HistorySuggestion {
  /** Data, descrição normalizada e valor iguais. */
  strong: string[]
  /** Só data e valor iguais; descrição diferente. */
  weak: string[]
}

export type PendingReason =
  | 'tipo-desconhecido'
  | 'tarifa'
  | 'gasto-ambiguo'
  | 'gasto-sugerido'
  | 'possivel-repeticao'

export interface Pending {
  lineId: string
  reasons: PendingReason[]
}
