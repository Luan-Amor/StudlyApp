---
epic: epic-painel-de-entregas
date: 2026-12-24
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Ver o progresso por entregas

> **Segunda revisão, 2026-12-24, no commit `5617066`.** O [ticket 5.3](tickets/bug-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null.md) resolveu R1, conferido na tela com duas abas, R2 (decisão D44, com teste) e R5 (testes). Não achei regressão. R3, R4 e R6 seguem adiados em [deferred-work.md](../../deferred-work.md); R7 e R8, aceitos. Surgiram R9 e R10, adiados, e R11, aceito. O que não traz a marca "segunda revisão" vem da primeira e não foi refeito.

## Epic summary

- **Épico:** [epic-painel-de-entregas.md](epic-painel-de-entregas.md) (épico 5, CAP-7, sem OKR). Nenhum ticket inacabado; os três estão em `built` (construídos, ainda não dados como concluídos).

  | História | Faixa revisada | Commits |
  | --- | --- | --- |
  | 5.1 [Ver a barra do edital em todas as telas](tickets/story-ver-a-barra-do-edital-em-todas-as-telas.md) (risco high) | `315f0b4..91d34ac` | `cb7649f`, `91d34ac` |
  | 5.2 [Abrir o painel de entregas](tickets/story-abrir-o-painel-de-entregas.md) (risco medium) | `91d34ac..fe7d2ab` | `6ff17fd`, `fe7d2ab` |
  | 5.3 [Rascunho de aba antiga e barra sem peso](tickets/bug-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null.md) (correção, risco medium) | `968db20..5617066` | `5617066` |

- **Corte:** o fim da 5.2 é inferido, porque os commits seguintes (`87a88e5` a `937d78d`) são do épico 6. O diff foi lido até `fe7d2ab`; o comportamento foi conferido em `937d78d`.
- **`tickets.py trace`** (segunda revisão): 23 de 23 requisitos cobertos (novos: E05-REQ-21 a 23), seis invariantes ligadas, nenhum OKR declarado, três planos ligados. O resultado traz `clean: false` só porque o plano da 5.3 não lista três documentos de contexto do ticket: esta retrospectiva, DESIGN.md e EXPERIENCE.md.
- **Evidência lida:** épico, as duas histórias, os dois planos, memlog, modelo de dados (partes citadas), D1 do épico 4, retrospectiva do épico 4, código e testes do épico e o que o épico 6 mudou neles.
- **Lido na segunda revisão:** D44 a D48, ticket e plano da 5.3, o código de produção do diff e parte dos testes novos.
- **Evidência ausente ou não lida:** as histórias 5.1 e 5.2 foram feitas antes da execução autônoma, com decisões do usuário; `decisoes-autonomas.md` só existe desde a 5.3. A pesquisa da 5.3 não foi lida. Registros das sessões não foram consultados, por isso não há análise de processo a partir deles. DESIGN.md e EXPERIENCE.md não foram lidos.

## Findings

### Corrigir agora

Nada em aberto.

### Resolvidos no ticket 5.3

- **R1 — A barra podia mostrar "Edital fechado: null%", e a aba antiga apagava os pesos.** Resolvido em `5617066`, por [cadastro.ts:193](../../../../app/server/cadastro.ts) (`recusarRascunho`), [entregas.ts:50](../../../../app/shared/entregas.ts) (`porcentoFechado`) e [App.tsx](../../../../app/web/src/App.tsx) (aviso e `concluirCadastro`), conforme D45 a D48.
  - **Como era:** com o cadastro concluído em outra aba, mudar um nome na aba do primeiro acesso gravava o rascunho antigo, apagava os pesos e levava a barra a "null%".
  - **Conferido na tela, com duas abas:** o aviso aparece, o nome digitado e o foco ficam, o cadastro gravado não muda, e a barra segue em 37%.
  - **Testes:** numa cópia, tirei a recusa, tirei-a só da prova, tirei o nulo e limitei o nulo à soma zero. Um teste falhou em cada caso.
  - **Prevenção:** a conta confiava em "cadastro concluído sempre tem peso", que ninguém garantia no servidor. Agora ele garante, e a conta não depende disso.
