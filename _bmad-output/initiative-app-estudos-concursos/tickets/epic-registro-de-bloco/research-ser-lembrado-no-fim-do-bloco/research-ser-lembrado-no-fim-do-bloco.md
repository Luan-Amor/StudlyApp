---
title: 'Pesquisa: Ser lembrado no fim do bloco'
type: codebase
ticket: '4'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco'
commit: 'ceec7409d3e5aad033230222e848516c582e9a5c'
status: final
created: '2026-12-23'
---

# Pesquisa: Ser lembrado no fim do bloco

Caminhos a partir de `app/`. "Medido" = conferido em 2026-12-23 no Chrome 152 do sistema, sem janela, com Playwright 1.66.1, em página avulsa. O lembrete não foi prototipado no app. Base: `npm test` 195 de 195; os e2e não foram rodados.

## Recomendação

Só tela, sem dependência, service worker, rota nova ou mudança no banco.

1. **Conta pura em `shared/proximo.ts`:** `fimPrevisto(iniciadoEm, duracao): Date`, tirada da conta que já existe em `textoHorario` (linha 98). Chegou = `agora >= fim`. Usam-na a linha de horário, o painel, o título e a notificação.
2. **Relógio:** `useRelogio(ao, fim?)` (`web/src/relogio.ts:4`) ganha um `setTimeout` até `fim`. A volta de minuto, o foco e a volta à aba já existem e cobrem a suspensão. `Inicio` o usa para mudar o painel na hora; `App`, para título e notificação.
3. **Lembrete no `App`:** `Inicio` sai da página em "Meu ciclo" e no cadastro (`web/src/App.tsx:551`). `Inicio` informa ao `App` o bloco em andamento, ou nenhum; o `App` cuida do título, da notificação e do clique. Um arquivo `web/src/lembrete.ts` basta.
4. **Quando notificar:** a página "arma" o início (id + `iniciadoEm`) se o viu em andamento com `agora < fim`. No fim, se está armado, não foi notificado e a permissão é `granted`, busca `api.proximo()`, confere e notifica. A memória da página basta: recarregada depois do fim, ela não arma.
5. **`tag` por início** (`studly-<id>-<iniciadoEm>`), sem `renotify`: a segunda aba troca a primeira; outro bloco avisa de novo.
6. **Entre abas:** `BroadcastChannel` com id e `iniciadoEm` do bloco que saiu de andamento. Quem recebe fecha a sua notificação, cancela o prazo e devolve o título, sem buscar nem mudar o painel. Sem isso, "Duas abas" e "Fim do lembrete" não se cumprem juntos (ver Armadilhas; alcance na pergunta 1).

Descartadas: lembrete só em `Inicio` (some fora da tela inicial); service worker com `showNotification` (a D13 já o dispensa); buscar o estado a cada minuto depois do fim (quebra `e2e/proximo.spec.ts:108`, que exige nenhuma busca extra); marca em `localStorage` para só uma aba notificar (contraria a Verification, que pede a troca).

## Código existente

| O quê | Onde |
| --- | --- |
| Título "Studly", fixo; nada usa `document.title` | `web/index.html:6` |
| Bloco em andamento: id, matéria, assunto, duração, início, `semAssunto` | `shared/proximo.ts:20-27`; `server/proximo.ts:21-41` |
| Linha de horário e conta do fim | `shared/proximo.ts:93-106`; usada em `web/src/Inicio.tsx:326` |
| Painel; formulário aberto ou fechado | `web/src/Inicio.tsx:321-374` |
| Pedidos: a resposta de um anterior é descartada | `web/src/Inicio.tsx:103-140` (`pedido`, `esperando`) |
| Busca que não mostra falha; inclui a conferência da D30 | `web/src/Inicio.tsx:148` (`buscarSozinho`), `79-97` |
| Foco/minuto: só busca se o dia virou ou falta conferir envio | `web/src/Inicio.tsx:157-164` |
| Resposta do registro tratada mesmo fora da tela | `web/src/Inicio.tsx:234-240` |
| Região `role="status"` sempre na página | `web/src/Inicio.tsx:403-412` |
| Alteração não salva; saída do cadastro; volta de "Meu ciclo" | `web/src/App.tsx:488`, `510-517`, `609-612` |
| Horário de faixa digitado e não adicionado | `web/src/Semana.tsx:50` (`temHorario`) |
| Botão discreto | classe `link`, `web/src/styles.css:150` |

**Testes a reaproveitar:** `emCurso`, `as`, `noBancoAberto`, `perderResposta` e `abrir` em `e2e/registro.spec.ts:30-63`; segunda aba com `context.newPage()`; `app.reiniciar` em `e2e/app.ts`. `page.clock` já é usado com recarga (`e2e/registro.spec.ts:361`).

