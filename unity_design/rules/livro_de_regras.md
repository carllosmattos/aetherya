# Aetheria — Livro de Regras e Diretrizes

## 1. Visão Geral e Objetivo

**Aetheria** é um jogo de cartas estratégico em que dois jogadores disputam o controle do fluxo temporal.

* **Objetivo:** Reduzir os **Núcleos do Tempo** do oponente a **0**.
* Cada jogador começa com **20 Núcleos do Tempo**.
* O cemitério do jogo chama-se **Relicário**.

---

## 2. Terminologia e Zonas

| Zona | Função |
| :--- | :--- |
| **Espólio** | Baralho principal (exatamente **20 cartas**). |
| **Mão** | Cartas ocultas do jogador. Limite: **7**. Se exceder no fim do turno, descarte o excedente no Relicário. |
| **Campo de Batalha** | **3 Zonas de Invocação** (Criaturas) + **2 Zonas de Suporte** (Artefatos / Feitiços persistentes). |
| **Relicário** | Descarte / cemitério. Cartas usadas, destruídas ou sacrificadas vão para cá, face para cima. |

---

## 3. Montagem de Espólio e Recursos

### 3.1 Espólio
* Tamanho: exatamente **20 cartas**.
* Limite de cópias por raridade:
  * **Comum:** até 3
  * **Rara:** até 2
  * **Épica:** até 1
  * **Lendária:** até 1
* Cada carta deve ter **nome único** no catálogo do jogo (mesmo nome não pode existir em tipos ou raridades diferentes).

### 3.1.1 Catálogo e Fragmentos do Tempo (neutras)
* O catálogo tem cartas de **lores/facções** e cartas **neutras** do baralho **Fragmentos do Tempo**.
* Neutras podem entrar em **qualquer** Espólio (não exigem a lore principal).
* No Espólio de 20: no máximo **8** cartas de **Fragmentos do Tempo**.
* O restante deve vir de **uma** lore principal (ou, em formatos casuais, misto entre lores — torneio padrão = 1 lore + até 8 Fragmentos).
* Fusões “do mesmo baralho” em cartas Neutras referem-se a outras cartas **Fragmentos do Tempo**.

### 3.2 Energia do Tempo
* O marcador começa em **0**.
* No **Início do Turno**, o marcador sobe **+1** (máximo **5**) e a energia disponível **recarrega** para esse valor (turno 1 = 1, depois 2→3→4→5).
* A energia **não acumula** entre turnos (o que sobrou some na recarga do próximo Início).
* Custo de cartas: **1 a 5**, com selo colorido:
  * **Verde:** 1–2
  * **Marrom:** 3–4
  * **Vermelho:** 5
* Em paralelo, no mesmo Início, você recebe **Energia de Resposta** = `⌊marcador / 2⌋` (ver §9).

### 3.3 Faixas de Atributos por Custo (Criaturas)
Use estas faixas ao criar ou balancear criaturas:

| Custo | ATQ | DEF | VEL |
| :---: | :---: | :---: | :---: |
| 1 | 50–100 | 40–90 | 1–4 |
| 2 | 100–350 | 80–450 | 3–7 |
| 3 | 300–900 | 200–1000 | 4–8 |
| 4 | 700–1500 | 600–1600 | 5–9 |
| 5 | 1500–2500 | 1400–2900 | 6–10 |

---

## 4. Tipos de Cartas

* **Criaturas:** ocupam Zona de Invocação. Possuem **ATQ**, **DEF**, **VEL** e **Afinidade Temporal** (*Manhã*, *Tarde*, *Noite* ou *Eclipse*).
* **Feitiços:** efeito imediato. Em geral vão ao Relicário ao resolver. Podem ser **Normais** (só no seu turno, Fase Principal) ou **Resposta** (ver §9).
* **Artefatos:** ocupam Zona de Suporte. Permanecem até serem destruídos, sacrificados ou o efeito acabar. Máximo **2** no campo.

---

## 5. Preparação e Estrutura de Turno

### 5.1 Preparação
1. Cada jogador embaralha o Espólio e compra **5 cartas**.
2. **Mulligan único (opcional):** devolver qualquer quantidade ao fundo do Espólio, embaralhar e comprar o mesmo número.
3. Determina-se quem começa (dado, par/ímpar, etc.). O primeiro jogador **não compra** no primeiro turno.
4. Marcador de Energia: **0** para ambos (o primeiro Início concede 1). Fase do campo: **Manhã** (turnos globais 1–3).

### 5.2 Fases do Turno (ordem fixa)

1. **Início**
   * Marcador de Energia **+1** (máx. 5); **recarrega** a energia disponível para o valor do marcador.
   * Concede **Energia de Resposta** = `⌊marcador / 2⌋` (substitui a do turno anterior).
   * Resolve efeitos “no início do turno”.
   * Avança o **turno global** da partida (usado pelo ciclo temporal).
