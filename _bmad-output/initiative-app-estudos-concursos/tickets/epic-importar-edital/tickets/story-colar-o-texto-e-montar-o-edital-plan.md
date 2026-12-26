---
title: 'Colar o texto e montar o edital'
type: feature
ticket: 1
created: '2026-12-25'
status: built
baseline_revision: '2c01a7cdc8e37baeebea9cac535836627b4cbf27'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-colar-o-texto-e-montar-o-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/research-colar-o-texto-e-montar-o-edital/research-colar-o-texto-e-montar-o-edital.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred:
  - summary: >-
      Na conferência e na tela do edital, o clique num botão logo depois de deixar um item novo sem nome pode se perder.
    evidence: |-
      Ao sair do nome vazio, `sair` tira o item na hora, com o botão do mouse ainda apertado, e o rodapé sobe. É o defeito antigo do clique perdido, mas o E08-REQ-25 e a D211 só falam do peso inválido.
    location: >-
      app/web/src/Edital.tsx (sair)
    severity: medium
  - summary: >-
      Decidir se a limpeza da D205 deve proteger conteúdo que parece número de página ou cabeçalho.
    evidence: |-
      Rodado na revisão: número de item sozinho na linha ("1" / "Redes" / "1.1" / "LAN") sai como número de página e desmonta a sequência; "modalidades," / "fases e edital" / "12" perde a segunda linha; um título de matéria repetido, sempre ao lado de número de página, some. Nada disso aparece em "Fora". O código segue a D205, parte 1, e a D216 ao pé da letra; mudar pede decisão.
    location: >-
      app/shared/importar.ts (limpar)
    severity: medium
  - summary: >-
      Decidir se palavras comuns de até 3 letras no nome da matéria também mudam de caixa.
    evidence: |-
      Pela D214, "GEOGRAFIA DE SÃO PAULO" vira "Geografia de SÃO Paulo", porque só LEI e USO são exceções.
    location: >-
      app/shared/importar.ts (nomeMateria)
    severity: low
  - summary: >-
      Fechar a página logo depois de "Usar este edital" pode perder um edital grande que ainda está sendo gravado.
    evidence: |-
      `enviar` só usa keepalive até 60.000 caracteres e `Fila.descarregar` não reenvia o que está em voo. É o desenho antigo da gravação; a importação torna comum um corpo desse tamanho. Para confirmar: fechar a aba com um PUT de mais de 60.000 caracteres em voo e ler o banco.
    location: >-
      app/web/src/api.ts (enviar, Fila)
    severity: medium (unverified)
  - summary: >-
      Decidir se o cabeçalho de página com duas ou mais linhas deve sair inteiro.
    evidence: |-
      "PREFEITURA DE PAULÍNIA" / "EDITAL Nº 1" / "11", repetido: só a linha vizinha do número sai, e "Prefeitura de Paulínia" vira matéria e leva o conteúdo seguinte. A D222 diz "vizinho de número de página". Aparece na lista, e o usuário pode corrigir.
    location: >-
      app/shared/importar.ts (limpar)
    severity: medium
  - summary: >-
      Decidir se "MÓDULO I – LÍNGUA PORTUGUESA", "BLOCO 1 – …" e "ANEXO I – …" trazem o nome da matéria depois do traço.
    evidence: |-
      Rodado: um texto só com títulos assim é recusado. A D205, parte 3, manda tratar toda linha que começa por módulo, bloco ou anexo como título de seção.
    location: >-
      app/shared/importar.ts (lerTitulo)
    severity: medium
  - summary: >-
      Decidir se "1. Língua Portuguesa: Crase.", numerada e em minúsculas, é matéria.
    evidence: |-
      Um texto em que todas as matérias vêm assim é recusado. A D205, parte 2, só manda ignorar o número no começo ao definir maiúsculas; com romano ("I - Língua Portuguesa: …"), é aceita.
    location: >-
      app/shared/importar.ts (lerTitulo)
    severity: medium
  - summary: >-
      Decidir se a linha nova sem nome fica enquanto o usuário preenche o peso ou marca Base dela.
    evidence: |-
      Ao clicar no peso ou em Base da própria linha antes de dar o nome, ela some depois do clique. Já era assim antes desta história. A D224 só poupa o item cujo campo do nome está com o foco.
    location: >-
      app/web/src/itens.ts (tirarVazio)
    severity: medium
---

<intent-contract>

## Intent

**Traces:** E08-REQ-01, E08-REQ-02, E08-REQ-03, E08-REQ-04, E08-REQ-05, E08-REQ-06, E08-REQ-07, E08-REQ-08, E08-REQ-09, E08-REQ-10, E08-REQ-11, E08-REQ-12, E08-REQ-13, E08-REQ-14, E08-REQ-15, E08-REQ-16, E08-REQ-17, E08-REQ-18, E08-REQ-19, E08-REQ-20, E08-REQ-21, E08-REQ-22, E08-REQ-23, E08-REQ-24, E08-REQ-25, E08-REQ-26, E08-REQ-27; INV-11, INV-12

