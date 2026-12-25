---
id: 3
type: story
title: "Dosar as revisões no dia de estudo"
parent: epic-caderno-de-erros
covers: [E06-REQ-21, E06-REQ-22, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26]
okrs: []
invariants: [INV-5, INV-8, INV-9]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: high
---

# Dosar as revisões no dia de estudo

## Description

As revisões vencidas ocupam até metade do dia, com 30 a 60 minutos cada, e o ciclo fica com o resto. As que não cabem passam para o próximo dia de estudo. "Meu ciclo" mostra as de hoje antes dos blocos.

## Requirements

Os textos dos E06-REQ-21 a 26 do [épico](../epic-caderno-de-erros.md) valem como estão. As contas completas e os exemplos estão nas [decisões](../decisoes-autonomas.md) D49 a D65. **T** é o tempo de estudo do dia. Detalhes:

- **E06-REQ-21 — Parte das revisões:** ENQUANTO T for de 60 minutos ou mais, o app deve reservar às revisões a metade de T, arredondada para baixo.
- **E06-REQ-21 — Dia curto:** ENQUANTO T for menor que 60, o app deve reservar 30 minutos com T de 45 a 59, e T inteiro de 15 a 44.
- **E06-REQ-21 — Dia sem estudo:** SE T for menor que 15 minutos, ENTÃO o app deve não marcar revisão para esse dia.
- **E06-REQ-21 — O que já foi feito:** O app deve descontar o tempo já gasto no dia, por revisões e pelo ciclo, como dizem a D51 e a D52.
- **E06-REQ-22 — Empate final:** SE a espera e o peso forem iguais, ENTÃO o app deve seguir a ordem do edital.
- **E06-REQ-23 — Quantas cabem:** O app deve pôr uma revisão a cada 30 minutos da parte, no mínimo uma, até o número de vencidas.
- **E06-REQ-23 — Divisão:** O app deve dividir a parte por igual, com diferença máxima de 1 minuto e no máximo 60 minutos por revisão.
- **E06-REQ-23 — Resto da parte:** SE só restarem de 15 a 29 minutos da parte, ENTÃO o app deve oferecer uma revisão com esse tempo; com menos de 15, nenhuma.
- **E06-REQ-23 — Revisão curta:** SE a revisão tiver menos de 10 novas, ENTÃO o app deve descontar os minutos gravados e repeti-la hoje só se couber.
- **E06-REQ-24 — Depois de hoje:** QUANDO acabarem as revisões e os blocos de hoje, o app deve oferecer, como adiantada, a revisão já vencida que cabe no próximo dia de estudo.
- **E06-REQ-24 — Adiantada:** O app deve dar à revisão adiantada a duração e o dia do dia de destino, como diz a D53.
- **E06-REQ-24 — Data no caderno:** O app deve manter a data da revisão que passa de dia; o caderno não muda.
- **E06-REQ-25 — Sequência:** O app deve manter a sequência dos blocos do ciclo e passar para os dias seguintes os que não couberem.
- **E06-REQ-25 — Só hoje:** O app deve dosar só o dia de hoje e refazer cada dia quando ele chega ou quando as revisões de hoje mudam.
- **E06-REQ-25 — Sem mudança:** SE nada mudou desde a última abertura, ENTÃO o app deve não gravar nada no ciclo.
- **E06-REQ-25 — Base no fim:** QUANDO redistribuir só pela dose das revisões de hoje ou pelo "Desfazer início", o app deve mudar apenas dia, duração e leitura dos pendentes que já existem, sem criar bloco da base.
- **E06-REQ-25 — Base que falta hoje:** SE, nesse caso, a base tiver parte hoje, faltar pendente dela para preenchê-la e ainda houver específica pendente, ENTÃO o app deve criar a base, como sempre (D60).
- **E06-REQ-25 — Adiantada:** O app deve descontar do ciclo só as revisões de hoje; a adiantada só é descontada quando o dia dela chega. Ela já conta para as próximas adiantadas do mesmo dia (D59).
- **E06-REQ-25 — Peso faltando:** ENQUANTO faltar peso, ou outro dado do edital que já deixa o ciclo parado, o app deve oferecer as revisões com a dose normal e não mexer no ciclo; QUANDO o edital ficar completo, o app deve refazer o ciclo com a dose de hoje (D65).
- **E06-REQ-26 — Lista:** "Meu ciclo" deve mostrar, no painel de hoje, as revisões que cabem e não começaram, antes dos blocos e na ordem do E06-REQ-22.
- **E06-REQ-26 — As que passam:** "Meu ciclo" deve dizer quantas revisões vencidas não cabem hoje, no fim do painel de hoje ou, sem ele, acima dos dias.

