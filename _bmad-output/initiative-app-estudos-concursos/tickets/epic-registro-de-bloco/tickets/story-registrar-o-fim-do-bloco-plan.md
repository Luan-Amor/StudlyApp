---
title: 'Registrar o fim do bloco'
type: feature
ticket: '2'
created: '2026-12-23'
status: built
baseline_revision: '085111e69ae2edfe692068278d00d34f9e729366'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-registrar-o-fim-do-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/research-registrar-o-fim-do-bloco/research-registrar-o-fim-do-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred:
  - summary: >-
      Excluir do edital, no mesmo dia, a matéria de um bloco já concluído devolve ao planejamento os minutos dele, e o dia pode passar do limite.
    evidence: |-
      A exclusão da matéria apaga também os blocos feitos (cadastro.ts, `semBlocos`; decisão do usuário, D18), e `usadosDe` desconta o concluído só pela duração do bloco. Já era assim antes desta história. Para corrigir, descontar os minutos das sessões concluídas com `bloco_id` nulo.
    location: >-
      app/server/ciclo.ts, usadosDe
    severity: medium
---

<intent-contract>

## Intent

**Traces:** E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-22, E04-REQ-23, INV-1, INV-2, INV-5, INV-9, INV-10, INV-12, OKR-1

**Problem:** O bloco em andamento só pode ser desfeito: não há como gravar o resultado, e por isso não existem acerto limpo, bloco concluído nem dia estudado.

**Approach:** O painel do bloco em andamento ganha o formulário de registro. O servidor confere e grava os registros e a mudança no ciclo numa só transação e devolve o resumo com o estado novo da tela inicial. `/api/dias-estudados` lista os dias. Textos, campos e recusas: tabelas de "Telas e textos" da história, que valem ao pé da letra.

## Boundaries & Constraints

**Always:**
- INV-1, INV-2: acerto limpo = (certas − chute − consulta) ÷ feitas, para baixo na tela. INV-5: menos de 10 novas não conclui. INV-9: o parcial volta primeiro na faixa. INV-10: leitura passiva separada do tempo ativo. INV-12: nenhum pedido a endereço externo.
- Uma só regra de validação e de divisão dos minutos, em `app/shared`, usada na tela e no servidor.
- Tudo ou nada: registros e ciclo na mesma transação; recusa não grava. Os registros entram antes de o ciclo ser posto em dia.
- `ajustado = 1` em todo registro. O bloco concluído mantém dia, duração, leitura, ordem e início.
- Esquema 5 sem mudança; o registro de decisão de tecnologia muda junto.
- Testes e execuções manuais só com banco temporário.

**Never:**
- Corrigir registro (4.3); lembrete, título da aba ou notificação (4.4); limiar de 70%, barra ou horas (épico 5); caderno (épico 6).
- Mudar "Meu ciclo", a montagem do ciclo ou "Desfazer início" com o formulário fechado.
- Dependência npm nova. Afrouxar, pular ou apagar teste; só mudam os dois de `e2e/proximo.spec.ts` que a história troca por decisão.

## I/O & Edge-Case Matrix

