---
title: 'Falha ao ler o uso ou ao salvar grava o tempo errado'
type: bugfix
ticket: '4'
created: '2026-12-25'
status: built
baseline_revision: '02fc9187e4b478ec8fd129c427bd991e15d9c054'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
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
- [x] `shared/cronometro.ts`, `server/cronometro.ts`, `server/uso.ts` -- repetir a leitura e aplicar a falha (Design Notes, R1)
- [x] `server/registro.ts` -- gravar o menor; não comparar o tempo no pedido repetido (R2, servidor)
- [x] `shared/cronometro.ts`, `web/src/Registro.tsx`, `web/src/Inicio.tsx` -- soltar o campo (R2, tela)
- [x] `web/src/lembrete.ts`, `web/src/Inicio.tsx` -- hora da falha do clique, em todas as abas (R3)
- [x] `e2e/uso-simulado.ts`, `e2e/app.ts`, `e2e/servidor.ts` -- o mínimo para falhar só a primeira tentativa e reabrir na mesma porta, sem mudar o que os testes atuais recebem
- [x] `server/uso.test.ts`, `server/pomodoro.test.ts`, `server/cronometro.test.ts`, `shared/cronometro.test.ts`, `e2e/inatividade.spec.ts`, `e2e/cronometro.spec.ts` -- cada linha da matriz, com o id BUG no nome; adaptar só os dois testes nomeados
- [x] `e2e/pomodoro.spec.ts` -- teste instável (Design Notes)
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- os quatro trechos de "Documento de arquitetura" do ticket, com o texto exato dele
- [x] Comentários do código que descrevem a regra antiga (D69, D83, `fixo`) -- atualizar

**Acceptance Criteria:**
- BUG-33: O teste "servidor sem resposta nas trocas" deve passar 40 vezes seguidas com o computador sob carga e, com atraso de rede de 50, 150 e 300 ms no navegador, pelo menos 5 vezes em cada.
- BUG-34: O teste deve manter as conferências de hoje, na mesma ordem e com os mesmos horários.
- BUG-36: QUANDO os testes novos rodarem no código de `02fc918`, os de BUG-01, 04, 06, 09 a 11, 13 a 15, 20, 22 e 24 devem falhar; registrar quais em Implementation Notes.
- BUG-27 a BUG-31: QUANDO a regra de cada um for quebrada, uma por vez, pelo menos um teste deve falhar; registrar a quebra e o teste.
- BUG-38: `git diff` dos testes não deve remover nem mudar expectativa fora dos dois nomeados.

## Implementation Notes

