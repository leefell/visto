import { useEffect, useMemo, useState } from 'react'
import { FilePicker } from '../app/FilePicker'
import { monthLabel, money, plural, shortDate } from '../app/format'
import { download, type LoadFailure, type Session } from '../app/session'
import { parseExistingExpenses } from '../domain/existing-expenses'
import { buildConferenceCsv, buildExportV1, effectiveDecision } from '../domain/export'
import { findPending, remainingCandidates, suggestExpenseLinks, validateDecisions } from '../domain/matching'
import type { Decision, ExpenseSuggestion, PendingReason, ReviewLine } from '../domain/review'
import type { ExistingExpense } from '../domain/types'
import { Brand, Tick } from '../ui/marks'

export interface LoadOptions {
  cardLabel: string
  referenceMonth: string
  expenses: ExistingExpense[]
}

interface Props {
  session: Session | null
  fileError: LoadFailure | null
  mode: React.ReactNode
  onLoad: (bytes: Uint8Array, name: string, opts: LoadOptions) => void
  onSample: () => void
  onDecide: (lineId: string, decision: Decision | undefined) => void
  onConfirm: () => void
  onReset: () => void
}

export function FullMode(props: Props) {
  const { session } = props
  return (
    <div>
      <header className="topbar">
        <Brand />
        <div className="topbar__ctx">
          {session && (
            <>
              <span>Banco<strong>Nubank</strong></span>
              <span>Cartão<strong>{session.cardLabel}</strong></span>
              <span>Fatura<strong>{monthLabel(session.referenceMonth)}</strong></span>
            </>
          )}
        </div>
        {session && <button className="btn btn--quiet" onClick={props.onReset}>Outra fatura</button>}
        {props.mode}
      </header>
      {session ? <Review {...props} session={session} /> : <Setup {...props} />}
    </div>
  )
}

// ---------------------------------------------------------------------------

function Setup({ fileError, onLoad, onSample }: Props) {
  const [cardLabel, setCardLabel] = useState('')
  // Vazio = usa a data do nome do arquivo (Nubank_AAAA-MM-DD.csv) ou o mês atual.
  const [month, setMonth] = useState('')
  const [expenses, setExpenses] = useState<ExistingExpense[]>([])
  const [expMsg, setExpMsg] = useState<string | null>(null)

  const loadExpenses = (bytes: Uint8Array) => {
    const result = parseExistingExpenses(new TextDecoder().decode(bytes))
    setExpenses(result.expenses)
    const bad = result.errors.length
    setExpMsg(
      result.errors.some((e) => e.index === -1)
        ? result.errors[0]!.reason
        : `${plural(result.expenses.length, 'gasto lido', 'gastos lidos')}${bad ? `, ${plural(bad, 'item ignorado', 'itens ignorados')} com erro` : ''}.`,
    )
  }

  return (
    <main className="setup">
      <div className="page-head">
        <h1>Importar uma fatura</h1>
        <p>O arquivo é lido neste computador. Nada é enviado para a internet.</p>
      </div>
      {fileError && (
        <div className="ledger__errors" role="alert">
          {fileError.reason === 'sem-linhas' ? (
            <>
              <strong>Nenhuma linha de “{fileError.fileName}” pôde ser lida.</strong>
              <ul>
                {fileError.errors.map((e) => (
                  <li key={e.sourceLine}>Linha {e.sourceLine}: {e.reason}</li>
                ))}
              </ul>
            </>
          ) : (
            <>“{fileError.fileName}” não é uma fatura do Nubank em PDF ou CSV.</>
          )}
        </div>
      )}
      <div className="fields">
        <label className="field">
          Nome do cartão
          <input value={cardLabel} onChange={(e) => setCardLabel(e.target.value)} placeholder="Nubank Alexandre" />
          <small>Só para você reconhecer. Fica neste computador.</small>
        </label>
        <label className="field">
          Mês da fatura
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <small>Deixe vazio para usar o vencimento do PDF ou a data no nome do arquivo.</small>
        </label>
      </div>
      <FilePicker onFile={(b) => loadExpenses(b)} accept=".json,application/json" className="file-pick">
        {(open) => (
          <>
            <button className="btn btn--secondary" onClick={open}>Carregar gastos que você já tem (JSON)</button>
            <span className="muted" style={{ fontSize: 14 }}>{expMsg ?? 'Opcional. Usado para sugerir vínculos.'}</span>
          </>
        )}
      </FilePicker>
      <FilePicker
        onFile={(b, n) => onLoad(b, n, { cardLabel, referenceMonth: month, expenses })}
        className="dropzone"
        overClassName="dropzone--over"
      >
        {(open) => (
          <>
            <button className="btn btn--primary btn--lg" onClick={open}>Escolher a fatura (PDF ou CSV)</button>
            <p>Ou arraste o arquivo para cá.</p>
          </>
        )}
      </FilePicker>
      <button className="btn btn--quiet" onClick={onSample}>Usar fatura de exemplo, com gastos fictícios</button>
    </main>
  )
}

