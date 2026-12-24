---
epic: epic-registro-de-bloco
date: 2026-12-23
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Registrar o fim do bloco em 10 segundos

## Epic summary

- **Épico:** [epic-registro-de-bloco.md](epic-registro-de-bloco.md) (épico 4, CAP-5, OKR-1). Nenhuma história inacabada. As quatro estão em `built` (construídas, ainda não dadas como concluídas).

  | História | Faixa revisada | Commit de código |
  | --- | --- | --- |
  | 4.1 [Excluir do edital sem perder registros](tickets/story-excluir-do-edital-sem-perder-registros.md) | `8504494..085111e` | `498125f` |
  | 4.2 [Registrar o fim do bloco](tickets/story-registrar-o-fim-do-bloco.md) | `085111e..44d1e56` | `da7cf3a` |
  | 4.3 [Corrigir o registro recém-salvo](tickets/story-corrigir-o-registro-recem-salvo.md) | `44d1e56..23e7785` | `ceec740` |
  | 4.4 [Ser lembrado no fim do bloco](tickets/story-ser-lembrado-no-fim-do-bloco.md) | `23e7785..e3658cb` (fim inferido) | `e3658cb` |

- **`tickets.py trace`:** limpo. 35 de 35 requisitos cobertos, seis invariantes ligadas, OKR-1 ligado à 4.2, quatro planos ligados, INV-11 estacionado.
- **Evidência lida:** épico, quatro histórias, decisões D1 a D40, modelo de dados, retrospectiva do épico 3, código e diff do épico. Os planos foram lidos em parte: o da 4.3, só até onde a leitura foi cortada; o da 4.1, só o começo.
- **Evidência não lida:** as quatro pesquisas, DESIGN.md e EXPERIENCE.md. Registros das sessões de construção não estavam disponíveis; por isso não há análise de processo a partir deles.

## Findings

### Corrigir agora

- **R1 — Excluir a matéria de um bloco concluído hoje devolve o tempo dele, e o dia passa do limite.** [ciclo.ts:109](../../../../app/server/ciclo.ts) (`usadosDe`), com [cadastro.ts:213](../../../../app/server/cadastro.ts) (`semBlocos`).
  - **Como ver:** limite de 120 min; concluir Língua Portuguesa (37 min) e Direito Administrativo (42 min); excluir Direito Administrativo e salvar. O dia volta a ter 120 min planejados, além dos 42 já estudados. Visto na tela.
  - **Por que agora:** contraria a decisão do usuário no [épico 2](../epic-ciclo-de-estudos/epic-ciclo-de-estudos.md), "o ciclo nunca passa dele". O defeito é anterior, mas antes do registro não havia bloco concluído pela tela. O parcial na mesma situação continua descontado, então o código se contradiz.
  - **Correção sugerida:** contar também a sessão concluída sem bloco: `HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL`.
  - **Testes que faltam na mesma função** (cada regra foi quebrada numa cópia, e `npm test` passou): minutos do parcial depois de excluir o assunto ou a matéria; faixa específica do parcial cujo bloco foi apagado.
  - Origem: plano da 4.2 e as três lentes. Disposição: fix now.
- **R2 — Depois de "Corrigir registro", "Salvar registro" pode ser recusado sem dizer nada.** [Registro.tsx:154](../../../../app/web/src/Registro.tsx) (`mantemTopico`) e linha 261, a condição do campo "Tópico".
  - **Como ver:** assunto com um só tópico; registrar; "Corrigir registro"; em outra aba, trocar esse tópico por outro e salvar o edital; voltar e salvar o registro. O servidor recusa pelo tópico (422), mas o campo não está na tela: nenhum motivo aparece, e os cliques seguintes nem enviam. Recarregar mostra o campo e o motivo. Visto na tela.
  - **Por que agora:** descumpre E04-REQ-07 (motivo ao lado do campo), e o registro original já foi apagado pela correção. É raro, porque pede duas abas, mas a correção é de uma linha.
  - **Correção sugerida:** manter o campo na tela também quando há recusa do servidor nele (`doServidor.topico`).
  - Origem: lentes de casos de borda e adversarial. Disposição: fix now.

