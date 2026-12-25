---
title: 'Pausar sozinho por inatividade'
type: feature
ticket: '2'
created: '2026-12-25'
status: built
baseline_revision: '957db837a5a1df0141d869c3e2e3d067aad7dc2d'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/tickets/story-pausar-sozinho-por-inatividade.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/research-pausar-sozinho-por-inatividade/research-pausar-sozinho-por-inatividade.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E07-REQ-10, E07-REQ-11, E07-REQ-17, E07-REQ-18, E07-REQ-24, E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30, INV-10

**Problem:** O cronômetro da história 1 conta mesmo com o usuário longe do computador ou com o app fechado. O tempo do registro sai inflado.

**Approach:** O servidor lê há quanto tempo o GNOME está sem uso e, com 5 min ou mais, grava uma pausa por inatividade desde o último sinal. Antes de 30 min ela volta sozinha; depois, espera "Continuar". "Eu estava estudando" devolve o tempo. Os textos e detalhes da história valem ao pé da letra.

## Boundaries & Constraints

**Always:**
- INV-10 — Ativo vs. passivo: o app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas). Pausa nunca entra em `registro_bloco`.
- A história e as decisões D69 a D96 vencem a pesquisa. A D93 substitui a D90; a D94 altera a D71.
- Esquema 8 e `schema.sql` não mudam. Bloco sem cronômetro nunca lê o uso.
- O app só lê há quanto tempo o computador está sem uso, por `gdbus`, sem shell.
- `sinal_em` igual a `iniciado_em` tem um significado só, em uma função só, com nome e comentário que o digam (D93).
- Os testes da 7.1 e do épico 4 continuam a passar sem afrouxar. As únicas adaptações permitidas estão em Design Notes, "Testes da 7.1 que mudam".

**Never:**
- Pomodoro (7.3): opção, texto, modo ou aviso. Campo na tela para os 5 ou 30 min. Detecção fora do GNOME.
- Dependência npm nova, service worker, rota de leitura do uso, variável de teste no app do usuário.
- Reaproveitar `notificada` ou `semConfirmar` de `lembrete.ts`: são só do aviso do fim.
- Abrir sessão gráfica de teste (gnome-shell aninhado, mutter, `dbus-run-session`), mudar configuração do GNOME, bloquear a tela ou suspender. Ler o uso real por `gdbus`, só de consulta, pode.
- Abrir `~/.local/share/studlyapp`. Afrouxar, pular ou apagar teste.

## I/O & Edge-Case Matrix

