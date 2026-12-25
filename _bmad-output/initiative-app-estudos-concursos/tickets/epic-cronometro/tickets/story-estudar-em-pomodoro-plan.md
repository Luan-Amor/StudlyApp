---
title: 'Estudar em Pomodoro'
type: feature
ticket: '3'
created: '2026-12-25'
status: built
baseline_revision: '5732db91dd117d10de4dc493c1bf2a570077d1f8'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/tickets/story-estudar-em-pomodoro.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/research-estudar-em-pomodoro/research-estudar-em-pomodoro.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E07-REQ-01, E07-REQ-03, E07-REQ-05, E07-REQ-09, E07-REQ-10, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-31, E07-REQ-32, E07-REQ-33, E07-REQ-34, E07-REQ-35, E07-REQ-36, INV-10

**Problem:** O cronômetro só conta o bloco inteiro de uma vez. Quem estuda em Pomodoro precisa controlar focos e pausas por fora do app.

**Approach:** Terceira opção, "Pomodoro": focos de 25 min e pausas de 5, trocados sozinhos na hora exata e avisados. As pausas vão para a tabela `pausa` que já existe, e o tempo de estudo do bloco não muda. Os textos e detalhes da história valem ao pé da letra.

## Boundaries & Constraints

**Always:**
- INV-10 — Ativo vs. passivo: o app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas). Pausa nunca entra em `registro_bloco`.
- A história e as decisões D69 a D100 vencem a pesquisa e o protótipo dela. A D97 altera a D71 na devolução (pausa só se faltarem 10 min ou mais); a D98 substitui a condição da D88 ("menos de n pausas gravadas").
- Esquema 8, `schema.sql` e `package.json` não mudam. O modo "Com cronômetro" fica igual, inclusive o JSON do estado.
- Pausa que começa em clique, também a de 0 s, nunca começa antes do início do bloco nem do fim da última pausa.
- `GET` nunca grava troca só por causa do relógio: quem grava é a leitura do uso, um clique ou o registro.
- Os testes existentes continuam sem afrouxar. As únicas adaptações permitidas estão em Design Notes, "Testes de hoje que mudam".

**Never:**
- Pausa longa; campo para mudar 25 e 5; estender a pausa ou pausar durante ela; som; pausas em "Minhas entregas".
- Dependência npm nova, service worker, timer novo no servidor, variável de teste no app do usuário.
- Abrir sessão gráfica de teste (gnome-shell aninhado, mutter, `dbus-run-session`) ou mudar configuração do GNOME.
- Abrir `~/.local/share/studlyapp`. Afrouxar, pular ou apagar teste.

## I/O & Edge-Case Matrix

