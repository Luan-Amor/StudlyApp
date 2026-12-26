---
title: 'Trocar o edital em partes e mudar a tela durante "Salvar" sem perder vínculo nem mudanças'
type: bugfix
ticket: 4
created: '2026-12-26'
status: built
baseline_revision: 'fd380a993db64b6ed6bc4599ff6fa6a6a322d1bf'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-trocar-o-edital-em-partes-e-mudar-a-tela-durante-salvar.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred:
  - summary: >-
      A tela inicial pode mostrar o próximo bloco de antes do salvamento, se o usuário sai da edição antes da resposta.
    evidence: |-
      `Inicio` busca o próximo bloco ao abrir, e isso pode ocorrer antes de o servidor aplicar o salvamento. A resposta atualiza o salvo e o lembrete, mas não faz a tela buscar de novo; ela se acerta ao reabrir. Lido no código, não reproduzido. É anterior a esta correção.
    location: >-
      app/web/src/Inicio.tsx (primeiro useEffect); app/web/src/App.tsx (salvarSecao)
    severity: low
---

<intent-contract>

## Intent

**Traces:** E08-REQ-23, E08-REQ-31, E08-REQ-32, E08-REQ-34, E08-REQ-35, E08-REQ-36, E08-REQ-38 (BUG-01 a BUG-21 do ticket)

**Problem:** Na edição, trocar o edital em duas partes antes de salvar desliga registros sem avisar (R1). A resposta de "Salvar" apaga o que mudou na tela depois do clique e diz que salvou (R2).

**Approach:** A importação recebe também o edital salvo: o que saiu da tela e volta no texto é o próprio item, e a conferência conta contra a tela e o salvo. O salvamento vira fila de um por vez, e a resposta só põe os ids no que mudou. Regras, textos e verificação são os do ticket (em `context:`) e das D251 e D257 a D260, D262 a D264, ao pé da letra; o ticket vence o resto.

## Boundaries & Constraints

**Always:**
- Nenhum registro muda ao importar e salvar, exceto `bloco_id` de bloco que saiu com a matéria. Nenhum id em dois itens; nenhum id trocado.
- Casar é por nome dentro do mesmo pai; o pai é o mesmo pelo id. O item que volta mantém chave, id, nome, peso e Base.
- O primeiro acesso não muda.
- R1 e R2 são reproduzidos em teste que falha antes do conserto, com a falha registrada em Implementation Notes.
- Nos testes, não comparar o banco inteiro nem a versão do esquema: o épico 7 muda os dois.

**Never:**
- Mudar banco, esquema, API, `app/server/` (fora testes), `app/web/src/lembrete.ts`, `app/e2e/app.ts`, `app/shared/importar.ts`, `app/shared/importar.test.ts`, `exemplos-de-edital.md`; dependência nova. A leitura do texto é do ticket 8.5.
- Mudar teste existente fora dos autorizados no ticket (Notes): em `e2e/juntar.spec.ts`, os de linhas 247 e 582; em `e2e/importar.spec.ts`, as asserções de resumo das linhas 142, 185 e 235, só na edição e com texto exato.
- Editar o ticket, o épico, `.claude/` ou `_bmad/`. Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão).
- Procurar item que já saiu do edital salvo; sinônimos; travar a tela durante o pedido; salvar sem clique.

## I/O & Edge-Case Matrix