Bloco de 56 min começado às 14:05:00 com cronômetro e último sinal às 14:20:00, salvo indicação. Cada linha é a da tabela "Verification" da história, que traz os textos por extenso, o método (automático ou e2e) e vale em caso de dúvida.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-24 | Em uso fora do app | 56 min de uso, nenhum evento na página | Nenhuma pausa; termina 15:01 com 56 | — |
| E07-REQ-24 | Sem leitura | Sem cronômetro; pausado pelo usuário 20 min; parado por corrigir; terminado | 0 leituras, nenhuma pausa por inatividade | — |
| E07-REQ-24 | Horas das leituras | Nenhum uso depois das 14:20; leitura mais lenta que o intervalo | De 30 em 30 s e também 14:24:59, 14:25:00 e 14:49:59; nunca duas juntas | — |
| E07-REQ-24, 25 | Volta às 14:24:45 | Leitura de 30 s às 14:24:40, uso seguido | Nenhuma pausa | — |
| E07-REQ-24, 26 | Volta às 14:49:45 | Leitura de 30 s às 14:49:40, uso seguido | Volta sozinho | — |
| E07-REQ-25 | Limite de 5 min | Sinal às 14:24:59; sem sinal às 14:25:00 | Conta tudo; pausado desde 14:20 com 15 min | — |
| E07-REQ-25 | Depois da pausa do usuário | 14:20 a 14:30, sem sinal depois | A de inatividade começa 14:30 | — |
| E07-REQ-25 | Fim antes | Último sinal 14:58 | Termina 15:01 com 56, sem pausa | — |
| E07-REQ-26 | Volta sozinho | Sinal às 14:27 | Pausa 14:20 a 14:27, texto da volta, fim 15:08, 56 com `ajustado` 0 | — |
| E07-REQ-25, 29 | Pausa aberta vista em outro dia | Desde 14:20 de 24/12, olhar em 24, 25 e 26 | "desde 14:20"; "desde ontem, às 14:20"; "desde 24 de dezembro, às 14:20", sempre 41:00 | — |
| E07-REQ-26 | Volta vista em outro dia | 14:20 a 14:27 de 24/12, olhar em 24, 25 e 26 | ", das 14:20 às 14:27."; " ontem, das …"; " em 24 de dezembro, das …"; com "Esse tempo não conta." e o botão | — |
| E07-REQ-26 | Pausa que virou o dia | 23:50 a 00:10, olhar em 25 e 26 | "de ontem, às 23:50, até hoje, às 00:10."; "de 24 de dezembro, às 23:50, até ontem, às 00:10." | — |
| E07-REQ-26, 27 | Limite de 30 min | Sinal 14:49:59; sinal 14:50:00 e "Continuar" 15:00 | Volta sozinho; espera, pausa de 40 min, fim 15:41 | — |
| E07-REQ-28 | Devolver | 14:28 a fechada; 14:31 a aberta; 15:10 a aberta | Fim 15:01; "Faltam 30:00" e fim 15:01; termina na hora com 56 | — |
| E07-REQ-28 | Repetir, superar, falhar | Devolver duas vezes; outra pausa começa; servidor parado | Uma devolução; o botão some; texto de falha, estado igual | Permite tentar de novo; foco no botão |
| E07-REQ-28 | Devolução que termina | 15:10, aberta desde 14:20 | Região de status: "50 min devolvidos." e o texto de terminado; o botão some | — |
| E07-REQ-28 | Terminar sem devolver | Até 15:08, foco em "Eu estava estudando", formulário aberto e fechado | Somem texto e botão; foco no título; 56; "Pausas: 7 min por inatividade." | — |
| E07-REQ-28 | Pedido atrasado | Atendido às 15:08 ou 15:40 | Marcada devolvida; contado 56, campo e `ajustado` iguais | — |
| E07-REQ-28 | Corrigir e devolver | Pausa 14:20 a 14:27, salvo 14:50, corrigido, devolvido sem continuar | Botão presente; campo de 38 para 45; `ajustado` 0; segue pausado | — |
| E07-REQ-29, 11 | App fechado | 14:20 a 14:24; a 14:40; até 9:00 do dia seguinte | Conta; pausa de 20 min e volta; pausado com 15 min, espera "Continuar" | — |
| E07-REQ-29 | Na hora ou de uma vez | As mesmas leituras a cada 30 s ou no fim | Pausas e contado iguais | — |
| E07-REQ-29 | Começado na 7.1 | `sinal_em` = início; primeira leitura 14:50; 15:20; 14:30 e sem uso 14:35 a 14:42 | 45 sem pausa; terminado com 56 sem pausa; uma pausa só, 14:35 a 14:42 | — |
| E07-REQ-29, 25 | Novo, sem uso | Desde o clique em "Começar" | `sinal_em` 14:04:59; às 14:10:00, pausado desde 14:05 com 0 min | — |
| E07-REQ-29 | Valor reservado | Sinal que daria o próprio início | Grava 14:04:59, nunca 14:05:00 | — |
| E07-REQ-30 | Falhas | Duas; três; uma certa depois; comando ausente ou sem resposta | Sem aviso; aviso; some; não trava e termina na duração | Cada leitura falha a partir da terceira vale como sinal |
| E07-REQ-10 | Notificações | Página aberta na pausa e na volta; página que só percebe depois | Duas, a primeira com `requireInteraction`; só a da volta | — |
| E07-REQ-10 | Fechar a da pausa | Cada caminho da história; volta sozinho já sem permissão | Fecha em todos; só a volta sozinho com permissão gera outra | — |
| E07-REQ-10 | Fechar a da volta | Devolver; outra pausa; terminar | Fecha nos três | — |
| E07-REQ-10 | Não fechar | 30 min ou mais com uso de volta; servidor sem resposta | "Cronômetro pausado" fica até o clique; nada fecha | — |
| E07-REQ-10 | Duas abas | "Continuar" em uma; "Eu estava estudando" em uma | A outra não avisa "Cronômetro de volta" e fecha a da pausa em até 10 s | — |
| E07-REQ-10 | Texto com data | Início 23:35; sinal 23:50 avisado no dia 24; sinal 23:58 avisado no dia 25 | "desde 23:50."; "desde 24 de dezembro, às 23:58." | — |
| E07-REQ-17, 18 | Resumo | 7 min por inatividade e 3 do usuário; a primeira devolvida | "Pausas: 7 min por inatividade e 3 min suas."; "Pausas: 3 min suas.", com a devolvida no banco | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`, conferidos no código de `957db83` (igual ao da pesquisa em `app/`).

- `shared/cronometro.ts` -- `Pausa`, `Cronometro`, `aberta`, `pausadoDesde`, `descontado`, `situacao`, `fimDoCronometro`, `textoContagem`, `textoPausas`, `dia`/`quando`; tudo puro
- `shared/proximo.ts` -- `PedidoCronometro`; o pedido de devolver leva também `pausa`
- `server/cronometro.ts` -- `achar`, `iniciarCronometro` (`sinal_em`), `pausarCronometro`, `continuarCronometro`, `fecharPausa`; não avaliar os 5 min aqui: os testes da 7.1 saltam a hora
- `server/proximo.ts` -- `emAndamento` (reusar para achar o bloco; sem assunto não lê), `mudarCronometro` (reusar em `devolver`)
- `server/index.ts` -- `ACOES`, `rotaProximo`, `createHandler`, `start`, `close`; `Running`
- `server/registro.ts` -- sem mudança esperada: `pararCronometro` já fecha a pausa aberta, e `resumoDe` já soma por tipo
- `web/src/lembrete.ts` -- `aplicar`, `acertar` (fecha toda notificação cuja tag não é a do fim), `notificar`, `receber`, `Mensagem`
- `web/src/Inicio.tsx` -- `pedir`, `agir`, `corrigir`, `contadoDe`, `refSome`, `noCronometro`, região `role="status"`, `.cronometro`
- `web/src/Registro.tsx` -- `Rascunho.paradoEm`, `rascunhoGravado`, `TempoContado`, `contouMais`
- `web/src/api.ts`, `web/src/styles.css`
- `e2e/servidor-relogio.ts`, `e2e/servidor.ts`, `e2e/app.ts` (`irPara`, `reiniciar`), `e2e/notificacao.ts` (`simular` guarda as chaves das opções), `e2e/cronometro.spec.ts` (auxiliares a reaproveitar)

## Tasks & Acceptance

**Execution:**
- [x] `shared/cronometro.ts`, `shared/cronometro.test.ts` -- `id` em `Pausa`, `semDeteccao?` em `Cronometro`, constantes de 5 e 30 min, regra da leitura, próxima leitura, pausa que se pode devolver, textos novos -- uma regra só para servidor e tela
- [x] `server/cronometro.ts`, `server/proximo.ts`, `shared/proximo.ts` -- `sinal_em` = início − 1 s; aplicar uma leitura no banco; `devolver` -- E07-REQ-25 a 29
- [x] `server/uso.ts` -- leitura por `gdbus`, timer encadeado, `emDia`, falhas, encerrar -- E07-REQ-24 e 30
- [x] `server/index.ts` -- leitura injetável em `start`, espera de `emDia` em toda rota `/api/proximo*`, clique como sinal, rota `/api/proximo/devolver`, `semDeteccao` no estado, armar depois do `listen`, encerrar em `close` -- liga tudo
- [x] `server/uso.test.ts`, `server/cronometro.test.ts` -- linhas automáticas da matriz, com o id do requisito no nome
- [x] `e2e/servidor-relogio.ts`, `e2e/servidor.ts`, `e2e/app.ts` e um auxiliar comum ao teste de unidade -- uso simulado e leituras no caminho de cada salto -- os 39 e2e da 7.1 passam iguais
- [x] `web/src/api.ts`, `web/src/Inicio.tsx`, `web/src/Registro.tsx`, `web/src/styles.css` -- texto da volta, "Eu estava estudando", "N min devolvidos.", aviso sem detecção, campo que acompanha a devolução -- E07-REQ-26, 28 e 30
- [x] `web/src/lembrete.ts` -- notificações da pausa e da volta, fechamento e clique em outra aba -- E07-REQ-10
- [x] `e2e/inatividade.spec.ts` -- linhas e2e da matriz, inclusive os dois defeitos medidos no protótipo: "Continuar" em outra aba e o campo de 38 para 45
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md`, seção "Cronômetro do bloco" -- os dois textos exatos da D93 (linha de `sinal_em` e item da lista) e o que mudou: tipo `inatividade`, regra dos 5 e 30 min, leituras, devolver -- a história pede