// ---------------------------------------------------------------------------

type Filter = 'todas' | 'pendentes' | 'compras' | 'creditos' | 'tarifas'

const REASON_TAG: Partial<Record<PendingReason, string>> = {
  'gasto-ambiguo': 'escolha um',
  'gasto-sugerido': 'sugestão',
  'tipo-desconhecido': 'tipo desconhecido',
  'possivel-repeticao': 'repetida?',
}

function Review({ session, onDecide, onConfirm }: Props & { session: Session }) {
  const { lines, decisions, expenses } = session
  const [filter, setFilter] = useState<Filter>('todas')
  const [active, setActive] = useState<string | null>(null)
  const [linking, setLinking] = useState<string | null>(null)

  const expenseSugs = useMemo(() => suggestExpenseLinks(lines, expenses, session.cardLabel), [lines, expenses, session.cardLabel])
  const pending = useMemo(() => findPending(lines, decisions, expenseSugs, {}), [lines, decisions, expenseSugs])
  const pendingById = useMemo(() => new Map(pending.map((p) => [p.lineId, p.reasons])), [pending])
  const problems = useMemo(() => validateDecisions(lines, decisions), [lines, decisions])
  const expenseById = useMemo(() => new Map(expenses.map((e) => [e.id, e])), [expenses])

  const isCredit = (l: ReviewLine) => l.amountCents < 0
  const counts = {
    todas: lines.length,
    pendentes: pending.length,
    compras: lines.filter((l) => l.kind === 'compra').length,
    creditos: lines.filter(isCredit).length,
    tarifas: lines.filter((l) => l.kind === 'tarifa').length,
  }
  const visible = lines.filter((l) =>
    filter === 'todas' ? true
      : filter === 'pendentes' ? pendingById.has(l.id)
      : filter === 'compras' ? l.kind === 'compra'
      : filter === 'creditos' ? isCredit(l)
      : l.kind === 'tarifa',
  )

  const remaining = (l: ReviewLine) => remainingCandidates(l.id, expenseSugs[l.id]?.candidates ?? [], decisions, 'expense')

  const decide = (l: ReviewLine, action: 'add' | 'link' | 'ignore') => {
    if (l.kind === 'estorno' || l.kind === 'pagamento') return
    if (l.kind === 'desconhecido' && action !== 'ignore') return
    if (action === 'link') {
      const cands = remaining(l)
      if (cands.length === 1) onDecide(l.id, { action: 'link', expenseId: cands[0]! })
      else setLinking(l.id)
      return
    }
    onDecide(l.id, { action })
  }

  // Atalhos: A / V / I na linha ativa; J / K entre pendências.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (linking || e.ctrlKey || e.metaKey || e.altKey || target.closest('input, textarea, select, dialog')) return
      const key = e.key.toLowerCase()
      if (key === 'j' || key === 'k') {
        // Só linhas visíveis no filtro atual; pendências primeiro.
        const visibleIds = visible.map((l) => l.id)
        const visiblePending = visibleIds.filter((id) => pendingById.has(id))
        const pool = visiblePending.length ? visiblePending : visibleIds
        if (!pool.length) return
        const at = active ? pool.indexOf(active) : -1
        const next = key === 'j' ? pool[(at + 1) % pool.length] : pool[(at - 1 + pool.length) % pool.length]
        setActive(next!)
        const row = document.getElementById(`row-${next}`)
        row?.scrollIntoView({ block: 'nearest' })
        row?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
        e.preventDefault()
      }
      const line = visible.find((l) => l.id === active)
      if (!line) return
      if (key === 'a') decide(line, 'add')
      if (key === 'v') decide(line, 'link')
      if (key === 'i') decide(line, 'ignore')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const exported = buildExportV1(
    { batchId: session.batchId, bank: session.bank, card: session.cardLabel, referenceMonth: session.referenceMonth },
    lines,
    decisions,
  )
  // Resumo mostra só o que já está decidido; pendências não entram no total.
  const settledItems = exported.items.filter((i) => !pendingById.has(i.id))
  const total = settledItems.reduce((s, i) => s + i.amountCents, 0)
  const ignored = lines.filter((l) => decisions[l.id]?.action === 'ignore').length
  const out = lines.filter((l) => l.kind === 'estorno' || l.kind === 'pagamento').length
  const canConfirm = pending.length === 0 && problems.length === 0

  const downloadJson = () =>
    download(`visto-${session.referenceMonth}-${session.batchId}.json`, JSON.stringify(exported, null, 2), 'application/json')
  const downloadSheet = () => {
    // Marcação feita no modo simples prevalece; senão, linha decidida conta como conferida.
    const marks = Object.fromEntries(
      lines.map((l) => [l.id, session.marks[l.id] ?? (effectiveDecision(l, decisions) ? ('conferido' as const) : undefined)]),
    )
    download(`visto-${session.referenceMonth}.csv`, buildConferenceCsv(lines, marks, session.cardLabel), 'text/csv;charset=utf-8')
  }

  return (
    <div className="full-body">
      <section className="stack" aria-label="Lançamentos">
        <div className="page-head">
          <h1>Revise os lançamentos</h1>
          <p>
            {plural(lines.length, 'linha lida', 'linhas lidas')} de {session.fileName}.{' '}
            {pending.length ? `${plural(pending.length, 'precisa', 'precisam')} de você antes de confirmar.` : 'Nada pendente.'}
          </p>
        </div>
        <div className="chips" role="group" aria-label="Filtrar">
          {([['todas', 'Todas'], ['pendentes', 'Precisam de você'], ['compras', 'Compras'], ['creditos', 'Créditos'], ['tarifas', 'Tarifas']] as const).map(([f, label]) => (
            <button key={f} className={`chip${f === 'pendentes' ? ' chip--pending' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {label} <span className="num">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="ledger" role="table" aria-label="Lançamentos da fatura">
          <div className="ledger__head" role="row">
            <span />
            <span role="columnheader">Data</span>
            <span role="columnheader">Descrição</span>
            <span />
            <span role="columnheader" style={{ textAlign: 'right' }}>Valor</span>
            <span role="columnheader">O que fazer</span>
          </div>
          {visible.map((l) => (
            <Row
              key={l.id}
              line={l}
              lines={lines}
              decision={decisions[l.id]}
              effective={effectiveDecision(l, decisions)}
              reasons={pendingById.get(l.id)}
              suggestion={expenseSugs[l.id]}
              remaining={remaining(l)}
              expenseById={expenseById}
              active={active === l.id}
              onFocus={() => setActive(l.id)}
              onDecide={(a) => decide(l, a)}
              linking={linking === l.id}
              allExpenses={expenses}
              usedExpenseIds={new Set(Object.entries(decisions).flatMap(([id, d]) => (id !== l.id && d?.action === 'link' ? [d.expenseId] : [])))}
              onLink={(expenseId) => {
                onDecide(l.id, { action: 'link', expenseId })
                setLinking(null)
              }}
              onCancelLink={() => setLinking(null)}
            />
          ))}
          {visible.length === 0 && <p className="ledger__empty">Nenhuma linha neste filtro.</p>}
          {session.errors.length > 0 && (
            <div className="ledger__errors">
              <strong>{plural(session.errors.length, 'linha não pôde ser lida', 'linhas não puderam ser lidas')}</strong>
              <ul>
                {session.errors.map((e) => (
                  <li key={e.sourceLine}>Linha {e.sourceLine}: {e.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <aside className="stack" aria-label="Resumo">
        <div className="panel">
          <div>
            <p className="muted" style={{ fontSize: 14 }}>Vai para o organizaME</p>
            <p className="panel__total">{money(total)}</p>
            <p style={{ fontWeight: 500 }}>{plural(settledItems.length, 'lançamento para adicionar', 'lançamentos para adicionar')}</p>
          </div>
          <hr />
          <div style={{ display: 'grid', gap: 10 }}>
            <p className="stat">Vinculados a gastos que você já tem <span className="num">{exported.links.length}</span></p>
            <p className="stat">Ignorados <span className="num">{ignored}</span></p>
            <p className="stat">Fora da exportação (estornos e pagamentos) <span className="num">{out}</span></p>
          </div>
          {pending.length > 0 && (
            <div className="pending-box" role="status">
              <strong>Faltam {plural(pending.length, 'decisão', 'decisões')}</strong>
              Linhas marcadas em amarelo. Use J e K para ir de uma a outra.
            </div>
          )}
          {problems.map((p) => (
            <p key={p} className="ledger__errors" style={{ borderRadius: 8 }}>{p}</p>
          ))}
          {session.confirmedAt ? (
            <div className="done-box" role="status"><Tick size={20} /> Lote confirmado. Baixe quantas vezes quiser.</div>
          ) : (
            <button className="btn btn--primary btn--block" disabled={!canConfirm} onClick={onConfirm}>Confirmar lote</button>
          )}
          <p className="panel__help">
            {session.confirmedAt
              ? 'Baixar de novo gera o mesmo arquivo, com os mesmos IDs.'
              : 'Disponível quando não faltar nenhuma decisão. Depois de confirmar, baixar de novo usa os mesmos IDs.'}
          </p>
          <div className="row2">
            <button className="btn btn--secondary" disabled={!session.confirmedAt} onClick={downloadJson}>Baixar JSON</button>
            <button className="btn btn--secondary" disabled={!session.confirmedAt} onClick={downloadSheet}>Baixar planilha</button>
          </div>
        </div>
        <div className="keys">
          <strong>Atalhos de teclado</strong>
          <ul>
            <li><kbd>A</kbd> Adicionar</li>
            <li><kbd>V</kbd> Vincular ao gasto sugerido</li>
            <li><kbd>I</kbd> Ignorar</li>
            <li><kbd>J</kbd><kbd>K</kbd> Próxima e anterior pendência</li>
          </ul>
        </div>
        <p className="panel__help">A fatura foi lida neste computador. Nada foi enviado para a internet.</p>
      </aside>
    </div>
  )
}

// ---------------------------------------------------------------------------

interface RowProps {
  line: ReviewLine
  lines: ReviewLine[]
  decision: Decision | undefined
  effective: Decision | undefined
  reasons: PendingReason[] | undefined
  suggestion: ExpenseSuggestion | undefined
  remaining: string[]
  expenseById: Map<string, ExistingExpense>
  active: boolean
  onFocus: () => void
  onDecide: (action: 'add' | 'link' | 'ignore') => void
  linking: boolean
  allExpenses: ExistingExpense[]
  usedExpenseIds: Set<string>
  onLink: (expenseId: string) => void
  onCancelLink: () => void
}

function Row(p: RowProps) {
  const { line: l, reasons } = p
  const out = l.kind === 'estorno' || l.kind === 'pagamento'
  const pending = !!reasons
  const describe = (id: string) => {
    const e = p.expenseById.get(id)
    return e ? `“${e.description}”` : 'um gasto'
  }

  let note: string | null = null
  if (p.decision?.action === 'link') note = `Vinculada a ${describe(p.decision.expenseId)}.`
  else if (reasons?.includes('gasto-ambiguo')) note = `${p.remaining.length} gastos seus têm a mesma data e valor: ${p.remaining.map(describe).join(' e ')}.`
  else if (reasons?.includes('gasto-sugerido')) {
    const e = p.expenseById.get(p.remaining[0]!)
    note = e ? `Parece o gasto “${e.description}”, ${shortDate(e.date)}, ${money(e.amountCents)}.` : null
  } else if (l.kind === 'tarifa' && !p.decision) note = 'Tarifa. Entra só se você escolher.'
  else if (l.kind === 'desconhecido' && !p.decision) note = 'O banco não diz o que é este lançamento.'
  else if (l.installment) note = 'Só esta parcela entra. As próximas não são criadas.'
  else if (l.kind === 'compra' && p.lines.some((o) => o.id !== l.id && o.date === l.date && o.amountCents === l.amountCents && o.normalizedDescription === l.normalizedDescription))
    note = 'Igual a outra linha deste arquivo. As duas entram como compras separadas.'

  const reasonTag = reasons?.map((r) => REASON_TAG[r]).find(Boolean)
  const tag = reasonTag
    ? { cls: 'revisar', text: reasonTag }
    : l.kind === 'estorno' || l.kind === 'pagamento' || l.kind === 'tarifa'
      ? { cls: l.kind, text: l.kind }
      : l.installment
        ? { cls: 'parcela', text: `parcela ${l.installment.n} de ${l.installment.total}` }
        : null

  const pressed = pending ? undefined : p.effective?.action

  return (
    <div
      id={`row-${l.id}`}
      role="row"
      className={`ledger__row${pending ? ' is-pending' : ''}${out ? ' is-out' : ''}${p.active ? ' is-active' : ''}`}
      onClick={p.onFocus}
      onFocus={p.onFocus}
    >
      <span>{!pending && p.effective && <Tick className="ink" />}</span>
      <span className="ledger__date">{shortDate(l.date)}</span>
      <span className="ledger__desc">
        <strong>{l.description}</strong>
        {note && <small>{note}</small>}
      </span>
      <span>{tag && <span className={`tag tag--${tag.cls}`}>{tag.text}</span>}</span>
      <span className="ledger__value">{money(l.amountCents)}</span>
      <span>
        {out ? (
          <span className="ledger__out">Fica fora da exportação</span>
        ) : (
          <span className="decision-wrap">
            <span className={`decision${pending ? ' is-pending' : ''}`} role="group" aria-label={`Decisão para ${l.description}`}>
              {([['add', 'Adicionar'], ['link', 'Vincular'], ['ignore', 'Ignorar']] as const).map(([a, label]) => (
                <button
                key={a}
                aria-pressed={pressed === a}
                disabled={l.kind === 'desconhecido' && a !== 'ignore'}
                title={l.kind === 'desconhecido' && a !== 'ignore' ? 'Tipo desconhecido só pode ser ignorado' : undefined}
                onClick={() => p.onDecide(a)}
              >
                {label}
              </button>
              ))}
            </span>
            {p.linking && (
              <LinkPopover
                line={l}
                candidates={p.remaining}
                all={p.allExpenses.filter((e) => !p.usedExpenseIds.has(e.id))}
                onLink={p.onLink}
                onCancel={p.onCancelLink}
              />
            )}
          </span>
        )}
      </span>
    </div>
  )
}

function LinkPopover({ line, candidates, all, onLink, onCancel }: {
  line: ReviewLine; candidates: string[]; all: ExistingExpense[]; onLink: (id: string) => void; onCancel: () => void
}) {
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<string | undefined>(candidates[0])
  const q = query.trim().toLowerCase()
  const list = q
    ? all.filter((e) => e.description.toLowerCase().includes(q) || money(e.amountCents).includes(q))
    : all.filter((e) => candidates.includes(e.id))
  const chosenExpense = all.find((e) => e.id === chosen)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="popover" role="dialog" aria-label={`Vincular ${line.description}`} onClick={(e) => e.stopPropagation()}>
      <div>
        <h3>Vincular “{line.description}”</h3>
        <p>
          {shortDate(line.date)}, {money(line.amountCents)}.{' '}
          {candidates.length > 1 ? `${candidates.length} gastos seus batem com a data e o valor. Escolha qual é este.` : candidates.length ? 'Um gasto seu bate com a data e o valor.' : 'Nenhum gasto bate com a data e o valor. Busque pelo nome.'}
        </p>
      </div>
      <div role="radiogroup" style={{ display: 'grid', gap: 10 }}>
        {list.map((e) => (
          <button key={e.id} role="radio" aria-checked={chosen === e.id} className="candidate" onClick={() => setChosen(e.id)}>
            <span className="candidate__dot" />
            <span>
              <strong>{e.description}</strong>
              <small>Gasto de {shortDate(e.date)}{e.card ? ` no cartão ${e.card}` : ''}</small>
            </span>
            <span className="num">{money(e.amountCents)}</span>
          </button>
        ))}
        {list.length === 0 && <p>Nenhum gasto encontrado.</p>}
      </div>
      <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar outro gasto pelo nome ou valor" aria-label="Buscar gasto" />
      <div className="popover__actions">
        <button className="btn btn--primary" disabled={!chosenExpense} onClick={() => chosen && onLink(chosen)}>
          {chosenExpense ? `Vincular a “${chosenExpense.description}”` : 'Vincular'}
        </button>
        <button className="btn btn--quiet" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  )
}