- R1, R2 e R3 no código, com o documento de arquitetura e os comentários. `npm test` com os testes antigos: 454 de 456; só falharam os dois que mudam por decisão.
- R1: `aplicarFalha` em `shared/cronometro.ts`; a hora da falha é a da última tentativa (mudou na revisão). R2: `minutosNaHora` em `shared/`, `soltarEnvio` e `envioSolto` em `Registro.tsx`; o rascunho ganhou `enviadoEm`. R3: `lembrete.clicar` devolve o que chamar na falha, e cada clique tem uma `chave`, para a falha só alterar o próprio.
- Auxiliares: `UsoSimulado.falham` (quantas tentativas ainda falham) e `app.fechar()`/`app.abrir(hora)` (mesma porta, com as páginas abertas). Testes de unidade escritos: `uso`, `pomodoro`, `cronometro` do servidor e `cronometro` de `shared/`, 170 de 170.
- Teste instável (BUG-33, 34): vai às 14:29 em um salto e corta o servidor, nas duas vezes, só sem busca em curso (`cortar`, contadas na página). Conferências e horários iguais. 40 de 40 seguidas sob carga (8 processos ocupando 8 núcleos, carga média de 13 a 18). Com atraso de rede de 50, 150 e 300 ms: 10 de 10 em cada. O teste antigo falhou nos três atrasos (1 de 1 em cada). Causa só no teste (BUG-35).
- BUG-36, testes novos no código de `02fc918`: falharam, em `npm test`, os de BUG-01, 02, 04, 06, 09, 20 e 22; no e2e, os de BUG-04, 10/11, 13, 14/20, 15, 16, 18, 20, 22 e 24. Passaram lá, como esperado, BUG-05/08, 12, 19, 21/23, 25, 27, 28 e 30 a 32. `shared/cronometro.test.ts` não carrega lá: importa funções novas.
- BUG-27 a 31, uma regra quebrada por vez, e o teste que falhou: `achar` sem o início → BUG-27; `contadoNoComeco` sem descontar as pausas → BUG-28 (e BUG-29); só a primeira troca avisa → BUG-29; sem `uso.rearmar()` na rota → BUG-30; botões sem `comDeteccao` → BUG-31.
- Revisão: a falha passa a valer na hora da última tentativa (o computador pode dormir na primeira); `ultima` não muda. Testes novos disso, da hora da segunda tentativa, de encerrar no meio, de Pomodoro sem detecção, do menor na revisão do caderno, de `!s.ajustado` em `igual` e da `chave` do clique; cada um falha com a sua regra quebrada.
- Na quebra do BUG-27, "devolução atendida às 15:08" falhou junto uma vez, em 11 s, com o computador carregado por outra sessão. Não se repetiu em 3 rodadas da mesma quebra, em 3 sem ela, nem nas suítes inteiras. A mensagem da falha não foi guardada, e a causa não foi provada.
- Revisão de acompanhamento, três consertos, cada um visto falhar antes: a leitura que falha vale a hora em que a falha chega, e não a da última pergunta (`uso.ts`); as abas guardam cada clique pela `chave`, e não só o último (`lembrete.ts`); BUG-19 ganhou um e2e em que o gravado (36) difere do contado (40).
- Os testes acrescentados na primeira revisão foram conferidos de novo, em cópia: cada regra de `uso.ts`, `registro.ts` e `aplicarFalha` quebrada, uma por vez, fez falhar o teste dela.

## Plan Change Log

## Review Triage Log

### 2026-12-26 — Review pass

