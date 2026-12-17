/**
 * Sessão de revisão em memória. A persistência (IndexedDB) entra na Semana 3.
 */

import type { ConferenceMark } from '../domain/export'
import { computeBatchId, computeLineId, hashFileBytes } from '../domain/ids'
import { redactSensitive } from '../domain/normalize'
import type { Decisions, ReviewLine } from '../domain/review'
import type { BankId, ExistingExpense, ParseError, ParseResult } from '../domain/types'
import { parseNubankCsv, suggestReferenceMonth } from '../readers/nubank-csv'
import { looksLikeNubankInvoice, parseNubankPdfLines } from '../readers/nubank-pdf'

const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 // %PDF

const defaultReadPdfLines = async (bytes: Uint8Array) => (await import('../readers/pdf-browser')).readPdfLines(bytes)

export type Mode = 'simples' | 'completo'

export interface Session {
  fileName: string
  batchId: string
  bank: BankId
  cardLabel: string
  referenceMonth: string
  lines: ReviewLine[]
  errors: ParseError[]
  expenses: ExistingExpense[]
  decisions: Decisions
  marks: Record<string, ConferenceMark | undefined>
  confirmedAt?: string
}

export interface LoadFailure {
  ok: false
  /** nao-reconhecido: não é CSV do Nubank. sem-linhas: cabeçalho certo, mas nenhuma linha válida. */
  reason: 'nao-reconhecido' | 'sem-linhas'
  fileName: string
  errors: ParseError[]
}

export type LoadResult = { ok: true; session: Session } | LoadFailure

/** Perfil local fixo até a Semana 3 (perfis no IndexedDB). */
export const PROFILE_ID = 'local'

export function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export async function loadInvoice(
  bytes: Uint8Array,
  fileName: string,
  opts: {
    cardLabel?: string
    referenceMonth?: string
    expenses?: ExistingExpense[]
    /** Injetável para testes; no navegador usa o pdf.js carregado sob demanda. */
    readPdfLines?: (bytes: Uint8Array) => Promise<string[]>
  } = {},
): Promise<LoadResult> {
  let parsed: ParseResult & { referenceMonth?: string }
  if (isPdf(bytes)) {
    let pdfLines: string[]
    try {
      pdfLines = await (opts.readPdfLines ?? defaultReadPdfLines)(bytes)
    } catch {
      // PDF corrompido ou protegido por senha.
      return { ok: false, reason: 'nao-reconhecido', fileName, errors: [] }
    }
    if (!looksLikeNubankInvoice(pdfLines)) return { ok: false, reason: 'nao-reconhecido', fileName, errors: [] }
    parsed = parseNubankPdfLines(pdfLines)
  } else {
    // UTF-8 estrito: planilha binária ou outro formato falha aqui e vira "não reconhecido".
    let textContent: string
    try {
      textContent = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      return { ok: false, reason: 'nao-reconhecido', fileName, errors: [] }
    }
    parsed = parseNubankCsv(textContent)
  }
  if (parsed.lines.length === 0) {
    const headerProblem = parsed.errors.length === 0 || parsed.errors.some((e) => e.sourceLine === 1)
    return headerProblem
      ? { ok: false, reason: 'nao-reconhecido', fileName, errors: [] }
      : { ok: false, reason: 'sem-linhas', fileName, errors: parsed.errors }
  }

  // O rótulo é texto livre: mascara um número de cartão ou CPF colado por engano.
  const cardLabel = redactSensitive((opts.cardLabel ?? '').trim()) || 'Cartão Nubank'
  const referenceMonth = opts.referenceMonth || parsed.referenceMonth || suggestReferenceMonth(fileName) || currentMonth()
  const fileHash = await hashFileBytes(bytes)
  const batchId = await computeBatchId(fileHash, { profileId: PROFILE_ID, bank: parsed.bank, cardLabel, referenceMonth })

  return {
    ok: true,
    session: {
      fileName,
      batchId,
      bank: parsed.bank,
      cardLabel,
      referenceMonth,
      lines: parsed.lines.map((l) => ({ ...l, id: computeLineId(batchId, l.sourceLine) })),
      errors: parsed.errors,
      expenses: opts.expenses ?? [],
      decisions: {},
      marks: {},
    },
  }
}

/** Linhas que fazem sentido conferir no modo simples: tudo menos pagamento da fatura. */
export function conferableLines(lines: ReviewLine[]): ReviewLine[] {
  return lines.filter((l) => l.kind !== 'pagamento')
}

export function download(fileName: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