A tabela de Verification da história, inteira, faz parte desta matriz. As linhas abaixo são as que decidem dados.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-16/17/20, INV-1, INV-2 | Concluído | 14 feitas, 10 certas, 2 no chute, 1 com consulta | 50% (7 de 14); bloco feito; dia conta | — |
| E04-REQ-18/19, INV-5, INV-9 | Parcial | Faixa de 56 min; parcial de 20 e de 50 min | Volta primeiro, hoje, com 36 min e 12 questões; com 50, vai para o próximo dia | — |
| E04-REQ-06, INV-10 | Leitura | Bloco 42/14; totais 42, 60, 30; 0 feitas; "Direto" | 14+28, 20+40, 10+20; um de leitura; um de questões | — |
| E04-REQ-07 | Recusa | Cada linha da tabela Recusas | Motivo no campo, nada gravado | 422 com motivo por campo |
| E04-REQ-07 | Corpo sem a forma | Tipos errados | Nada gravado | 400 |
| E04-REQ-11 | Repetido | Igual; diferente; com e sem hora de início | Uma sessão; resumo; aviso só se diferente | — |
| E04-REQ-13 | Conferência | soConferir: sessão gravada; não gravada; bloco em andamento | Resumo; registroMudou; estado sem aviso. Nunca grava | Falha: estado atual, sem mensagem, e nova conferência no minuto seguinte |
| E04-REQ-12 | Mudou | Desfeito, apagado ou outro em andamento | Nada gravado, estado atual | aviso `registroMudou` |
| E04-REQ-03 | Assunto retirado | 12 e 5 questões | Aceito; com 5 não volta; nome não aparece | — |
| E04-REQ-09 | Falha no meio | Gatilho que aborta a mudança do bloco | Nem registro nem ciclo | 500 |
| E04-REQ-21, OKR-1 | Dias | Dias 20 a 23 da história | 2 e 1 | 400 se a janela é inválida |
| E04-REQ-18/19/22 | Sequências | Cadastros variados, registros seguidos | Nenhum pendente some ou se repete; nenhum dia passa do limite | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `server/proximo.ts` -- `emAndamento` (17), `lerEstado`, `desfazer` (92): modelo de conferir e gravar juntos. `assunto` retirado vem nulo; o registro precisa de `b.assunto_id`.
- `server/ciclo.ts` -- `usadosDe` (89), só aqui muda a conta do ciclo; `atualizarCiclo` (166); `devolverBloco` (218), que larga o assunto retirado e preserva `leitura_min > 0`; `gerarCiclo` (150) lê `MAX(registro_bloco.id)`.
- `server/index.ts` -- `ACOES` e `rotaProximo`; `metodo` para 405.
- `server/db/open.ts` -- `transacao`. `server/db/schema.sql` -- `registro_bloco`, só leitura.
- `shared/cadastro.ts` -- reaproveitar `limiteMinutos` (239; texto sem unidade é hora), `dataValida`, `diasAte`, `agoraLocal`, `hojeLocal`. `shared/proximo.ts` -- `EstadoProximo`, `AvisoProximo`, `Proximo`, `textoHorario` (conta em minutos, sem segundos).
- `web/src/Inicio.tsx` -- `pedir` (43), `agir` (93), `useRelogio`, `Painel`, ramo `andamento`. `web/src/api.ts` -- `pedir` descarta o corpo do 422; `pedirProximo` faz da recusa uma falha.
- `web/src/Limites.tsx` -- padrão de campo com motivo. `web/src/styles.css` -- `.form`, `.err`, `.note`, `.panel`, `.chips`; falta `select`.
- Testes: `server/proximo.test.ts` (`em`, `iniciar`, `conferirVolta`), `server/excluir.test.ts`, `e2e/app.ts` (`noBanco`, `consultar`, `semear`), `e2e/proximo.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/registro.ts`, `app/shared/registro.test.ts` -- tipos do pedido (com `soConferir?: boolean`) e do resumo, `conferir` (número ou texto digitado), leitura do tempo, tempo pronto, divisão dos minutos, conta e textos do resumo -- regra única e pura.
- [x] `app/shared/proximo.ts` -- `andamento` ganha `topicos` e `semAssunto`; `Proximo` ganha `registro?`; avisos `jaRegistrado` e `registroMudou`.
- [x] `app/server/registro.ts`, `app/server/registro.test.ts` -- `registrar` e `diasEstudados`; um teste por linha automática da história, o de cadastros variados e os três casos de `soConferir` da matriz: sessão gravada, não gravada e bloco em andamento.
- [x] `app/server/ciclo.ts` -- `usadosDe` soma os minutos das sessões parciais no dia em que começaram.
- [x] `app/server/proximo.ts`, `app/server/index.ts` -- estado com tópicos; `POST /api/proximo/registrar` e `GET /api/dias-estudados`.
- [x] `app/web/src/api.ts`, `app/web/src/Registro.tsx`, `app/web/src/Inicio.tsx`, `app/web/src/styles.css` -- formulário, rascunho, resumo, busca automática silenciosa, pedido guardado e conferência automática.
- [x] `app/e2e/registro.spec.ts`, `app/e2e/proximo.spec.ts` -- linhas e2e da história; trocar os dois testes citados em Never.
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- tópico e contrato do épico 5 (D1), sessão de um ou dois registros (D2), janela da leitura (D20), efeito no ciclo (D8, D21), dias estudados (D11).

