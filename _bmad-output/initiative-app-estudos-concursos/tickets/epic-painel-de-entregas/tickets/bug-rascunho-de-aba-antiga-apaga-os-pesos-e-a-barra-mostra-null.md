---
id: 3
type: bug
title: "Rascunho de aba antiga apaga os pesos e a barra mostra null%"
parent: epic-painel-de-entregas
covers: [E05-REQ-02, E05-REQ-09, E05-REQ-10, E05-REQ-13, E05-REQ-14, E05-REQ-16, E05-REQ-17, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23]
invariants: [INV-3, INV-5, INV-11]
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/epic-painel-de-entregas-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: medium
severity: P2
---

# Rascunho de aba antiga apaga os pesos e a barra mostra null%

## Description

R1: uma aba esquecida no primeiro acesso ainda grava rascunho depois que o cadastro foi concluído em outra. O rascunho antigo apaga os pesos, e a barra vira "Edital fechado: null%". O mesmo caminho pode apagar a data da prova, a semana e os limites. O app deve recusar esse rascunho, avisar e levar à tela inicial. Se faltar peso por outro motivo, a barra deve mostrar o aviso de falha.

R2 e R5: só testes, sem mudança de código. R2 fixa que o tópico novo herda o registro de "O assunto todo". R5 cobre regras certas que hoje podem quebrar sem que um teste falhe.

## Reproduction

R1 foi reproduzido na tela pela retrospectiva, em 2026-12-24, com banco temporário:

1. Na aba 1, abra o primeiro acesso com matérias A e B, cada uma com tópicos e sem peso.
2. Por fora dessa aba, grave os pesos 30 e 10, a prova e a semana, conclua o cadastro e registre blocos que fechem tópicos, até a barra marcar 37%.
3. Na aba 1, mude o nome de uma matéria e saia do campo.

- Atual: o rascunho é gravado, os pesos somem do banco, a barra mostra "Edital fechado: null%", e a rota devolve `{"porcento":null}`.
- Esperado: nada muda no banco, a barra continua em 37%, e a aba 1 mostra "O cadastro foi concluído enquanto esta tela estava aberta."

## Cause Hypothesis

- O servidor aceita `modo: 'rascunho'` sem olhar se o cadastro já foi concluído, nas três seções. O rascunho aceita matéria sem peso, prova vazia e semana incompleta, e grava a seção inteira.
- A conta da barra divide pela soma dos pesos. Com a soma zero, o resultado é `NaN`, que vira `null` na resposta, e a tela o escreve como número.

## Acceptance Criteria

Rascunho depois da conclusão, no servidor (R1, D45):

- **BUG-01 (E05-REQ-21) — Recusa:** SE o cadastro estiver concluído, ENTÃO o servidor deve recusar com 422 o rascunho de edital, prova ou semana.
- **BUG-02 (E05-REQ-21) — Nada muda:** QUANDO recusar o rascunho, o servidor deve manter o banco igual.
- **BUG-03 (E05-REQ-21) — Motivo:** A recusa deve trazer em `erros` só "O cadastro foi concluído enquanto esta tela estava aberta."
- **BUG-04 (E05-REQ-21) — Ordem:** O servidor deve fazer essa recusa antes das outras conferências de conteúdo.
- **BUG-05 — Corpo malformado:** SE o corpo do rascunho for malformado, ENTÃO o servidor deve continuar a responder 400.
- **BUG-06 — Edição:** ENQUANTO o cadastro estiver concluído, o servidor deve continuar a gravar `modo: 'aba'`, como hoje.

Rascunho depois da conclusão, na tela (R1, D45):

