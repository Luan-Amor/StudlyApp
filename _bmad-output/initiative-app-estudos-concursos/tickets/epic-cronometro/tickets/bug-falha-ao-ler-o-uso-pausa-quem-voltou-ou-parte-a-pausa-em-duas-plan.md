---
title: 'Falha ao ler o uso pausa quem voltou ou parte a pausa em duas'
type: bugfix
ticket: '5'
created: '2026-12-27'
status: built
baseline_revision: '4cee04118497451af47549719edc93e07c858e36'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/tickets/bug-falha-ao-ler-o-uso-pausa-quem-voltou-ou-parte-a-pausa-em-duas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - .claude/skills/epico-auto/regras.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E07-REQ-07, E07-REQ-10, E07-REQ-11, E07-REQ-17, E07-REQ-25, E07-REQ-26, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-34, E07-REQ-36, INV-10

**Problem:** Se a detecção do uso cai pouco antes dos 5 min sem uso, o app pausa quem já voltou (R9). Se a leitura falha ao reabrir o app e a seguinte dá certo, uma ausência vira duas pausas, com até 5 min de uso descontados e dois avisos (R8).

**Approach:** Leitura que falha só abre pausa se o app ficou 5 min parado; senão, segue contando (D105 do usuário, D108). A leitura certa corrige a pausa aberta por uma falha: muda o começo, com o mesmo `id`, ou a apaga (D109, D110). A tela não repete aviso nem se confunde com `id` reusado. O ticket (BUG-39 a BUG-60, "Exemplos do R9" e "Verification") é a fonte dos critérios; este plano diz onde e como.

## Boundaries & Constraints

**Always:**
- INV-10 — Ativo vs. passivo: o app registra tempo ativo separado do passivo.
- App fechado ou computador suspenso por 5 min ou mais, com a leitura falhando na volta, pausa desde o ponto de medida, já na primeira falha.
- Leitura que falha nunca muda nem termina uma pausa por inatividade aberta.
- O clique termina a pausa, como hoje, e nunca a corrige; o que o usuário fez fica (D111).
- Nenhum teste existente muda de expectativa, é pulado ou apagado (BUG-59). Só pode ganhar um parâmetro na chamada.
- Iguais: esquema 8, horas das leituras (D96), repetição e contagem das falhas (D101), hora do texto de falta de detecção, cronômetro começado na 7.1 (D93), bloco sem cronômetro, textos, estados e botões.

**Never:**
- R10 a R13 da retrospectiva. Coluna, tabela ou dependência nova. Guardar no banco que uma pausa é provisória.
- Editar `.claude/`, `_bmad/`, tickets ou decisões; `git push`, `stash` ou checkout de outra versão na árvore; sessão gráfica ou GNOME; tocar em `~/.local/share/studlyapp` e em `../studlyApp-epico-8`.

## I/O & Edge-Case Matrix

