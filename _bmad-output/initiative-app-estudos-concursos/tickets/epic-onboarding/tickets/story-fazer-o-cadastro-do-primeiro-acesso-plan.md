---
title: 'Fazer o cadastro do primeiro acesso'
type: feature
ticket: '2'
created: '2026-12-23'
status: built
baseline_revision: '8f3c6b9f205bea2fcb2cafd8813024220cabb8b6'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/tickets/story-fazer-o-cadastro-do-primeiro-acesso.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/mockups/cadastro.html
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14

**Problem:** O app abre vazio: não há como cadastrar edital, pesos, faixa base, data da prova e semana-tipo, e todos os épicos seguintes dependem desses dados.

**Approach:** Construir os três passos do primeiro acesso (salvando cada valor válido ao sair do campo), a tela inicial provisória e "Seu cadastro" em abas (salvar por aba), sobre o modelo de dados da história 1, com as regras de validação num módulo único usado pela tela e pelo servidor. O contrato é EXPERIENCE.md; o protótipo só ilustra.

## Boundaries & Constraints

**Always:**
- Seguir telas, estados, textos (Voice and Tone) e teclas de EXPERIENCE.md; tokens de DESIGN.md; fonte do sistema, nada externo.
- Servidor recusa o que a tela recusa (peso ≤ 0, data passada, sobreposição, início = fim): a tela não é a única barreira.
- Salvar por aba é atômico: se algo da aba for recusado, nada dela é gravado.
- Ids existentes de matéria, assunto e tópico se mantêm quando o item não é excluído (épicos seguintes apontam para eles).

**Never:**
- Mudar o esquema ou o registro de decisão da história 1.
- Conteúdo da tela inicial (épico 3), 1º ciclo (épico 2), barra "% do edital fechado" (épico 5): a tela inicial é placeholder com "Editar cadastro".
- Importar edital de texto; bibliotecas de UI, roteador ou gerenciador de estado.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-02 | Primeiro acesso | Banco novo | Passo Edital; Continuar leva a Data, depois Semana-tipo; bolinhas levam a qualquer passo | No error expected |
| E01-REQ-03/04 | Árvore | 2 matérias, 2 assuntos, 3 tópicos; renomeia 1; exclui 1 assunto | Árvore reflete tudo; tópicos do assunto excluído somem | Nome apagado volta ao anterior; item novo sem nome é descartado |
| E01-REQ-04 | Desfazer | Exclui assunto, aciona Desfazer | Assunto e tópicos voltam com os mesmos nomes; nenhuma confirmação antes | Barra fica até próxima exclusão, troca de passo/aba ou salvamento |
| E01-REQ-05 | Peso | Vazio, 0, −1, "abc" | Mensagem de Voice and Tone para cada um; último peso válido continua salvo | Campo marcado (borda 2px + texto) |
| E01-REQ-06 | Faixa base | Marca Português e Raciocínio Lógico | As duas gravadas com `faixa_base = 1` | No error expected |
| E01-REQ-07/08 | Data | Hoje / ontem | Hoje aceito, mostra data por extenso e dias que faltam; ontem recusado com "Essa data já passou (dd/mm/aaaa)…" | Última data válida continua salva |
| E01-REQ-09 | Madrugada | Sono 23:00–07:00 | "Termina às 07:00 do dia seguinte."; aparece em dois pedaços na semana | Início = fim recusado com texto |
| E01-REQ-10 | Sobreposição | Trabalho seg 08–17 + curso seg 16–19; sono dom 23–07 + trabalho seg 06–15 | Cada par descrito; as duas faixas destacadas; nada gravado, nem os outros dias marcados | 17:00/17:00 não conflita |
| E01-REQ-11 | Incompleto | Matéria sem tópico; sono só seg–sex | "Falta isto para concluir" com a matéria e "Falta o sono em: sábado, domingo."; foco na lista; clique leva ao campo | Falta de sono abre formulário com Sono e dias marcados |
| E01-REQ-12 | Conclusão | Cadastro completo; app reaberto | Tela inicial nas duas vezes | No error expected |
| E01-REQ-13 | Persistência | Metade do edital digitada; navegador fechado e reaberto | Passo 1 com o que foi digitado | Falha ao salvar: mantém o digitado, aviso e "Tentar de novo" |
| E01-REQ-14 | Edição | Peso 0 e data de ontem; Salvar | Recusados; valores válidos salvos; "Alterações salvas." | Lista "Corrija antes de salvar" só da aba |
| E01-REQ-14 | Sair sem salvar | Altera aba Edital e volta à tela inicial | Diálogo "Sair sem salvar?"; aba Data intocada | "Continuar editando" mantém tudo |