**Acceptance Criteria:**
- E04-REQ-08: WHEN o usuário, com o foco em "Registrar bloco", teclar Enter, 14, Tab, 10, Tab, 2, Enter, the system shall mostrar o resumo com 57% em até 1 s, em assunto com um tópico, com vários e em bloco com leitura.
- E04-REQ-13: WHEN chegar um estado em que o bloco do pedido guardado não está em andamento, the system shall conferir sem gravar e trocar a tela uma só vez, com o resumo ou o aviso.
- E04-REQ-14: WHEN a página for recarregada, a tela trocada ou o dia virar com o bloco ainda em andamento, the system shall manter o formulário aberto e os valores.
- E04-REQ-15: IF a busca automática falhar, THEN the system shall manter a tela sem mensagem e se atualizar no minuto seguinte à volta do servidor.
- E04-REQ-20: WHEN o registro for salvo, the system shall mostrar o resumo acima do estado atual, com foco no título e "Começar" como único botão primário.
- E04-REQ-21 (OKR-1): WHEN `/api/dias-estudados` receber uma janela válida, the system shall devolver o total e as datas, iguais à contagem à mão.

## Implementation Notes

- `usadosDe` agrupa por `iniciado_em` e `bloco_id`, e não só por `iniciado_em`: dois blocos começados no mesmo segundo não se misturam.
- `igual` (D29): pedido sem tópico também é igual a um tópico gravado que já saiu do edital, como pede a linha "Repetir sem mudar nada" da história. Limite: quem trocar um tópico por "O assunto todo" depois de a resposta se perder, com o tópico já fora do edital, não vê o aviso.
- "Desfazer início" marca o pedido guardado como desfeito antes de enviar, porque a resposta do desfazer também pode se perder.
- Texto que a história não define: a opção do tópico que saiu do edital diz "Tópico retirado do edital".
- "Tempo de estudo" não usa `inputMode="numeric"`, porque aceita "1h10".
- `diaMes` foi para `shared/cadastro.ts`, usada também por `textoHorario`.
- A primeira leva de revisores recebeu um diff vazio, por erro no filtro do comando, e não revisou nada. As quatro lentes foram relançadas do zero com o diff completo (16 arquivos); só essa leva conta.

## Plan Change Log

- 2026-12-23 (agente, D30): respondida a pergunta que bloqueava o plano. Se a resposta do registro se perdeu e o bloco não está mais em andamento, o app confere sozinho, sem gravar, com `soConferir`, e mostra o resumo ou o aviso. Mudaram a matriz, as tarefas, os critérios e as Design Notes.
- 2026-12-23 (retomada): as Design Notes agora separam o resumo já na tela, que "Começar" apaga, do resumo trazido depois pela conferência, que fica acima do bloco novo (D30).

## Review Triage Log

### 2026-12-23 — Review pass