- **R2 — Tópico criado depois herda o registro de "O assunto todo"?** Decidido na D44: herda, bom ou ruim. O código já fazia isso, e agora há três testes. No exemplo, a barra vai de 37% a 60% ao criar quatro tópicos. A D44 está marcada "revisar": espera a confirmação do usuário.
- **R5 — Regras certas que podiam quebrar sem teste falhar.** Todas as listadas na primeira revisão ganharam teste. O plano registra a quebra de cada regra, uma por vez, com o teste que falhou. Repeti uma, a do primeiro registro só de leitura: o teste falhou.

### Adiar

- **R3 — Falha ao trocar de semana apaga as entregas já na tela.** [consulta.ts:33](../../../../app/web/src/consulta.ts) e [Entregas.tsx](../../../../app/web/src/Entregas.tsx) (`aoTrocar`). Reproduzido na tela: só esse pedido falha, e blocos, tópicos e acerto somem com ele. "Tentar de novo" recupera, na semana pedida. E05-REQ-16 só fala do painel que não abre.
- **R4 — "Tentar de novo" pelo teclado perde o foco.** [consulta.ts:47](../../../../app/web/src/consulta.ts). Reproduzido: depois do Enter, o foco fica no `body`.
- **R6 — Registro com início no futuro decide o tópico até a data dele chegar.** [entregas.ts:19](../../../../app/server/entregas.ts) (servidor). Só ocorre se o relógio do computador esteve adiantado. Entra nos blocos, mas a semana dele não abre. Reproduzido pela lente de casos de borda, não por mim.
- **R9 — Num edital longo, o aviso de recusa pode ficar fora da vista** (segunda revisão). [App.tsx:658](../../../../app/web/src/App.tsx) (`avisos`). Reproduzido em 375 px, com 14 matérias: ao mudar a última, o aviso aparece mais de 500 px acima da parte visível.
  - **Efeito:** quem não usa leitor de tela pode seguir digitando sem saber que nada é salvo, até rolar a tela ou acionar "Concluir cadastro". O que está gravado não se perde.
  - **Por que adiar:** a D45 escolheu esse lugar, o mesmo de "Não consegui salvar.", que tem o mesmo problema desde o épico 1. A solução deve valer para os dois.
- **R10 — A troca de passo durante "Concluir cadastro" não tem teste** (segunda revisão). O comportamento está certo: ver a tabela da segunda revisão. Os e2e da BUG-26 só cobrem quem fica no passo 3.

### Só observação

- **R11 — Dois textos não batem com o que ocorre** (segunda revisão). Disposição: accept.
  - Com o aviso na tela, o rodapé ainda diz "Tudo o que é válido fica salvo enquanto você preenche." O aviso, em destaque, diz o contrário.
  - A BUG-26 e a D48 dizem "fica no passo 3". Se o usuário trocou de passo durante o envio, a tela fica no passo que ele abriu, com o que digitou. É o melhor resultado, e o plano registra a escolha.
- **R7 — Clique duplo em "Semana anterior" volta duas semanas** quando a resposta chega entre os cliques. Reproduzido com 120 ms. O plano da 5.2 escolheu não travar quem clica rápido. Disposição: accept. A mensagem de `fe7d2ab` ("resiste ao clique duplo") vale só para a ponta.
- **R8 — Uma revisão muda a barra de uma vez.** Com "O assunto todo" pré-escolhido, uma revisão de 10 questões levou a barra de 58% a 25%, e a correção dela a 75%. É o que E05-REQ-02 e a INV-7, decididas pelo usuário, pedem. Disposição: accept.

### Decisões autônomas (segunda revisão)