**Problem:** Hoje o edital só entra digitado item por item, e um edital real tem centenas de itens.

**Approach:** Com o edital vazio, no primeiro acesso e na edição, o usuário cola o conteúdo programático. Uma função pura monta a lista, o usuário a confere e corrige numa cópia em memória e a usa. Requisitos detalhados, textos, focos e verificação são os da história (em `context:`), com as decisões D202 a D219 e D222 a D224; valem ao pé da letra.

## Boundaries & Constraints

**Always:**
- INV-11: a barra "% do edital fechado" fica à vista com a importação aberta. INV-12: sem raspagem.
- Se a D205 e `exemplos-de-edital.md` divergirem, valem os exemplos. O "Fora" segue a D216, com o cabeçalho uma vez (D222), e não o protótipo.
- O texto colado nunca vai ao servidor nem ao banco. Até usar (edição: até "Salvar edital"), a importação não faz pedido nenhum.
- Ler 300.000 caracteres sem custo quadrático, inclusive no pior caso de título partido e no de números sozinhos na linha.
- Item novo sem nome só sai da lista depois do clique; usar, salvar ou deixar a lista conclui antes a retirada (D224).

**Never:**
- Mudar banco, API, `server/` (fora teste novo), `web/src/lembrete.ts`, `e2e/app.ts`, regras de exclusão ou de ciclo; dependência nova; Web Worker.
- Importar com alguma matéria no edital, acrescentar ou trocar: é da 8.2. Itens adiados R4 (épico 4) e R9 (épico 5) continuam adiados.
- Afrouxar ou apagar teste existente; editar `exemplos-de-edital.md`, outros épicos, `.claude/` ou `_bmad/`.
- Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-01 | Entrada | Edital vazio; com matéria; única excluída, nos dois modos | Botão à vista; sem botão; botão de volta | — |
| E08-REQ-02, 03, 06, 07, 08, 09 | Contrato | 5 trechos e 52 casos | Árvore, Base, contagens e "Fora" iguais; sem "Fora" escrito, vazio | — |
| E08-REQ-04 | Pedidos | Roteiro da D215, nos dois modos | Só `GET /api/edital-fechado` até usar/salvar; depois o `PUT` sem o texto colado; nada para outra origem | Reprova qualquer outro pedido ou WebSocket |
| E08-REQ-05 | Recusas | Vazio; só espaços; sem matéria; 300.001; 300.000 válido | Três recusas com o texto intacto; o último monta | `alert` ligado ao campo, foco nele |
| E08-REQ-10, 12, 13 | Caesb | Montar | 3 matérias, 15 assuntos, 33 tópicos; aviso de Base; 4 linhas de fora; "Falta o peso de 3 matérias. …" | — |
| E08-REQ-10 | Correções | Renomear, excluir, desfazer, adicionar tópico; desmarcar Base e renomear; item sem nome | Resumo acompanha; avisos fixos; sem nome não conta | — |
| E08-REQ-11, 15 | Cancelar e recarregar | Com correções, nos dois modos | Cadastro na API igual ao de antes; texto fica no campo ao cancelar | — |
| E08-REQ-14 | Enter no peso | 3 matérias, a 2ª com peso | 1º → 3º; 3º → "Adicionar assunto" | — |
| E08-REQ-16 | Sair | Sem correção; só um peso mudado | Direto; diálogo, "Continuar conferindo" mantém | — |
| E08-REQ-17 | Lembrete | Texto; lista; fechada e nada mudado | Fica; fica; vai à tela inicial | — |
| E08-REQ-18, 13 | Usar, primeiro acesso | Sem pesos; reabrir | Lista gravada; foco no primeiro peso; campo limpo | — |
| E08-REQ-19 | Usar, edição | Usar; salvar sem e com pesos | "(não salvo)", banco igual; faltas; salvo e ciclo refeito | — |
| E08-REQ-20 | Lista vazia | Sem matérias; só uma, com peso e sem nome | Aviso, foco em "Adicionar matéria", cadastro igual | — |
| E08-REQ-21 | Falha | Servidor parado ao usar; volta e "Tentar de novo" | Lista no passo 1 com o aviso; depois gravada | Aviso existente |
| E08-REQ-22 | Outra aba | Cadastro concluído antes de usar | Aviso existente; banco igual | — |
| E08-REQ-23 | Desfazer | Usar e desfazer; usar e digitar peso | Edital vazio, também no banco no primeiro acesso; barra some, peso fica | — |
| E08-REQ-15, 23 | Exclusão anterior | Excluir a única, abrir, cancelar, desfazer; repetir, usar, desfazer | Barra escondida, volta e funciona; ao usar, só a da importação; vazio, foco em "Adicionar matéria" | — |
| E08-REQ-24 | Ciclo | Digitado × importado, em dois bancos | Blocos iguais | — |
| E08-REQ-25 | Clique | "0" no peso e um clique de mouse nos três botões | Faltas; lista usada; passo 2 | — |
| E08-REQ-25 | Item sem nome, conferência | 800 px, matéria nova sem nome, um clique de mouse em "Usar este edital", "Adicionar matéria", "×" dela e "Cancelar" | Tabela da D224: usada sem o item e com a barra; uma linha nova só, com foco; sai sem "Desfazer"; sai direto, sem diálogo | — |
| E08-REQ-25 | Item sem nome, tela do edital | Idem em "Salvar edital", "Continuar para data da prova" e "Adicionar assunto" | Ação no primeiro clique, sem o item; o assunto entra na matéria sem nome, com foco | — |
| E08-REQ-25 | Ganhou nome; Tab | Nome antes de o botão subir; sair do vazio com Tab | Continua na lista; some na hora | — |
| E08-REQ-26 | 375 px | Endereço de 80 caracteres | Página da largura da janela nas duas etapas, no edital e em "Meu ciclo" | — |
| E08-REQ-27 | Foco e papéis | Tabela de foco da história | Cada destino; `status`; `alert`; edição sem "Seu cadastro" e link | — |
| INV-11 | Barra | Duas etapas | À vista | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `web/src/App.tsx` -- `editar` (:121), `focar` e o efeito de foco (:134), fila (:163), `tocar` (:234), `ir`, `excluir` (:291), `acionarDesfazer` (:330), `useLembrete` (:576), `avisos` (:658), corpo e rodapé. Gravação e avisos do primeiro acesso dependem de `modo.current === 'onboarding'`: **não criar `Vista` nova**; usar estado `importando` e guardar aqui o texto do campo.
- `web/src/Edital.tsx` -- tela reusada na conferência; `h1` e parágrafo de abertura precisam sair nela. `sair` chama `editar` mesmo sem mudança. Enter no peso (:195).
- `web/src/ctx.ts` -- `Ctx`, `achar`, `contarTopicos`. `web/src/api.ts` -- `MateriaT` (manter `pesoTexto` e `peso`), `editalParaEnvio`, `aplicarIds`, `novaChave`, `copia`, `assinatura` (inclui ids). Reusar sem mudar.
- `web/src/SeuCadastro.tsx` -- padrão de `<dialog>`; precisa de `id` no botão de salvar.
- `web/src/styles.css` -- regras novas só antes de `/* Seu cadastro, tela inicial */`; nada no fim nem perto de `.proximo`.
- `shared/cadastro.ts` -- `pesoErro`, `plural`, `faltas`. Só leitura.
- `e2e/app.ts`, `e2e/lembrete.spec.ts` (:405, notificação), `e2e/proximo.spec.ts` (:116, relógio), `e2e/cadastro.spec.ts` (:470 falha, :711 outra aba) -- exemplos; não editar.
- `/tmp/claude-1000/s/560539133802/scratchpad/p81/fix4.mjs` -- protótipo com as regras de árvore corretas. Referência descartável: não importar nem copiar o formato; diverge da D216.
- `_bmad-output/initiative-app-estudos-concursos/deferred-work.md` -- só acrescentar `resolved:` nos dois itens da D211 (:10 e :21).

