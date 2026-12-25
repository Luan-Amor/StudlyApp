---
title: 'Pesquisa: Pausar sozinho por inatividade'
type: codebase
ticket: '2'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro'
commit: 'f7031832704d9fcc47da1499d0b806558ba06775'
status: final
created: '2026-12-25'
---

# Pesquisa: Pausar sozinho por inatividade

Caminhos a partir de `app/`. **Medido** = rodado em 2026-12-25 num protótipo descartável sobre o código da 7.1 (`f703183`), com bancos temporários. O resto foi lido no código ou é sugestão, e está dito.

## Recomendação

Sem dependência, rota de leitura ou esquema novos. Três peças:

1. **Regra pura em `shared/cronometro.ts`:** `aplicarSinal(cronômetro, bloco, sinalEm, em, sinal)` devolve as pausas a abrir ou fechar e o novo `sinal_em`. É a única que cria pausa por inatividade.
2. **`server/uso.ts` (novo):** a leitura do GNOME, o timer encadeado, as falhas e `emDia()`, que toda rota `/api/proximo*` espera antes de responder. `start()` recebe a leitura como já recebe `agora`; `close()` a encerra.
3. **Avisos em `lembrete.ts`:** uma função pura diz o acontecimento atual (`pausou-<id>`, `voltou-<id>` ou nenhum); a aba avisa quando ele muda. O aviso do fim continua com o mecanismo de hoje, à parte.

Medido com as três: typecheck limpo; 29 testes próprios de servidor; 7 e2e novos; os 39 e2e do cronômetro e os 42 do lembrete passam **sem mudar nenhum**. Dos 361 de unidade, 3 pontos precisam de ajuste (ver Testes).

**Não prototipado:** textos de outro dia e de depois da volta, "7 min devolvidos.", o aviso "Sem detecção" na tela e as duas correções da seção Tela.

## Regra

Medida em `S = MAX(sinal_em, início do bloco, fim da última pausa)`. Para cada leitura feita em `em`, com último uso em `sinal`:

1. `parado_em` preenchido, ou pausa aberta que não é por inatividade: nada.
2. Pausa por inatividade aberta e sinal novo: se passaram menos de 30 min do começo dela, fecha no sinal; senão, só grava o sinal.
3. Sem pausa aberta e sinal novo a 5 min ou mais de `S`: grava a pausa de `S` ao sinal, já fechada, ou aberta se tiver 30 min ou mais (app ou computador parado).
4. Ainda sem pausa aberta e `em − S` de 5 min ou mais: abre a pausa em `S`.
5. Em 3 e 4, só se `S + 5 min` não passar do fim previsto. **Não usar `situacao()` aqui:** app fechado às 14:20 e reaberto às 16:00 já parece "terminado", mas a história manda pausar desde 14:20.

Medido: 400 cenários sorteados, com as leituras aplicadas na hora ou em dois lotes, deram as mesmas pausas; e as linhas da tabela Verification sobre 5 e 30 min, devolução, app fechado e falhas.

## Bloco aberto na atualização da 7.1

`sinal_em` da 7.1 é sempre igual ao início (`server/cronometro.ts:34`). Medido **sem** regra própria, como diz a D90:

| Atualiza às | Resultado |
| --- | --- |
| 14:50, contando | pausa aberta desde o início; 45 min contados viram 0 |
| 15:20, **já terminado com 56** | deixa de estar terminado: pausado, com 0 min |
| 14:30, e outra ausência às 14:35 | a primeira pausa fecha sozinha com 25 min, e "Eu estava estudando" só alcança a segunda: **o tempo se perde** |

A D90 supõe que "nada se perde"; a última linha mostra que se perde.

**Como evitar, sem mexer no esquema:** a 7.2 grava `sinal_em` = início − 1 s ao começar. Um `sinal_em` igual ao início passa a significar "da 7.1, nunca lido": a primeira leitura só o troca por agora. A regra usa `MAX(sinal_em, início)`, então o 1 s não muda nenhuma conta, e, como um sinal só vale se avançar mais de 1 s, a 7.2 nunca grava o próprio início. Custo: uma expressão ao começar e uma condição na regra. Medido: às 14:50 segue contando com 45; às 15:20 segue terminado com 56. O tempo com o app fechado para atualizar conta, como na 7.1. Isso muda a D90 (P1).

## Leitura do GNOME