- verdicts: 42 findings — high 0, medium 5, low 22, false 15, maybe-false 0
- findings:
  - `[low]` `[reject]` Só o último envio sem resposta fica guardado — limite aceito por escrito na D30.
  - `[low]` `[reject]` Pedido guardado malformado seria conferido a cada minuto — só o próprio app grava essa chave, por aba; não achei como ela ficaria malformada.
  - `[low]` `[reject]` A tela espera a conferência, e um pedido sem resposta a prenderia — a D30 manda trocar a tela só depois da conferência; o servidor é local, e nenhum pedido do app tem tempo limite.
  - `[low]` `[reject]` Sem hora de início, `buscarSessao` pode achar um parcial antigo — limite aceito na D26; bloco sem hora só nasce de gravação direta no banco.
  - `[low]` `[reject]` Duas sessões do mesmo segundo podem se somar se a matéria de uma foi excluída — exige começar dois blocos no mesmo segundo, o que uma pessoa não faz.
  - `[medium]` `[defer]` Bloco concluído deixa de gastar o dia quando a matéria é excluída — confirmado em `cadastro.ts` (`semBlocos`); já era assim antes, por decisão do usuário.
  - `[low]` `[reject]` A marca de desfeito fica se o desfazer falhar — falha de rede não diz se o início foi desfeito; um novo envio limpa a marca. Só importa se outra aba também mudar o bloco.
  - `[low]` `[reject]` O aviso "não foi salvo" tardio não diz de qual bloco fala — texto e momento definidos na história e na D30.
  - `[low]` `[reject]` O digitado some quando o bloco mudou — descarte pedido por E04-REQ-14 e pela D15.
  - `[low]` `[reject]` "O assunto todo" grava o tópico se só restou um — E04-REQ-04 manda gravar o único existente; exige editar o edital com o formulário aberto.
  - `[false]` `[reject]` "Ele volta para o ciclo" com o ciclo parado — o bloco volta mesmo a pendente na sequência e é planejado ao informar a data ou os limites.
  - `[low]` `[reject]` 422 sem motivos falha em silêncio — nesta rota o servidor só responde 422 com o motivo de ao menos um campo.
  - `[low]` `[reject]` Leitura de sessão de 1 min não zera `leitura_min` — a parte de 0 min não é gravada (D29); parcial de 1 min com questões não é uso real.
  - `[low]` `[reject]` E2e dependem da data real e têm esperas fixas — só falham se a execução cruzar a meia-noite; é o padrão dos e2e que já existiam.
  - `[low]` `[reject]` Segundo tópico criado antes de repetir gera aviso — é a regra literal da D29; exige resposta perdida e edição do edital no intervalo.
  - `[low]` `[reject]` Bloco sem hora apagado depois de registrado: "não foi salvo" — limite aceito na D26.
  - `[low]` `[reject]` Bloco sem hora com parcial antigo mostra esse parcial — limite aceito na D26.
  - `[low]` `[reject]` Primeiro envio sem resposta é trocado pelo de outro bloco — limite aceito na D30.
  - `[low]` `[reject]` A busca da virada do dia apaga a mensagem de falha — o formulário segue aberto com "Salvar registro"; só na virada do dia.
  - `[low]` `[reject]` Rascunho nunca enviado some sem explicação se outra aba mudou o bloco — E04-REQ-14 manda descartar; nenhuma regra pede aviso.
  - `[low]` `[reject]` 422 com corpo ilegível não mostra motivo — mesmo caso do 422 sem motivos: não ocorre nesta rota.
  - `[medium]` `[patch]` Nenhum teste pegaria o desconto duplo da leitura de sessão concluída — caso novo com limite de 112 min; com o defeito posto de propósito, só ele falha.
  - `[medium]` `[patch]` Nenhum teste grava parcial com resumo — o teste do E04-REQ-18 cobre leitura e resumo, com 0 e 5 feitas; com o defeito posto de propósito, ele falha.
  - `[medium]` `[patch]` Nenhum teste exige a ausência de "Tópico" e "Como você começou?" — o e2e do E04-REQ-08 conta os dois campos nos três blocos.
  - `[false]` `[reject]` Tópico gravado que saiu do edital não gera aviso — a linha "Repetir sem mudar nada: tópico excluído depois de gravar" pede isso.
  - `[false]` `[reject]` Começo diferente em sessão de 1 min não gera aviso — a D29 manda não comparar nesse caso.
  - `[low]` `[reject]` Parcial de 1 min volta com a leitura — mesmo caso da leitura de 1 min, acima.
  - `[low]` `[reject]` A marca de desfeito vem antes de o desfazer dar certo — mesmo caso da marca de desfeito, acima.
  - `[false]` `[reject]` Servidor parado é simulado cortando o pedido — para a tela, o efeito é o mesmo.
  - `[false]` `[reject]` "Outra aba começa outro bloco" usa gravação direta — a outra aba real é usada no desfazer, e o recomeço passa pelas funções do servidor.
  - `[low]` `[patch]` As recusas não eram conferidas linha a linha direto no servidor — o teste do E04-REQ-07 confere campo e texto exato de cada linha.
  - `[medium]` `[patch]` Ausência do campo "Tópico" não testada na tela — mesma correção dos campos ausentes, acima.
  - `[false]` `[reject]` E04-REQ-23 sem teste na tela — a história pede teste automático, que existe; o resumo é desenhado acima de qualquer estado.
  - `[false]` `[reject]` Linha do assunto retirado sem teste na tela — a história pede teste automático, que existe.
  - `[false]` `[reject]` E04-REQ-10 em dois testes, e não num fluxo só — o aviso e a hora gravada estão cobertos.
  - `[false]` `[reject]` Resumo ao ir a "Meu ciclo" não é conferido — o resumo é estado do componente, que sai da tela.
  - `[false]` `[reject]` Voltar à janela não é testado — usa a mesma função do minuto, que é testada.
  - `[false]` `[reject]` Foco só conferido em um dos testes da conferência — é o caso com formulário aberto, e a conferência não chama `focar`.
  - `[false]` `[reject]` INV-12 só conferido no navegador — o diff não acrescenta pedido algum no servidor.
  - `[false]` `[reject]` Ausência de verde e ícone sem teste — o HTML e o CSS do resumo não têm nenhum dos dois.
  - `[false]` `[reject]` Os 10 s com uma pessoa não foram medidos — a história diz que é conferência manual e não bloqueia.
  - `[false]` `[reject]` Teste da virada do dia em `proximo.spec.ts` mudou — E04-REQ-15 troca o comportamento, e o plano autoriza a mudança.

