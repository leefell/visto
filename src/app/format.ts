const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number]

/** "2026-10-16" -> "16 out" */
export function shortDate(iso: string): string {
  const [, m, d] = parts(iso)
  return `${String(d).padStart(2, '0')} ${MONTHS_SHORT[m - 1]}`
}

/** "2026-10-18" -> "Domingo, 18 de outubro" */
export function longDate(iso: string): string {
  const [y, m, d] = parts(iso)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${weekday}, ${d} de ${MONTHS_LONG[m - 1]}`
}

/** "2026-11" -> "novembro de 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return `${MONTHS_LONG[m - 1]} de ${y}`
}

/** Valor com o sinal de menos tipográfico, como no Figma. */
export function money(cents: number): string {
  const abs = Math.abs(cents)
  const int = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${cents < 0 ? '−' : ''}R$ ${int},${String(abs % 100).padStart(2, '0')}`
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}