**Acceptance Criteria:**
- E07-REQ-24: ENQUANTO o cronômetro estiver ligado, o app deve ler o uso só pelo servidor, sem depender de aba aberta.
- E07-REQ-24: QUANDO o app encerrar, o servidor deve abandonar a leitura em curso sem gravar nada nem deixar processo filho.
- E07-REQ-28: ENQUANTO a devolução estiver em envio, o app deve desabilitar os botões e ignorar o segundo clique.
- E07-REQ-28: QUANDO o app devolver o tempo com o cronômetro ainda contando, o foco deve ir ao título, salvo se o usuário já o levou para outro lugar.
- E07-REQ-10: SE a devolução feita em uma aba terminar o cronômetro, ENTÃO nenhuma aba deve notificar "Cronômetro terminado" por isso.
- E07-REQ-10: SE o servidor não respondeu no fim, o aviso falso saiu e o cronômetro estava pausado por inatividade, ENTÃO o app deve fechar o falso e ainda avisar a pausa e, depois, o fim verdadeiro.

## Implementation Notes

- **Retomada (2026-12-25):** a primeira execução escreveu o código e os testes de todas as tarefas de `app/` e caiu durante os e2e (a sessão do GNOME caiu; sem indício de defeito do código). As mudanças sem commit em `app/` são dela: não descartar nem refazer. `npm test` 407 de 407 e `npm run typecheck` sem erros sobre esse código. Falta: comparar o diff com cada tarefa e completar o que faltar, atualizar `decisao-tecnologia-e-dados.md`, rodar os e2e, marcar as tarefas.

