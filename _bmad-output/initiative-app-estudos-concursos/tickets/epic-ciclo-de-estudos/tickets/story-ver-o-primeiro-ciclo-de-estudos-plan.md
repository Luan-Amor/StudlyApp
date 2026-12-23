---
title: 'Ver o primeiro ciclo de estudos'
type: feature
ticket: '1'
created: '2026-12-23'
status: built
baseline_revision: '8a55b9b7c8ce422fbbf2ab7cd3391a2f876354f6'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-ver-o-primeiro-ciclo-de-estudos.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18

**Problem:** O cadastro termina numa tela inicial vazia: o app não sabe quanto o usuário quer estudar por dia nem diz o que estudar.

**Approach:** O cadastro ganha o limite de estudo de cada dia. Ao concluir (ou ao preencher os limites que faltavam num cadastro antigo), o app monta e grava o 1º ciclo, e "Meu ciclo" o mostra por dia.

## Boundaries & Constraints

**Always:**
- As demais regras do cadastro (história 1.2) e os dados já cadastrados ficam intactos; a migração do banco só acrescenta.
- Tela e servidor recusam os mesmos limites, com o mesmo motivo.
- Concluir e gravar o ciclo é uma transação só: ou os dois acontecem, ou nenhum.
- `schema.sql` e `decisao-tecnologia-e-dados.md` mudam juntos.
- "Meu ciclo" segue componentes e tom de DESIGN.md e EXPERIENCE.md.
- Decisão (usuário, 2026-12-23): SE nenhum dia da semana chegar a 15 min de estudo, ENTÃO o app deve impedir a conclusão, e o salvamento dos limites, e explicar o motivo.
- Decisão (usuário, 2026-12-23): SE nenhum bloco específico couber em dia algum, ou não houver específicas, ENTÃO o ciclo deve ter 7 dias só com a base; havendo específicas que não couberam, "Meu ciclo" deve avisar e sugerir aumentar o limite de algum dia.
- Decisão (usuário, 2026-12-23): SE as duas faixas ficarem abaixo de 15 min num dia de 15 min ou mais, ENTÃO a de parte maior deve receber todo o tempo; no empate, a base.

**Never:**
- Atraso, refazer o ciclo na edição, ciclo seguinte, fórmula peso × (1 − acerto) e data da prova passada: história 2.2.
- Ocupar o espaço do "Próximo bloco" na tela inicial ou criar botão Começar (épico 3).
- Encaixar blocos em horários do dia.

## I/O & Edge-Case Matrix

Edital de teste: base Português 20 e Raciocínio Lógico 10; específicas Constitucional 40, Administrativo 20 e Informática 10. Sem registros; tempo livre maior que o limite, salvo indicação.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-01 | Persistência | Sete limites salvos; app reiniciado | Os sete valores iguais | — |
| E02-REQ-01 | Inválido | −1, "abc", 25 h | Cada um recusado com motivo; o último válido continua salvo | Campo marcado e texto ao lado |
| E02-REQ-02 | Falta | Terça sem limite; depois sete zeros | Conclusão bloqueada nos dois casos | Item na lista de faltas leva ao campo |
| E02-REQ-03 | Tempo do dia | Limite 4 h, 2 h livres | 120 min planejados | — |
| E02-REQ-04 | Cadastro antigo | Banco v1 concluído, sem limites | "Meu ciclo" pede os limites; ao salvar, mostra o ciclo | Cadastro intacto |
| E02-REQ-06/08/10 | Dia longo | 4 h | Base 2 × 36 min, 12 questões; específicas 3 × 56 min, 19 questões | — |
| E02-REQ-09/10 | Dia curto | 1 h | Base 18 min, 10 questões; específica 42 min, 14 questões | — |
| E02-REQ-07 | Piso | 40 min (base daria 12) | Só um bloco específico: 40 min, 13 questões | — |
| E02-REQ-07 | Sem blocos | 10 min; zero | Nenhum bloco no dia | — |
| E02-REQ-02 | Semana curta demais | Todos os dias com menos de 15 min de estudo | Conclusão bloqueada, com o motivo | Item na lista de faltas |
| E02-REQ-07 | Duas partes curtas | 20 min (base 6, específicas 14) | Um bloco específico de 20 min; com partes iguais, um da base | — |
| E02-REQ-06/07 | Específicas não cabem | Base peso 60, específica peso 10, 1 h por dia | 7 dias só com a base e aviso em "Meu ciclo" | — |
| E02-REQ-06 | Só base | Nenhuma matéria específica | 7 dias só com a base, sem aviso | — |
| E02-REQ-06 | Faixa única | Nenhuma matéria base | Todo o tempo nas específicas | — |
| E02-REQ-11/13 | Rotação | Edital de teste | 4 Constitucional, 2 Administrativo, 1 Informática; estreia nessa ordem | — |
| E02-REQ-12 | Base | Seis blocos seguidos | 4 Português, 2 Raciocínio Lógico | — |
| E02-REQ-14/15 | Assunto | Constitucional com 3 assuntos, 4 blocos | Assuntos 1, 2, 3 e 1; com registros, o de menor acerto limpo primeiro | — |
| E02-REQ-16/18 | Leitura | 1º e 2º bloco do mesmo assunto, 42 min | O 1º mostra 14 min de leitura; o 2º não mostra | — |
| E02-REQ-05/17 | Conclusão | Cadastro concluído pela tela | Link na tela inicial abre "Meu ciclo" com as duas faixas a partir de hoje | — |

