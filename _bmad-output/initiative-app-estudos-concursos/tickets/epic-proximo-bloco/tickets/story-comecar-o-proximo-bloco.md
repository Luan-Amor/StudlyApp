---
id: 1
type: story
title: "Começar o próximo bloco"
parent: epic-proximo-bloco
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18]
okrs: []
invariants: [INV-10, INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["2.2"]
refined: true
hitl: false
risk: medium
---

# Começar o próximo bloco

## Description

O usuário abre o app, vê uma única coisa para estudar e começa com um clique; se foi engano, desfaz o início. Entrega ao épico 4 o bloco em andamento com a hora do início.

## Requirements

Tela inicial:

- **E03-REQ-01 — Próximo bloco:** QUANDO o app abrir com o cadastro concluído, a tela inicial deve mostrar o primeiro bloco pendente que tem dia.
- **E03-REQ-01 — Começar visível:** O app deve oferecer Começar como único botão primário do bloco mostrado.
- **E03-REQ-02 — Dados do bloco:** O app deve mostrar no bloco matéria, assunto, duração, atividade e filtro do QConcursos.
- **E03-REQ-02 — Assunto retirado:** SE o bloco não tiver assunto, ENTÃO o app deve mostrar "Assunto retirado do edital" e usar a matéria no filtro.
- **E03-REQ-03 — Só questões:** O app deve mostrar "Questões (ativo)" como atividade do bloco sem leitura inicial.
- **E03-REQ-03 — Assunto novo:** SE o bloco tiver leitura inicial, ENTÃO o app deve mostrar os minutos de leitura ou resumo e os de questões, com ativo e passivo.
- **E03-REQ-04 — Filtro:** O app deve escrever o filtro como assunto, vírgula e número de questões.
- **E03-REQ-05 — Uma coisa só:** O app não deve mostrar na tela inicial outros blocos, totais ou a faixa do bloco.
- **E03-REQ-06 — Caminhos:** O app deve manter os links "Meu ciclo" e "Editar cadastro" em todos os estados da tela inicial.
- **E03-REQ-07 — Bloco de outro dia:** SE não houver pendente para hoje, ENTÃO o app deve mostrar o primeiro do próximo dia, o aviso com o dia e Começar habilitado.
- **E03-REQ-08 — Faltam limites:** SE faltarem limites de estudo, ENTÃO a tela inicial deve oferecer só "Informar limites", que abre "Meu ciclo".
- **E03-REQ-08 — Prova passada:** SE a data da prova tiver passado, ENTÃO a tela inicial deve oferecer só "Informar nova data", que abre "Meu ciclo".
- **E03-REQ-08 — Os dois:** SE faltarem limites e a prova tiver passado, ENTÃO o app deve pedir primeiro os limites.
- **E03-REQ-09 — Nenhum bloco:** SE nenhum bloco couber até a prova ou não houver pendente, ENTÃO o app deve dizer o motivo, sem painel nem Começar.
- **E03-REQ-10 — Dia vira:** QUANDO o dia virar com a tela inicial aberta, o app deve atualizá-la sem ação do usuário.
- **E03-REQ-10 — Volta à tela:** QUANDO o usuário voltar à tela inicial, o app deve buscar de novo o estado do ciclo.

Começar:

- **E03-REQ-11 — Começar:** QUANDO o usuário acionar Começar, o app deve pôr o bloco em andamento e gravar a data e a hora locais do início.
- **E03-REQ-11 — Plano mantido:** O app deve manter dia, duração, leitura e ordem do bloco começado, mesmo que ele seja de outro dia.
- **E03-REQ-12 — Em andamento:** ENQUANTO houver bloco em andamento, a tela inicial deve mostrá-lo sem Começar, com início, fim previsto e "Desfazer início".
- **E03-REQ-12 — Antes dos pedidos:** ENQUANTO houver bloco em andamento, o app deve mostrá-lo mesmo com limites faltando ou prova passada.
- **E03-REQ-12 — Sem hora gravada:** SE o bloco em andamento não tiver início gravado, ENTÃO o app deve mostrá-lo sem a linha de horário.
- **E03-REQ-13 — Um por vez:** SE houver outro bloco em andamento, ENTÃO Começar não deve gravar nada e o app deve mostrar o que está em andamento.
- **E03-REQ-13 — Pedido repetido:** SE Começar for repetido para o bloco já em andamento, ENTÃO o app deve manter a primeira hora e não mostrar erro.
- **E03-REQ-14 — Conferência:** QUANDO receber Começar, o app deve comparar matéria, assunto, duração e leitura mostrados na tela com os do próximo bloco atual.
- **E03-REQ-14 — Bloco mudou:** SE algum desses dados for diferente, ENTÃO o app não deve gravar nada e deve mostrar o estado atual com o aviso.
- **E03-REQ-15 — Início mantido:** O app deve manter o bloco em andamento e o seu início depois de fechar o app ou virar o dia.

Desfazer início:

- **E03-REQ-16 — Desfazer:** QUANDO o usuário acionar "Desfazer início", o app deve devolver o bloco a pendente e apagar a hora, sem pedir confirmação.
- **E03-REQ-16 — Mesma sequência:** SE o cadastro e o dia não mudaram desde o Começar, ENTÃO o app deve deixar os pendentes iguais aos de antes.
- **E03-REQ-16 — Dia ou cadastro mudou:** SE o dia, o limite, o peso, a lista de matérias ou a data da prova mudou, ENTÃO o bloco deve voltar como primeiro da sua faixa, com dia e duração recalculados.
- **E03-REQ-16 — Edital mudou:** SE o assunto saiu do edital ou a matéria trocou de faixa, ENTÃO o app deve refazer os pendentes como numa edição.
- **E03-REQ-16 — Faixa não cabe:** SE nenhum dia da semana comportar a faixa do bloco, ENTÃO o app deve refazer os pendentes como numa edição, sem aviso novo.
- **E03-REQ-16 — Prova antes do dia:** SE o bloco não couber até a data da prova, ENTÃO ele deve voltar como primeiro da sua faixa, sem dia.
- **E03-REQ-16 — Outro em andamento:** SE o bloco em andamento não for o que a tela mostrava, ENTÃO o app não deve desfazer nada e deve mostrar o aviso.

Ao desfazer, "Edital mudou" e "Faixa não cabe" prevalecem sobre "Dia ou cadastro mudou" e "Prova antes do dia". "Faixa não cabe" se mede pela semana-tipo, pelos limites e pelos pesos, não pela data da prova nem pelo tempo já usado hoje.

Falhas e dados:

- **E03-REQ-17 — Falha ao abrir:** SE a tela inicial não conseguir ler o ciclo, ENTÃO o app deve mostrar a mensagem e "Tentar de novo".
- **E03-REQ-17 — Falha ao agir:** SE Começar ou Desfazer falhar, ENTÃO o app deve manter o bloco na tela, mostrar a mensagem e reabilitar o botão.
- **E03-REQ-18 — Dados existentes:** QUANDO um banco do esquema 3 for aberto, o app deve manter cadastro, ciclo, blocos e registros iguais.

## Telas e textos

O título (h1) é "Próximo bloco"; com bloco em andamento, "Bloco em andamento". Aspas internas e pontuação valem como escritas. Horas, nomes e números são exemplos.

| Situação | Texto | Ação |
| --- | --- | --- |
| Rótulos do painel | "Atividade" e "Filtro no QConcursos"; duração como "56 min" | "Começar" |
| Atividade sem leitura | "Questões (ativo)" | — |
| Atividade com leitura (bloco de 42 min) | "Leitura (passivo) ou resumo (ativo) por 14 min; depois, questões (ativo) por 28 min" | — |
| Filtro | "Atos Administrativos, 14 questões" | — |
| Filtro sem assunto | "Direito Administrativo, 14 questões" | — |
| Bloco de amanhã | "Nada pendente para hoje. Este bloco é de amanhã, quinta-feira, 24 de dezembro. Se quiser, adiante." | "Começar" |
| Bloco de outro dia | "Nada pendente para hoje. Este bloco é de sábado, 26 de dezembro. Se quiser, adiante." | "Começar" |
| Em andamento | "Começou às 14:05. Fim previsto: 15:01." | "Desfazer início" (secundário) |
| Em andamento, fim depois da meia-noite | "Começou às 23:40. Fim previsto: 00:20 do dia seguinte." | Igual |
| Começou ontem | "Começou ontem, às 14:05." | Igual |
| Começou antes de ontem | "Começou em 21 de dezembro, às 14:05." | Igual |
| Começou em outro dia e o fim ainda não passou | Acrescenta "Fim previsto: 00:20." | Igual |
| Nota do bloco em andamento | "O registro do fim do bloco chega em uma próxima versão. Por enquanto, este bloco fica em andamento até você desfazer o início." | — |
| Abrindo | "Abrindo seu próximo bloco…" | — |
| Falha ao abrir | "Não consegui abrir seu próximo bloco. Confira se o app ainda está rodando e tente de novo." | "Tentar de novo" |
| Falha ao começar | "Não consegui começar o bloco. Confira se o app ainda está rodando e tente de novo." | "Começar" |
| Falha ao desfazer | "Não consegui desfazer o início. Confira se o app ainda está rodando e tente de novo." | "Desfazer início" |
| Próximo bloco mudou | "O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar." | A do estado atual |
| Outro já em andamento | "Já havia um bloco em andamento. Nenhum outro foi começado." | "Desfazer início" |
| Desfazer com outro em andamento | "O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito." | "Desfazer início" |
| Faltam limites | "Para montar seu ciclo, falta dizer quanto você quer estudar em cada dia." | "Informar limites" (primário) |
| Prova passada | "A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou." | "Informar nova data" (primário) |
| Nada cabe até a prova | "Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”." | — |
| Nenhum pendente | "Nenhum bloco pendente." | — |

O botão fica desabilitado durante o envio. Se não houver mais bloco em andamento ao desfazer, a tela só mostra o estado atual.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo), `INV-12` (sem raspagem)
- `INV-11` (barra sempre visível) fica pendente do épico 5: a barra não aparece nem tem espaço reservado, e esta história não a dá como cumprida.
- Must not change: as regras de montagem e replanejamento do ciclo (épico 2); "Meu ciclo", que lista só os pendentes; `INV-9` (atraso desloca).
- Excluir a matéria no cadastro continua apagando os blocos dela, inclusive o em andamento, sem aviso extra.
- Fora desta história: registrar, lembrar ou concluir o bloco (épico 4); cronômetro (épico 7); revisão (épico 6).