- verdicts: 39 findings — high 0, medium 10, low 16, false 13, maybe-false 0
- findings:
  - `[false]` `[reject]` intenção: o campo solta também pelo contado na hora do envio, mais do que o texto literal do BUG-14 — é o que o BUG-16 ("de vez") pede e as Design Notes dizem; `minutosNaHora` tem teste.
  - `[low]` `[reject]` intenção: pedido preso, que só falha depois da volta, cala o aviso — é o critério da D103 (fim da pausa contra a hora da falha); servidor preso não lê o uso nem termina a pausa.
  - `[low]` `[reject]` intenção: BUG-09 é testado pela rota, e não pela tela — a tabela do ticket pede "Teste automático"; painel e título têm e2e.
  - `[false]` `[reject]` intenção: BUG-29 é testado na função pura — o ticket pede só que `npm test` falhe, e falhou com a regra quebrada.
  - `[false]` `[reject]` intenção: BUG-22 não confere o texto do resumo com 20 — `textoResumo` não mostra minutos; o e2e confere o banco e "Corrigir registro".
  - `[low]` `[reject]` intenção: BUG-23 compara só as linhas de registro — o pedido repetido volta antes de qualquer escrita em `registrar`.
  - `[false]` `[reject]` intenção: BUG-04 em Pomodoro, 05, 06, 08, 12 e 32 são testados no servidor — é o método da tabela do ticket.
  - `[medium]` `[patch]` intenção: nenhum teste com a primeira tentativa lenta — testes novos de `acompanharUso`: a primeira gasta 2 s, e o computador suspenso no meio.
  - `[false]` `[reject]` intenção: as provas de BUG-27 a 31, 33 e 36 estão só no plano — é onde o ticket manda registrar.
  - `[false]` `[reject]` intenção: o plano não trazia as suítes inteiras — rodavam durante a revisão; resultado em Auto Run Result.
  - `[false]` `[reject]` intenção: auxiliares e2e novos — previstos nas tarefas do plano.
  - `[medium]` `[patch]` intenção: a `chave` do clique não tem teste — mesmo conserto da lacuna de cliques em duas abas.
  - `[low]` `[patch]` às cegas: computador suspenso durante a leitura: a falha era medida antes da suspensão — `uso.ts` aplica a falha na hora da última tentativa. Com uma tentativa só, a leitura seguinte, imediata, corrige.
  - `[false]` `[reject]` às cegas: falha sem detecção poderia levar `sinal_em` para trás — as rotas esperam a leitura em curso antes de gravar um clique, e só há uma leitura por vez: nenhum sinal mais novo entra no meio.
  - `[low]` `[reject]` às cegas: `foiClique` erra se a conexão cai durante a leitura, ou se o uso volta com o pedido pendente — janela de até 4 s com queda do servidor local; separar os casos pede dado novo do servidor, que a D103 descartou.
  - `[medium]` `[patch]` às cegas: a `chave` não tem teste — e2e com cliques sobrepostos em duas abas.
  - `[false]` `[reject]` às cegas: o mesmo segundo não teria teste próprio — BUG-25 roda com os relógios parados: fim e falha caem às 14:26:00 sempre, e não por acaso.
  - `[medium]` `[patch]` às cegas: as duas tentativas sem teste de encerramento nem da hora da segunda — testes novos em `uso.test.ts`.
  - `[medium]` `[patch]` às cegas: `aplicarFalha` pouco testada em Pomodoro — caso novo sem detecção do começo ao fim; as duas primeiras falhas na troca já tinham teste.
  - `[low]` `[reject]` às cegas: rascunho de versão anterior não solta de vez — só com um envio falho guardado na aba no instante da atualização do app.
  - `[low]` `[reject]` às cegas: `enviadoEm` e `devolvidas` sobram no rascunho solto — sem efeito: só são lidos com `fixo`, e um envio novo os troca.
  - `[low]` `[patch]` às cegas: `fechado` só voltava a falso em `abrir` — volta sempre que o servidor sobe.
  - `[low]` `[reject]` às cegas: `abrir` pode perder a porta para outra parte — a mesma corrida de `portaLivre`, com chance mínima; reservar a porta pede mecanismo novo.
  - `[low]` `[reject]` às cegas: `contarBuscas` poderia parar de contar se a chamada mudasse — o teste voltaria a falhar à vista, sem aprovar nada errado.
  - `[low]` `[reject]` às cegas: `falhaAoSalvar` com o mesmo nome em dois arquivos — funções locais, sem uso cruzado.
  - `[false]` `[reject]` às cegas: o plano sem a verificação final — achado sobre o plano, escrito antes do fim.
  - `[false]` `[reject]` às cegas: metadados da revisão antes da triagem — achado sobre o plano, em revisão naquele momento.
  - `[low]` `[reject]` às cegas: a arquitetura não descreve a soltura do campo nem a D103 — o ticket fixa os quatro trechos; o resto está em `decisoes-autonomas.md`.
  - `[low]` `[reject]` borda: o próprio clique que falhou é o último uso: fim no mesmo segundo cala a volta — a igualdade a favor do clique é o que separa o BUG-25; só ocorre se o usuário não mexer em nada depois de clicar.
  - `[low]` `[reject]` borda: a pausa terminou antes do clique, sem a tela saber — a D103 avisa a que termina depois da falha; a janela é a de uma busca, 10 s.
  - `[false]` `[reject]` borda: outra aba vê a volta com o clique pendente, e depois chega a falha — essa pausa terminou antes da falha: pela D103, não avisa.
  - `[low]` `[reject]` borda: aba recarregada com o clique pendente — já era assim antes; pedido local dura no máximo 4 s.
  - `[low]` `[patch]` borda: computador suspenso durante a leitura — o mesmo de cima.
  - `[false]` `[reject]` borda: sem `primeiraFalha`, três falhas às 14:24:40, 14:24:59 e 14:25:00 pausam — é o BUG-04 ao pé da letra (5 min desde o ponto de medida), que prevalece sobre o BUG-08.
  - `[medium]` `[patch]` lacunas: Pomodoro com três ou mais falhas — caso novo até 15:06.
  - `[medium]` `[patch]` lacunas: o menor tempo no bloco de revisão — teste com 12 pedidos e 10 contados.
  - `[medium]` `[patch]` lacunas: pedido repetido contra sessão ajustada — teste com 30 digitados e 36 contados.
  - `[medium]` `[patch]` lacunas: falha atrasada de um clique depois do clique de outra aba — e2e novo.
  - `[medium]` `[patch]` lacunas: encerrar no meio da leitura não conferia `pausa` nem as tentativas — comparação e caso novos.