A tabela "Verification" do ticket é a matriz completa: cada linha precisa de teste no método que ela pede. As de maior risco, e os casos que ela não traz:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-31, 32 | Em duas partes | Trocar por LP, usar, acrescentar DA, usar, salvar, com registros | Edital, ids, registros e número de blocos iguais aos de antes | — |
| E08-REQ-31 | Repetido salvo e fora da tela | Dois "Atos" salvos, só o primeiro em tela; o texto traz "Atos" | O segundo volta, com o id dele (D251: "voltam todos os guardados iguais que o texto cobre") | — |
| E08-REQ-31 | Tópico de mesmo nome guardado | "Redes [Redes]" salvo, tópico excluído, texto sem subitem | Volta o tópico salvo, e não nasce outro | — |
| E08-REQ-34, 35 | Já tinha saído | Trocar por LP; acrescentar Informática | As frases da D257, "O que sai (3)", avisos 1, 2, 3, 4, 6 e 7 | — |
| E08-REQ-38 | Muda durante o pedido | Peso, exclusão, "Desfazer", "Descartar" com a resposta segurada | A mudança fica, "(não salvo)", com os ids da resposta | Falha: tudo na tela |
| E08-REQ-38 | Muda e desmuda | Peso 33 e de volta ao enviado antes da resposta | "Alterações salvas.", sem "(não salvo)" | — |
| E08-REQ-38 | "Meu ciclo" | Mudar limite ou data durante o pedido | Fica nos campos, com a frase nova; salvar de novo abre o ciclo | Falha: "Tentar de novo" salva |
| E08-REQ-38 | Outra aba | Edital falha com "Data da prova" aberta | O aviso aparece ali; "Tentar de novo" salva o Edital, e não a data | Edital inválido: a lista dele aparece (D263) |

</intent-contract>

## Code Map

Caminhos a partir de `app/`, conferidos em e9abecc.

- `shared/juntar.ts` -- `agrupar`, `juntarNivel`, `juntar`, `diferenca`, `textoResumo`, `avisosDeSaida`. `avisosDeSaida` já serve; o resto muda. `shared/juntar.test.ts` chama `juntar` e `diferenca` sem o salvo: parâmetro novo no fim, com padrão vazio.
- `web/src/api.ts` -- `copia` (comentário errado), `trocarSecao`, `assinatura` (já ignora espaço no peso, ordem das faixas e "4" x "4 h"), `editalParaEnvio` (com `chaves`), `mapaIds`, `aplicarIds`, `deCadastro` (cria chaves novas) e `Fila` (um envio por vez, junta pedidos da mesma aba, `falhas`, `refazer`, `ocioso`, `tirarPendentes`; chama `enviar` já no `pedir`, sem esperar). Testes de `server/` importam daqui.
- `web/src/App.tsx` -- `emVoo`/`acompanhar`/`pedidoImportar`, `idsNoItem`, `ir`, `irFalta`, `limparAvisos`, `abrirImportacao`, `usarImportado`, `concluirCadastro`, `abrirCiclo`, `salvarAba`, `pendente`, `descartar`, `entrarEdicao`, `sairEdicao`, `sairCiclo`, `tentarDeNovo`, `itens` (lista de faltas).
- `web/src/Importar.tsx` -- `antes`, `temEdital`, `montar`, `dif`, `#imp-resumo`, `OQueSai`.
- `web/src/MeuCiclo.tsx` -- os dois rodapés com "Salvar limites" e "Salvar data": falta lugar para a mensagem.
- `web/src/itens.ts` -- `guardarItem`, `tirarItem`, `devolverItem`; só leitura.
- `server/cadastro.ts` (`salvarEdital`) -- só leitura: item com id é atualizado ou recriado com ele; sem id é novo; ausente é guardado ou apagado. Devolve na ordem enviada.
- `server/juntar.test.ts` -- banco, registros, blocos, `importar`, sorteio. `shared/juntar.test.ts` -- `partida`, `junta`, `ver`, `linhas`.
- `e2e/juntar.spec.ts` -- auxiliares (`comEdital`, `montar`, `usar`, `salvar`, `segurar`, `registro`, `barra`, `alerta`). `e2e/ciclo.spec.ts:106` e `:253` -- como chegar aos dois pedidos de "Meu ciclo".
- Protótipo descartável das decisões, só referência: `/tmp/claude-1000/s/560539133802/scratchpad/d251/app` (`shared/juntar.ts`, `web/src/App.tsx`, `web/src/api.ts`) e, ao lado, os sorteios `encadeia.mjs` e `r2.mjs`. As Design Notes dizem onde ele está errado.