O bloco de revisão mantém as regras da história 2: um terço da duração para refazer as erradas e uma questão nova a cada 3 minutos do bloco, de 10 a 20.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Linha em "Meu ciclo" | "Revisão" · "Atos" · "Direito" · "30 min · 10 questões novas" · "Refaça as erradas nos primeiros 10 min" |
| Total do dia | "Revisões 1 h · Base 24 min · Específicas 36 min"; parte zerada não aparece |
| Não cabem hoje | "1 revisão passa para o próximo dia de estudo." · "3 revisões passam para o próximo dia de estudo." |
| Sem dia de estudo até a prova | "1 revisão não cabe até a data da prova." · "3 revisões não cabem até a data da prova." |
| Só revisões hoje | O painel de hoje aparece só com elas |
| Sem painel de hoje | A frase vira nota acima dos dias; os textos de lista vazia continuam |
| Revisão em andamento | Não aparece em "Meu ciclo"; o tempo dela já está descontado |
| Adiantada, na tela inicial | O aviso que já existe: "Nada pendente para hoje. Este bloco é de amanhã, … Se quiser, adiante." |
| Faltam limites, ou prova passada | Como hoje, sem revisões |
| Falta um peso no edital | As revisões e os blocos parados, com os mesmos textos, sem aviso novo |

## Invariants & Boundaries

- Binding invariants: `INV-5` (bloco mínimo), `INV-8` (dívida primeiro), `INV-9` (atraso desloca)
- Must not change: a regra dos degraus; as abas e os textos do caderno; a sequência do ciclo; os dias sem revisão.
- Começar e desfazer uma revisão, adiantada ou não, não mudam os pendentes (D58).
- Registrar uma revisão com 10 ou mais novas não os muda, enquanto isso não puser o assunto entre as vencidas de hoje. A começada hoje nunca põe. A começada em dia anterior, com menos de 70%, já vence hoje: entra na fila, e o dia é dosado. O mesmo vale para o bloco normal começado ontem e registrado hoje com erro (D61).
- Registrar uma revisão curta também pode dosar o dia de novo (D58). Dosar muda só dia, duração e leitura dos pendentes; a sequência, nunca.
- Corrigir devolve os pendentes de antes. Corrigir um bloco concluído devolve todos os blocos, com os mesmos ids. Só no parcial e na revisão curta corrigidos pode sobrar base a mais, depois de toda a outra base (D32, D58, D60).
- Fora desta história: reservar tempo de revisão nos dias futuros (D54); marcar no caderno as que não cabem (D56).

## Verification

