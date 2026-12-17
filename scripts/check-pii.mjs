import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const formattedCpf = /(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g
const plainCpf = /(?<!\d)\d{11}(?!\d)/g
const cardCandidate = /\d+(?:[ \t-]+\d+)*/g
const decoder = new TextDecoder('utf-8', { fatal: true })

/**
 * Valores sintéticos de teste, públicos e conhecidos, permitidos nos testes.
 * Só dígitos. Acrescente aqui apenas números gerados ou de teste oficial, nunca reais.
 */
export const SYNTHETIC_ALLOWLIST = new Set([
  '52998224725', // CPF de exemplo amplamente usado em geradores
  '4111111111111111', // cartão de teste Visa
])

const isAllowed = (value) => SYNTHETIC_ALLOWLIST.has(value.replace(/\D/g, ''))

function hasRepeatedCpfDigit(value) {
  return /^(\d)\1+$/.test(value.replace(/\D/g, ''))
}

export function isValidCpf(digits) {
  if (!/^\d{11}$/.test(digits) || hasRepeatedCpfDigit(digits)) return false

  for (const length of [9, 10]) {
    let sum = 0
    for (let index = 0; index < length; index++) {
      sum += Number(digits[index]) * (length + 1 - index)
    }
    if ((sum * 10) % 11 % 10 !== Number(digits[length])) return false
  }
  return true
}

export function isValidCard(digits) {
  if (!/^\d{13,19}$/.test(digits) || /^0+$/.test(digits)) return false

  let sum = 0
  for (let index = digits.length - 1; index >= 0; index--) {
    let digit = Number(digits[index])
    if ((digits.length - index) % 2 === 0) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
  }
  return sum % 10 === 0
}

export function detectPii(line) {
  const types = new Set()
  if ([...line.matchAll(formattedCpf)].some(([value]) => !hasRepeatedCpfDigit(value) && !isAllowed(value)) ||
      [...line.matchAll(plainCpf)].some(([digits]) => isValidCpf(digits) && !isAllowed(digits))) {
    types.add('CPF')
  }
  if ([...line.matchAll(cardCandidate)].some(([candidate]) =>
    isValidCard(candidate.replace(/\D/g, '')) && !isAllowed(candidate),
  )) {
    types.add('cartão')
  }
  return [...types]
}

function decodeText(bytes) {
  try {
    const content = decoder.decode(bytes)
    // Caracteres de controle indicam arquivo binário: é exatamente o que se quer detectar.
    // oxlint-disable-next-line no-control-regex
    return /[\x00-\x08\x0B\x0E-\x1F]/.test(content) ? null : content
  } catch {
    return null
  }
}

function displayPath(path) {
  const masked = path.split('/').map((part) => part
    .replace(formattedCpf, (value) => hasRepeatedCpfDigit(value) ? value : '[mascarado]')
    .replace(plainCpf, (digits) => isValidCpf(digits) ? '[mascarado]' : digits)
    .replace(cardCandidate, (candidate) =>
      isValidCard(candidate.replace(/\D/g, '')) ? '[mascarado]' : candidate,
    )).join('/')
  // Escapa caracteres de controle no nome do arquivo antes de imprimir no terminal.
  // oxlint-disable-next-line no-control-regex
  return masked.replace(/[\x00-\x1F\x7F]/g, (character) =>
    '\\x' + character.charCodeAt(0).toString(16).padStart(2, '0'),
  )
}

function run() {
  const git = (args, cwd) => execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const root = git(['rev-parse', '--show-toplevel']).trimEnd()
  const paths = git(['ls-files', '-z', '--deduplicate'], root).split('\0')
  let findings = 0
  let scanned = 0

  for (const path of paths) {
    const parts = path.split('/')
    if (!path || parts.includes('node_modules') || parts.at(-1) === 'package-lock.json') continue

    const absolutePath = join(root, path)
    let content
    try {
      if (!lstatSync(absolutePath).isFile()) continue
      content = decodeText(readFileSync(absolutePath))
    } catch (error) {
      if (error.code === 'ENOENT') continue
      console.error(`${displayPath(path)}: falha ao ler arquivo versionado.`)
      process.exitCode = 1
      continue
    }
    if (content === null) continue
    scanned++

    for (const [index, line] of content.split(/\r\n|\n|\r/).entries()) {
      for (const type of detectPii(line)) {
        console.error(`${displayPath(path)}:${index + 1}: ${type} [mascarado]`)
        findings++
      }
    }
  }

  if (findings > 0) process.exitCode = 1
  if (scanned === 0) console.log('Nenhum arquivo de texto versionado para verificar.')
  else if (!process.exitCode) console.log(`Nenhum padrão de CPF ou cartão em ${scanned} arquivo(s) de texto versionado(s).`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    run()
  } catch {
    console.error('Falha ao verificar dados pessoais nos arquivos versionados.')
    process.exitCode = 1
  }
}