2. **Compra**
   * Compra **1 carta** do topo do Espólio (exceto o primeiro jogador no 1º turno).
   * Se o Espólio estiver vazio e o efeito/regra exigir compra: perde **2 Núcleos** (fadiga) e **não** compra.
3. **Principal**
   * Pagar energia para invocar Criaturas, ativar Artefatos e jogar Feitiços **Normais**.
   * Máximo **1 Criatura** invocada por turno pela regra normal (efeitos que invocam **não** quebram o limite se o texto disser “além da invocação do turno”; senão, contam como a invocação).
   * Se as **3 Zonas de Invocação** estiverem ocupadas, você **não** pode invocar (nem por efeito), salvo texto que force sacrifício/espaço.
   * Criatura invocada neste turno **não pode atacar** neste turno (salvo **Ímpeto**).
   * Evoluções e Fusões resolvem nesta fase (ver §8).
4. **Batalha**
   * Declarar ataques com Criaturas elegíveis (ver §6).
   * Janela de Resposta após cada declaração de ataque (ver §9).
5. **Fim**
   * Efeitos “até o fim do turno” expiram.
   * Escudos com duração em turnos: reduza 1 turno restante (expiram em 0).
   * Se a mão tiver mais de **7** cartas, descartar o excedente no Relicário (você escolhe).
   * Passa a vez.

---

## 6. Combate (sem ambiguidade)

### 6.1 Declarar ataque
* O atacante escolhe **1 Criatura** própria que possa atacar e declara o alvo:
  * **Ataque a Criatura:** escolhe 1 Criatura inimiga; ou
  * **Ataque aos Núcleos:** ataca diretamente os Núcleos do Tempo do oponente.
* Cada Criatura ataca no máximo **1 vez** por turno.

### 6.2 Interceptação (VEL)
* Se o ataque for **aos Núcleos**, o defensor **pode** interceptar com **1 Criatura** em campo cuja **VEL ≥ VEL do atacante**.
* Se o ataque for **a uma Criatura**, essa Criatura é o bloqueador automático (não precisa comparar VEL). Outra Criatura **não** pode “roubar” o bloqueio.
* Se ninguém intercepta um ataque aos Núcleos, o dano segue para os Núcleos (§6.4).

### 6.3 Resolução contra Criatura (bloqueio / alvo criatura)
Ordem:
1. Aplique **Escudo** da Criatura defensora (absorve dano; escudo restante permanece até expirar).
2. Dano restante reduz a **DEF atual** da Criatura.
3. Se DEF atual chegar a **0 ou menos**, a Criatura é **destruída** e vai ao **Relicário**.
4. **Excesso de dano após destruir a Criatura não passa aos Núcleos** (salvo efeito com a palavra-chave **Transbordo**).

### 6.4 Resolução contra Núcleos (ataque não interceptado)
1. Aplique Escudos do **jogador** defensor (efeitos que digam “escudo nos Núcleos”), se houver.
2. Dano restante reduz os **Núcleos do Tempo**.
3. Se Núcleos ≤ 0, o atacante vence.

### 6.5 Dano base
* O dano de um ataque é igual ao **ATQ atual** da Criatura atacante (já com bônus de afinidade, artefatos e efeitos).
* Multiplicadores (**Duplica dano**, etc.) aplicam-se **somente** ao ataque/criatura indicados e **não se acumulam** entre si: use apenas o maior multiplicador.

---

## 7. Ciclo e Afinidade Temporal

### 7.1 Fase do campo (turno global da partida)

| Turnos globais | Fase |
| :---: | :--- |
| 1–3 | **Manhã** |
| 4–6 | **Tarde** |
| 7–9 | **Noite** |
| 10+ | **Eclipse** |

O turno global sobe **1** no Início do turno de **cada** jogador.

### 7.2 Tabela de Bônus de Afinidade (obrigatória)

Enquanto a **Afinidade Temporal** da carta coincidir com a **fase ativa do campo**, a Criatura recebe:

| Fase | Bônus (somente Criaturas com a afinidade correspondente) |
| :--- | :--- |
| **Manhã** | **+1 VEL** |
| **Tarde** | **+100 ATQ** |
| **Noite** | **+100 DEF** |
| **Eclipse** | **+150 ATQ**, **+150 DEF**, e seus efeitos **não podem ser Interrompidos** (§9) |

* Feitiços e Artefatos **não** recebem esses bônus numéricos, mas efeitos que digam “se a fase for X” só valem na fase X.
* Se um efeito **avança** ou **atrasa** a fase, o bônus muda imediatamente.

### 7.3 Controle de fase
* Efeitos podem avançar a fase em **+1** ou invertê-la em **−1** (não abaixo de Manhã).
* Avançar além de Eclipse mantém Eclipse.