Nos exemplos, salvo quando a linha diz outra coisa, a base tem 40% dos pesos e as específicas, 60%.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-21, 23, 25 | Uma vencida, com T de 14, 20, 31, 40, 44, 45, 60, 120 e 240 | Revisão de 0, 20, 31, 40, 44, 30, 30, 60 e 60 min; ciclo de 0, 0, 0, 0, 0, 15, 30, 60 e 180 | Teste automático |
| E06-REQ-21, 23, 24 | 5 vencidas, com T de 60, 120, 240 e 250 | 30; 30 + 30; 30 × 4; 32 + 31 + 31 + 31. Passam 4, 3, 1 e 1 | Teste automático |
| E06-REQ-25 | T de 120 e duas vencidas; T de 60 e uma | Base 24 e específicas 36; base 0 e específicas 30 | Teste automático |
| E06-REQ-21 | Cadastro completo, T de 0 a 960, de 1 a 20 vencidas | Revisões mais ciclo nunca passam de T; com T de 60 ou mais, as revisões não passam da metade | Teste automático |
| E06-REQ-22, 24 | Datas diferentes; mesma data com pesos diferentes; tudo igual; a mais antiga feita com menos de 10 novas | Mais antiga; maior peso; ordem do edital; a curta depois das outras vencidas. As que passam mantêm a ordem no dia seguinte | Teste automático |
| E06-REQ-23, INV-5 | Uma vencida e revisão curta: T de 60 com 5 e com 20 min; T de 120 com 20 min | Volta com 25; não volta e o ciclo tem 40 (16 / 24); volta com 40 e o ciclo tem 60 | Teste automático |
| E06-REQ-21 | T de 120, duas vencidas, com 60, 80, 100 e 106 min do ciclo já feitos | 30 + 30; uma de 40; uma de 20; nenhuma | Teste automático |
| E06-REQ-24, INV-8 | Hoje T de 60, amanhã 120, 5 vencidas | Revisão de 30, ciclo de hoje, duas revisões de 30 com o dia de amanhã, ciclo de amanhã | Teste automático |
| E06-REQ-24 | Hoje T de 0, amanhã 240, uma vencida; outra só vence amanhã | A vencida é oferecida com o aviso de amanhã; a outra não é adiantada | Teste automático |
| E06-REQ-24 | Só há dia de estudo depois da prova | A revisão não é oferecida; "Meu ciclo" diz que ela não cabe até a data da prova | Teste automático |
| E06-REQ-21, 24 | T de 40 todo dia e duas vencidas | Uma de 40 hoje, a outra amanhã; no terceiro dia, o ciclo recebe 40 | Teste automático |
| E06-REQ-25, INV-9 | Revisão começada hoje: começar, desfazer, registrar com 10 novas; registrar curta e corrigir | Pendentes iguais aos de antes no fim de cada caminho, salvo a base a mais que a D32 aceita na curta corrigida; a sequência nunca muda | Teste automático |
| E06-REQ-25 (D59) | Hoje T de 60, amanhã 120, 5 vencidas. Feitos, com 10 de 10, a revisão e o ciclo de hoje e as duas revisões adiantadas; começar e desfazer o primeiro bloco do ciclo de amanhã | Todos os pendentes iguais. Quando amanhã chega, não cabe mais revisão, o ciclo tem 60 e as outras duas vencidas passam | Teste automático |
| E06-REQ-25, E04-REQ-25 (D60) | Bloco normal começado ontem, registrado hoje com erro e corrigido | Depois do registro, a revisão vence hoje e o ciclo de hoje encolhe; depois da correção, todos os blocos iguais aos de antes, com os mesmos ids | Teste automático |
| E06-REQ-25, INV-8 (D61) | T de 120; revisão começada ontem às 23 h e registrada hoje, sem outra vencida: com 6 de 10 e com 8 de 10; corrigir | Com 6, a mesma revisão é oferecida com 60, e o ciclo de hoje passa de 120 para 60. Com 8, o ciclo fica idêntico, com 120. Corrigir devolve os pendentes | Teste automático |
| E06-REQ-21, 24 (D62) | Prova hoje, uma vencida, T de hoje de 40 | Revisão de 40 oferecida; com 8 de 10, "Próxima revisão em 7 dias"; depois, `nadaAteProva`; com a prova passada, `provaPassada` | Teste automático |
| E06-REQ-21, 24 (D62) | Prova hoje, uma vencida, T de hoje de 0 | `nadaAteProva`; a revisão não é oferecida e continua em "A fazer"; "Meu ciclo" diz "1 revisão não cabe até a data da prova." | Teste automático |
| E06-REQ-25 (D64) | T de 60, base com 60% e específicas com 40%, uma vencida; depois, o primeiro dia sem vencida | Revisão de 30, base 30 e específicas 0; depois, base 36 e específicas 24, com a mesma primeira específica | Teste automático |
| E06-REQ-25, INV-8 (D65) | T de 120, uma vencida e um peso nulo no banco; depois, salvar o peso | Revisão de 60 oferecida; os blocos do ciclo não mudam e somam 120 hoje. Salvo o peso, o ciclo de hoje soma 60 | Teste automático |
| E06-REQ-25 | O dia vira sem pendente atrasado e com revisão vencida; depois, abrir de novo | O ciclo de hoje encolhe na mesma sequência; a segunda abertura não grava nada | Teste automático |
| E06-REQ-26 | "Meu ciclo" com revisões que cabem e que passam; só revisões; dia sem estudo | Linhas, total e frase como na tabela de textos, no singular e no plural | Teste e2e |
| E06-REQ-26 | Janela de 375 px | As linhas de revisão não criam rolagem lateral | Teste e2e |