- **BUG-07 (E05-REQ-22) — Aviso:** QUANDO o rascunho for recusado pela conclusão, a tela deve mostrar o aviso de "Telas e textos", em qualquer passo.
- **BUG-08 (E05-REQ-22) — Foco e digitado:** QUANDO o aviso aparecer, a tela deve manter o foco e tudo o que foi digitado.
- **BUG-09 (E05-REQ-22) — Um só aviso:** ENQUANTO este aviso estiver na tela, a tela não deve mostrar "Não consegui salvar." nem "Tentar de novo".
- **BUG-10 (E05-REQ-22) — Permanece:** QUANDO o usuário trocar de passo ou outra mudança for recusada, a tela deve manter o aviso.
- **BUG-11 (E05-REQ-22) — Concluir:** ENQUANTO o aviso estiver na tela, "Concluir cadastro" deve só levar o foco ao aviso, sem concluir nem sair.
- **BUG-12 (E05-REQ-22) — Saída:** QUANDO o usuário acionar "Ir para a tela inicial", o app deve ler o cadastro gravado e abrir a tela inicial, sem avisos.
- **BUG-13 (E05-REQ-22) — Descarte:** Depois dessa saída, "Editar cadastro" deve mostrar os dados gravados, sem o que foi digitado na aba antiga.
- **BUG-14 (E05-REQ-22) — Leitura falha:** SE essa leitura falhar, ENTÃO o app deve mostrar a tela "Não consegui abrir seu cadastro".
- **BUG-15 — Aba sem mudança:** SE nada foi mudado na aba antiga, ENTÃO "Concluir cadastro" deve seguir como hoje, sem este aviso: com o cadastro completo nela, abre a tela inicial; com faltas nela, mostra "Falta isto para concluir".
- **BUG-26 (E05-REQ-22) — Mudança durante a conclusão:** SE uma mudança feita nesta aba durante o pedido de "Concluir cadastro" dela for recusada pela conclusão, ENTÃO a tela deve ficar no passo 3, com o digitado, e levar o foco ao aviso, em vez de abrir a tela inicial.

Barra com peso faltando (R1, D46):

- **BUG-16 (E05-REQ-10, E05-REQ-23) — Aviso na barra:** SE o cadastro concluído estiver sem matéria ou tiver matéria sem peso, ENTÃO a barra deve mostrar "Não consegui calcular o edital fechado."
- **BUG-17 (E05-REQ-23) — Rota:** Nesse caso, `GET /api/edital-fechado` deve responder 200 com `{"porcento": null}`, seja qual for o número de tópicos fechados.
- **BUG-18 (E05-REQ-23) — Sem NaN:** A conta não deve devolver `NaN`, e a tela não deve escrever "null%" nem "NaN%".
- **BUG-19 (E05-REQ-10) — Volta:** QUANDO os pesos que faltam forem salvos em "Editar cadastro", o app deve mostrar a barra sem recarregar a página.
- **BUG-20 (E05-REQ-09) — Cadastro incompleto:** ENQUANTO o cadastro não estiver concluído, a barra deve continuar em 0%, com ou sem pesos.

Tópico novo e "O assunto todo" (R2, D44; só testes):

- **BUG-21 (E05-REQ-02) — Herda:** O app deve contar o registro de "O assunto todo" também para o tópico criado depois dele.
- **BUG-22 (E05-REQ-02) — Não herda:** O app não deve contar para o tópico novo o registro gravado com o id de outro tópico.

Testes e prova:

- **BUG-23 — Regras já certas:** SE uma regra da tabela "Regras já certas" for quebrada, ENTÃO `npm test` ou `npm run test:e2e` deve falhar.
- **BUG-24 — Testes de regressão:** QUANDO os testes novos rodarem sem a correção, os de BUG-01 a BUG-04, BUG-07 a BUG-14, BUG-16 a BUG-18 e BUG-26 devem falhar.
- **BUG-25 — Prova de que já está certo:** SE a reprodução de R1 passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar dos critérios dela.

## Telas e textos

O aviso fica onde fica "Não consegui salvar.", com o mesmo quadro e `role="alert"`:

| Parte | Texto |
| --- | --- |
| Título | "O cadastro foi concluído enquanto esta tela estava aberta." |
| Texto | "O que você acabou de mudar aqui não foi salvo. Para mudar o cadastro, vá para a tela inicial e use “Editar cadastro”." |
| Botão, no estilo de link | "Ir para a tela inicial" |