O código segue D44 a D48, com a ressalva de texto de R11. Nenhuma contraria o usuário, uma invariante ou um non-goal. A D44 aplica E05-REQ-02 como foi aprovado, e a D46 não mexe na conta pelo peso, decidida pelo usuário.

### Visões do conjunto

- **Segunda revisão:** a 5.3 não mudou o banco nem criou rota ou dependência. A recusa é uma função só, usada nas três seções. `App.tsx` passou de 745 para 801 linhas e concentra as esperas da conclusão; a próxima mudança ali deveria separá-las.
- **Conta única:** barra e painel usam as mesmas `registrosNovas` e `topicosFechados`. Não há duplicação.
- **Conta da barra:** as lentes adversarial e de casos de borda compararam a porcentagem com frações exatas em 300 mil editais aleatórios cada, sem diferença. As quebras propositais em INV-2, INV-5, desempate e peso foram pegas pelos testes.
- **Arquitetura:** a conta pura fica em `shared/`, a leitura em `server/`, e a barra fica fora de `App`. Sem dependência nova nem mudança no banco. Conferido pelas importações, sem ferramenta.
- **Tamanho:** nenhum arquivo do épico cresceu demais. `Inicio.tsx` tem hoje 535 linhas (eram 516 no épico 4); `App.tsx`, 745.
- **Efeito do épico 6:** não quebrou critério do épico 5. O caderno também mostra a barra, a revisão entra só pelas questões novas, e a busca do painel foi movida para `consulta.ts` com o mesmo comportamento. INV-7 mudou por decisão do usuário e segue a regra da barra: decide o último bloco.

## Behavior verification

### Segunda revisão

App real, Chrome do sistema via Playwright, bancos temporários e portas livres sorteadas. Servidores encerrados. O rascunho inicial foi gravado pela API, os registros foram direto ao banco, e a resposta de "Concluir cadastro" foi retida depois de gravada. O resto foi pela tela.

| O que fiz | O que vi | Resultado |
| --- | --- | --- |
| R1: aba 2 preenche os pesos e conclui; aba 1 muda um nome e sai do campo | Aviso, nome e foco mantidos; cadastro igual; barra e rota em 37% | Resolvido |
| Com o aviso, trocar de passo e acionar "Concluir cadastro" | Um só aviso nos três passos; foco nele | Atende |
| Tab, Enter em "Ir para a tela inicial"; "Editar cadastro" | Tela inicial sem avisos; nome gravado, sem o digitado | Atende |
| Peso de B apagado no banco | "Não consegui calcular o edital fechado."; a tela inicial funciona | Como a D46 |
| Durante a conclusão, só trocar para o passo 1 | Abre a tela inicial, sem aviso | Atende |
| Durante a conclusão, trocar de passo e mudar nome ou data, com o foco no campo | Aviso com foco, no passo aberto; digitado mantido; cadastro igual | Atende |
| Mudar um limite e trocar de passo, também com o rascunho preso | Espera o rascunho; aviso com foco; o limite continua no passo 3 | Atende |
| Durante a conclusão, excluir uma matéria no passo 1 | Aviso com foco; a matéria continua gravada | Atende |

- **Aparência:** abri as capturas do aviso nos passos 1 a 3 e da barra sem peso, em 1280 e 375 px. Estão legíveis, com o quadro vermelho dos outros avisos, a barra no topo e sem rolagem lateral.
- **Erros:** nenhum erro de página e nenhum pedido externo.
- **Suítes:** segundo quem pediu a revisão, em `5617066`: `npm test` 256 de 256, `typecheck` limpo, e2e 175 de 175. Não as repeti; rodei só os dois arquivos de teste do servidor na cópia, 41 de 41. As telas geradas que usei são iguais às deste commit.

### Primeira revisão

App real, Chrome do sistema via Playwright, `STUDLY_DB` temporário e porta 5977. Servidores encerrados. A maior parte do histórico foi gravada direto no banco: 11 registros em três semanas, 4 matérias. As contas foram refeitas à mão.

