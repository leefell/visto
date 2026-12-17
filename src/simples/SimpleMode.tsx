import { useEffect, useMemo, useState } from 'react'
import { FilePicker } from '../app/FilePicker'
import { longDate, money, plural } from '../app/format'
import { conferableLines, download, type LoadFailure, type Session } from '../app/session'
import { buildConferenceCsv, type ConferenceMark } from '../domain/export'
import type { ReviewLine } from '../domain/review'
import { Brand, Circle, InvoiceIcon, Tick } from '../ui/marks'

interface Props {
  session: Session | null
  pausedSession: Session | null
  onPause: () => void
  onResume: () => void
  fileError: LoadFailure | null
  onFile: (bytes: Uint8Array, name: string) => void
  onSample: () => void
  onMark: (lineId: string, mark: ConferenceMark | undefined) => void
  onReset: () => void
  onSettings: () => void
}

export function SimpleMode({ session, pausedSession, onPause, onResume, fileError, onFile, onSample, onMark, onReset, onSettings }: Props) {
  if (fileError) return <FileError failure={fileError} onFile={onFile} onReset={onReset} />
  if (!session) return <Start onFile={onFile} onSample={onSample} onSettings={onSettings} paused={pausedSession} onResume={onResume} />
  return <Confer session={session} onMark={onMark} onPause={onPause} onReset={onReset} onSettings={onSettings} />
}

function Shell({ right, children }: { right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="simple">
      <header className="topbar topbar--simple">
        <Brand big />
        {right}
      </header>
      <main className="simple__main">{children}</main>
    </div>
  )
}