Verify: com T de 120 e três revisões vencidas, "Meu ciclo" mostra duas de 30 min antes dos blocos e diz que uma passa. A tela inicial oferece as duas e, depois, o ciclo.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros.md
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md, D49 a D65
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Caderno de erros
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, section Meu ciclo

## Notes

- Decision: 2026-12-24 (agente, D49) — com T de 60 ou mais, a parte das revisões é a metade; abaixo disso, vale a revisão garantida.
- Decision: 2026-12-24 (agente, D50) — de 31 a 44 min, a revisão absorve a sobra que não daria um bloco.
- Decision: 2026-12-24 (agente, D51) — a concluída e a em andamento gastam a duração planejada; a curta, os minutos gravados; a garantia não se renova no dia.
- Decision: 2026-12-24 (agente, D52) — as revisões ficam no que sobra do dia depois do ciclo já feito.
- Decision: 2026-12-24 (agente, D53) — depois dos blocos de hoje, a revisão já vencida é adiantada antes do ciclo do dia seguinte.
- Decision: 2026-12-24 (agente, D54) — só hoje é dosado; os dias futuros aparecem sem revisões.
- Decision: 2026-12-24 (agente, D55) — textos e lugar das revisões em "Meu ciclo".
- Decision: 2026-12-24 (agente, D56) — a aba "A fazer" não muda.
- Decision: 2026-12-24 (agente, D57) — com T de 15 a 44, a matéria nova só anda nos dias sem revisão vencida.
- Decision: 2026-12-24 (agente, D58) — substitui, a partir desta história, "os dias e as durações do ciclo" no "Must not change" da história 2; a sequência continua protegida.
- Decision: 2026-12-24 (agente, D59) — corrige a D54: ao distribuir o ciclo, só se descontam as revisões de hoje; quem adianta revisões e também o ciclo pode passar do T de amanhã, por escolha própria.
- Decision: 2026-12-24 (agente, D60) — redistribuir só pela dose ou pelo "Desfazer início" não cria base, salvo a que falta para hoje; pendente atrasado, ciclo novo, edição, data da prova e parcial criam como antes.
- Decision: 2026-12-24 (agente, D61) — corrige a D58: a revisão de ontem registrada hoje abaixo de 70% vence hoje e dosa o dia. O tempo dela não gasta hoje, salvo se era adiantada para hoje: aí gasta a duração planejada.
- Decision: 2026-12-24 (agente, D62) — com T de 0 no dia da prova, a revisão não é oferecida. O teste de `app/server/caderno.test.ts:411` se divide nos dois casos da tabela, sem perder verificação.
- Decision: 2026-12-24 (agente, D63) — corrige a "Atenção" da D51: em `app/server/caderno.test.ts:273`, T passa a 120, e a referência é o primeiro bloco de `lerCiclo`, lido com a dívida já criada e o ciclo em dia, antes da primeira revisão. No fim, `deepEqual` do estado inteiro; mesmo id, matéria e assunto do bloco de antes da dívida; durações escritas no teste: 30, 30 e 20. A recusa `proximoMudou` continua.
- Decision: 2026-12-24 (agente, D64) — a faixa que fica com zero nos dias com dívida espera, na mesma sequência, sem regra nem aviso novo. O usuário deve conferir.
- Decision: 2026-12-24 (agente, D65) — com peso faltando, a revisão é oferecida e o ciclo fica parado; só nesse estado revisões mais ciclo marcados podem passar de T. O usuário deve conferir.
- `app/server/registro.test.ts:940` não muda e mantém a igualdade total. Se `comSobra` ficar abaixo de 10, entram mais sementes; o 10 não baixa (D60).
- Risco alto: a conta mexe na distribuição do ciclo e no próximo bloco. Conferência extra: simular 60 dias, com revisões boas, ruins e curtas, com cadastro completo, sem passar de T (fora o que a pessoa adianta, D59) e sem perder bloco do ciclo.
- Os testes da história 2 com duas revisões no mesmo dia, ou com a curta de volta na hora, precisam de um dia maior: T de 120, porque com 150 ou mais outro teste do arquivo quebra (D63). As verificações não podem ser afrouxadas.
- A revisão curta fica `feito` no banco. O desconto do dia precisa distingui-la pela contagem de novas, ou gastará a duração planejada.
- Decision: 2026-12-24 (agente, D66) — corrige a D51 e a D56: a revisão curta volta ainda hoje, se couber, mas depois das outras vencidas. Quem constrói é o ticket 4.
