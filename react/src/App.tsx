import { useEffect, useState } from 'react'
import CelestialBoard3D from './components/board/CelestialBoard3D'
import { loadCardCatalog, decksInCatalog } from './data/catalog'
import { RULES, temporalPhaseFromGlobalTurn, DATA_PATHS } from './game/constants'
import './App.css'

export default function App() {
  const [cardCount, setCardCount] = useState<number | null>(null)
  const [decks, setDecks] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const phase = temporalPhaseFromGlobalTurn(1)

  useEffect(() => {
    let cancelled = false
    loadCardCatalog()
      .then((cards) => {
        if (cancelled) return
        setCardCount(cards.length)
        setDecks(decksInCatalog(cards))
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="app-shell">
      <header className="app-hud">
        <div className="brand">
          <span className="brand-mark">Aetheria</span>
          <span className="brand-sub">React · 3D · animações</span>
        </div>
        <div className="hud-stats">
          <span>Núcleos base {RULES.startingCores}</span>
          <span>Campo {RULES.maxCreatureSlots}C + {RULES.maxSupportSlots}A</span>
          <span>Fase demo · {phase}</span>
          <span>
            Catálogo{' '}
            {error ? 'erro' : cardCount == null ? '…' : `${cardCount} cartas`}
          </span>
        </div>
      </header>

      <main className="board-stage">
        <CelestialBoard3D />
      </main>

      <aside className="side-panel">
        <h2>Regras (workspace)</h2>
        <p className="muted">
          Fonte: <code>{DATA_PATHS.workspaceRoot}</code>
        </p>
        <ul>
          <li>
            <a href={DATA_PATHS.rulesSummary} target="_blank" rel="noreferrer">
              Resumo de mesa
            </a>
          </li>
          <li>
            <a href="/rules/livro_de_regras.md" target="_blank" rel="noreferrer">
              Livro de regras
            </a>
          </li>
          <li>
            <a href={DATA_PATHS.cardBack} target="_blank" rel="noreferrer">
              Verso da carta (8-bit)
            </a>
          </li>
        </ul>
        {decks.length > 0 && (
          <>
            <h3>Baralhos</h3>
            <ul className="deck-list">
              {decks.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </>
        )}
        {error && <p className="error">{error}</p>}
        <p className="hint">
          Próximo passo: motor de partida + cartas animadas nos slots (3 criaturas na
          frente, 2 artefatos atrás, espelhado).
        </p>
      </aside>
    </div>
  )
}