## Tasks & Acceptance

**Execution (acompanhamento, D222 a D224):**
- [x] `app/shared/importar.ts` -- D222 (conta em linhas separadas, cabeçalho mais estreito, cabeçalho uma vez em "Fora") e D223 (palavras curtas, letra de ordem no nome e no fim da linha) -- regras completas nas decisões.
- [x] `app/shared/importar.test.ts` -- 52 casos; "Tribunal X" e o teste sorteado como dizem as Notes da história; casos próprios dos limites da D222 e da D223; 300.000 caracteres só de números sozinhos na linha, com e sem item entre eles.
- [x] `app/web/src/tocados.ts`, `Edital.tsx`, `Importar.tsx`, `App.tsx` -- D224, um mecanismo só para a marca de tocado e para a retirada.
- [x] `app/e2e/importar.spec.ts` -- os testes da D224, com mouse, um clique e sem Tab; e que nenhuma ação lê a lista com o item vazio ainda nela.

**Execution (primeira construção):**
- [x] `app/shared/importar.ts` (novo) -- `lerEdital(texto)` → `{ materias: [{ nome, faixaBase, mesmoNome, assuntos: [{ nome, topicos }] }], fora: string[] }`, mais `chaveNome` (comparação da D202) e o limite exportados -- pura, em partes legíveis (limpeza, títulos, itens, montagem).
- [x] `app/shared/importar.test.ts` (novo) -- contrato lendo o `.md` original, afirmando 5 trechos e 34 casos, contagens e "Fora"; casos próprios da D205, D214 e D216 que os exemplos não cobrem; tempo com 300.000 caracteres (muitos assuntos numa matéria; muitos ";"; título partido em milhares de linhas), com limite folgado.
- [x] `app/server/importar.test.ts` (novo) -- E08-REQ-24.
- [x] `app/web/src/Importar.tsx` (novo) -- as duas etapas, com `Ctx` local em que `gravar` não faz nada.
- [x] `app/web/src/edital.ts` ou lugar equivalente -- funções puras tiradas de `App.tsx` para excluir e devolver item, usadas pelos dois.
- [x] `app/web/src/App.tsx`, `Edital.tsx`, `SeuCadastro.tsx`, `MeuCiclo.tsx` (só se preciso), `styles.css` -- entrada, uso, barra da importação, lembrete, Enter no peso, clique perdido, palavra longa.
- [x] `app/e2e/importar.spec.ts` (novo) -- toda linha "Teste e2e" da história, com auxiliares próprios.
- [x] `deferred-work.md` -- dois `resolved:`.

