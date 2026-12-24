---
id: 5
type: bug
title: "Dia passa do limite ao excluir matéria e tópico recusado sem motivo"
parent: epic-registro-de-bloco
covers: [E04-REQ-07, E04-REQ-19, E04-REQ-36]
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1, 3]
refined: true
hitl: false
risk: medium
severity: P2
---

# Dia passa do limite ao excluir matéria e tópico recusado sem motivo

## Description

R1: excluir do edital a matéria de um bloco concluído hoje devolve o tempo dele ao planejamento, e o dia passa do limite. O tempo já estudado deve continuar descontado do dia.

R2: depois de "Corrigir registro", "Salvar registro" pode ser recusado pelo tópico sem mostrar motivo, e os cliques seguintes nem enviam. O motivo deve aparecer no campo "Tópico", e o usuário deve conseguir salvar.

## Reproduction

Os dois foram reproduzidos em 2026-12-23, em uma cópia do código e com banco temporário.

R1, com limite de 120 min em todos os dias:

1. Cadastre Língua Portuguesa (peso 25, base), Direito Administrativo (peso 50, dois assuntos) e Informática (peso 6). Conclua o cadastro.
2. Conclua o bloco de Língua Portuguesa (37 min) e um de Direito Administrativo (42 min). Restam 41 min pendentes hoje.
3. Exclua Direito Administrativo e salve o edital.

- Atual: 83 min pendentes hoje, além dos 79 estudados: 162 min.
- Esperado: 41 min pendentes hoje: 120 min no total.

R2, com um bloco cujo assunto tem um só tópico:

1. Comece o bloco, registre 14 feitas, 10 certas e 2 no chute, e acione "Corrigir registro".
2. Em outra aba, exclua esse tópico, crie outro no mesmo assunto e salve o edital.
3. Na primeira aba, acione "Salvar registro" três vezes.

- Atual: o servidor responde 422 no tópico; o campo "Tópico" não está na tela, nenhum motivo aparece, e o segundo e o terceiro cliques não enviam nada.
- Esperado: o campo "Tópico" aparece com "Esse tópico saiu do edital. Escolha outro ou “O assunto todo”."

## Cause Hypothesis

- R1: excluir a matéria apaga os blocos dela, inclusive os feitos (decisão do usuário). A conta do tempo usado no dia lê o concluído só pelo bloco e, pelos registros, só as sessões com menos de 10 novas. A sessão concluída sem bloco fica fora das duas contas.
- R2: a tela mostra o campo "Tópico" só com dois ou mais tópicos, ou quando ela mesma percebe que o escolhido saiu. A lista dela é antiga, então só o servidor percebe, e o motivo vai para um campo que não está na tela.

## Acceptance Criteria

Tempo do dia (R1):

- **BUG-01 (E04-REQ-36) — Tempo mantido:** QUANDO a matéria de um bloco concluído for excluída, o app deve descontar os minutos gravados da sessão no dia em que ela começou.
- **BUG-02 (E04-REQ-36) — Faixa:** O app deve descontar esses minutos da faixa da matéria excluída.
- **BUG-03 (E04-REQ-36) — Leitura e questões:** SE a sessão tiver dois registros, ENTÃO o app deve descontar a soma dos minutos deles uma só vez.
- **BUG-04 (E04-REQ-36) — Limite:** Depois da exclusão, os pendentes de hoje não devem passar do tempo do dia menos os minutos descontados.
- **BUG-05 — Bloco no banco:** ENQUANTO o bloco concluído existir, o app deve descontar a duração planejada dele, também com o assunto retirado.
- **BUG-06 (E04-REQ-19) — Parcial:** QUANDO o assunto ou a matéria de um parcial for excluído, o app deve continuar descontando os minutos gravados dele.

Tópico recusado (R2):

- **BUG-07 (E04-REQ-07) — Motivo no campo:** QUANDO o servidor recusar o tópico, a tela deve mostrar o campo "Tópico" com o motivo e o foco.
- **BUG-08 (E04-REQ-07) — Campo fica:** QUANDO o usuário escolher outro valor, a tela deve retirar o motivo e manter o campo e o foco.
- **BUG-09 (E04-REQ-07) — Salvar depois:** QUANDO o usuário escolher "O assunto todo" e salvar, o app deve gravar uma só sessão.
- **BUG-10 — Sem recusa:** SE o assunto tiver um tópico ou nenhum e não houver recusa, ENTÃO a tela não deve mostrar o campo.

Testes e prova:

- **BUG-11 — Testes de regressão:** QUANDO os testes novos rodarem sem a correção, os de BUG-01 a BUG-04 e de BUG-07 a BUG-09 devem falhar.
- **BUG-12 — Regras já certas:** SE a regra do parcial de BUG-06 for alterada, ENTÃO `npm test` deve falhar.
- **BUG-13 — Prova de que já está certo:** SE uma reprodução passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar dos critérios dela.

## Invariants & Boundaries

- Must not change: banco e esquema, rotas, textos, registros, dias estudados e a retirada dos blocos com a matéria.
- Bloco em andamento apagado com a matéria, sem registro: nada a descontar, como hoje.
- Matéria devolvida com o id antigo: os blocos não voltam, e a sessão continua a contar pelos minutos gravados.
- A lista de tópicos da aba não é relida depois da recusa.
- Fora deste ticket: R3 a R13 da retrospectiva.