Bloco de 56 min às 14:05:00, em uso até 14:20:00 e leituras certas até a falha, salvo indicação. "inat" = pausa por inatividade.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| BUG-41, 43 | Detecção cai de vez | volta 14:24:10; falham 14:24:30 em diante | nenhuma pausa; texto de falta de detecção 14:25:00; fim 15:01 com 56 | auto e e2e |
| BUG-41, 43 | Idem, ainda ausente | certa 14:24:59; falham 14:25:00 em diante | o mesmo; texto 14:26:00 | auto |
| BUG-46 | Já pausado por leitura certa | certa 14:25:00; falham depois | inat 14:20 aberta até "Continuar" | auto |
| BUG-42 | Duas falhas | sem uso desde 14:20; falham 14:24:59 e 14:25:00 | `sinal_em` 14:20:00; nenhuma pausa; "Faltam 36:00 para terminar." | auto |
| BUG-44 | Volta antes de três, com uso | falham 14:24:59 e 14:25:00; certa 14:25:30 com uso | inat 14:20:00–14:25:30 fechada; 15 min; devolver volta a contar | auto |
| BUG-44 | Idem, ausente | último uso 14:20 | às 14:25:30, inat 14:20 aberta | auto |
| BUG-45 | Volta depois de três, com uso | falham 14:24:59, 14:25:00, 14:25:30; certa 14:26:00 | nenhuma pausa; fim 15:01 com 56 | auto |
| BUG-45 | Idem, ausente até 14:40 | último uso 14:20 | às 14:30:30, inat 14:25:30 aberta, 20 min | auto |
| BUG-44 | Falha isolada 14:24:59 | volta 14:24:45; certa 14:25:00 com uso | inat 14:20:00–14:25:00 | auto |
| BUG-44 | Falha isolada 14:25:00 | certa 14:25:30, último uso 14:20 | inat 14:20 aberta às 14:25:30 | auto |
| BUG-40 | App fechado 14:20 a 14:25:00 e a 14:40 | falha ao reabrir | inat 14:20 aberta já na primeira | auto |
| BUG-41 | App fechado 14:20 a 14:24:30 | tudo falha | fim 15:01 com 56 | auto |
| BUG-40 | Uso até 14:17, app fechado 14:20 a 14:24 | falha ao reabrir | inat 14:17 aberta | auto |
| BUG-39 | Suspenso 14:20 a 14:40; e uso até 14:17 suspenso 14:20 a 14:25 | falha na volta | inat 14:20 aberta; inat 14:17 aberta | auto |
| BUG-41 | Uso até 14:17, suspenso 14:20 a 14:24 | tudo falha | conta, sem pausa | auto |
| BUG-39 | Falham 14:24:59 e 14:25:00; suspenso até 14:40 | falha na volta | inat 14:20 aberta | auto |
| BUG-39, 45 | Falham 14:24:59 a 14:26:00; suspenso até 14:40 | falha na volta | inat 14:26:00 aberta | auto |
| BUG-41, 47 | Pomodoro, uso até 14:29 | falham 14:39:59 em diante | `pomodoro` 14:30–14:35 só; fim 15:06 com 56 | auto |
| BUG-41, 47 | Pomodoro, uso até 14:24:45 | falham 14:29:44 em diante | idem | auto |
| BUG-46 | Uso até 14:10, pausado | cai 14:19 | inat 14:10 aberta até uso lido ou "Continuar" | auto |
| BUG-48, 49, 54 | R8: fechado 14:20, uso até 14:24:50, ausente até 14:40 | aberto 14:35 com falha; depois certas | 14:35 inat 14:20 aberta; 14:35:30 mesmo `id` desde 14:24:50; 14:41 inat 14:24:50–14:40:00, faltam 35:10 | auto; e2e: em duas abas, uma "Cronômetro pausado" e uma "Cronômetro de volta" em cada |
| BUG-48 | R8 com três falhas (certa 14:36:30); R8 suspenso no lugar de fechado | — | o mesmo às 14:41 | auto |
| BUG-51 | R8 reaberto de novo 14:36:00, leitura certa | — | o mesmo às 14:41 | auto |
| BUG-48 | Uso até 14:26:00 | aberto 14:35 com falha | inat 14:20–14:26 e 14:26–14:40; 14:41 faltam 40:00 | auto |
| BUG-48 | Uso até 14:24:50, ausente até 14:58 | aberto 14:52 com falha | inat 14:24:50 aberta, espera "Continuar"; faltam 36:10 | auto |
| BUG-48 | Pausa sua 14:12–14:20; último uso 14:15 | aberto 14:35 com falha | uma inat só, desde 14:20; nenhuma de 0 s | auto |
| BUG-48, 47 | Pomodoro; fechado 14:22, uso até 14:26, ausente até 14:50 | aberto 14:45 com falha | 14:45:30 `pomodoro` 14:30–14:35 e inat desde 14:35 com o `id` da provisória; 14:51 "Foco 2 de 2. Faltam 30:00 para terminar." | auto |
| BUG-48 | 400 sequências sorteadas, dois modos | uma ou duas falhas ao reabrir | as pausas de reabrir só na leitura certa | auto |
| BUG-50, 55, 57 | Uso até 14:24:50, ausente até 14:40 | aberto 14:26:00 com falha; certa 14:26:30 | 14:26:30 nenhuma pausa e 21 min, "Cronômetro pausado" fecha, nada mais sai; 14:29:50 inat 14:24:50 e avisa de novo | auto e e2e |
| BUG-56 | Idem, com ausência já avisada 14:08–14:15; e em Pomodoro com "Fim da pausa" já avisada | — | nem "Cronômetro de volta" nem "Fim da pausa" se repetem | e2e |
| BUG-52 | R8, 14:41, "Eu estava estudando" | — | faltam 20:00; inat 14:24:50 devolvida | auto |
| BUG-53, INV-10 | R8, 14:35: "Continuar"; "Eu estava estudando"; registrar | leitura certa depois | inat 14:20–14:35 igual depois; devolvida, 30 min; registro 15 com `ajustado` 0 | auto |