**Acceptance Criteria:**
- E08-REQ-12: O app deve mostrar em "Fora" cada linha da qual nada foi para a lista, inteira, uma por linha do texto, na ordem dele.
- E08-REQ-05: QUANDO o texto tiver 300.000 caracteres, o app deve montar a lista sem travar, também no pior caso de título partido.
- E08-REQ-25: QUANDO o usuário sair do peso com Tab, o app deve mostrar o motivo na hora, como hoje.
- E08-REQ-04: Com a rede desligada, o app deve colar, montar, corrigir e usar o edital.

## Implementation Notes

- A primeira execução parou por lacuna na ordem das partes de fora; a D216 a fechou, e as D217 a D219 fecharam outras.
- Tempo de `lerEdital` com 300.000 caracteres, na máquina carregada (carga perto de 20): 0,8 s com muitos assuntos numa matéria, 0,6 a 0,7 s com título partido em todas as linhas, 2,9 s no pior caso medido (marcadores). Editais reais inteiros: até 1,5 s.
- As funções puras do edital ficaram em `web/src/itens.ts`; o clique perdido, em `web/src/tocados.ts`, usado pelo `App` e pela importação; a barra "Desfazer", em `web/src/BarraDesfazer.tsx`.
- Matéria com peso e sem nome (E08-REQ-20) não se alcança com mouse e teclado: sair do nome vazio já descarta a linha nova. O teste põe o peso sem tirar o foco do nome.
- Depois da revisão, com a máquina mais livre (carga perto de 4), 19 textos de 300.000 caracteres levaram de 1 a 372 ms: 321 ms com marcadores, 137 ms com título partido em cada linha terminada em "E", 372 ms com 17 mil matérias. Com a metade do tamanho, cerca de metade do tempo.
- Título em maiúsculas com dois-pontos: se a linha seguinte começa em 1, o resto do título termina na própria linha; sem isso, o "1" colava nele (edital do CPNU).
- Acompanhamento, com a máquina livre (carga entre 2 e 4): os mesmos 19 textos de 300.000 caracteres, antes e depois das D222 a D224: só "1" por linha, 64 e 152 ms; só "1." por linha, 448 e 526 ms; 1 a 999 por linha, 25 e 65 ms; 1 a 99 com item entre eles, 230 e 287 ms; marcadores, 397 e 406 ms; 17 mil matérias, 589 e 598 ms (o pior). Com metade do tamanho, cerca de metade do tempo em todos. A piora da cópia de referência (3 s) não existe aqui: cada linha é olhada uma vez.
- Nos 12 editais inteiros da pesquisa, em duas extrações cada, comparados com o código anterior: nenhuma matéria do conteúdo programático mudou de nome ou sumiu. A comparação mostrou um erro da própria correção da revisão ("PARTE 1 – ESTRUTURA TEXTUAL" virava a matéria "Parte"), corrigido e com teste.
- Prova dos testes da D224, em duas cópias descartáveis: com a retirada na hora (como antes), os 15 testes falham; sem concluir as retiradas antes da ação, falham os de "Usar este edital", "Voltar ao texto"/"Cancelar" e "Salvar edital".
- No toque, o foco só muda no `mousedown`, depois do `pointerup`: o toque se perdia nos botões. `useTocados` passou a ouvir também `mousedown` e `mouseup`; o teste com toque falha sem isso.
- Fechar a página logo depois de "Usar este edital" (item adiado 4): descartado. No Chrome, com o servidor local de verdade e um edital de 349 KB (o maior real tem 0,4 MB), fechar a aba, recarregar ou sair da página, na mesma tarefa do clique ou até 100 ms depois, e também com o servidor parado por 2 s, não perdeu nenhuma gravação. O teste sabe ver a perda: com a rede limitada a 200 KB/s, perdeu 4 de 4. O app só atende no próprio computador, onde o corpo já foi entregue ao sistema antes de a página sair. O mecanismo é o mesmo do edital digitado.
- Nota deixada na 8.2: testar o clique na notificação com a importação aberta sobre um edital sem mudança.

## Plan Change Log

- 2026-12-25, acompanhamento: as D222, D223 e D224 responderam aos itens adiados 1 a 3 e autorizaram atualizar o `<intent-contract>`. Entraram as tarefas do acompanhamento. Antes da correção, 13 casos novos (35, 40 a 49, 51 e 52), o trecho 2 e o caso 25 reprovavam no código da primeira construção. KEEP: "Fora" por posição da linha, leitura linear, `Vista` sem tipo novo, barra da importação comparada sem ids.