| Situação na aba antiga | O que o usuário vê |
| --- | --- |
| Muda algo no passo 1, 2 ou 3 | O aviso; o digitado e o foco ficam |
| "Não consegui salvar." já estava à vista | O aviso novo no lugar dele |
| Troca de passo, ou muda outra coisa | O aviso continua, um só |
| "Concluir cadastro" com o aviso à vista | Foco no aviso; nada é concluído |
| "Ir para a tela inicial" | Tela inicial, sem avisos, com o cadastro gravado |
| A leitura do cadastro falha | "Não consegui abrir seu cadastro", com "Tentar de novo" |
| Recarrega a página | Tela inicial com o cadastro gravado |
| "Concluir cadastro" sem ter mudado nada, com o cadastro completo na aba | Tela inicial, como hoje |
| "Concluir cadastro" sem ter mudado nada, com faltas na aba | "Falta isto para concluir", como hoje; o aviso vem na primeira mudança |
| Muda algo enquanto o "Concluir cadastro" desta aba é enviado | O aviso, com o foco nele; continua no passo 3 |

Barra: com peso faltando, "Não consegui calcular o edital fechado." no lugar do número e da faixa, como na história 1.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-5`, `INV-11`
- Must not change: banco e esquema; a edição por "Editar cadastro"; o primeiro acesso antes da conclusão; a conta da barra com todos os pesos; o texto da barra em falha.
- R2 e R5 não mudam código de produção. Se um teste deles mostrar um defeito, registre-o em `deferred-work.md` ou leve ao decisor.
- O app não junta as mudanças da aba antiga com o que está gravado, nem vai sozinho para a tela inicial.
- Fora deste ticket: R3, R4 e R6 da retrospectiva, em `deferred-work.md`; a edição do edital aberta em duas abas (R4 do épico 4).

## Verification

Hoje é quarta-feira, 23 de dezembro de 2026. "Edital A": A, peso 30, com um assunto de 3 tópicos (a1, a2, a3); B, peso 10, com 2 tópicos. "Edital X": A, peso 30, com o assunto x sem tópico e o assunto y com 1 tópico aberto; B, peso 10, com 1 tópico aberto.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01 a BUG-03 | Edital A concluído, com prova, semana e limites; rascunho de cada seção, uma por vez: edital sem pesos, prova vazia, semana vazia com limites vazios | 422 com o texto exato e único; cadastro, blocos do ciclo e registros iguais | Teste automático |
| BUG-04 | Cadastro concluído; rascunho com matéria sem nome e peso -1; prova passada; faixas sobrepostas | 422 só com o texto da conclusão | Teste automático |
| BUG-05 | Cadastro concluído; `modo` de rascunho com `edital` ou `semana` que não é lista | 400 | Teste negativo |
| BUG-06 | Cadastro concluído; salvar cada aba | 200, gravado | Testes já existentes |
| BUG-07, BUG-08 | Reprodução de R1, passo 1: mudar o nome e sair do campo com Tab | Aviso com os textos exatos; o nome digitado fica; o foco fica no campo seguinte; barra em 37%, e pesos iguais no banco | Teste e2e |
| BUG-07, BUG-10 | Passos 2 e 3: mudar a data; adicionar uma faixa; trocar de passo entre elas | O aviso aparece nos dois e fica na troca, um só; prova e semana iguais no banco | Teste e2e |
| BUG-09 | Servidor fora do ar: mudar algo, ver "Não consegui salvar."; com ele de volta e o cadastro concluído por fora, "Tentar de novo" | Só o aviso novo, sem "Tentar de novo" | Teste e2e |
| BUG-11 | Com o aviso à vista, "Concluir cadastro", com e sem faltas na aba | Foco no aviso; continua no passo 3; nenhum pedido de conclusão | Teste e2e |
| BUG-11 | A última mudança ainda está sendo enviada quando se aciona "Concluir cadastro", e é recusada | Aviso com o foco; continua no passo 3 | Teste e2e |
| BUG-12, BUG-13 | "Ir para a tela inicial"; depois "Editar cadastro" | Tela inicial sem avisos; nomes, pesos, prova e semana gravados | Teste e2e |
| BUG-14 | "Ir para a tela inicial" com a leitura falhando; "Tentar de novo" com ela de volta | "Não consegui abrir seu cadastro"; depois a tela inicial | Teste e2e |
| BUG-15 | Aba 1 com o cadastro completo e nada mudado; concluído por fora; "Concluir cadastro" | Tela inicial, sem o aviso | Teste e2e |
| BUG-15 | Aba 1 sem pesos e nada mudado; concluído por fora; "Concluir cadastro"; depois preencher um peso e sair do campo | "Falta isto para concluir", sem o aviso; depois o aviso, com o banco igual | Teste e2e |
| BUG-26 | Cadastro completo; "Concluir cadastro" com a resposta retida depois de gravada; mudar o limite de um dia, sem sair do campo; soltar a resposta | Aviso com o foco; passo 3, com o limite digitado; o limite do banco igual. "Ir para a tela inicial" abre a tela inicial | Teste e2e |
| BUG-16 a BUG-18 | Edital A concluído, com 0, 1 e todos os tópicos fechados; tirar no banco só o peso de B, depois os dois, depois todas as matérias | 200 com `{"porcento": null}` em todos | Teste automático |
| BUG-16, BUG-19 | Edital A concluído, 1 tópico de A fechado e pesos nulos no banco; abrir o app; salvar 30 e 10 em "Editar cadastro" | Aviso no lugar da barra, com a tela inicial e o painel funcionando; depois 25% sem recarregar | Teste e2e |
| BUG-20 | Cadastro não concluído, sem pesos, com um tópico que fecharia | 0% | Teste automático |
| BUG-21 | Edital X; "x" com 10 novas e 8 limpas; criar 4 tópicos em x | 37%; depois 60% | Teste automático |
| BUG-21 | Em seguida, 10 novas e 5 limpas em um dos novos; ou, no lugar disso, em "O assunto todo" | 45%; ou 0% | Teste automático |
| BUG-21 | Edital X; "x" com 10 novas e 8 limpas, depois 10 e 5; criar 1 tópico em x | O tópico nasce aberto; 0% | Teste automático |
| BUG-22 | A, peso 30, com um assunto de 1 tópico; B, peso 10, aberto; 10 novas e 8 limpas gravadas com o id do tópico; criar outro no assunto | 75%; depois 37%, com o novo aberto | Teste automático |

Regras já certas (R5), cada uma com um teste que falhe se ela for quebrada:

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-23, E05-REQ-13, 14 | Edital A com o assunto d (tópico d1) a mais em A; a1 com 10 novas e 7 limpas, d1 com 14 e 7; retirar o assunto d | A: 1 de 3 tópicos, "70% em 10 questões"; retirados: "50% em 14 questões"; total: 58% em 24 | Teste automático |
| BUG-23, E05-REQ-13, 14 | Em seguida, retirar o tópico a1, com o assunto dele no edital | A: 0 de 2 tópicos, ainda "70% em 10 questões"; retirados iguais | Teste automático |
| BUG-23, E05-REQ-14 | O primeiro desses casos, na tela | Linha "Itens retirados do edital" com "50% em 14 questões" | Teste e2e |
| BUG-23, E05-REQ-20 | Primeiro registro há 2 semanas, só de leitura; e, à parte, de item retirado do edital | "Semana anterior" volta 2 semanas e para, nos dois casos | Teste automático |
| BUG-23, E05-REQ-14 | 29 limpas em 100 novas | "29% em 100 questões", não 28% | Teste automático |
| BUG-23, E05-REQ-17 | Dia com limite zero, cadastro já concluído, e 40 min feitos | Previsto zero no dia; texto "40 min", sem "de"; os 40 min entram no feito da semana | Teste automático |
| BUG-23, E05-REQ-19 | Relógio em domingo, 27 de dezembro, 23:30, no fuso de São Paulo (segunda-feira em UTC); pedir `GET /api/entregas` | Semana de 21 a 27 de dezembro | Teste automático |
| BUG-23, E05-REQ-16 | Painel aberto; "Semana anterior" com só esse pedido falhando; "Tentar de novo" | Aviso de falha; depois a semana pedida, não a atual | Teste e2e |
| BUG-23, E05-REQ-20 | "Semana anterior" duas vezes, com a primeira resposta chegando depois da segunda | Fica na semana da segunda resposta | Teste e2e |
| BUG-23, E05-REQ-13 | Salvar o registro com a resposta retida, abrir "Minhas entregas" e soltar a resposta | Os totais passam a contar o bloco, sem recarregar | Teste e2e |
| BUG-23, E05-REQ-02 | Edital A, com a revisão do assunto de A vencida; registrar a revisão com "O assunto todo" pré-escolhido, 10 novas e 7 limpas | Os 3 tópicos fecham; barra em 75% | Teste automático ou e2e |
| BUG-23, BUG-24 | Rodar os testes novos sem a correção; quebrar as regras desta tabela, uma por vez | O teste correspondente falha; com a regra de volta, passa | Execução registrada no plano |

No caso da falha na troca de semana, o teste não deve exigir que as entregas sumam da tela: isso é R3, ainda por decidir.

Verify: Com o cadastro concluído em outra aba, mudar o nome de uma matéria na aba antiga mostra o aviso, mantém pesos, prova e semana gravados, e a barra continua em 37%. `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/epic-painel-de-entregas.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/epic-painel-de-entregas-retrospective.md, section Findings (R1, R2 e R5)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/decisoes-autonomas.md (D44 a D48)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D1)
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md#estados-por-tela

