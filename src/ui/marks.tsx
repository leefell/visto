/** Traços de caneta do design: visto azul (conferido) e círculo vermelho (não reconheço). */

export function Tick({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.2 13.1C5.1 14.3 7.2 16.6 8.9 19.6C11.6 13.2 15.4 7.9 21.2 3.6"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Circle({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M13.6 3.4C7.9 2.6 3.3 6.3 3.1 11.6C2.9 17.2 7 21.1 12.4 20.9C17.9 20.7 21.2 16.6 20.9 11.4C20.6 6.6 17.2 3.6 11.2 4.4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function InvoiceIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <path d="M14 6h20l10 10v32a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M34 6v10h10" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M19 27h18M19 34h18M19 41h11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function Brand({ big = false }: { big?: boolean }) {
  return (
    <span className={`brand${big ? ' brand--big' : ''}`}>
      <Tick size={big ? 30 : 24} className="ink" />
      <span className="brand__name">Visto</span>
    </span>
  )
}