## Verification

Hoje é quarta-feira, 23 de dezembro de 2026. "Edital A" é o da reprodução de R1. "Edital B" é igual, com pesos 25, 28 e 28. Nos dois o limite é de 120 min. "Edital C" tem Língua Portuguesa (peso 20, base) e Direito Administrativo (peso 25), com limite de 60 min.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01, BUG-04 | Edital A, reprodução de R1 com o tempo gravado igual ao planejado | 41 min pendentes hoje; estudado mais pendente = 120 | Teste automático |
| BUG-01, BUG-04 | Edital C; concluir uma sessão da base hoje e excluir a matéria dela; tempo gravado de 20, 30, 50 e 90 min | Pendentes hoje: 40, 30, nenhum e nenhum | Teste automático |
| BUG-01 | Bloco planejado para amanhã, concluído hoje; excluir a matéria | Minutos descontados de hoje; amanhã com o tempo todo livre | Teste automático |
| BUG-01 | Sessão começada ontem; excluir a matéria hoje | Tempo de hoje inteiro para os pendentes | Teste negativo |
| BUG-02 | Edital B; concluir 42 min de Direito Administrativo e excluí-lo | Hoje: base com 57 min e específica com 21 | Teste automático |
| BUG-03 | Mesmo caso de BUG-02, em bloco com leitura inicial, gravado em 14 e 28 min | 42 min descontados, não 28 nem 84 | Teste automático |
| BUG-05 | Concluir um bloco com tempo gravado diferente do planejado e excluir só o assunto | A duração planejada continua descontada | Teste automático |
| BUG-06 | Edital B; parcial de 20 min em Direito Administrativo; excluir só o assunto | Hoje: base com 37 min e específica com 63 | Teste automático |
| BUG-06 | Mesmo parcial; excluir a matéria, que apaga o bloco | Hoje: base com 57 min e específica com 43 | Teste automático |
| BUG-07 | Reprodução de R2, um clique em "Salvar registro" | Motivo exato no campo, foco nele, nada gravado | Teste e2e |
| BUG-08, BUG-09 | Em seguida, escolher "O assunto todo" e salvar | Campo e foco ficam, motivo some; uma sessão, com o id do tópico novo; resumo com 57% | Teste e2e |
| BUG-08 | Depois da recusa, "Voltar", reabrir e salvar sem mudar o tópico | Recusa com o campo e o motivo de novo | Teste e2e |
| BUG-10 | Assunto com 0 e com 1 tópico, sem recusa | Campo fora da tela | Testes já existentes ou novo |
| BUG-11, BUG-12 | Rodar os testes novos sem a correção; alterar a regra do parcial, uma parte por vez: minutos com assunto ou matéria retirados e faixa sem bloco | O teste correspondente falha; com a regra de volta, passa | Execução registrada no plano |

Verificação além dos critérios: sortear cadastros, registros concluídos e parciais e exclusões de matéria. Em nenhum caso os pendentes de hoje passam do tempo do dia menos o descontado.

Verify: Com limite de 120 min, concluir dois blocos, excluir a matéria do segundo e salvar deixa o planejado mais o estudado em até 120 min; recusar o tópico depois de "Corrigir registro" mostra o motivo no campo. `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco-retrospective.md, section Findings (R1 e R2)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D1, D8, D18, D21, D41, D42, D43)
- limite do dia — _bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/epic-ciclo-de-estudos.md, section Notes ("o ciclo nunca passa dele", decisão do usuário)
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md#recusas

## Notes

- Decision: 2026-12-23 (agente, D41) — sessão concluída sem bloco desconta os minutos gravados, no dia em que começou e na faixa da matéria. É a única exceção à D21. Efeito aceito: se o tempo real difere do planejado, a exclusão muda o resto de hoje pela diferença.
- Decision: 2026-12-23 (agente, D42) — o teste "matéria retirada não entra em pesos, faltas nem ciclo" (`app/server/excluir.test.ts:263`) exigia o defeito. Com o cenário mantido, só o primeiro bloco de hoje muda: 30 min, 10 questões e 10 min de leitura. O resto continua comparado por igualdade.
- Decision: 2026-12-23 (agente, D43) — o campo "Tópico" fica na tela até salvar ou fechar o formulário, e a lista da aba não é relida. Com um só tópico no edital, "O assunto todo" grava o id dele (D1).
- Lugares apontados pela retrospectiva: `app/server/ciclo.ts:109` (`usadosDe`) e `app/server/cadastro.ts:213` (R1); `app/web/src/Registro.tsx:154` e `:261` (R2).
- Sugestões do revisor, não obrigatórias, testadas em 2026-12-23 em uma cópia:
  - R1, `HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL`: estudado mais pendente deu 120 min em 10 de 10 casos; em `npm test`, só o teste da D42 falhou.
  - R2, mostrar o campo quando houver `doServidor.topico`: cumpre BUG-07, mas não BUG-08, porque a recusa é limpa ao mudar o campo e ele some da tela.
- O registro de decisão de tecnologia (`decisao-tecnologia-e-dados.md`, linha "Concluído (D21)") ganha a exceção da D41 neste ticket.
- Risco medium: muda quanto o ciclo planeja no dia e o formulário do registro; não muda o banco nem os registros.
