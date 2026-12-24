---
type: epic
title: "Registrar o fim do bloco em 10 segundos"
parent: "initiative-app-estudos-concursos"
covers: [CAP-5]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-5, INV-9, INV-10, INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
after: []
refined: true
risk: high
---

# Registrar o fim do bloco em 10 segundos

## Description

No fim do bloco previsto o app lembra de registrar; o usuário informa tempo e questões feitas, certas, no chute e com consulta em ~10 s; o assunto vem do bloco. O app calcula acerto limpo, se o bloco foi concluído e os dias estudados — dados que o ciclo (épico 2), o painel (épico 5) e o caderno de erros (épico 6) leem. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-5.

## Outcome

O usuário registra cada bloco em cerca de 10 segundos e o app transforma isso em acerto limpo, blocos concluídos e dias estudados (OKR-1).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Dias estudados nos últimos 14 dias, incluindo hoje | 0 (sem registros antes do app) | 50% dos dias com estudo previsto (7 de 14) | 70% (10 de 14) | 85% (12 de 14) | Contagem de dias com bloco concluído, a partir dos registros de fim de bloco; confere-se na lista de dias estudados | 2 |

Dia com estudo previsto = dia da semana com 15 min ou mais de estudo; as faixas são arredondadas para cima. Com cinco dias por semana (10 previstos): 5, 7 e 9. O app não mostra as faixas na v1.

## Invariants

- **INV-1 — Chute é erro:** O app deve contar como erro todo acerto marcado como chute.
- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-9 — Atraso desloca:** SE um bloco planejado não for feito, ENTÃO o ciclo deve continuar daquele bloco, sem descartar a sequência.
- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Requirements

Registrar o bloco:

- **E04-REQ-01 — Registrar:** ENQUANTO houver bloco em andamento, o app deve oferecer "Registrar bloco", antes ou depois do fim previsto.
- **E04-REQ-02 — Campos:** O app deve pedir questões feitas, certas, certas no chute, certas com consulta e tempo de estudo.
- **E04-REQ-03 — Assunto do bloco:** O app deve usar no registro a matéria e o assunto do bloco, sem permitir troca.
- **E04-REQ-04 — Tópico:** SE o assunto tiver dois ou mais tópicos, ENTÃO o app deve permitir escolher um, com "O assunto todo" já escolhido.
- **E04-REQ-05 — Tempo pronto:** O app deve preencher o tempo com o menor valor entre a duração prevista e o tempo decorrido.
- **E04-REQ-06 — Leitura inicial:** SE o bloco tiver leitura inicial, ENTÃO o app deve gravar o tempo dela separado do tempo das questões.
- **E04-REQ-07 — Recusa:** SE algum campo for inválido, ENTÃO o app não deve gravar nada e deve dizer o motivo ao lado do campo.
- **E04-REQ-08 — Dez segundos:** O app deve permitir registrar um bloco pelo teclado com no máximo 3 campos preenchidos e 12 teclas.
- **E04-REQ-09 — Gravar:** QUANDO o usuário salvar, o app deve gravar o resultado com a data e a hora de início do bloco.
- **E04-REQ-10 — Sem hora de início:** SE o bloco não tiver hora de início, ENTÃO o app deve gravar a hora do registro e avisar o usuário.
- **E04-REQ-11 — Sem duplicar:** SE o mesmo registro for enviado de novo, ENTÃO o app deve manter um só e mostrar o resultado gravado.
- **E04-REQ-12 — Bloco mudou:** SE o bloco em andamento não for o que a tela mostrava, ENTÃO o app não deve gravar e deve avisar.
- **E04-REQ-13 — Falha ao salvar:** SE o app não conseguir salvar, ENTÃO o app deve manter o que foi digitado e permitir tentar de novo.
- **E04-REQ-14 — Rascunho:** O app deve manter o que foi digitado quando o dia virar, a tela mudar ou a página for recarregada.
- **E04-REQ-15 — Busca automática:** SE a atualização automática da tela inicial falhar, ENTÃO o app deve manter a tela e tentar de novo sozinho.

Resultado e ciclo:

- **E04-REQ-16 — Acerto limpo:** O app deve calcular o acerto limpo como certas, menos chutes, menos consultadas, dividido pelas questões novas feitas.
- **E04-REQ-17 — Bloco concluído:** QUANDO o registro tiver 10 ou mais questões novas, o app deve marcar o bloco como feito.
- **E04-REQ-18 — Bloco parcial:** SE o registro tiver menos de 10 questões novas, ENTÃO o app deve devolver o bloco ao ciclo como pendente.
- **E04-REQ-19 — Tempo do parcial:** O app deve descontar do tempo do dia os minutos usados em bloco que não foi concluído.
- **E04-REQ-20 — Resumo:** QUANDO o registro for salvo, o app deve mostrar acerto limpo, se o bloco contou e se o dia conta como estudado.
- **E04-REQ-21 (OKR-1) — Dias estudados:** O app deve contar, em qualquer janela, as datas de início com pelo menos um bloco concluído.
- **E04-REQ-22 — Ciclo seguinte:** QUANDO o registro terminar o ciclo, o app deve gerar o seguinte já com o acerto limpo desse registro.
- **E04-REQ-23 — Ciclo parado:** SE faltarem limites ou a data da prova tiver passado, ENTÃO o app deve aceitar o registro mesmo assim.

Corrigir o registro:

- **E04-REQ-24 — Corrigir:** ENQUANTO o resumo estiver na tela, sem outro bloco em andamento nela, o app deve permitir corrigir o registro com os valores gravados preenchidos.
- **E04-REQ-25 — Ciclo restaurado:** QUANDO o usuário corrigir o registro, o app deve devolver o bloco e o ciclo ao estado de antes de salvar, salvo blocos da base que um parcial acrescentou no fim e pendentes refeitos por uma edição posterior.
- **E04-REQ-26 — Correção recusada:** SE houver registro mais novo, outro bloco em andamento ou o bloco não existir mais, ENTÃO o app deve manter o registro e avisar.

Excluir do edital:

- **E04-REQ-27 — Excluir com registros:** QUANDO o usuário excluir do edital um item com registros, o app deve retirá-lo sem apagar os registros.
- **E04-REQ-28 — Contagens mantidas:** O app deve manter dias estudados e blocos concluídos iguais depois de uma exclusão no edital.
- **E04-REQ-29 — Histórico volta:** QUANDO o usuário desfizer a exclusão, o app deve ligar o item de novo aos registros dele.
- **E04-REQ-30 — Dados existentes:** QUANDO um banco da versão anterior for aberto, o app deve manter cadastro, ciclo e registros iguais.
- **E04-REQ-36 — Tempo já estudado:** SE o bloco concluído for apagado com a matéria, ENTÃO o app deve descontar do dia os minutos gravados na sessão.

Lembrete:

- **E04-REQ-31 — Lembrete:** QUANDO chegar o fim previsto de um bloco em andamento que pode ser registrado, o app deve mostrar o lembrete no título da aba e na tela inicial.
- **E04-REQ-32 — Notificação:** ONDE as notificações estiverem permitidas, o app deve enviar no máximo uma por início de bloco, no fim previsto, se o bloco ainda estiver em andamento.
- **E04-REQ-33 — Permissão:** O app deve pedir permissão de notificação só quando o usuário acionar "Avisar no fim do bloco".
- **E04-REQ-34 — Sem permissão:** SE a notificação for negada ou não existir no navegador, ENTÃO o app deve manter o lembrete na tela.
- **E04-REQ-35 — Fim do lembrete:** QUANDO o bloco sair de andamento, o app deve retirar o lembrete.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Excluir do edital sem perder registros, com a mudança no banco | E04-REQ-27 a E04-REQ-30 | — | — |
| **2** | Registrar o bloco, ver o resultado e seguir para o próximo | E04-REQ-01 a E04-REQ-23 | INV-1, INV-2, INV-5, INV-9, INV-10, INV-12 | OKR-1 |
| **3** | Corrigir o registro recém-salvo e a mudança no banco (esquema 6) | E04-REQ-24 a E04-REQ-26, E04-REQ-30 | INV-9 | — |
| **4** | Lembrete no fim previsto do bloco | E04-REQ-31 a E04-REQ-35 | — | — |
| **5** (correção) | Limite do dia ao excluir a matéria e motivo da recusa do tópico | E04-REQ-07, E04-REQ-19, E04-REQ-36 | — | — |

## Done when

- No fim do bloco previsto aparece um lembrete para registrar.
- Um registro de tempo e feitas/certas/chutes, no assunto do bloco, leva cerca de 10 s.
- Acertos marcados como chute contam como erro no acerto limpo (INV-1, INV-2).
- Um bloco com menos de 10 questões novas não conta como concluído e continua no ciclo (INV-5, INV-9).
- A contagem de dias estudados em uma janela bate com uma contagem manual dos registros (OKR-1).
- Excluir um assunto, um tópico ou uma matéria com registros funciona e não muda a contagem de dias estudados.

## Boundaries

