---
title: 'Acrescentar ou trocar um edital já cadastrado'
type: feature
ticket: 2
created: '2026-12-26'
status: built
baseline_revision: 'b4a4b0857d6aa14f58a55c9eff06482ff0170c31'
route: 'full'
route_source: 'auto'
risk: 'high'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/research-acrescentar-ou-trocar-um-edital-ja-cadastrado/research-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred:
  - summary: >-
      O que se digita na edição entre "Salvar edital" e a resposta é substituído pelo que foi salvo.
    evidence: |-
      `salvarAba` troca a seção da tela pela resposta (`trocarSecao`), sem olhar o que mudou durante o pedido. Lido no código, não testado. É anterior a esta história, e a janela é o tempo de resposta do servidor local.
    location: >-
      app/web/src/App.tsx (salvarAba)
    severity: medium
  - summary: >-
      O teste de tempo da segunda leitura (história 8.3) falha com a máquina muito carregada.
    evidence: |-
      Rodando junto com o build e as três partes do e2e (carga perto de 15), "metade do texto leva cerca de metade do tempo" mediu 676 ms e 2401 ms e falhou. Sozinho, passa. A leitura do texto não mudou nesta história.
    location: >-
      app/shared/importar.test.ts:515
    severity: low
---

<intent-contract>

## Intent

**Traces:** E08-REQ-01, E08-REQ-06, E08-REQ-10, E08-REQ-16, E08-REQ-17, E08-REQ-23, E08-REQ-28, E08-REQ-29, E08-REQ-30, E08-REQ-31, E08-REQ-32, E08-REQ-33, E08-REQ-34, E08-REQ-35, E08-REQ-36; INV-11, INV-12

**Problem:** A importação só abre com o edital vazio. Quem já tem edital não consegue colar o resto dele nem trocá-lo pelo novo.

**Approach:** A entrada fica sempre à vista. Com matéria com nome em tela, o usuário escolhe acrescentar ou trocar; o texto é casado por nome com o edital em tela, e a conferência mostra o edital como vai ficar, o que entra e o que sai. Requisitos, textos, condições de cada aviso e verificação são os da história (em `context:`), com as decisões D201, D202, D206, D217 a D221, D224 a D229, D234 e D235; valem ao pé da letra, e a história vence a pesquisa.

## Boundaries & Constraints

**Always:**
- INV-11: a barra "% do edital fechado" fica à vista em toda a importação e não muda até salvar. INV-12: sem raspagem.
- Nenhum registro é apagado, e tudo o que sai está à vista na conferência antes de salvar.
- O item casado leva a mesma `chave`, `id`, nome, `pesoTexto`, `peso` e Base. Casar é por nome dentro do mesmo pai; contar é por `chave`, nunca por nome nem id.
- Sem matéria com nome em tela, a importação é igual à da história 1, menos a ajuda da etapa 1.
- Nos testes, não comparar o banco inteiro nem a versão do esquema: o épico 7 muda os dois.

**Never:**
- Mudar banco, esquema, API, `app/server/` (fora teste novo), `app/web/src/api.ts`, `lembrete.ts`, `app/e2e/app.ts`, `app/shared/importar.ts` (o que aparecer sobre a leitura do texto vai para `deferred`), regras de exclusão ou de ciclo; dependência nova.
- Em `app/e2e/importar.spec.ts`, mudar asserção existente além das cinco que dizem que a entrada some com matéria no edital, e do nome dos dois testes delas.
- Sinônimo ou semelhança de nomes; seguir assunto que mudou de matéria; trazer de volta pelo nome item retirado; dizer quantos registros o item tem; reler cadastro mudado em outra aba (R4 do épico 4).
- Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão); editar `.claude/`, `_bmad/`, a história ou `exemplos-de-edital.md`.

## I/O & Edge-Case Matrix