## Verification

Edital de teste: Língua Portuguesa (peso 20, base, assunto Sintaxe) e Direito Administrativo (peso 25, específica, assunto Atos); limite de 1 h por dia; prova em 90 dias; cadastro concluído hoje.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01/02/04 | Abrir o app | Língua Portuguesa, Sintaxe, 27 min, "Sintaxe, 10 questões" e Começar | Teste e2e |
| E03-REQ-03 / INV-10 | Mesmo bloco, assunto novo | "Leitura (passivo) ou resumo (ativo) por 9 min; depois, questões (ativo) por 18 min" | Teste e2e |
| E03-REQ-03 / INV-10 | Bloco sem leitura inicial | "Questões (ativo)" | Teste automático |
| E03-REQ-05/06 / INV-12 | Mesma tela | Um só bloco, sem faixa, total ou link para o QConcursos; os dois links do topo abrem suas telas | Teste e2e |
| E03-REQ-02 | Bloco em andamento cujo assunto foi excluído | "Assunto retirado do edital"; filtro com a matéria | Teste automático |
| E03-REQ-07 | Limite de hoje zero | Bloco de amanhã, aviso com o dia e Começar habilitado | Teste e2e |
| E03-REQ-07/11 | Começar o bloco de amanhã | Em andamento com início hoje; dia, duração, leitura e ordem iguais | Teste automático |
| E03-REQ-08 | Sem limites; prova ontem; os dois | Pedido certo em cada caso (limites, data, limites); o botão abre "Meu ciclo" | Teste e2e |
| E03-REQ-09 | Prova hoje e limite de hoje zero | Texto de que nada cabe; sem Começar | Teste e2e |
| E03-REQ-10 | O dia vira com a tela aberta, com e sem bloco em andamento | A tela se atualiza; o bloco em andamento passa a "Começou ontem" | Teste e2e com relógio simulado |
| E03-REQ-10 | Renomear a matéria e voltar à tela inicial | Nome novo no bloco, inclusive em andamento | Teste e2e |
| E03-REQ-11/12 | Começar às 14:05 um bloco de 56 min | "Começou às 14:05. Fim previsto: 15:01."; início gravado com data e hora locais | Teste automático |
| E03-REQ-12 | Início 23:40, bloco de 40 min | "Fim previsto: 00:20 do dia seguinte."; às 00:10, "Começou ontem, às 23:40. Fim previsto: 00:20."; às 00:30, sem o fim | Teste automático |
| E03-REQ-12 | Bloco em andamento e prova passada | O bloco aparece; o pedido de data só depois de desfazer | Teste automático |
| E03-REQ-12 | Em andamento sem início gravado | Bloco sem linha de horário, sem erro | Teste negativo |
| E03-REQ-13 | Clique duplo; Começar repetido em outra aba | Um bloco em andamento, com a primeira hora | Teste automático |
| E03-REQ-13 | Aba antiga tenta começar um bloco diferente do que está em andamento | Nada gravado; aviso de bloco em andamento | Teste negativo |
| E03-REQ-14 | Limite muda em outra aba e altera a duração; Começar na aba antiga | Nada gravado; aviso e bloco atual | Teste negativo |
| E03-REQ-14 | Edição em outra aba recria um bloco igual com outro id | Começar funciona | Teste automático |
| E03-REQ-15 | Reiniciar o app; abrir três dias depois | Mesmo bloco e mesmo início | Teste e2e e teste automático |
| E03-REQ-16 | Começar e desfazer, sem outra mudança | Todos os pendentes iguais aos de antes; hora apagada | Teste automático |
| E03-REQ-16 | Desfazer no dia seguinte; desfazer depois de reduzir o limite | O bloco volta primeiro na faixa, com dia de hoje em diante e duração do limite novo | Teste automático |
| E03-REQ-16 | Desfazer depois de excluir o assunto; depois de trocar a faixa da matéria | Nenhum pendente sem assunto nem na faixa errada | Teste automático |
| E03-REQ-16 | Com o bloco em andamento, mudar um peso, incluir matéria ou mudar a data da prova; desfazer em cada caso | O bloco volta primeiro na faixa e com dia | Teste automático |
| E03-REQ-16 | Base 30 e específica 40, 20 min por dia; específica em andamento; o peso dela cai para 10; desfazer | Nenhum pendente da específica nem sem dia; feitos os blocos da base, o ciclo seguinte é gerado | Teste automático |
| E03-REQ-16 | Antecipar a prova para antes do único dia em que a faixa cabe; desfazer; depois adiar a prova | O bloco fica pendente e sem dia; ao adiar, ganha dia e continua primeiro na faixa | Teste automático |
| E03-REQ-16 | Aba antiga desfaz quando outro bloco está em andamento | Nada desfeito; aviso | Teste negativo |
| E03-REQ-17 | Rede falha ao abrir, ao começar e ao desfazer; depois volta | Mensagem de cada caso; a segunda tentativa funciona | Teste e2e |
| E03-REQ-18 | Banco do esquema 3 com blocos nos três estados e registros | Todos os dados iguais; bloco em andamento sem hora | Teste automático |

