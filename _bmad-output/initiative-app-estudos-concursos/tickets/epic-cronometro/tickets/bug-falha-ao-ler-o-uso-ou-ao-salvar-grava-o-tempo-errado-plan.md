---
title: 'Falha ao ler o uso ou ao salvar grava o tempo errado'
type: bugfix
ticket: '4'
created: '2026-12-25'
status: in-progress
baseline_revision: '02fc9187e4b478ec8fd129c427bd991e15d9c054'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/tickets/bug-falha-ao-ler-o-uso-ou-ao-salvar-grava-o-tempo-errado.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E07-REQ-07, E07-REQ-10, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-34, INV-10

**Problem:** Depois de uma falha, o app grava ou avisa errado: leitura do uso que falha faz a ausência contar como estudo (R1); o campo de tempo fica preso no envio que falhou (R2); um clique que falha cala "Cronômetro de volta" (R3). Cinco regras certas não têm teste (R5, R7), e um e2e do Pomodoro é instável.

**Approach:** Aplicar D101, D102 e D103 no menor número de pontos, acrescentar os testes que faltam e consertar o teste instável na causa. O ticket, com BUG-01 a BUG-38 e a tabela "Verification", é a fonte dos critérios; este plano diz onde e como.

## Boundaries & Constraints

**Always:**
- INV-10 — Ativo vs. passivo: o app registra tempo ativo separado do passivo; os dois registros da sessão levam o mesmo `ajustado`.
- Só mudam de expectativa e de nome os dois testes de "Testes que mudam por decisão" do ticket. Nenhum outro é afrouxado, pulado ou apagado.
- Continuam iguais: esquema 8, bloco sem cronômetro, contas de pausa, foco e fim, horas das leituras (D96). Fechar o app abandona a leitura, sem repetir nem gravar.
- Nenhum texto, estado ou botão novo na tela.

**Never:**
- R6 (D104) e zerar a contagem de falhas por bloco.
- Dependência nova; editar `.claude/`, `_bmad/`, tickets ou decisões; `git push`; sessão gráfica de teste ou configuração do GNOME; tocar em `~/.local/share/studlyapp`.
- Espera por tempo fixo, repetição automática ou conferência a menos para "estabilizar" o teste do Pomodoro.

## I/O & Edge-Case Matrix

