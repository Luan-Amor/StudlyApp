---
type: epic
title: "Registrar o fim do bloco em 10 segundos"
parent: "initiative-app-estudos-concursos"
covers: [CAP-5]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-5, INV-10, INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-proximo-bloco]
refined: false
risk: medium
---

# Registrar o fim do bloco em 10 segundos

## Description

No fim do bloco previsto o app lembra de registrar; o usuário informa assunto, tempo e questões feitas, certas e chutes em ~10 s. O app calcula acerto limpo, se o bloco foi concluído e os dias estudados — dados que o ciclo (épico 2), o painel (épico 5) e o caderno de erros (épico 6) leem. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-5.

## Outcome

O usuário registra cada bloco em cerca de 10 segundos e o app transforma isso em acerto limpo, blocos concluídos e dias estudados (OKR-1).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Dias estudados | a definir | a definir | a definir | a definir | Contagem de dias com bloco concluído, a partir dos registros de fim de bloco | — |

## Invariants

- **INV-1 — Chute é erro:** O app deve contar como erro todo acerto marcado como chute.
- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Done when

- No fim do bloco previsto aparece um lembrete para registrar.
- Um registro de assunto, tempo e feitas/certas/chutes leva cerca de 10 s.
- Acertos marcados como chute contam como erro no acerto limpo (INV-1, INV-2).
- Um bloco com menos de 10 questões novas não conta como concluído (INV-5).
- A contagem de dias estudados em uma janela bate com uma contagem manual dos registros (OKR-1).

## Boundaries

- Non-goal: tela de constância ("dias estudados nos últimos 14") — SHOULD v1.1.
- Touch point: QConcursos — resultados digitados à mão; owner: epic-registro-de-bloco.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-5)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Assumption: dia estudado = dia com pelo menos 1 bloco concluído.
- Open question: OKR-1 — qual janela e quais faixas aceitável / boa / excelente? Owner: usuário.