Verify: O usuário abre o app, começa o bloco com um clique, fecha e reabre o app, vê o mesmo início e desfaz; "Meu ciclo" mostra a mesma sequência de antes.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/epic-proximo-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md (D1 a D22)
- research — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/research-comecar-o-proximo-bloco/research-comecar-o-proximo-bloco.md
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Meu ciclo, Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-23 (agente, D1) — a tela inicial se chama "Próximo bloco" e tem um só painel, sem lista de hoje nem faixa; "Meu ciclo" e "Editar cadastro" ficam como links.
- Decision: 2026-12-23 (agente, D2) — a atividade diz o que é ativo e passivo, separando a leitura ou o resumo inicial das questões.
- Decision: 2026-12-23 (agente, D3) — o filtro é "assunto, N questões", sem matéria, tópicos, link ou botão de copiar.
- Decision: 2026-12-23 (agente, D4) — bloco sem assunto mostra "Assunto retirado do edital" e usa a matéria no filtro.
- Decision: 2026-12-23 (agente, D5) — sem pendente hoje, a tela mostra o bloco do próximo dia, diz o dia e deixa adiantar.
- Decision: 2026-12-23 (agente, D6) — bloco adiantado mantém dia, duração, leitura e ordem planejados.
- Decision: 2026-12-23 (agente, D7) — o início fica em `bloco_planejado.iniciado_em`, no esquema 4; o épico 4 o usa no registro.
- Decision: 2026-12-23 (agente, D8) — em andamento, a tela mostra o mesmo painel com início e fim previsto, e avisa que o registro ainda não existe.
- Decision: 2026-12-23 (agente, D9) — "Desfazer início" não pede confirmação e redistribui os pendentes na mesma transação.
- Decision: 2026-12-23 (agente, D10) — só um bloco em andamento por vez; repetir o Começar do mesmo bloco mantém a primeira hora.
- Decision: 2026-12-23 (agente, D11) — o bloco em andamento atravessa a virada do dia e o fechamento do app.
- Decision: 2026-12-23 (agente, D12) — Começar compara o conteúdo mostrado na tela, não o id nem o dia do bloco.
- Decision: 2026-12-23 (agente, D13) — falhas ao abrir, começar e desfazer têm texto próprio e podem ser repetidas; os links do topo continuam.
- Decision: 2026-12-23 (agente, D14) — limites faltando e prova passada levam a "Meu ciclo"; o bloco em andamento vem antes dos dois.
- Decision: 2026-12-23 (agente, D15) — sem bloco a mostrar, valem os textos de "Meu ciclo"; o aviso das específicas fica só lá.
- Decision: 2026-12-23 (agente, D16) — excluir a matéria apaga também o bloco em andamento, sem aviso extra; nome novo aparece no bloco.
- Decision: 2026-12-23 (agente, D17) — "Meu ciclo" continua só com os pendentes.
- Decision: 2026-12-23 (agente, D18) — a tela inicial se atualiza sozinha quando o dia vira.
- Decision: 2026-12-23 (agente, D19) — a barra "% do edital fechado" não aparece neste épico; INV-11 fica pendente do épico 5.
- Decision: 2026-12-23 (agente, D20) — uma história só, com a tela, Começar, Desfazer e a mudança no banco; ela espera a história 2.2, e não o aceite do épico 2 inteiro.
- Decision: 2026-12-23 (agente, D21) — se a faixa do bloco não cabe mais em nenhum dia da semana, desfazer refaz os pendentes como numa edição: o bloco sai e o ciclo segue com a outra faixa, sem aviso novo.
- Decision: 2026-12-23 (agente, D22) — peso, matéria nova ou data da prova mudados seguem a regra de dia ou limite (D9): o bloco volta primeiro na faixa, recalculado; se não couber até a prova, volta sem dia e ganha um quando ela for adiada.
- A tela não tem design próprio: segue os componentes de DESIGN.md e o tom de EXPERIENCE.md. EXPERIENCE.md ainda descreve a tela inicial provisória; para esta tela, vale esta história. Ele é do épico 1 e não muda aqui.
- O registro de decisão de tecnologia e o esquema mudam juntos nesta história (esquema 4). O início em bloco pendente é sempre nulo.
- Se o banco tiver mais de um bloco em andamento, por gravação direta, a tela mostra o de menor ordem (D10).
- Os testes que procuram o título "Tela inicial" passam a procurar "Próximo bloco" (D1); o que eles conferem não muda. "Voltar à tela inicial" continua igual.
- Risco medium: muda o banco do usuário e o estado dos blocos que o ciclo lê. Testar sempre com banco temporário.