Bloco de 56 min às 14:05:00, em uso até 14:20, salvo indicação. "inat" = pausa por inatividade.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| BUG-04, 07 | Reabrir com falha | fechado 14:20, aberto 16:00, leitura falha | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00."; "Pausado · Studly"; inat 14:20 aberta; sem texto de detecção | auto e e2e |
| BUG-09 | Registrar ali | idem | 15 min, `ajustado` 0; inat 14:20–16:00 | — |
| BUG-04, 06 | Detecção volta 16:00:30 | "Continuar" 16:01 | inat 14:20–16:01; fim 16:42 com 56 | — |
| BUG-10, 11 | Página aberta desde antes, com permissão | idem | 16:00 só "Cronômetro pausado"; 16:42 "Cronômetro terminado" uma vez | e2e |
| BUG-06 a 08 | Detecção nunca volta | aberto 16:00 | 16:00:30 sem texto; 16:01 com texto e pausado; "Continuar" conta até 16:42 com 56 | — |
| BUG-04, 06 | Uma falha | aberto 14:40 falha; 14:40:30 com uso | inat 14:20–14:40:30; fim 15:21 | — |
| BUG-06 | Sem detecção sempre | fechado 14:20–14:40; "Continuar" 14:42 | pausado desde 14:20; fim 15:23 com 56 | teste que muda |
| BUG-06 | Cai durante a pausa | uso até 14:10; cai 14:19; volta 14:27 com uso | aberta com o texto; depois inat 14:10–14:27, sem texto, fim 15:18 | — |
| BUG-06 | Idem, sem voltar | — | pausado até "Continuar" | — |
| BUG-01, 02 | Só a 1ª tentativa das 14:24:59 falha | sem uso 14:20:00–14:24:45 | duas tentativas; nenhuma pausa; 25 min às 14:30 | não conta falha |
| BUG-05, 08 | Menos de 5 min | fechado 14:20–14:24; tudo falha | nenhuma pausa; `sinal_em` 14:20:00 nas duas primeiras; fim 15:01 com 56 | — |
| BUG-01, 03 | Tudo falha desde 14:20:30 | app aberto | 2 tentativas nas 3 primeiras leituras, depois 1; após uma certa, 2 | — |
| BUG-04, 08 | Suspenso com mais de 3 falhas | 14:20–14:40 | inat 14:20 aberta | — |
| BUG-04 | Pomodoro | fechado 14:28, aberto 16:00, falha | `pomodoro` 14:30–14:35; inat 14:35 aberta; "Faltam 31:00."; 25 min | — |
| BUG-12 | Começado na 7.1 | `sinal_em` = início; falhas desde 14:50 | nenhuma pausa; 46 às 14:51 | — |
| BUG-13 | Devolver depois da falha | sem uso 14:20–14:40; falha 14:50 com 25 | campo 45; grava 45, 0 | e2e |
| BUG-14, 20 | Contado menor | servidor fora 14:20–14:50, sem uso; falha com 45 | campo 15; grava 15, 0; "Pausas: 30 min por inatividade." | e2e |
| BUG-20 | Idem, antes de a tela se atualizar | campo 45 | grava 15, 0; mesmo resumo, sem aviso | auto e e2e |
| BUG-15 | "Voltar" | falha 14:25 com 20; estudar até 15:01 | campo 56; grava 56, 0 | e2e |
| BUG-22 | Resposta perdida | gravado 14:25 com 20; "Voltar"; salvar 14:27 | resumo com 20; uma sessão, 0; sem "Vale o primeiro registro." | auto e e2e |
| BUG-23, 21 | Repetido e diferente | 15 feitas; ou 21 min com `tempoContado` falso | "jaRegistrado"; banco igual | auto |
| BUG-16, 18 | Solto de vez | BUG-14; "Continuar" 14:51; falha 14:55 com 19; salvar 14:58 | 19 e 19; grava 19, 0 | e2e |
| BUG-17 | Não solta | falha 14:41 com 36; recarregar, pausar, continuar | 36, 0 | e2e existente; completar se faltar passo |
| BUG-19 | Digitado | 30; falha; "Voltar"; salvar 14:45 | 30, 1 | e2e |
| BUG-19 | Corrigido | 36 às 14:41; corrigir; "Voltar"; abrir 14:45 | 36, pausado; 36, 0 | e2e |
| BUG-20 | Pedido direto com 37 | 14:41:59, `tempoContado` | 36, 0 | teste que muda |
| BUG-20, INV-10 | Idem, 19 de leitura | — | 12 passivo e 24 ativo, ambos 0 | auto |
| BUG-21 | `tempoContado` falso ou ausente | 14:41:59 com 36 | 36, 1 | existente |
| BUG-24 | Clique falha sem chegar | 2 abas; 14:26; uso 14:27; os dois botões | inat 14:20–14:27, não devolvida; nas duas "Cronômetro pausado" fecha e sai "Cronômetro de volta" uma vez | e2e |
| BUG-25 | Resposta perdida, os dois botões | atendido 14:26 | inat 14:20–14:26, devolvida só no 2º; nenhuma "de volta" | e2e |
| BUG-26 | Clique dá certo | 2 abas | nenhuma "de volta" | e2e existente |
| BUG-27 | Parcial recomeçado | pausa sua 14:10–14:12; registrar 14:18 com 5 feitas; recomeçar 14:20; registrar 14:35 | 2º sem pausas; 11 e 15, 0; pausa só no 1º | auto |
| BUG-28 | 60 min Pomodoro, pausa sua 14:10–14:40 | — | `pomodoro` 15:00–15:05 e 15:30–15:35; fim 15:45 com 60 | auto |
| BUG-29 | 60 min Pomodoro às 15:00 | — | "Hora da pausa", "5 min de pausa. O foco volta às 15:05." | auto |
| BUG-30 | "Pausar" 14:20, "Continuar" 14:30, sem mais pedidos | — | o servidor lê às 14:30, sozinho | auto |
| BUG-31 | Três falhas; "Pausar"; "Continuar" | — | as duas respostas com `semDeteccao` | auto |
| BUG-32 | Falhas 14:20:30 e 14:21:00; registrar; outro bloco 14:40 falhando | — | texto aparece; nenhuma pausa; contando às 14:50 | auto |