## Tasks & Acceptance

**Execution:**
- [x] Primeiro, os testes de R1 (`server/juntar.test.ts` e e2e) e de R2 (e2e), vistos falhar no código atual -- o conserto só vale se havia o defeito.
- [x] `app/shared/juntar.ts` -- guardados, volta, quatro grupos, resumo -- R1.
- [x] `app/shared/juntar.test.ts` -- linhas "Teste automático" sem banco, mais as da matriz acima.
- [x] `app/web/src/api.ts` -- função pura que aplica a resposta à tela e ao salvo; comentário de `copia`.
- [x] `app/web/src/App.tsx`, `app/web/src/MeuCiclo.tsx` -- fila, resposta, saída, esperas, avisos por aba.
- [x] `app/web/src/Importar.tsx` -- recebe o salvo; resumo e "O que sai".
- [x] `app/server/juntar.test.ts` -- sorteio com até 3 importações nos dois modos, exclusões no meio e salvar no fim, com as cinco garantias do ticket.
- [x] `app/server/edicao.test.ts` (novo) -- sorteio com semente fixa de importar, desfazer, excluir, digitar, descartar e salvar, com a resposta de `salvarEdital` chegando em momentos diferentes, usando `juntar`, `itens.ts` e a função pura de `api.ts`, e nunca uma cópia da regra.
- [x] `app/e2e/salvar.spec.ts` (novo) -- as linhas BUG-13 a BUG-20; as de R1 em `app/e2e/juntar.spec.ts`; os testes autorizados.
- [x] `_bmad-output/initiative-app-estudos-concursos/deferred-work.md` -- `resolved` no item sobre o que se digita entre "Salvar edital" e a resposta, no formato dos outros.

**Acceptance Criteria:**
- E08-REQ-38: QUANDO a resposta chegar sem mudança na tela, o app deve manter o foco, o campo e a matéria escolhida.
- E08-REQ-38: SE o usuário acionar "Editar cadastro" ou "Meu ciclo" à espera da resposta e for a outra tela, ENTÃO o app não deve puxá-lo de volta.
- E08-REQ-38: SE a falha ou recusa chegar depois de o usuário sair, ENTÃO nenhum aviso dela deve aparecer nas outras telas nem ao entrar de novo.
- E08-REQ-31: O sorteio de `server/edicao.test.ts` deve conferir que cada chave tem um id só e cada id uma chave só, do começo ao fim da sequência, que nenhum id se repete no pedido e que os registros não mudam.

## Implementation Notes

**Defeitos reproduzidos antes do conserto** (fonte de fd380a9, com os testes novos):
- R1, `server/juntar.test.ts`: "trocar em duas partes e salvar" falha, porque o salvamento é recusado (a matéria nasce de novo, sem peso). Em `e2e/juntar.spec.ts`: esperado "Voltam 1 matéria, 1 assunto e 1 tópico. …", recebido "Entram 1 matéria, 1 assunto e 1 tópico. …".
- R2, `e2e/salvar.spec.ts`: 22 testes falham (a frase nova não aparece, saem 3 pedidos em vez de 1, "Meu ciclo" puxa o usuário de volta, a falha aparece depois de sair). Com os 5 de `juntar.spec.ts`, 27 de 59.

**Escolhas:**
- Tópicos de mesmo nome guardados voltam todos, e não só um, como os outros repetidos (D251). A frase "cada assunto entrou também como tópico" só aparece se algum foi criado.
- Cada barra "Desfazer" tem uma identificação própria: a cópia que recebe os ids é outro objeto, e comparar objetos não diria qual existia no clique.
- `Fila` ganhou `cancelar(aba)`, para "Descartar alterações" (D262).
- "Descartar alterações" só tira os avisos da aba aberta; a falha de outra aba continua à vista (D263).
- `resumoCaesb`, em `e2e/importar.spec.ts`: o texto da CAESB traz Língua Portuguesa, que volta. Por isso, 1 matéria "já tinha saído", e não 2.

