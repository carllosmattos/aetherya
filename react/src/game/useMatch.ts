import { useCallback, useEffect, useRef, useState } from 'react'
import './ai' // bind AI (identidade — passos via runSimpleAiStep)
import { aiStepDelayMs, runSimpleAiStep } from './ai'
import { loadCardCatalog } from '../data/catalog'
import type { MatchConfig } from './matchConfig'
import type { MatchState } from './matchState'
import {
  createMatch,
  selectHandCard,
  playHandCardAuto,
  playSelectedToSlot,
  goToBattle,
  selectAttacker,
  attackCores,
  attackCreature,
  endBattleOrTurn,
  confirmMulligan,
  passResponse,
  passIntercept,
  requestEvolveSelected,
  selectBoardCreature,
} from './matchEngine'
import { ackVisualFlight } from './matchState'

export function useMatch() {
  const [match, setMatch] = useState<MatchState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastConfig, setLastConfig] = useState<MatchConfig | null>(null)
  const lastFlipSerial = useRef(0)

  const startWithConfig = useCallback(async (config: MatchConfig) => {
    setLoading(true)
    setError(null)
    setLastConfig(config)
    try {
      const catalog = await loadCardCatalog()
      lastFlipSerial.current = 0
      setMatch(createMatch(catalog, 'Guardião dos Ecos', 'Sombra do Eclipse', config))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setMatch(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const restart = useCallback(async () => {
    setMatch(null)
    setError(null)
    lastFlipSerial.current = 0
  }, [])

  const restartSameConfig = useCallback(async () => {
    if (!lastConfig) {
      setMatch(null)
      return
    }
    await startWithConfig(lastConfig)
  }, [lastConfig, startWithConfig])

  // CPU em passos atrasados — cada passagem de vez pinta + gira a ampulheta antes do próximo passo
  useEffect(() => {
    if (!match || match.winner != null || match.phase === 'game_over') return
    if (match.active !== 'p2') {
      lastFlipSerial.current = match.turnFlipSerial
      return
    }

    const flippedJustNow = match.turnFlipSerial > lastFlipSerial.current
    lastFlipSerial.current = match.turnFlipSerial

    const base = aiStepDelayMs(match.phase)
    // Após passagem de vez: espera o giro (~0.9s) + folga antes da CPU agir
    const delay = flippedJustNow ? Math.max(base, 1200) : base

    const id = window.setTimeout(() => {
      setMatch((prev) => {
        if (!prev || prev.active !== 'p2' || prev.phase === 'game_over' || prev.winner != null) {
          return prev
        }
        return runSimpleAiStep(prev)
      })
    }, delay)

    return () => window.clearTimeout(id)
  }, [match])

  const selectHand = useCallback((i: number) => {
    setMatch((prev) => (prev ? selectHandCard(prev, i) : prev))
  }, [])

  const playHandAuto = useCallback((i: number) => {
    setMatch((prev) => (prev ? playHandCardAuto(prev, i) : prev))
  }, [])

  const playToSlot = useCallback(
    (zone: 'creature' | 'support' | 'spell', slot: number, handIndex?: number) => {
      setMatch((prev) => (prev ? playSelectedToSlot(prev, zone, slot, handIndex) : prev))
    },
    [],
  )

  const toBattle = useCallback(() => {
    setMatch((prev) => (prev ? goToBattle(prev) : prev))
  }, [])

  const selectAttackerSlot = useCallback((slot: number) => {
    setMatch((prev) => (prev ? selectAttacker(prev, slot) : prev))
  }, [])

  const doAttackCores = useCallback(() => {
    setMatch((prev) => (prev ? attackCores(prev) : prev))
  }, [])

  const doAttackCreature = useCallback((slot: number) => {
    setMatch((prev) => (prev ? attackCreature(prev, slot) : prev))
  }, [])

  const endTurn = useCallback(() => {
    setMatch((prev) => (prev ? endBattleOrTurn(prev) : prev))
  }, [])

  const doConfirmMulligan = useCallback(() => {
    setMatch((prev) => (prev ? confirmMulligan(prev) : prev))
  }, [])

  const doPassResponse = useCallback(() => {
    setMatch((prev) => (prev ? passResponse(prev) : prev))
  }, [])

  const doPassIntercept = useCallback(() => {
    setMatch((prev) => (prev ? passIntercept(prev) : prev))
  }, [])

  const evolve = useCallback(() => {
    setMatch((prev) => (prev ? requestEvolveSelected(prev) : prev))
  }, [])

  const doSelectBoardCreature = useCallback((owner: 'p1' | 'p2', slot: number) => {
    setMatch((prev) => (prev ? selectBoardCreature(prev, owner, slot) : prev))
  }, [])

  const ackFlight = useCallback((flightId: string) => {
    setMatch((prev) => (prev ? ackVisualFlight(prev, flightId) : prev))
  }, [])

  return {
    match,
    loading,
    error,
    startWithConfig,
    restart,
    restartSameConfig,
    selectHand,
    playHandAuto,
    playToSlot,
    toBattle,
    selectAttacker: selectAttackerSlot,
    attackCores: doAttackCores,
    attackCreature: doAttackCreature,
    endTurn,
    confirmMulligan: doConfirmMulligan,
    passResponse: doPassResponse,
    passIntercept: doPassIntercept,
    evolve,
    selectBoardCreature: doSelectBoardCreature,
    ackFlight,
  }
}