</intent-contract>

## Code Map

Caminhos a partir de `app/`, conferidos em `02fc918`.

- `server/uso.ts` -- `fazerLeitura`: hoje uma tentativa; nada nas duas primeiras falhas; na 3ª, `primeiraFalha` e `em` valem como sinal. `aplicar` relê o bloco na própria transação
- `server/cronometro.ts` -- `aplicarUso` grava o que `aplicarLeitura` devolve (`MudancaDeUso`)
- `shared/cronometro.ts` -- `aplicarLeitura`, `semUsoDesde`, `usoNuncaLido`, `naoMede`, `aberta`, `contado`, `minutosContados`; `proximaLeitura` não muda
- `server/registro.ts` -- `igual` (compara `tempo`), `registrar` (`aceito`)
- `web/src/Registro.tsx` -- `Rascunho` (sessionStorage), `TempoContado`, `segue`, `contouMais`, `salvar`
- `web/src/Inicio.tsx` -- `contadoDe`, `aoVoltar` no `<Registro>`, `abrirRegistro`, `avisarClique`, `mudarCronometro`, `devolver`
- `web/src/lembrete.ts` -- `Clique`, `Mensagem`, `clicar`, `foiClique`, `terminouNoClique`, `verPausa`, `receber`
- `e2e/uso-simulado.ts` (`falha`, `leituras` = cada tentativa), `e2e/app.ts` (`fecharAte` troca de porta), `e2e/servidor.ts` (`subir`)
- Moldes: `Cena` em `server/uso.test.ts` e `server/pomodoro.test.ts`; auxiliares de `e2e/inatividade.spec.ts` e `e2e/cronometro.spec.ts`

## Tasks & Acceptance

**Execution:**
- [ ] `shared/cronometro.ts`, `server/cronometro.ts`, `server/uso.ts` -- repetir a leitura e aplicar a falha (Design Notes, R1)
- [ ] `server/registro.ts` -- gravar o menor; não comparar o tempo no pedido repetido (R2, servidor)
- [ ] `shared/cronometro.ts`, `web/src/Registro.tsx`, `web/src/Inicio.tsx` -- soltar o campo (R2, tela)
- [ ] `web/src/lembrete.ts`, `web/src/Inicio.tsx` -- hora da falha do clique, em todas as abas (R3)
- [ ] `e2e/uso-simulado.ts`, `e2e/app.ts`, `e2e/servidor.ts` -- o mínimo para falhar só a primeira tentativa e reabrir na mesma porta, sem mudar o que os testes atuais recebem
- [ ] `server/uso.test.ts`, `server/pomodoro.test.ts`, `server/cronometro.test.ts`, `shared/cronometro.test.ts`, `e2e/inatividade.spec.ts`, `e2e/cronometro.spec.ts` -- cada linha da matriz, com o id BUG no nome; adaptar só os dois testes nomeados
- [ ] `e2e/pomodoro.spec.ts` -- teste instável (Design Notes)
- [ ] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- os quatro trechos de "Documento de arquitetura" do ticket, com o texto exato dele
- [ ] Comentários do código que descrevem a regra antiga (D69, D83, `fixo`) -- atualizar

**Acceptance Criteria:**
- BUG-33: O teste "servidor sem resposta nas trocas" deve passar 40 vezes seguidas com o computador sob carga e, com atraso de rede de 50, 150 e 300 ms no navegador, pelo menos 5 vezes em cada.
- BUG-34: O teste deve manter as conferências de hoje, na mesma ordem e com os mesmos horários.
- BUG-36: QUANDO os testes novos rodarem no código de `02fc918`, os de BUG-01, 04, 06, 09 a 11, 13 a 15, 20, 22 e 24 devem falhar; registrar quais em Implementation Notes.
- BUG-27 a BUG-31: QUANDO a regra de cada um for quebrada, uma por vez, pelo menos um teste deve falhar; registrar a quebra e o teste.
- BUG-38: `git diff` dos testes não deve remover nem mudar expectativa fora dos dois nomeados.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