function Start({ onFile, onSample, onSettings, paused, onResume }: Pick<Props, 'onFile' | 'onSample' | 'onSettings' | 'onResume'> & { paused: Session | null }) {
  const [help, setHelp] = useState(false)
  const pausedLines = paused ? conferableLines(paused.lines) : []
  const pausedDone = paused ? pausedLines.filter((l) => paused.marks[l.id]).length : 0
  return (
    <Shell right={<button className="btn btn--quiet btn--lg" onClick={onSettings}>Ajustes</button>}>
      {paused && (
        <div className="steps" style={{ width: 'min(720px, 100%)', textAlign: 'left', display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <span>Você parou na compra {Math.min(pausedDone + 1, pausedLines.length)} de {pausedLines.length}.</span>
          <button className="btn btn--primary btn--lg" onClick={onResume}>Continuar de onde parei</button>
        </div>
      )}
      <h1 className="simple__title">Vamos conferir sua fatura</h1>
      <p className="simple__lead">
        Escolha o arquivo da fatura. O Visto mostra uma compra de cada vez e, no fim, monta a planilha para você.
      </p>
      <FilePicker onFile={onFile} className="dropzone" overClassName="dropzone--over">
        {(open) => (
          <>
            <InvoiceIcon />
            <button className="btn btn--primary btn--lg" onClick={open}>
              Escolher o arquivo da fatura
            </button>
            <p>Ou arraste o arquivo para cá.</p>
          </>
        )}
      </FilePicker>
      {help ? (
        <HowToGetFile />
      ) : (
        <button className="btn btn--quiet btn--lg" onClick={() => setHelp(true)}>
          Onde eu encontro esse arquivo?
        </button>
      )}
      <button className="btn btn--quiet" onClick={onSample}>
        Experimentar com uma fatura de exemplo
      </button>
      <p className="trust">
        <Tick size={26} className="ink" />
        A fatura fica só neste computador. Ninguém mais vê.
      </p>
    </Shell>
  )
}

function HowToGetFile() {
  return (
    <div className="steps" style={{ width: 'min(720px, 100%)', textAlign: 'left' }}>
      <strong>Para pegar o arquivo certo:</strong>
      <ol>
        <li>No app do banco, abra a fatura do cartão.</li>
        <li>Baixe a fatura em PDF. Também serve o CSV que o banco manda por e-mail.</li>
        <li>Salve o arquivo e escolha ele aqui.</li>
      </ol>
    </div>
  )
}

function FileError({ failure, onFile, onReset }: { failure: LoadFailure; onFile: Props['onFile']; onReset: () => void }) {
  const noLines = failure.reason === 'sem-linhas'
  return (
    <Shell>
      <div className="card-box">
        <h1>{noLines ? 'Não deu para ler as compras deste arquivo' : 'Este arquivo não é uma fatura que o Visto conhece'}</h1>
        {noLines ? (
          <>
            <p>O arquivo “{failure.fileName}” é uma fatura, mas nenhuma linha pôde ser lida:</p>
            <ul style={{ fontSize: 18, margin: 0 }}>
              {failure.errors.slice(0, 5).map((e) => (
                <li key={e.sourceLine}>Linha {e.sourceLine}: {e.reason}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            O arquivo “{failure.fileName}” parece ser outra coisa. Hoje o Visto lê a fatura do cartão Nubank, em PDF ou CSV.
          </p>
        )}
        <HowToGetFile />
        <FilePicker onFile={onFile} className="slip__nav" >
          {(open) => (
            <>
              <button className="btn btn--primary btn--lg" onClick={open}>Escolher outro arquivo</button>
              <button className="btn btn--quiet btn--lg" onClick={onReset}>Voltar ao início</button>
            </>
          )}
        </FilePicker>
      </div>
    </Shell>
  )
}

function explanation(line: ReviewLine, lines: ReviewLine[]): string | null {
  if (line.installment) {
    const rest = line.installment.total - line.installment.n
    return `É a parcela ${line.installment.n} de ${line.installment.total}.${rest > 0 ? ` ${rest === 1 ? 'A outra vem' : `As outras ${rest} vêm`} nas próximas faturas.` : ' É a última.'}`
  }
  if (line.kind === 'estorno') return 'É um dinheiro que voltou para você: o banco devolveu uma compra.'
  if (line.kind === 'tarifa') return 'É uma cobrança do banco, como juros ou imposto (IOF).'
  if (line.kind === 'desconhecido') return 'O banco não diz o que é este lançamento.'
  const twins = lines.filter((l) => l.date === line.date && l.amountCents === line.amountCents && l.normalizedDescription === line.normalizedDescription)
  if (twins.length > 1) return `Aparece ${twins.length} vezes neste dia. Confira se você fez as ${twins.length} compras.`
  return null
}

function Confer({ session, onMark, onPause, onReset, onSettings }: { session: Session } & Pick<Props, 'onMark' | 'onPause' | 'onReset' | 'onSettings'>) {
  const lines = useMemo(() => conferableLines(session.lines), [session.lines])
  const firstOpen = lines.findIndex((l) => !session.marks[l.id])
  const [index, setIndex] = useState(firstOpen === -1 ? lines.length : firstOpen)
  const done = lines.filter((l) => session.marks[l.id]).length

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [index])

  if (index >= lines.length) {
    return <Done session={session} lines={lines} onBack={() => setIndex(Math.max(0, lines.findIndex((l) => !session.marks[l.id])))} onReset={onReset} onSettings={onSettings} />
  }

  const line = lines[index]!
  const note = explanation(line, lines)
  const mark = (m: ConferenceMark) => {
    onMark(line.id, m)
    const next = lines.findIndex((l, i) => i > index && !session.marks[l.id])
    setIndex(next === -1 ? lines.length : next)
  }

  return (
    <div className="simple">
      <header className="topbar topbar--simple">
        <Brand big />
        <button className="btn btn--quiet btn--lg" onClick={onPause}>Parar e continuar depois</button>
      </header>
      <div className="progress" aria-label={`Compra ${index + 1} de ${lines.length}`}>
        <div className="progress__head">
          <strong>Compra {index + 1} de {lines.length}</strong>
          <span className="muted">{plural(done, 'conferida', 'conferidas')}</span>
        </div>
        <div className="progress__track" aria-hidden="true">
          {lines.map((l, i) => (
            <span
              key={l.id}
              className={i === index ? 'is-current' : session.marks[l.id] === 'conferido' ? 'is-done' : session.marks[l.id] ? 'is-doubt' : ''}
            />
          ))}
        </div>
      </div>
      <main className="simple__main">
        <article className="slip" aria-live="polite">
          <p className="slip__date">{longDate(line.date)}</p>
          <h1 className="slip__desc">{line.description}</h1>
          <p className="slip__value">{money(line.amountCents)}</p>
          {note && <p className="slip__note">{note}</p>}
          <p className="slip__question">{line.kind === 'estorno' ? 'Você reconhece esta devolução?' : 'Você reconhece esta compra?'}</p>
          <div className="slip__actions">
            <button className="btn btn--primary btn--lg" onClick={() => mark('conferido')}>Sim, é minha</button>
            <button className="btn btn--danger btn--lg" onClick={() => mark('nao-reconheco')}>Não reconheço</button>
          </div>
        </article>
        <div className="slip__nav">
          <button className="btn btn--quiet btn--lg" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Voltar para a anterior
          </button>
          <button className="btn btn--quiet btn--lg" onClick={() => setIndex(index + 1)}>
            Não sei, decidir depois
          </button>
        </div>
      </main>
    </div>
  )
}

function Done({ session, lines, onBack, onReset, onSettings }: { session: Session; lines: ReviewLine[]; onBack: () => void; onReset: () => void; onSettings: () => void }) {
  const doubts = lines.filter((l) => session.marks[l.id] === 'nao-reconheco')
  const ok = lines.filter((l) => session.marks[l.id] === 'conferido').length
  const open = lines.length - ok - doubts.length

  const save = () => {
    const csv = buildConferenceCsv(lines, session.marks, session.cardLabel)
    download(`conferencia-${session.referenceMonth}.csv`, csv, 'text/csv;charset=utf-8')
  }

  return (
    <Shell right={<button className="btn btn--quiet btn--lg" onClick={onSettings}>Ajustes</button>}>
      <Tick size={88} className="ink" />
      <h1 className="simple__title">{open === 0 ? 'Fatura conferida' : 'Quase lá'}</h1>
      <p className="simple__lead">
        {open === 0
          ? `Você conferiu ${plural(lines.length, 'compra', 'as compras')}. Reconheceu ${ok}${doubts.length ? ` e marcou ${doubts.length} que não reconhece` : ''}.`
          : `Você conferiu ${ok + doubts.length} de ${lines.length}. ${plural(open, 'compra ficou', 'compras ficaram')} para depois.`}
      </p>
      {doubts.map((l) => (
        <div className="result-alert" key={l.id}>
          <Circle size={40} className="ink-red" />
          <div>
            <strong>
              {l.description}, {longDate(l.date).split(', ')[1]}, {money(l.amountCents)}
            </strong>
            Ligue para o banco e diga que não reconhece esta compra. O telefone fica no verso do cartão.
          </div>
        </div>
      ))}
      <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
        <button className="btn btn--primary btn--lg" onClick={save}>Baixar planilha para o Excel</button>
        <p className="muted" style={{ fontSize: 18 }}>O arquivo vai para a pasta Downloads, com todas as compras e a sua conferência.</p>
      </div>
      <div className="slip__nav">
        {open > 0 && <button className="btn btn--quiet btn--lg" onClick={onBack}>Conferir as que faltam</button>}
        <button className="btn btn--quiet btn--lg" onClick={onReset}>Conferir outra fatura</button>
      </div>
    </Shell>
  )
}
