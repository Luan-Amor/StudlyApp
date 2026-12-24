---
title: 'Ser lembrado no fim do bloco'
type: feature
ticket: '4'
created: '2026-12-23'
status: built
baseline_revision: '23e77855051ec3f879ffec35ea1779c82823a63f'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-ser-lembrado-no-fim-do-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/research-ser-lembrado-no-fim-do-bloco/research-ser-lembrado-no-fim-do-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred:
  - summary: >-
      Registrar um parcial e começar o mesmo bloco de novo no mesmo segundo junta as duas sessões em uma.
    evidence: |-
      Já existia antes da história 4.4. A sessão é achada por bloco e iniciado_em, com precisão de segundo;
      dois inícios no mesmo segundo somam as questões (5 + 6 = 11 no teste). Improvável no uso real.
    location: >-
      app/e2e/registro.spec.ts:852; app/server/registro.ts
    severity: low
---

<intent-contract>

## Intent

**Traces:** E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35

**Problem:** Quem resolve questões está em outra aba e não percebe que o fim previsto do bloco chegou; o registro é esquecido.

**Approach:** No fim previsto, o app muda o título da aba e o texto do painel e, com permissão, envia uma notificação do sistema. O lembrete sai quando o bloco sai de andamento, nesta aba ou em outra. Os textos da história valem ao pé da letra; onde a pesquisa diverge, valem D35 a D40.

## Boundaries & Constraints

**Always:**
- O bloco continua em andamento depois do fim, até o usuário agir. Formulário, rascunho e foco ficam iguais quando o fim chega.
- Vale a hora do relógio, não a contagem.
- "Registrar bloco" continua o único botão primário. "Avisar no fim do bloco" usa a classe `link`.
- O estado vindo do servidor prevalece sobre o aviso de outra aba.
- Falha de busca não é "sem bloco": não apaga o lembrete.
- Execuções manuais só com banco temporário.

**Never:**
- Dependência npm nova, service worker, rota nova, mudança no banco, chave nova em `sessionStorage` ou `localStorage`.
- Som, adiar, repetir, aviso com o app fechado ou no celular; contagem de tempo e pausa (épico 7).
- Pedir permissão sem o clique no botão. Buscar o estado ao receber aviso de outra aba, ou no fim sem permissão.
- Afrouxar, pular ou apagar teste. Texto de horário mudado por decisão (D14): atualizar a expectativa; e2e que dependa da hora real: fixar o relógio.

## I/O & Edge-Case Matrix

