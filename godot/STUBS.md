# Efeitos stub / fora do protótipo Godot

## O que está coberto agora

- Resolver **genérico por texto** (Escudo, cura DEF, ±ATQ/DEF, dano, Núcleos ×100, Interrompe + extras comuns, revive Comum, artefatos contínuos/1× turno).
- Guardião dos Ecos (handlers específicos) + padrões aplicáveis aos outros lores.
- Núcleos “pequenos” da era 20 → escala **×100** nos dados (ex.: −1 → −100, cure +2 → +200).

## Implementado neste pacote

- **Fusões** (3 tipos) + botão «Fundir marcada»
- **Evolução** com mensagens claras + extras comuns do texto
- **Ímpeto condicional** (fase / artefato)
- Reiniciar partida / Nova CPU aleatória
- Dificuldade CPU Fácil / Normal / Difícil

## Ainda stub / parcial

- Invocações especiais da mão/Relicário com desconto (Chamado Alfa, Renascimento Radiante, Hack de Linha…)
- Escolhas “OU” complexas — um ramo automático
- Alguns extras de evolução muito específicos
- Regra de face 50% (de propósito fora)