## Review Triage Log

### 2026-12-25 — Review pass
- verdicts: 42 findings — high 0, medium 9, low 27, false 4, maybe-false 2
- findings (BH = blind-hunter, EC = edge-case-hunter, VG = verification-gap, IA = intent-alignment):
  - `[medium]` `[defer]` BH1 — clique perdido ao deixar item novo sem nome — real e anterior à mudança (`Edital.tsx`, `sair`); a história e a D211 só tratam do peso inválido
  - `[low]` `[patch]` BH2 — `apertado` preso sem `pointerup` — real com o menu do botão direito; solto também na primeira tecla, com teste
  - `[low]` `[patch]` BH3 — marcadores fora dos testes de tempo — dois textos de 300.000 caracteres acrescentados
  - `[low]` `[reject]` BH4 — teste de tempo não mede a razão entre tamanhos — comparar tempos falharia em máquina carregada; medi à parte 19 textos em 150 mil e 300 mil, e todos cresceram de forma linear
  - `[low]` `[patch]` BH5 — teste aleatório aceita qualquer palavra — passa a exigir palavras inteiras de 4 letras ou mais, só contra os nomes
  - `[low]` `[reject]` BH6 — tela parada ao montar — menos de 1 s nos casos comuns e até 2,9 s só no pior caso artificial com a máquina carregada; um estado de espera é tela nova que a história não pede
  - `[maybe-false]` `[defer]` BH7 — fechar a página com o PUT grande em voo — falta fechar a aba com o pedido em voo e ler o banco; se for real, média
  - `[low]` `[reject]` BH8 — lista pode passar de 2 MB — só com dezenas de milhares de itens de poucas letras; o maior edital real ocupa 0,4 MB (D209), a falha é avisada e o servidor não pode mudar aqui
  - `[medium]` `[defer]` BH9 — conteúdo repetido ao lado de número sai como cabeçalho — real; é a D205, parte 1, ao pé da letra
  - `[low]` `[defer]` BH10 — "Geografia de SÃO Paulo" — real; é a D214 ao pé da letra, e mudar pede decisão
  - `[low]` `[reject]` BH11 — tópicos de assunto sem nome somem — só com nome feito de pontuação ("-: a; b"); caso raro que pediria outro caminho na montagem
  - `[low]` `[reject]` BH12 — barra de exclusão conta itens sem nome — só com assunto sem nome que tem tópico; a mensagem é regra anterior, que a história manda não mudar
  - `[low]` `[patch]` BH13 — "Meu ciclo" sem teste de matéria longa — teste acrescentado; o CSS já cobria
  - `[false]` `[reject]` BH14 — plano aponta arquivo temporário — é só o plano, sem defeito no código
  - `[false]` `[reject]` BH15 — metadados da revisão adiantados — é só o plano; preenchidos nesta etapa
  - `[low]` `[reject]` EC1 — lista acima de 2 MiB — a medida de 2.181.467 bytes é de itens de poucas letras; mesmo motivo do BH8
  - `[medium]` `[defer]` EC2 — número de item sozinho na linha sai como página — confirmado rodando; D205, parte 1
  - `[medium]` `[defer]` EC3 — linha de conteúdo com "edital" ao lado de número de página some — confirmado rodando; D205, parte 1
  - `[medium]` `[defer]` EC4 — título de matéria repetido ao lado de número de página some — confirmado rodando; D205, parte 1
  - `[medium]` `[patch]` EC5 — numeração romana no título — confirmado, e pior que o relatado: "I – CONHECIMENTOS GERAIS" engolia o edital inteiro numa matéria; o romano com separador passa a ser ignorado no título, com testes
  - `[low]` `[patch]` EC6 — `apertado` preso — mesmo defeito do BH2
  - `[maybe-false]` `[defer]` EC7 — fechar a página com PUT grande — mesmo item do BH7
  - `[medium]` `[defer]` EC8 — "Fora" não mostra o que a limpeza tirou por engano — mesma causa do EC2 ao EC4
  - `[medium]` `[patch]` VG1 — testes do clique em "Usar este edital" e "Salvar edital" não veem o defeito — janela de até 900 px e prova de que o botão se move
  - `[low]` `[patch]` VG2 — Enter com peso inválido acima sem teste — passo acrescentado
  - `[low]` `[patch]` VG3 — barra da conferência ao voltar ao texto sem teste — passo acrescentado
  - `[low]` `[patch]` VG4 — `pointercancel` sem teste — teste acrescentado junto do BH2
  - `[low]` `[patch]` VG5 — marcadores fora dos testes de tempo — mesmo item do BH3
  - `[low]` `[reject]` VG6 — condição do lembrete sem efeito observável nesta história — verdade: a edição já tem matérias excluídas e não salvas; anotado na 8.2, onde ela passa a valer
  - `[low]` `[reject]` VG7 — a barra já tinha sumido antes de salvar no teste do E08-REQ-19 — a limpeza ao salvar é coberta em `cadastro.spec.ts:573`
  - `[medium]` `[patch]` IA1 — linha toda em maiúsculas com dois-pontos virava título vazio — confirmado: "INFORMÁTICA: REDES" / "REDAÇÃO: COESÃO" era recusado, contra a D205, parte 2(b); regra removida, com testes
  - `[low]` `[reject]` IA2 — letra sozinha com ponto não encerra frase ("Vitamina C. Penas.") — separar "J. Silva" seria pior; na dúvida, o texto fica no item anterior (D205)
  - `[false]` `[reject]` IA3 — regras a mais, com testes escritos junto — não aponta resultado errado; cada uma cabe na D205
  - `[low]` `[reject]` IA4 — linha só com "1." não aparece em "Fora" — a D216 diz que o número do item não aparece
  - `[low]` `[patch]` IA5 — teste aleatório fraco — mesmo item do BH5
  - `[low]` `[reject]` IA6 — voltar ao texto e cancelar fora da observação de pedidos — o roteiro é o da D215, e nenhum dos dois caminhos chama a API
  - `[low]` `[reject]` IA7 — ciclo igual testado pelas funções do servidor — o método pedido é teste automático; o corpo do PUT da tela é conferido no e2e
  - `[low]` `[reject]` IA8 — percurso final não compara o ciclo inteiro — a igualdade está no teste automático do E08-REQ-24
  - `[low]` `[reject]` IA9 — matéria com peso e sem nome só por evento sintético — a tela não deixa chegar lá; a regra defensiva fica coberta
  - `[low]` `[reject]` IA10 — servidor parado simulado cortando os pedidos — a tela vê a mesma falha de rede; reiniciar o servidor de teste troca a porta
  - `[low]` `[reject]` IA11 — resposta da tela com 300.000 caracteres não é medida — mesmo motivo do BH6
  - `[false]` `[reject]` IA12 — EXPERIENCE.md não mudou — a história diz que ela vale nesta tela, e o arquivo é de outro épico