</intent-contract>

## Code Map

Caminhos a partir de `app/`, conferidos em `4cee041`.

- `server/uso.ts` -- `fazerLeitura` troca `ultima` logo no começo: guardar antes o valor anterior. `ultima` é o começo da última leitura, certa ou não, só em memória, nula ao abrir: é a "leitura anterior" do ticket
- `server/cronometro.ts` -- `aplicarFalhaDeUso` só repassa; `gravarMudanca` grava `MudancaDeUso`. Índice único `pausa_aberta`: uma pausa aberta por cronômetro
- `shared/cronometro.ts` -- `aplicarFalha`, `aplicarLeitura` (`percorrer`, `novo`, `anterior`), `MudancaDeUso`, `semUsoDesde` (o ponto de medida), `comPausasDaHora`. `proximaLeitura` não muda
- `web/src/lembrete.ts` -- `Conhecido.visto`, `acontecimento`, `verPausa`, `aplicar` (primeiro estado: `conhecido` falso), `foiClique`, `cliques`
- `server/db/schema.sql` -- só leitura: `pausa.id` sem AUTOINCREMENT, então o `id` da última pausa apagada é reusado
- Testes, moldes: `Cena`, `reabertoFalhando`, `sim.falham` em `server/uso.test.ts`; `Cena` em `server/pomodoro.test.ts`; sorteio com semente em `shared/cronometro.test.ts`; "BUG-10/11" em `e2e/inatividade.spec.ts` (`fechar`, `semInformar`, `abrir` com a página aberta); `avisos` e `outraAba` nos dois specs

## Tasks & Acceptance

**Execution:**
- [x] `app/server/uso.test.ts`, `app/server/pomodoro.test.ts`, `app/shared/cronometro.test.ts` -- um teste por linha "auto" da matriz e por linha das duas tabelas do ticket, com o id BUG no nome; ver falhar os de BUG-58 antes de corrigir -- prova
- [x] `app/shared/cronometro.ts` -- `aplicarFalha` recebe a leitura anterior e segue a regra 1; `aplicarLeitura` reconhece e corrige a pausa provisória, regra 2; `MudancaDeUso` ganha a correção -- R9 e R8
- [x] `app/server/uso.ts`, `app/server/cronometro.ts` -- passar a leitura anterior; gravar a correção (mudar `inicio_em` com o mesmo `id`, ou apagar) antes das pausas novas -- idem
- [x] `app/e2e/inatividade.spec.ts`, `app/e2e/pomodoro.spec.ts` -- os e2e da matriz e o de "Clique e `id` reusado" (Design Notes); reproduzir o defeito do `id` reusado com o servidor corrigido e `lembrete.ts` ainda intacto, e anotar o resultado -- pedido do orquestrador
- [x] `app/web/src/lembrete.ts` -- avisos vistos por bloco, e o esquecimento da pausa que sumiu -- BUG-54 a 57
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- em "Leituras (D96)", trocar a frase indicada no ticket pelo texto exato dele -- documento
- [x] Prova do BUG-58 -- em cópia no scratchpad com o código de `4cee041` (`git archive`) e os testes novos, rodar os testes novos e anotar em Implementation Notes quais falham e quais passam -- prova

