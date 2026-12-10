# Aetheria — React (3D + animações)

Cliente visual do Aetheria em **React + Vite + React Three Fiber**.  
Regras e cartas espelham `C:\workspace\aetheria` (cópias em `public/`).

## Rodar

```bash
cd react
npm install
npm run dev
```

Abra o URL do Vite (geralmente `http://localhost:5173`).

## Estrutura

| Pasta / arquivo | Função |
| :--- | :--- |
| `src/components/board/CelestialBoard3D.tsx` | Tabuleiro 3D (ampulheta, slots, câmera) |
| `src/game/constants.ts` | Constantes de regras (Núcleos, zonas, fases) |
| `src/game/types.ts` | Tipos de carta / HUD |
| `src/data/catalog.ts` | Loader do `all_cards.json` |
| `public/rules/` | Resumo + livro + mecânicas (cópia do workspace) |
| `public/cards/` | Catálogo JSON + schema |
| `public/assets/cards/verso.jpg` | Verso 8-bit oficial |

## Layout do campo (regras)

Espelhado CPU / Você:

1. **3 criaturas** na frente (perto do centro)
2. **2 artefatos** atrás (suporte)
3. **Relicário** e **Espólio** nas laterais

## Fonte de verdade

- Workspace: `C:\workspace\aetheria`
- Após mudar regras/cartas lá, recopiar para `public/` (ou apontar um script de sync).

## Jogar (motor alinhado ao Godot)

1. `npm run dev`
2. **Mulligan**: marque cartas ruins → Confirmar Mulligan
3. **Principal**: clique na carta da mão (invoca/joga no 1º slot livre) ou clique no slot alvo
4. **Resposta / Interceptação**: quando a janela abrir, jogue Resposta, passe, ou interceptar com VEL
5. **Batalha**: clique na sua criatura → Atacar Núcleos ou clique numa inimiga
6. **Evoluir**: clique na criatura no campo → Evoluir marcada

Hover na mão ou no campo abre o painel **Detalhes da carta** (texto completo como no Godot).

Motor portado de `godot/scripts/runtime` + combate/resposta/interceptação.  
Ainda stub vs Godot: `effect_system` completo (muitos ETBs), fusão UI, sacrifício de artefato ao suporte cheio.

## Próximos passos

- Portar mais do `effect_system.gd`
- Fusão + sacrifício de artefato
- Mão da CPU com miniaturas de verso
- Animação de ataque mais clara