---

## 8. Evoluções e Fusões

### 8.1 Evoluções
Uma Criatura em campo pode evoluir **1 vez** por partida (por aquela carta), na Fase Principal, se cumprir a condição impressa:

| Categoria | Condição padrão | O que acontece |
| :--- | :--- | :--- |
| **Forma Superior** | Pagar **+1 Energia** e ter a Criatura em campo desde o turno anterior | +200 ATQ, +200 DEF, +1 VEL; ganha o texto de evolução da carta |
| **Versão Cibernética** | Pagar **+2 Energia** e **sacrificar 1 Artefato** seu (vai ao Relicário) | +300 ATQ, +100 DEF, +2 VEL; ganha o texto de evolução |
| **Modo Ancião** | Pagar **+2 Energia** e a fase ser **Noite** ou **Eclipse** | +250 ATQ, +250 DEF; ganha o texto de evolução; **Ímpeto** neste turno |

* A carta permanece na mesma zona (não precisa de carta extra no Espólio).
* Marque a criatura como evoluída (token, luva, app).
* O campo **Evoluções** da carta traz a categoria **e** o texto extra (ex.: `Forma Superior: + "…"`). Sem texto extra, valem só os bônus da tabela.

### 8.2 Fusões
* Só é legal fundir se a carta listar uma fusão permitida e os **materiais** estiverem sob seu controle.
* Materiais vão ao **Relicário** (salvo texto contrário).
* Resultado padrão, se a carta não nomear outra carta-resultado:
  * **Com artefato do mesmo baralho:** Criatura alvo +300 ATQ / +300 DEF até sair de campo; o Artefato vai ao Relicário.
  * **Com carta da mesma afinidade:** pague **1 Energia**, envie 1 carta da mão com a mesma afinidade ao Relicário; Criatura em campo ganha +200 ATQ / +200 DEF e **Ímpeto**.
  * **Com criatura lendária:** sacrifique 1 Criatura Lendária sua; a outra Criatura material ganha +500 ATQ / +500 DEF e “não pode ser alvo de Feitiços inimigos neste turno”.
* Cartas **Não se funde** nunca são material nem resultado de fusão.

---

## 9. Janela de Resposta (interação)

### 9.1 Energia de Resposta (regra única)
* No **Início** do seu turno, após atualizar o marcador, você recebe **Energia de Resposta** = `⌊marcador / 2⌋`.
  * Marcador 1 → 0 · 2 → 1 · 3 → 1 · 4 → 2 · 5 → 2
* Essa energia **só** paga Feitiços com a palavra-chave **Resposta**.
* **Não** paga invocações, Artefatos, Feitiços Normais, Evoluções nem Fusões.
* No próximo Início seu, o valor antigo é **descartado** e substituído pelo novo.

### 9.2 Feitiços de Resposta
* Podem ser jogados na **Fase Principal** do seu turno **ou** na **janela de Resposta** (turno de qualquer jogador).
* O custo impresso é pago com **Energia de Resposta** (não com a Energia do Tempo).

### 9.3 Quando abre a janela
Após qualquer um destes eventos, o oponente do jogador que gerou o evento pode jogar **até 1** Feitiço Resposta:
1. Uma Criatura é invocada.
2. Um ataque é declarado.
3. Um Feitiço Normal começa a resolver.

### 9.4 Interromper
* Se o texto disser **Interrompe**, o efeito/ataque/invocação alvo **é cancelado**; o custo pago pelo oponente **não** é reembolsado; cartas que já iriam ao Relicário ao resolver (ex.: Feitiço Normal) vão ao Relicário.
* Efeitos de Criaturas com afinidade **Eclipse** durante a fase **Eclipse** **não podem ser Interrompidos**.

### 9.5 Limite
* No máximo **1 Resposta por janela** por jogador.
* Respostas **não** abrem nova janela.

---

## 10. Habilidades — Critérios Fechados

Na carta, o bloco de regras chama-se **Habilidade** (não “Efeito”). Toda habilidade deve declarar **alvo**, **valor** e **duração** em frase completa (ex.: “Quando esta criatura entra em campo, ela ganha 700 de Escudo por 2 turnos.”).  
**Evolução** tem título próprio (Forma Superior / Versão Cibernética / Modo Ancião) com custo e bônus explícitos.  
Templates de suporte (Comuns) usam a escala por raridade abaixo; cartas Raras+ devem preferir **texto assinatura** único.

### 10.1 Escala padrão por raridade (só quando a carta usar o template)

