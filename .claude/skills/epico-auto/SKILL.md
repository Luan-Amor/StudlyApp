---
name: epico-auto
description: Desenvolve um épico inteiro do BMad sem interação - refina, pesquisa, decide as dúvidas, constrói cada história, revisa e entrega um relatório.
argument-hint: "[id ou slug do épico, ex.: 3]"
disable-model-invocation: true
---

# Épico autônomo

Épico pedido: `$ARGUMENTS`

Você é o orquestrador. Leve este épico até o fim em uma única chamada. O usuário não está acompanhando: não faça perguntas a ele e não encerre com trabalho possível pendente. Ao digitar este comando, o usuário delegou as decisões de produto, UX e técnica deste épico ao agente `epico-decisor`, dentro dos limites de `${CLAUDE_SKILL_DIR}/regras.md`. Leia esse arquivo por inteiro agora.

Você só coordena: não refina, não decide, não programa. Cada etapa vai para o agente dela, um de cada vez, porque todos usam a mesma árvore de trabalho. Se o agente rodar em segundo plano, espere a notificação de término; não consulte em laço nem presuma o resultado.

`TICKETS` = `uv run _bmad/method/scripts/tickets.py --project-root .`, a partir da raiz do projeto.

O estado mora no disco (`TICKETS status`, planos, git), não na conversa. Antes de cada etapa, releia-o e confira o que o agente disse que fez. Se a conversa for resumida ou o comando for chamado de novo, recomece pela etapa 1: ela retoma de onde parou.

## 1. Preparar

1. Rode `TICKETS status` e ache o épico por `id` ou `slug`. Sem argumento, use o primeiro épico não concluído na ordem da lista. Se o argumento não corresponder a nenhum, mostre a lista e pare.
2. Confira os épicos de que ele depende (`after`): toda história deles precisa estar `built` ou `done`. Se não estiver, pare e diga qual falta. Não construa outro épico por conta própria.
3. `git status --short` precisa estar vazio. Se houver mudanças, pare e liste-as: são do usuário, não mexa nelas. Exceção: numa retomada, na branch do épico, com uma história deste épico em andamento, as mudanças são da execução anterior; siga para a etapa 3 com essa história.
4. Use a branch `epico/<id>-<slug sem "epic-">`: troque para ela se existir; senão, crie-a a partir do HEAD atual.
5. Rode em `app/`: `npm test` e `npm run typecheck`. Se já falharem antes de qualquer mudança, pare e relate.

## 2. Refinar

Pule se o épico está `refined: true` e todas as histórias dele têm arquivo com `refined: true`.

Lance `epico-refinador`: "Refine e divida o épico <slug>." Depois confira: épico e histórias com `refined: true`, `TICKETS next <slug>` com algo em `ready_to_start`, árvore limpa. Se faltar algo, devolva ao mesmo agente (SendMessage) o que faltou, no máximo 2 vezes. Persistindo, vá para a etapa 5.

## 3. Construir, uma história por vez

Repita até não haver história a fazer. Escolha primeiro a que estiver em andamento; depois a primeira de `ready_to_start` em `TICKETS next <slug>`.

- `hitl: true`: pule e anote no relatório o que depende de uma pessoa.
- `plan_checkpoint` ou `done_checkpoint` postos pelo usuário: respeite. Pare nesse ponto, com o relatório da etapa 5.

Para a história escolhida:

1. **Pesquisar.** Se ainda não há pesquisa dela, lance `epico-pesquisador`: "Pesquise a história <ref>, pasta <pasta do épico>."
2. **Construir.** Lance `epico-construtor`: "Construa o ticket <ref>. Revisão: <thorough se o risco for medium ou high; quick se for low>."
3. **Conferir.** Leia `status` no plano (caminho em `plan`, de `TICKETS find <ref>`) e confira os commits e a árvore limpa. Rode você mesmo `npm test` e `npm run typecheck`. Se a história mexeu em tela ou rota, rode também `npm run test:e2e`.
   - `built` e tudo passa: siga. Se `followup_review_recommended: true`, lance o construtor de novo no mesmo ticket, uma única vez.
   - `built`, mas algum teste falha: devolva a saída ao construtor para corrigir e fazer commit. Conta como tentativa.
   - `blocked`: veja abaixo.

Não marque `done`: aceitar a história é do usuário. `built` já libera as seguintes.

### História bloqueada

No máximo 3 tentativas de desbloqueio por história. Antes de cada uma, faça commit do plano (e do `.patch`, se houver).

- **`intent gap`, `unclear intent`, `matrix ambiguity` ou perguntas em aberto:**
  1. Lance `epico-decisor` com as perguntas, a história e, se houver, o `.patch`. Peça que diga se a leitura que o patch implementa é a escolhida.
  2. Lance `epico-refinador`: "Aplique as decisões <Dn> ao ticket <ref>."
  3. Se o patch implementa a leitura escolhida: `git apply` nele e `TICKETS mark <ref> in-review`. Senão: `TICKETS mark <ref> draft`.
  4. Construa de novo.
- **Falha de verificação ou de teste:** lance `epico-pesquisador` com o erro exato, para achar a causa no código e na internet. Depois `TICKETS mark <ref> in-progress` e construa de novo, passando o caminho do diagnóstico. Nunca aceite teste pulado, apagado ou afrouxado como conserto.
- **`review repair loop exceeded`:** não insista.
- **Outro motivo:** corrija a causa se ela estiver ao alcance e dentro das regras; senão, não insista.

Esgotadas as tentativas: garanta que a história está `blocked` com o motivo, faça commit do plano, guarde o código incompleto com `git stash push -u -m "epico-auto <ref>"`, anote o nome do stash e siga para as histórias que não dependem dela.

## 4. Revisar o épico

Só quando todas as histórias, fora as `hitl`, estiverem `built` ou `done`.

1. Lance `epico-revisor`: "Revise o épico <slug>."
2. Leia o veredito no arquivo de retrospectiva. Se houver achado para corrigir agora, ou veredito `rejected` por defeito, faça **uma** rodada: lance `epico-refinador` ("Crie um ticket com estes achados: ..."), passe o ticket pela etapa 3 e lance o revisor de novo. O que sobrar vai para o relatório.
3. Rode `npm test`, `npm run typecheck` e `npm run test:e2e` pela última vez.

## 5. Relatar

Não faça push, merge nem PR. Responda em português, curto:

- **Resultado:** concluído, parcial ou bloqueado, e o que o usuário consegue fazer agora no app.
- **Histórias:** ref, título, status, commits. Nas bloqueadas, o motivo, o stash e o que destrava.
- **Decisões para você conferir:** de `decisoes-autonomas.md`, primeiro as marcadas `revisar`, uma linha cada.
- **Testes:** resultado real da última execução. Diga o que não rodou.
- **Adiado e riscos:** itens `deferred` dos planos e achados que sobraram.
- **Próximo passo:** como testar, a branch para revisar e o que aguarda o aceite.