- **Chamada:** `execFile('gdbus', [...], { timeout: 2000, killSignal: 'SIGKILL', signal })`, sem shell. Medido: resposta real em 12 ms; comando ausente, erro em 4 ms; comando que ignora SIGTERM, morto em 2007 ms; resposta estranha, erro. O formato é `(uint64 371166,)`; validar com expressão exata.
- **Hora da leitura:** guardar `agora` **antes** de chamar. Se o computador dormir no meio, o sinal não fica no futuro.
- **Timer:** `setTimeout` encadeado, rearmado depois da resposta; nunca duas leituras juntas (uma promessa em voo, compartilhada com `emDia`). Sem cronômetro, ele só consulta o banco: 0 leituras (medido). Bloco de 56 min: 113.
- **Leituras a mais, 1 s antes dos limites:** só de 30 em 30 s, quem volta às 14:24:45 e segue mexendo é visto às 14:25:10 com "uso agora", e vira pausa falsa. Medido: ler também às 14:25:00 em ponto não basta, porque o uso visto ali já fecha 5 min. Resolve ler em `S + 4:59`, `S + 5:00` e `início da pausa + 29:59` (P4).
- **`emDia()` lê só se a leitura venceu** (30 s, um dos limites ou relógio para trás). Assim o `GET` de 10 s não multiplica leituras nem falhas, e a página que acorda antes do timer não recebe "terminado" falso.
- **Falhas:** contador em memória. Nas duas primeiras, nada se aplica. Na terceira, valem como sinal a hora da **primeira** falha e a de agora: a pausa do app fechado termina na reabertura, e não 1 min depois. `semDeteccao` vai no estado, posto pela rota. Reiniciar zera o contador, e o aviso volta em cerca de 1 min.
- **Encerrar:** em `close()`, limpar o timer e abortar antes de fechar o banco; quem voltar da espera confere o aborto antes de gravar. Medido com `gdbus` travado: fechou em 15 ms, sem processo filho.
- **Começar a ler só depois do `listen`:** com a porta ocupada, a segunda cópia não pode mexer no banco.
- **Suspensão:** o tempo ocioso do Mutter não anda durante ela, mas ele o zera ao acordar (ver fontes). Então acordar vale como uso: menos de 30 min, volta sozinho; mais, espera "Continuar". Não precisa de regra própria. Lido no código, **não testado com suspensão real**.
- **Precisão:** a hora da volta e o último sinal antes de fechar o app erram até 30 s. O GNOME só informa o último uso, não o primeiro.

## Pausa retroativa e outras ações

Tudo é síncrono dentro de `transacao`; só a leitura é assíncrona. Por isso ela relê o bloco e o cronômetro na própria transação, nunca o que viu antes de perguntar.

Nas rotas de Pausar, Continuar e devolver: `await emDia()`; depois aplicar o clique como sinal; depois a ação. Com essa ordem não há caso especial:

| Situação | Resultado (medido, salvo indicação) |
| --- | --- |
| Pausar com a pausa automática vencida e a tela ainda "contando" | fecha a automática no clique e abre a sua |
| Pausar ou desfazer com leitura em voo | vale a ação; a leitura não grava nada |
| Continuar com 30 min ou mais | fecha na hora do clique |
| Devolver duas vezes | a segunda só devolve o estado |
| Devolver às 15:10 a pausa aberta | termina com 56 |
| Registrar com pausa aberta | `pararCronometro` já a fecha (lido) |
| Corrigir e devolver | segue pausado, com 45; nenhuma leitura |
| Pausa do usuário | nenhuma leitura; a automática só começa no fim dela |
| Relógio 1 h adiantado; 1 h atrasado | pausa aberta desde o último sinal; conta 0 e se recupera, sem pausa falsa |

- O pedido de devolver leva o id da pausa: `Pausa` ganha `id`. Aceitar só se ela for a última do cronômetro, por inatividade e não devolvida.
- Continuar deve atualizar `sinal_em`; o clique como sinal já o faz, menos com pausa sua aberta (regra 1). Aí protege o `MAX` com o fim da última pausa.
- Tela que ainda não viu a pausa pode registrar mais que o contado: grava `ajustado` 1 sem avisar. É a D83, igual à 7.1.

## Tela

`lembrete.ts` hoje só tem um aviso, o do fim, que vem do relógio (`ver`, `conferirFim`). Os de inatividade vêm do estado recebido (`aplicar`).

- Guardar em `Conhecido` a última chave vista. Primeiro estado de um bloco: só guarda. Chave nova: avisa, se havia permissão e nenhum pedido dela aberto. Sem permissão, guarda do mesmo jeito, para não avisar atrasado. Isso cumpre "só a volta" sem lógica própria (medido).
- **Não reutilizar `notificada` nem `semConfirmar`:** são do fim, e trocá-los calaria o fim verdadeiro.
- `acertar` (`:161`) fecha qualquer notificação cuja tag não seja a do fim. Passar a comparar a sessão (bloco e início), senão a da pausa fecha na busca seguinte.
- Resposta a clique desta aba passa por `aplicar` com uma marca: guarda a chave sem avisar e desarma o fim se a devolução terminou o cronômetro.
- Medido: aviso falso do fim com o servidor inacessível, seguido de pausa desde 14:50: o falso fecha, saem a pausa, a volta e depois o fim verdadeiro.
- **Falta 1 (medido):** "Continuar" em outra aba faz esta avisar "Cronômetro de volta". O banco não distingue volta sozinha de clique. Sugestão: quem clica avisa as outras pelo canal que já existe (`BroadcastChannel`), com o id da pausa.
- **Falta 2 (medido):** corrigir e devolver deixa o campo em 38, não 45. `contouMais` (`Registro.tsx:188`) só olha `paradoEm`. Guardar no rascunho também o número de pausas devolvidas; se mudou, o campo volta a seguir. Não comparar minutos: uma nova tentativa pode ter gravado menos que o contado de propósito.
- `textoContagem` (`shared/cronometro.ts:101`) diz "por você" em toda pausa; `textoPausas` (`:134`) só soma as manuais.
- "7 min devolvidos." é o primeiro texto da região de status que não sai do estado: guardar na tela até a próxima mudança.