</frozen-after-approval>

## Code Map

- `app/server/db/schema.sql`, `app/server/db/open.ts` -- esquema idempotente aplicado em `openDb` numa transação; `SCHEMA_VERSION = 1`, sem migração ainda. `bloco_planejado` existe e nada o grava; não guarda dia nem leitura.
- `app/shared/cadastro.ts` -- regras únicas de tela e servidor. Reusar `minutosLivres`, `ordenarDias`, `NOME_DIA`, `hojeLocal`, `duracao`, `plural`; seguir o padrão `pesoNumero`/`pesoErro`. `faltas()`, `Alvo`, `Cadastro` e `CadastroRegra` ganham limites.
- `app/server/cadastro.ts` -- `lerCadastro`, `salvarSemana` (substitui faixas), `concluir` (sem transação hoje), `transacao` (não aninha: `BEGIN IMMEDIATE`), `protegido`.
- `app/server/index.ts` -- `rotaCadastro`; acrescentar `GET /api/ciclo` no mesmo estilo.
- `app/web/src/api.ts` -- `Dados`, `deCadastro`, `regra`, `assinatura`, `api`. Par texto digitado/último válido: imitar `pesoTexto`/`peso`.
- `app/web/src/App.tsx` -- `Vista` (sem roteador), envio da `Fila`, `irFalta`, `salvarAba`, `descartar`, `concluirCadastro`. `Semana.tsx` recebe o painel de limites; `Inicio.tsx`, o link.
- Testes que concluem ou salvam a aba Semana-tipo sem limites passam a ser recusados: ajustar `server/cadastro.test.ts`, `server/index.test.ts`, `shared/cadastro.test.ts` e, em `e2e/cadastro.spec.ts`, `semear` e os fluxos pela tela. Não afrouxar as demais asserções.

## Tasks & Acceptance

**Execution:**
- [x] `app/server/db/schema.sql`, `app/server/db/open.ts` -- versão 2: tabela `limite_dia` (`dia_semana` 0–6 chave, `minutos` 0–1440); `bloco_planejado` ganha `dia` e `leitura_min`; migrar v1 com `ALTER TABLE` na mesma transação -- guardar limites e ciclo sem tocar nos dados.
- [x] `app/shared/cadastro.ts` + teste -- ler e recusar limite, faltas de limite, tempo de estudo do dia -- uma regra para os dois lados.
- [x] `app/shared/ciclo.ts` + teste -- montagem pura do ciclo (edital, tempo por dia da semana, hoje, acerto e histórico por assunto → blocos) e `questoes(min)` -- cobre a matriz sem banco.
- [x] `app/server/ciclo.ts`, `app/server/cadastro.ts`, `app/server/index.ts` + testes -- gravar limites com a semana, gerar o ciclo em `concluir` e ao salvar limites que faltavam, `GET /api/ciclo` -- inclui teste com banco v1 real criado pelo esquema antigo.
- [x] `app/web/src/Limites.tsx`, `Semana.tsx`, `api.ts`, `App.tsx`, `styles.css` -- sete campos de limite no passo e na aba, com recusa, faltas e "(não salvo)".
- [x] `app/web/src/MeuCiclo.tsx`, `Inicio.tsx`, `App.tsx` -- blocos por dia com total por faixa; estados abrindo, falha e sem limites (reusa `Limites`).
- [x] `app/e2e/*.spec.ts` -- ajustar os fluxos e cobrir E02-REQ-01, 02, 04, 05 e 17 pela tela.
- [x] `decisao-tecnologia-e-dados.md`, `EXPERIENCE.md`, `README.md` -- modelo v2; limite na lista do que completa o cadastro.