**Provas em cópia descartável** (cada mudança desfeita sozinha faz falhar pelo menos um teste): volta dos guardados; volta do repetido; tela primeiro; tópico de mesmo nome; `mudou` inteiro, contra o enviado e contra o salvo; ids na barra (na função e no App); a barra do clique some; fila; sessão na resposta e na falha; referência do salvo; aba da lista de faltas; cancelar ao descartar; "Meu ciclo" cancela o segundo. As de `mudou` contra cada lado e as de sessão passavam na primeira rodada; os testes que faltavam foram acrescentados.

**Correções da revisão:** com um pedido em andamento, a aba também é pendente se a tela difere do que foi enviado. Antes, quem voltava ao valor salvo de antes saía sem pergunta, e o banco ficava com o enviado. `pendente` lê sempre as referências (`dadosRef`, `salvoRef`, `envio`).

Prova de falha de cada teste novo, em cópia descartável, com uma mudança por vez em `App.tsx`:

| Teste | Mudança que o faz falhar |
| --- | --- |
| Voltar ao valor de antes, não salvo e com pergunta ao sair | `pendente` sem comparar com o enviado; `envio` sem ser limpo na falha |
| BUG-12, primeiro acesso | passar `salvo.edital` sempre: "Voltam …" em vez de "Entram …" |
| "Tentar de novo" com duas abas | salvar só a primeira |
| Trocar de aba esquece a falha | `ir` sem esvaziar `falhas` |
| Descartar a data mantém a falha do edital | `descartar` com `limparAvisos` |
| Barra que veio depois do segundo clique | usar a barra da hora do envio, e não a do clique |
| Sair cancela o que está à espera | `setVista` sem `tirarPendentes`: 2 pedidos |
| Lembrete conferido depois de sair | conferir só se não saiu |

## Plan Change Log

## Review Triage Log