- **Conclusão (2026-12-25):** diff comparado com cada tarefa, sem código a completar. Nesta sessão: `decisao-tecnologia-e-dados.md` atualizado, com os dois textos da D93 iguais aos da história, e o título de um e2e corrigido (prometia a volta e o registro, que são de outro teste). `npm run typecheck` sem erros; `npm test` 407 de 407; e2e 243 de 243 (107, 79 e 57, em três partes simultâneas), sem falha nem pulado. Leitura real pelo `gdbus` respondeu em milissegundos. `schema.sql` sem mudança.

## Plan Change Log

## Review Triage Log

### 2026-12-25 — Review pass
- verdicts: 30 findings — high 0, medium 4, low 15, false 11, maybe-false 0
- findings:
  - Blind Hunter
  - `[false]` `[reject]` o tempo suspenso ficaria fora do tempo sem uso do Mutter — a pesquisa leu no código do Mutter 46 que acordar da suspensão zera o tempo ocioso; o acordar vale como sinal e a ausência inteira é medida do último sinal gravado. Suspensão real segue não testada.
  - `[low]` `[reject]` perder a detecção com a pausa por inatividade aberta termina essa pausa — ocorre, mas é o que a D69 e o E07-REQ-30 mandam (a hora de cada leitura vale como sinal), e exige o `gdbus` parar de responder no meio de uma ausência.
  - `[low]` `[reject]` erro do banco no timer para as leituras até o próximo pedido — só com o banco falhando depois de `busy_timeout` de 5 s, sem outro processo que o grave no uso comum; a busca de 10 s rearma.
  - `[low]` `[reject]` erro ao gravar o uso faz as rotas `/api/proximo*` responderem 500 — mesma causa rara; com o banco falhando, as próprias rotas também falhariam.
  - `[low]` `[reject]` `gdbus` lento atrasa o clique e a hora gravada em até 2 s — só com o GNOME sem responder; no uso comum são milissegundos.
  - `[low]` `[reject]` o clique vale como sinal antes de validar o corpo — clique de aba atrasada é uso do computador, como o plano diz; corpo malformado não sai do app.
  - `[false]` `[reject]` as leituras deveriam parar na pausa de 30 min ou mais — a história manda ler a cada 30 s enquanto o cronômetro não terminou, e o aviso de falta de detecção depende delas.
  - `[low]` `[reject]` o motivo da falha de leitura não é registrado — não muda nada para o usuário, e o app não tem registro de eventos.
  - `[low]` `[reject]` clique que falha cala o "Cronômetro de volta" daquela pausa — ocorre se o servidor cair no clique e a pausa depois voltar sozinha; quem clicou está na tela, e painel e tempo ficam certos. Avisar antes do envio é do plano; desfazer pediria outra mensagem entre abas.
  - `[low]` `[reject]` pausa que chega com o pedido de permissão aberto não notifica nem depois de aceito — janela de segundos com o usuário ausente; o fim já se comporta assim.
  - `[false]` `[reject]` devolver sem efeito não dá aviso — a história pede "uma devolução só", e o plano manda devolver o estado sem aviso.
  - `[low]` `[reject]` depois de recarregar, resposta perdida de "Corrigir" trata as devoluções como zero — exige recarga, resposta perdida, devolução anterior e tempo gravado menor que o contado, tudo junto.
  - `[false]` `[reject]` texto da volta e falta de detecção fora da região de status — a D75 define o que ela anuncia, e a história manda seguir a história 1; só "N min devolvidos." entra.
  - `[false]` `[reject]` ausência longa só em minutos e "devolvidos" maior que o ganho no fim — são os textos exatos da história: "Você ficou N min" e "50 min devolvidos.", com 41 aproveitados.
  - `[low]` `[reject]` o servidor de teste pode travar em vez de mostrar o erro, `subir` sem cenário falha, e a espera de 250 ms — o prazo do teste acusa a falha, todos os chamadores passam o cenário, e a espera é a mesma dos e2e anteriores.
  - Edge Case Hunter
  - `[low]` `[reject]` resposta do `gdbus` com mais de 1 s de variação simularia uso novo — cerca de dez leituras antes da pausa já fixam o maior valor visto; só ocorre se todas forem mais de 1 s mais lentas que uma posterior.
  - `[false]` `[reject]` suspender e acordar sem tocar em nada adianta o último uso — mesma refutação do primeiro achado: acordar zera o tempo ocioso.
  - `[low]` `[reject]` três falhas com pausa aberta de menos de 30 min a terminam — mesma causa e mesmo motivo do segundo achado.
  - `[low]` `[reject]` registrar nas duas primeiras falhas depois de reabrir não desconta o app fechado — só sem `gdbus` e no primeiro minuto; é o custo que o plano aceitou.
  - Verification Gap
  - `[medium]` `[patch]` nada provava que o servidor lê o uso sozinho, sem pedido da página — dois casos novos em `uso.test.ts`, por `start()` e sem GET; falham sem `uso.comecar()` ou `uso.rearmar()`.
  - `[medium]` `[patch]` nenhuma ação era enviada com a leitura vencida — caso novo em `uso.test.ts`, que registra às 14:40 com a leitura vencida; falha sem `await uso.emDia()` nas ações.
  - `[medium]` `[patch]` "Corrigir de novo" não provava que a devolução anterior deixa o tempo gravado — e2e novo: grava 36 com 40 contados, e o campo mostra 36, também depois de recarregar.
  - `[medium]` `[patch]` nada provava que a pausa terminada ao salvar não vira "Cronômetro de volta" em outra aba depois de corrigir — e2e novo com duas abas; falha sem a condição `paradoEm === null`.
  - `[low]` `[reject]` clique contado às outras abas e não desfeito na falha — o mesmo caso relatado pelo Blind Hunter.
  - Intent Alignment
  - `[false]` `[reject]` a pausa termina no sinal visto pela leitura, até uns 30 s depois do primeiro uso — é o limite da fonte, que só informa o último uso; a D96 o registra, e a linha da tabela pede só "volta sozinho".
  - `[false]` `[reject]` lê depois do fim nominal quando uma ausência ainda pode ter começado antes dele — é o que o E07-REQ-29 exige; terminado de vez, não lê, e há teste.
  - `[false]` `[reject]` empate no segundo do fim (último sinal às 14:56:00) pausa em vez de terminar — a história só manda terminar sem desconto se a duração vier "antes de 5 minutos"; no empate, não veio.
  - `[false]` `[reject]` três linhas "Teste automático" cobertas por e2e — os e2e observam superfície mais externa que a pedida.
  - `[low]` `[reject]` o clique vale como sinal antes de validar o pedido — o mesmo caso relatado pelo Blind Hunter.
  - `[false]` `[reject]` a documentação foi além dos dois textos da D93 e um teste da 7.1 usa o uso simulado — o plano pede os dois, e as asserções do teste não mudaram.

