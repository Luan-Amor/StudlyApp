---
epic: epic-painel-de-entregas
date: 2026-12-24
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Ver o progresso por entregas

## Epic summary

- **Épico:** [epic-painel-de-entregas.md](epic-painel-de-entregas.md) (épico 5, CAP-7, sem OKR). Nenhum ticket inacabado; os dois estão em `built` (construídos, ainda não dados como concluídos).

  | História | Faixa revisada | Commits |
  | --- | --- | --- |
  | 5.1 [Ver a barra do edital em todas as telas](tickets/story-ver-a-barra-do-edital-em-todas-as-telas.md) (risco high) | `315f0b4..91d34ac` | `cb7649f`, `91d34ac` |
  | 5.2 [Abrir o painel de entregas](tickets/story-abrir-o-painel-de-entregas.md) (risco medium) | `91d34ac..fe7d2ab` | `6ff17fd`, `fe7d2ab` |

- **Corte:** o fim da 5.2 é inferido, porque os commits seguintes (`87a88e5` a `937d78d`) são do épico 6. O diff foi lido até `fe7d2ab`; o comportamento foi conferido em `937d78d`.
- **`tickets.py trace`:** limpo. 20 de 20 requisitos cobertos, seis invariantes ligadas, nenhum OKR declarado, dois planos ligados.
- **Evidência lida:** épico, as duas histórias, os dois planos, memlog, modelo de dados (partes citadas), D1 do épico 4, retrospectiva do épico 4, código e testes do épico e o que o épico 6 mudou neles.
- **Evidência ausente ou não lida:** o épico não tem `decisoes-autonomas.md` (foi feito antes da execução autônoma, com decisões do usuário), nem pastas de execução. Registros das sessões não foram consultados, por isso não há análise de processo a partir deles. DESIGN.md e EXPERIENCE.md não foram lidos.

## Findings

### Corrigir agora

- **R1 — A barra pode mostrar "Edital fechado: null%".** [entregas.ts:59](../../../../app/shared/entregas.ts) (`porcentoFechado`, divisão por `soma` zero), alcançado por [cadastro.ts:229](../../../../app/server/cadastro.ts) (`salvarEdital`, que aceita `modo: 'rascunho'` com o cadastro já concluído).
  - **Reproduzido na tela, com duas abas:** a aba 1 fica no primeiro acesso, com matérias sem peso. Pesos, prova e semana são gravados, o cadastro é concluído e um tópico fecha (barra em 37%). Na aba 1, mudar o nome de uma matéria e sair do campo grava o rascunho antigo: a barra vira "null%", e a rota devolve `{"porcento":null}`. A conclusão e os registros foram feitos pela API e pelo banco.
  - **Efeito:** contraria E05-REQ-10, que pede o aviso. O mesmo passo apaga os pesos do edital concluído; essa perda vem do épico 1 e é parente de R4 do épico 4, mas é a causa.
  - **Correção proposta:** recusar rascunho depois da conclusão, o que resolve as duas coisas, e impedir que a conta devolva `NaN`. Cada parte com teste.
  - **Prevenção:** a conta confiava em "cadastro concluído sempre tem peso", que ninguém garantia no servidor.
- **R2 — Falta decidir se um tópico criado depois herda o registro de "O assunto todo".** [entregas.ts:49](../../../../app/shared/entregas.ts) (`topicosFechados`).
  - **Reproduzido no servidor:** A (peso 30) com um assunto sem tópico, já fechado, e outro com um tópico aberto; B com peso 10. A barra dá 37%. Acrescentar quatro tópicos ao assunto fechado leva a **60%**, com 4 de 5 fechados em A e nenhuma questão nova.
  - **Por que é pendência, e não defeito certo:** E05-REQ-02, aprovado pelo usuário, permite essa leitura. Mas a [D1 do épico 4](../epic-registro-de-bloco/decisoes-autonomas.md) marcou o efeito como "a rever no épico 5", e nada no épico, nas histórias ou nos planos mostra que foi revisto.
  - **Ação:** decidir e registrar. Se herdar for aceito, basta um teste. Se o tópico novo deve nascer aberto, é preciso guardar quando ele entrou, o que muda o banco; o plano da 5.1 proíbe isso.
  - **Prevenção:** o que uma decisão deixa "a rever no épico N" deve ir para `deferred-work.md`.