**Teste que muda por decisão:** só `shared/proximo.test.ts:30` (14:05 + 56 min, às 20:00). Os outros casos de `textoHorario` não mudam. O próprio 15:01 já é passado.

### Verification, linha a linha

| Linha | Possível? | Observação |
| --- | --- | --- |
| 15:01, inicial e "Meu ciclo" | Sim | Exige o lembrete no `App`; `emCurso` grava 42 min, o teste precisa de 56 |
| Recarregar 15:10 / 14:30 | Sim | O relógio do teste sobrevive à recarga (medido). Recarga abre sempre a tela inicial |
| Sem hora de início | Sim | `iniciadoEm` nulo |
| 23:40 a 00:20 | Sim | Às 00:20 há lembrete e "Fim previsto: 00:20."; às 00:21 a linha perde o fim (`shared/proximo.ts:104`, com `>`). É a história 3.1, sem mudança |
| Uma notificação em 10 min | Sim | — |
| Duas abas, uma troca a outra | Sim | A classe simulada só prova a `tag` igual. Com `grantPermissions`, o Chrome sem janela dispara `show` e `close` de verdade (medido) |
| Salto 14:30 a 16:00 | Sim | `clock.fastForward(90 min)` dispara cada prazo uma vez, em todas as abas (medido) |
| Clique, com e sem alteração não salva | Sim | Chamar o `onclick` da notificação simulada |
| Outra aba registra antes; servidor parado | Sim | "Estado novo" na tela inicial depende de `Inicio` buscar; em "Meu ciclo" vale ao voltar |
| Pedir, aceitar, negar | Sim | Simular: sem janela, o padrão é `default` e o pedido real é negado sozinho (medido) |
| Sem API; negada antes | Sim | `delete window.Notification` antes da página (medido) |
| Registrar, desfazer | Sim | Começar outro bloco é sempre ação do usuário, então o título volta a "Studly" |
| Registrar depois do fim e corrigir | Sim | "Corrigir" reabre o formulário (`Registro.tsx:82-93`): o texto do lembrete tem de aparecer também com ele aberto |

**Resumo, D30 e correção:**
- O resumo não atrapalha: no lugar do bloco vem outro estado, sem lembrete. Resumo antigo acima de um bloco novo (D30) mostra o lembrete do novo.
- Resposta perdida e fim previsto: a busca de antes de notificar pode achar o bloco fora de andamento. Se a tela inicial está aberta, é `buscarSozinho` que deve atualizar a tela, para trazer junto o resumo da D30.
- Corrigir devolve o mesmo id, início e duração (`server/registro.ts:244-248`), também no parcial: a chave do lembrete é a mesma, e "não repetir" sai de graça. Se corrigir ainda antes do fim, o lembrete arma de novo e notifica no fim.
- Parcial começado de novo tem outro início: é outro lembrete.

## O que a internet diz

- `tag` igual, na mesma origem, troca a notificação e dispara `close` na antiga; `renotify` é falso por padrão: https://notifications.spec.whatwg.org/ e https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification . Medido: ao abrir B, A recebe `close`; depois disso, `close()` em A **não** fecha a de B.
- `close()` serve para tirar a notificação que perdeu o sentido: https://developer.mozilla.org/en-US/docs/Web/API/Notification/close
- O clique já traz a aba para a frente por padrão, salvo `preventDefault()`: https://developer.mozilla.org/en-US/docs/Web/API/Notification/click_event . `window.focus()` no clique é garantia barata; o Chromium o permite ali: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/third_party/blink/renderer/modules/notifications/notification.cc
- O pedido devolve `granted`, `denied` ou `default` (não decidiu); pedir em resposta a uma ação: https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static . O Chromium propôs parar de perguntar por um tempo depois de três recusas sem decidir: https://groups.google.com/a/chromium.org/g/blink-dev/c/fHl9GNxPPpA (2017; prazo atual não confirmado).
- O construtor lança `TypeError` em quase todo navegador de celular: https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification . Um `try/catch` basta; celular está fora da história.
- Aba escondida: prazo isolado (menos de 5 em cadeia) é conferido a cada segundo; em cadeia, depois de 5 min escondida, a cada minuto: https://developer.chrome.com/blog/timer-throttling-in-chrome-88 (Chrome 88). O `setTimeout` único chega na hora; a volta de minuto é a reserva.
- `BroadcastChannel`: mesma origem, não volta a quem enviou, em todos os navegadores desde março de 2022: https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel . Medido entre duas abas.
- Relógio de teste vale para o contexto inteiro; `setSystemTime` não dispara prazos: https://playwright.dev/docs/api/class-clock . Medido.

## Armadilhas