Marcar cada tarefa assim que terminar, e anotar em Implementation Notes o que falta: o trabalho pode ser interrompido. Sem commit: quem coordena faz.
Arquivos temporários, cópias e `--output` do Playwright ficam em `/tmp/claude-1000/s/691279174154/scratchpad`, nunca no projeto.

**Acceptance Criteria:**
- BUG-39 a BUG-57: como escritos no ticket; cada id aparece no nome de ao menos um teste.
- BUG-58: QUANDO os testes novos rodarem sobre o código de `4cee041`, os de BUG-41, 43, 48 a 52, 54 e 55 devem falhar.
- BUG-59: Os 489 testes de `npm test` e os 277 e2e de antes devem passar com as mesmas expectativas.
- BUG-60: SE a reprodução de R8 ou R9 passar no código atual, ENTÃO a prova deve ficar em Implementation Notes.

## Implementation Notes

**BUG-58, em 2026-12-27.** `git archive 4cee041` em pasta nova do scratchpad (`bug58-Gift`), código conferido byte a byte, com os cinco arquivos de teste novos:

- Unidade (`--test-name-pattern='BUG-(39|4[0-9]|5[0-7])'`): 38 testes, 22 falham e 16 passam. Falham todos os de BUG-41, 43, 49, 50, 51 e 52, e os de BUG-48, menos um. Também BUG-42, 45 e 47, o de unidade com BUG-39 e 40 no nome, e um dos quatro de BUG-44.
- Passam no código antigo, como esperado, porque protegem o que não muda: BUG-39 e 40 (pausar depois de 5 min parado), três de BUG-44, BUG-46, BUG-53 e, do BUG-48, só "uso até 14:26:00", que já dava duas pausas.
- E2e: os 7 novos falham (BUG-41/43, 48/49/54, 50/55/57, 55/56, 56 nos dois modos, 57).
- BUG-60: R8 e R9 se reproduzem no código antigo; não se aplica.

**`id` reusado e avisos antigos, com o servidor corrigido e `lembrete.ts` intacto:** 5 dos 7 e2e falham, então os defeitos que a D110 só tinha lido existem.

- A pausa das 14:29:50 não avisa, porque tem a mesma tag da apagada.
- "Cronômetro de volta" de 14:08 a 14:15 e "Fim da pausa" se repetem.
- Com as tags corrigidas, mas sem esquecer os cliques, "Cronômetro pausado" sai, e "Cronômetro de volta" continua calada depois de "Continuar" na pausa apagada.

**Diferença do Design Notes:** os acontecimentos das pausas anteriores são marcados a cada estado novo, e não só no primeiro do bloco. Sem isso, uma volta que a aba não chegou a ver sairia como "Cronômetro de volta" ao apagar a provisória, contra a letra do BUG-55. Há um e2e para isso. Pela mesma regra, um "Fim da pausa" que a aba não viu antes da provisória também não sai atrasado.

**Clique vencido no e2e:** o servidor de teste sempre lê o uso antes de a página agir. Por isso, a leitura certa apaga a pausa um instante antes do clique, com a página ainda mostrando a pausa. Para a página, a resposta é a mesma.

**Verificação final:** `npm run typecheck` sem erros; `npm test` 527 de 527 (489 antigos e 38 novos), nenhum pulado; e2e em três partes, 112, 100 e 72, 284 de 284 (277 antigos e 7 novos), nenhum pulado.