### Adiar

- **R3 — Falha ao trocar de semana apaga as entregas já na tela.** [consulta.ts:33](../../../../app/web/src/consulta.ts) e [Entregas.tsx](../../../../app/web/src/Entregas.tsx) (`aoTrocar`). Reproduzido na tela: só esse pedido falha, e blocos, tópicos e acerto somem com ele. "Tentar de novo" recupera, na semana pedida. E05-REQ-16 só fala do painel que não abre.
- **R4 — "Tentar de novo" pelo teclado perde o foco.** [consulta.ts:47](../../../../app/web/src/consulta.ts). Reproduzido: depois do Enter, o foco fica no `body`.
- **R5 — Regras certas que podem quebrar sem teste falhar.** As cinco primeiras foram confirmadas pela lente de lacunas, quebrando a regra numa cópia; não as repeti.
  - Tópico ou assunto retirado com a matéria ainda no edital: linha certa do painel.
  - Primeiro registro só de leitura ou de item retirado: limite de "Semana anterior".
  - Acerto exato no arredondamento, como 29 de 100.
  - Dia com limite zero e tempo feito.
  - Semana atual pelo dia local, não UTC.
  - Só por leitura: falha na troca de semana; resposta atrasada no painel; registro ainda sendo salvo com o painel aberto; linha "Itens retirados do edital" na tela; revisão "O assunto todo" em assunto com vários tópicos.
- **R6 — Registro com início no futuro decide o tópico até a data dele chegar.** [entregas.ts:19](../../../../app/server/entregas.ts) (servidor). Só ocorre se o relógio do computador esteve adiantado. Entra nos blocos, mas a semana dele não abre. Reproduzido pela lente de casos de borda, não por mim.

### Só observação

- **R7 — Clique duplo em "Semana anterior" volta duas semanas** quando a resposta chega entre os cliques. Reproduzido com 120 ms. O plano da 5.2 escolheu não travar quem clica rápido. Disposição: accept. A mensagem de `fe7d2ab` ("resiste ao clique duplo") vale só para a ponta.
- **R8 — Uma revisão muda a barra de uma vez.** Com "O assunto todo" pré-escolhido, uma revisão de 10 questões levou a barra de 58% a 25%, e a correção dela a 75%. É o que E05-REQ-02 e a INV-7, decididas pelo usuário, pedem. Disposição: accept.

### Visões do conjunto

- **Conta única:** barra e painel usam as mesmas `registrosNovas` e `topicosFechados`. Não há duplicação.
- **Conta da barra:** as lentes adversarial e de casos de borda compararam a porcentagem com frações exatas em 300 mil editais aleatórios cada, sem diferença. As quebras propositais em INV-2, INV-5, desempate e peso foram pegas pelos testes.
- **Arquitetura:** a conta pura fica em `shared/`, a leitura em `server/`, e a barra fica fora de `App`. Sem dependência nova nem mudança no banco. Conferido pelas importações, sem ferramenta.
- **Tamanho:** nenhum arquivo do épico cresceu demais. `Inicio.tsx` tem hoje 535 linhas (eram 516 no épico 4); `App.tsx`, 745.
- **Efeito do épico 6:** não quebrou critério do épico 5. O caderno também mostra a barra, a revisão entra só pelas questões novas, e a busca do painel foi movida para `consulta.ts` com o mesmo comportamento. INV-7 mudou por decisão do usuário e segue a regra da barra: decide o último bloco.

## Behavior verification

App real, Chrome do sistema via Playwright, `STUDLY_DB` temporário e porta 5977. Servidores encerrados. A maior parte do histórico foi gravada direto no banco: 11 registros em três semanas, 4 matérias. As contas foram refeitas à mão.

