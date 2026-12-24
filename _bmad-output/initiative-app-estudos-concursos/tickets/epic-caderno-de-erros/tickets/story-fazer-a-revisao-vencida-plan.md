---
title: 'Fazer a revisão vencida e subir de degrau'
type: feature
ticket: 2
created: '2026-12-24'
status: in-review
baseline_revision: '1bae316edf61e81375fbde6160b913a9aab50cb9'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-fazer-a-revisao-vencida.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E06-REQ-14 a E06-REQ-20; INV-3 a INV-8, INV-10

**Problem:** O caderno mostra a dívida, mas o app não deixa pagá-la.

**Approach:** Oferecer a revisão vencida como próximo bloco e reaproveitar começar, desfazer, registrar e corrigir.

**Never:** mudar os pendentes do ciclo; dosar o dia (história 3).

</frozen-after-approval>

## Tasks & Acceptance

- [x] `shared/proximo.ts`, `shared/registro.ts` -- textos, campos novos, resumo
- [x] `server/proximo.ts`, `server/registro.ts`, `server/ciclo.ts`, `server/caderno.ts`
- [x] `web/src/Inicio.tsx`, `Registro.tsx`, `api.ts`
- [x] testes de servidor e e2e

## Implementation Notes

- A revisão não ocupa lugar no ciclo; `usadosDe` a ignora até a história 3.
- `server/registro.test.ts`: o auxiliar `iniciar` pula a revisão que estiver na frente, porque aqueles testes são do ciclo. As conferências não mudaram, salvo os números de um registro, que ficou sem erros.
- Verificação: 246 testes do servidor e 149 no navegador passam; telas vistas em 1280 e 375 px.

## Review Triage Log

- Revisão independente (lente quick) ainda não rodou: pede autorização do usuário para o subagente.

## Verification

- `cd app && npm test && npm run typecheck` e cada spec de e2e
