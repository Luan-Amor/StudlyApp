---
title: 'Corrigir o registro recém-salvo'
type: feature
ticket: '3'
created: '2026-12-23'
status: built
baseline_revision: '44d1e560227c43420c8d242ddbb6f7977efc64c6'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-corrigir-o-registro-recem-salvo.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/research-corrigir-o-registro-recem-salvo/research-corrigir-o-registro-recem-salvo.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-30, INV-9

**Problem:** Quem percebe no resumo que digitou errado não tem como corrigir: o registro errado fica nos dias estudados e na prioridade do ciclo.

**Approach:** O resumo ganha "Corrigir registro". O servidor apaga a sessão, põe o bloco em andamento com o mesmo início e volta o ciclo, numa só transação; a tela reabre o formulário com os valores gravados. Esquema 6: `ciclo.bloco_ate`. Textos da história valem ao pé da letra; onde a pesquisa diverge, valem D31 a D34.

## Boundaries & Constraints

**Always:**
- INV-9 (atraso desloca): nenhum bloco pendente de antes some nem muda de posição por causa da correção.
- Tudo ou nada: uma transação; recusa não grava a correção.
- Registros de outras sessões e blocos feitos de outros registros ficam iguais.
- A migração só acrescenta a coluna. O registro de decisão de tecnologia muda junto.
- "Começar" continua o único botão primário; "Corrigir registro" é secundário.
- Testes e execuções manuais só com banco temporário.

**Never:**
- Lista de registros ou correção depois que o resumo saiu da tela; lembrete, título da aba ou notificação (4.4).
- Mudar a montagem do ciclo (`shared/ciclo.ts`) ou as regras de registrar, começar e desfazer.
- Dependência npm nova. Afrouxar, pular ou apagar teste; teste que compara a tabela `ciclo` inteira de banco migrado só ganha `bloco_ate: 0`.

## I/O & Edge-Case Matrix

A tabela de Verification da história, inteira, faz parte desta matriz. As linhas abaixo são as que decidem dados.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-25 | Meio do ciclo | Concluído, mesmo dia | Todos os blocos iguais aos de antes de salvar; sessão apagada | — |
| E04-REQ-25, INV-9 | Ciclo novo | Última específica; cadastros sorteados, com e sem sobra da base, parciais e registro no dia seguinte | Ciclo retirado; todas as colunas e ids dos blocos iguais; registros alheios iguais; salvar de novo gera o ciclo com os números novos | — |
| E04-REQ-25, INV-9 | Parcial | 5 questões, com leitura | Duração, leitura, dia e início de antes; só base a mais no fim da base | — |
| E04-REQ-25 | Edição depois de concluído | Peso mudado, ciclo novo já gerado | Ciclo novo retirado; pendentes refeitos com o peso novo | — |
| E04-REQ-26 | Recusas | Sessão não é a última; bloco apagado; outro em andamento; parcial e edição; parcial pendente sem plano no pedido | Nada muda; estado atual | aviso `cicloMudou` |
| E04-REQ-26 | Repetido | Bloco já em andamento com o mesmo id e início | Estado, sem aviso, nada gravado | — |
| E04-REQ-26 | Forma errada | `duracao` 0 ou fracionária; `leitura` negativa ou maior que a duração; `dia` inválido; `id` ou `iniciadoEm` do tipo errado | Nada muda | 400 |
| E04-REQ-25 | Falha no meio | Gatilhos que abortam em pontos diferentes da correção | Registro, bloco e ciclo iguais | 500 |
| E04-REQ-24 | Resumo sem correção | Sem hora de início; parcial de assunto retirado, também com o cadastro incompleto; bloco apagado | Resposta sem o campo `corrigir` | — |
| E04-REQ-30 | Migração | Bancos dos esquemas 1 a 5 | Versão 6; dados iguais; `bloco_ate` 0 | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `server/db/open.ts` -- `SCHEMA_VERSION`, `MIGRACOES`. `schema.sql` roda **antes** das migrações: em banco das versões 1 e 2 a tabela `ciclo` nasce ali, já com a coluna nova, e o `ALTER TABLE` da 6 falharia por coluna repetida. Só alterar banco vindo da versão 3 ou maior.
- `server/db/schema.sql` -- `ciclo`. `schema-v4.fixture.sql` -- modelo do cabeçalho do fixture.
- `server/ciclo.ts` -- `gerarCiclo` (166), `refazerCiclo` (207), `planejar`, `atualizarCiclo`, `pronto`, `soBase`, `cicloAtual`: a volta do ciclo fica aqui.
- `server/registro.ts` -- `buscarSessao` (aceita `bloco_id` nulo: não serve para achar a sessão a corrigir), `Sessao`, `resumoDe`, `registrar`.
- `server/proximo.ts` -- `emAndamento`, `lerEstado`, `objeto`, `textoOuNulo`; `desfazer` é o modelo de conferir e gravar.
- `server/index.ts` -- `ACOES`; `rotaProximo` já dá 400, 405 e 500.
- `shared/proximo.ts` -- `EstadoProximo`, `AvisoProximo`, `Proximo`. `shared/registro.ts` -- `Resumo`, `NOVAS_MIN`. `shared/cadastro.ts` -- `dataValida`.
- `web/src/Inicio.tsx` -- `pedir`, `conferirEnviado`, `agir`, `abrirRegistro`, `salvarRegistro`, resumo (366). `web/src/Registro.tsx` -- `Enviado`, `Rascunho`, `guardarRascunho`, `ID_FEITAS`. `web/src/api.ts` -- `pedirProximo`.
- Testes: `server/registro.test.ts` (`com`, `iniciar`, `forcar`, `pedido`, `reg`, `banco`, `sorteio`, `editar`; falha por `TRIGGER` em 461; sorteio em 523), `server/ciclo.test.ts` (migrações, `comRetirada`), `e2e/registro.spec.ts` (`perderResposta`, `emCurso`, abas por `context`).