## Design Notes

**Regra (pura).** `S = MAX(sinal_em, início, fim da última pausa)`, em segundos. Para uma leitura feita em `em`, com último uso `sinal` (nunca depois de `em`):
1. `parado_em` preenchido ou pausa aberta que não é de inatividade: nada.
2. `sinal_em` = início (7.1, D93): só troca pela hora da leitura.
3. `sinal_em` no futuro passa a ser `em`. Sinal novo = avança mais de 1 s.
4. Pausa de inatividade aberta e sinal novo: a menos de 30 min do começo dela, fecha no sinal; senão, só grava o sinal.
5. Sem pausa aberta, sinal novo a 5 min ou mais de `S`: grava a pausa de `S` ao sinal, fechada, ou aberta se tiver 30 min ou mais.
6. Ainda sem pausa aberta e `em − S` de 5 min ou mais: abre em `S`.
- 5 e 6 só se `S + 5 min` ≤ fim previsto, calculado sem olhar `agora`. Não usar `situacao()`: app fechado às 14:20 e reaberto às 16:00 parece terminado, mas pausa desde 14:20.
- Todo `sinal_em` gravado passa por um ponto que troca o próprio início por início − 1 s.

**Próxima leitura (pura).** A mais cedo, depois da última leitura, entre: última + 30 s; `S` + 4:59; `S` + 5:00; começo da pausa de inatividade aberta + 29:59. Sem leitura anterior, ou relógio antes dela: já. Nenhuma se parado, com pausa do usuário, ou terminado de vez (agora ≥ fim e `S + 5 min` > fim; na 7.1, basta agora ≥ fim).

