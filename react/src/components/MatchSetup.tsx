import { useState } from 'react'
import {
  DEFAULT_MATCH_CONFIG,
  clampMatchConfig,
  type MatchConfig,
} from '../game/matchConfig'

type Props = {
  onStart: (config: MatchConfig) => void
  busy?: boolean
}

export default function MatchSetup({ onStart, busy }: Props) {
  const [turnsPerPhase, setTurnsPerPhase] = useState(DEFAULT_MATCH_CONFIG.turnsPerPhase)
  const [solarEnabled, setSolarEnabled] = useState(DEFAULT_MATCH_CONFIG.solarEclipseEnabled)
  const [solarChance, setSolarChance] = useState(
    Math.round(DEFAULT_MATCH_CONFIG.solarEclipseChance * 100),
  )
  const [lunarEnabled, setLunarEnabled] = useState(DEFAULT_MATCH_CONFIG.lunarEclipseEnabled)
  const [lunarChance, setLunarChance] = useState(
    Math.round(DEFAULT_MATCH_CONFIG.lunarEclipseChance * 100),
  )

  const preview = [
    `Manhã: 1–${turnsPerPhase}`,
    `Tarde: ${turnsPerPhase + 1}–${turnsPerPhase * 2}`,
    `Noite: ${turnsPerPhase * 2 + 1}–${turnsPerPhase * 3}`,
  ].join(' · ')

  return (
    <div className="match-setup">
      <div className="match-setup-card">
        <h1>Aetheria</h1>
        <p className="match-setup-lead">Configuração do campo antes da partida</p>

        <label className="setup-field">
          <span>Turnos por fase</span>
          <input
            type="number"
            min={1}
            max={12}
            value={turnsPerPhase}
            onChange={(e) => setTurnsPerPhase(Number(e.target.value) || 1)}
          />
          <small>{preview}</small>
        </label>

        <fieldset className="setup-fieldset">
          <legend>Eclipse solar</legend>
          <label className="setup-check">
            <input
              type="checkbox"
              checked={solarEnabled}
              onChange={(e) => setSolarEnabled(e.target.checked)}
            />
            Ativo (máx. 1 por partida, após Manhã)
          </label>
          <label className="setup-field">
            <span>Chance (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              disabled={!solarEnabled}
              value={solarChance}
              onChange={(e) => setSolarChance(Number(e.target.value) || 0)}
            />
          </label>
        </fieldset>

        <fieldset className="setup-fieldset">
          <legend>Eclipse lunar</legend>
          <label className="setup-check">
            <input
              type="checkbox"
              checked={lunarEnabled}
              onChange={(e) => setLunarEnabled(e.target.checked)}
            />
            Ativo (máx. 1 por partida, após Tarde, antes da Noite)
          </label>
          <label className="setup-field">
            <span>Chance (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              disabled={!lunarEnabled}
              value={lunarChance}
              onChange={(e) => setLunarChance(Number(e.target.value) || 0)}
            />
          </label>
        </fieldset>

        <button
          type="button"
          className="setup-start"
          disabled={busy}
          onClick={() =>
            onStart(
              clampMatchConfig({
                turnsPerPhase,
                solarEclipseEnabled: solarEnabled,
                solarEclipseChance: solarChance / 100,
                lunarEclipseEnabled: lunarEnabled,
                lunarEclipseChance: lunarChance / 100,
              }),
            )
          }
        >
          {busy ? 'Iniciando…' : 'Iniciar partida'}
        </button>
      </div>
    </div>
  )
}