### Adiar

- **R3 — O lembrete de uma aba não sabe de tudo o que outra aba faz.** [lembrete.ts:170](../../../../app/web/src/lembrete.ts) (`conferirEdital`) e [lembrete.ts:182](../../../../app/web/src/lembrete.ts) (`receber`).
  - A aba A não viu o bloco começar e exclui a matéria dele: a aba B segue com "Registrar bloco · Studly" e "O fim previsto chegou", com nenhum bloco em andamento no banco. Visto na tela, sem permissão de notificação. Contraria E04-REQ-35.
  - O bloco começa na aba B, que é fechada; a aba A, parada em "Próximo bloco", nunca lembra. Reproduzido por duas lentes, não por mim. A D35 não trata do começo em outra aba: precisa de decisão.
- **R4 — Uma aba antiga desfaz em silêncio a edição do edital feita em outra.** [App.tsx:501](../../../../app/web/src/App.tsx) (`entrarEdicao` usa a cópia lida ao abrir a página). Visto na tela: a aba antiga mudou só um peso, e a matéria criada em outra aba saiu do edital com o bloco feito dela; o registro ficou, sem o bloco. A gravação do edital inteiro é anterior ao épico; agora há mais a perder. A D25 aceita que a aba antiga devolva um item, não esta perda. Reler o cadastro ao entrar na edição já reduz o caso.
- **R5 — Outras regras sem teste.** O código está certo nos casos abaixo; as três primeiras foram quebradas numa cópia sem que `npm test` acusasse.
  - Estado devolvido quando registrar ou corrigir é recusado depois que o dia virou ([registro.ts:180 e 239](../../../../app/server/registro.ts)).
  - Corrigir um registro cujo tópico saiu do edital.
  - A contagem de dias depois de excluir a matéria é testada com uma consulta própria, não com `diasEstudados` ([excluir.test.ts:454](../../../../app/server/excluir.test.ts)).
  - Segundo bloco avisado na mesma página aberta. Conferi à mão: avisa.
  - Os testes com sorteio não misturam edições do edital. O sorteio desta revisão misturou e achou R1.
- **R6 — "O registro ficou como estava" pode ser falso.** [registro.ts:238](../../../../app/server/registro.ts). Visto na tela: as duas abas enviam o mesmo registro; uma corrige e desfaz o início; corrigir na outra mostra essa frase com o resumo ainda na tela, mas o registro não existe mais. Nada se perde além do que o usuário apagou. Falta um texto próprio, que o decisor escreve.
- **R7 — Assunto novo pode perder a leitura inicial.** [ciclo.ts](../../../../app/server/ciclo.ts) (`vistos`, em `materiasDe`). Registrar "Direto nas questões" com 0 feitas devolve o bloco com a leitura, mas mudar um peso o refaz sem ela (59/20 min vira 59/0). Reproduzido no servidor. A regra é do épico 2; o registro vazio é novo.
- **R8 — A resposta ao pedido de notificação não é anunciada.** [Inicio.tsx:414](../../../../app/web/src/Inicio.tsx). Conferido: o texto está fora de região anunciada, e o foco vai ao título. O texto é visível, e o lembrete em si é anunciado.

### Só observação

- **R9 — Dois inícios do mesmo bloco no mesmo segundo se juntam.** [registro.ts](../../../../app/server/registro.ts) (`lerSessao`). Reproduzido: 5 e 6 questões viram 11 no resumo, e corrigir apaga as duas sessões, efeito que o plano da 4.4 não cita. Uma pessoa não começa, registra e recomeça em um segundo. Disposição: accept. A espera de 1 s no e2e não esconde defeito real.
- **R10 — Prova vencida, peso mudado, data adiada e correção.** Conferido no servidor, com dados montados direto no banco: o bloco volta e nada se perde, mas os pendentes da base ficam na sequência antiga até o ciclo seguinte. Disposição: accept.
- **R11 — Pedido de permissão sem resposta bloqueia o aviso** se a permissão vier por outro caminho. [lembrete.ts:121](../../../../app/web/src/lembrete.ts). Só com notificação simulada; o plano da 4.4 já cita. Disposição: accept.
- **R12 — O plano enviado em "Corrigir registro" não tem teto.** [registro.ts](../../../../app/server/registro.ts) (`ehPlano`). Só por pedido montado à mão; a D33 pede só a forma. Disposição: accept.
- **R13 — O que ficou adiado não está na lista comum.** [deferred-work.md](../../deferred-work.md) não tem os itens adiados nos planos 4.2 e 4.4, e ainda lista quatro assuntos que este épico resolveu: tópico (D1), leitura inicial (D2), falha na busca (D16) e exclusão com registros (D18). Disposição: item de ação 4.