### 2026-12-26 — Review pass
- verdicts: 46 findings — high 0, medium 26, low 19, false 1, maybe-false 0
- findings (BH = blind-hunter, EC = edge-case-hunter, VG = verification-gap, IA = intent-alignment; os confirmados foram rodados no código):
  - `[medium]` `[patch]` BH1 — "LÍNGUA PORTUGUESA 1 CRASE. 2 …" todo em maiúsculas virava um título só — o item 1 passa a separar o nome, salvo com traço ("PARTE 1 – …")
  - `[medium]` `[patch]` BH2 — "CONHECIMENTOS ESPECÍFICOS 1 …" sem dois-pontos punha o conteúdo no nome — mesma separação
  - `[medium]` `[patch]` BH3 — "CONHECIMENTOS GERAIS" / "1" / "Ética" era recusado — o número sozinho é lido com a linha de baixo ao olhar os títulos
  - `[medium]` `[patch]` BH4 — título em minúsculas seguido de "1." sozinho era recusado — mesma correção do BH3
  - `[medium]` `[patch]` BH5 — "2" / "Planilhas: fórmulas" virava matéria — mesma correção, e a linha depois do número sozinho não é título em minúsculas
  - `[medium]` `[patch]` BH6 — número de página acima de "Redação:" ficava como item — sai se a linha de baixo termina em dois-pontos e a outra é o 1
  - `[medium]` `[patch]` BH7 — "EDITAL Nº 5" acima do 1 começava a conta e virava matéria — cabeçalho de edital não começa conta
  - `[medium]` `[defer]` BH8 — cabeçalho de duas linhas só perde a vizinha do número — é a D222 ao pé da letra; já era assim; pede decisão
  - `[medium]` `[patch]` BH9 — "a) ATOS NULOS" virava matéria — letra minúscula com parêntese é marcador
  - `[medium]` `[patch]` BH10 — linha que fecha um parêntese aberto duas linhas acima virava matéria — não é título
  - `[medium]` `[patch]` BH11 — resto comprido em minúsculas engolia o item 1 — a regra das maiúsculas vale também para ele
  - `[medium]` `[defer]` BH12 — "MÓDULO I – LÍNGUA PORTUGUESA" descarta a matéria — é a D205, parte 3, ao pé da letra; pede decisão
  - `[medium]` `[defer]` BH13 — linha nova some ao clicar no peso ou em Base dela — anterior à história, e a D224 só poupa o campo do nome; pede decisão
  - `[medium]` `[patch]` BH14 — com toque, a retirada vinha antes do clique — reproduzido no Chrome; `mousedown` e `mouseup` também contam, com teste
  - `[medium]` `[patch]` EC1 — "2" repetido ao lado de número de página saía como cabeçalho — número sozinho nunca é cabeçalho
  - `[low]` `[patch]` EC2 — número de página que segue a conta da matéria anterior virava o assunto "3" — nome feito só de número não entra
  - `[medium]` `[patch]` EC3 — número sozinho depois de "lei" não separava — sozinho na linha, vale como item
  - `[medium]` `[patch]` EC4 — título comprido em maiúsculas seguido de "1" sozinho — mesma correção do BH3
  - `[medium]` `[patch]` EC5 — "CONHECIMENTOS GERAIS" com "1" sozinho — mesmo item do BH3
  - `[medium]` `[patch]` EC6 — título em minúsculas com "1." sozinho — mesmo item do BH4
  - `[medium]` `[patch]` EC7 — "I - Crime: conceito." em texto em minúsculas virava matéria — romano só abre matéria se a primeira veio com ele
  - `[medium]` `[patch]` EC8 — "Desfazer" perdia o item se o de cima, sem nome, esperava o clique — nesse caso, devolve antes de concluir
  - `[false]` `[reject]` EC9 — ": forma; prazo." some — rodado: os dois entram como tópicos de "Atos"
  - `[low]` `[patch]` VG1 — letra de ordem sem teste para anexo, módulo, bloco, emprego e linha em minúsculas — dois testes
  - `[low]` `[patch]` VG2 — recomeço e número fora da conta sem teste — teste acrescentado
  - `[low]` `[patch]` VG3 — "edital" terminado em traço sem teste — teste acrescentado
  - `[low]` `[patch]` VG4 — Enter em tópico vazio com matéria e assunto sem nome sem teste — e2e nas duas telas
  - `[low]` `[patch]` VG5 — clique na lista de faltas com linha vazia à espera sem teste — e2e acrescentado
  - `[medium]` `[patch]` IA-A1 — mesmo item do BH3
  - `[medium]` `[patch]` IA-A2 — mesmo item do BH5
  - `[medium]` `[patch]` IA-A3 — mesmo item do BH4
  - `[low]` `[patch]` IA-A4 — mesmo item do EC2
  - `[low]` `[reject]` IA-A5 — cabeçalho repetido acima das páginas 1 e 2 vira matéria — o caso 45 tem a mesma forma e exige o contrário; só acontece com as páginas 1 e 2 a até 10 linhas uma da outra
  - `[low]` `[reject]` IA-B1 — "CONHECIMENTOS ESPECÍFICOS: REDES E DADOS" é lido como seção — com maiúsculas e sem ponto, não se distingue de "…: ANALISTA"; aparece em "Fora"
  - `[medium]` `[defer]` IA-B2 — "1. Língua Portuguesa: Crase." é recusado — a D205 não diz; pede decisão
  - `[low]` `[reject]` IA-B3 — "DIREITO PENAL." depois de linha sem ponto vira tópico — sem o ponto antes, pode ser o fim de um item em maiúsculas; na dúvida, fica no item (D205)
  - `[medium]` `[patch]` IA-C1 — mesmo item do EC7
  - `[low]` `[reject]` IA-C2 — "I - NULIDADE" vira matéria — maiúsculas sozinhas na linha e marcador valem os dois, e a D205 põe a matéria primeiro
  - `[low]` `[reject]` IA-D — linha vazia ao lado de número de página não encerra a observação — é a vazia da quebra de página; o texto aparece em "Fora"
  - `[low]` `[patch]` IA-E1 — regras de título nunca testadas com número em linha separada — testes acrescentados com o BH3 ao BH5
  - `[low]` `[reject]` IA-E2 — teste sorteado não vê texto no lugar errado — ele prova só que nada some; o lugar é conferido pelos casos
  - `[low]` `[reject]` IA-E3 — carried: ciclo igual testado pelas funções do servidor — o método pedido é teste automático; o corpo do PUT da tela é conferido no e2e
  - `[low]` `[reject]` IA-E4 — carried: servidor parado simulado cortando os pedidos — a tela vê a mesma falha de rede
  - `[low]` `[reject]` IA-E5 — rede desligada também corta o servidor local — o navegador simulado não separa os dois; o teste usa "Tentar de novo" e diz por quê
  - `[low]` `[patch]` IA-E6 — "Adicionar tópico" sem teste com item vazio à espera — coberto no e2e do VG4
  - `[low]` `[reject]` IA-E7 — limite de 8 s nos testes de tempo — folgado de propósito, para máquina carregada; a medida está nas notas