Bloco de 56 min começado às 14:05:00 em Pomodoro, em uso o tempo todo, salvo indicação. As linhas são as da tabela "Verification" da história, que traz os textos por extenso e o método (automático ou e2e) e vale em caso de dúvida; as marcadas com * são riscos da pesquisa ou bordas achadas no planejamento.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-31, 32, 33 | Divisão | 15, 34, 35, 45, 50, 56, 59, 60 min | 15; 34; 25+10; 25+20; 25+25; 25+31; 25+34; 25+25+10; texto certo sob a opção | — |
| E07-REQ-01, 03 | Escolha | Marcar, recarregar, começar | Continua marcada; grava 25 e 5 | Modo desconhecido: 400 |
| E07-REQ-05, 09, 34 | Três momentos | 14:17:30, 14:30:50, 14:35:01 | Os três textos e títulos da história; fim 15:06 nos três | — |
| E07-REQ-31, 34 | 60 min até o fim | — | Pausas 14:30 a 14:35 e 15:00 a 15:05; termina 15:15 com 60 | — |
| E07-REQ-31, 34 | App fechado | 14:28 a 14:32 | Pausa 14:30 a 14:35 | — |
| E07-REQ-34, 36, 29 * | App fechado até depois do fim previsto | 14:28 a 16:00 | Pausa do Pomodoro 14:30 a 14:35 e por inatividade aberta desde 14:35; 25 contados | — |
| E07-REQ-35 | "Voltar ao foco" | 14:32; clique duplo; servidor parado | Pausa 14:30 a 14:32, fim 15:03; uma mudança só | Texto de falha, a pausa segue, foco no botão |
| E07-REQ-34 * | "Pausar" durante a pausa | Pedido atrasado, 14:31 | Nada muda, sem aviso | — |
| E07-REQ-36 | Não voltou | Sem uso 14:30 a 14:50 | Pomodoro até 14:35, inatividade 14:35 a 14:50, fim 15:21 | — |
| E07-REQ-31, 17, 18 | Inatividade no foco | Sem uso 14:20 a 14:27; registrar no fim | Pomodoro 14:37 a 14:42; fim 15:13; 56, `ajustado` 0; "Pausas: 5 min do Pomodoro e 7 min por inatividade." | — |
| E07-REQ-34 | Devolver | Às 14:28; sem uso até 14:35 e devolver 14:36 | Pausa 14:30 a 14:35; 14:36 a 14:41; fim 15:06 nos dois | — |
| E07-REQ-32, 34, 18 | Devolver no limite | Sem uso desde 14:20; 14:51 | Contado 46; pausa 14:51 a 14:56; fim 15:06; "Pausas: 5 min do Pomodoro." | — |
| E07-REQ-32, 34, 18 | Devolver sem pausa | 14:56; 15:03 | "Foco 2 de 2. Faltam 05:00 para terminar.", fim 15:01; terminado. Nos dois, uma `pomodoro` de 0 s no clique e resumo sem "Pausas:" | — |
| E07-REQ-34 | 60 min, uma troca passada | Devolver 14:40 | Pausas 14:40 a 14:45 e 15:00 a 15:05; "Foco 2 de 3. Faltam 15:00 para a pausa."; 15:15 com 60 | — |
| E07-REQ-34, 18 | 60 min, duas trocas passadas | Devolver 14:55; 14:56 | Uma pausa 14:55 a 15:00, "Foco 3 de 3. Faltam 10:00 para terminar.", 15:10; uma só linha de 0 s, "… Faltam 09:00 …", 15:05 | — |
| E07-REQ-32, 34 | Foco único | 30 min, sem uso desde 14:20, devolver 14:33 | Contado 28, fim 14:35, nenhuma `pomodoro` | — |
| E07-REQ-34 | Corrigir, devolver, continuar | Salvar 14:36; "Continuar" 14:40 | Antes: `parado_em` 14:36, nenhuma `pomodoro`, "Cronômetro pausado por você às 14:36. Faltam 25:00."; depois: sua 14:36 a 14:40, Pomodoro 14:40 a 14:45, fim 15:10 | — |
| E07-REQ-34 | O mesmo, perto do fim | Salvar 14:56, "Continuar" 15:00; salvar 15:03 | 0 s só às 15:00, "Foco 2 de 2. Faltam 05:00 para terminar.", 15:05; terminado com 56, sem `pomodoro` | — |
| E07-REQ-34 * | Devolver com o relógio atrasado | Pausa por inatividade fechada em 14:35; relógio volta a 14:34; devolver | A pausa do Pomodoro começa 14:35, nunca antes; vale também para a de 0 s | — |
| E07-REQ-34 * | Relógio 1 h atrasado na pausa, e de volta | — | Contado nunca negativo; volta à mesma pausa, sem criar outra | — |
| E07-REQ-34 * | Na hora ou de uma vez | Usos sorteados, 15 a 60 min | Mesmas pausas; sem sobreposição; contado com pausa por gravar igual ao com ela gravada | — |
| E07-REQ-17, 30 * | Registrar pausa que nenhuma leitura gravou | `gdbus` falha desde 14:29:59; registrar 14:30:10 | `pomodoro` 14:30:00 a 14:30:10; `parado_em` 14:30:10 | — |
| E07-REQ-05, 34 | Região de status | Começar; pausar e continuar; volta sozinha; "Voltar ao foco"; 30 min | "Foco 1 de 2." nos três; "Foco 2 de 2."; "Cronômetro contando." | — |
| E07-REQ-34 | Região depois de devolver | 14:36; 14:56 | "15 min devolvidos." e "Pausa de 5 min."; "36 min devolvidos." e "Foco 2 de 2.". Só a primeira frase é visível; sai na mudança seguinte | — |
| E07-REQ-10 | Notificações com devolução | Devolver 14:36; aviso às 14:36:20; 60 min e 14:40 | Nenhuma no clique, em nenhuma aba; no fim da pausa, "Foco 2 de 2, de 25 min.", também 60 s atrasado; "Foco 2 de 3, de 15 min." | — |
| E07-REQ-10 | Notificações até o fim | Permissão dada; "Voltar ao foco" | Uma por troca e uma no fim, com os textos; nenhuma pelo clique, em nenhuma aba | — |
| E07-REQ-10 * | Relógio da página atrás do servidor | Pausa já gravada, página 2 s antes dela | Nem "Hora da pausa" nem "Fim da pausa" ainda; cada uma sai uma vez, na sua hora | — |
| E07-REQ-34 * | Servidor sem resposta na troca | — | Painel e título trocam na hora; a notificação espera a resposta | — |
| E07-REQ-17, 19 | Pausa cortada | Salvar 14:32, corrigir 14:33, continuar 14:40 | Textos da história; fim 15:11; Pomodoro 14:30 a 14:32 e sua 14:32 a 14:40; `parado_em` 14:32, nunca 14:35 | — |
| E07-REQ-31 | Outro dia, pausado | Pausar 14:20 de 24/12, olhar em 25 | "Cronômetro pausado por você ontem, às 14:20. Faltam 41:00." | — |
| E07-REQ-09 | Outro dia, fim amanhã | "Continuar" 23:45 de 25; olhar 23:50 e 23:56 | "Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã." nos dois | — |
| E07-REQ-18 | Três tipos | 5, 7 e 3 min | "Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas." | — |
| INV-10 | Horas | 56 min registrado no fim | "Minhas entregas" soma 56 | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`, conferidos no código de `5732db9`.

- `shared/cronometro.ts` -- `contado`, `situacao`, `fimDoCronometro`, `proximoMinuto`, `pausaAntesDoFim`, `aplicarLeitura` (`gravar`, `novas`), `proximaLeitura`, `pausaADevolver`, `somarPausas`, textos; tudo puro
- `shared/proximo.ts` -- `PedidoDevolver` serve também para "Voltar ao foco"
- `server/cronometro.ts` -- `achar`, `iniciarCronometro`, `aplicarUso` (tipo fixo no SQL), `pausarCronometro` (já ignora o que não é `contando`), `continuarCronometro`, `devolverPausa`, `pararCronometro` (`parado_em` = maior fim), `maior`
- `server/proximo.ts` -- `ehComecar`, `ehDevolver`, `mudarCronometro`; `server/index.ts` -- `ACOES`, `CLIQUES`
- `server/registro.ts` -- só a chamada de `pararCronometro`, que passa a precisar da duração
- `server/uso.ts` -- sem mudança: usa `proximaLeitura`, e todo clique já entra como leitura
- `web/src/Inicio.tsx` -- `OPCOES`, `devolvida`/`devolveu`, `mudarCronometro`, `noBotao`, região `role="status"`, botão `ID_CRONOMETRO`, `Contagem`
- `web/src/lembrete.ts` -- `acontecimento`, `verInatividade`, `acertar`, `ver`, os dois `useRelogio` do fim do hook; `web/src/api.ts`
- `e2e/uso-simulado.ts`, `e2e/app.ts` (`irPara`, `passo`), `e2e/notificacao.ts` -- reusar sem mudar; `server/uso.test.ts` (`Cena`) e `e2e/inatividade.spec.ts` (auxiliares) -- moldes dos testes novos

## Tasks & Acceptance

**Execution:**
- [x] `shared/cronometro.ts`, `shared/proximo.ts`, `server/cronometro.ts`, `server/proximo.ts`, `server/index.ts`, `server/registro.ts` -- focos, trocas, regras da leitura, dos cliques e do registro, rota `/api/proximo/voltar`, textos -- uma regra só para servidor e tela
- [x] `shared/cronometro.test.ts`, `server/pomodoro.test.ts` (novo) -- linhas automáticas da matriz, com o id do requisito no nome
- [x] `web/src/api.ts`, `web/src/Inicio.tsx`, `web/src/styles.css` se preciso -- opção, linha dos focos, "Voltar ao foco", região de status
- [x] `web/src/lembrete.ts` -- título e notificações das trocas
- [x] `e2e/pomodoro.spec.ts` (novo) -- linhas e2e da matriz
- [x] `server/cronometro.test.ts`, `e2e/cronometro.spec.ts` -- só as três adaptações de Design Notes
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md`, seção "Cronômetro do bloco" -- o texto exato da D97 copiado da história na lista; tirar das linhas de `modo` e `tipo` o trecho que diz que `pomodoro` é recusado ou não gravado; e, na lista, a regra dos focos, da troca (inclusive "Contado" e "Leituras") e de "Voltar ao foco"