</frozen-after-approval>

## Code Map

- `app/server/index.ts` -- `createHandler` só tem `/api/health`; acrescentar rotas `/api/cadastro*` ali (ler JSON do corpo, `sendJson`). `start()` e testes existentes ficam como estão.
- `app/server/db/schema.sql`, `app/server/db/open.ts` -- modelo pronto, **não mudar**: `materia.peso` nulo permitido, `prova` e `cadastro` linha única (`id = 1`), `faixa_horario.dia_semana` 0 = **domingo**, `fim_min < inicio_min` = dia seguinte, CHECK recusa `fim = inicio`. Cascata matéria → assunto → tópico já existe.
- `app/server/index.test.ts` -- padrão de teste (`start({port:0, dbPath, webDir})` com pasta temporária); o teste "sem rede" varre `app/web` atrás de URLs externas e passa a cobrir as telas novas.
- `app/web/src/main.tsx`, `app/web/src/styles.css` -- placeholder "Studly"; substituir.
- `app/package.json`, `app/tsconfig.json`, `app/vite.config.ts` -- incluir a pasta `shared/`, scripts de e2e e `@playwright/test`.
- Protótipo `mockups/cadastro.html` -- referência de layout e lógica já pensada: `perr` (peso), `gaps` (faltas), `ab`/`over` (sobreposição em minutos da semana com volta de 10080), `segs` (pedaços por dia), `semSono`, tabela de Enter. Ele numera dias com 0 = **segunda**; o modelo usa 0 = domingo.
- Ambiente: Node 24.12, Google Chrome em `/usr/bin/google-chrome` (Playwright usa `channel: 'chrome'`, sem baixar navegador).
- Não tocar: `_bmad/`, `.claude/`, arquivos de ticket, registro de decisão.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/cadastro.ts` -- tipos do cadastro e regras puras: `pesoErro`, `dataErro(data, hoje)`, `segmentos`, `conflitos(nova[], existentes)`, `diasSemSono`, `faltas(cadastro, aba?)` com textos de Voice and Tone, rótulo de faixa, horas livres por dia -- uma fonte de regra para tela e servidor.
- [x] `app/shared/cadastro.test.ts` -- casos da matriz: pesos, data hoje/ontem, 08–17 × 16–19, dom 23–07 × seg 06–15, 17:00/17:00, sábado 00:30 coberto pelo sono de sexta, faltas e textos.
- [x] `app/server/cadastro.ts` -- ler cadastro inteiro; gravar edital (upsert por id, exclui ausentes, numa transação), prova, semana (substitui faixas numa transação após checar sobreposição); concluir (checa `faltas`, grava `concluido_em`) -- rotas em `index.ts`: `GET /api/cadastro`, `PUT /api/cadastro/edital|prova|semana` com `modo: "rascunho"|"aba"`, `POST /api/cadastro/concluir`; recusa = 422 com a lista de erros.
- [x] `app/server/cadastro.test.ts` -- API: rascunho aceita peso nulo e recusa 0; aba recusa matéria sem tópico sem gravar nada; ids preservados; desfazer recria com os mesmos ids; sobreposição recusada; concluir incompleto = 422, completo grava e `GET` devolve concluído; dados sobrevivem a fechar e reabrir o banco.
- [x] `app/web/src/` (`main.tsx`, `App.tsx`, `api.ts`, `Edital.tsx`, `Data.tsx`, `Semana.tsx`, `Faltas.tsx`, `Inicio.tsx`, `SeuCadastro.tsx`, `styles.css`) -- telas conforme EXPERIENCE.md: estados abrindo/falha ao abrir/falha ao salvar, passos com bolinhas, teclado de Enter, desfazer, formulário de faixa e grade da semana, tela inicial provisória, abas com "(não salvo)", Descartar, diálogo "Sair sem salvar?" -- a história em si.
- [x] `app/e2e/cadastro.spec.ts`, `app/playwright.config.ts` -- e2e com servidor real e banco temporário cobrindo as linhas "Teste e2e" da Verification da história -- prova ponta a ponta.
- [x] `README.md` -- `npm run test:e2e` e requisito do Chrome.

**Acceptance Criteria:**
- QUANDO o usuário sair de um campo válido no primeiro acesso, o app deve gravar o valor antes de qualquer outra ação depender dele (fechar a aba logo depois não perde o valor).
- QUANDO a edição posterior abrir com uma data salva que já passou, o app deve abrir a tela inicial normalmente e a aba Data da prova deve mostrar a recusa.
- O app deve funcionar inteiro pelo teclado, com foco visível em `{colors.primary}`, e mandar o foco para a lista de faltas ao recusar conclusão ou salvamento.
- `npm test`, `npm run typecheck`, `npm run build` e `npm run test:e2e` devem passar.

## Implementation Notes

- Extras fora da lista: `app/web/src/ctx.ts` (props comuns e busca na árvore), `app/e2e/servidor.ts` (sobe o servidor real com banco temporário por teste).
- Data da prova: o campo de data do Chrome segura o foco entre dia, mês e ano, então a data válida é gravada ao ficar completa (change); a recusa só aparece ao sair do campo, com a lista de faltas aberta ou na edição.
- Matéria nova sem nome nunca vai ao servidor; fica só na tela até ganhar nome.
- Ids de faixa não se mantêm entre gravações (a semana é substituída inteira); o plano só exige ids estáveis no edital.
- Fila de gravação usa `keepalive` e descarrega no `pagehide`: fechar a aba logo após sair do campo não perde o valor (e2e cobre).
- Revisão: Desfazer passou a repor só a subárvore excluída; ids liberados não são reusados enquanto o servidor roda (marca d'água por banco, reinicia em MAX(id)+1 ao reabrir).
- Checagem manual pendente: reiniciar o computador com cadastro completo; o equivalente automático (reabrir o servidor no mesmo arquivo) passa.

## Plan Change Log

## Review Triage Log

**Passada 1 (quick), 2026-12-23** — high 0 · medium 3 · low 1 · false 1 · maybe-false 0. Rotas: 4 patch, 1 rejeitado.

| # | Achado | Veredito | Rota | Evidência / ação |
|---|---|---|---|---|
| 1 | Desfazer repõe o edital inteiro de antes da exclusão e perde edições feitas com a barra aberta (e as apaga do banco no primeiro acesso) | medium | patch | `acionarDesfazer` faz `d.edital = copia(antes)` e `gravar('edital')`; correção: repor só a subárvore excluída na posição |
| 2 | Id do item excluído reaproveitado por item novo; Desfazer sobrescreve o novo | medium | patch | `proximo` = MAX(id)+1 por requisição, sem AUTOINCREMENT; correção: marca d'água por banco, ids liberados não voltam enquanto o servidor roda; teste da sequência real |
| 3 | Na edição, clicar numa falta fecha a lista e o campo fica sem texto de erro | medium | patch | `irFalta` → `ir` limpa `mostrarFaltas` na vista de edição; correção: mesma aba não passa pela limpeza |
| 4 | Matéria sem nome com peso/assuntos excluída sem Desfazer | low | patch | `excluir` só oferece Desfazer com `nome`; correção: oferecer sempre que o item tiver conteúdo |
| 5 | Anel de foco branco no botão Desfazer, não `{colors.primary}` | false | rejeitado | O piso pede foco visível; azul `#1F3FA8` sobre a barra `#17231D` quase não se vê; o branco cumpre o propósito. Levado ao usuário. |