## Design Notes

**Ordem em `registrar`:** (1) forma do corpo, 400; (2) `conferir`, 422; na transação: (3) o bloco em andamento tem o `id` e o `iniciadoEm` do pedido? Se tem e o pedido traz `soConferir`, devolve o estado sem gravar nem avisar. Se não tem, com ou sem `soConferir`, busca a sessão: com hora, por `iniciado_em` igual e `bloco_id` igual ou nulo; sem hora, a do registro de maior id com esse `bloco_id` (D26). Achou: resumo dela, comparado conforme a D29. Não achou: `registroMudou`. Nos dois casos, `atualizarCiclo` antes de ler o estado. Com `soConferir`, nunca chega aos passos (4) a (6); (4) tópico, só para registro novo: 422 se saiu do edital; sem escolha, o único do assunto, ou nulo; (5) grava; (6) 10 ou mais: `feito` e `atualizarCiclo`; menos: zera `leitura_min` se gravou leitura ou resumo e chama `devolverBloco`. Bloco sem assunto no banco: não grava, `registroMudou`.

**`usadosDe`:** agrupar por sessão (`iniciado_em`), não por linha: o registro de leitura tem 0 novas. A faixa é a do bloco, ou a da matéria se o bloco foi apagado. A consulta medida está na pesquisa, em Recomendação.

**Comparação do tópico (D29):** pedido sem tópico é igual ao tópico gravado que seja o único do assunto no edital.

