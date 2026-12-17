import { useEffect, useRef, useState } from 'react'
import sampleExpensesJson from '../fixtures/existing-expenses.json?raw'
import sampleCsv from '../fixtures/nubank/fatura-ficticia.csv?raw'
import { loadInvoice, type LoadFailure, type Mode, type Session } from './app/session'
import { FullMode, type LoadOptions } from './completo/FullMode'
import { parseExistingExpenses } from './domain/existing-expenses'
import type { ConferenceMark } from './domain/export'
import type { Decision } from './domain/review'
import { SimpleMode } from './simples/SimpleMode'
import { Tick } from './ui/marks'

const MODE_KEY = 'visto:modo'

function initialMode(): Mode {
  // Preferência de interface; não é dado financeiro.
  return localStorage.getItem(MODE_KEY) === 'completo' ? 'completo' : 'simples'
}

export default function App() {
  const [mode, setModeState] = useState<Mode>(initialMode)
  const [session, setSession] = useState<Session | null>(null)
  const [fileError, setFileError] = useState<LoadFailure | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  // Modo simples: "Parar e continuar depois" pausa sem apagar as marcações.
  const [paused, setPaused] = useState(false)
  // Só o carregamento mais recente vale; um arquivo lento não sobrescreve o que veio depois.
  const loadSeq = useRef(0)

  const setMode = (m: Mode) => {
    setModeState(m)
    localStorage.setItem(MODE_KEY, m)
  }

  const load = async (bytes: Uint8Array, name: string, opts?: Partial<LoadOptions>) => {
    const seq = ++loadSeq.current
    const result = await loadInvoice(bytes, name, opts)
    if (seq !== loadSeq.current) return
    setPaused(false)
    if (result.ok) {
      setSession(result.session)
      setFileError(null)
    } else {
      setSession(null)
      setFileError(result)
    }
  }

  const loadSample = () =>
    load(new TextEncoder().encode(sampleCsv), 'Nubank_2026-11-22.csv', {
      cardLabel: 'Nubank Alexandre',
      referenceMonth: '2026-11',
      expenses: parseExistingExpenses(sampleExpensesJson).expenses,
    })

  const reset = () => {
    loadSeq.current++
    setSession(null)
    setFileError(null)
    setPaused(false)
  }

  const decide = (lineId: string, decision: Decision | undefined) =>
    setSession((s) => s && { ...s, confirmedAt: undefined, decisions: { ...s.decisions, [lineId]: decision } })

  const mark = (lineId: string, m: ConferenceMark | undefined) =>
    setSession((s) => s && { ...s, marks: { ...s.marks, [lineId]: m } })

  const modeSwitch = (
    <div className="segmented" role="group" aria-label="Modo de uso">
      <button aria-pressed={mode === 'completo'} onClick={() => setMode('completo')}>Completo</button>
      <button aria-pressed={mode === 'simples'} onClick={() => setMode('simples')}>Simples</button>
    </div>
  )

  return (
    <>
      {mode === 'simples' ? (
        <SimpleMode
          session={paused ? null : session}
          pausedSession={paused ? session : null}
          onPause={() => setPaused(true)}
          onResume={() => setPaused(false)}
          fileError={fileError}
          onFile={(b, n) => void load(b, n)}
          onSample={() => void loadSample()}
          onMark={mark}
          onReset={reset}
          onSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <FullMode
          session={session}
          fileError={fileError}
          mode={modeSwitch}
          onLoad={(b, n, o) => void load(b, n, o)}
          onSample={() => void loadSample()}
          onDecide={decide}
          onConfirm={() => setSession((s) => s && { ...s, confirmedAt: new Date().toISOString() })}
          onReset={reset}
        />
      )}
      <Settings open={settingsOpen} mode={mode} onClose={() => setSettingsOpen(false)} onSave={setMode} />
    </>
  )
}

function Settings({ open, mode, onClose, onSave }: { open: boolean; mode: Mode; onClose: () => void; onSave: (m: Mode) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [choice, setChoice] = useState<Mode>(mode)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setChoice(mode)
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open, mode])

  const options: [Mode, string, string][] = [
    ['simples', 'Simples', 'Uma compra de cada vez, com letras e botões grandes. No fim, uma planilha pronta para o Excel.'],
    ['completo', 'Completo', 'Todas as linhas numa tabela, vínculos com gastos que você já tem, exportação para o organizaME e atalhos de teclado.'],
  ]

  return (
    <dialog ref={ref} className="settings" onClose={onClose} aria-labelledby="settings-title">
      <h2 id="settings-title">Como você prefere conferir?</h2>
      <p>Dá para trocar quando quiser.</p>
      <div role="radiogroup" aria-labelledby="settings-title">
        {options.map(([value, title, desc]) => (
          <button key={value} role="radio" aria-checked={choice === value} className="mode-option" onClick={() => setChoice(value)}>
            <span className="mode-option__radio">{choice === value && <Tick size={22} />}</span>
            <span>
              <strong>{title}</strong>
              <span>{desc}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="slip__nav" style={{ justifyContent: 'flex-start' }}>
        <button
          className="btn btn--primary btn--lg"
          onClick={() => {
            onSave(choice)
            onClose()
          }}
        >
          Salvar
        </button>
        <button className="btn btn--quiet btn--lg" onClick={onClose}>Cancelar</button>
      </div>
    </dialog>
  )
}
