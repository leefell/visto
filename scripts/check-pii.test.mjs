import { expect, test } from 'vitest'
import { detectPii } from './check-pii.mjs'

// Synthetic examples assembled at runtime so the scanner can check this file too.
const cpf = ['384', '092', '716', '13']
const card = ['5555', '5555', '5555', '4444']

test('detects a formatted CPF', () => {
  const [first, second, third, check] = cpf
  expect(detectPii(`CPF: ${first}.${second}.${third}-${check}`)).toEqual(['CPF'])
})

test('detects a valid unformatted CPF', () => {
  expect(detectPii(cpf.join(''))).toEqual(['CPF'])
})

test('ignores 11 digits with invalid CPF check digits', () => {
  expect(detectPii([...cpf.slice(0, 3), '14'].join(''))).toEqual([])
})

test('ignores CPFs made of a single repeated digit, with or without punctuation', () => {
  for (const digit of '0123456789') {
    const group = digit.repeat(3)
    expect(detectPii(`${group}.${group}.${group}-${digit.repeat(2)}`)).toEqual([])
    expect(detectPii(digit.repeat(11))).toEqual([])
  }
})

test.each(['', ' ', '-'])('detects a Luhn-valid card with separator %j', (separator) => {
  expect(detectPii(card.join(separator))).toEqual(['cartão'])
})

test('ignores a monetary value', () => {
  expect(detectPii('1234567,89')).toEqual([])
})

test('não acusa os valores sintéticos da allowlist', () => {
  expect(detectPii(['Pix ', '529.982.', '247-25 e ', '529982', '24725'].join(''))).toEqual([])
  expect(detectPii(['Cartao ', '4111 1111 ', '1111 1111'].join(''))).toEqual([])
})

test('continua acusando CPF válido fora da allowlist', () => {
  // CPF sintético, montado em partes para o scanner não acusar este arquivo.
  expect(detectPii(['Pix ', '111.444.', '777-35'].join(''))).toEqual(['CPF'])
})