## Tasks & Acceptance

**Execution:**
- [x] `app/server/db/schema-v5.fixture.sql` -- congelar o `schema.sql` atual, com o cabeçalho "SÓ PARA TESTES" dos outros -- antes de mudar `schema.sql`.
- [x] `app/server/db/schema.sql`, `app/server/db/open.ts`, `app/server/ciclo.test.ts` -- esquema 6 e teste da migração do 5.
- [x] `app/shared/proximo.ts`, `app/shared/registro.ts`, `app/server/proximo.ts` -- `dia` no estado `andamento`; `Resumo.corrigir?`; aviso `cicloMudou`; tipo do pedido e do plano; valores lidos na resposta da correção.
- [x] `app/server/ciclo.ts` -- gravar e zerar `bloco_ate`; voltar o ciclo.
- [x] `app/server/registro.ts`, `app/server/index.ts`, `app/server/registro.test.ts` -- `corrigir` e `POST /api/proximo/corrigir`; um teste por linha automática da história e da matriz, com sorteio.
- [x] `app/web/src/api.ts`, `app/web/src/Registro.tsx`, `app/web/src/Inicio.tsx`, `app/web/src/styles.css` -- botão, plano guardado com o envio, rascunho preenchido, foco e avisos.
- [x] `app/e2e/registro.spec.ts` -- linhas e2e da história e as regras de tela sem outro teste (botão ausente).
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- `schema_version` e texto para 6, `ciclo.bloco_ate`, correção do registro (D17, D31 a D34).

**Acceptance Criteria:**
- E04-REQ-24: WHILE o resumo estiver na tela, sem bloco em andamento nela e com os dados para corrigir, the system shall mostrar "Corrigir registro" como botão secundário no painel do resumo.
- E04-REQ-24: WHEN "Corrigir registro" der certo, the system shall tirar o resumo, abrir o formulário com os valores gravados e pôr o foco em "Questões feitas".
- E04-REQ-24: IF o usuário acionar "Voltar" ou recarregar depois de corrigir, THEN the system shall manter o bloco em andamento e os valores.
- E04-REQ-26: IF o pedido falhar, THEN the system shall manter o resumo e o botão, com foco nele, mostrar a mensagem de falha e aceitar nova tentativa.
- E04-REQ-26: IF a correção for recusada, THEN the system shall mostrar o aviso, manter o resumo e descartar o rascunho que ela criou.

## Implementation Notes

- `voltarCiclo` (`server/ciclo.ts`) faz o passo da D31; `corrigir` (`server/registro.ts`) confere, apaga a sessão e repõe o bloco.
- A resposta da correção traz `corrigido`, com os valores lidos antes de apagar. No pedido repetido ele não vem, e vale o rascunho.
- `refazerCiclo` zera `bloco_ate` do ciclo atual no fim, nos dois ramos, só se mudou o que o ciclo lê.
- Correção recusada: o plano não dizia onde fica o foco. Vai ao título, como nas outras ações com aviso.
- O sorteio põe o ciclo em dia antes de fotografar o banco, como faz a tela. O registro no dia seguinte sem essa leitura tem teste próprio.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass

- verdicts: 24 findings — high 0, medium 6, low 10, false 8, maybe-false 0
- findings:
  - `[low]` `[reject]` Aviso "O registro ficou como estava" quando a sessão já não existe — real, mas exige corrigir e depois desfazer o início em outra aba, com o resumo ainda nesta; distinguir o caso pede aviso e texto novos.
  - `[false]` `[reject]` Botão continua depois de recusa definitiva — E04-REQ-24 manda mostrá-lo enquanto o resumo estiver na tela sem outro bloco em andamento; a D34 lista os casos em que some.
  - `[low]` `[reject]` "Como você começou?" volta "Direto" em sessão de 1 min — nesse caso a leitura não é gravada, e a D33 manda usar os valores gravados; guardar a escolha pediria mais um dado.
  - `[low]` `[reject]` Pedido repetido abre com os valores desta aba — exige duas abas com a mesma sessão e a outra já no formulário; a D33 prevê o rascunho nesse caso.
  - `[low]` `[reject]` Resumo com números velhos depois de outra aba corrigir — nenhuma tela do app se atualiza entre abas, e corrigir traz os números certos.
  - `[low]` `[reject]` A tela não diz que o clique apaga o registro — comportamento decidido na D17 e escrito nas Notes; os textos são os da história.
  - `[false]` `[reject]` Pendentes apagados sem refazer com o cadastro incompleto — salvar o que falta chama `refazerCiclo` com `lido` nulo, que gera todos de novo.
  - `[medium]` `[patch]` O sorteio do parcial compara cada faixa em separado — agora compara a sequência inteira, menos a base a mais, que tem de vir no fim da base; nenhuma diferença.
  - `[low]` `[reject]` Correção depois de o tópico sair do edital sem teste — o rascunho leva o tópico, com teste, e o formulário com tópico retirado já tem e2e da 4.2.
  - `[false]` `[reject]` Assunto retirado deixaria o formulário travado — o campo "Tópico" aparece com "O assunto todo" para escolher, e o servidor aceita tópico nulo.
  - `[medium]` `[patch]` Ciclo só da base sem gerar: sem explicação nem teste — comentário, documento e teste novos; sem a regra, o teste falha.
  - `[low]` `[reject]` Espera fixa de 200 ms no e2e do clique duplo — padrão do arquivo; o segundo clique já aconteceu quando a espera começa.
  - `[low]` `[reject]` Sessão já apagada por outra aba — mesmo caso do primeiro achado.
  - `[low]` `[reject]` Resposta perdida depois de outra aba salvar valores novos — mesmo caso do pedido repetido.
  - `[medium]` `[patch]` Regra do ciclo só da base sem teste — mesma correção, acima.
  - `[medium]` `[patch]` Limpeza final sem teste — caso novo corrigindo no dia seguinte, com sobra menor que a dose do dia; sem a limpeza, falha.
  - `[low]` `[reject]` Começo diferente em sessão de 1 min — mesmo caso, acima.
  - `[false]` `[reject]` A recusa pode pôr o ciclo em dia — é o que toda leitura e ação da tela inicial faz; a correção não grava nada.
  - `[false]` `[reject]` Com `bloco_ate` 0 os pendentes não são os mesmos — é o que a D31 decide.
  - `[medium]` `[patch]` Posição entre faixas no parcial não conferida — mesma correção do sorteio, acima.
  - `[medium]` `[patch]` Registro no dia seguinte só testado com o ciclo já em dia — o teste da limpeza cobre também o registro sem ler o estado antes.
  - `[false]` `[reject]` Dois casos de "sem botão" só no servidor — a história pede teste automático, que existe; a falta do campo tira o botão.
  - `[false]` `[reject]` "Registra outro" e "exclui a matéria" só no servidor — a história pede teste negativo, que existe; a tela trata todo `cicloMudou` igual.
  - `[false]` `[reject]` Ciclo novo sem teste no navegador — a história pede teste automático, que existe.

## Design Notes

**Pedido:** `{ id, iniciadoEm, plano }`, `iniciadoEm` texto, `plano` nulo ou `{ duracao, leitura, dia }`. O plano só é usado se o bloco está pendente; pendente com plano nulo é recusa, não 400.

**Ordem em `corrigir`, na transação:** (1) mesmo bloco já em andamento com o mesmo início: estado, sem aviso. (2) Recusa se: outro em andamento; bloco inexistente; nenhuma linha com `bloco_id` **e** `iniciado_em` iguais; a sessão não tem o maior `registro_bloco.id`; bloco pendente com `assunto_id` nulo. (3) Ler os valores da sessão. (4) Apagar os registros; bloco em andamento com o mesmo início; se estava pendente, repor o plano. (5) Voltar o ciclo.