**Acceptance Criteria:**
- E07-REQ-34: ENQUANTO nenhuma página estiver aberta, o servidor deve gravar cada troca com a hora exata dela.
- E07-REQ-34: QUANDO a troca chegar, a tela deve mudar na hora, sem esperar a resposta do servidor nem a busca de 10 s.
- E07-REQ-34: QUANDO o botão mudar entre "Pausar" e "Voltar ao foco", o foco do teclado deve continuar nele.
- E07-REQ-24, 34: ENQUANTO durar uma pausa do Pomodoro já gravada, o servidor não deve ler o uso do computador.
- E07-REQ-35: ENQUANTO "Voltar ao foco" estiver em envio, o app deve desabilitar os botões e ignorar o segundo clique.
- E07-REQ-10: QUANDO a pausa do Pomodoro terminar, por qualquer caminho, o app deve fechar a notificação "Hora da pausa".

## Implementation Notes

- 2026-12-25: regras em `shared/cronometro.ts` (`comPausasDaHora`, `pausaDoClique`, `pausasAoParar`, `proximaMudanca`, `avisoPomodoro`); a quinta situação chama-se `descanso`. Servidor, tela e avisos escritos; linhas automáticas em `shared/cronometro.test.ts` e `server/pomodoro.test.ts`; e2e em `e2e/pomodoro.spec.ts` (14 passaram); texto de `decisao-tecnologia-e-dados.md` feito. Verificação completa: typecheck limpo; `npm test` 451 de 451; e2e 107 + 81 + 71 = 259 de 259.
- O teste sorteado compara ler em todas as horas com ler só a primeira vez em cada ausência e, depois, na volta: sem essa primeira, o último uso é outro, e as pausas também.
- "Hora da pausa" fecha pelo relógio no fim da pausa, mesmo sem resposta do servidor. As outras notificações continuam como na D95.
- A busca na hora da troca sai de `ver`, e não de um segundo `useRelogio`: com dois prazos no mesmo instante, o primeiro podia cancelar o outro.