### A notificação fica na tela?

**Sim**, medido com o Chrome 152 e o GNOME Shell 46 numa sessão gráfica separada, sem tela: com `requireInteraction`, o Chrome envia urgência crítica, e o aviso continuava na tela 15 s depois, com uso. A de volta, comum, sumiu em menos de 8 s; sem ninguém usando, ficou, e sumiu depois que o uso voltou. As duas continuam na lista do GNOME. Fechar pela página funciona. Com "Não perturbe" ligado, o Chrome não marca a urgência, e ela não fica (lido no código). Não testei com a tela bloqueada nem na sessão do usuário.

## Testes

- `e2e/servidor-relogio.ts` passa a leitura simulada a `start()`, com o timer real desligado. A mensagem de hora leva também os períodos sem uso e se a leitura falha. Antes de confirmar, o arquivo faz, na hora de cada uma, as leituras que o tempo real faria, perguntando ao servidor quando é a próxima. Padrão: em uso o tempo todo. Nenhuma variável entra no app.
- Sem esse passo, todo salto de 5 min ou mais viraria pausa. Com ele, os 39 e2e da 7.1 passaram iguais.
- Nenhum outro e2e liga o cronômetro, então a entrada real (`server/index.ts`) nunca chama o `gdbus` neles.
- Ajustar em unidade: `server/cronometro.test.ts:94` (`sinal_em`, se P1 for aceita), `:503` (rotas: saltar com leituras) e o `id` no auxiliar de `shared/cronometro.test.ts:27`.
- `reiniciar` não simula app fechado: a hora anda com o servidor vivo. Parar, mudar a hora e só então subir.

## O que a internet diz

- **Mutter 46.0:** o tempo ocioso usa `g_get_monotonic_time`. https://raw.githubusercontent.com/GNOME/mutter/46.0/src/backends/meta-idle-monitor.c Na GLib é `CLOCK_MONOTONIC`, que não conta a suspensão. https://raw.githubusercontent.com/GNOME/glib/2.80.0/glib/gmain.c · https://man7.org/linux/man-pages/man2/clock_gettime.2.html
- **O que zera o tempo ocioso sem ninguém tocar no teclado:** acordar da suspensão, abrir a tampa, ligar ou tirar o carregador. https://raw.githubusercontent.com/GNOME/mutter/46.0/src/backends/meta-backend.c Também o fim de um bloqueio de descanso de tela, como o de um vídeo (primeiro arquivo).
- **GNOME Shell 46.0:** aviso comum some em 4 s, contados só com uso; o crítico não expira. https://raw.githubusercontent.com/GNOME/gnome-shell/46.0/js/ui/messageTray.js
- **Chromium (ramo principal, não a 152):** `requireInteraction` vira urgência crítica no GNOME, salvo com avisos desligados. https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/notifications/notification_platform_bridge_linux.cc
- **`requireInteraction`** não é Baseline: https://developer.mozilla.org/en-US/docs/Web/API/Notification/requireInteraction
- **Node 24:** `timeout`, `killSignal` e `signal` de `execFile`. https://nodejs.org/docs/latest-v24.x/api/child_process.html

## Armadilhas

1. Testar "terminado" antes da inatividade (Regra, item 5).
2. Aplicar a regra em `GET` só com o relógio, sem ler: quem voltou às 14:24:50 ganharia uma pausa.
3. Gravar com a resposta da leitura depois de `close()`: banco fechado.
4. Avaliar os 5 min dentro de `pausarCronometro`: quebra os testes da 7.1, que saltam. O lugar é a rota.
5. `emAndamento` ignora bloco sem assunto; a leitura também deve.

## Não encontrado

**Para o `epico-decisor`:**

- **P1 — Bloco aberto na 7.1.** A D90 aceita o caso porque "nada se perde", mas um bloco terminado volta a 0 min, e parte do tempo pode não ter devolução. Sugestão: a marca de 1 s, com um teste.
- **P2 — Terminado.** A D75 diz "nenhum" botão; E07-REQ-28 oferece "Eu estava estudando" até devolver ou começar outra pausa. Devolver ali não muda o tempo, só tira a pausa do resumo. Sugestão: não mostrar o texto da volta nem o botão depois de terminado.
- **P3 — Notificação da pausa depois de um clique.** Ela fica na tela, e clicar não gera outra que a substitua. Sugestão: fechá-la quando a pausa termina, por qualquer caminho.
- **P4 — Leitura "a cada 30 s".** Sugestão: aceitar também as três leituras nos limites; sem elas, ausência de 4:31 a 4:59 pode virar pausa.

**Não testado:** suspensão real, tampa e carregador; tela bloqueada; uma ausência real de 5 min; leitor de tela; banco do usuário, que não foi aberto.
