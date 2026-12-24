---
title: 'Ver no caderno os assuntos com erro'
type: feature
ticket: 1
created: '2026-12-24'
status: in-review
baseline_revision: '87a88e5974eedf59e914f776c7d6b5a867aacb91'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-ver-no-caderno-os-assuntos-com-erro.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E06-REQ-01 a E06-REQ-13; INV-1, INV-4, INV-5, INV-7

**Problem:** O usuário registra erros e nada diz quais assuntos precisam de revisão nem quando.

**Approach:** Calcular o caderno a partir dos registros e mostrá-lo em três abas, só de leitura.

## Boundaries & Constraints

**Always:** INV-1, INV-4, INV-5, INV-7; a migração só acrescenta.

**Never:** começar ou registrar revisão (história 2); mexer no ciclo (história 3); mudar a conta da barra.

A matriz de casos é a seção Verification da história.

</frozen-after-approval>

## Tasks & Acceptance

- [x] `app/shared/caderno.ts`, `app/server/caderno.ts`, `schema.sql` 7, `GET /api/caderno`
- [x] `app/web/src/Caderno.tsx`, `consulta.ts` (busca comum com "Minhas entregas"), `App.tsx`, `Inicio.tsx`, `api.ts`
- [x] `app/server/caderno.test.ts`, `app/e2e/caderno.spec.ts`

## Implementation Notes

- O caderno é calculado dos registros; `caderno.registro_ate` marca o fim do histórico. `caderno_erro` fica sem uso.
- `useConsulta` reúne a busca que "Minhas entregas" já tinha.
- Verificação: 238 testes do servidor e 147 no navegador passam; telas vistas em 1280 e 375 px. Depois disso, só uma borda da lista mudou, com os testes das duas telas que a usam rodados de novo.

## Review Triage Log

- Revisão independente (lente quick) ainda não rodou: pede autorização do usuário para o subagente.

## Verification

- `cd app && npm test && npm run typecheck` e cada spec de e2e
