---
title: 'Registrar o fim do bloco'
type: feature
ticket: '2'
created: '2026-12-23'
status: blocked
baseline_revision: ''
route: full
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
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
deferred: []
blocked_at: "2026-12-23"
blocked_reason: "intent gap"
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
- [ ] `app/shared/registro.ts`, `app/shared/registro.test.ts` -- tipos do pedido e do resumo, `conferir` (número ou texto digitado), leitura do tempo, tempo pronto, divisão dos minutos, conta e textos do resumo -- regra única e pura.
- [ ] `app/shared/proximo.ts` -- `andamento` ganha `topicos` e `semAssunto`; `Proximo` ganha `registro?`; avisos `jaRegistrado` e `registroMudou`.
- [ ] `app/server/registro.ts`, `app/server/registro.test.ts` -- `registrar` e `diasEstudados`; um teste por linha automática da história e o de cadastros variados.
- [ ] `app/server/ciclo.ts` -- `usadosDe` soma os minutos das sessões parciais no dia em que começaram.
- [ ] `app/server/proximo.ts`, `app/server/index.ts` -- estado com tópicos; `POST /api/proximo/registrar` e `GET /api/dias-estudados`.
- [ ] `app/web/src/api.ts`, `app/web/src/Registro.tsx`, `app/web/src/Inicio.tsx`, `app/web/src/styles.css` -- formulário, rascunho, resumo e busca automática silenciosa.
- [ ] `app/e2e/registro.spec.ts`, `app/e2e/proximo.spec.ts` -- linhas e2e da história; trocar os dois testes citados em Never.
- [ ] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- tópico e contrato do épico 5 (D1), sessão de um ou dois registros (D2), janela da leitura (D20), efeito no ciclo (D8, D21), dias estudados (D11).

**Acceptance Criteria:**
- E04-REQ-08: WHEN o usuário, com o foco em "Registrar bloco", teclar Enter, 14, Tab, 10, Tab, 2, Enter, the system shall mostrar o resumo com 57% em até 1 s, em assunto com um tópico, com vários e em bloco com leitura.
- E04-REQ-14: WHEN a página for recarregada, a tela trocada ou o dia virar com o bloco ainda em andamento, the system shall manter o formulário aberto e os valores.
- E04-REQ-15: IF a busca automática falhar, THEN the system shall manter a tela sem mensagem e se atualizar no minuto seguinte à volta do servidor.
- E04-REQ-20: WHEN o registro for salvo, the system shall mostrar o resumo acima do estado atual, com foco no título e "Começar" como único botão primário.
- E04-REQ-21 (OKR-1): WHEN `/api/dias-estudados` receber uma janela válida, the system shall devolver o total e as datas, iguais à contagem à mão.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

**Ordem em `registrar`:** (1) forma do corpo, 400; (2) `conferir`, 422; na transação: (3) o bloco em andamento tem o `id` e o `iniciadoEm` do pedido? senão, busca a sessão: com hora, por `iniciado_em` igual e `bloco_id` igual ou nulo; sem hora, a do registro de maior id com esse `bloco_id` (D26). Achou: resumo dela, comparado conforme a D29. Não achou: `registroMudou`. Nos dois casos, `atualizarCiclo` antes de ler o estado; (4) tópico, só para registro novo: 422 se saiu do edital; sem escolha, o único do assunto, ou nulo; (5) grava; (6) 10 ou mais: `feito` e `atualizarCiclo`; menos: zera `leitura_min` se gravou leitura ou resumo e chama `devolverBloco`. Bloco sem assunto no banco: não grava, `registroMudou`.

**`usadosDe`:** agrupar por sessão (`iniciado_em`), não por linha: o registro de leitura tem 0 novas. A faixa é a do bloco, ou a da matéria se o bloco foi apagado. A consulta medida está na pesquisa, em Recomendação.

**Comparação do tópico (D29):** pedido sem tópico é igual ao tópico gravado que seja o único do assunto no edital.

**Tela:**
- O rascunho fica em `sessionStorage`, com `id` e `iniciadoEm`; leitura e gravação em `try`. O tempo é nulo enquanto segue o relógio; no envio vira texto e é guardado antes do pedido. Apagar também se a resposta chegar depois de sair da tela, e só se o rascunho for daquele bloco.
- `onSubmit`, campos de texto com `inputMode="numeric"`. "Salvar registro" e "Voltar" com `onMouseDown` que evita a perda de foco: o motivo que surge ao sair do campo empurraria o botão e perderia o clique.
- Clique duplo em "Começar" cai em "Registrar bloco": ignorar `detail > 1` também ali.
- Tópico escolhido que não está mais na lista: manter o campo, com uma opção própria e o motivo, mesmo com menos de dois tópicos.
- `role="status"` do resumo sempre na tela. A busca automática não apaga o resumo. Ele some quando "Começar" põe um bloco em andamento.
- Bloco sem assunto no banco: o texto próprio entra no lugar da nota e de "Registrar bloco".

**Textos compostos:** zero questões em assunto retirado: "Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado. O assunto saiu do edital, então o bloco não volta para o ciclo." Data de início no futuro (relógios diferentes) é tratada como hoje.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Open Questions

**1. O que a tela mostra quando o registro foi gravado, a resposta se perdeu e a página volta a buscar o estado?** Vale para recarregar, ir a "Meu ciclo" e voltar, ou o dia virar depois da falha.

A linha E04-REQ-05/11 da Verification pede: enviar às 14:35, gravar e perder a resposta; **recarregar**; tentar às 14:40 → tempo 30, um registro só, resumo sem aviso. Depois de gravado, o bloco está feito ou pendente. A recarga traz o próximo bloco, e não há formulário para tentar de novo. Conferido em 2026-12-23, com banco em memória, com 14 e com 5 questões. A D29 dá o exemplo sem recarga.

- **A. Só o estado atual.** Segue E04-REQ-01 (formulário só com bloco em andamento), REQ-14 (rascunho descartado se o bloco é outro) e REQ-20 (resumo até recarregar). O usuário viu "Não consegui salvar o registro" e, depois de recarregar, vê o próximo bloco sem saber que foi salvo. O teste passa a ser: a recarga acontece antes de o registro chegar ao servidor.
- **B. O app confirma sozinho.** O rascunho guarda que foi enviado. Se o bloco dele não está mais em andamento, a tela repete o mesmo pedido uma vez, sem clique: mostra o resumo gravado, ou "O bloco em andamento mudou… O registro não foi salvo." se nada foi gravado. Entrega o resultado da linha, sem a segunda tentativa manual. Muda o REQ-14 (o rascunho enviado só sai depois da confirmação).
- **C. O formulário continua à vista** com o rascunho enviado, embora o bloco não esteja mais em andamento, e o usuário tenta de novo. É a linha ao pé da letra; contraria REQ-01 e REQ-14 e pede guardar os dados do bloco no rascunho.

## Auto Run Result

Status: blocked
Blocking condition: intent gap

O plano está completo, fora a pergunta de "Open Questions": o que a tela mostra quando o registro foi gravado, a resposta se perdeu e a página busca o estado de novo. Nenhum código foi escrito; não há `.patch`. Com a resposta, ajustar a matriz ou as Design Notes, tirar "Open Questions" e seguir para a construção.