A tabela "Verification" da história é a matriz completa: cada linha dela precisa de teste no método que ela pede. Partida: a da história. Aqui, as linhas de maior risco:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-28 | Escolha | Abrir; "Trocar", montar, voltar; cancelar e abrir; edital vazio ou só com matéria sem nome | "Acrescentar"; "Trocar"; "Acrescentar"; sem pergunta e com "Encontrei …" | — |
| E08-REQ-29, 31, 32 | Acrescentar | Texto da história | Árvore e resumo da história; ids, nomes, peso e Base iguais | — |
| E08-REQ-30, 32, 36 | Trocar e salvar | O mesmo texto, por `salvarEdital` | O que ficou mantém id e registros; o que saiu com registro fica guardado; todo registro segue no banco | — |
| E08-REQ-33, 06 | Sem subitem | Trocar por `1 Sintaxe. 2 Crase.`; por `1 Crase.` | Sintaxe mantém os tópicos, Crase sem tópico, aviso 9; Crase [Crase], sem aviso 9 | — |
| E08-REQ-31 | Repetidos | Colar o próprio edital, com iguais nos três níveis | Nada entra nem sai; em "Trocar", o repetido logo depois do primeiro | — |
| E08-REQ-30, 35 | Repetida vazia | Dois "Direito Civil"; o texto só tem o que há no primeiro | Sai o segundo, com "(há outra com esse nome na lista)" e sem o aviso 2 | — |
| E08-REQ-34 | Conta | Só ordem, peso ou nome; entrou e foi excluído; item sem nome que ganha nome | "Nada entra nem sai …"; "Nada muda: …"; conta como entrada | — |
| E08-REQ-35 | Avisos | As quatro combinações da história | Exatamente os avisos listados, e nenhum outro | — |
| E08-REQ-16 | Item refeito | Excluir "Atributos", digitar igual, cancelar | Entra 1 e sai 1; pergunta antes de descartar | — |
| E08-REQ-23 | Gravação em voo, primeiro acesso | Resposta entre abrir e usar | Mesmo id da primeira gravação depois de usar e de desfazer | — |
| E08-REQ-23 | Salvamento em voo, edição | "Salvar edital" atrasado e clique na entrada | Abre depois da resposta, uma vez; nada some; ids iguais aos salvos | Falha: abre; ao cancelar, o aviso está lá |
| E08-REQ-17 | Lembrete | Edição sem mudança; texto; lista | Fica nos dois | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`. Conferido no commit b4a4b08.

- `shared/importar.ts` -- só leitura. `lerEdital(texto)` → `materias: { nome, faixaBase, mesmoNome, assuntos: [{ nome, topicos: string[] }] }`, já sem iguais e sem matéria vazia. **Com `mesmoNome`, todos os tópicos da matéria foram criados pela leitura.** `chaveNome(s)` é a única comparação de nomes; dá `''` para nome sem letra nem número.
- `shared/cadastro.ts` -- `plural`, `pesoErro`.
- `web/src/api.ts` -- só leitura. `MateriaT`/`AssuntoT`/`TopicoT`, `copia` (mantém chaves), `novaChave`, `aplicarIds(edital, mapa)`, `deCadastro`, `editalParaEnvio` (não manda item sem nome). Só depende de `shared/` em execução: teste de `server/` pode importá-lo.
- `web/src/itens.ts` -- `conteudo` (só texto; a barra da importação depende de ela ignorar chaves e ids: não mudar), `textoContagem`, `materiasComNome`, `semPeso`, `devolverItem` (mesma chave: excluir e desfazer zera a conta).
- `web/src/Importar.tsx` -- `montar` (cria os itens), `Montagem`, `corrigiu`, `sair`, `voltarAoTexto`, `Fora` (desenho da lista fechada), `lista` ("A, B e C").
- `web/src/App.tsx` -- `abrirImportacao`, `cancelarImportacao`, `usarImportado`, `salvarAba` (troca o edital da tela pelo salvo, com **chaves novas**, quando a resposta chega), `concluirCadastro`, fila do primeiro acesso (põe os ids em `dadosRef` e em `desfazer` pela chave), `useLembrete` (já segura com texto no campo), `avisos` (escondidos com a importação aberta), `modo`.
- `web/src/Edital.tsx` -- `aoColar && !edital.length` e o comentário de `aoColar`.
- `web/src/styles.css` -- seção "Importar o edital"; `.importar label` põe todo rótulo em bloco e negrito; `.note` é o aviso que não bloqueia.
- `server/excluir.test.ts`, `server/importar.test.ts` -- padrões de banco temporário, registro, bloco e ciclo. `server/cadastro.ts` -- só leitura: item com id é atualizado, sem id é novo, ausente é guardado ou apagado.
- `e2e/importar.spec.ts` -- auxiliares (`entrada`, `montar`, `usar`, `clicarComMouse`, `materiaSemNome`) e o teste do lembrete (E08-REQ-17). As cinco asserções: as duas de cada um dos testes "a entrada só aparece com o edital vazio" que esperam `toHaveCount(0)`, e a de "no primeiro acesso, usar sem pesos grava a lista…".

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/juntar.ts` (novo) -- puro: juntar o edital em tela com o texto lido, a diferença entre antes e depois, o texto do resumo, os avisos 1 a 7 e a árvore de "O que sai" -- é onde um erro tira itens com registros de vista, e só `server/` e `shared/` rodam em `npm test`.
- [x] `app/shared/juntar.test.ts` (novo) -- toda linha "Teste automático" da história que não precisa de banco, cada regra da D226 e cada condição de aviso, um caso por condição.
- [x] `app/server/juntar.test.ts` (novo) -- com `lerEdital`, `juntar`, `editalParaEnvio` e `salvarEdital` de verdade: registros, itens guardados, blocos feito e em andamento, dias estudados, item retirado que não volta; e sorteio com semente fixa de editais (com repetidos nos três níveis) e textos: "Acrescentar" não perde id; nos dois modos, nenhum registro muda além de `bloco_id` de bloco apagado com a matéria; nenhum id repetido no pedido; todo item com id que some do pedido está em "O que sai".
- [x] `app/web/src/Importar.tsx` -- escolha, montagem por `juntar`, resumo, avisos, "O que sai", `corrigiu` também pelas chaves, ajuda nova.
- [x] `app/web/src/App.tsx`, `app/web/src/Edital.tsx` -- entrada sempre à vista; espera do salvamento; ids gravados ao usar.
- [x] `app/web/src/styles.css` -- só na seção "Importar o edital".
- [x] `app/e2e/importar.spec.ts` -- as cinco asserções autorizadas e os testes "e2e" da história (o arquivo já é grande: pôr os novos em `app/e2e/juntar.spec.ts`, com auxiliares próprios).

