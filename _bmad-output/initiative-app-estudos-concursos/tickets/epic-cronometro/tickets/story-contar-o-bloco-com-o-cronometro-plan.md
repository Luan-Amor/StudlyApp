---
title: 'Contar o bloco com o cronômetro'
type: feature
ticket: '1'
created: '2026-12-25'
status: built
baseline_revision: 'a4381480a3d0872004ca2d1d9dc730aefee5b465'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/tickets/story-contar-o-bloco-com-o-cronometro.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/research-contar-o-bloco-com-o-cronometro/research-contar-o-bloco-com-o-cronometro.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-08, E07-REQ-09, E07-REQ-10, E07-REQ-11, E07-REQ-12, E07-REQ-13, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-20, E07-REQ-21, E07-REQ-22, E07-REQ-23, INV-10

**Problem:** O bloco só tem hora de início e fim previsto fixo; quem para no meio não consegue descontar a pausa, e o tempo do registro é sempre "ajustado". O lembrete não acompanha outra aba que começa um bloco, e duas sessões no mesmo segundo se misturam.

**Approach:** Cronômetro opcional, escolhido antes de "Começar", com Pausar e Continuar. O servidor grava só fatos no banco (esquema 8); contagem, fim, avisos e tempo do registro saem deles. Os textos e detalhes da história valem ao pé da letra.

## Boundaries & Constraints

**Always:**
- INV-10 — Ativo vs. passivo: o app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas). Pausa nunca entra em `registro_bloco`.
- A história vence a pesquisa. P1 e P2 da pesquisa já estão decididas pela D91 e pela D92: "em 23 de dezembro", nunca "em 23/12".
- Sem cronômetro, tudo como no épico 4: textos, corpo dos pedidos, zero buscas de 10 s, `ajustado` 1. Exceções: E07-REQ-22 e 23. Os testes atuais passam sem afrouxar; só `EXPECTED_TABLES` ganha as duas tabelas.
- A verdade está no banco. A página calcula com a hora dela e nunca soma segundos.
- Esquema 8 igual ao SQL da D80, com o comentário de `parado_em` conforme a D89. Só acrescenta.
- "Registrar bloco" continua o único primário. "Pausar" e "Continuar" são `btn` comum.
- Execução manual só com `STUDLY_DB` temporário e outra `PORT`.

**Never:**
- Inatividade, `gdbus`, timer no servidor ou "Eu estava estudando" (7.2); opção, texto ou modo Pomodoro (7.3).
- Dependência npm nova, service worker, rota de leitura nova, variável de teste no app do usuário.
- Mudar `fimPrevisto`, `textoHorario`, título e tag da notificação do bloco sem cronômetro.
- Abrir `~/.local/share/studlyapp`. Afrouxar, pular ou apagar teste.

## I/O & Edge-Case Matrix