## Plan Change Log

## Review Triage Log

### 2026-12-25 — Review pass
- verdicts: 32 findings — high 0, medium 2, low 18, false 12, maybe-false 0
- findings:
  - Blind Hunter
  - `[low]` `[patch]` pausa de clique com o contado exato de uma troca é dada como automática, e outra aba avisa "Hora da pausa" — ocorre em 60 min devolvido às 14:55 (50 min contados). Corrigido em `avisoPomodoro`: não é automática se a pausa anterior termina no segundo em que esta começa. Teste novo.
  - `[low]` `[reject]` ao acordar da suspensão, a tela mostra a pausa do Pomodoro até a resposta do servidor trazer a inatividade — transição de instantes, só em suspensão que cruza uma troca; o servidor grava certo. Evitar pediria outro estado na tela.
  - `[low]` `[reject]` o botão muda de "Pausar" para "Voltar ao foco" sob o cursor — a troca sozinha e o botão são da história; o clique errado custa uma pausa, e a guarda sugerida acrescenta uma regra que a história não pede.
  - `[false]` `[reject]` "Pausar" que chega depois da troca some sem aviso — é o que a D84 manda para pedido atrasado, e a tela mostra a pausa em curso.
  - `[false]` `[reject]` "Eu estava estudando" some quando começa a pausa seguinte — é a D71: "Some quando começa outra pausa".
  - `[low]` `[reject]` `devolverPausa` e `pausarCronometro` dependem de o clique já ter posto o banco em dia — verdade, e `CLIQUES` o garante para todas as rotas; não há outro chamador.
  - `[low]` `[reject]` `pausa: 0` poderia encerrar a pausa seguinte — exige uma aba sem nenhuma resposta do servidor de uma pausa até a outra, em bloco de 60 min.
  - `[low]` `[reject]` `/devolver` aceita 0 sem efeito — só um cliente que não existe o enviaria; não muda nada no banco.
  - `[low]` `[patch]` "Voltar ao foco" no segundo em que a pausa começou está documentado e não testado — teste novo em `pomodoro.test.ts`; o código já estava certo.
  - `[low]` `[reject]` desfazer, excluir a matéria e parcial sem teste próprio em Pomodoro — não distinguem o tipo da pausa nem o modo, e já têm testes; registrar durante a pausa tem teste pela rota.
  - `[low]` `[reject]` a divisão dos focos pode não ser lida ao marcar a opção — a linha fica no grupo e ligada à opção; a história não pede anúncio.
  - `[low]` `[reject]` "O foco volta às 14:42" sem os segundos — a história manda mostrar só a hora, e todo o app corta os segundos.
  - `[low]` `[reject]` espera fixa de 250 ms nos testes de "nenhuma notificação" — é o padrão dos e2e anteriores, e a regra tem também teste direto em `avisoPomodoro`.
  - `[low]` `[reject]` nome `contado` em `registro.ts` e ramo do modo simples em `proximoMinuto` — sem efeito; o ramo mantém o modo simples igual ao de antes.
  - Edge Case Hunter
  - `[false]` `[reject]` devolver no instante da troca não devolve e não avisa — D71 (o botão some quando começa outra pausa) e D84 (pedido superado só devolve o estado).
  - `[low]` `[patch]` pausa de clique no contado exato — o mesmo do primeiro achado, com a mesma correção.
  - `[low]` `[reject]` pausa durante o fim do horário de verão teria fim antes do começo — o Brasil não tem horário de verão, e o app inteiro grava hora local.
  - Verification Gap
  - `[medium]` `[patch]` nada provava a leitura na hora da troca fora da grade de 30 s — asserção nova sobre `proximaLeitura`; falha sem `limites.push(troca)`.
  - `[low]` `[patch]` nada provava que "Eu estava estudando" some em troca ainda não gravada — asserção nova; falha com `c.pausas.at(-1)`.
  - `[medium]` `[patch]` nada provava que as contas usam as durações gravadas — teste novo com 20 e 7 min; falha com cada constante.
  - `[low]` `[patch]` pausa de clique no contado exato — o mesmo do primeiro achado, com a mesma correção.
  - Intent Alignment
  - `[false]` `[reject]` textos de 60 min, de corrigir e de outro dia conferidos pela função, não na página — a história marca essas linhas "Teste automático", e a página usa as mesmas funções.
  - `[false]` `[reject]` frase dos três tipos e ausência de "Pausas:" conferidas no texto — mesma razão.
  - `[false]` `[reject]` texto de três focos sob a opção só pela função — mesma razão.
  - `[false]` `[reject]` notificação simulada, e os casos de 14:36:20 e de 60 min só na função — mesma razão; o caminho até a notificação tem e2e.
  - `[false]` `[reject]` "servidor parado" testado com o pedido abortado — para a tela é o mesmo: pedido sem resposta.
  - `[low]` `[reject]` uso, relógio e suspensão reais não exercitados — não verificável aqui; está nos riscos.
  - `[low]` `[reject]` nenhum teste diz que "15 min devolvidos." não aparece em outra aba — o texto é estado local da tela que clicou, e nada o envia.
  - `[false]` `[reject]` no empate entre 5 min sem uso e a troca vale a inatividade — é a regra que já vale no fim do bloco, e está no plano.
  - `[false]` `[reject]` `pausa: 0` em "Voltar ao foco" — detalhe do pedido, no plano.
  - `[false]` `[reject]` "Hora da pausa" fecha no fim da pausa sem resposta do servidor — critério do plano; o aviso deixou de valer.
  - `[false]` `[reject]` documentação além do texto da D97 — o plano pede.

