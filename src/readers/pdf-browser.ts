/**
 * pdf.js no navegador. O worker é servido pelo próprio app (sem CDN): o PDF nunca sai do aparelho.
 * Este módulo é carregado sob demanda (import dinâmico) só quando o usuário escolhe um PDF.
 */
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { extractPdfLines, type PdfJsLike } from './pdf-text'

GlobalWorkerOptions.workerSrc = workerUrl

export function readPdfLines(bytes: Uint8Array): Promise<string[]> {
  return extractPdfLines({ getDocument } as unknown as PdfJsLike, bytes)
}