**Depois da revisão:** o clique e o `id` reusado passaram a ser separados pela hora: clique de antes do começo da pausa foi em outra. Isso substitui "esquecer os cliques" das Design Notes. O fim avisado e desmentido por uma pausa descoberta depois pode avisar de novo. A verificação acima é de antes disso; a final está em Auto Run Result.

## Plan Change Log

## Review Triage Log

### 2026-12-27 — Review pass

- verdicts: 21 findings — high 0, medium 1, low 12, false 8, maybe-false 0
- findings:
  - Intenção (`intent-alignment`):
    - `[false]` `[reject]` Regra 2 ao pé da letra (A1) contra só a falha que abriu a pausa (A2), depois de falhas contadas como uso — o BUG-45 e a D107 mandam medir da última falha contada, e o uso anterior não está guardado; é o que o teste das 14:26:00 confere.
    - `[low]` `[reject]` Aba que não recebe o estado sem a provisória não avisa a pausa seguinte com o mesmo `id` — precisa de mais de um ciclo de busca sem resposta entre apagar e pausar; para a aba é a mesma pausa com outro começo, e "Cronômetro pausado" segue aberta e verdadeira. Pôr o começo na tag quebraria o BUG-54.
    - `[low]` `[reject]` O sorteio do BUG-48 usa a própria gravação, e não o banco — a gravação de verdade tem um teste por caso (mudar, apagar, com Pomodoro, reaberto); passar o sorteio pelo banco só repetiria isso.
    - `[false]` `[reject]` Textos do servidor conferidos na função, e não na página — o ticket pede "Teste automático" nessas linhas, e as de tela têm e2e.
    - `[false]` `[reject]` Página conferida às 14:25:10 e 14:30, e não no segundo do servidor — a página busca a cada 10 s (E07-REQ-12); a hora exata está nos testes do servidor.
    - `[false]` `[reject]` Relógio atrasado: a provisória só termina, não é corrigida — é a exceção escrita nas Notes do ticket.
    - `[false]` `[reject]` Esquecer os cliques vai além da letra dos critérios — sem isso, o BUG-57 e o E07-REQ-10 falham com `id` reusado; reproduzido.
    - `[false]` `[reject]` Provas do BUG-58 e das suítes não estão no diff — estão neste plano.
    - `[false]` `[reject]` BUG-59: só um parâmetro na chamada — o ticket permite.
  - Cega (`blind-hunter`):
    - `[low]` `[reject]` Leitura certa lenta faz uma pausa verdadeira parecer provisória — real, mas só se a pessoa volta logo depois dos 5 min, dentro do atraso do `gdbus` (normal: milésimos; máximo 2 s); o resultado é o de quem voltou aos 4 min 59 s. Uma tolerância quebraria o BUG-48, e um estado em memória se perderia ao reabrir (BUG-51).
    - `[low]` `[reject]` `id` reusado: aba que perde o estado do meio, e devolver por uma tela atrasada — o mesmo da segunda linha; a pausa devolvida seria a da mesma ausência.
    - `[low]` `[patch]` `verPausa` apaga cliques de uma pausa que a aba ainda não conhecia, com uma busca antiga em curso — conserto: nenhum clique é apagado, e `foiClique` só aceita o feito depois do começo da pausa. Esquecer só os das pausas vistas quebrava o BUG-57 (a outra aba pode receber o estado antes do clique).
    - `[false]` `[reject]` A notificação aberta fica com "desde 14:20" — custo aceito, escrito na D109 e em "Telas e textos".
    - `[low]` `[reject]` Reabrir depressa no meio de uma falha ainda pausa — só entre a primeira e a terceira falha, porque depois o sinal acompanha; é a exceção aceita na D108 (última linha da tabela).
    - `[low]` `[reject]` O sorteio não cobre três ou mais falhas — o ticket pede uma ou duas; os casos com três têm testes próprios, também em Pomodoro.
    - `[low]` `[reject]` O sorteio usa cópia da gravação — o mesmo da terceira linha.
    - `[low]` `[reject]` Arquitetura não cita as duas pausas (uso às 14:26), sem e2e do segundo aviso — o texto é o exato do ticket e diz "as mesmas pausas que daria sem a falha"; a segunda pausa tem `id` novo e avisa pelo caminho comum, já testado.
    - `[low]` `[reject]` Item "Leituras" denso — texto exato do ticket.
  - Casos-limite (`edge-case-hunter`):
    - `[low]` `[reject]` Leitura certa lenta logo depois do limite — o mesmo da primeira linha da revisão cega.
    - `[medium]` `[patch]` Falhas aos 5 min, segundos antes do fim: "Cronômetro terminado" sai, a leitura certa seguinte abre a pausa para trás, e o fim verdadeiro não avisa mais (E07-REQ-10) — trazido por esta mudança: antes, a falha já pausava. Conserto: pausado depois de avisar o fim, o aviso era falso, fecha, e o fim pode avisar de novo; e2e que falhava sem ele.
  - Lacunas de prova (`verification-gap`):
    - `[low]` `[patch]` Nenhum teste confere que a leitura que falha no segundo do início não grava o valor reservado (D93) — o código está certo; teste acrescentado.