## Design Notes

**Focos.** Constantes 25, 5 e 10. `trocas` = segundos contados ao fim de cada foco que tem pausa depois, a partir de `foco_min` gravado: vazio com um foco só e no modo simples. `focoMin` e `pausaMin` só existem no `Cronometro` em Pomodoro.

**Qual troca falta (D98), em uma função só.** Contado no começo da última pausa `pomodoro` = começo dela − início − pausas anteriores não devolvidas, sem o teto da duração. Faltam as trocas maiores que ele; sem pausa, todas. Próxima troca = início + troca + pausas não devolvidas. Pausado ou parado: nenhuma.

**Pausas por gravar.** As contas supõem gravadas, com id 0, as pausas do Pomodoro cuja hora já chegou. Assim tela e servidor dão o mesmo resultado antes e depois de gravar. Com pausa aberta ou `parado_em`, nada se supõe. Quinta situação, "na pausa do Pomodoro": pausa `pomodoro` com começo ≤ agora < fim. Fim previsto = início + duração + pausas não devolvidas + `pausa_min` × trocas que faltam.

**Leitura do uso.** Do sinal anterior ao novo, e do último sinal à hora da leitura, percorrer os fatos na ordem: se 5 min sem uso se completam até a próxima troca (ou o fim, se não há), pausa por inatividade; senão, se a troca já chegou, grava a pausa do Pomodoro e segue. Empate de 5 min com a troca: inatividade.