- Non-goal: tela de constância ("dias estudados nos últimos 14") — SHOULD v1.1.
- Non-goal: registrar estudo fora do plano ou trocar o assunto do bloco.
- Non-goal: lista de registros e correção depois que o resumo saiu da tela.
- Non-goal: recuperar pela tela um item excluído do edital depois de salvar.
- Non-goal: mostrar blocos feitos em "Meu ciclo", horas ou totais — épico 5.
- Non-goal: barra "% do edital fechado" e fechamento de tópico — épico 5; aqui só se guarda o tópico.
- Non-goal: levar erros e chutes ao caderno — épico 6.
- Non-goal: contar o tempo do bloco — épico 7.
- Touch point: ciclo e estados do bloco — o registro conclui ou devolve o bloco; owner: epic-ciclo-de-estudos.
- Touch point: tela inicial — ganha o registro, o resumo e o lembrete; owner: epic-proximo-bloco.
- Touch point: edital — a exclusão passa a guardar o que tem registros; owner: epic-onboarding.
- Touch point: QConcursos — resultados digitados à mão; owner: epic-registro-de-bloco.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-5)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections State Patterns, Voice and Tone
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md

## Notes

- Decision: 2026-12-23 (agente) — sem PRD nem UX próprios do épico: projeto pessoal, com as decisões delegadas; os textos e estados das telas ficam nas histórias.
- Decision: 2026-12-23 (agente, D1) — o campo Tópico só aparece com dois ou mais tópicos, com "O assunto todo" já escolhido (grava nulo); o épico 5 soma os registros do tópico e os do assunto todo, sempre com 10 ou mais novas.
- Decision: 2026-12-23 (agente, D2) — bloco com leitura inicial grava dois registros, leitura ou resumo e questões, com os minutos na proporção planejada; "Leitura (passivo)" já vem escolhida.
- Decision: 2026-12-23 (agente, D3) — campos, em ordem: feitas, certas, no chute, com consulta (0 pronto) e tempo; foco inicial em "Questões feitas" e Enter salva.
- Decision: 2026-12-23 (agente, D4) — matéria e assunto são os do bloco e não se trocam no registro.
- Decision: 2026-12-23 (agente, D5) — o tempo pronto é o menor entre o previsto e o decorrido; número puro é em minutos, de 1 a 240; `ajustado` é 1 em todo registro deste épico.
- Decision: 2026-12-23 (agente, D6) — bloco sem hora de início é registrado com a hora do momento de salvar, com aviso na tela.
- Decision: 2026-12-23 (agente, D7) — dá para registrar a qualquer momento com o bloco em andamento, pelo botão "Registrar bloco"; "Desfazer início" some com o formulário aberto.
- Decision: 2026-12-23 (agente, D8) — com menos de 10 novas, o registro fica gravado, o bloco volta a pendente e os minutos usados saem do tempo do dia.
- Decision: 2026-12-23 (agente, D9) — a mesma regra de validação vale na tela e no servidor, com o motivo ao lado do campo e teto de 200 questões.
- Decision: 2026-12-23 (agente, D10) — depois de salvar, um resumo curto aparece acima do próximo bloco e não some por tempo; a porcentagem é arredondada para baixo.
- Decision: 2026-12-23 (agente, D11) — dias estudados = datas distintas de início em registros com 10 ou mais novas, extremos incluídos; a lista de dias se confere em `GET /api/dias-estudados`.
- Decision: 2026-12-23 (agente, D12) — OKR-1: janela de 14 dias, base 0, faixas de 50%, 70% e 85% dos dias com estudo previsto; as porcentagens são escolha do agente, para o usuário revisar.
- Decision: 2026-12-23 (agente, D13) — o lembrete muda o título da aba e o painel e, com permissão, envia uma notificação do sistema; a permissão só é pedida em "Avisar no fim do bloco".
- Decision: 2026-12-23 (agente, D14) — a notificação sai uma vez por início, só de página aberta antes do fim; sem repetir nem adiar.
- Decision: 2026-12-23 (agente, D15) — o servidor confere o bloco e a hora de início; repetir o pedido devolve o registro já gravado.
- Decision: 2026-12-23 (agente, D16) — o rascunho fica na sessão do navegador; se a busca automática falha, a tela fica como está e tenta de novo sozinha.
- Decision: 2026-12-23 (agente, D17) — "Corrigir registro", no resumo, apaga o registro, volta o bloco a em andamento e reabre o formulário preenchido; vale enquanto o resumo está na tela (o modo de voltar o ciclo mudou na D31).
- Decision: 2026-12-23 (agente, D18) — o item com registros sai do edital e fica guardado como retirado (esquema 5); nenhum registro é apagado, e os blocos da matéria excluída saem.
- Decision: 2026-12-23 (agente, D19) — estudo fora do plano não é registrado na v1.
- Decision: 2026-12-23 (agente, D20) — a leitura vale como estudo se houver resumo ou questões do mesmo assunto em até 7 dias; é uma regra calculada, sem uso neste épico.
- Decision: 2026-12-23 (agente, D21) — bloco concluído mantém o plano e usa a duração planejada; o registro é gravado antes de pôr o ciclo em dia.
- Decision: 2026-12-23 (agente, D22) — "Meu ciclo" continua só com os pendentes.
- Decision: 2026-12-23 (agente, D23) — registrar 14 feitas, 10 certas e 2 no chute exige no máximo 3 campos e 12 teclas; os 10 s se conferem à mão, uma vez.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- Decision: 2026-12-23 (agente, D25) — o "Desfazer" da exclusão no edital vale até salvar; depois, a tela não oferece recuperação, mas salvar o edital com o id de um item retirado o devolve com os registros.
- Decision: 2026-12-23 (agente, D26) — repetir o registro de um bloco sem hora de início mostra o resumo gravado, achado pelo bloco; troca a última linha da D15.
- Decision: 2026-12-23 (agente, D27) — a conta dos minutos mostra só as partes que serão gravadas; com 0 questões, a leitura ou o resumo leva o tempo todo.
- Decision: 2026-12-23 (agente, D28) — no resumo, o assunto retirado aparece como "assunto retirado do edital", sem o nome.
- Decision: 2026-12-23 (agente, D29) — o tempo para de seguir o relógio no primeiro envio; o pedido repetido é comparado em números, tempo, começo e tópico.
- Decision: 2026-12-23 (agente, D30) — se o registro foi enviado e a resposta se perdeu, o app confere sozinho, sem gravar, quando o bloco não está mais em andamento, e mostra o resumo ou o aviso.
- Decision: 2026-12-23 (agente, D31) — o ciclo guarda em `bloco_ate` o maior id de bloco de quando foi gerado (esquema 6); corrigir devolve os mesmos blocos, em vez de refazê-los.
- Decision: 2026-12-23 (agente, D32) — corrigir um parcial pode deixar blocos da base a mais no fim da base; nenhum outro bloco muda.
- Decision: 2026-12-23 (agente, D33) — a aba guarda o plano de antes junto do pedido enviado; os valores do formulário vêm do servidor, no resumo.
- Decision: 2026-12-23 (agente, D34) — parcial seguido de edição que refaz o ciclo não se corrige; o botão some enquanto outro bloco estiver em andamento na tela.
- Decision: 2026-12-23 (agente, D35) — registrar, desfazer ou corrigir em uma aba atualiza o lembrete das outras na hora, sem busca e sem mudar o resto do painel.
- Decision: 2026-12-23 (agente, D36) — bloco sem assunto no banco não tem lembrete, como o bloco sem hora de início.
- Decision: 2026-12-23 (agente, D37) — pedido de permissão fechado sem decidir mantém o botão, sem mensagem.
- Decision: 2026-12-23 (agente, D38) — depois do fim, o lembrete substitui a nota do painel e aparece também com o formulário aberto.
- Decision: 2026-12-23 (agente, D39) — bloco corrigido depois do fim mostra título e texto, sem notificação atrasada.
- Decision: 2026-12-23 (agente, D40) — "Avisar no fim do bloco" e a resposta ao pedido só aparecem com o formulário fechado.
- Decision: 2026-12-23 (agente) — a história 4 espera também a 3: as duas mudam a mesma tela, e corrigir um registro põe de novo em andamento um bloco que o lembrete acompanha.
- Decision: 2026-12-23 (agente, D41) — sessão concluída cujo bloco foi apagado com a matéria desconta os minutos gravados, no dia em que começou e na faixa da matéria; é a única exceção à D21.
- Decision: 2026-12-23 (agente, D42) — no teste que compara com um cadastro sem a matéria, só o primeiro bloco de hoje muda, com valores exatos.
- Decision: 2026-12-23 (agente, D43) — recusado pelo servidor, o campo "Tópico" aparece com o motivo e fica até salvar ou fechar o formulário; a lista não é relida.
- Decision: 2026-12-23 (agente) — a história 5 corrige R1 e R2 da retrospectiva e espera a 1 e a 3, que têm a exclusão e a correção; R3 a R9 estão em deferred-work.md.
- Assumption: dia estudado = dia com pelo menos 1 bloco concluído (vem da iniciativa).
- Parked: INV-11 — a barra "% do edital fechado" continua pendente do épico 5; este épico não a dá como cumprida.