| Item de `Done when` | O que vi | Resultado |
| --- | --- | --- |
| Blocos, tópicos e acerto limpo | "8 blocos concluídos", "4 de 7 tópicos fechados", "70% em 113 questões novas" (80 ÷ 113); linhas por matéria e "Itens retirados" (12 de 12) iguais à conta | Atende |
| Horas por semana e dia, com menos destaque | 1 h 55 min de 7 h; 2 h 5 min de 5 h (cadastro concluído na quarta); 2 h 35 min sem previsão. Abaixo das entregas, em texto menor e cinza; o bloco das 23:40 ficou no domingo | Atende |
| Tópico com 70% no último bloco válido fecha | 7 de 10 fecha; 9 de 13 e 9 de 9 não; bloco de 5 novas não reabre; um bloco com 60% reabre | Atende |
| Barra bate com a conta pelo peso | 40 ÷ 65 = 61%; com D excluída, 61% até salvar e 35 ÷ 60 = 58% depois; 45 ÷ 60 = 75% no fim | Atende |
| Barra em todas as telas | Passos 1 a 3, inicial, "Meu ciclo", caderno, "Minhas entregas", "Seu cadastro" e tela de falha, em 1280 e 375 px, sem rolagem lateral | Atende; R1 resolvido depois |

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

Abertos, todos propostos.

1. **Decidir R3, R4, R6 e R9.** Responsável: decisor. Estão em `deferred-work.md`.
2. **Escrever o teste de R10**, na próxima mudança em `concluirCadastro`. Responsável: construtor.
3. **Confirmar a D44**, marcada "revisar". Responsável: usuário.
4. **Processo:** o que uma decisão deixa para outro épico vai para `deferred-work.md` no mesmo commit. Responsável: orquestrador.
5. **Processo:** história de risco high não deve ficar só com a lente quick. Responsável: orquestrador. A 5.3, de risco medium, já passou por quatro lentes.

Feitos desde a primeira revisão: corrigir R1, decidir R2 e escrever os testes de R5 (`1805aa1`, `968db20`, `5617066`); levar R3, R4 e R6 a `deferred-work.md` (`4c8db6a`).

## Decision records

Nenhum proposto. A regra do último bloco e a divisão do peso já estão no épico e em [decisao-tecnologia-e-dados.md](../../decisao-tecnologia-e-dados.md).

## Acceptance verdict

**accepted-with-open-items**, com critérios declarados. Os cinco itens de `Done when` foram vistos funcionando na primeira revisão, com números iguais à conta manual, e a 5.3 não mudou essa conta quando há todos os pesos. Os 23 requisitos estão cobertos, e não há ticket inacabado. INV-2, INV-3, INV-4, INV-5, INV-10 e INV-11 são respeitadas.

R1, que a primeira revisão pedia corrigir antes de encerrar o épico, está resolvido, e R2 está decidido. Nada em aberto pede correção agora. Os itens abertos são R3, R4, R6, R9 e R10: nenhum altera dados gravados, e nenhum impede o uso normal.

## Open questions

- O usuário confirma que o tópico novo herda o registro de "O assunto todo" (D44)?

## Assumptions

- `epic-painel-de-entregas` resolveu para esta pasta; `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Os itens de ação são propostas.
- As três lentes rodaram em subagentes. Reproduzi R1, R2, R3, R4 e R7; R5 e R6 são relato delas.
- Na segunda revisão, apliquei as três lentes eu mesmo, sem subagentes, só ao diff da 5.3, que já tinha passado por quatro lentes na construção. É um alcance menor que o da primeira.
- Na segunda revisão, R3, R4 e R6 a R8 não foram reproduzidos de novo, e das quebras registradas no plano repeti só as citadas em R1 e R5.
- Nenhum status mudou. Além deste arquivo, só `deferred-work.md` recebeu linhas (R9 e R10), a pedido de quem chamou a revisão.