| Item de `Done when` | O que vi | Resultado |
| --- | --- | --- |
| Blocos, tópicos e acerto limpo | "8 blocos concluídos", "4 de 7 tópicos fechados", "70% em 113 questões novas" (80 ÷ 113); linhas por matéria e "Itens retirados" (12 de 12) iguais à conta | Atende |
| Horas por semana e dia, com menos destaque | 1 h 55 min de 7 h; 2 h 5 min de 5 h (cadastro concluído na quarta); 2 h 35 min sem previsão. Abaixo das entregas, em texto menor e cinza; o bloco das 23:40 ficou no domingo | Atende |
| Tópico com 70% no último bloco válido fecha | 7 de 10 fecha; 9 de 13 e 9 de 9 não; bloco de 5 novas não reabre; um bloco com 60% reabre | Atende |
| Barra bate com a conta pelo peso | 40 ÷ 65 = 61%; com D excluída, 61% até salvar e 35 ÷ 60 = 58% depois; 45 ÷ 60 = 75% no fim | Atende |
| Barra em todas as telas | Passos 1 a 3, inicial, "Meu ciclo", caderno, "Minhas entregas", "Seu cadastro" e tela de falha, em 1280 e 375 px, sem rolagem lateral | Atende, com R1 |

- **Também na tela:** registrar (25%), corrigir (58%) e salvar de novo (75%) sem recarregar; servidor parado mostra os dois avisos, e "Tentar de novo" recupera painel e barra.
- **Aparência:** abri as capturas do painel em 1280 e 375 px e da falha; estão legíveis.
- **Rede:** nenhum pedido externo no fluxo principal, e nenhum erro de página.
- **Suítes:** segundo quem pediu a revisão, neste mesmo commit: `npm test` 246 de 246, `typecheck` limpo, e2e 149 de 149. Não as repeti.

**Não verificado:** a tela de abertura à mão (só pelo e2e existente); virada real da semana e da meia-noite; leitor de tela; Firefox e Safari; o banco real do usuário.

## Previous-retro follow-through

Da [retrospectiva do épico 4](../epic-registro-de-bloco/epic-registro-de-bloco-retrospective.md):

| Item | Responsável | Resultado |
| --- | --- | --- |
| Decidir o lembrete entre abas (R3), o texto de R6, a releitura do cadastro (R4) e a leitura inicial (R7) | Decisor | Sem evidência encontrada; seguem em [deferred-work.md](../../deferred-work.md). R4 é parente de R1 daqui |
| Escrever os testes de R5 e anunciar a resposta de R8 | Construtor | Sem evidência encontrada; seguem em `deferred-work.md` |
| Atualizar a linha de R5 em `deferred-work.md` (R14) | Orquestrador | Feito em `43ddf62` |
| Processo: edições do edital nos testes com sorteio | Construtor | Sem evidência nos testes do épico 5. O plano da 5.1 cita 300 bancos aleatórios, fora do repositório |

## Action items

Todos propostos.

1. **Corrigir R1:** recusar rascunho com o cadastro concluído e impedir `NaN` na barra, com testes. Responsável: construtor.
2. **Decidir R2 e registrar a decisão**, com o teste correspondente. Responsável: decisor; depois, construtor.
3. **Levar R3 a R6 para `deferred-work.md`.** Responsável: orquestrador. Os testes de R5 podem ir junto com o item 1.
4. **Processo:** o que uma decisão deixa para outro épico vai para `deferred-work.md` no mesmo commit. Responsável: orquestrador.
5. **Processo:** história de risco high não deve ficar só com a lente quick. As três lentes acharam aqui R1 e R2. Responsável: orquestrador.

## Decision records

Nenhum proposto. A regra do último bloco e a divisão do peso já estão no épico e em [decisao-tecnologia-e-dados.md](../../decisao-tecnologia-e-dados.md).

## Acceptance verdict

**accepted-with-open-items**, com critérios declarados. Os cinco itens de `Done when` foram vistos funcionando, com números iguais à conta manual; os 20 requisitos estão cobertos, e não há ticket inacabado. INV-2, INV-3, INV-4, INV-5, INV-10 e INV-11 são respeitadas no uso normal.

R1 não bloqueia: exige uma aba esquecida no primeiro acesso. Ainda assim, convém corrigi-lo antes de encerrar o épico, porque o mesmo caminho apaga os pesos. R2 pede uma decisão, não necessariamente código.

## Open questions

- Um tópico criado depois deve nascer fechado quando "O assunto todo" já fechou o assunto (R2)?

## Assumptions

- `epic-painel-de-entregas` resolveu para esta pasta; `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Os itens de ação são propostas.
- As três lentes rodaram em subagentes. Reproduzi R1, R2, R3, R4 e R7; R5 e R6 são relato delas.
- Nenhum status mudou, e nenhum outro arquivo foi alterado.
