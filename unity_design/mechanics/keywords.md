# Palavras-chave — Aetheria (engine)

Implementar como flags / componentes, não só texto.

| Keyword | Id sugerido | Comportamento |
| :--- | :--- | :--- |
| **Ímpeto** | `Impeto` | Pode atacar no turno em que entrou ou evoluiu. |
| **Transbordo** | `Transbordo` | Excesso de dano após destruir Criatura vai aos Núcleos. |
| **Resposta** | `Resposta` | Feitiço pago com Energia de Resposta; jogável na janela §9. |
| **Interrompe** | `Interrompe` | Cancela o efeito/ataque/invocação alvo; custo do oponente não volta. |
| **Escudo** | `Escudo` | Absorve dano antes da DEF (criatura) ou Núcleos (jogador). Tem valor e duração em turnos. |

## Evoluções (categorias)

| Categoria | Id | Condição | Bônus base |
| :--- | :--- | :--- | :--- |
| Forma Superior | `FormaSuperior` | +1 Energia; criatura em campo desde turno anterior | +200 ATQ, +200 DEF, +1 VEL |
| Versão Cibernética | `VersaoCibernetica` | +2 Energia; sacrificar 1 Artefato | +300 ATQ, +100 DEF, +2 VEL |
| Modo Ancião | `ModoAnciao` | +2 Energia; fase Noite ou Eclipse | +250 ATQ, +250 DEF; Ímpeto neste turno |

Texto extra da carta aplica-se **além** dos bônus base.

## Fusões (tipos de texto no CSV)

| Texto típico | Id | Resolução padrão |
| :--- | :--- | :--- |
| Não se funde | `None` | Ilegal como material/resultado |
| Com artefato do mesmo baralho | `ComArtefatoMesmoBaralho` | +300/+300 até sair; Artefato → Relicário |
| Com carta da mesma afinidade | `ComMesmaAfinidade` | Paga 1 Energia; descarta 1 da mão mesma afinidade; +200/+200 + Ímpeto |
| Com criatura lendária | `ComCriaturaLendaria` | Sacrifica Lendária; +500/+500; imune a Feitiços inimigos neste turno |