### 2026-12-26 — Review pass (acompanhamento)

- verdicts: 34 findings — high 0, medium 2, low 18, false 14, maybe-false 0
- findings:
  - `[low]` `[reject]` intenção: nenhum teste salva pelo formulário depois da leitura que falha — carried: a tabela do ticket pede "Teste automático"; painel e título têm e2e.
  - `[false]` `[reject]` intenção: o teste do BUG-09 envia 15, e não 56 — sem o desconto, a pausa de 14:20 a 16:00 que ele confere não existiria.
  - `[low]` `[reject]` intenção: pedido preso, que só falha depois da volta, cala o aviso — carried: é o critério da D103.
  - `[false]` `[reject]` intenção: `falhouEm` é do relógio do navegador, e o fim da pausa, do servidor — é o mesmo computador, e o mesmo relógio.
  - `[false]` `[reject]` intenção: BUG-29 é testado na função pura — carried: o ticket pede só que `npm test` falhe.
  - `[false]` `[reject]` intenção: BUG-27 chama as funções do servidor, e não a rota — é o método da tabela, e falhou com a regra quebrada.
  - `[false]` `[reject]` intenção: BUG-22 não lê os 20 no resumo — carried: o resumo não mostra minutos.
  - `[low]` `[reject]` intenção: rascunho de versão anterior não solta de vez — carried: só com um envio falho guardado na aba no instante da atualização.
  - `[false]` `[reject]` intenção: nem toda falha com 5 min pausa (o cronômetro termina antes, ou há uma troca) — a D101 diz "pelas regras de sempre", e o ticket mantém as contas de fim.
  - `[false]` `[reject]` intenção: o teste vizinho "Voltar ao foco já vale" ainda corta o servidor depois de ir em passos — ele passa igual se uma resposta atrasada chegar: clica no botão e confere só o banco e a contagem.
  - `[false]` `[reject]` intenção: hora própria da segunda tentativa, `chave` do clique e auxiliares e2e além do texto — servem aos critérios; nada visível muda.
  - `[false]` `[reject]` às cegas: clique pendente, outra aba vê a volta, e depois chega a falha — carried: essa pausa terminou antes da falha; pela D103, não avisa.
  - `[low]` `[reject]` às cegas: a pausa terminou antes do clique, com a tela atrasada — carried: a D103 avisa a que termina depois da falha; a janela é a de uma busca, 10 s.
  - `[low]` `[patch]` às cegas: A clica, B clica e falha, e o pedido de A dá certo: B avisa "Cronômetro de volta" — reproduzido em e2e, contra o BUG-26. `lembrete.ts` guarda cada clique pela chave, e não só o último.
  - `[low]` `[reject]` às cegas: 45 no campo gravado como 15 sem aviso — custo aceito na D102 (terceiro caso); mostrar os minutos no resumo é texto novo, e fica no relatório.
  - `[false]` `[reject]` às cegas: `igual` não separa resposta perdida de segundo envio em outra aba — é o BUG-22; vale o primeiro registro nos dois casos, e há teste com 20 e 22.
  - `[low]` `[reject]` às cegas: `ultima` fica na hora da primeira tentativa, e outra leitura sai logo depois da suspensão — medido: o texto de falta de detecção sai às 16:00:30, e não às 16:01:00, depois de três leituras que falharam de verdade (BUG-07). Já era assim antes do ticket, a pausa está certa, e as horas das leituras não podem mudar (D96).
  - `[false]` `[reject]` às cegas: a repetição leva a espera de 2 s para 4 s — a D101 aceita os 4 s por escrito.
  - `[low]` `[reject]` às cegas: a causa da falha de leitura não é registrada — já era assim; o painel avisa na terceira, e um registro pede mecanismo novo.
  - `[false]` `[reject]` às cegas: falta teste da falha na troca do Pomodoro — há três em `pomodoro.test.ts` (14:30:10, 14:30:20 e registrar às 14:30:10) e o BUG-08; o atraso é o da D101.
  - `[low]` `[reject]` às cegas: a arquitetura não cita a D103 nem a tela da D102 — carried: o ticket fixa os quatro trechos.
  - `[false]` `[reject]` às cegas: "Se ela tem cronômetro" ficou com sujeito ambíguo — é o texto exato do ticket, comparado por script.
  - `[low]` `[reject]` às cegas: `soltarEnvio` deixa `enviadoEm` e `devolvidas` — carried: só são lidos com `fixo`.
  - `[low]` `[reject]` às cegas: `envioSolto` com rascunho de versão anterior — carried: o mesmo de cima.
  - `[low]` `[reject]` às cegas: `parar` chamado de novo travaria com o servidor morto por sinal — o servidor com relógio trata o SIGTERM e sai com código 0; só outro programa o mataria assim, e a função já era essa.
  - `[low]` `[reject]` às cegas: `contarBuscas` pararia de contar se a chamada mudasse — carried: o teste voltaria a falhar à vista.
  - `[medium]` `[patch]` borda: o computador dorme na última tentativa: a falha valia a hora da pergunta, e o pedido que esperava ainda via "terminado", ou gravava 56 — reproduzido em `uso.test.ts`. `uso.ts` aplica a falha na hora em que ela chega. É evidência nova sobre a linha da suspensão da primeira revisão, que só olhou a leitura seguinte.
  - `[low]` `[reject]` borda: `ultima` com a hora da primeira tentativa — o mesmo de cima.
  - `[low]` `[reject]` borda: pausa aberta pela falha das 14:25 e fechada em 14:24:45 fica com menos de 5 min — custo aceito na D101: "vê uma pausa de 5 min e pode devolvê-la".
  - `[low]` `[reject]` borda: falha na troca atrasa "Hora da pausa" em uns 30 s — D101: com menos de 5 min, as duas primeiras falhas não mudam nada; painel e título mudam na hora.
  - `[low]` `[patch]` borda: dois cliques, e o mais novo falha primeiro — o mesmo conserto da `chave`.
  - `[false]` `[reject]` borda: um terceiro teste existente mudou ("encerrar abandona a leitura em curso") — só ficou mais exigente; nenhuma expectativa saiu.
  - `[medium]` `[patch]` lacunas: BUG-19 corrigido e "Voltar" passa mesmo se "Voltar" soltar o tempo da correção, porque gravado e contado são ambos 36 — e2e novo com 36 gravados e 40 contados; falha com a regra quebrada (campo 40).
  - `[low]` `[patch]` lacunas: a ordem inversa do BUG-26 — o mesmo conserto da `chave`.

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

