import type { MatchConfig } from './matchConfig'
import type { TemporalPhase } from './constants'

/** Segmento visual do calendário do campo. */
export type FieldSegmentKind = 'Manhã' | 'Tarde' | 'Noite' | 'EclipseSolar' | 'EclipseLunar'

export type FieldSegment = {
  kind: FieldSegmentKind
  /** Fase de regras/cartas (eclipses = Eclipse). */
  rulesPhase: TemporalPhase
  start: number
  end: number
}

export type CalendarState = {
  segments: FieldSegment[]
  /** Próximo bloco base a emitir no ciclo. */
  nextBase: 'Manhã' | 'Tarde' | 'Noite'
  solarUsed: boolean
  lunarUsed: boolean
}

export function createCalendarState(): CalendarState {
  return {
    segments: [],
    nextBase: 'Manhã',
    solarUsed: false,
    lunarUsed: false,
  }
}

export function rulesPhaseOf(kind: FieldSegmentKind): TemporalPhase {
  if (kind === 'EclipseSolar' || kind === 'EclipseLunar') return 'Eclipse'
  return kind
}

function pushSegment(
  cal: CalendarState,
  kind: FieldSegmentKind,
  turnsPerPhase: number,
): CalendarState {
  const start = cal.segments.length ? cal.segments[cal.segments.length - 1].end + 1 : 1
  const end = start + turnsPerPhase - 1
  return {
    ...cal,
    segments: [
      ...cal.segments,
      { kind, rulesPhase: rulesPhaseOf(kind), start, end },
    ],
  }
}

function appendNextBlock(
  cal: CalendarState,
  config: MatchConfig,
  rng: () => number,
): CalendarState {
  let c = cal
  if (c.nextBase === 'Manhã') {
    c = pushSegment(c, 'Manhã', config.turnsPerPhase)
    return { ...c, nextBase: 'Tarde' }
  }

  if (c.nextBase === 'Tarde') {
    // Após Manhã: chance de Eclipse Solar antes da Tarde
    if (!c.solarUsed && config.solarEclipseEnabled && rng() < config.solarEclipseChance) {
      c = pushSegment(c, 'EclipseSolar', config.turnsPerPhase)
      c = { ...c, solarUsed: true }
    }
    c = pushSegment(c, 'Tarde', config.turnsPerPhase)
    return { ...c, nextBase: 'Noite' }
  }

  // nextBase === 'Noite' — após Tarde: chance de Eclipse Lunar antes da Noite
  if (!c.lunarUsed && config.lunarEclipseEnabled && rng() < config.lunarEclipseChance) {
    c = pushSegment(c, 'EclipseLunar', config.turnsPerPhase)
    c = { ...c, lunarUsed: true }
  }
  c = pushSegment(c, 'Noite', config.turnsPerPhase)
  return { ...c, nextBase: 'Manhã' }
}

/** Garante cobertura do turno + ciclo completo (Manhã…Noite) para o stepper. */
export function ensureCalendarCovers(
  cal: CalendarState,
  globalTurn: number,
  config: MatchConfig,
  rng: () => number = Math.random,
): CalendarState {
  if (globalTurn <= 0) return cal
  let c = cal
  let guard = 0
  while (guard++ < 64) {
    const last = c.segments[c.segments.length - 1]
    const coversTurn = last && last.end >= globalTurn
    if (coversTurn) {
      // Completa o ciclo atual até a Noite (para o stepper mostrar faixas)
      const cycle = currentCycleSegments(c, globalTurn)
      const hasNight = cycle.some((s) => s.kind === 'Noite')
      if (hasNight) return c
      c = appendNextBlock(c, config, rng)
      continue
    }
    c = appendNextBlock(c, config, rng)
  }
  return c
}

export function segmentAt(cal: CalendarState, globalTurn: number): FieldSegment | null {
  if (globalTurn <= 0) return null
  return cal.segments.find((s) => globalTurn >= s.start && globalTurn <= s.end) ?? null
}

export function labelForKind(kind: FieldSegmentKind): string {
  switch (kind) {
    case 'EclipseSolar':
      return 'Eclipse solar'
    case 'EclipseLunar':
      return 'Eclipse lunar'
    default:
      return kind
  }
}

/** Segmentos do “ciclo atual” para o stepper (do último Manhã até o próximo reinício). */
export function currentCycleSegments(cal: CalendarState, globalTurn: number): FieldSegment[] {
  if (!cal.segments.length) return []
  const active = segmentAt(cal, globalTurn) ?? cal.segments[cal.segments.length - 1]
  // achar Manhã anterior ou igual ao ativo
  let startIdx = 0
  for (let i = 0; i < cal.segments.length; i++) {
    if (cal.segments[i].kind === 'Manhã' && cal.segments[i].start <= active.start) {
      startIdx = i
    }
  }
  const out: FieldSegment[] = []
  for (let i = startIdx; i < cal.segments.length; i++) {
    out.push(cal.segments[i])
    if (cal.segments[i].kind === 'Noite' && i > startIdx) break
  }
  return out
}