## Design Notes

- **Um formato para os dois modos:** o servidor recebe sempre a seção inteira (`PUT edital` com a árvore, `PUT semana` com todas as faixas). No primeiro acesso a tela manda, ao sair de um campo válido, a seção com o último valor válido de cada campo (`modo: "rascunho"`: peso pode ser nulo, matéria sem tópico passa); na edição, "Salvar" manda a aba (`modo: "aba"`: valida `faltas` da aba). Uma fila serializa os envios para não chegarem fora de ordem.
- **Ids:** item novo vai sem `id`, o servidor devolve a árvore com ids. Desfazer no primeiro acesso reenvia a árvore anterior com os ids antigos (upsert por id insere de novo com o mesmo id).
- **Dias:** a tela mostra Seg…Dom e converte para `dia_semana` 0 = domingo só em `shared/cadastro.ts`.
- **Sem roteador:** `App.tsx` decide a vista por estado (`abrindo | falha | onboarding(passo) | inicio | edicao(aba)`); a escolha inicial vem de `concluido` no `GET`.
- Componentes Edital/Data/Semana são os mesmos no onboarding e nas abas, recebendo valor e `onChange`; não duplicar telas.

## Verification

**Commands:**
- `cd app && npm test` -- expected: testes do servidor, das regras e da API passam
- `cd app && npm run typecheck` -- expected: sem erros
- `cd app && npm run build` -- expected: telas geradas sem erro
- `cd app && npm run test:e2e` -- expected: e2e do cadastro passam no Chrome do sistema

**Manual checks (if no CLI):**
- Reiniciar o computador com cadastro completo e conferir tudo igual na edição (linha "Manual" da história).