## Auto Run Result

Status: built

**Resumo.** Leitura do uso que falha é repetida, pode pausar por inatividade e nunca termina uma pausa (R1). O tempo do envio que falhou solta ao devolver tempo, com o contado menor ou em "Voltar", e o servidor grava o menor entre o enviado e o contado (R2). Só cala "Cronômetro de volta" o clique que terminou a pausa (R3). R5 e R7 ganharam testes, e o teste instável do Pomodoro foi corrigido na causa, que era do teste.

**Arquivos.**
- `app/shared/cronometro.ts`: `aplicarFalha` e `minutosNaHora`.
- `app/server/uso.ts`, `app/server/cronometro.ts`: a repetição da leitura e a gravação da falha.
- `app/server/registro.ts`: o menor tempo e a comparação do pedido repetido.
- `app/web/src/Registro.tsx`, `Inicio.tsx`, `lembrete.ts`: soltar o campo e a hora da falha do clique, em todas as abas.
- `app/e2e/app.ts`, `servidor.ts`, `uso-simulado.ts`: fechar e abrir o app na mesma porta; falhar só as próximas tentativas.
- `app/server/uso.test.ts`, `pomodoro.test.ts`, `cronometro.test.ts`, `app/shared/cronometro.test.ts`, `app/e2e/inatividade.spec.ts`, `cronometro.spec.ts`, `pomodoro.spec.ts`: os testes do ticket e os da revisão.
- `decisao-tecnologia-e-dados.md`: os quatro trechos do ticket.