**Acceptance Criteria:**
- E08-REQ-01: O app deve abrir a importação no primeiro clique, sem levar a linha nova vazia recém-deixada.
- E08-REQ-23: ENQUANTO um salvamento da edição estiver em andamento, o app deve esperar a resposta antes de abrir a importação, e só abri-la se o usuário ainda estiver na mesma tela.
- E08-REQ-35: QUANDO a lista "O que sai" sumir e voltar por correções, o app deve mantê-la aberta se o usuário a abriu.
- E08-REQ-35: Em 375 px, com a lista aberta e nomes de 80 caracteres sem espaço, a página não deve rolar para o lado.

## Implementation Notes

- **Provas de "falha sem o conserto"** (cópias descartáveis, uma mudança em cada), todas falharam como esperado:
  - sem a espera em `abrirImportacao`: falham os dois testes de salvamento em voo na edição (com resposta e com falha);
  - sem `aplicarIds` em `usarImportado`: falha o do primeiro acesso, no **id** de "Direito";
  - sem descartar os tópicos de mesmo nome: falham 7 testes de `shared/juntar.test.ts` e o e2e do aviso 9;
  - com `corrigiu` só pelo texto: falha o de excluir e digitar igual (não pergunta).
  - Extra: sem conferir se a tela é a mesma, falha "quem saiu da tela antes da resposta…".
- **Tópico de mesmo nome com assuntos repetidos:** entra um só, no primeiro dos iguais, pela regra do item novo (E08-REQ-31). O protótipo da D226 criava um em cada repetido.
- **Tópico dentro de assunto sem nome** não conta como tópico da matéria ao decidir pelo de mesmo nome (D218).
- **Espera do salvamento:** sair da tela, ou clicar em "Voltar à tela inicial", esquece o pedido de abrir, mesmo que o usuário volte antes da resposta. Clicar de novo na entrada não abre duas vezes.
- **Medido:** 40 matérias com 4.000 assuntos e 8.000 tópicos: cerca de 35 ms para juntar e 12 ms para a diferença.

- **Revisão:** só entraram testes; o código do app não mudou desde 8a246eb. Digitando "Direito" [Atos [Atributos]], são duas gravações; os ids do assunto e do tópico são os da segunda, a primeira que os leva.