**Próxima leitura.** A hora da troca entra nos limites. Em pausa do Pomodoro gravada (id > 0), é o fim dela. "Terminado de vez" só quando não resta troca por gravar: com o app fechado às 14:28 e reaberto às 16:00, a conta parece terminada, a troca das 14:30 vem antes dos 5 min, e sem essa condição nada seria lido (o protótipo erra aqui).

**Cliques.** "Continuar" e devolver, depois de mudar o banco e na mesma transação, relêem o cronômetro. Se não está parado nem pausado e o contado passou de uma troca que falta: grava uma `pomodoro` a partir de `instante` = maior entre agora, o início e o fim da última pausa, com `pausa_min` se faltarem 10 min ou mais, ou 0 s. Contado e "faltam" medidos em `instante`. Uma linha vale por todas as trocas passadas.
- "Voltar ao foco" (`/api/proximo/voltar`, em `CLIQUES`): encurta a pausa em curso se o id confere; 0 = "a em curso", porque a tela pode ainda não ter o id. Fora disso, só devolve o estado.

**Registrar.** Antes de calcular `parado_em`, e só se ele está nulo: grava as pausas por gravar e corta em agora a do Pomodoro em curso (nunca antes do começo dela).

**Tela.** "N min devolvidos." vale enquanto não mudarem a situação nem o id da última pausa, contando as por gravar: a devolução pode ter criado outra. `Contagem` redesenha a cada segundo também na pausa.

**Avisos.** A hora da próxima mudança acorda `ver` (título); a da próxima troca antes do fim pode ser o `instante` do `useRelogio` que já busca a cada 10 s. O fim continua com `conferirFim`.
- `acontecimento` olha a última pausa do estado do servidor. Se é `pomodoro`, sem `parado_em` e não terminado: em curso → começo; agora ≥ fim dela → fim; antes do começo → nada.
- Automática ou de clique sai do estado, sem mensagem nova entre abas: "Hora da pausa" só se o contado no começo dela é exatamente o de uma troca; "Fim da pausa" só se durou `pausa_min` inteiros.
- "Fim da pausa": o que falta do foco na hora do fim da pausa, minutos para cima (D99).

**Repetir ou reunir.** Um só jeito de inserir pausa em `server/cronometro.ts` (o SQL já se repete três vezes), porque o tipo passa a variar.

**Testes de hoje que mudam, e por que a proteção continua:**
- `server/cronometro.test.ts`, "modo pomodoro ou desconhecido é recusado": sai só `'pomodoro'` da lista e do nome; `'outro'`, `''`, nulo, `true` e 1 continuam recusados, com as mesmas asserções.
- `server/cronometro.test.ts`, "pelas rotas…: 400 em modo desconhecido": o valor enviado passa de `'pomodoro'` a um desconhecido; o 400 e o resto ficam.
- `e2e/cronometro.spec.ts`, primeiro teste: 3 opções; `'pomodoro'` sai da lista de valores inválidos, `'x'` e `''` ficam. O e2e novo prova que `'pomodoro'` guardado vale.

