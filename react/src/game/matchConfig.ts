/** Configuração pré-partida — ciclo do campo e eclipses. */

export type MatchConfig = {
  /** Quantos turnos globais cada bloco de fase dura (Manhã/Tarde/Noite/Eclipse). */
  turnsPerPhase: number
  solarEclipseEnabled: boolean
  /** Chance 0–1 de inserir eclipse solar após Manhã (no máx. 1/partida). */
  solarEclipseChance: number
  lunarEclipseEnabled: boolean
  /** Chance 0–1 de inserir eclipse lunar após Tarde, antes da Noite (no máx. 1/partida). */
  lunarEclipseChance: number
}

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  turnsPerPhase: 3,
  solarEclipseEnabled: true,
  solarEclipseChance: 0.12,
  lunarEclipseEnabled: true,
  lunarEclipseChance: 0.12,
}

export function clampMatchConfig(partial: Partial<MatchConfig> = {}): MatchConfig {
  const turns = Math.max(1, Math.min(12, Math.round(partial.turnsPerPhase ?? DEFAULT_MATCH_CONFIG.turnsPerPhase)))
  const solarChance = Math.max(
    0,
    Math.min(1, partial.solarEclipseChance ?? DEFAULT_MATCH_CONFIG.solarEclipseChance),
  )
  const lunarChance = Math.max(
    0,
    Math.min(1, partial.lunarEclipseChance ?? DEFAULT_MATCH_CONFIG.lunarEclipseChance),
  )
  return {
    turnsPerPhase: turns,
    solarEclipseEnabled: partial.solarEclipseEnabled ?? DEFAULT_MATCH_CONFIG.solarEclipseEnabled,
    solarEclipseChance: solarChance,
    lunarEclipseEnabled: partial.lunarEclipseEnabled ?? DEFAULT_MATCH_CONFIG.lunarEclipseEnabled,
    lunarEclipseChance: lunarChance,
  }
}