**Voltar o ciclo (D31):** `a` = menor id da sessão apagada. Se há `ciclo.registro_ate >= a`: `teto` = menor `bloco_ate` desses ciclos; apagar pendentes de id > `teto`; passar os outros ao ciclo de maior id com `registro_ate < a`; apagar os ciclos (só depois dos blocos: a chave não tem ação); se `pronto`, `planejar`, com `gerar` só se `teto` é 0 e o ciclo não é só da base; se `teto` > 0, apagar **de novo** os pendentes de id > `teto`. Sem essa limpeza final sobram blocos da base quando o registro é do dia seguinte. Se não há esse ciclo: `atualizarCiclo`, com `replanejar` só no parcial.

**`bloco_ate`:** o maior `bloco_planejado.id`, lido antes de criar os blocos do ciclo. `refazerCiclo` o zera quando a edição mudou o que o ciclo lê (`lidoPeloCiclo`). Isso vale nos dois ramos: o que refaz os pendentes e o que gera o ciclo seguinte porque o anterior já tinha terminado. Se só a data da prova mudou, o valor gravado fica.

**`Resumo.corrigir`:** `{ id, iniciadoEm, tempo, comeco, topico }`, só se o pedido trazia hora, a sessão tem esse `bloco_id` e o bloco está feito, ou pendente com assunto. Com o cadastro incompleto, o parcial de assunto retirado mantém o vínculo, mas o bloco fica sem assunto: também não traz o campo.

**Tela:**
- `plano` entra em `Enviado` antes do envio e segue com o resumo na memória, por `salvarRegistro` e por `conferirEnviado`. Parcial (`novas < NOVAS_MIN`) sem plano: sem botão.
- O botão some sempre que a tela é `andamento`; o resumo sai se o bloco em andamento, em qualquer resposta, é o dele (mesmo id e início). Se for outro, o resumo segue a D30.
- O rascunho corrigido, com `aberto: true`, vai para `sessionStorage` e para o estado antes do envio: o registro é apagado na hora, e a resposta pode se perder. Tempo em minutos, como texto. A resposta traz os valores lidos antes de apagar, e eles prevalecem; no pedido repetido, sem valores, fica o rascunho.
- `pedir` já descarta o rascunho quando o bloco dele não está em andamento: serve para a recusa.
- Clique duplo: mesma guarda de `agir`.
- `role="status"` só em volta do texto do resumo, sempre na página; o botão fica no mesmo painel, fora dela, para o anúncio não o ler como texto.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Auto Run Result

Status: built

**Resumo:** o resumo do registro ganhou "Corrigir registro". O servidor apaga a sessão, põe o bloco em andamento com o mesmo início e devolve o ciclo, tudo ou nada; o formulário reabre com os valores gravados. Esquema 6, com `ciclo.bloco_ate`.

**Arquivos:**
- `app/server/db/schema.sql`, `app/server/db/open.ts`, `app/server/db/schema-v5.fixture.sql` — esquema 6, migração e banco de exemplo do 5
- `app/server/ciclo.ts` — `bloco_ate` e a volta do ciclo
- `app/server/registro.ts`, `app/server/proximo.ts`, `app/server/index.ts` — correção, dados do resumo, `dia` no estado e rota
- `app/shared/proximo.ts`, `app/shared/registro.ts` — tipos e aviso
- `app/web/src/Inicio.tsx`, `app/web/src/Registro.tsx`, `app/web/src/api.ts`, `app/web/src/styles.css` — botão, plano guardado, rascunho e foco
- `app/server/ciclo.test.ts`, `app/server/registro.test.ts`, `app/e2e/registro.spec.ts` — testes
- `decisao-tecnologia-e-dados.md` — esquema 6 e correção do registro

**Revisão:** 24 achados: 6 corrigidos em 3 correções (todas médias, de teste e comentário), nenhum adiado e 18 rejeitados. O motivo de cada rejeição está no Review Triage Log.

**Nova revisão recomendada:** não. As 3 correções médias só acrescentaram testes e comentários, sem mudar o código do app, e não deixaram risco a nomear.

**Verificação** (em `app/`, depois das correções):
- `npm test`: 195 de 195
- `npm run typecheck`: sem erros
- `npm run test:e2e`: 81 de 81

**Riscos restantes:**
- Se outra aba corrigiu a mesma sessão e desfez o início, corrigir nesta aba avisa "O registro ficou como estava", mas ele já não existe.
- Registro que termina o ciclo com a prova vencida, peso mudado em outra aba e só depois a data adiada: corrigir devolve os pendentes sem refazê-los com o peso novo. Não testado.
- O anúncio por leitor de tela não foi conferido.