**Leitor (`server/uso.ts`).** Guarda em memória a última leitura, as falhas e uma promessa em voo.
- `emDia()`: devolve a promessa em voo; ou lê, se venceu; ou nada. Assim o `GET` de 10 s não multiplica leituras nem falhas.
- `setTimeout` global rearmado depois da resposta e depois de cada ação das rotas; sem leitura a fazer, nenhum timer. Usar o global permite `mock.timers` nos testes.
- `em` é medido antes de chamar. Depois da resposta, confere se foi encerrado e relê o bloco e o cronômetro dentro da própria transação.
- Falhas: nas duas primeiras nada se aplica; na terceira, aplica como sinal a hora da primeira e a de agora; depois, a de cada uma. Um acerto zera.
- `execFile('gdbus', …, { timeout: 2000, killSignal: 'SIGKILL', signal })`; saída validada por expressão exata `(uint64 N,)`.
- Custo aceito: com o app reaberto e o `gdbus` quebrado, o estado pode parecer terminado por cerca de 1 min, até a terceira falha.

**Rotas.** Toda `/api/proximo*`: `await emDia()`, depois `relogio()`. Em pausar, continuar e devolver, o clique entra antes como leitura com sinal = agora (vale de qualquer aba: clicar é usar o computador). Com isso: Pausar com a automática vencida fecha a automática no clique e abre a sua; com 30 min ou mais, segue a de inatividade (D84). Devolver aceita só a última pausa, se for de inatividade, não devolvida e com o id do pedido; aceita também terminado ou parado; fecha a aberta em agora. Nos outros casos devolve o estado, sem aviso.

