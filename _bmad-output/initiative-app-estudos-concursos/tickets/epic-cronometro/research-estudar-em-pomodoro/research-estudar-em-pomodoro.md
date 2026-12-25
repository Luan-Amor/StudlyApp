---
title: 'Pesquisa: Estudar em Pomodoro'
type: codebase
ticket: '3'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro'
commit: '1b3c9add972cedb75921fbbccb18bac046ee599c'
status: final
created: '2026-12-25'
---

# Pesquisa: Estudar em Pomodoro

Caminhos a partir de `app/`. **Medido** = rodado em 2026-12-25 num protótipo descartável sobre o código da 7.2 (`1b3c9ad`), fora do projeto, com bancos temporários. O resto foi lido no código ou é sugestão, e está dito.

## Recomendação

Sem dependência, esquema, tabela ou timer novos. Uma regra sustenta tudo: **todo fim de foco já passado tem uma pausa do Pomodoro no banco**. Quatro peças:

1. **`shared/cronometro.ts`:** as contas (`contado`, `situacao`, fim, textos, título) passam a incluir as pausas do Pomodoro que já começaram, mesmo que ainda não estejam no banco (id 0). Assim a tela troca na hora exata sem esperar o servidor. `situacao` ganha um quinto valor, aqui chamado `descanso`.
2. **Quem grava é a leitura do uso da 7.2:** `aplicarLeitura` percorre os fatos na ordem (inatividade ou fim de foco, o que vier primeiro), e `proximaLeitura` ganha o fim do foco como mais um limite. O timer do servidor já existente grava a pausa na hora, sem página aberta.
3. **Cliques que mudam o contado** ("Eu estava estudando" e "Continuar") gravam, na mesma transação, a pausa que começa ali. "Voltar ao foco" é uma rota nova, `/api/proximo/voltar`, no molde de `devolver`, e entra em `CLIQUES`.
4. **Avisos em `lembrete.ts`:** `acontecimento()` ganha "começou a pausa" e "acabou a pausa", a partir do estado do servidor. A página busca o estado na hora da troca.

Medido com as quatro:
- typecheck limpo;
- 19 testes próprios sobre as linhas da Verification e casos de borda, pelas rotas ou nas funções;
- 1500 cenários sorteados (370 com pausa do Pomodoro, 1389 com inatividade): ler a cada 30 s ou só quando houve uso deu as mesmas pausas, sem sobreposição, e o contado nunca andou para trás;
- 7 e2e próprios;
- os de hoje, sem mudar nenhum: 408 de 410 de unidade e 107 de 108 e2e (`cronometro`, `inatividade` e `lembrete`). Os 3 que falham só afirmam que Pomodoro ainda não existe (ver Testes).

**Não rodado no protótipo:** os outros e2e; a linha do INV-10 em "Minhas entregas" (nada ali muda); a frase do resumo com os três tipos juntos; os textos de outro dia com pausa por inatividade.

## Código existente

### Contas (`shared/cronometro.ts`)

| Ponto | O que fazer |
| --- | --- |
| `ModoCronometro`, `:7`; `Cronometro` | `'pomodoro'`; `focoMin` e `pausaMin` só nesse modo, senão os testes que comparam o estado inteiro mudam |
| `contado`, `:53` | Já congela durante uma pausa com fim no futuro: `descontado(c, ate)` (`:47`) corta no instante. Só falta incluir as pausas de id 0 |
| `fimDoCronometro`, `:68` | Somar os minutos de pausa das trocas que ainda virão |
| `proximoMinuto`, `:73` | Na pausa, devolver o fim dela; hoje dá nulo, e o painel só mudaria na busca de 10 s |
| `pausaAntesDoFim`, `:108` | O limite passa a ser o próximo fim de foco, se houver |
| `aplicarLeitura`, `:123` | `novas` passa a levar o tipo; o laço vale para o período antes do uso visto e para o depois dele |
| `proximaLeitura`, `:163` | Mais um limite, o fim do foco. Na pausa do Pomodoro já gravada, a próxima é o fim dela: nenhuma leitura no meio |
| `pausaADevolver`, `:178` | Olhar as pausas com as de id 0: começou outra pausa, o botão some |
| textos, `:216`, `:247`, `:258`, `:280` | Foco, pausa, fim previsto também na pausa, minutos do foco no título, "do Pomodoro" primeiro e lista com vírgula |