A tabela de Verification da história, inteira, faz parte desta matriz. As linhas abaixo completam.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-31 | Hora exata | 14:05 + 56 min, às 15:00:59 e às 15:01:00 | Antes, "Fim previsto: 15:01."; depois, "O fim previsto era 15:01." e lembrete | — |
| E04-REQ-32 | Assunto retirado | `assunto` nulo, `semAssunto` falso | Texto "Raciocínio Lógico. Registre o resultado." | — |
| E04-REQ-35 | Outra aba registra antes do fim, com permissão, painel antigo na tela | Chega o fim | Uma busca; painel mostra o estado novo, com o resumo se um envio desta aba ficou sem resposta (D30); sem título, texto ou notificação | Busca falhou: também não notifica |
| E04-REQ-35 | Outra aba registra antes do fim, sem permissão | Chega o fim | Nenhuma busca, título "Studly", nota no lugar do lembrete | — |
| E04-REQ-35 | Registrar depois do fim e sair para "Meu ciclo" antes da resposta | A resposta chega fora da tela inicial | Título "Studly" | Falhou: o lembrete fica |
| E04-REQ-35 | Matéria do bloco excluída e edital salvo, depois do fim | Ainda no cadastro | Título "Studly" | Busca falhou: o lembrete fica |
| E04-REQ-32 | O usuário registra enquanto a conferência do fim espera resposta | Conferência volta depois | Sem notificação; resumo do registro na tela | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `shared/proximo.ts:93` -- `textoHorario`, com a conta do fim a extrair. `shared/proximo.test.ts:30` -- caso das 20:00 que muda.
- `web/src/relogio.ts` -- `useRelogio(ao)`: minuto, foco e volta à aba. Usado em `App.tsx:106` e `Inicio.tsx:157`.
- `web/src/Inicio.tsx` -- `conferirEnviado` (79), `pedir` (103: a resposta é descartada se `n !== pedido.current`, inclusive ao sair da tela), `buscarSozinho`, `agir` (175), `corrigir` (206), `salvarRegistro` (232), painel `andamento` (321), `emAndamento` (53).
- `web/src/App.tsx` -- `salvarAba` (447), `pendente` (488), `sairEdicao` (510), `<Inicio>` (551), volta de "Meu ciclo" (609), `abaDoCiclo` (444). `main.tsx` usa `StrictMode`: efeitos montam duas vezes em desenvolvimento.
- `server/cadastro.ts:213` -- excluir a matéria apaga o bloco em andamento. Só leitura; o servidor não muda.
- Testes: `e2e/registro.spec.ts:30-63` (`as`, `emCurso`, que grava 42 min, `noBancoAberto`, `perderResposta`, `abrir`), `e2e/app.ts` (`noBanco`, `app.reiniciar`). Expectativas sensíveis: `e2e/registro.spec.ts:72` (lista de `.btn`), `591` e `887` (chaves de `sessionStorage`), `710` (região `status` única), `e2e/proximo.spec.ts:108` (nenhuma busca extra), `70`, `355`.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/proximo.ts`, `app/shared/proximo.test.ts` -- `fimPrevisto(iniciadoEm, duracao): Date`; `textoHorario` no passado; texto da notificação. Testes da hora exata e da virada da meia-noite.
- [x] `app/web/src/relogio.ts` -- segundo parâmetro opcional: instante em que também deve chamar.
- [x] `app/web/src/lembrete.ts` -- hook com o estado do lembrete, título, notificação, permissão e canal entre abas.
- [x] `app/web/src/App.tsx` -- usar o hook; clique na notificação; busca depois de salvar o edital.
- [x] `app/web/src/Inicio.tsx`, `app/web/src/styles.css` (só se preciso) -- informar respostas ao hook; texto, botão e resposta no painel.
- [x] `app/e2e/lembrete.spec.ts` -- um teste ou mais por linha da Verification e da matriz; `Notification` simulada, relógio fixo. Troca entre duas abas: também com a `Notification` real e `grantPermissions`, conferindo `close` na primeira.
- [x] `app/e2e/proximo.spec.ts`, `app/e2e/registro.spec.ts` -- só o que a mudança de texto ou a hora real exigir.

**Acceptance Criteria:**
- E04-REQ-31: WHEN o fim previsto chegar, the system shall anunciar o texto do lembrete numa região `role="status"` que já estava no painel, logo abaixo da linha de horário, uma vez só, com o formulário aberto ou fechado.
- E04-REQ-33: WHEN o usuário responder ao pedido e o botão sair da tela, the system shall pôr o foco no título da tela, e não perdê-lo.
- E04-REQ-34: IF criar a notificação lançar erro, THEN the system shall seguir com título e texto.

## Implementation Notes

- `web/src/lembrete.ts` (`useLembrete`) guarda o bloco conhecido no `App`; `Inicio` informa cada resposta dentro de `pedir` e `conferirEnviado`, antes do descarte.
- Pedido que sai antes de o bloco sair de andamento pode voltar depois com ele: `saida` guarda até que número ignorar essa resposta.
- `e2e/registro.spec.ts`: o teste do parcial sem plano guardado já era instável (segundo o construtor, 9 falhas em 15 na versão sem esta mudança). Ele começa o mesmo bloco duas vezes no mesmo segundo do servidor, e as sessões se somam. Ganhou 1 s de espera entre os inícios; nenhuma expectativa mudou.
- `styles.css` e `e2e/proximo.spec.ts` não precisaram mudar.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass

- verdicts: 3 findings — high 0, medium 2, low 1, false 0, maybe-false 0
- findings:
  - `[medium]` `[patch]` O fim chega com o foco em "Avisar no fim do bloco" e o foco se perde — contraria "foco igual quando o fim chega"; o foco agora vai ao título, com e2e.
  - `[low]` `[reject]` Resposta perdida de "Desfazer início" ou "Corrigir registro", descoberta por uma busca posterior, não avisa as outras abas — real, mas exige perder a resposta com duas abas no mesmo bloco e não repetir a ação, que avisaria; a outra aba se acerta ao agir ou buscar. O aviso a cada busca pediria mais estado.
  - `[medium]` `[patch]` Se o navegador deixa sem resposta o pedido fechado, o botão para de funcionar — a saída antecipada de `pedirPermissao` foi retirada; e2e com o primeiro pedido sem resposta. Que navegador faz isso não foi verificado.

## Design Notes

**Onde mora:** o `App` usa o hook, porque `Inicio` sai da página nas outras telas. O hook guarda, por referência, um só bloco conhecido: `{ id, iniciadoEm, fim, materia, assunto, ativo, armado }`, ou nulo. `lembrando = ativo && agora >= fim` decide título e texto do painel.

**Estado do servidor (`aplicar`):** bloco em andamento, com hora e sem `semAssunto`: mesma chave (id + `iniciadoEm`) atualiza os nomes, põe `ativo` e mantém `armado`; chave nova cria outro, com `armado = agora < fim`. Qualquer outro estado: nulo. É isso que dá a D39: corrigido depois do fim nasce desarmado.

**Ordem das respostas:** cada pedido que traz estado recebe um número ao sair; `aplicar` ignora número menor que o último aplicado. Em `Inicio`, chamar `aplicar` dentro de `pedir`, logo depois da resposta e **antes** do descarte por `pedido.current`, e também para a resposta de `conferirEnviado`. Assim vale fora da tela.

**Saiu e voltou:** depois de registrar, desfazer ou confirmar um envio perdido, se o estado devolvido não tem aquele bloco em andamento: `saiu(chave)`, que põe `ativo` falso nesta aba, se a chave for a conhecida, e avisa as outras. Isso cobre a resposta que chega depois de uma busca mais nova. Depois de corrigir, se o bloco está em andamento: avisar `voltou(chave)`. Também avisar `saiu` se o edital salvo tirou o bloco.
Quem recebe (`BroadcastChannel`; sem ele no navegador, segue sem): chave diferente da conhecida, ignora; igual, muda só `ativo`, não toca em `armado`, não busca, e passa a ignorar as respostas de pedidos que já tinham saído.

**No fim (`ver`, pelo prazo e pelo relógio):** atualizar `agora`; se `armado` e `agora >= fim`, desarmar já, com ou sem permissão e com `ativo` ou não. Com permissão `granted`, `api.proximo()` direto, nunca por `pedir`/`buscarSozinho`. Na volta: se o conhecido não é mais o mesmo objeto, parar. Falhou: notificar só se `ativo`. Veio: `aplicar`; se continua o mesmo e `ativo`, notificar; se o estado não tem aquele bloco, entregar a resposta a `Inicio`, se montado, que a mostra por `pedir(async () => resposta, …)` só se `esperando` for falso (traz a D30, sem segunda busca). Guardar a última chave notificada, para o relógio atrasado não repetir.

**Notificação:** `tag` = `studly-<id>-<iniciadoEm>`, sem `renotify`. Fechar quando o bloco conhecido muda, some ou deixa de estar `ativo`, e em `pagehide`. `try/catch` no construtor. No clique: `window.focus()`, fechar e ir à tela inicial, lendo os valores atuais por referência. Só sai de "Meu ciclo" e do cadastro. Fica onde está se alguma aba do cadastro está pendente ou se há horário digitado no formulário de faixa (início ou fim); em "Meu ciclo", conta só o que ele está pedindo.

**Relógio:** o prazo dispara `ao` se `Date.now() >= instante`; se disparou antes, rearma. Espera limitada a 2^31−1 ms. Quem chama passa o fim só enquanto o `agora` do estado é menor que ele; se nesse meio-tempo passou, dispara com espera 0. `Inicio` também o usa para a linha de horário, inclusive no bloco `semAssunto`.

**Painel:** o botão, ou a resposta, aparece com o formulário fechado, `agora < fim`, com hora e sem `semAssunto`; não depende de `ativo` (D35: o resto do painel não muda). Botão: permissão lida no desenho é `default`. Resposta: só se o pedido foi feito para este início (guardar a chave no hook, para sobreviver a "Meu ciclo"); o texto segue a permissão lida no desenho. Permissão que já existia antes: nada. Se a resposta ao pedido chega com `agora >= fim`, desarmar sem notificar. Guarda de clique duplo (`e.detail > 1`) como nos outros botões.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Auto Run Result

Status: built

**Resumo:** no fim previsto, o título da aba e o painel lembram de registrar e, com permissão, sai uma notificação do sistema. O lembrete sai quando o bloco é registrado ou desfeito, nesta aba ou em outra, e volta quando o registro é corrigido.

**Arquivos** (em `app/`):
- `shared/proximo.ts`, `shared/proximo.test.ts` — fim previsto, horário no passado, texto da notificação
- `web/src/relogio.ts` — também dispara em um instante dado
- `web/src/lembrete.ts` — novo: título, notificação, permissão e aviso entre abas
- `web/src/App.tsx` — usa o lembrete, clique na notificação, busca depois de salvar o edital
- `web/src/Inicio.tsx` — texto, botão e resposta no painel; informa as respostas do servidor
- `e2e/lembrete.spec.ts` — novo, 42 testes
- `e2e/registro.spec.ts` — espera de 1 s em um teste instável

**Revisão:** 3 achados: 2 médios corrigidos; 1 baixo rejeitado (resposta perdida de desfazer ou corrigir não avisa as outras abas; motivo no Review Triage Log). Adiado: 1, anterior a esta história.

**Nova revisão recomendada:** não. As 2 correções médias são pontuais, têm teste próprio, e não há risco específico a nomear.

**Verificação** (em `app/`, depois das correções):
- `npm test`: 198 de 198
- `npm run typecheck`: sem erros
- `npm run test:e2e`: 123 de 123

**Riscos restantes:**
- Não conferidos: aparência da notificação no sistema, diálogo real de permissão, suspensão real do computador e leitor de tela.
- A resposta ao pedido de permissão aparece na tela, mas não é anunciada por leitor de tela; o foco vai ao título.
- Pedido fechado e deixado sem resposta pelo navegador, com a permissão dada depois nas configurações: não notifica até recarregar ou pedir de novo. Título e texto funcionam.
