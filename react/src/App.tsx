import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CelestialBoard3D from './components/board/CelestialBoard3D'
import CardDetailPanel from './components/CardDetailPanel'
import ZoneCavePanel, { type ZoneCaveTarget } from './components/ZoneCavePanel'
import {
  buildMulliganFlights,
  type LocalZoneFlight,
} from './components/board/ZoneFlightLayer'
import MatchSetup from './components/MatchSetup'
import { useMatch } from './game/useMatch'
import { phaseLabel } from './game/matchState'
import { labelForKind } from './game/temporalCalendar'
import type { CardInstance } from './game/cardInstance'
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
  const [cave, setCave] = useState<ZoneCaveTarget | null>(null)
  const [localFlights, setLocalFlights] = useState<LocalZoneFlight[]>([])
  const [mulliganBusy, setMulliganBusy] = useState(false)
  const pendingMulliganAck = useRef<((id: string) => void) | null>(null)

  const handlers = useMemo(
    () => ({
      onEmptyCreatureSlot: (owner: 'p1' | 'p2', slot: number, handIndex?: number) => {
        if (owner !== 'p1') return
        m.playToSlot('creature', slot, handIndex ?? dragHandIndex ?? undefined)
        setDragHandIndex(null)
      },
      onEmptySupportSlot: (owner: 'p1' | 'p2', slot: number, handIndex?: number) => {
        if (owner !== 'p1') return
        m.playToSlot('support', slot, handIndex ?? dragHandIndex ?? undefined)
        setDragHandIndex(null)
      },
      onEmptySpellSlot: (owner: 'p1' | 'p2', handIndex?: number) => {
        if (owner !== 'p1') return
        m.playToSlot('spell', 0, handIndex ?? dragHandIndex ?? undefined)
        setDragHandIndex(null)
      },
      onCreatureCard: (owner: 'p1' | 'p2', slot: number) => {
        m.selectBoardCreature(owner, slot)
      },
      onSelectHand: (index: number) => {
        m.selectHand(index)
      },
      onDoublePlayHand: (index: number) => {
        m.playHandAuto(index)
        setDragHandIndex(null)
      },
      onOpenZone: (target: ZoneCaveTarget) => {
        if (target.kind === 'deck') return
        setCave(target)
      },
      onAckFlight: (id: string) => {
        m.ackFlight(id)
      },
    }),
    [m, dragHandIndex],
  )

  const onAckLocalFlight = useCallback((id: string) => {
    setLocalFlights((prev) => prev.filter((f) => f.id !== id))
    pendingMulliganAck.current?.(id)
  }, [])

  const restart = useCallback(() => {
    void m.restart()
  }, [m])

  const handleConfirmMulligan = useCallback(async () => {
    if (!m.match || mulliganBusy) return
    const selected = m.match.mulliganSelected
    if (selected.length === 0) {
      m.confirmMulligan()
      return
    }
    setMulliganBusy(true)
    const hand = m.match.p1.hand
    const flights = buildMulliganFlights(
      selected.map((i) => ({ card: hand[i], handIndex: i })),
      hand.length,
      'p1',
    )
    setLocalFlights(flights)
    const left = new Set(flights.map((f) => f.id))
    await new Promise<void>((resolve) => {
      pendingMulliganAck.current = (id) => {
        left.delete(id)
        if (left.size === 0) {
          pendingMulliganAck.current = null
          resolve()
        }
      }
    })
    m.confirmMulligan()
    setMulliganBusy(false)
  }, [m, mulliganBusy])

  // Mantém a cava sincronizada com o estado da partida
  useEffect(() => {
    if (!cave || !m.match) return
    if (cave.kind === 'deck') {
      setCave(null)
      return
    }
    const p = cave.owner === 'p1' ? m.match.p1 : m.match.p2
    const cards = cave.kind === 'reliquary' ? p.reliquary : (p.spellStack ?? [])
    setCave((prev) => (prev ? { ...prev, cards } : prev))
  }, [m.match, cave?.owner, cave?.kind])

  if (!m.match) {
    return (
      <div className="app-shell boot">
        {m.error && <p className="error">{m.error}</p>}
        <MatchSetup onStart={(cfg) => void m.startWithConfig(cfg)} busy={m.loading} />
      </div>
    )
  }

  const match = m.match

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
          setDragHandIndex={setDragHandIndex}
          onHoverCard={setHoverCard}
          localFlights={localFlights}
          onAckLocalFlight={onAckLocalFlight}
        />

        <div className="hand-dock hand-dock-hint">
          <div className="hand-title">
            {match.phase === 'mulligan'
              ? `MULLIGAN (${match.mulliganSelected.length} marcadas) · clique nas cartas 3D`
              : `Mão 3D (${match.p1.hand.length})`}
            <span className="opp-hand"> · CPU mão {match.p2.hand.length}</span>
            {match.phase === 'main' && match.active === 'p1' && (
              <span className="hand-help">
                {' '}
                · arraste C/A/F · clique Relicário/F=cava
              </span>
            )}
            {match.phase === 'response' && match.active === 'p1' && (
              <span className="hand-help"> · arraste Resposta ao slot F</span>
            )}
          </div>
        </div>

        <ZoneCavePanel cave={cave} onClose={() => setCave(null)} onHoverCard={setHoverCard} />
      </main>

      <aside className="side-panel">
        <h2>Ações</h2>
        <p className="hint-line">{match.uiHint}</p>
        <div className="actions">
          {match.phase === 'mulligan' && (
            <button type="button" onClick={() => void handleConfirmMulligan()} disabled={mulliganBusy}>
              {mulliganBusy ? 'Devolvendo…' : 'Confirmar Mulligan'}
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
