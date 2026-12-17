/**
 * Identificadores estáveis.
 *
 * - Lote: SHA-256 dos bytes do arquivo + contexto (perfil, banco, cartão, mês). O mesmo arquivo
 *   no mesmo contexto gera sempre o mesmo ID; em outro contexto, outro ID.
 * - Lançamento: ID do lote + linha de origem. Duas linhas idênticas no mesmo arquivo têm IDs
 *   diferentes porque estão em posições diferentes.
 */

import type { BankId } from './types'

export interface BatchContext {
  profileId: string
  bank: BankId
  cardLabel: string
  /** AAAA-MM */
  referenceMonth: string
}

async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data as BufferSource)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function hashFileBytes(bytes: Uint8Array): Promise<string> {
  return sha256Hex(bytes)
}

export async function computeBatchId(fileHash: string, ctx: BatchContext): Promise<string> {
  // JSON com ordem fixa de chaves evita colisão por concatenação ("a|b" vs "a|" + "b").
  const payload = JSON.stringify([fileHash, ctx.profileId, ctx.bank, ctx.cardLabel.trim(), ctx.referenceMonth])
  const hex = await sha256Hex(new TextEncoder().encode(payload))
  return `b_${hex.slice(0, 24)}`
}

export function computeLineId(batchId: string, sourceLine: number): string {
  return `${batchId}_l${sourceLine}`
}