### Visões do conjunto

- **Arquitetura:** `registro.ts` usa `proximo.ts`, `ciclo.ts` e `cadastro.ts`, sem ciclo de importação. As regras de validação e texto ficam em `shared/`, usadas pela tela e pelo servidor. Conferido pelas importações, sem ferramenta.
- **Tamanho:** `Inicio.tsx` chegou a 516 linhas e reúne busca, conferência, foco, correção e desenho. Ainda se lê, mas a próxima história que mexer nela deveria separar a parte do pedido. `lembrete.ts` já nasceu separado.
- **Duplicação:** nenhuma relevante. `consultar`, dos e2e, foi movida, não copiada.
- **Fronteiras entre histórias:** é onde estão R1, R2 e R3. Cada par foi construído em sessões diferentes.

### Decisões autônomas

Comparei D1 a D40 com o código. O código segue as decisões, com estas ressalvas:

- **D35:** cumprida para registrar, desfazer e corrigir; R3 mostra o que ela não cobre.
- **D34:** o texto dela vira R6 num caso raro.
- **D18:** seguida à risca, mas ela não diz o que ocorre com o tempo do dia. Dessa omissão nasce R1, que contraria a decisão do usuário sobre o limite.

Nenhuma decisão, como está escrita, contraria o usuário, uma invariante ou um non-goal. Esperam a confirmação do usuário, por estarem marcadas "revisar": D1, D8, D12, D18, D25 e D31.

## Behavior verification

App real (`server/index.ts`), Chrome do sistema via Playwright, `STUDLY_DB` temporário e portas 5931 a 5936. Servidores encerrados.

| Item de `Done when` | O que vi | Resultado |
| --- | --- | --- |
| Lembrete no fim previsto | Pelo relógio real, às 21:57: título "Registrar bloco · Studly" na tela inicial e em "Meu ciclo", texto no painel, notificação criada com o texto certo; registrar em uma aba limpou as duas | Atende, com R3 |
| Registro em cerca de 10 s | 9 teclas e 3 campos; resumo 57 ms depois do Enter | Atende; tempo com uma pessoa não medido |
| Chute conta como erro | 14 feitas, 10 certas, 2 no chute: "57% (8 de 14)" | Atende |
| Menos de 10 não conclui | 7 feitas: "não conta como bloco concluído"; o bloco voltou como próximo, de 42 para 32 min | Atende |
| Dias estudados batem | 5 dias na rota e na contagem à mão, com parcial, dois no mesmo dia, 23:40 e um dia fora da janela | Atende |
| Excluir com registros | Tópico e assunto: "Alterações salvas.", mesmos 5 dias e registros iguais. Matéria, em outro banco: salvou, os registros ficaram e o dia continuou contado | Atende, com R1 |

- **Também na tela:** corrigir de 10 para 5 certas deixou um registro só; recusa ao lado do campo; rascunho depois de recarregar; servidor parado ao salvar; pedido de permissão aceito, com notificação simulada.
- **Aparência:** três capturas abertas e olhadas (formulário em 1280 e 375 px, resumo em 375 px), legíveis e com um botão primário. Nas cinco telas medidas em 375 px, nada passou da borda.
- **Suítes:** `npm run typecheck` sem erro; `npm test` 198 de 198; `npm run test:e2e` 123 de 123.
- **Sorteio no servidor:** cerca de 11 mil registros misturados com correções, desfazeres e edições do edital, em cadastros aleatórios. Nenhum erro, nenhum registro ou dia estudado perdido em edição, nenhum pendente sem assunto. O único limite quebrado foi R1. Houve duas diferenças ao corrigir: uma só no número do ciclo do bloco; na outra, os pendentes foram para o dia seguinte, o que atribuo à virada do dia no sorteio.
- **Rede:** nenhum pedido a endereço externo no fluxo principal (INV-12).

