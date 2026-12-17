import { describe, expect, it } from 'vitest'
import { formatBrl, parseBrlToCents, parseDotDecimalToCents } from './money'

describe('parseDotDecimalToCents', () => {
  it.each([
    ['12.50', 1250],
    ['8.9', 890],
    ['1200', 120000],
    ['-19.99', -1999],
    [' 0.01 ', 1],
    ['0.00', 0],
    ['-0.00', 0],
    // 0.1 + 0.2 em float dá 0.30000000000000004; aqui não passa por float.
    ['0.29', 29],
    ['1234567.89', 123456789],
  ])('%s -> %i', (raw, cents) => {
    expect(parseDotDecimalToCents(raw)).toBe(cents)
  })

  it.each(['', '10,00', '1.234.56', '12.345', 'abc', '--1', '+5', '1e3', '.50'])('rejeita %j', (raw) => {
    expect(parseDotDecimalToCents(raw)).toBeNull()
  })
})

describe('parseBrlToCents', () => {
  it.each([
    ['R$ 52,31', 5231],
    ['R$ 4.100,00', 410000],
    ['−R$ 19,99', -1999],
    ['-R$ 318,34', -31834],
    ['57,00', 5700],
    ['R$ 1.234.567,89', 123456789],
  ])('%s -> %i', (raw, cents) => {
    expect(parseBrlToCents(raw)).toBe(cents)
  })

  it.each(['R$ 52.31', 'R$ 1.23,00', '52', 'R$'])('rejeita %j', (raw) => {
    expect(parseBrlToCents(raw)).toBeNull()
  })
})

describe('formatBrl', () => {
  it.each([
    [5231, 'R$ 52,31'],
    [410000, 'R$ 4.100,00'],
    [-1999, '-R$ 19,99'],
    [5, 'R$ 0,05'],
    [123456789, 'R$ 1.234.567,89'],
  ])('%i -> %s', (cents, text) => {
    expect(formatBrl(cents)).toBe(text)
  })
})