### 2026-12-26 — Review pass
- verdicts: 40 findings — high 0, medium 5, low 28, false 7, maybe-false 0
- findings (BH = blind-hunter, EC = edge-case-hunter, VG = verification-gap, IA = intent-alignment):
  - `[low]` `[reject]` BH1 — com duas abas recusadas, a segunda lista toma o lugar da primeira — real, mas pede duas recusas seguidas; o nome da aba continua com "(não salvo)", e uma lista por aba é estado novo
  - `[low]` `[reject]` BH2 — a vez do segundo salvamento pode levar o foco à lista de faltas enquanto se digita — pede clique duplo e campo inválido no tempo da resposta local; é o foco de hoje, um pouco depois, e a tela diz o que falta. Fica em riscos
  - `[false]` `[reject]` BH3 — matéria salva com o nome apagado escaparia da conta — `Nome` (Edital.tsx) só passa adiante nome não vazio: item salvo nunca fica sem nome no estado
  - `[low]` `[reject]` BH4 — fechar a página perde o salvamento à espera — só no tempo da resposta local; mandá-lo em paralelo duplicaria item novo. Fica em riscos
  - `[false]` `[reject]` BH5 — `aplicarResposta` lê `chaves` sem guarda — `salvarEdital` devolve o que recebeu, na mesma ordem; a forma diferente não ocorre
  - `[low]` `[reject]` BH6 — sem sinal na espera de "Editar cadastro" e da importação — servidor local; mesmo caso já recusado na 8.2 e registrado em `deferred-work.md` (R16)
  - `[low]` `[reject]` BH7 — o aviso de falha não diz de qual aba é — o ticket proíbe mudar os avisos de falha; a D260 manda mostrar o de hoje onde o usuário estiver
  - `[low]` `[reject]` BH8 — "1" vira "1 h" no campo com foco se nada mudou — a D259 manda receber a resposta "como hoje"
  - `[low]` `[reject]` BH9 — dupla busca do ciclo, e resposta velha não descartada — pede a virada do dia ou reabrir a tela no meio de um pedido; a busca seguinte acerta
  - `[low]` `[reject]` BH10 — o sorteio grava em `rascunho` — o que se grava é o mesmo; o modo `aba` é exercitado nos e2e
  - `[low]` `[reject]` BH11 — o sorteio refaz a ordem dos acontecimentos do App — as regras de dados são as de verdade; fila, sessão e barra têm e2e
  - `[low]` `[reject]` BH12 — auxiliares de teste repetidos — padrão dos testes do projeto
  - `[low]` `[reject]` BH13 — testes de ausência com espera fixa — cada um foi visto falhar sem o conserto
  - `[low]` `[reject]` BH14 — a tela é unida ao salvo a cada tecla da conferência — custo pequeno e só na importação
  - `[low]` `[patch]` BH15 — `pendente` lê o salvo desenhado, e não o mais novo — lê `salvoRef` e `dadosRef`, no mesmo conserto do EC2
  - `[low]` `[reject]` EC1 — mesmo caso do BH4
  - `[medium]` `[patch]` EC2 — voltar ao valor antigo durante o pedido e sair não pergunta, e o banco fica com o valor enviado — a aba também é pendente se difere do que foi enviado; e2e novo
  - `[low]` `[reject]` EC3 — sair de "Meu ciclo" perde o segundo salvamento à espera — "Meu ciclo" nunca perguntou ao sair; só no tempo da resposta local
  - `[low]` `[reject]` EC4 — mesmo caso do BH2
  - `[low]` `[reject]` EC5 — mesmo caso do BH1
  - `[low]` `[reject]` EC6 — pedido que nunca termina — servidor local, sem limite de tempo em nenhum pedido do app
  - `[low]` `[reject]` EC7 — mesmo caso do BH9
  - `[medium]` `[patch]` VG1 — nada prova que o primeiro acesso não passa o salvo à importação — e2e novo
  - `[low]` `[patch]` VG2 — "Tentar de novo" com duas abas que falharam — e2e novo
  - `[low]` `[patch]` VG3 — trocar de aba esquece a falha — e2e novo
  - `[low]` `[patch]` VG4 — "Descartar alterações" mantém a falha de outra aba — e2e novo
  - `[medium]` `[patch]` VG5 — qual barra "Desfazer" o salvamento que esperou retira — e2e novo
  - `[medium]` `[patch]` VG6 — sair da edição cancela o salvamento à espera — e2e novo
  - `[low]` `[patch]` VG7 — o lembrete é conferido quando o usuário já saiu — e2e novo
  - `[low]` `[defer]` VG8 — a tela inicial pode mostrar o bloco de antes do salvamento — anterior a esta correção; em `deferred`
  - `[false]` `[reject]` IA1 — com uma matéria digitada e as salvas excluídas, a pergunta aparece — é o certo: os dois modos dão listas diferentes (D225, D258)
  - `[false]` `[reject]` IA2 — a primeira das repetidas volta vazia — D251 com D226: a primeira das iguais fica sempre, como ao importar tudo de uma vez
  - `[false]` `[reject]` IA3 — trocar de aba tira "Tentar de novo" — é a D263 e o comportamento de hoje
  - `[false]` `[reject]` IA4 — falha depois de sair não avisa — a D260 fala de troca de aba, e o usuário já confirmou "Sair sem salvar"
  - `[false]` `[reject]` IA5 — linhas "Teste automático" só em funções puras — é o método que o ticket pede
  - `[medium]` `[patch]` IA6 — mesmo caso do VG1
  - `[low]` `[reject]` IA7 — o sorteio de importações não passa por `Importar.tsx` — a tela tem e2e próprios
  - `[low]` `[reject]` IA8 — mesmo caso do BH10 e do BH11
  - `[low]` `[reject]` IA9 — faixa da semana mudada durante o pedido sem e2e — a mesma função pura decide, com teste unitário das chaves e da mudança de limite
  - `[low]` `[reject]` IA10 — o caso das 85 matérias só com a resposta segurada — segurar é o mesmo caso, sem depender da velocidade da máquina

