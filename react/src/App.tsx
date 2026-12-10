import { useCallback, useEffect, useMemo, useState } from 'react'
import CelestialBoard3D from './components/board/CelestialBoard3D'
import CardDetailPanel from './components/CardDetailPanel'
import MatchSetup from './components/MatchSetup'
import { useMatch } from './game/useMatch'
import { phaseLabel } from './game/matchState'
import { labelForKind } from './game/temporalCalendar'
import type { CardInstance } from './game/cardInstance'
import { isResponse } from './game/cardInstance'
import './App.css'

function hudLine(
  label: string,
  p: {
    núcleos: number
    energyAvailable: number
    energyMarker: number
    responseEnergy: number
    deck: unknown[]
    hand: unknown[]
    reliquary: unknown[]
  },
) {
  return `${label} · Núcleos ${p.núcleos} · Energia ${p.energyAvailable}/${p.energyMarker} · Resposta ${p.responseEnergy} · Mão ${p.hand.length} · Espólio ${p.deck.length} · Relicário ${p.reliquary.length}`
}

export default function App() {
  const m = useMatch()
  const [hoverCard, setHoverCard] = useState<CardInstance | null>(null)
  const [dragHandIndex, setDragHandIndex] = useState<number | null>(null)
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null)

  const handlers = useMemo(
    () => ({
      onEmptyCreatureSlot: (owner: 'p1' | 'p2', slot: number) => {
        if (owner !== 'p1') return
        m.playToSlot('creature', slot, dragHandIndex ?? undefined)
        setDragHandIndex(null)
        setDragPos(null)
      },
      onEmptySupportSlot: (owner: 'p1' | 'p2', slot: number) => {
        if (owner !== 'p1') return
        m.playToSlot('support', slot, dragHandIndex ?? undefined)
        setDragHandIndex(null)
        setDragPos(null)
      },
      onCreatureCard: (owner: 'p1' | 'p2', slot: number) => {
        m.selectBoardCreature(owner, slot)
      },
    }),
    [m.playToSlot, m.selectBoardCreature, dragHandIndex],
  )

  const restart = useCallback(() => {
    void m.restart()
  }, [m])

  useEffect(() => {
    if (dragHandIndex == null) return
    const onMove = (e: PointerEvent) => setDragPos({ x: e.clientX, y: e.clientY })
    const onUp = () => {
      window.setTimeout(() => {
        setDragHandIndex(null)
        setDragPos(null)
      }, 0)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragHandIndex])

  if (!m.match) {
    return (
      <div className="app-shell boot">
        {m.error && <p className="error">{m.error}</p>}
        <MatchSetup onStart={(cfg) => void m.startWithConfig(cfg)} busy={m.loading} />
      </div>
    )
  }

  const match = m.match
  const handInteractive =
    (match.phase === 'main' && match.active === 'p1') ||
    (match.phase === 'mulligan' && match.active === 'p1') ||
    (match.phase === 'response' && match.active === 'p1') ||
    (match.phase === 'discard' && match.active === 'p1')

  const dragCard = dragHandIndex != null ? match.p1.hand[dragHandIndex] : null

  return (
    <div className="app-shell">
      <header className="app-hud">
        <div className="brand">
          <span className="brand-mark">Aetheria</span>
          <span className="brand-sub">
            Global {match.globalTurn} · {labelForKind(match.fieldVisual)} ·{' '}
            {phaseLabel(match.phase)}
            {match.active === 'p1' ? ' · sua vez' : ' · CPU'}
          </span>
        </div>
        <div className="hud-stats">
          <span className="cpu">{hudLine('CPU', match.p2)}</span>
          <span className="you">{hudLine('Você', match.p1)}</span>
        </div>
      </header>

      <main className="board-stage">
        <CelestialBoard3D
          match={match}
          handlers={handlers}
          dragHandIndex={dragHandIndex}
          onHoverCard={setHoverCard}
        />

        <div className="hand-dock">
          <div className="hand-title">
            {match.phase === 'mulligan'
              ? `MULLIGAN (${match.mulliganSelected.length} marcadas)`
              : `SUA MÃO (${match.p1.hand.length})`}
            <span className="opp-hand"> · CPU mão {match.p2.hand.length}</span>
            {match.phase === 'main' && match.active === 'p1' && (
              <span className="hand-help">
                {' '}
                · clique=seleciona · dois cliques=invoca · arraste ao slot
              </span>
            )}
          </div>
          <div className="hand-row">
            {match.p1.hand.map((card, i) => {
              const selected =
                match.selectedHandIndex === i || match.mulliganSelected.includes(i)
              return (
                <button
                  key={card.instanceId}
                  type="button"
                  className={`hand-card ${selected ? 'selected' : ''} ${dragHandIndex === i ? 'dragging' : ''} type-${card.def.tipo}${isResponse(card.def) ? ' response' : ''}`}
                  onClick={() => m.selectHand(i)}
                  onDoubleClick={() => {
                    if (match.phase === 'main' && match.active === 'p1') m.playHandAuto(i)
                  }}
                  onPointerDown={(e) => {
                    if (!handInteractive || match.phase !== 'main') return
                    if (e.button !== 0) return
                    // sem setPointerCapture — o soltar precisa chegar nos slots 3D
                    setDragHandIndex(i)
                    setDragPos({ x: e.clientX, y: e.clientY })
                    m.selectHand(i)
                  }}
                  onMouseEnter={() => setHoverCard(card)}
                  onMouseLeave={() => setHoverCard(null)}
                  disabled={!handInteractive}
                >
                  <span className="cost">
                    E{card.def.custo}
                    {isResponse(card.def) ? ' R' : ''}
                  </span>
                  <strong>{card.def.nome}</strong>
                  <span className="meta">
                    {card.def.tipo} · {card.def.afinidade}
                  </span>
                  {card.def.tipo === 'Criatura' && (
                    <span className="stats">
                      {card.def.ataque}/{card.def.defesa}/{card.def.velocidade}
                    </span>
                  )}
                  <span className="hab">
                    {(card.def.habilidade || '').slice(0, 42)}
                    {(card.def.habilidade || '').length > 42 ? '…' : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {dragCard && dragPos && (
          <div
            className="drag-ghost"
            style={{ left: dragPos.x + 12, top: dragPos.y + 12 }}
          >
            <span className="cost">E{dragCard.def.custo}</span>
            <strong>{dragCard.def.nome}</strong>
            <span>{dragCard.def.tipo}</span>
          </div>
        )}
      </main>

      <aside className="side-panel">
        <h2>Ações</h2>
        <p className="hint-line">{match.uiHint}</p>
        <div className="actions">
          {match.phase === 'mulligan' && (
            <button type="button" onClick={() => m.confirmMulligan()}>
              Confirmar Mulligan
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (match.selectedHandIndex != null) m.playHandAuto(match.selectedHandIndex)
            }}
            disabled={match.phase !== 'main' || match.active !== 'p1' || match.selectedHandIndex == null}
          >
            Invocar / Jogar selecionada
          </button>
          <button
            type="button"
            onClick={() => m.toBattle()}
            disabled={match.phase !== 'main' || match.active !== 'p1'}
          >
            Ir para Batalha
          </button>
          <button
            type="button"
            onClick={() => m.attackCores()}
            disabled={match.phase !== 'battle' || match.uiMode !== 'select_attack_target'}
          >
            Atacar Núcleos
          </button>
          <button
            type="button"
            onClick={() => m.evolve()}
            disabled={match.phase !== 'main' || match.active !== 'p1'}
          >
            Evoluir marcada
          </button>
          <button
            type="button"
            onClick={() => m.passResponse()}
            disabled={match.phase !== 'response' || match.active !== 'p1'}
          >
            Passar Resposta
          </button>
          <button
            type="button"
            onClick={() => m.passIntercept()}
            disabled={match.phase !== 'intercept' || match.active !== 'p1'}
          >
            Não interceptar
          </button>
          <button
            type="button"
            onClick={() => m.endTurn()}
            disabled={
              match.phase === 'game_over' ||
              (match.phase !== 'main' &&
                match.phase !== 'battle' &&
                match.phase !== 'response' &&
                match.phase !== 'intercept')
            }
          >
            Encerrar / Passar
          </button>
          <button type="button" className="ghost" onClick={restart}>
            Reiniciar partida
          </button>
        </div>

        <CardDetailPanel card={hoverCard} match={match} />

        <h3>Histórico</h3>
        <div className="log">
          {[...match.log].reverse().map((line, i) => (
            <div key={`${i}-${line.slice(0, 16)}`}>{line}</div>
          ))}
        </div>
      </aside>
    </div>
  )
}