**Avisos (`lembrete.ts`).**
- Uma função pura diz o acontecimento atual: `pausou` ou `voltou` com a pausa, ou nenhum (terminado, última pausa de outro tipo, ou devolvida). É a mesma "pausa que se pode devolver" que a tela usa.
- `Conhecido` guarda a chave do último acontecimento visto. Primeiro estado de um bloco: só guarda. Chave nova: avisa se há permissão e nenhum pedido dela aberto; sem isso, guarda igual.
- Uma `aberta` só. `acertar` fecha se a tag não é a do fim nem a do acontecimento atual; abrir outra fecha a anterior.
- Clique: antes de enviar Continuar ou devolver, a aba guarda e conta às outras, pelo canal que já existe, `{ bloco, início, pausa, hora do clique }`. Quem guardou não avisa `voltou` dessa pausa. Se ela aparece devolvida e o fim calculado é ≤ hora do clique, foi a devolução que terminou o cronômetro: desarma o aviso do fim. Antes de enviar, e não depois, porque a busca de outra aba pode chegar entre a gravação e a resposta.
- Estado que responde a um clique desta aba guarda a chave sem avisar.

**Tela.** O texto da volta e "Eu estava estudando" ficam junto do cronômetro, acima do formulário. O botão é o mesmo elemento com a pausa aberta ou fechada, para não perder o foco quando ela volta sozinha; usa `refSome`. "N min devolvidos." é um estado da tela, na região de status, visível: some quando a situação ou a última pausa muda, ou em qualquer outra ação. O aviso sem detecção fica fora da região, enquanto não terminado. Minutos: arredondados como em `textoPausas`.

**Campo.** O rascunho da correção guarda também quantas pausas estavam devolvidas (ausente = 0). Mudou: o campo volta a seguir o contado. Não comparar minutos: uma nova tentativa pode ter gravado menos de propósito.

**Testes da 7.1 que mudam, e por que a proteção continua:**
- `server/cronometro.test.ts`, "começar grava um cronômetro": `sinal_em` esperado vira 14:04:59. É a D93; o resto da linha segue comparado por inteiro.
- `server/cronometro.test.ts`, "pelas rotas, com o relógio do servidor": saltava de 14:05 a 14:20 sem leituras, o que agora é ausência de 15 min. O teste passa um uso simulado "sempre em uso" e faz, na hora de cada uma, as leituras que o tempo real faria no caminho. Todas as asserções ficam; a pausa ganha o `id` na comparação. A proteção continua porque o que se afirma (400, 405, estado igual depois de reiniciar, pausa de 14:20 a 14:27) não muda, e uma pausa falsa a mais o faria falhar.
- `shared/cronometro.test.ts`: o auxiliar `pausa` ganha `id`. Nenhuma asserção muda.
- e2e da 7.1: nenhum texto de teste muda. O servidor de teste faz as leituras do caminho antes de confirmar a hora; padrão, em uso o tempo todo.

