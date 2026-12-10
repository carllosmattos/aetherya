import * as THREE from 'three'
import type { CardInstance } from '../../game/cardInstance'
import { isResponse } from '../../game/cardInstance'

const cache = new Map<string, THREE.CanvasTexture>()

function typeColor(tipo: string, response: boolean): string {
  if (response) return '#c45c8a'
  if (tipo === 'Criatura') return '#2f6f9a'
  if (tipo === 'Artefato') return '#a67c2d'
  return '#a33d3d'
}

/** Face legível estilo TCG (nome, E, ATQ/DEF/VEL, habilidade curta) */
export function getCardFaceTexture(
  card: CardInstance,
  live?: { atq: number; def: number; vel: number },
): THREE.CanvasTexture {
  const atq = live?.atq ?? card.def.ataque ?? 0
  const def = live?.def ?? card.currentDef
  const vel = live?.vel ?? card.def.velocidade ?? 0
  const key = `${card.instanceId}|${card.def.id}|${atq}|${def}|${vel}|${card.evolved ? 1 : 0}`
  const hit = cache.get(key)
  if (hit) return hit

  const W = 512
  const H = 768
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const response = isResponse(card.def)
  const border = card.def.ui?.corBorda ?? typeColor(card.def.tipo, response)
  const bg = '#0b1424'

  // Background
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Outer frame
  ctx.strokeStyle = border
  ctx.lineWidth = 16
  ctx.strokeRect(10, 10, W - 20, H - 20)

  // Inner cyan
  ctx.strokeStyle = '#5ec8e0'
  ctx.lineWidth = 3
  ctx.strokeRect(26, 26, W - 52, H - 52)

  // Header bar
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.fillRect(36, 36, W - 72, 88)

  // Cost gem
  ctx.beginPath()
  ctx.arc(78, 80, 32, 0, Math.PI * 2)
  ctx.fillStyle = card.def.custo <= 2 ? '#2f7a45' : card.def.custo <= 4 ? '#8a5a20' : '#8a2a2a'
  ctx.fill()
  ctx.strokeStyle = '#f5d77f'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = '#fff8e0'
  ctx.font = 'bold 28px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`E${card.def.custo}`, 78, 82)

  // Name
  ctx.fillStyle = '#f5d77f'
  ctx.font = 'bold 28px Georgia, serif'
  ctx.textAlign = 'left'
  const name = fitText(ctx, card.def.nome, W - 160)
  ctx.fillText(name, 120, 72)
  ctx.fillStyle = '#9ec9e8'
  ctx.font = '18px Segoe UI, sans-serif'
  ctx.fillText(`${card.def.tipo}${response ? ' · Resposta' : ''} · ${card.def.afinidade}`, 120, 104)

  // Art window
  ctx.fillStyle = '#132038'
  ctx.fillRect(48, 140, W - 96, 220)
  ctx.strokeStyle = border
  ctx.lineWidth = 4
  ctx.strokeRect(48, 140, W - 96, 220)

  // Simple emblem
  const cx = W / 2
  const cy = 250
  ctx.fillStyle = typeColor(card.def.tipo, response)
  ctx.beginPath()
  ctx.moveTo(cx, cy - 55)
  ctx.lineTo(cx + 50, cy)
  ctx.lineTo(cx, cy + 55)
  ctx.lineTo(cx - 50, cy)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#7beeff'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.fillStyle = '#d8e7f7'
  ctx.font = 'bold 20px Segoe UI, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(card.def.classe, cx, 380)

  // Stats block for creatures
  if (card.def.tipo === 'Criatura') {
    ctx.fillStyle = 'rgba(20, 40, 60, 0.9)'
    ctx.fillRect(48, 400, W - 96, 100)
    drawStat(ctx, 120, 450, 'ATQ', String(atq), '#ffb4a2')
    drawStat(ctx, 256, 450, 'DEF', String(def), '#a8e6a1')
    drawStat(ctx, 392, 450, 'VEL', String(vel), '#9fd3ff')
    if (card.evolved) {
      ctx.fillStyle = '#f5d77f'
      ctx.font = 'bold 16px Segoe UI, sans-serif'
      ctx.fillText('EVOLUÍDA', cx, 485)
    }
  }

  // Ability text
  ctx.fillStyle = '#c5d4e6'
  ctx.font = '20px Segoe UI, sans-serif'
  ctx.textAlign = 'left'
  const hab = card.def.habilidade && card.def.habilidade !== 'Nenhuma.' ? card.def.habilidade : 'Sem habilidade.'
  wrap(ctx, hab, 56, card.def.tipo === 'Criatura' ? 530 : 420, W - 112, 26, 6)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  cache.set(key, texture)
  return texture
}

function drawStat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  value: string,
  color: string,
) {
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8aa0bf'
  ctx.font = '14px Segoe UI, sans-serif'
  ctx.fillText(label, x, y - 18)
  ctx.fillStyle = color
  ctx.font = 'bold 32px Segoe UI, sans-serif'
  ctx.fillText(value, x, y + 12)
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 3 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t}…`
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/)
  let line = ''
  let yy = y
  let lines = 0
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy)
      line = w
      yy += lineHeight
      lines++
      if (lines >= maxLines - 1) {
        ctx.fillText(fitText(ctx, `${line} ${words.slice(words.indexOf(w)).join(' ')}`, maxWidth), x, yy)
        return
      }
    } else line = test
  }
  if (line) ctx.fillText(line, x, yy)
}