- **Não conferir com `pedir`/`buscarSozinho` durante um envio:** a busca passaria à frente e a resposta do registro seria descartada, já com o pedido guardado apagado: o resumo se perderia. O `App` chama `api.proximo()` direto; `Inicio` só busca se `esperando` for falso. Além disso, `pedir` devolve nulo tanto na falha quanto quando foi ultrapassado; só a falha deve notificar.
- **Depois da espera, conferir de novo** se aquele início ainda é o atual: o usuário pode ter registrado durante a busca.
- **Falha não é "sem bloco":** `abrindo` e `falha` em `Inicio` não devem apagar o lembrete que o `App` já tem.
- **Sair da tela com o envio em curso** (`e2e/registro.spec.ts:591`): `pedir` descarta a resposta. Informar o `App` dentro da função de envio, para registrar e desfazer, senão o título fica preso.
- **Matéria excluída no cadastro** apaga o bloco em andamento (`server/cadastro.ts:215-216`). Depois de salvar o edital (`App.tsx:474`), com bloco conhecido, buscar o estado, senão o título fica preso até voltar à tela inicial.
- **Prazo que dispara um pouco antes, ou hora do sistema alterada:** se `agora < fim`, rearmar. Vale a hora, não a contagem.
- **Dois "agora":** `Inicio` guarda `agora` em estado, atualizado por minuto. Sem atualizá-lo no prazo, o título muda e o painel fica até 1 min no futuro.
- **Clique com valores antigos:** a função é criada no fim, mas roda depois; ler `vista`, `dados` e `salvo` por referência atual. Nenhuma aba pendente: sair como `sairEdicao` ou como a volta de "Meu ciclo". Incluir `temHorario` evita perder uma faixa digitada.
- **Recarga perde o objeto da notificação**, e registrar depois não a fecharia. Fechá-la em `pagehide`; título e painel continuam lembrando.
- **`.btn` a mais quebra teste:** sem janela, a permissão é `default`, então o botão novo aparece em testes atuais que listam `.btn` (`e2e/registro.spec.ts:72` e `78`). Usar `link`.
- **Nada em `sessionStorage`:** há testes que contam as chaves (`e2e/registro.spec.ts:591-614`, `887-908`).
- **Buscar antes de notificar só com permissão `granted`:** `e2e/proximo.spec.ts:108` passa do fim do bloco e exige zero busca extra.
- **Outra aba não deve buscar ao receber a mensagem:** vários e2e dependem da aba antiga mostrar o aviso ao agir (`e2e/proximo.spec.ts:192`; `e2e/registro.spec.ts:295`, `852`, `887`).
- **Vários e2e usam 14:05 de hoje com o relógio real:** depois das 14:47 eles já verão o lembrete. Os testes novos devem fixar o relógio.
- **Leitor de tela:** o elemento `role="status"` precisa existir no painel antes do texto (padrão de `Inicio.tsx:403`).
- **`Notification.permission` pode mudar em outra aba:** ler no desenho e na hora de notificar, não guardar.

## Não encontrado

**Lacunas de produto, para o `epico-decisor`:**

1. **Outra aba registra ou desfaz depois do fim.** A aba antiga deve tirar título e notificação na hora? A Verification só cobre "antes do fim". Recomendo sim, por `BroadcastChannel`, deixando o painel dela como hoje, até agir ou buscar.
2. **Bloco sem assunto no banco (`semAssunto`).** Não pode ser registrado, e o painel manda desfazer o início (`Inicio.tsx:341-345`); o lembrete diria "Registre o bloco". Há lembrete? Recomendo nenhum, como no bloco sem hora. Só vem de banco antigo ou gravação direta. Não é o "assunto retirado" da tabela de textos, que se registra normalmente.
3. **Usuário fecha o pedido de permissão sem decidir (`default`).** Só há texto para aceitar e negar. Recomendo o botão continuar, sem mensagem.
4. **Texto do painel depois do fim.** O lembrete substitui "Quando terminar, registre o resultado. Leva uns 10 segundos." ou soma? Recomendo substituir com o formulário fechado e mostrar o lembrete também com ele aberto.
5. **Registrou antes do fim e corrigiu depois.** O fim chegou fora de andamento, então nenhuma notificação saiu. Sai uma atrasada ao corrigir? Recomendo que não: o usuário está na tela, com título e texto.
6. **"Avisar no fim do bloco" com o formulário aberto.** O requisito diz "o painel deve mostrar" e a D7 deixa só as ações do registro. Recomendo só com o formulário fechado.

**Não confirmado:** se o `setTimeout` do Chrome no Linux conta o tempo suspenso (a volta de minuto cobre os dois casos, com até 1 min de atraso); se o Chrome fecha sozinho a notificação ao recarregar a página; a aparência no sistema, que se confere à mão.