## Design Notes

**Guardados (`juntar.ts`).** Unir a tela com o salvo pelo id (conjunto de ids da tela inteira, por nível), com os guardados no fim da lista do próprio pai. Procurar, por nível e por item lido, no grupo de iguais dentro dos pais iguais. Os guardados do grupo contam se todos os iguais em tela têm id (nenhum em tela também serve).
- Assunto e tópico: voltam **todos** os guardados do grupo, mesmo havendo um igual já salvo em tela. O protótipo só trazia se a tela não tinha nenhum, contra a letra da D251.
- Matéria: volta a que tiver assunto que volta; se nenhuma igual está em tela, volta também a primeira.
- Assunto lido sem subitem (ou matéria com `mesmoNome`): os guardados que voltam trazem todos os tópicos salvos, e isso liga `ficaramTopicos` se algum tem nome diferente do assunto. O assunto que está em tela não recebe nada.
- Tópico de mesmo nome (D206): antes de criar, procurar guardado em qualquer um dos assuntos iguais. Se há, volta no próprio pai.
- Depois, `juntarNivel` como hoje, sobre a tela já com os que voltaram. Nenhuma função modifica `antes` nem `salvo`.

**Diferença.** `voltam` e `jaSairam` novos. "O que sai", `materiasQueSaem` e os sinais de salvo percorrem a tela unida ao salvo. Com `temEdital` falso e algo salvo, calcular também; o começo do resumo é a frase "Encontrei …".

**Resposta do salvamento.** Função pura em `api.ts`: recebe a tela atual, o que foi enviado, `chaves`, o cadastro devolvido e a aba; devolve a seção salva com as chaves enviadas (faixas da semana: pela forma), a tela nova, o mapa de ids e se algo mudou. "Mudou" = a `assinatura` da tela com os ids aplicados difere da do enviado com os ids aplicados **e** da do salvo novo. Assim a frase e "(não salvo)" nunca se contradizem, e excluir e digitar igual conta como mudança.

**App.**
- Fila da edição: uma segunda instância de `Fila`, com `enviar` lido por referência (a função muda a cada desenho). Falha de rede lança, para cair em `falhas`; recusa e campo inválido voltam normalmente. Ela substitui o `acompanhar(salvarAba)`; `emVoo` recebe `ocioso()`.
- No clique, antes da fila: concluir a retirada da linha vazia, limpar a mensagem, incluir a faixa que está no formulário da semana (se há conflito, não pede) e guardar a barra "Desfazer" daquele instante.
- Sessão: um objeto novo a cada troca de tipo de vista, em `setVista`, que também esvazia a fila (menos o que já saiu). Resposta de outra sessão: atualiza o salvo e a seção de `dados`, sem aviso, mensagem nem troca de vista; falha de outra sessão é engolida.
- `salvo` ganha referência, trocada junto com a resposta: "Editar cadastro" à espera lê antes de a tela redesenhar. A troca é só da seção enviada.
- Esperar o salvamento é um auxiliar só, com o pedido que `setVista` esquece, para a importação, "Editar cadastro" e "Meu ciclo". Sem nada em andamento, tudo continua síncrono, no mesmo clique. `abrirCiclo` chamado pelo próprio salvamento não pode ser esperado por ele: travaria.
- `mostrarFaltas` e `errosServidor` viram um estado só, com a aba (ou todas, no primeiro acesso) e os erros. `mostrarErros` dos campos só vale na aba da lista.
- Barra: a do clique some; outra recebe os ids, inclusive se a aba salva não é a Edital (mapa vazio).
- "Meu ciclo": a mensagem entra no rodapé dos campos, em `role="status"`, como em `SeuCadastro`.