## Plan Change Log

## Review Triage Log

### 2026-12-26 — Review pass
- verdicts: 34 findings — high 0, medium 3, low 21, false 10, maybe-false 0
- findings (BH = blind-hunter, EC = edge-case-hunter, VG = verification-gap, IA = intent-alignment):
  - `[low]` `[reject]` BH1 — a espera pelo salvamento não aparece na tela — verdade; o servidor é local, a história não pede sinal, e seria estado e texto novos
  - `[low]` `[reject]` BH2 — a importação pode abrir enquanto se digita na mesma aba — só no tempo da resposta local; o que se digita ali já é trocado pelo salvo (item adiado 1), e o conserto pede exceção em `editar`
  - `[low]` `[reject]` BH3 — a espera cobre também data e semana — verdade, sem dano: esperar todos é mais simples que distinguir
  - `[false]` `[reject]` BH4 — faltas e falha reaparecem depois de usar — é o que a D219 manda ("ao usar, a lista de faltas e a falha voltam e se atualizam como hoje")
  - `[low]` `[reject]` BH5 — o que entra só aparece em números — a história e a D234 só pedem os nomes do que sai; seria tela nova
  - `[low]` `[reject]` BH6 — nada liga "ficaram de fora" ao que sai em "Trocar" — as saídas e as partes de fora estão à vista; os textos dos avisos são fechados pela história
  - `[false]` `[reject]` BH7 — digitar o peso apaga o "Desfazer" no primeiro acesso — é a D210
  - `[false]` `[reject]` BH8 — a barra conta o edital inteiro — é o texto da história ("conta o edital como ficou")
  - `[low]` `[reject]` BH9 — a primeira das iguais fica, mesmo vazia, e "Salvar edital" a recusa — real, mas é a letra do E08-REQ-30 e da D226; não tira nada de vista, e a recusa diz a matéria. Fica em riscos
  - `[false]` `[reject]` BH10 — o tópico de mesmo nome fica ao acrescentar subitem — E08-REQ-29: em "Acrescentar", nada sai
  - `[false]` `[reject]` BH11 — excluir e reimportar cria item novo sem aviso — E08-REQ-31, "Já retirado", e a verificação pedem isso
  - `[false]` `[reject]` BH12 — usar descarta o "Desfazer" de uma exclusão anterior — é a D219
  - `[false]` `[reject]` BH13 — aviso 1 longo com muitas matérias — a D217 manda todos os nomes, sem cortar
  - `[low]` `[reject]` BH14 — testes de ausência com espera curta e textos repetidos — cada um foi visto falhar sem o conserto; o texto literal nos dois lugares é de propósito, é ele que a história fixa
  - `[low]` `[reject]` BH15 — tipos da tela repetidos em `shared/` — `api.ts` não pode mudar aqui; campo obrigatório novo quebra o typecheck
  - `[low]` `[reject]` EC1 — primeira das iguais vazia — mesmo caso do BH9
  - `[low]` `[reject]` EC2 — edição durante a espera; linha vazia com foco pode entrar se o salvamento falhar — mesmo caso do BH2
  - `[low]` `[reject]` EC3 — sem sinal de espera, nem limite de tempo — mesmo caso do BH1
  - `[false]` `[reject]` EC4 — a importação abre depois de recusa e a esconde — a história manda abrir também na falha, e a D219 devolve os avisos ao cancelar; com o cadastro já concluído, vale o aviso do E08-REQ-22
  - `[medium]` `[patch]` VG1 — ids que chegam com a importação aberta só testados na matéria — teste estendido aos três níveis; falha se `idsPorChave` pular assunto ou tópico
  - `[medium]` `[patch]` VG2 — resposta entre "Usar este edital" e "Desfazer" sem teste — teste novo; sem `aplicarIds(n.antes, …)`, "Direito" volta com outro id
  - `[low]` `[patch]` VG3 — "Voltar à tela inicial" com o salvamento à espera sem teste — teste novo; falha sem a linha
  - `[medium]` `[patch]` IA1 — "mesmo acerto" depois de salvar sem teste — teste novo com `lerEntregas`, trocando sem uma matéria e sem um tópico com registros
  - `[low]` `[patch]` IA2 — efeito do aviso 5 não seguido até o acerto — coberto pelo mesmo teste
  - `[low]` `[reject]` IA3 — dias estudados conferidos no servidor, e não na tela — a história pede teste automático e e2e, e a API é a fonte da tela
  - `[low]` `[reject]` IA4 — recusa do servidor com a importação à espera sem teste — a espera termina no mesmo `finally` para resposta, recusa e falha
  - `[low]` `[reject]` IA5 — montar, usar e salvar rodam depois de reabrir a importação — mesma tela e mesmos ids; a que abriu da espera é conferida antes
  - `[false]` `[reject]` IA6 — só peso, só nome e excluir a nova testados sem tela — é o método que a história pede
  - `[false]` `[reject]` IA7 — repetidos e "C#" sem e2e — é o método que a história pede
  - `[low]` `[reject]` IA8 — matéria repetida que sai com e2e só no primeiro acesso — os avisos da edição para o caso têm teste unitário
  - `[low]` `[reject]` IA9 — registros dos testes postos por SQL — padrão dos testes do épico 4
  - `[low]` `[reject]` IA10 — a espera cobre outras abas e a conclusão — mesmo caso do BH3; a conclusão tiraria o usuário da importação, e tem teste
  - `[low]` `[reject]` IA11 — sair da tela esquece o pedido de abrir — evita abrir a importação sobre outra tela; tem teste
  - `[low]` `[reject]` IA12 — sem sinal de que o clique foi recebido — mesmo caso do BH1