## Verification

**Commands** (em `app/`; no máximo três partes de e2e ao mesmo tempo, sem outra suíte pesada junto; falha só em paralelo: rodar de novo sozinha e relatar):
- `npm run typecheck` -- expected: sem erros
- `npm test` -- expected: 0 falhas, 0 pulados; o teste sorteado novo em até uns 6 s
- `npx vite build` e, depois, `npx playwright test --shard=1/3`, `2/3` e `3/3` ao mesmo tempo, cada uma com `--output` próprio fora do projeto, com `wait` (prazo de 600000 ms) -- expected: 0 falhas, 0 pulados; equivale a `npm run test:e2e`

**Manual checks:**
- `git diff` de `server/db/schema.sql`, `package.json` e `e2e/uso-simulado.ts` vazio. Texto da D97 idêntico ao da história.
- Não verificável aqui, só relatar: notificação real do GNOME, redução real de timers do Chrome, leitor de tela, suspensão real.

## Auto Run Result

Status: built

**O que mudou:** a opção "Pomodoro" alterna sozinha focos de 25 min e pausas de 5, na hora exata, também com a página ou o app fechados, e avisa a cada troca. "Voltar ao foco" encurta a pausa. As pausas ficam gravadas à parte, e o tempo de estudo do bloco não muda.

**Arquivos (em `app/`, salvo indicação):**
- `shared/cronometro.ts`, `shared/proximo.ts` -- focos, trocas, regra das leituras, dos cliques e do registro, textos e avisos
- `server/cronometro.ts`, `server/proximo.ts`, `server/index.ts`, `server/registro.ts` -- modo `pomodoro`, rota `/api/proximo/voltar`, pausa ou linha de 0 s no clique, pausa cortada ao registrar
- `web/src/Inicio.tsx`, `web/src/api.ts`, `web/src/lembrete.ts` -- opção com a divisão dos focos, botão, região de status, título e notificações
- `server/pomodoro.test.ts`, `e2e/pomodoro.spec.ts` (novos), `shared/cronometro.test.ts` -- testes da matriz
- `server/cronometro.test.ts`, `e2e/cronometro.spec.ts` -- só as três adaptações de Design Notes
- `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- texto da D97, linhas de `modo` e `tipo`, focos e trocas

**Revisão (thorough, 4 lentes, 32 achados):** 7 achados `patch`, em 5 correções: uma no código (pausa de clique tratada como automática em outra aba) e quatro testes que faltavam; 0 adiados; 25 rejeitados (13 baixos e 12 falsos), cada um com o motivo em "Review Triage Log".

**Revisão de acompanhamento:** `false`. Corrigidos: 0 altos, 2 médios, 3 baixos. Os dois médios são só testes, e cada um falhou sem a proteção correspondente; não há risco específico por verificar neles.

**Verificação, na árvore final:**
- `npm run typecheck`: sem erros
- `npm test`: 456 de 456, 0 pulados
- `npx vite build` e e2e em três partes simultâneas: 259 de 259 (107, 81 e 71), 0 falhas, 0 pulados
- `schema.sql`, `package.json`, `server/uso.ts` e `e2e/uso-simulado.ts` sem mudança; texto da D97 idêntico ao da história
- Tabela de casos: todas as linhas têm teste que rodou e passou

**Riscos restantes:**
- Não verificável aqui: notificação real do GNOME, redução real de timers do Chrome, leitor de tela, suspensão real.
- Se uma leitura do uso já estiver em curso no segundo da troca, a notificação pode esperar a busca seguinte, de até 10 s. Painel, título e hora gravada não mudam.
- Se a troca só for descoberta na resposta a um clique do cronômetro, "Hora da pausa" não sai naquela aba; a tela já mostra a pausa.
- Ao acordar de uma suspensão que cruza a troca, a tela pode mostrar a pausa do Pomodoro por instantes, até o servidor responder com a pausa por inatividade.
