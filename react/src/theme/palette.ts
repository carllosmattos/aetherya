/**
 * Paleta Aetheria
 * - Campo/tabuleiro: azul-noite (ok)
 * - Cartas: pergaminho quente (contraste com o feltro)
 */
export const PALETTE = {
  appBg: '#0c1018',
  appHud: '#121820',
  text: '#f3e6c8',
  textMuted: '#b8a890',
  accentGold: '#e0c070',
  accentJade: '#4a9a6a',
  danger: '#d46868',

  // Feltro azul — distinto das cartas
  boardFeltTop: '#1a3a6a',
  boardFeltMid: '#0f2142',
  boardFeltEdge: '#081226',
  boardFrame: '#c4a35a',
  boardDivider: '#f0e0b0',

  // Slots no azul, mas areia/ouro pra ler
  slotFill: '#122848',
  slotBorder: '#c4a35a',
  slotInner: '#7be0f0',
  slotEmblem: '#e8d090',

  // Cartas quentes — NÃO azul
  cardBg: '#2e2418',
  cardArt: '#3f3426',
  cardInner: '#d4b878',
  cardText: '#f3e6c8',
  cardMeta: '#c4b090',

  creature: '#2a6a4a',
  artifact: '#8a6a28',
  spell: '#6b2a3a',
  response: '#8a3a6a',

  orbDay: '#7beeff',
  orbDayGlow: '#00b8d4',
  orbNight: '#ffd6a0',
  orbNightGlow: '#ffb060',

  nightFill: '#ffd6a0',
  hourglassGlass: '#a8d8e8',
  hourglassSand: '#e8c070',
  hourglassFrame: '#c4a35a',
} as const
