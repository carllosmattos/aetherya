import { useCallback, useState } from 'react'
import './ai' // bind AI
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

export function useMatch() {
  const [match, setMatch] = useState<MatchState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastConfig, setLastConfig] = useState<MatchConfig | null>(null)

  const startWithConfig = useCallback(async (config: MatchConfig) => {
    setLoading(true)
    setError(null)
    setLastConfig(config)
    try {
      const catalog = await loadCardCatalog()
      setMatch(createMatch(catalog, 'Guardião dos Ecos', 'Sombra do Eclipse', config))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setMatch(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const restart = useCallback(async () => {
    // Volta à tela de setup; se já tinha config, o App pode reabrir setup
    setMatch(null)
    setError(null)
  }, [])

  const restartSameConfig = useCallback(async () => {
    if (!lastConfig) {
      setMatch(null)
      return
    }
    await startWithConfig(lastConfig)
  }, [lastConfig, startWithConfig])

  const selectHand = useCallback((i: number) => {
    setMatch((prev) => (prev ? selectHandCard(prev, i) : prev))
  }, [])

  const playHandAuto = useCallback((i: number) => {
    setMatch((prev) => (prev ? playHandCardAuto(prev, i) : prev))
  }, [])

  const playToSlot = useCallback((zone: 'creature' | 'support', slot: number, handIndex?: number) => {
    setMatch((prev) => (prev ? playSelectedToSlot(prev, zone, slot, handIndex) : prev))
  }, [])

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
  }
}