## Design Notes

**Juntar.** Trabalhar com grupos de iguais: `chaveNome` → todos os itens iguais, na ordem da tela; chave vazia não entra no índice (nem casa, nem é repetido). Um grupo de matérias junta os assuntos de todas; um grupo de assuntos junta os tópicos de todos, dentro dessas matérias. Item lido sem grupo entra no fim da lista da primeira do grupo pai (em "Trocar", na posição do texto).
- Antes de juntar, esvaziar os tópicos das matérias com `mesmoNome`. Depois de juntar e, em "Trocar", de tirar o que sai: se nenhuma das matérias iguais tem tópico com nome, cada assunto vindo do texto ganha o tópico de mesmo nome. Só aí vale o aviso "Onde o edital não subdivide …".
- "Trocar": por pai, a ordem do texto; os iguais em seguida; os sem nome no fim, com tudo o que têm dentro. Assunto lido sem subitem mantém os tópicos em todos os iguais (e liga o aviso 9 se algum tem nome diferente do assunto). Matéria repetida, que não é a primeira, e que fica sem assunto, sai. A que ainda tem assunto sem nome fica (D225).
- "Acrescentar" não tira nem move nada.
- Não modificar `antes`. Receber `novaChave` por parâmetro; declarar tipos estruturais compatíveis com `MateriaT`.
- `/tmp/claude-1000/s/560539133802/scratchpad/d225/juntar.mjs` é protótipo descartável das D225 e D226: serve para conferir resultados, não para copiar.

**Diferença.** Só conta item com nome dentro de pais com nome, por `chave`. "Igual" compara, na ordem e em todos os itens (também os sem nome), chave, nome, peso escrito sem espaços nas pontas e Base. O verbo fica no singular só se o total é 1. Calcular com `useMemo`: a tela redesenha a cada tecla.

**Tela.** O "antes" é uma cópia tirada ao abrir; ids que chegam depois não a mudam, e no primeiro acesso nenhum aviso depende de id. Ordem: resumo; avisos 1 a 7; "O que sai"; avisos fixos (Base, mesmo nome, 9); conferência. A escolha é `fieldset` com `legend` e rádios, com o texto de cada opção ligado por `aria-describedby`, entre o campo e "Montar a lista". O estado aberto/fechado de "O que sai" fica em `Importar`, e "Montar a lista" o fecha.

**Corridas.**
- Edição: guardar as operações em andamento de `salvarAba` numa referência (duas podem se sobrepor) e esperar todas. Sem nada em andamento, abrir na hora, no mesmo clique. Depois da espera, abrir só se a tela é a mesma do clique; concluir ali a retirada da linha vazia. Contar também `concluirCadastro`: com o edital já preenchido, dá para voltar ao passo 1 com a conclusão em voo, e a resposta tiraria o usuário da importação.
- Primeiro acesso: a importação abre na hora. Em `usarImportado`, copiar pela chave os ids de `dadosRef.current.edital` para a lista, antes de trocar o edital. Resposta que chega depois de usar já é tratada pela fila.

