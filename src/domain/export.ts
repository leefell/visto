/**
 * Exportações (ver docs/contracts.md):
 * - JSON v1 para o organizaME: `items` (adicionar) e `links` (vínculos com gastos existentes).
 * - Planilha de conferência: CSV para Excel em pt-BR (UTF-8 com BOM, `;`, vírgula decimal).
 */

import type { Decision, Decisions, ReviewLine } from './review'
import type { BankId, TransactionKind } from './types'

/**
 * Decisão efetiva de uma linha: a escolhida pelo usuário ou, para compra sem pendência,
 * "adicionar" por padrão. Estorno e pagamento nunca são exportados.
 */
export function effectiveDecision(line: ReviewLine, decisions: Decisions): Decision | undefined {
  if (line.kind === 'estorno' || line.kind === 'pagamento') return undefined
  const chosen = decisions[line.id]
  // Só compra e tarifa viram despesa. Tipo desconhecido pode ser ignorado, nunca adicionado ou vinculado.
  if (line.kind === 'desconhecido') return chosen?.action === 'ignore' ? chosen : undefined
  return chosen ?? (line.kind === 'compra' ? { action: 'add' } : undefined)
}

export interface ExportItemV1 {
  id: string
  date: string
  description: string
  amountCents: number
  kind: TransactionKind
  installment?: { n: number; total: number }
}

export interface ExportV1 {
  schemaVersion: 1
  batchId: string
  bank: BankId
  card: string
  referenceMonth: string
  items: ExportItemV1[]
  links: { lineId: string; existingExpenseId: string }[]
}

export interface ExportContext {
  batchId: string
  bank: BankId
  card: string
  referenceMonth: string
}

export function buildExportV1(ctx: ExportContext, lines: ReviewLine[], decisions: Decisions): ExportV1 {
  const items: ExportItemV1[] = []
  const links: ExportV1['links'] = []
  for (const line of lines) {
    const decision = effectiveDecision(line, decisions)
    if (!decision) continue
    if (decision.action === 'add') {
      const item: ExportItemV1 = {
        id: line.id,
        date: line.date,
        description: line.description,
        amountCents: line.amountCents,
        kind: line.kind,
      }
      if (line.installment) item.installment = line.installment
      items.push(item)
    } else if (decision.action === 'link') {
      links.push({ lineId: line.id, existingExpenseId: decision.expenseId })
    }
  }
  return { schemaVersion: 1, batchId: ctx.batchId, bank: ctx.bank, card: ctx.card, referenceMonth: ctx.referenceMonth, items, links }
}

// ---------------------------------------------------------------------------
// Planilha de conferência

export type ConferenceMark = 'conferido' | 'nao-reconheco'

const KIND_LABEL: Record<TransactionKind, string> = {
  compra: 'Compra',
  estorno: 'Estorno',
  pagamento: 'Pagamento',
  tarifa: 'Tarifa',
  desconhecido: 'Não identificado',
}

const MARK_LABEL: Record<ConferenceMark, string> = {
  conferido: 'Conferido',
  'nao-reconheco': 'Não reconheço',
}

/** "2026-10-16" -> "16/10/2026", formato que o Excel em pt-BR reconhece como data. */
function brDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/** 1250 -> "12,50"; -5990 -> "-59,90". Sem separador de milhar, para o Excel ler como número. */
function brNumber(cents: number): string {
  const abs = Math.abs(cents)
  return `${cents < 0 ? '-' : ''}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`
}

/**
 * Campo de texto seguro para planilha:
 * - Neutraliza injeção de fórmula: texto que começa com = + - @ (ou tab/CR) recebe um apóstrofo,
 *   para o Excel não executar como fórmula.
 * - Aspas quando há `;`, aspas ou quebra de linha.
 */
export function spreadsheetText(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function buildConferenceCsv(
  lines: ReviewLine[],
  marks: Record<string, ConferenceMark | undefined>,
  cardLabel: string,
): string {
  const header = ['Data', 'Descrição', 'Parcela', 'Cartão', 'Tipo', 'Valor (R$)', 'Situação']
  const rows = lines.map((line) => {
    const mark = marks[line.id]
    return [
      brDate(line.date),
      spreadsheetText(line.description),
      line.installment ? `${line.installment.n} de ${line.installment.total}` : '',
      spreadsheetText(line.cardLast4 ? `${cardLabel} final ${line.cardLast4}` : cardLabel),
      KIND_LABEL[line.kind],
      brNumber(line.amountCents),
      mark ? MARK_LABEL[mark] : 'Não conferido',
    ].join(';')
  })
  return '﻿' + [header.join(';'), ...rows].join('\r\n') + '\r\n'
}