## Design Notes

**Pausar na falha.** Em segundos: abre se `em - max(ponto de medida, leitura anterior) >= INATIVIDADE`; sem leitura anterior, só o ponto. Aí vale `aplicarLeitura` com o sinal antigo, como hoje. Senão, com três falhas, a hora vale como uso **sem** passar por `aplicarLeitura(em, em)`, que gravaria uma pausa já fechada no trecho: o sinal vira `em`, e entram só as pausas do Pomodoro que `comPausasDaHora` acrescenta.

**Reconhecer a provisória sem guardar nada.** Pausa aberta por leitura certa só vê uso novo 5 min ou mais depois do próprio começo. Provisória: há uso novo, `visto < começo + 5 min` e `lidaEm >= começo + 5 min`. A segunda condição deixa de fora o relógio atrasado e todo clique, que é uso na própria hora da leitura: não precisa de parâmetro.

**Corrigir.** Tirar a provisória das pausas e percorrer de novo, do sinal guardado (a falha não o muda) até o uso visto, e dele até agora. A pausa aberta que sair, se sair, é a mesma linha com outro começo; se não sair nenhuma, apagar. As pausas do Pomodoro que a falha gravou ficam: são as mesmas sem ela.

**Falhas contadas como uso e, depois, provisória** (suspenso depois da terceira falha): vale o BUG-45, e a leitura certa mede da última falha contada. O uso verdadeiro anterior não está guardado (D107).

**Avisos vistos.** Guardar todas as tags vistas do bloco, com o `id` da pausa de cada uma. A cada estado novo, esquecer as de pausas que não estão mais nele. No primeiro estado de um bloco, marcar também os acontecimentos das pausas anteriores (o que `acontecimento` daria com as pausas até cada uma): se a provisória já estava lá quando a aba abriu e depois sai, o que vinha antes não é novidade.

**Clique e `id` reusado.** "Continuar" numa provisória que a leitura do próprio clique apaga: o clique fica guardado com o `id` dela, e a pausa seguinte, com o mesmo `id`, não avisaria a volta. Ao esquecer uma pausa que sumiu, esquecer também os cliques nela. Teste: BUG-50 com "Continuar" acionado quando a leitura certa está vencida, nova ausência de 5 min e volta: "Cronômetro de volta" sai uma vez.

**Repetição.** Nenhuma regra nova em dois lugares: a condição de pausar fica em `aplicarFalha`, e a de corrigir, em `aplicarLeitura`.

## Verification

**Commands** (em `app/`; no máximo três partes de e2e ao mesmo tempo, sem outra suíte pesada junto; falha só em paralelo: rodar de novo sozinha e relatar):
- `npm run typecheck` -- expected: sem erros
- `npm test` -- expected: 0 falhas, 0 pulados, 489 antigos incluídos
- `npx vite build` e, depois, `npx playwright test --shard=1/3`, `2/3` e `3/3` ao mesmo tempo, em segundo plano, cada uma com `--output` próprio fora do projeto -- expected: 0 falhas, 0 pulados; equivale a `npm run test:e2e`