## Design Notes

- **"Fora" por posição.** Cada linha carrega sua posição e o texto depois da limpeza dentro da linha. Marque as linhas de onde saiu algo para a lista; "Fora" são as outras (menos vazias, número de página e cabeçalho), na ordem. Título partido, parêntese e matéria vazia saem dessa conta sem caso especial. Item repetido marca a linha como usada; parêntese em linha própria, não. Os pedaços juntados precisam saber de que linhas vieram.
- **Custo.** `Map` por chave normalizada, calculada uma vez por item; janela curta antes de cada número; sem `push(...)` de lista grande; estado (parênteses abertos, caixa) acumulado na junção de títulos, sem limite de tamanho do título.
- **Clique perdido.** Adie a marca de "tocado" até depois de `pointerup`/`pointercancel` se o botão do mouse estiver apertado; senão, na hora. Um lugar só, usado por `App` e pela conferência.
- **Barra da importação.** Tipo novo em `Desfazer` com o edital inteiro de antes; `idsNoItem` não serve a ele. Some quando o conteúdo muda, comparado **sem ids** (chegam do servidor logo depois de usar), porque sair de um nome chama `editar` sem mudar nada.
- **Barra antiga.** Continua no estado, só não é desenhada com a importação aberta; ao usar, é trocada.
- **Contagens (D218).** Uma função que ignora item sem nome e o que há nele serve ao resumo, aos pesos e à barra. A região `status` existe vazia desde a etapa 1.
- **Clique depois do item vazio (D224).** Generalizar o adiamento de `useTocados`: uma ação que espera o clique, com uma forma de concluir já o que espera. Quem retira confere de novo na lista atual, pela chave, e depois confere o item de cima. As ações que leem ou deixam a lista concluem antes; as de adicionar rodam antes da retirada. Atenção a estado lido na hora do desenho (`vista`, `dados`, `pendente`) em vez de `dadosRef`: depois de concluir as retiradas, a ação precisa ver a lista nova.
- **Números sozinhos (D222).** `/tmp/claude-1000/s/560539133802/scratchpad/d222/novo.ts` é referência das regras, não código pronto: levou cerca de 3 s com 300.000 caracteres só de números, contra 0,5 s antes. Achar a causa e não piorar.
- **Consolidar.** `App.tsx` já concentra excluir/desfazer; extrair essas duas regras evita copiar 60 linhas. Não refatorar mais que isso.
- Numeração de decisão nova, se surgir: D225 em diante.