## Notes

- Decision: 2026-12-24 (agente, D44) — o tópico criado depois herda o registro de "O assunto todo", bom ou ruim. Só o registro com tópico nulo é herdado. O código não muda; entra o teste.
- Decision: 2026-12-24 (agente, D45) — com o cadastro concluído, o servidor recusa o rascunho das três seções. A tela avisa, mantém o digitado e o foco, e oferece só "Ir para a tela inicial", que descarta o digitado na aba antiga.
- Decision: 2026-12-24 (agente, D46) — com o cadastro concluído e sem matéria, ou com qualquer matéria sem peso, a barra mostra o aviso que já existe. A rota responde 200 com `null`, e a barra o trata como falha.
- Decision: 2026-12-24 (agente, D47) — aba antiga sem mudança e com faltas nela: "Concluir cadastro" mostra "Falta isto para concluir", como hoje. O aviso da D45 vem na primeira mudança recusada.
- Decision: 2026-12-24 (agente, D48) — a mudança feita durante o "Concluir cadastro" desta aba, e recusada, mostra o aviso da D45 em vez de abrir a tela inicial. Vale também para o campo ainda com foco.
- Lugares apontados: `app/server/cadastro.ts` (`salvarEdital`, `salvarProva`, `salvarSemana`); `app/shared/entregas.ts` (`porcentoFechado`); `app/server/entregas.ts` (`editalFechado`); `app/web/src/App.tsx` (`fila`, `abrir`, `concluirCadastro`, `limparAvisos`, `avisos`); `app/web/src/Barra.tsx`.
- A tela recebe o 422 só como lista de textos e hoje trata qualquer recusa do rascunho como "Não consegui salvar.". Ela precisa distinguir esta das outras.
- Conferido em 2026-12-24, em uma cópia do código: com a recusa no servidor e o nulo na conta, os 246 testes de `npm test` passam sem mudança. Os números de BUG-16 (com 1 tópico fechado), BUG-21, BUG-22, das retiradas e de 29 em 100 saíram das funções reais. Os e2e não foram rodados nessa cópia.
- O teste da revisão usa a sessão da história 6.2, que já está nesta branch (`937d78d`).
- Risco medium: muda o que o servidor aceita no cadastro e a métrica-mãe em um caso raro; não muda o banco. A severidade é P2 porque a perda de pesos exige uma aba esquecida no primeiro acesso.
