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

## Próximos passos

- Motor de partida (turno / combate / resposta)
- Cartas 3D animadas nos slots + mão (verso oculto da CPU)
- HUD de Núcleos / Energia / Resposta sobre o board