**Acceptance Criteria:**
- E02-REQ-04: QUANDO um banco v1 for aberto, o app deve manter edital, prova, semana e conclusão iguais.
- E02-REQ-05: SE a gravação do ciclo falhar, ENTÃO o cadastro deve continuar não concluído.
- E02-REQ-13: O app deve mostrar os blocos da base antes dos específicos em cada dia.
- E02-REQ-18: "Meu ciclo" deve mostrar matéria, assunto, faixa, duração e questões em cada bloco.

## Implementation Notes

- 2026-12-23: migração conferida numa cópia do banco real: versão 1 → 2, tabelas iguais, integridade ok, original com o mesmo checksum. O banco real ainda não tem cadastro; a migração com dados é provada só pelo banco v1 de teste (`app/server/ciclo.test.ts`).
- Assunto sem registro conta como acerto 0. Semana gravada pela API sem `limites` mantém os salvos.
- `app/server/db/schema-v1.fixture.sql` é a cópia congelada do esquema antigo, só para testes.
- Verificação final: typecheck sem erros; 55 testes de servidor e regras; 19 e2e.

## Plan Change Log

## Review Triage Log

**2026-12-23, passe 1 (quick):** high 0, medium 1, low 1, false 1, maybe-false 0.

| Achado | Veredito | Rota | Evidência |
|---|---|---|---|
| Aviso "específicas não couberam" some ao aumentar um limite, com o ciclo ainda só da base | medium | patch | Confirmado: `lerCiclo` recalculava pelos limites atuais. Agora lê as faixas do ciclo gravado; teste estendido. |
| Salvar a Semana-tipo monta ciclo novo quando não resta bloco algum (todas as matérias planejadas excluídas) | low | rejeitado | Confirmado, mas raro; restringir a "faltavam limites" deixaria o usuário sem ciclo até a 2.2, que refaz o ciclo na edição. |
| Sem registro da conferência da migração no banco real | false | rejeitado | Não é defeito do código; a conferência foi feita e está em Implementation Notes. |

## Design Notes

- **Campo do limite:** um texto por dia, em horas: `4`, `1,5`, `1h30`, `1:30`, `40min`, `0`. O app escreve ao lado o que entendeu ("1 h 30 min", "sem estudo"). Número sem unidade é hora; a recusa de "40" ensina a escrever "40 min".
- **Rotação:** rodízio ponderado suave, com desempate por prioridade e depois ordem do edital. Pesos 4/2/1 dão C A C I C A C: espalha as matérias e garante a estreia em ordem. A base usa o mesmo rodízio, com a prioridade como peso, contínuo entre os dias.
- **Prioridade:** a montagem recebe `prioridade` pronta; aqui ela é o peso (decisão do épico). A 2.2 só troca o valor passado.
- **Fim do ciclo:** o último dia pode ter menos blocos específicos que o tempo permite, porque o número por matéria é exato; o resto do dia fica para o ciclo seguinte (2.2). A base recebe a dose normal.
- **Teto técnico:** a montagem para em 366 dias, para um peso digitado errado não travar o app.
- **Gravado × calculado:** grava `dia`, `duracao_min` e `leitura_min` (> 0 = assunto novo); questões saem de `questoes(duracao_min)`. `atividade` é sempre `questoes`.

## Verification

**Commands:**
- `cd app && npm test` -- expected: tudo passa, incluindo a matriz
- `cd app && npm run typecheck` -- expected: sem erros
- `cd app && npm run test:e2e` -- expected: tudo passa

**Manual checks (if no CLI):**
- Copiar o banco real (`studly.db`, `-wal`, `-shm`) para uma pasta temporária, abrir a cópia com o app novo e comparar edital, prova, semana e conclusão com o original. Nunca abrir o original.