## Verification

Em `app/`. Rode em paralelo os comandos lentos independentes. Nunca dois `test:e2e` ao mesmo tempo nesta worktree.

**Commands:**
- `npm test` -- expected: tudo passa, com `shared/importar.test.ts` e `server/importar.test.ts`
- `npm run typecheck` -- expected: sem erro
- `npm run test:e2e` -- expected: tudo passa, com `e2e/importar.spec.ts` e os specs que já existiam, sem mudança neles
- `git diff --stat <baseline> -- app/server app/web/src/lembrete.ts app/e2e/app.ts` -- expected: só o teste novo em `server/`

**Manual checks:**
- Medir `lerEdital` em textos de 300.000 caracteres, inclusive título partido em cada linha terminando em "E", e anotar os tempos em Implementation Notes.

## Auto Run Result

Status: built

**Resumo:** com o edital vazio, no primeiro acesso e na edição, dá para colar o conteúdo programático, conferir e corrigir a lista numa cópia em memória e usá-la, com "Desfazer". Este acompanhamento aplicou as D222 a D224: a limpeza protege números de item e mostra uma vez o cabeçalho que tira; palavras curtas e "Cargo A" saem certos no nome; o clique depois de deixar um item sem nome não se perde.

**Arquivos (em `app/`, salvo indicação):**
- `shared/importar.ts` — leitura do texto, comparação de nomes e limite de caracteres
- `shared/importar.test.ts` — contrato (5 trechos e 52 casos), regras e tempo
- `server/importar.test.ts` — ciclo igual ao do edital digitado
- `web/src/Importar.tsx` — as duas etapas
- `web/src/itens.ts`, `web/src/BarraDesfazer.tsx` — excluir, tirar o vazio, devolver, contar e a barra, usados pelas duas telas
- `web/src/tocados.ts`, `ctx.ts` — o que espera o clique terminar
- `web/src/App.tsx`, `Edital.tsx`, `SeuCadastro.tsx`, `styles.css` — entrada, uso, lembrete, Enter no peso, larguras
- `e2e/importar.spec.ts` — 56 testes
- `deferred-work.md` — dois itens resolvidos; história 8.2 — uma nota

**Revisão de acompanhamento:** 46 achados de quatro revisores, que leram o `importar.ts` inteiro: nenhum alto, 26 médios, 19 baixos, 1 falso. Corrigidos: 14 problemas médios e 6 baixos (mais de um achado aponta o mesmo). Adiados: 4, novos na lista `deferred`, todos à espera de decisão. Recusados: 11, com o motivo em "Review Triage Log".

**Itens adiados da primeira passada:** os três primeiros foram resolvidos pelas D224, D222 e D223, nesta ordem. O quarto (fechar a página) foi descartado com evidência, em Implementation Notes.

**Nova revisão recomendada: não.** Nenhuma correção foi de gravidade alta.

**Verificação, no código final:**
- `npm test` — 511 passaram, 0 falhas
- `npm run typecheck` — sem erro
- e2e completo (`vite build` e 3 partes em paralelo) — 235 passaram, 0 falhas, com os specs antigos sem mudança
- `git diff` em `app/server`, `lembrete.ts` e `e2e/app.ts` — só o teste novo em `server/`

**Riscos que sobram:**
- As correções desta revisão na leitura dos títulos foram conferidas por testes e nos 12 editais inteiros, mas não por outro revisor.
- Linha em maiúsculas com dois-pontos que não é matéria entra como matéria falsa. O usuário a exclui na conferência.
- Não foi testado com cópia de um leitor de PDF real, com Firefox nem com leitor de tela.