**Provas.** Conferir em cópia descartável, fora do repositório, que cada um falha sem o conserto: volta dos guardados; volta do repetido; tópico de mesmo nome; `mudou`; ids na barra; fila; sessão; referência do salvo; aba da lista de faltas. Registrar em Implementation Notes.

## Verification

Em `app/`. Encerre só os processos que iniciou. `git stash` só com etiqueta própria. Não rode `npm test` junto com e2e: há teste de tempo sensível à carga. Quem programa roda, de e2e, só `salvar`, `juntar`, `importar`, `cadastro` e `ciclo`; a suíte completa é de quem coordena. Não faça commit: quem coordena faz.

**Commands:**
- `npm test` -- expected: só falham as 12 da leitura, em `shared/importar.test.ts`, que já falham em e9abecc (702 testes, 690 passam) e são do ticket 8.5: casos 113, 114, 115, 119, 120, 122, 123, 124, 126 e 127; "o documento tem 5 trechos e 112 casos"; "em textos sorteados, "Fora" segue a ordem do texto e nada some sem aparecer"
- `npm run typecheck` -- expected: sem erro
- `npx vite build` e depois, ao mesmo tempo, `npx playwright test --shard=N/3 --output=<pasta própria>` para N de 1 a 3 -- expected: tudo passa
- `git diff --stat e9abecc -- app/server ':!app/server/*.test.ts' app/web/src/lembrete.ts app/e2e/app.ts app/shared/importar.ts app/shared/importar.test.ts` -- expected: vazio

## Auto Run Result

Status: built

**Resumo:** Na edição, o que saiu da tela e volta no texto antes de salvar é o próprio item salvo, com id, peso, Base, registros e blocos, e a conferência diz à parte o que entra, volta, sai e já tinha saído. Os salvamentos saem um por vez, e a resposta só põe os ids no que mudou depois do clique.

**Arquivos (`app/`):**
- `shared/juntar.ts` — guardados, volta, quatro grupos, resumo
- `web/src/api.ts` — `aplicarResposta`, `barraComIds`, `Fila.cancelar`
- `web/src/App.tsx` — fila da edição, sessão, esperas, avisos por aba, aba pendente durante o pedido
- `web/src/Importar.tsx`, `web/src/MeuCiclo.tsx` — recebem o salvo e a mensagem
- `server/edicao.test.ts`, `e2e/salvar.spec.ts` (novos); `shared/juntar.test.ts`, `server/juntar.test.ts`, `e2e/juntar.spec.ts`, `e2e/importar.spec.ts` — testes

**Revisão:** 40 achados, nenhum `high`. Entradas corrigidas: 4 médias e 4 baixas; só uma mudou o código (`pendente`), as outras são testes. Adiado: 1. Recusados: 29, com o motivo no registro acima.

**Nova revisão recomendada: não.** A única mudança de código foi lida por quem coordena, tem e2e que falha sem ela, e a suíte completa passou depois; não há risco não verificado a nomear.

**Verificação (código final):**
- `npm test`: 723 testes, 711 passam. As 12 falhas são as da leitura que já falhavam em e9abecc (casos 113, 114, 115, 119, 120, 122, 123, 124, 126 e 127, a contagem de casos e o sorteio de "Fora"), do ticket 8.5.
- `npm run typecheck`: sem erro.
- e2e completo, um build e três partes: 316 de 316 (148, 78 e 90).
- `git diff --stat e9abecc` nos arquivos que não podiam mudar: vazio.

**Riscos que ficam:**
- Fechar a página, ou sair de "Meu ciclo", com um segundo salvamento à espera perde esse segundo clique.
- A vez de um segundo salvamento pode levar o foco à lista de faltas, se naquele instante um campo está inválido.
- Repetidos: a primeira das matérias iguais pode voltar vazia, e "Salvar edital" a recusa até o usuário excluí-la (caso já adiado).