| Template | Comum | Rara | Épica | Lendária |
| :--- | ---: | ---: | ---: | ---: |
| Reduz DEF (1 inimiga se Criatura/Artefato; todas se Feitiço) | −50 | −200 | −500 | −1000 |
| Ganha Escudo (2 turnos) | 100 | 300 | 700 | 1200 |
| Aumenta ATQ de aliados (até fim do turno) | +50 | +200 | +500 | +1000 |
| Cura DEF de 1 aliada (não passa da DEF base + bônus permanentes) | +100 | +300 | +700 | +1200 |
| Duplica dano | ×2 no próximo ataque da criatura indicada | idem | idem | idem |
| Invoca | 1 criatura da mão pagando custo; sem ataque neste turno | idem | idem | idem |

### 10.2 Palavras-chave
* **Ímpeto:** pode atacar no turno em que entrou / evoluiu.
* **Transbordo:** excesso de dano após destruir Criatura vai aos Núcleos.
* **Resposta:** jogável na janela §9.
* **Interrompe:** cancela o efeito/ataque/invocação alvo.
* **Escudo:** absorve dano antes da DEF / Núcleos.

---

## 11. Padrão Visual das Cartas

* **Arte Full-Bleed:** ilustração de ponta a ponta; personagem acima da base inferior.
* **Cabeçalho:** nome + selo de custo (Verde 1–2 / Marrom 3–4 / Vermelho 5).
* **Sublinha:** tipo • raridade • afinidade; se Feitiço Resposta, incluir o ícone/texto **Resposta**.
* **Rodapé esquerdo:** ATQ (espada), DEF (escudo), VEL (bota alada) — só Criaturas.
* **Rodapé direito:** Efeito / Evolução / Fusão / Afinidade (texto objetivo).
* **Verso:** verso único padrão de Aetheria.

---

## 12. Lore e Visão Digital

* **Lore:** Após uma guerra cósmica que fragmentou o tempo, facções disputam o destino da linha temporal. Cartas Épicas e Lendárias carregam micro-histórias próprias.
* **Facções iniciais:** Guardião dos Ecos, Tecnorruptura, Selvagens do Vórtice, Ordem da Aurora Eterna, Sombra do Eclipse, Vespera.
* **Neutras:** Fragmentos do Tempo (usáveis com qualquer lore; limite §3.1.1).
* **Digital (visão):** missões, PvP, eventos, crafting com Ouro / Cristais / Fragmentos, sem invalidar o gratuito.

---

## 13. Casos Especiais (sem ambiguidade)

### 13.1 Vitória, empate e Núcleos
* Se um jogador chega a **0 ou menos** Núcleos, ele **perde** imediatamente (mesmo no meio de uma sequência).
* Se um **único** efeito ou ataque reduzir **ambos** a ≤ 0 ao mesmo tempo (raro; ex.: dano reflexo mútuo), a partida é **empate**.
* Cura de Núcleos nunca ultrapassa **20**, salvo texto explícito.

### 13.2 Campo cheio
* **3 Criaturas** em campo: novas invocações são ilegais (mão/Relicário/efeito). O efeito é cancelado; custos já pagos **não** voltam, a menos que o texto diga o contrário.
* **2 Artefatos** em suporte: para jogar outro, você deve **antes** enviar 1 Artefato seu ao Relicário (sacrifício voluntário) ou o texto deve destruir/substituir.

### 13.3 Artefatos que “acabam”
* Artefato **sem duração** fica até ser destruído, sacrificado ou fundido.
* Artefato com “por N turnos”: no Fim do N-ésimo turno seu contado a partir da ativação, vai ao Relicário.
* Se um Artefato concede bônus “enquanto em campo” e sai, os bônus **acabam imediatamente**.

### 13.4 Invocação por efeito
* Se o texto **não** disser “além da invocação do turno”, conta como a invocação daquele turno.
* Criatura invocada por efeito **sem Ímpeto** não ataca no turno em que entrou.
* Sem zona livre → invocação falha (§13.2).

### 13.5 Interceptação e múltiplos ataques
* Cada ataque abre **sua** janela de Resposta e **sua** chance de interceptar (ataque aos Núcleos).
* Uma Criatura só intercepta **1** ataque por turno.

### 13.6 Relicário e ordem
* Cartas no Relicário são públicas.
* Ao resolver destruição em cadeia no mesmo momento, o jogador ativo escolhe a ordem das cartas no Relicário.

---

## 14. Referência Rápida

| Item | Valor |
| :--- | :--- |
| Núcleos iniciais | 20 |
| Espólio | 20 cartas |
| Mão inicial | 5 (mulligan único) |
| Limite de mão | 7 |
| Zonas | 3 criaturas + 2 suporte |
| Energia | 0→1…5 (+1 no Início) |
| Energia de Resposta | `⌊marcador / 2⌋` |
| Invocações/turno | 1 criatura (salvo texto) |
| Cemitério | **Relicário** |
| Nome do jogo | **Aetheria** |