**R1.** Uma leitura = até duas tentativas enquanto `falhas < FALHAS`, uma depois. `fim.signal.throwIfAborted()` depois de cada tentativa, antes de repetir. O sinal da tentativa que deu certo se mede da hora em que ela começou: a primeira pode ter gasto 2 s. `ultima` continua sendo o começo da leitura.

A falha vira uma função pura em `shared/cronometro.ts`, ao lado de `aplicarLeitura`:

```ts
aplicarFalha(c, b, sinalEm, em, semDeteccao): MudancaDeUso | null
// não mede, ou pausa aberta: nulo (nunca termina pausa)
// usoNuncaLido não tem ponto de medida (D93); senão, 5 min desde semUsoDesde: aplicarLeitura com o sinal já conhecido
// abriu inatividade, ou !semDeteccao: devolve isso (nulo com menos de 5 min)
// senão, a hora da leitura vale como uso: aplicarLeitura(c, b, sinalEm, em, em)
```

Com menos de 5 min, as duas primeiras falhas não gravam nada, nem a troca do Pomodoro. `primeiraFalha` sai: entre ela e a terceira, ou há 5 min desde o último uso, e vale o BUG-04, ou não há, e o resultado é o mesmo. `server/cronometro.ts` grava as duas mudanças pelo mesmo caminho.

**R2, servidor.** Com cronômetro e `tempoContado === true`: minutos = menor entre enviado e `minutosContados`, `ajustado` 0. Em `igual`, o tempo não se compara se `!s.ajustado && p.tempoContado === true`.

**R2, tela.** Sem efeito que mude estado: soltar sai do que está guardado, e por isso vale também depois de recarregar ou de passar por outra tela. No envio que fixa (`envio`), o rascunho guarda a hora dele e quantas pausas estavam devolvidas; repetir com o campo ainda fixo mantém os do primeiro. Está solto se o número de devolvidas mudou, se o contado de agora é menor que o campo, ou se o contado **naquela hora**, com as pausas conhecidas hoje, é menor que o campo. A última conta é o que o torna "de vez" (BUG-16): a pausa descoberta fica no banco, mesmo quando o contado volta a passar do campo. Contado numa hora passada = as contas de hoje, só com as pausas começadas antes dela e sem `paradoEm` posterior. Função pura em `shared/`, com teste. "Voltar" com `fixo` `envio` põe `tempo` nulo e tira `fixo`; digitado, `correcao` e bloco sem cronômetro ficam como estão.

**R3.** O clique que falhou guarda a hora da falha. `foiClique` vale se o pedido não falhou ou se a pausa terminou até essa hora (o fim está em segundos: comparar no mesmo formato, com igualdade a favor do clique). A mesma hora vai às outras abas pelo canal. Uma falha só altera o clique a que pertence: outra aba pode ter clicado depois. Marcar a falha antes de `lembrete.enviando(false)`, que dispara a busca adiada, e mesmo que o usuário já tenha saído da tela.

**Teste instável.** Causa: chegar às 14:29 em passos cria cerca de 140 buscas em fila; as que o corte não alcança são respondidas com o servidor já nas 14:30. Esperar a fila esvaziar não basta com 250 ms ou mais. Então não criar a fila: ir às 14:29 em um salto (sem `passo`), e cortar o servidor, nas duas vezes, só depois de não haver busca em curso, contadas dentro da página (o evento de pedido do Playwright pode chegar depois). Os horários e conferências do teste ficam. Atraso para a prova: `Network.emulateNetworkConditions` por CDP, em cópia temporária fora do projeto ou desfeita depois.

**Consertos separados.** Nada a reunir: cada regra tem um ponto só.

## Verification

**Commands** (em `app/`; no máximo três partes de e2e ao mesmo tempo, sem outra suíte pesada junto; falha só em paralelo: rodar de novo sozinha e relatar):
- `npm run typecheck` -- expected: sem erros
- `npm test` -- expected: 0 falhas, 0 pulados
- `npx vite build` e, depois, `npx playwright test --shard=1/3`, `2/3` e `3/3` ao mesmo tempo, cada uma com `--output` próprio fora do projeto, com `wait` (prazo de 600000 ms) -- expected: 0 falhas, 0 pulados; equivale a `npm run test:e2e`

**Manual checks:**
- `git diff` de `server/db/schema.sql` e `package.json` vazio; quatro trechos da arquitetura idênticos aos do ticket.