## Verification

**Commands** (em `app/`, em primeiro plano):
- `npm run typecheck` -- expected: sem erros
- `npm test` -- expected: 0 falhas, 0 pulados
- `npx vite build` e, depois, `npx playwright test --shard=1/3`, `2/3` e `3/3` ao mesmo tempo, cada uma com `--output` próprio, com `wait` (uns 7 min, prazo de 600000 ms) -- expected: 0 falhas; equivale a `npm run test:e2e`

**Manual checks:**
- Uma leitura real, só de consulta, pela função de `server/uso.ts`: responde um número de milissegundos.
- `git diff` de `server/db/schema.sql` vazio. Os dois textos da D93 idênticos aos da história.
- Não verificável aqui, só relatar: suspensão real, tela bloqueada, ausência real de 5 min, notificação real do GNOME, leitor de tela.

## Auto Run Result

Status: built

**O que mudou:** sem uso do computador por 5 min, o cronômetro pausa desde o último sinal, e o tempo não conta. Antes de 30 min ele volta sozinho; depois, espera "Continuar". "Eu estava estudando" devolve a última pausa. O app avisa quando pausa, quando volta e quando o computador não informa o uso.

**Arquivos (em `app/`, salvo indicação):**
- `shared/cronometro.ts`, `shared/proximo.ts` -- regra da inatividade, próxima leitura, pausa que se pode devolver, textos, pedido de devolver
- `server/uso.ts` (novo) -- leitura por `gdbus`, timer, falhas e encerramento
- `server/cronometro.ts`, `server/proximo.ts`, `server/index.ts` -- aplicar a leitura no banco, devolver, rota nova e uso em dia antes de cada resposta
- `web/src/Inicio.tsx`, `Registro.tsx`, `api.ts`, `lembrete.ts`, `styles.css` -- texto da volta, botão, avisos, campo que acompanha a devolução, notificações
- `server/uso.test.ts`, `e2e/inatividade.spec.ts`, `e2e/uso-simulado.ts` (novos), `server/cronometro.test.ts`, `shared/cronometro.test.ts`, `e2e/app.ts`, `e2e/servidor.ts`, `e2e/servidor-relogio.ts` -- testes e uso simulado
- `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- textos da D93, regra, leituras e devolução

**Revisão (thorough, 4 lentes, 30 achados):** 4 `patch` médios, todos de teste que faltava, sem mudança no código do app; 0 adiados; 26 rejeitados (15 baixos e 11 falsos), cada um com o motivo em "Review Triage Log".

**Revisão de acompanhamento:** `false`. Corrigidos: 0 altos, 4 médios, 0 baixos. São só testes, e cada um falhou sem a proteção correspondente; não há risco específico por verificar neles.

**Verificação, na árvore final:**
- `npm run typecheck`: sem erros
- `npm test`: 410 de 410, 0 pulados
- `npx vite build` e e2e em três partes simultâneas: 245 de 245 (107, 81 e 57), 0 falhas, 0 pulados
- Leitura real pelo `gdbus`: respondeu 142 ms. `schema.sql` e `package.json` sem mudança
- Tabela de casos: todas as linhas têm teste que rodou e passou

**Riscos restantes:**
- Não verificável aqui: suspensão real, tela bloqueada, ausência real de 5 min, notificação real do GNOME, leitor de tela.
- Se "Continuar" ou "Eu estava estudando" falhar e a mesma pausa depois voltar sozinha, nenhuma aba notifica "Cronômetro de volta". Painel e tempo ficam certos.
- Se o `gdbus` parar de responder no meio de uma ausência, a terceira falha vale como uso e termina a pausa de menos de 30 min (D69). O painel avisa que não há detecção.
- App reaberto com o `gdbus` quebrado: por cerca de 1 min, até a terceira falha, o tempo fechado ainda aparece contado, e um registro salvo nesse minuto não o desconta.
