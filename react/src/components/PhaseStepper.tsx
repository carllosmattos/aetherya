import type { MatchState } from '../game/matchState'
import {
  currentCycleSegments,
  labelForKind,
  type FieldSegment,
  type FieldSegmentKind,
} from '../game/temporalCalendar'

type Props = {
  match: MatchState
}

function PhaseIcon({ kind }: { kind: FieldSegmentKind }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (kind) {
    case 'Manhã':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
          <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      )
    case 'Tarde':
      return (
        <svg {...common}>
          <path d="M4 18h16" />
          <path d="M6 18a6 6 0 0 1 12 0" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
          <path d="M12 6v2M7.5 8.5l1.2 1.2M16.5 8.5l-1.2 1.2" />
        </svg>
      )
    case 'Noite':
      return (
        <svg {...common}>
          <path
            d="M16 4.5A7.5 7.5 0 1 0 20.5 14 6 6 0 0 1 16 4.5z"
            fill="currentColor"
            stroke="none"
          />
          <path d="M18.5 6.2l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'EclipseSolar':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5" />
          <circle cx="15" cy="12" r="5" fill="#0a1424" stroke="none" />
          <path d="M12 3v1.5M12 19.5V21M4.2 12H5.7M18.3 12h1.5" />
        </svg>
      )
    case 'EclipseLunar':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="6" />
          <circle cx="15.5" cy="12" r="6" fill="#0a1424" stroke="none" />
          <path d="M6 7.5l.5 1 .9.3-.9.3-.5 1-.5-1-.9-.3.9-.3z" fill="currentColor" stroke="none" />
        </svg>
      )
  }
}

function rangeHint(seg: FieldSegment) {
  return seg.start === seg.end ? `Turno ${seg.start}` : `Turnos ${seg.start}–${seg.end}`
}

export default function PhaseStepper({ match }: Props) {
  const { globalTurn, calendar, fieldVisual } = match
  const steps =
    globalTurn > 0
      ? currentCycleSegments(calendar, globalTurn)
      : ([
          {
            kind: 'Manhã' as const,
            rulesPhase: 'Manhã' as const,
            start: 1,
            end: match.matchConfig.turnsPerPhase,
          },
          {
            kind: 'Tarde' as const,
            rulesPhase: 'Tarde' as const,
            start: match.matchConfig.turnsPerPhase + 1,
            end: match.matchConfig.turnsPerPhase * 2,
          },
          {
            kind: 'Noite' as const,
            rulesPhase: 'Noite' as const,
            start: match.matchConfig.turnsPerPhase * 2 + 1,
            end: match.matchConfig.turnsPerPhase * 3,
          },
        ] satisfies FieldSegment[])

  const activeIdx = steps.findIndex(
    (s) => globalTurn >= s.start && globalTurn <= s.end,
  )

  return (
    <aside className="phase-stepper" aria-label="Fases do campo">
      <div className="phase-stepper-title">Fase do campo</div>
      <ol className="phase-steps">
        {steps.map((step, i) => {
          const done = activeIdx >= 0 && i < activeIdx
          const active = i === activeIdx || (activeIdx < 0 && step.kind === fieldVisual)
          return (
            <li
              key={`${step.kind}-${step.start}`}
              className={`phase-step ${done ? 'done' : ''} ${active ? 'active' : ''} phase-${step.kind}`}
            >
              <span className="phase-icon" title={labelForKind(step.kind)}>
                <PhaseIcon kind={step.kind} />
              </span>
              <div className="phase-text">
                <strong>{labelForKind(step.kind)}</strong>
                <span>{rangeHint(step)}</span>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="phase-turn">
        Global {globalTurn || 0}
        {globalTurn > 0 ? ` · ${labelForKind(fieldVisual)}` : ''}
      </div>
    </aside>
  )
}