**Tela:**
- O rascunho fica em `sessionStorage`, com `id` e `iniciadoEm`; leitura e gravação em `try`. O tempo é nulo enquanto segue o relógio; no envio vira texto e é guardado antes do pedido. Apagar também se a resposta chegar depois de sair da tela, e só se o rascunho for daquele bloco.
- Pedido guardado (D30): outra chave de `sessionStorage`, com o último corpo enviado, gravada antes do pedido. Sai com resumo, aviso ou 422, mesmo se a resposta chegar depois de sair da tela; falha de rede ou 500 a mantém.
- Conferência (D30): fica em `pedir`, antes de `setTela`, para todo estado recebido (busca, Começar, Desfazer). `useRelogio` também busca quando há pedido guardado e o bloco dele não é o da tela. Não move o foco. Depois de Desfazer, `registroMudou` não vira aviso.
- `onSubmit`, campos de texto com `inputMode="numeric"`. "Salvar registro" e "Voltar" com `onMouseDown` que evita a perda de foco: o motivo que surge ao sair do campo empurraria o botão e perderia o clique.
- Clique duplo em "Começar" cai em "Registrar bloco": ignorar `detail > 1` também ali.
- Tópico escolhido que não está mais na lista: manter o campo, com uma opção própria e o motivo, mesmo com menos de dois tópicos.
- `role="status"` do resumo sempre na tela. A busca automática não apaga o resumo. "Começar" que põe um bloco em andamento apaga só o resumo que já estava na tela; o que a conferência trouxer nessa resposta ou depois fica acima do bloco novo já iniciado, até sair da tela, recarregar ou salvar outro registro (D30). O formulário do bloco novo não fecha nem perde o digitado.
- Bloco sem assunto no banco: o texto próprio entra no lugar da nota e de "Registrar bloco".

**Textos compostos:** zero questões em assunto retirado: "Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado. O assunto saiu do edital, então o bloco não volta para o ciclo." Data de início no futuro (relógios diferentes) é tratada como hoje.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Auto Run Result

Status: built

**Resumo:** o painel do bloco em andamento registra o resultado, mostra o acerto limpo e se o bloco e o dia contaram, e segue para o próximo. Os registros e a mudança no ciclo são gravados numa só transação. Registro sem resposta é conferido sozinho (D30). `/api/dias-estudados` lista os dias.

**Arquivos:**
- `app/shared/registro.ts` — validação, tempo, divisão dos minutos e textos do resumo; `app/shared/proximo.ts` e `app/shared/cadastro.ts` — tipos, avisos e `diaMes`
- `app/server/registro.ts` — `registrar` e `diasEstudados`; `app/server/ciclo.ts` — desconto dos parciais; `app/server/proximo.ts` e `app/server/index.ts` — estado com tópicos e rotas
- `app/web/src/Registro.tsx` — formulário, rascunho e pedido guardado; `app/web/src/Inicio.tsx` — resumo, busca silenciosa e conferência; `app/web/src/api.ts` e `app/web/src/styles.css` — apoio
- `app/shared/registro.test.ts`, `app/server/registro.test.ts`, `app/e2e/registro.spec.ts`, `app/e2e/proximo.spec.ts` — testes
- `decisao-tecnologia-e-dados.md` — D1, D2, D8, D11, D20, D21 e pedido repetido

**Revisão:** 42 achados: 5 corrigidos em 4 correções (3 médias e 1 baixa, todas só de teste), 1 adiado e 36 rejeitados. O motivo de cada rejeição está no Review Triage Log.

**Nova revisão recomendada:** não. As correções médias só acrescentaram testes, sem mudar o código do app, e não deixaram risco a nomear.

**Verificação** (em `app/`, depois das correções):
- `npm test`: 178 de 178
- `npm run typecheck`: sem erros
- `npm run test:e2e`: 71 de 71

**Riscos restantes:**
- A conferência manual dos 10 segundos (E04-REQ-08) fica para depois da entrega.
- Alguns e2e usam a data real e podem falhar se a execução cruzar a meia-noite.
- Excluir a matéria de um bloco concluído no mesmo dia libera os minutos dele (adiado).