**Não verificado:** os 10 s com uma pessoa; a notificação como o sistema a mostra e o diálogo real de permissão; suspensão do computador; virada real da meia-noite; leitor de tela; Firefox e Safari; o banco real do usuário. A migração dos esquemas 4 e 5 foi conferida só pelos testes automáticos.

## Previous-retro follow-through

Da [retrospectiva do épico 3](../epic-proximo-bloco/epic-proximo-bloco-retrospective.md):

| Item | Responsável | Resultado |
| --- | --- | --- |
| Impedir que a duração quebre no painel (F1) | Construtor | Feito em `ffc5f5a`, segundo aquela retrospectiva |
| Fechar as quatro lacunas de teste (F2) | Construtor | Feito em `ffc5f5a`, segundo aquela retrospectiva |
| Levar ao épico 4 o registro do primeiro terço (F4) | Product Owner | Feito: D2 e `dividirMinutos` em [registro.ts](../../../../app/shared/registro.ts) |
| Decidir se a falha na virada do dia mantém o painel (F3) | Decisor | Feito: D16 e `buscarSozinho` em [Inicio.tsx](../../../../app/web/src/Inicio.tsx) |
| Abrir capturas e testar nomes longos | Orquestrador | Sem evidência encontrada nas partes dos planos que li |
| Anotar F11 em `deferred-work.md` | Orquestrador | Feito: está em [deferred-work.md](../../deferred-work.md) |

## Action items

Todos propostos; nada foi aplicado.

1. **Descontar do dia a sessão concluída cujo bloco foi apagado, com os testes citados (R1).** Responsável: construtor.
2. **Mostrar o campo "Tópico" quando o servidor o recusar (R2).** Responsável: construtor.
3. **Decidir o que o lembrete faz quando outra aba começa um bloco ou exclui a matéria dele (R3), o texto de R6 e se a edição relê o cadastro (R4).** Responsável: decisor.
4. **Atualizar `deferred-work.md`: incluir R3 a R8 e retirar os quatro assuntos resolvidos (R13).** Responsável: orquestrador.
5. **Processo: incluir edições do edital nos testes com sorteio.** Responsável: construtor. Os defeitos deste épico estão entre as histórias, e os sorteios de cada uma não cruzam essa fronteira.

## Decision records

Nenhum proposto. As mudanças difíceis de reverter (esquemas 5 e 6, sessão de dois registros) já estão em [decisao-tecnologia-e-dados.md](../../decisao-tecnologia-e-dados.md).

## Acceptance verdict

**accepted-with-open-items**, com critérios declarados. Os seis itens de `Done when` foram vistos funcionando, os 35 requisitos estão ligados a histórias construídas, e não há história inacabada. INV-1, INV-2, INV-5, INV-9, INV-10 e INV-12 são respeitadas, e o OKR-1 pode ser medido pela rota de dias.

R1 e R2 devem ser corrigidos antes de encerrar o épico. Não bloqueiam a aceitação: nenhum dos dois ocorre no uso comum, e R1 não altera registros. INV-11 **não** é dada como cumprida; fica para o épico 5.

## Open questions

- O usuário confirma D1, D8, D12, D18, D25 e D31, marcadas "revisar"?
- Registrar um bloco leva cerca de 10 s na mão do usuário?

## Assumptions

- `epic-registro-de-bloco` resolveu para esta pasta; `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana.
- As lentes adversarial, de casos de borda e de lacunas de verificação rodaram em subagentes. Reproduzi R1, R2, R4, R6, a primeira parte de R3, R7, R9 e R12, os três últimos com o roteiro da lente adversarial. R11, a segunda parte de R3 e as quebras de R5 são relato das lentes; conferi só o código citado.
- Nenhum status mudou, e nenhum outro arquivo foi alterado.