Salvo indicação, bloco de 56 min começado às 14:05:00 com cronômetro. Cada linha corresponde à da tabela "Verification" da história, que traz os textos esperados por extenso e vale em caso de dúvida.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-01, 02 | Escolha | Primeira vez; marcar "Com cronômetro" e recarregar; valor inválido guardado | "Sem"; "Com"; "Sem" | `localStorage` ilegível = "Sem cronômetro" |
| E07-REQ-01 | Recusas | Bloco sem assunto; modo `pomodoro` ou desconhecido | Sem o grupo, começa sem cronômetro; 400, nada começa | Nada gravado |
| E07-REQ-03 | Começar | Começar; repetir sem cronômetro; revisão com cronômetro | Um cronômetro com o início do bloco; hora e modo iguais; a revisão conta | — |
| E07-REQ-04 | Sem cronômetro | Do início ao registro | Nenhuma linha em `cronometro`, nenhuma busca de 10 s, `ajustado` 1 | — |
| E07-REQ-05 | Contagem | 14:19:40 na tela inicial, em "Meu ciclo" e com o formulário aberto | "Faltam 41:20 para terminar." e "42 min · Studly"; só o título; contagem e botões acima do formulário | — |
| E07-REQ-05 | Leitor de tela | 2 min passam; pausar; continuar | A região de status só muda nos dois cliques | — |
| E07-REQ-06 a 09 | Pausar | Pausar 14:20, continuar 14:27 | "Faltam 41:00." sem fim; depois fim às 15:08, terminado às 15:08 com 56 min | — |
| E07-REQ-06 | Pausa de outro dia | Pausa às 14:20 de 24/12 vista em 24, 25 e 26 | "às 14:20"; "ontem, às 14:20"; "em 24 de dezembro, às 14:20", sempre 41:00 | — |
| E07-REQ-06 | Virada e relógio atrasado | Página visível na virada; relógio às 14:10 do dia 24 | Ganha "ontem" em até 10 s; texto de hoje | — |
| E07-REQ-09 | Fim de amanhã | A mesma pausa, continuada às 23:50 de 25; vista até 00:00:10 | "Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã."; depois "Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31." | — |
| E07-REQ-09 | Meia-noite | Continuada às 23:19 de 25; às 23:50 de 26 | "00:00 de amanhã"; "em 24 de dezembro … 00:31 de amanhã" | — |
| E07-REQ-09, 04 | Bloco de hoje que termina amanhã | Começo 23:40, com e sem cronômetro, visto às 23:45 e 00:05 | "Fim previsto: 00:36 do dia seguinte."; "Começou ontem, às 23:40. Fim previsto: 00:36." | — |
| E07-REQ-07 | Relógio atrasado | 13:50; depois 14:20 | "Faltam 56:00"; 15 min contados | Nunca negativo |
| E07-REQ-08 | Segundos | Início 14:05:40; 15:01:39, 15:01:40, 16:00 | Falta 1 s; terminado; terminado com 56 | — |
| E07-REQ-10 | Notificação | Permissão dada, duas abas, pausar, continuar, fim, recarregar | Uma visível, só a do fim; nenhuma nova depois | — |
| E07-REQ-10 | Pausado no fim antigo | 15:01, pausado desde 14:20; pedido aberto, aceito, negado | Nenhum lembrete; textos da história | — |
| E07-REQ-11 | Reinício | Recarregar; reiniciar às 14:30; app fechado das 14:30 às 16:00 | Mesmo estado e fim; o último volta terminado com 56 | — |
| E07-REQ-12 | Busca | A pausa, B só olha; as buscas de B falham duas vezes | "Pausado" em até 10 s | A tela fica e se acerta na volta seguinte, sem mensagem |
| E07-REQ-13 | Outra aba registra | Formulário de B aberto com "14"; depois A corrige | Some só o cronômetro; digitado, foco e formulário ficam; depois reaparece | Foco de botão que saiu vai ao título |
| E07-REQ-14 | Falha e repetição | Servidor parado ao pausar e ao continuar; pausar duas vezes; bloco trocado | Uma pausa só; estado igual | Textos da história; foco no botão; aviso de bloco mudado |
| E07-REQ-15, 16 | Tempo do registro | 14:41:59; 14:05:20; mudar para 30; mudar e voltar; pedido direto maior que o contado | 36 e 0; 1 e 0; 30 e 1; 1; 1 | Tempo maior não é recusado: grava `ajustado` 1 |
| E07-REQ-16 | Nova tentativa | Falha às 14:41, repetido às 14:45 | 36 min, `ajustado` 0 | — |
| E07-REQ-15, INV-10 | Leitura inicial | 56 com 19 de leitura, registrado no fim | 19 passivo e 37 ativo, os dois `ajustado` 0, um cronômetro | — |
| E07-REQ-17, 18, INV-10 | Pausas | 14:20 a 14:27, registro 15:08; registrar pausado 14:30; pausa de 20 s | "Pausas: 7 min suas." e 56 min em "Minhas entregas"; a pausa termina 14:30; sem a frase | — |
| E07-REQ-19 | Corrigir e continuar | Pausa 14:20 a 14:27, salvo 14:50, corrigido 14:55, continuado 15:00 | 38 no campo; "pausado por você às 14:50. Faltam 18:00."; fim 15:18; "Pausas: 17 min suas." | — |
| E07-REQ-19 | Corrigir sem continuar | Salvo de novo 14:56; corrigir depois de terminado; corrigir o que tinha `ajustado` 1 | 38, 0 e "Pausas: 7 min suas."; terminado sem botões; continua 1 | — |
| E07-REQ-20 | Desfazer e excluir | Desfazer; excluir a matéria em andamento; excluir com o bloco registrado | Sem cronômetro nem pausas nos dois primeiros; guardados, sem bloco, no terceiro | — |
| E07-REQ-21 | Migração | Banco 7 com cadastro, ciclo, registros e bloco em andamento | Esquema 8, dados iguais, bloco sem cronômetro com o lembrete de hoje | Falha no meio volta tudo ao 7 |
| E07-REQ-22 | Lembrete entre abas | B aberta antes; A começa sem cronômetro; A exclui a matéria; a leitura de B falha | Título de B muda no fim; some, e o painel fica; nada muda | Sem mensagem |
| E07-REQ-23 | Mesmo segundo | Parcial e recomeço no mesmo segundo; corrigir a segunda | Inícios com 1 s de diferença; só a segunda é apagada | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`. A tabela "Servidor: onde mexer" e as 11 armadilhas da pesquisa foram conferidas no código de hoje e valem.

- `server/db/schema.sql`, `server/db/open.ts` (`SCHEMA_VERSION`) -- só acrescentar; nada em `MIGRACOES`
- `server/ciclo.test.ts:620` -- modelo do teste de migração com fixture
- `server/proximo.ts` -- `emAndamento`, `comecar`, `desfazer`, `lerOferta`
- `server/registro.ts` -- `lerSessao` (usar também na busca do cronômetro: início e `bloco_id` igual ou nulo), `resumoDe`, `registrar`, `corrigir`
- `server/cadastro.ts` -- `tirarAusentes`; `salvarEdital`, `salvarProva`, `salvarSemana` e `concluir` recebem `hoje` e `agora` por valor padrão
- `server/index.ts` -- `ACOES`, `createHandler`, `start`; horas reais em `cicloEmDia`, `rotaProximo`, `rotaCadastro`, `/api/entregas`, `/api/caderno`
- `shared/proximo.ts` -- tipos do estado e dos pedidos, `AvisoProximo`, `textoHorario` (não mudar)
- `shared/registro.ts` -- `PedidoRegistro`, `Resumo`, `ValoresGravados`, `textoResumo`, `tempoPronto`
- `shared/cadastro.ts` -- `agoraLocal`, `hojeLocal`, `diaMes`, `diasAte`
- `web/src/lembrete.ts` -- dono do bloco conhecido, título, notificação e canal entre abas; vive no `App`
- `web/src/relogio.ts` -- `useRelogio`: volta de 60 s, foco, visibilidade e um instante
- `web/src/Inicio.tsx` -- `pedir` (chama `lembrete.aplicar` antes de `setTela`), `agir`, `refAvisar`, `AVISOS`, `corrigir`, `salvarRegistro`
- `web/src/Registro.tsx` -- `Rascunho`, `rascunhoGravado`, campo `tempo`, `.chips` de "Como você começou?"
- `web/src/api.ts` -- `comecar` escolhe os campos um a um
- `e2e/app.ts`, `e2e/servidor.ts` -- fixture; `server/index.ts` continua a entrada padrão
- `e2e/lembrete.spec.ts` -- `simular` (Notification), `contarBuscas`; `:756` e `:864` fixam o comportamento sem cronômetro

## Tasks & Acceptance

**Execution:**
- [x] `server/db/schema-v7.fixture.sql` -- copiar o `schema.sql` atual, antes de mudá-lo -- base do teste de migração
- [x] `server/db/schema.sql`, `server/db/open.ts` -- tabelas `cronometro` e `pausa`, versão 8 -- D80
- [x] `shared/cronometro.ts`, `shared/cronometro.test.ts` -- contas e textos puros: contado, situação, fim previsto, minutos do registro, linha de horário, pausa, notificação, título -- uma regra só para servidor e tela
- [x] `server/cronometro.ts`, `server/proximo.ts`, `server/index.ts`, `shared/proximo.ts` -- ler, começar com modo, pausar, continuar, apagar; rotas `/api/proximo/pausar` e `/continuar`; início próprio (E07-REQ-23) -- primeira volta completa pelas camadas, com a tela mínima
- [x] `server/registro.ts`, `shared/registro.ts` -- `tempoContado`, `ajustado`, `parado_em`, pausas no resumo, `ajustado` em `corrigido` e em `Resumo.corrigir` -- E07-REQ-15 a 19
- [x] `server/cadastro.ts` -- apagar o cronômetro do bloco em andamento antes de `semBlocos` -- E07-REQ-20
- [x] `server/index.ts` -- `start({ agora })` repassado a todas as rotas, cadastro inclusive -- relógio dos testes
- [x] `e2e/servidor-relogio.ts`, `e2e/servidor.ts`, `e2e/app.ts` -- servidor com hora por IPC e um auxiliar que acerta primeiro o servidor e depois a página -- os dois relógios juntos
- [x] `web/src/lembrete.ts`, `web/src/relogio.ts` -- cronômetro vivo, busca de 10 s, título, notificação do fim, mensagem `mudou` -- E07-REQ-05, 10, 12, 13, 22
- [x] `web/src/Inicio.tsx`, `web/src/Registro.tsx`, `web/src/api.ts`, `web/src/styles.css` -- grupo de opções, contagem, botões, linha de horário, permissão, campo de tempo -- telas da história
- [x] `server/*.test.ts`, `shared/*.test.ts`, `e2e/cronometro.spec.ts` -- uma cobertura por linha da matriz, pelo método que a história pede; o id do requisito no nome do teste -- auditoria da matriz
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- esquema 8, as duas tabelas (também no diagrama), `ajustado`, registrar, corrigir, desfazer e excluir -- a história pede que mude junto

**Acceptance Criteria:**
- E07-REQ-05: ENQUANTO o usuário estiver fora da tela inicial, o app deve mostrar o estado só no título da aba e nas notificações.
- E07-REQ-05: SE o bloco em andamento ficar sem assunto no banco, ENTÃO o app deve pedir para desfazer, sem contagem, botões, título nem avisos do cronômetro.
- E07-REQ-10: SE a conferência do fim mostrar o cronômetro pausado por outra aba, ENTÃO o app não deve notificar e deve notificar no fim verdadeiro.
- E07-REQ-14: ENQUANTO um pedido do cronômetro estiver em envio, o app deve desabilitar o botão e ignorar o segundo clique.
- E07-REQ-17: O app não deve somar pausas às horas de "Minhas entregas" nem ao tempo usado do dia, que continua a gastar a duração planejada.
- E07-REQ-19: QUANDO o usuário acionar "Continuar" depois de corrigir, o campo de tempo deve voltar a seguir o cronômetro só se o `ajustado` era 0 e ele não mexeu no campo.

## Implementation Notes

- O `ajustado` só aparece em `corrigido` e em `Resumo.corrigir` quando é 0; ausente quer dizer 1. Os testes do épico 4 comparam o objeto inteiro.
- Pausa nova nunca começa antes do início do bloco nem do fim da pausa anterior: com o relógio atrasado, o mesmo tempo sairia duas vezes.
- Com cronômetro, a página busca o estado no fim previsto mesmo sem permissão de notificação (E07-REQ-12). Sem cronômetro, continua sem buscas.
- A Notification simulada saiu de `lembrete.spec.ts` para `app/e2e/notificacao.ts`, sem mudar nenhum teste.
- Aba que ainda não sabe de uma pausa feita há menos de 10 s em outra pode enviar mais tempo que o contado: o registro entra com `ajustado` 1, sem aviso (D83).

- Correções da revisão: o aviso do fim que o servidor não confirmou é desfeito se o cronômetro ainda não tinha terminado; a falha ao salvar depois de corrigir mantém a marca da correção; `parado_em` nunca vem antes do início.
- Revisão de acompanhamento: o rascunho corrigido guarda também a hora da parada (`paradoEm`). Se o cronômetro aparece parado em outra hora, outra aba contou mais, e o campo segue o tempo contado em vez de voltar ao gravado.

## Plan Change Log

## Review Triage Log

### 2026-12-25 — Review pass
- verdicts: 39 findings — high 0, medium 6, low 17, false 16, maybe-false 0
- findings (na ordem: blind-hunter 17, edge-case-hunter 3, verification-gap 4, intent-alignment 15):
  - `[medium]` `[patch]` Conferência do fim falha, a aba notifica, e o fim verdadeiro fica em silêncio se outra aba tinha pausado — confirmado em `lembrete.ts` (`notificada` guardada sem o servidor responder). Corrigido: o aviso não confirmado é fechado e a tag liberada quando o estado mostra o cronômetro não terminado; e2e novo.
  - `[low]` `[reject]` Pedido que nunca responde trava as buscas e o botão — real, mas o servidor é local, e nenhum pedido do app tem prazo desde antes; pede mecanismo novo.
  - `[low]` `[reject]` Buscas de 10 s sem trava para pedido pendente — leitura de menos de 1 ms em servidor local; a resposta velha já é descartada pelo número de ordem.
  - `[false]` `[reject]` "Até 10 s" ignora a aba escondida com timers reduzidos — E07-REQ-12 dá 60 s para abas escondidas; o limite está na pesquisa e na D77.
  - `[low]` `[reject]` Pausar e continuar não avisam as outras abas na hora — a história pede até 10 s pela busca, e a D83 decide o tempo maior que o contado (`ajustado` 1).
  - `[false]` `[reject]` O texto da permissão promete aviso ao pausar, que ainda não existe — texto e motivo estão nas notas da história: passa a ocorrer na 7.2.
  - `[false]` `[reject]` Tempo fixo depois de falha no envio não volta a seguir o cronômetro — é o que E07-REQ-16 manda ("Nova tentativa"). O caso da correção, em que valia o E07-REQ-19, está na linha da ambiguidade D, abaixo.
  - `[low]` `[reject]` Dois cronômetros sem bloco podem ter o mesmo início — exige dois blocos de matérias excluídas começados no mesmo segundo; o SQL é o da D80.
  - `[low]` `[reject]` Pausa longa aparece em minutos ("2010 min suas") — E07-REQ-18 pede os minutos de cada tipo; outro formato seria texto novo.
  - `[low]` `[patch]` Comentário de `registro_bloco.ajustado` no esquema está velho — comentário corrigido; o SQL não mudou.
  - `[false]` `[reject]` Faltam `CHECK` para `parado_em` e `sinal_em` — a história manda o esquema ser igual ao SQL da D80; o servidor já garante a ordem das horas.
  - `[low]` `[reject]` Referência escrita durante o desenho em `Inicio.tsx` — o valor é recalculado a cada desenho a partir do mesmo estado; nenhum efeito visível.
  - `[false]` `[reject]` Sem explicação quando o cronômetro some — D87: "Nenhuma mensagem nova".
  - `[false]` `[reject]` Rotas novas fora do documento de dados — o documento não descreve rotas, nem as antigas.
  - `[false]` `[reject]` O plano não traz evidência das verificações — trata do plano, não do código; a revisão ainda corria. Os resultados estão em Auto Run Result.
  - `[low]` `[reject]` Asserções negativas dos e2e esperam 250 ms — é a convenção de `lembrete.spec.ts`.
  - `[low]` `[reject]` O auxiliar do relógio dos testes não rejeita se o servidor cair — o limite de tempo do teste já acusa; só afeta a clareza da falha.
  - `[low]` `[patch]` Registrar com o relógio antes do início grava `parado_em` anterior a ele — confirmado: "Continuar" descontaria minutos de antes do início. `iniciadoEm` entrou no cálculo; teste novo no servidor.
  - `[medium]` `[patch]` Aviso falso do fim fica aberto e cala o verdadeiro — mesma causa e mesma correção da primeira linha.
  - `[low]` `[reject]` Resposta de "Começar" perdida: as outras abas não são avisadas — a tela mostra a falha, e tentar de novo avisa; só escapa quem recarrega em vez de repetir.
  - `[medium]` `[patch]` Sem teste: tempo digitado, envio que falha e nova tentativa mantém `ajustado` 1 — e2e novo: grava `[30, 1]`.
  - `[medium]` `[patch]` Sem teste: a conferência do fim é a primeira a ver que o bloco saiu, com o formulário preenchido — e2e novo: sai só o cronômetro, e o digitado fica.
  - `[medium]` `[patch]` Sem teste: aba que não conhecia o bloco, quando outra corrige o registro — e2e novo: só o título muda.
  - `[low]` `[reject]` O teste da leitura que falha ao começar só vê uma aba que já não tinha lembrete — a outra metade está no teste da exclusão no edital, como a própria lente diz.
  - `[false]` `[reject]` Notificação visível: o teste conta uma por aba, com a mesma tag — D77 decide assim; a troca pelo sistema já é testada com a Notification real em `lembrete.spec.ts`.
  - `[low]` `[reject]` "Servidor parado" é simulado abortando o pedido no navegador — para a página, é a mesma falha de rede.
  - `[low]` `[reject]` Leitor de tela conferido pela região de status, não por fala — limite do ambiente, relatado como não verificado.
  - `[low]` `[reject]` Sem teste de aba escondida com cronômetro — a volta à aba usa o mesmo `useRelogio`, testado em `lembrete.spec.ts`; a redução real de timers fica como não verificada.
  - `[low]` `[reject]` E07-REQ-22: a matéria sai pela API, e o aviso vem de outro salvamento na tela — o aviso sai do mesmo ponto em qualquer salvamento do edital.
  - `[low]` `[reject]` E07-REQ-01: bloco sem assunto conferido em duas partes — tela e servidor estão cobertos, cada um no seu teste.
  - `[false]` `[reject]` E07-REQ-05: assunto que deixou de existir é criado por SQL — a linha não tem caminho pela tela.
  - `[false]` `[reject]` E07-REQ-20 testado no servidor — é o método que a história pede.
  - `[false]` `[reject]` E07-REQ-03: revisão com cronômetro testada só no servidor — é o método que a história pede.
  - `[false]` `[reject]` E07-REQ-07, 08 e parte do 09 testados em funções puras — é o método que a história pede; "ontem" e "de amanhã" também têm e2e.
  - `[false]` `[reject]` A comparação do banco 7 com a versão anterior não está no diff — foi feita à mão; ver Auto Run Result.
  - `[false]` `[reject]` O diff não mostra se os testes do épico 4 passam — passam; ver Auto Run Result.
  - `[false]` `[reject]` Notifica com o servidor parado — D76 mantém a regra do épico 4.
  - `[false]` `[reject]` Bloco trocado: o painel passa ao bloco novo — o cronômetro não muda, e o aviso aparece; é a regra dos outros pedidos (D84, D87).
  - `[medium]` `[patch]` Ambiguidade D: corrigir, falhar ao salvar e "Continuar" deixava o campo preso — E07-REQ-19 é específico para a correção e vale aqui. A falha mantém a marca da correção; e2e novo.

### 2026-12-25 — Review pass (acompanhamento)
- verdicts: 45 findings — high 0, medium 5, low 22, false 18, maybe-false 0
- findings (na ordem: blind-hunter 16, edge-case-hunter 3, verification-gap 4, intent-alignment 22):
  - `[false]` `[reject]` carried: o texto da permissão promete aviso ao pausar — nota da história: passa a ocorrer na 7.2.
  - `[false]` `[reject]` `sinal_em` só recebe o início — a história diz isso: "nasce com a hora do início e ainda não decide nada". A 7.2 precisa contar com isso ao ler um bloco já aberto.
  - `[low]` `[reject]` carried: dois cronômetros sem bloco podem ter o mesmo início — exige duas matérias excluídas com blocos começados no mesmo segundo; SQL da D80.
  - `[false]` `[reject]` `enviando` fora de `try/finally` — nada entre as duas chamadas lança: a Notification está em `try`, e o canal é anulado ao fechar. Nenhum caminho mostrado.
  - `[low]` `[reject]` carried: pedido que nunca responde segura o aviso do fim — servidor local; pede um prazo que nenhum pedido do app tem.
  - `[low]` `[reject]` carried: pausar e continuar não avisam as outras abas na hora — a história pede até 10 s pela busca.
  - `[low]` `[reject]` carried: resposta de "Começar" perdida, e as outras abas não sabem — a tela mostra a falha, e tentar de novo avisa.
  - `[false]` `[reject]` Pedir cronômetro em bloco já começado sem ele não avisa — E07-REQ-03 manda manter o primeiro modo; a D84 não prevê texto.
  - `[low]` `[reject]` Foco e visibilidade geram buscas repetidas — leitura local de menos de 1 ms; a resposta velha é descartada pelo número de ordem.
  - `[low]` `[reject]` Mudança de fuso ou de horário de verão no meio do bloco — o app inteiro grava hora local sem fuso; raro, e mudar isso é outro modelo de dados.
  - `[low]` `[reject]` Relógio que volta depois do fim devolve "contando" — o estado sai dos fatos, como na D82; raro, e gravar o fim pediria coluna fora da D80.
  - `[false]` `[reject]` carried: faltam `CHECK` para a ordem das horas — esquema igual ao SQL da D80.
  - `[low]` `[reject]` No fim, a contagem pode ficar vazia até o painel se atualizar — os dois prazos vencem no mesmo instante; dura uma volta de eventos.
  - `[low]` `[reject]` carried: o auxiliar do relógio dos testes pode esperar até o limite do teste.
  - `[low]` `[reject]` carried: asserções negativas esperam 250 ms — convenção de `lembrete.spec.ts`.
  - `[low]` `[reject]` `fixo` lido do `sessionStorage` sem conferência — só o app escreve ali; nenhum valor inválido alcançável.
  - `[medium]` `[patch]` Corrigido na aba A, continuado, registrado e corrigido na B: o campo de A volta a 36, com 45 contados — confirmado por e2e (esperado 45, veio 36). Salvar gravaria menos tempo com `ajustado` 0. Corrigido: o rascunho guarda a parada a que o tempo pertence.
  - `[low]` `[reject]` carried: conferência do fim sem resposta nem erro não notifica — mesma causa do pedido sem prazo.
  - `[low]` `[reject]` Busca lida antes da pausa e respondida depois da conferência que falhou confirma o aviso falso — a pausa teria de cair entre dois pedidos do mesmo instante a um servidor local.
  - `[medium]` `[patch]` Sem teste: excluir a matéria de bloco `feito` guarda o cronômetro — teste novo no servidor; falha se a condição `em_andamento` sair.
  - `[medium]` `[patch]` Sem teste: a busca do fim previsto sem permissão de notificação — e2e novo; falha sem o `|| b.cronometro`.
  - `[medium]` `[patch]` Sem teste: corrigir, continuar e falhar ao salvar mantém o tempo do primeiro envio — e2e novo; falha sem o `!segue`.
  - `[medium]` `[patch]` O campo volta ao tempo velho depois de uma segunda correção em outra aba — mesmo defeito achado pela lente de casos-limite, mesma correção.
  - `[false]` `[reject]` carried: notifica quando a conferência falha — D76 mantém a regra do épico 4.
  - `[false]` `[reject]` Dois objetos de notificação para um início — só quando o primeiro era falso; ele é fechado, e fica um aviso visível.
  - `[false]` `[reject]` "Gravar 1 se mudar" e "manter o primeiro envio" cedem ao campo que volta a seguir — E07-REQ-19 ("Campo") é a regra específica.
  - `[false]` `[reject]` O `ajustado` 1 anterior é guardado pelo formulário, não pelo servidor — é a marca "campo não mexido" do E07-REQ-16; coberto por e2e.
  - `[low]` `[reject]` Terminado é calculado, sem teste do relógio que volta depois do fim — mesmo caso da lente anterior.
  - `[false]` `[reject]` Pedido de bloco trocado ainda põe o ciclo em dia — é o que toda leitura do estado faz; cronômetro e pausas não mudam.
  - `[low]` `[reject]` carried: "servidor parado" é simulado abortando o pedido — para a página, é a mesma falha.
  - `[false]` `[reject]` Os e2e usam a entrada com relógio, não a do `npm start` — a história pede relógio só dos testes; os outros arquivos usam a entrada normal.
  - `[low]` `[reject]` Os dois relógios andam juntos nos testes — no uso real, página e servidor leem o mesmo relógio.
  - `[false]` `[reject]` carried: a notificação única entre abas depende da tag — D77.
  - `[low]` `[reject]` App fechado das 14:30 às 16:00: o servidor só reinicia às 16:00 — ele não tem timer; o banco é o mesmo nos dois casos.
  - `[low]` `[reject]` carried: aba escondida não testada — relatada como não verificada.
  - `[low]` `[reject]` carried: bloco sem assunto conferido em duas partes.
  - `[low]` `[reject]` carried: a matéria sai pela API, e o aviso, de outro salvamento.
  - `[low]` `[reject]` O e2e do bloco trocado aciona só "Continuar" — os dois botões usam a mesma função, e os dois pedidos estão cobertos no servidor.
  - `[false]` `[reject]` carried: E07-REQ-03, 15, 20 e 23 testados no servidor — é o método que a história pede.
  - `[low]` `[reject]` carried: leitor de tela conferido pela região de status.
  - `[false]` `[reject]` carried: a comparação com a versão anterior não está no diff — foi feita à mão.
  - `[false]` `[reject]` carried: o diff não mostra se os testes do épico 4 passam — passam; ver Auto Run Result.
  - `[false]` `[reject]` A retirada do aviso falso não está na história — é o que mantém o critério "não notificar pausado, e notificar no fim verdadeiro".
  - `[false]` `[reject]` As buscas esperam o pedido em envio — é como o plano cumpre "Clique próprio".
  - `[false]` `[reject]` Horas limitadas pelo início e pela pausa anterior — aplica E07-REQ-07 também às pausas.

## Design Notes

**Contas.** Tudo em segundos inteiros, a partir dos fatos.
- Instante medido = início da pausa aberta, senão `paradoEm`, senão agora. Contado = instante − início − pausas fechadas não devolvidas (só a parte antes do instante), entre 0 e a duração. Assim o valor pausado não muda nem com o relógio atrasado.
- Terminado = contado igual à duração, antes de olhar a pausa. Pausado = pausa aberta ou `paradoEm`. Fim = início + duração + pausas fechadas; só existe contando.
- Ao fechar uma pausa, `fim_em = MAX(inicio_em, agora)`; ao registrar durante uma pausa, `parado_em` é esse mesmo fim. `parado_em` já preenchido não muda.

**Estado.** `EstadoProximo.andamento.cronometro?` existe só se há cronômetro: `{ modo, paradoEm, pausas: [{ tipo, inicio, fim, … }] }`. Pausar e Continuar recebem `{ id, iniciadoEm }`; mesmo bloco em outro estado só devolve o estado; outro bloco, ou nenhum, devolve um aviso novo de `AvisoProximo`.

**Cronômetro vivo.** `useLembrete` guarda o cronômetro atual e o entrega por bloco; `Inicio` tira o bloco de `tela` e o cronômetro do lembrete, sempre. `tela` com cronômetro e lembrete sem ele = D87: linha "Começou às …" sem fim, a nota com o formulário fechado, região de status vazia.
- A busca roda se há cronômetro conhecido, em qualquer tela, ou se a tela inicial mostra um bloco que tinha cronômetro (para ele reaparecer). Não roda com ação em envio: fica para o fim dela. O resultado passa por `aplicar`, nunca por `mostrar`: com cronômetro, nem a conferência do fim troca o painel.
- Conferência do fim: se o servidor disser que não terminou, arma de novo. Se ela falhar, notifica, como no épico 4 (D76).
- `voltou`: aba que conhece o bloco sem cronômetro continua sem buscar; nos outros casos, relê. `mudou` sai ao começar e ao salvar o edital, antes do retorno antecipado de `conferirEdital`; quem recebe relê.
- Contagem: componente próprio, com `role="timer"`, alinhado à virada do segundo. O título é escrito direto, sem `setState` por segundo no `App`.
- Com cronômetro, `agora` da tela inicial avança a cada 10 s, na virada de cada minuto contado e no fim: basta para a virada do dia e para o campo de tempo.

**Região de status.** Derivada só do estado, sem guardar transição: "Cronômetro contando." ou "Cronômetro pausado." em `.sr`, ou o texto visível de terminado.

**Botão.** "Pausar" e "Continuar" são o mesmo elemento com outro rótulo. Depois do envio, com ou sem sucesso, o foco volta a ele se ninguém o levou para outro lugar; se ele saiu, vai ao título.

**Campo de tempo.** O rascunho ganha uma marca opcional ao lado de `tempo`; rascunho antigo, sem ela, vale como digitado.

| Marca | Quando | Mostra | Envia `tempoContado` |
| --- | --- | --- | --- |
| `tempo` nulo | ninguém mexeu | os minutos contados | sim |
| fixo pelo envio | falhou a gravação | o do primeiro envio, mesmo depois de pausar e continuar | sim |
| fixo pela correção | `ajustado` era 0, mesmo que o novo envio falhe | o gravado enquanto `paradoEm` for o da correção; depois segue o cronômetro | sim |
| sem marca | digitado, ou `ajustado` era 1 | o digitado | não |

Derivar "segue de novo" de `paradoEm`, e não do clique, vale também se outra aba continuar ou se a página for recarregada. Sem cronômetro, `tempoContado` nem vai no pedido. Quando o bloco sai (D87), o campo fica no último valor.

**Servidor decide `ajustado`:** 0 só com cronômetro na sessão, `tempoContado === true` e tempo ≤ `max(1, contado ÷ 60 para baixo)`, medido antes de gravar `parado_em`.

## Verification

**Commands:**
- `cd app && npm run typecheck` -- expected: sem erros
- `cd app && npm test` -- expected: tudo passa, inclusive os testes novos
- `cd app && npm run test:e2e` -- expected: tudo passa, inclusive `e2e/cronometro.spec.ts`; pode rodar `npx vite build` uma vez e os arquivos de teste em dois processos

**Manual checks (if no CLI):**
- Banco de teste no esquema 7, copiado: um bloco inteiro sem cronômetro no app novo e no da `baseline_revision` (extraída com `git archive` para fora do repositório) deixa `registro_bloco`, `bloco_planejado` e `ciclo` iguais.
- Ver a tela em 375 px e em largura normal: grupo de opções, contando, pausado, terminado e formulário aberto.

## Auto Run Result

Status: built

**Resumo:** cronômetro opcional do bloco, com Pausar e Continuar, fim que anda com as pausas, avisos, tempo contado no registro e correção que o devolve parado. Banco no esquema 8. Entram também o lembrete entre abas e o início próprio no mesmo segundo (D85).

**Arquivos (a partir de `app/`):**
- `server/db/schema.sql`, `server/db/open.ts`, `server/db/schema-v7.fixture.sql` -- esquema 8 e a base do teste de migração
- `shared/cronometro.ts` -- contas e textos, iguais no servidor e na tela
- `server/cronometro.ts`, `server/proximo.ts`, `server/index.ts`, `shared/proximo.ts` -- começar com modo, pausar, continuar, desfazer, rotas e relógio dos testes
- `server/registro.ts`, `shared/registro.ts` -- `ajustado`, parada do cronômetro, pausas no resumo
- `server/cadastro.ts` -- excluir a matéria apaga o cronômetro do bloco em andamento
- `web/src/lembrete.ts`, `web/src/relogio.ts`, `web/src/Inicio.tsx`, `web/src/Registro.tsx`, `web/src/api.ts`, `web/src/styles.css` -- telas, título, notificação e busca de 10 s
- `shared/cronometro.test.ts`, `server/cronometro.test.ts`, `server/index.test.ts`, `e2e/cronometro.spec.ts`, `e2e/lembrete.spec.ts`, `e2e/notificacao.ts`, `e2e/app.ts`, `e2e/servidor.ts`, `e2e/servidor-relogio.ts` -- testes
- `decisao-tecnologia-e-dados.md` e `deferred-work.md` -- esquema 8 e os dois itens da D85 resolvidos

**Revisão:** 39 achados. Oito linhas corrigidas, em sete entradas: cinco médias (aviso falso do fim, campo preso depois de corrigir e três testes que faltavam) e duas baixas (`parado_em` antes do início e um comentário). Nenhum adiado. Os 31 recusados estão no Review Triage Log, cada um com o motivo.

**Revisão de acompanhamento:** 45 achados, vários repetidos da primeira. Cinco linhas corrigidas, em quatro entradas médias: um defeito (o campo de tempo voltava a um valor velho depois de uma segunda correção em outra aba) e três testes que faltavam. Nenhum adiado; os 40 recusados estão no Review Triage Log. A regra que desfaz e repete o aviso do fim não mudou: ganhou três e2e (confirmação tardia, dois avisos falsos seguidos, e aviso falso seguido de registro e correção em outra aba), e os três passaram sem mexer no código.

**Nova revisão recomendada:** não. Nenhuma correção alta nesta passagem.

**Verificação, sobre o código final:**
- `npm run typecheck` -- sem erros
- `npm test` -- 361 passam, 0 falham, 0 pulados
- `test:e2e`, rodado como `npx vite build` e `playwright test` em 3 partes ao mesmo tempo (`--shard`) -- 218 passam, 0 falham
- O e2e do defeito falhou antes da correção (esperado 45, veio 36); os três testes de lacuna falham com a condição que protegem retirada do código
- Da primeira passagem, sem repetir: banco 7 copiado, cinco blocos sem cronômetro nesta versão e na `baseline_revision`, com resultados iguais; capturas em 375 e 1200 px

**Riscos e o que não foi verificado:** leitor de tela real; notificação do cronômetro no sistema (os e2e usam uma simulada; a real é testada só no lembrete sem cronômetro); aba escondida, congelada ou descartada pelo Chrome; o banco do usuário, que não foi aberto. O app anterior recusa um banco já no esquema 8.
