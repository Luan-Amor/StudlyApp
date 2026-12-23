---
epic: epic-proximo-bloco
date: 2026-12-23
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Mostrar o próximo bloco

> **Estado final:** o ticket 3.2 resolveu F1 e F2. O veredito final está em [Segunda revisão](#segunda-revisão). As seções antes dela são o registro da primeira revisão, sem alteração.

## Epic summary

- **Épico:** [epic-proximo-bloco.md](epic-proximo-bloco.md) (épico 3, CAP-3). Uma história: 3.1, [Começar o próximo bloco](tickets/story-comecar-o-proximo-bloco.md), em `built` (construída, ainda não dada como concluída). Nenhuma história inacabada.
- **Faixa revisada:** `6ba6038..973dcb9`, um commit, 24 arquivos. O início vem do `baseline_revision` do [plano](tickets/story-comecar-o-proximo-bloco-plan.md).
- **`tickets.py trace`:** limpo. 18 de 18 requisitos cobertos, INV-10 e INV-12 ligados à história, INV-11 estacionado, sem OKR, plano ligado.
- **Evidência lida:** épico, história, plano, [decisões D1 a D22](decisoes-autonomas.md), [pesquisa](research-comecar-o-proximo-bloco/research-comecar-o-proximo-bloco.md), [modelo de dados](../../decisao-tecnologia-e-dados.md), DESIGN.md (parte inicial, até as regras de uso), diff e commit.
- **Evidência ausente:** registros das sessões de construção; por isso não há análise de processo a partir deles. EXPERIENCE.md não foi relido.

## Findings

### Corrigir agora

- **F1 — A duração quebra em duas linhas quando o nome da matéria é longo.** [Inicio.tsx:231](../../../../app/web/src/Inicio.tsx), `.topo` em [styles.css:568](../../../../app/web/src/styles.css). A duração encolhe dentro da linha flexível: "40 / min" e "1 / h". Medido na tela: em 1280 px com matéria de 76 letras; em 375 px já com 30 letras ("Raciocínio Lógico e Matemático"). Para ver: cadastre "Conhecimentos Específicos de Administração Financeira e Orçamentária Pública" e abra a tela inicial. Correção sugerida: `.proximo .topo .num { flex: none; white-space: nowrap; }`. A mesma mudança pode incluir `overflow-wrap: anywhere` no painel, porque uma palavra única de 67 letras sem espaço passou da borda em 375 px. Origem: lente adversarial, confirmada na tela. Disposição: fix now.

### Adiar

- **F2 — Quatro regras do servidor podem ser quebradas sem que `npm test` acuse.** O código atual está certo. Confirmei cada caso numa cópia, com a regra alterada: os testes de `ciclo` e `proximo` continuaram passando (67 de 67). Origem: lente de lacunas de verificação. Disposição: defer.
  - Faixa trocada ([ciclo.ts:225](../../../../app/server/ciclo.ts)): o teste passa toda a edição para a base, e outra condição refaz os pendentes. Falta uma terceira matéria que mantenha a faixa antiga cabendo.
  - "Em nenhum dia" ([ciclo.ts:226](../../../../app/server/ciclo.ts)): trocar `every` por `some` não falha. `conferirVolta` compara só o id, que o SQLite reaproveita; deve comparar também matéria e assunto, com um dia de limite zero.
  - Faixa base que deixa de caber ([ciclo.ts:226](../../../../app/server/ciclo.ts), D21): só a específica tem teste.
  - Começar depois da meia-noite com a tela de ontem ([proximo.ts:76](../../../../app/server/proximo.ts), D12): todo teste lê o estado do novo dia antes de começar.
- **F3 — Falha na busca automática da virada do dia esconde o bloco em andamento.** [Inicio.tsx:69](../../../../app/web/src/Inicio.tsx). Visto na tela: o painel some, o título volta a "Próximo bloco" e a tela não se recupera sozinha quando o servidor volta; "Tentar de novo" resolve. O plano escolheu isso, e nenhum dado se perde. Manter o painel e tentar no minuto seguinte atenderia melhor E03-REQ-12. Origem: lente adversarial. Disposição: defer.
- **F4 — Um bloco com leitura inicial mistura tempo passivo e ativo.** A tela separa os dois (INV-10), mas o banco guarda uma só atividade, `questoes`, e `registro_bloco` aceita um só `tempo_tipo` por registro. O épico 4 precisa decidir como registrar o primeiro terço (leitura ou resumo). Fonte: [modelo de dados](../../decisao-tecnologia-e-dados.md), tabelas `bloco_planejado` e `registro_bloco`. Disposição: defer, para o refinamento do épico 4.

### Só observação

- **F5 — Segundo clique logo após uma falha é ignorado.** [Inicio.tsx:95](../../../../app/web/src/Inicio.tsx). Confirmado: com `detail = 2`, nenhum pedido sai. O aviso empurra o botão 74 px para baixo, então o clique no mesmo lugar já não cai nele, e um clique depois do intervalo funciona. Origem: lentes adversarial e de casos de borda. Disposição: accept.
- **F6 — Bloco de 60 min aparece como "1 h", e a atividade, em minutos.** Igual a "Meu ciclo" e anotado no plano. Disposição: accept.
- **F7 — O título é "Próximo bloco" enquanto abre, mesmo com bloco em andamento.** É o título padrão da história, e a busca local é imediata. Disposição: accept.
- **F8 — Início gravado direto no banco fora do formato geraria texto quebrado.** Só por gravação manual; o app grava sempre no formato. Disposição: accept.
- **F9 — Frases de pedido e de vazio repetidas em `Inicio.tsx` e `MeuCiclo.tsx`.** Duplicação pequena; juntar quando uma delas mudar. Disposição: accept.
- **F10 — Outros testes possíveis:** duração nos casos de D22, assunto excluído com prova vencida e rotas de sucesso em `npm test`. Os e2e já fazem começar e desfazer por HTTP. Disposição: accept.

### Visões do conjunto

- **Arquitetura:** `proximo.ts` depende de `ciclo.ts`, `cadastro.ts` e `db/open.ts`, sem ciclo de importação. As regras de texto ficaram puras em `shared/`. Conferido pela leitura das importações, sem ferramenta.
- **Tamanho:** nenhum arquivo inchou. `App.tsx` (714 linhas) diminuiu 11.
- **Duplicação e padrões:** só F9. `agoraLocal`, `diaPorExtenso` e `useRelogio` foram movidos, não copiados.
- **Fronteira entre histórias:** não se aplica; o épico tem uma só.

### Decisões autônomas

O código faz o que D1 a D22 dizem. Não achei contradição com decisão do usuário, invariante ou non-goal. D21 e D22 foram exercitadas em 1.995 desfazeres depois de edições aleatórias. D5 (adiantar bloco de outro dia) e D7 (esquema 4) estão marcadas "revisar": cabe ao usuário confirmá-las. D16 (excluir a matéria com o bloco em andamento) foi conferida só no código, pelo `ON DELETE CASCADE`.

## Behavior verification

App real (`server/index.ts`), Chrome do sistema via Playwright, `STUDLY_DB` temporário e porta 5999, encerrado no fim.

| Item de `Done when` | O que vi | Resultado |
| --- | --- | --- |
| Só o próximo bloco e Começar | Um painel, um botão primário, sem faixa, lista ou total | Atende |
| Matéria, assunto, atividade, duração e filtro | "Leitura (passivo) ou resumo (ativo) por 13 min; depois, questões (ativo) por 27 min"; "Sintaxe, 13 questões". Nenhum pedido a endereço externo | Atende, com F1 |
| Começar marca o início | `em_andamento` e `iniciado_em` `2026-12-23T15:57:05`; tela "Começou às 15:57. Fim previsto: 16:37." | Atende |
| Continua após reiniciar e pode ser desfeito | Mesmo texto depois de reiniciar; após desfazer, todas as linhas do banco e "Meu ciclo" iguais | Atende |
| Sem bloco, diz o motivo e o que fazer | Limites, prova passada e nada cabe: texto certo, sem Começar | Atende |

- **Também na tela:** bloco de amanhã e de dois dias depois, bloco adiantado, aviso de bloco mudado, assunto retirado, falhas ao abrir e ao começar.
- **Aparência:** 8 capturas abertas e olhadas, em 1280 e 375 px. Legível, no estilo de DESIGN.md, com no máximo um botão primário. O único defeito visual é F1.
- **Suítes:** `npm run typecheck` sem erro; `npm test` 120 de 120; `npm run test:e2e` 39 de 39, nenhum pulado.
- **Começar e desfazer em sequência:** 4.730 vezes, em cadastros aleatórios e com blocos já feitos (caso que a pesquisa não mediu): nenhuma linha mudou.
- **Editar com bloco em andamento e desfazer:** 1.995 vezes. Nenhum pendente sem assunto ou na faixa errada. Nos 1.341 casos sem refazer, o bloco voltou como primeiro da faixa.
- **Rotas:** método errado dá 405; corpo malformado, 400.
- **Migração:** um banco do esquema 3 com uma matéria abriu no esquema 4 sem mudança. O caso completo é do teste automático.

Não verificado: Firefox e Safari, leitor de tela, virada real da meia-noite (só relógio simulado) e o banco real do usuário.

## Previous-retro follow-through

Nada a acompanhar: a pasta do épico anterior, `epic-ciclo-de-estudos`, não tem arquivo de retrospectiva.

## Action items

1. **Impedir que a duração quebre no painel (F1).** Responsável: construtor. Correção proposta, não aplicada.
2. **Fechar as quatro lacunas de teste (F2).** Responsável: construtor. Pode ir junto com o item 1.
3. **Levar ao refinamento do épico 4 o registro do primeiro terço do bloco (F4).** Responsável: Product Owner.
4. **Decidir se a falha na virada do dia mantém o painel (F3).** Responsável: decisor.
5. **Processo: quem constrói deve abrir as capturas e testar nomes longos em tela estreita.** Responsável: orquestrador. F1 passou porque as capturas foram só relatadas.

## Decision records

Nenhum proposto. As decisões difíceis de reverter (coluna `iniciado_em` e regra do desfazer) já estão em [decisao-tecnologia-e-dados.md](../../decisao-tecnologia-e-dados.md).

## Acceptance verdict

**accepted-with-open-items**, com critérios declarados. Os cinco itens de `Done when` foram vistos funcionando, os 18 requisitos têm código e teste, INV-10 e INV-12 são respeitados e não há história inacabada. F1 é um defeito visual que não impede o uso; F2, F3 e F4 ficam abertos.

INV-11 (barra "% do edital fechado") **não** é dado como cumprido: por D19, fica pendente do épico 5.

## Open questions

- O usuário confirma D5 e D7, marcadas "revisar"?
- No épico 4, a leitura inicial vira um registro passivo separado?

## Assumptions

- `epic-proximo-bloco` resolveu para esta pasta; `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana.
- Os itens de ação são propostas; nada foi corrigido e nenhum status mudou.
- As três lentes rodaram em subagentes. Reproduzi F1, F3, F5 e os quatro casos de F2; F6 a F10 foram conferidos por leitura do código ou do plano.

## Segunda revisão

Feita em 2026-12-23, depois da rodada de correção. Olhou só o que mudou: ticket 3.2, [Duração quebra em duas linhas no próximo bloco](tickets/bug-duracao-quebra-em-duas-linhas-no-proximo-bloco.md).

### Escopo e evidência

- **Tickets:** 3.1 e 3.2, os dois em `built`. Nenhum inacabado.
- **Faixa:** `d5f7404..ffc5f5a`, um commit. Em `app/`, mudaram só `styles.css` (4 linhas), `proximo.spec.ts` e `proximo.test.ts`. Regras, rotas, textos, banco e `Inicio.tsx` são os mesmos da primeira revisão.
- **`tickets.py trace`:** limpo. 18 de 18 requisitos cobertos, os dois planos ligados, INV-11 estacionado.
- **Não repetido:** começar e desfazer em cadastros aleatórios, migração, rotas e conferência de D1 a D22, porque esse código não mudou.
- **Evidência ausente:** registros das sessões de construção.
- **Lentes:** adversarial, casos de borda e lacunas de verificação aplicadas pelo próprio revisor, em sequência e sem subagentes, porque a mudança é pequena. É um escopo mais estreito que o da primeira revisão. A lente adversarial pede dez achados; só há os dois abaixo.

### Achados da primeira revisão

| Achado | Estado | Evidência |
| --- | --- | --- |
| F1, duração em duas linhas | Resolvido | [styles.css:587](../../../../app/web/src/styles.css) e `:589`. No app, duração em uma linha e nada além da borda em todos os casos |
| F2, quatro regras sem teste | Resolvido | Numa cópia, alterei cada regra, uma por vez: o teste de BUG-05, BUG-06, BUG-07 e BUG-08 falhou no caso dele |
| F3, falha na virada do dia | Aberto, adiado | [deferred-work.md](../../deferred-work.md) |
| F4, tempo passivo e ativo no mesmo bloco | Aberto, para o épico 4 | [deferred-work.md](../../deferred-work.md) |
| F5 a F10 | Aceitos, sem mudança | Primeira revisão |

### Achados novos

- **F11 — Em "Meu ciclo", uma palavra muito longa passa da borda.** [MeuCiclo.tsx](../../../../app/web/src/MeuCiclo.tsx). Visto em 375 px, com matéria e assunto de 67 letras sem espaço: a página rola 324 px para o lado. A tela é do épico 2, o ticket 3.2 a deixou fora e não houve regressão. Disposição: defer. Ainda não está em `deferred-work.md`.
- **F12 — Os e2e de F1 medem só a duração "1 h".** [proximo.spec.ts:379](../../../../app/e2e/proximo.spec.ts). Com "45 min", conferi à mão e está certo. Disposição: accept.

### Comportamento

App real, Chrome via Playwright, `STUDLY_DB` temporário e porta 5999, encerrado no fim.

- **Casos A a D do ticket**, mais A e B com bloco de 45 min e um com matéria e assunto longos juntos: 42 medidas, em 1280, 375 e 320 px, antes e depois de Começar. Todas com duração em uma linha e sem sobra no painel ou na página. Nenhuma palavra comum foi partida.
- **Fluxo:** Começar e Desfazer início funcionaram nos sete casos. Nenhum erro na página e nenhum pedido a endereço externo.
- **Aparência:** cinco capturas do painel abertas e olhadas: texto completo, duração à direita, um botão.
- **Sem a correção de estilo**, numa cópia: os quatro testes novos falham, como BUG-04 pede.
- **Suítes:** `npm run typecheck` sem erro; `npm test` 124 de 124; `npm run test:e2e` 43 de 43, nenhum pulado. Nada regrediu.

Não verificado: Firefox, Safari, leitor de tela, virada real da meia-noite e o banco real do usuário.

### Itens de ação

| Item da primeira revisão | Resultado |
| --- | --- |
| 1. Impedir que a duração quebre (F1) | Feito em `ffc5f5a` |
| 2. Fechar as lacunas de teste (F2) | Feito em `ffc5f5a` |
| 3. Levar F4 ao épico 4 | Anotado em `deferred-work.md`; falta decidir |
| 4. Decidir F3 | Anotado em `deferred-work.md`; falta decidir |
| 5. Abrir capturas e testar nomes longos | Feito no 3.2, segundo o plano (16 capturas). Não vi mudança no processo |

Item novo: **6. Anotar F11 em `deferred-work.md`.** Responsável: orquestrador. Proposto, não aplicado.

Registros de decisão: nenhum proposto.

### Veredito final

**accepted-with-open-items**, com critérios declarados. Os itens de `Done when` seguem atendidos, F1 e F2 estão resolvidos, não há regressão nem defeito a corrigir agora. Ficam abertos:

- F3, F4 e F11, adiados.
- INV-11, pendente do épico 5 (D19); **não** é dado como cumprido.
- D5 e D7, à espera da confirmação do usuário.

### Suposições

- O veredito é da máquina, sem decisão humana.
- Nada foi corrigido e nenhum status mudou.