**Provas.** Quatro testes precisam falhar sem o conserto, e isso deve ser conferido tirando o conserto numa cópia descartável (ou desfazendo e refazendo a linha): salvamento em voo na edição; gravação em voo no primeiro acesso, conferindo o **id** ("uma só de cada" passa com o defeito); tópicos de mesmo nome descartados antes de juntar; cancelar depois de excluir e digitar igual. Registrar o resultado em Implementation Notes.

## Verification

Em `app/`. Nunca duas suítes completas de e2e ao mesmo tempo. Rode juntos os comandos lentos independentes; encerre só os processos que iniciou. `git stash` só com etiqueta própria. Quem programa roda só `e2e/juntar.spec.ts`, `e2e/importar.spec.ts` e `e2e/cadastro.spec.ts`; a suíte completa é de quem coordena.

**Commands:**
- `npm test` -- expected: tudo passa
- `npm run typecheck` -- expected: sem erro
- `npx vite build` e depois, ao mesmo tempo, `npx playwright test --shard=N/3 --output=<pasta própria>` para N de 1 a 3 -- expected: tudo passa
- `git diff --stat b4a4b08 -- app/server ':!app/server/juntar.test.ts' app/web/src/api.ts app/web/src/lembrete.ts app/e2e/app.ts app/shared/importar.ts` -- expected: vazio

## Auto Run Result

Status: built

**Resumo:** "Colar o texto do edital" fica sempre à vista. Com matéria com nome em tela, o usuário escolhe "Acrescentar" ou "Trocar". A conferência mostra o edital como vai ficar, conta o que entra e o que sai, lista os nomes do que sai e diz o efeito em registros e blocos. O item casado mantém id, nome, peso, Base e registros.

**Arquivos:**
- `app/shared/juntar.ts` (novo) — junta por nome, conta por chave, textos do resumo e dos avisos, "O que sai"
- `app/shared/juntar.test.ts`, `app/server/juntar.test.ts` (novos) — regras, e registros, blocos, acerto e sorteio com `salvarEdital`
- `app/web/src/Importar.tsx` — escolha, resumo, avisos, "O que sai", correção pelas chaves
- `app/web/src/App.tsx`, `Edital.tsx`, `styles.css` — entrada, espera do salvamento, ids gravados ao usar, estilo
- `app/e2e/juntar.spec.ts` (novo); `app/e2e/importar.spec.ts` — só as cinco asserções e os dois nomes autorizados

**Revisão:** 34 achados, nenhum `high`. Corrigidos 5 (3 médios, 2 baixos), todos falta de teste; nenhum mostrou defeito no código. Recusados 29, com o motivo no registro acima. Adiados: 2 itens em `deferred`, achados fora das lentes.

**Nova revisão recomendada: não.** Foram 3 médios corrigidos, mas só com testes novos, que passaram sem mudar o código do app: não há risco não verificado a nomear.

**Verificação:**
- `npm test`: 687 de 687, com a máquina livre. Numa rodada anterior, junto com o e2e (carga 15), falhou só o teste de tempo da 8.3 (item adiado 2). `npm run typecheck`: sem erro.
- e2e completo, um build e três partes, sobre o código final: 279 de 279 (148, 74 e 57).
- Provas de "falha sem o conserto" das quatro corridas e regras pedidas, e dos três e2e da revisão: em Implementation Notes e no registro acima. O teste do acerto não teve prova de falha.
- Arquivos que não podiam mudar (servidor, `api.ts`, `lembrete.ts`, `e2e/app.ts`, `importar.ts`): `git diff --stat b4a4b08` vazio.

**Riscos que ficam:**
- Com matérias iguais, se o texto só traz o que há na segunda, a primeira fica vazia (E08-REQ-30 e D226), e "Salvar edital" a recusa até o usuário excluí-la.
- Com duas matérias iguais sem nenhum tópico, o de mesmo nome entra só na primeira (E08-REQ-31); a segunda continua "sem tópico".
- Sem teste em Firefox nem com leitor de tela.