**Revisão.** Primeira: 39 achados (0 altos, 10 médios, 16 baixos, 13 falsos); 13 corrigidos em 8 consertos. De acompanhamento: 34 achados dos quatro revisores (0 altos, 2 médios, 18 baixos, 14 falsos); 5 corrigidos em 3 consertos:
- médio: o computador dorme na última tentativa, e o pedido que esperava via "terminado" ou gravava 56; agora a falha vale a hora em que chega (`app/server/uso.ts`), com teste;
- médio: o teste do BUG-19 com "Voltar" não distinguia o campo fixo do solto; e2e novo;
- baixo: cliques sobrepostos em duas abas, com a falha do mais novo antes do sucesso do outro, avisavam "Cronômetro de volta" (`app/web/src/lembrete.ts`); e2e novo.

Nenhum adiado. Os 29 rejeitados desta revisão e os 26 da primeira estão, com o motivo, em Review Triage Log.

**Nova revisão recomendada: não.** Nenhum conserto alto nesta passagem (2 médios, 1 baixo).

**Verificação, no código final.**
- `npm run typecheck`: sem erros.
- `npm test`: 489 de 489, 0 pulados.
- `npx vite build` e e2e em três partes: 112, 94 e 71; 277 de 277, 0 pulados, sem repetição.
- Os quatro trechos da arquitetura: idênticos aos do ticket. `schema.sql` e `package.json` sem mudança. BUG-38: só os dois testes nomeados mudaram de expectativa; "encerrar abandona a leitura em curso" passou a comparar também `pausa`.
- BUG-27 a 31, BUG-33 e BUG-36: em Implementation Notes, da primeira construção.

**Riscos que ficam.**
- As 40 rodadas sob carga e as de atraso de rede são de antes dos consertos das duas revisões; o teste não mudou desde então e passou na rodada final.
- A leitura lenta de verdade (`gdbus` sem responder, até 4 s) e a suspensão do computador só foram testadas com leitor simulado.
- Depois de uma suspensão no meio da leitura, com a detecção fora, o texto de falta de detecção pode sair 30 s mais cedo (três leituras falharam de fato).
- Pedido de clique preso que só falha depois da volta não avisa "Cronômetro de volta": é o critério da D103.
- Custo aceito na D102, para o usuário conferir: 45 no campo pode ser gravado como 15, e o resumo mostra a pausa, mas não os minutos. Mudar isso pede texto novo.