**Manual checks:**
- `git diff 4cee041` vazio em `server/db/schema.sql` e `package.json`; frase da arquitetura idêntica à do ticket; nenhuma linha de asserção antiga removida ou alterada nos testes.

## Auto Run Result

Status: built

**Resumo.** Se a detecção do uso cai e o app não ficou 5 min parado, o cronômetro segue contando (R9, D105 e D108). A leitura certa corrige a pausa aberta por uma falha: muda o começo, com o mesmo `id`, ou a apaga (R8, D109 e D110). A tela não repete aviso antigo nem confunde pausas de `id` reusado.

**Arquivos.**
- `app/shared/cronometro.ts`: `aplicarFalha` mede também da leitura anterior; `aplicarLeitura` reconhece e corrige a pausa provisória.
- `app/server/uso.ts`, `app/server/cronometro.ts`: passam a leitura anterior e gravam a correção.
- `app/web/src/lembrete.ts`: avisos vistos por bloco; clique só vale para a pausa que já tinha começado; o fim desmentido por uma pausa volta a avisar.
- `app/server/uso.test.ts`, `pomodoro.test.ts`, `app/shared/cronometro.test.ts`, `app/e2e/inatividade.spec.ts`, `pomodoro.spec.ts`: 39 testes de unidade e 8 e2e novos.
- `decisao-tecnologia-e-dados.md`: a frase do ticket.

**Revisão.** 21 achados: 0 altos, 1 médio, 12 baixos, 8 falsos. Corrigidos 3: 1 médio (o fim avisado antes de a pausa ser descoberta não avisava de novo) e 2 baixos (clique perdido com busca antiga em curso; teste do valor reservado). Nenhum adiado. Os 18 rejeitados estão, com o motivo, em Review Triage Log.

**Nova revisão recomendada: não.** Nenhum conserto alto e um só médio.

**Verificação, no código final.**
- `npm run typecheck`: sem erros.
- `npm test`: 528 de 528, 0 pulados.
- `npx vite build` e e2e em três partes: 112, 101 e 72; 285 de 285, 0 pulados, sem repetição.
- BUG-58, no código de `4cee041`: 22 dos 39 de unidade falham, com todos os ids exigidos, e os 7 e2e da primeira construção também. Passam no antigo os que protegem o que não muda, entre eles o de BUG-43 / D93 e o de BUG-48 com uso até 14:26:00. O e2e de BUG-44, da revisão, falhou sem o conserto dele; não foi rodado em `4cee041`.
- BUG-59: nos testes antigos, só a chamada de `aplicarFalha` ganhou um parâmetro.
- Frase da arquitetura idêntica à do ticket; `schema.sql`, `package.json` e `package-lock.json` sem mudança.

**Riscos que ficam.**
- E07-REQ-25: se a pessoa volta logo depois dos 5 min, dentro do atraso da resposta do `gdbus` (normalmente milésimos, no máximo 2 s), a pausa certa pode ser tomada por provisória e sair: contam cerca de 5 min de ausência.
- E07-REQ-10: com o relógio do computador atrasado para antes do começo da pausa, "Continuar" pode gerar "Cronômetro de volta". Deduzido, não testado.
- E07-REQ-10: "Cronômetro de volta" ou "Fim da pausa" que a aba não chegou a ver antes da pausa provisória não sai atrasado quando ela é apagada.
- E07-REQ-10: com uma ou duas falhas aos 5 min, segundos antes do fim, "Cronômetro terminado" sai e é desmentido pela pausa; depois o fim verdadeiro avisa.
- Suspensão, `gdbus` lento e notificação reais só foram testados com simulação.
- Custos aceitos da D105 a D111, para o usuário conferir.