- **Qual troca falta:** as de contado maior que o contado no começo da última pausa do Pomodoro. Isso cumpre a D88 e resolve a devolução que passa de duas trocas (P2). Contar pausas (`menos de n`) criaria uma segunda pausa logo depois da primeira.
- **Número do foco:** sai do contado, não do número de pausas.

### Servidor
- `iniciarCronometro` (`server/cronometro.ts:41`) grava 25 e 5 ou nulos; `ehComecar` (`server/proximo.ts:116`) aceita `'pomodoro'`.
- `aplicarUso` (`:58`) tem `'inatividade'` fixo no SQL.
- `pausarCronometro` (`:64`) já ignora o pedido durante a pausa, porque só age em `contando`.
- `pararCronometro` (`:95`) precisa receber a duração, gravar a troca que nenhuma leitura gravou e cortar a pausa em curso **antes** de calcular `parado_em` (Armadilha 1).
- `registrar` mede o contado antes de parar (`server/registro.ts:227`): não muda.

| Medido pelas rotas | Resultado |
| --- | --- |
| Fechado de 14:28 a 14:32 | pausa de 14:30 a 14:35 |
| Fechado de 14:28 a 15:00 | a mesma, e inatividade de 14:35 a 15:00 |
| Devolver às 14:28; às 14:36 | fim às 15:06 nos dois; pausa de 14:30 e de 14:36 |
| Corrigir, devolver e só depois continuar às 14:40 | pausa de 14:40 a 14:45 |
| "Pausar" durante a pausa; "Voltar ao foco" duas vezes | nada muda; uma mudança só |
| Sem uso do GNOME o tempo todo | pausa na hora, termina às 15:06 |
| Relógio 1 h atrasado na pausa | conta 1 min e, às 14:30, volta à mesma pausa, sem criar outra |

### Tela
- `Inicio.tsx:82`: a opção entra em `OPCOES`; a linha de `textoFocos` fica dentro do `fieldset`.
- O botão é o mesmo elemento (`ID_CRONOMETRO`, `:579`) com o rótulo "Voltar ao foco": o foco do teclado não se perde nas trocas, e o clique duplo já é ignorado por `agir`.
- `Contagem` (`:577`) só redesenha a cada segundo com `contando`; na pausa também precisa. O título não: "Pausa · Studly" é fixo.
- `devolveu` (`:266`) exige que a última pausa seja a devolvida. Se a devolução abre a pausa do Pomodoro, "15 min devolvidos." nunca aparece. Guardar também o id da última pausa na resposta.
- "Voltar ao foco" leva o id (D84). Na fração de segundo antes da resposta, a tela só tem id 0: o servidor pode aceitar 0 como "a pausa em curso".

### Avisos (`lembrete.ts`)
- `ver` e `useRelogio` (`:205`, `:358`) só acordam no fim. Passam a acordar na próxima troca e, nela, chamar `reler()`. O fim continua com `conferirFim`, sem mudança.
- **Clique ou automática sai do próprio estado, sem mensagem nova entre abas:** pausa mais curta que `pausa_min` foi cortada, então não há "Fim da pausa"; pausa que começou com o contado diferente do fim de um foco nasceu de um clique, então não há "Hora da pausa". Medido com duas abas nos dois casos.
- `acertar` (`:223`) já fecha a notificação que deixou de valer: "Hora da pausa" fecha quando a pausa termina.
- Servidor inacessível na troca: painel e título mudam; a notificação espera a resposta (D82).

### Testes
- `e2e/uso-simulado.ts` não muda: `passar` usa `uso.proxima()`, que já inclui os fins de foco.
- Mudam, só no que afirmam sobre Pomodoro: `server/cronometro.test.ts:113` e `:523` (tirar `'pomodoro'` da lista recusada, manter um modo desconhecido) e `e2e/cronometro.spec.ts:116` (3 opções; `'pomodoro'` guardado passa a valer).
- As notificações pedem `irPara(..., 'passo')`: sem ele, a página salta e só vê o último acontecimento.
- O teste sorteado levou 54 s. Com cerca de 150 cenários, deve caber em 6 s.
- `decisao-tecnologia-e-dados.md:215` e `:220` dizem que o app ainda não grava Pomodoro: mudam junto.

## O que a internet diz

A história repete padrões do projeto. Só três pontos podiam mudar a solução:

- **Atraso do aviso:** com a aba escondida há mais de 5 min e sem som, o Chrome verifica timers encadeados uma vez por minuto. É o caso comum aqui, com o QConcursos em outra aba: "Hora da pausa" pode sair até 60 s depois, dentro do prazo da D77. A hora gravada não muda, e o texto traz a hora da volta. O artigo não fala de workers; não achei fonte oficial que garanta aviso mais pontual por eles. https://developer.chrome.com/blog/timer-throttling-in-chrome-88
- **Duas abas, um aviso:** notificações com a mesma `tag` se substituem, e `renotify` é `false` por padrão. Basta a `tag` levar o id da pausa. `tag` e `renotify` não são Baseline. https://developer.mozilla.org/en-US/docs/Web/API/Notification/tag · https://developer.mozilla.org/en-US/docs/Web/API/Notification/renotify
- **`role="status"`** tem `aria-atomic` verdadeiro: a região é lida inteira a cada mudança. Com "15 min devolvidos." e "Pausa de 5 min." juntos, os dois são lidos. Não pôr nela nada que mude a cada segundo. https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role

## Armadilhas

1. **`parado_em` no futuro.** `pararCronometro` usa o maior fim de pausa (`server/cronometro.ts:100`). Com a pausa do Pomodoro gravada até 14:35, salvar às 14:32 daria `parado_em` 14:35.
2. **Pausa retroativa depois de devolver.** Se a devolução passa do fim do foco e nada é gravado no clique, a conta cria uma pausa no passado. Também vale quando a devolução termina o cronômetro: ele deixaria de estar terminado. No protótipo, grava-se ali uma pausa de 0 s (P1).
3. **Inatividade antes do foco, na ordem.** Sem uso desde 14:20, a pausa é por inatividade; desde 14:28, é do Pomodoro às 14:30 e, depois, por inatividade às 14:35. Aplicar uma regra e depois a outra erra em um dos casos.
4. **Aviso de pausa que ainda não começou.** Se o relógio da página está atrás do começo da pausa, ela não está "em curso", e um "senão, é foco" avisa "Fim da pausa" cedo. Aconteceu no protótipo: o auxiliar dos e2e adianta primeiro o servidor. Só avisar o fim se a hora já passou dele.
5. **Não gravar em `GET` só com o relógio.** Nas duas primeiras falhas do `gdbus` nada se grava; a tela já mostra a pausa pela conta. Gravar ali poria a pausa do Pomodoro na frente da inatividade.
6. **Empate:** último uso às 14:25:00 e foco até 14:30:00. Vale a inatividade, como já é no fim do bloco.

## Não encontrado

**Para o `epico-decisor`:**

- **P1 — Devolver quando falta pouco (visível e dados).** Com 56 min, devolver às 14:56 a ausência desde 14:20 deixa 5 min por contar. A D71 manda começar a pausa no clique; o E07-REQ-32 só admite pausa se faltarem 10 min ou mais. Sugestão: vale o REQ-32, segue "Foco 2 de 2", e o banco guarda uma pausa do Pomodoro de 0 s como marca de que a troca passou. Ela não aparece no resumo. A mesma marca serve à devolução que termina o cronômetro.
- **P2 — Devolver passando de duas trocas (visível).** Bloco de 60 min, ausência desde 14:20, devolvida às 14:55: contado 50. Uma pausa ou duas seguidas? Sugestão: uma, e depois "Foco 3 de 3".
- **P3 — Tamanho do foco em "Fim da pausa" (visível).** Devolvido às 14:36, o foco 2 tem 25 min por contar, não 31. Sugestão: dizer o que falta, "Foco 2 de 2, de 25 min."; no caso comum, dá os 31 da história.
- **P4 — Região de status (visível e lida).** Quando a devolução abre a pausa, mostrar "15 min devolvidos." e anunciar "Pausa de 5 min." juntos, como a D94 fez com o terminado? E, ao continuar depois de uma pausa sua ou por inatividade, anunciar "Foco 1 de 2." no lugar de "Cronômetro contando."? Sugestão: sim nos dois; com um foco só, fica "Cronômetro contando.".

**Limites sem decisão a tomar:** aba congelada ou descartada pelo Chrome pode não avisar a troca; o contado não se perde.

**Não testado:** notificação real do GNOME, redução real de timers, leitor de tela, suspensão real e banco do usuário, que não foi aberto.
