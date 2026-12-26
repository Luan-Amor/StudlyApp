---
epic: epic-cronometro
date: 2026-12-26
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Cronômetro de apoio

Segunda e última revisão, no commit `33d2baa`. A primeira, de 2026-12-25 no commit `3707389`, está preservada no fim, em [Primeira revisão](#primeira-revisão-2026-12-25). Os achados R1 a R7 são dela; de R8 em diante, desta.

## Epic summary

- **Épico:** [epic-cronometro.md](epic-cronometro.md) (épico 7, CAP-4, risco high, sem OKR). Nenhum ticket inacabado. Os quatro estão em `built`: 7.1, 7.2, 7.3 e o bug 7.4.
- **Novo desde a primeira revisão:** ticket 7.4, [Falha ao ler o uso ou ao salvar grava o tempo errado](tickets/bug-falha-ao-ler-o-uso-ou-ao-salvar-grava-o-tempo-errado.md), faixa `02fc918..33d2baa` (fim inferido), com código em `0d51f0f` e `33d2baa`. As faixas das histórias estão na primeira revisão.
- **`tickets.py trace`:** 36 de 36 requisitos cobertos, INV-10 ligada, quatro planos ligados, `clean: true`.
- **Evidência lida:** épico, ticket e plano da 7.4, D101 a D104, as marcas nas decisões antigas, a arquitetura alterada e o diff `3707389..33d2baa` do código.
- **Não lido:** pesquisas e registros das sessões. O que a primeira revisão provou e não mudou não foi refeito.
- **Lentes:** adversarial, casos de borda e lacunas de verificação, cada uma por um revisor separado, sobre o diff da 7.4. "Relato da lente" marca o que não repeti.

## Findings

### Achados da primeira revisão

| Achado | Situação | Evidência |
| --- | --- | --- |
| R1 — leitura que falha conta a ausência como estudo | Resolvido (D101); sobram os casos estreitos R8 e R9 | `fazerLeitura` ([uso.ts](../../../../app/server/uso.ts)) e `aplicarFalha` ([cronometro.ts](../../../../app/shared/cronometro.ts)); testes BUG-01 a 12. Repetido na tela: reaberto às 16:00, pausado desde 14:20, grava 15 com `ajustado` 0 |
| R2 — campo preso no envio que falhou | Resolvido (D102) | `envioSolto` e `soltarEnvio` ([Registro.tsx](../../../../app/web/src/Registro.tsx)), o menor tempo em [registro.ts](../../../../app/server/registro.ts); testes BUG-13 a 23. Também certo em Pomodoro |
| R3 — clique que falha cala "Cronômetro de volta" | Resolvido no caso relatado (D103); sobra o R10 | `foiClique` ([lembrete.ts](../../../../app/web/src/lembrete.ts)); e2e BUG-24 a 26 |
| R4 — decisões alteradas sem marca | Resolvido | Marcas em D69, D71, D75, D83, D86, D88 e D96 de [decisoes-autonomas.md](decisoes-autonomas.md) |
| R5 — regras sem teste | Resolvido; uma parte do primeiro caso segue sem teste (R13) | BUG-27 a 31; cada regra quebrada, uma por vez, fez falhar o teste dela (relato da lente) |
| R6 — em Pomodoro, a pausa automática tira "Eu estava estudando" | Aceito por decisão (D104, marcada "revisar") | Nada mudou no código |
| R7 — contador de falhas passa de um bloco a outro | Aceito: não é defeito (D101) | BUG-32 protege a regra |
| e2e instável do Pomodoro | Resolvido; a causa era do teste | 25 de 25 seguidas nesta revisão, com o computador carregado; mesmas conferências e horários |

### Defeitos novos

Todos de gravidade baixa. Nenhum foi corrigido: a rodada de correção do épico já foi usada.

- **R8 — Reabrir o app com uma leitura que falha pode partir a pausa em duas e descontar até 5 min de uso.** Trazido pela 7.4; contraria E07-REQ-25.
  - **Onde:** `aplicarFalha`, [cronometro.ts:301](../../../../app/shared/cronometro.ts). A falha abre a pausa desde o último uso conhecido. A leitura certa seguinte acha um uso mais tarde, fecha essa pausa ali e abre outra.
  - **Reproduzido nas rotas:** app fechado às 14:20, computador em uso até 14:24:50, sem uso até 14:40; app reaberto às 14:35 com a leitura falhando, e depois certa. Às 14:41, faltam 40:00. Sem a falha, ou no código anterior, faltam 35:10. As pausas gravadas são 14:20 a 14:24:50 e 14:24:50 a 14:40.
  - **Para o usuário:** até 5 min a menos. "Eu estava estudando" só devolve a segunda pausa, e "Cronômetro pausado" sai duas vezes (visto na tela). O tempo pode ser corrigido no registro, que fica ajustado.
- **R9 — Se a detecção cai de vez pouco antes dos 5 min sem uso, o app pausa quem já voltou.** Trazido pela 7.4.
  - **Onde:** [uso.ts](../../../../app/server/uso.ts), sem a antiga `primeiraFalha`. As leituras de 4 min 59 s e 5 min juntam três falhas em 30 s, e a terceira cai no limite.
  - **Reproduzido nas rotas:** sem uso de 14:20 a 14:24:10, e nenhuma leitura certa a partir de um instante entre 14:24:10 e 14:24:30: pausado desde 14:20, com 15 min às 15:30. No código anterior, 56. Fora dessa janela, 56 nos dois.
  - **Contra o quê:** a D101 se contradiz. O item 2 manda pausar; o item 4 ("a da primeira falha inclusive") e o custo "esse trecho conta" mandam contar.
  - **Para o usuário:** a pausa aparece no painel e pede um clique; quem não olha deixa de contar o resto do bloco.
- **R10 — Clique que falha ainda cala "Cronômetro de volta" se a pausa já tinha terminado.** Já existia; é o que sobrou do R3.
  - **Onde:** `foiClique`, [lembrete.ts:185](../../../../app/web/src/lembrete.ts). Compara o fim da pausa com a hora da falha, mas não com a do clique.
  - **Reproduzido na tela:** uso de volta às 14:27:00, tela ainda pausada, "Continuar" falha às 14:27:06. Nenhuma das duas abas avisa. Painel e tempo ficam certos.
  - **Alcance:** exige tela até 10 s atrasada e falha no clique. O plano da 7.4 o conhecia e rejeitou.
- **R11 — Repetir uma leitura que demora 2 s não salva o limite dos 5 min.** Já existia.
  - **Reproduzido nas rotas:** quem voltou às 14:24:45 ganha uma pausa de 14:20:00 a 14:25:01 se a tentativa das 14:24:59 demorar 2 s. Com falha imediata, nenhuma pausa, como a D101 promete.
  - **Para o usuário:** uma pausa falsa de 5 min, que "Eu estava estudando" devolve.
- **R12 — Com o relógio do computador atrasado durante uma pausa, o campo do envio que falhou solta sem motivo.** Trazido pela 7.4 (`minutosNaHora`, [cronometro.ts:345](../../../../app/shared/cronometro.ts)). Relato da lente: a conta foi reproduzida, e o efeito na tela só lido. O tempo gravado continua limitado ao contado.

### Lacunas de teste

- **R13 — Três regras certas sem teste.** Baixa.
  - Tempo digitado maior que o contado (50 contra 36): vi gravar 50 com `ajustado` 1, mas limitar esse valor não faria nenhum teste de unidade falhar (relato da lente). Lacuna aberta pela 7.4.
  - `achar` devolver o último cronômetro do bloco, e não o do início pedido: o BUG-27 só confere o segundo (relato da lente).
  - "Cronômetro terminado" depois de uma devolução anterior: vi sair certo, e nenhum e2e confere.

### Só observação

- **Computador que dorme no meio de uma leitura que dá certo:** a primeira resposta ainda diz "terminado", e a seguinte se corrige. Relato da lente; já existia.
- **Resposta do registro perdida, e o usuário segue estudando:** reproduzido. O cronômetro some do painel, o campo fica em 20, e salvar de novo mostra o resumo sem aviso. É a D102 e a D87.
- **Em Pomodoro, falha na hora da troca atrasa "Hora da pausa"** em até cerca de 1 min; o painel muda na hora. Aceito na D101.
- **Rascunho de um envio que falhou na versão anterior** pode soltar o campo uma vez, depois da atualização. Lido.
- **Visões agregadas:** nenhuma dependência nova, esquema 8 sem mudança, e nenhuma regra duplicada entre servidor e tela. As contas novas ficam em `shared/cronometro.ts`. `lembrete.ts` continua a juntar avisos, busca e canal entre abas. Conferido por leitura.

## Behavior verification

Tudo em cópia do commit, com banco temporário e outra porta. Nenhum dado real foi aberto.

- **App de verdade, com a entrada normal e relógio real, e `gdbus` trocado por um comando que não responde.** O começo e o último uso foram recuados no banco.
  - A tela abriu em 4,5 s: "Cronômetro pausado: sem uso do computador desde 11:56. Faltam 41:00."
  - Cerca de 1 min depois, apareceu "Este computador não informa quando você para. Pause o cronômetro ao parar.", ainda pausado.
  - "Continuar" voltou a contar. Com o `gdbus` de volta, o texto saiu.
  - Salvo: 15 min (5 passivos e 10 ativos), `ajustado` 0, "Pausas: 66 min por inatividade." INV-10 mantida.
- **Leitura, clique e registro falhando no mesmo bloco, pela tela:** avisos de pausa, volta e fim certos; campo de 25 para 35 ao devolver; "Voltar"; terminou às 15:01 com 56, `ajustado` 0.
- **Pomodoro:**
  - envio que falha às 14:29 e é repetido às 14:40: 24, `ajustado` 0;
  - ausência descoberta depois da falha: campo de 35 para 15 e, devolvida, 40;
  - sem detecção do começo ao fim: uma pausa de 5 min, os três avisos e 56 min.
- **`Done when`:** os cinco itens foram vistos na primeira revisão. Nesta, vi de novo o começo, a pausa com desconto, os avisos, o Pomodoro e o tempo no registro. Sem cronômetro, valem os e2e.
- **Regressão (relato da lente):** 200.800 sequências sorteadas, 300 delas comparando pelas rotas o código anterior e o atual com leituras certas. Nenhuma diferença, sobreposição de pausas ou contado fora dos limites. Não pegaram R8 nem R9, que só aparecem com falha.
- **Testes existentes:** só os dois previstos no ticket mudaram de expectativa; nenhum pulado.
- **Suítes no commit, rodadas pelo orquestrador:** `typecheck` sem erros, `npm test` 489 de 489, e2e 277 de 277, nenhum pulado. Não as repeti.

**Não verificado:** suspensão real, tela bloqueada, notificação real do GNOME, leitor de tela, redução de timers do Chrome em aba escondida, o banco do usuário e a tela em 375 px.

### Decisões conferidas

- D101: o código segue o item 2; R9 mostra a contradição com o item 4, e R8 desmente o motivo "é o mesmo estado que uma leitura certa daria".
- D102: o código faz o que ela diz, salvo o R12.
- D103: segue o critério escrito, que deixa de fora o R10.
- D104: nada mudou, como manda.
- Nenhuma contraria decisão do usuário nem invariante.

## Previous-retro follow-through

Ações da primeira revisão deste épico:

1. **Decidir e corrigir o R1** (decisor e construtor): feito, D101 e `0d51f0f`, `33d2baa`.
2. **Decidir e corrigir o R2** (decisor e construtor): feito, D102 e `0d51f0f`.
3. **Corrigir o R3** (construtor): feito, D103 e os mesmos commits.
4. **Marcar D71, D75, D86 e D88** (decisor): feito, `3fb46ea`.
5. **Levar R5, R6 e R7 a `deferred-work.md`** (orquestrador): resolvido de outro modo. R5 e R7 ganharam testes, e R6 virou a D104.
6. **Risco declarado deve citar o requisito e o efeito gravado** (construtor): em parte. O plano da 7.4 lista os riscos com o efeito, mas não achou R8.
7. **Marcar a decisão antiga no mesmo commit** (decisor): feito para D101 e D102 em `3fb46ea`.

As pendências do épico 6 estão na primeira revisão; nada mudou nelas neste intervalo.

## Action items

Propostos; nada foi aplicado. Vão ao relatório final, sem nova rodada neste épico.

1. **Corrigir o R8**, com teste do uso visto depois da falha. Responsável: quem o usuário escolher.
2. **Resolver a contradição da D101 (R9)** e ajustar o código ou o texto. Responsável: usuário ou decisor.
3. **Adiar R10, R11 e R12**, com estes dados. Responsável: orquestrador.
4. **Acrescentar os três testes do R13.** Responsável: construtor, junto do R8.
5. **Processo:** o leitor simulado deve poder demorar, e não só falhar na hora; R11 passou por isso. Responsável: construtor.

## Decision records

Nenhuma proposta. D101 a D104 já estão em `decisoes-autonomas.md`, e a parte do servidor, em `decisao-tecnologia-e-dados.md`.

## Acceptance verdict

**Aceito com itens abertos** (`accepted-with-open-items`), por critérios declarados.

- Os cinco itens de `Done when` valem no estado final. Os quatro tickets estão construídos, e INV-10 foi mantida.
- Os dois defeitos que seguravam o épico, R1 e R2, foram resolvidos.
- A 7.4 trouxe regressões estreitas (R8, R9 e R12), só depois de uma falha. R8 e R9 tiram tempo ou pedem um clique; nenhuma infla horas. O uso normal não mudou.

## Open questions

- R9: se a detecção cai de vez pouco antes dos 5 min sem uso, o app deve pausar ou contar?
- O usuário deve conferir D101, D102 e D104, além das marcadas "revisar" na primeira revisão.

## Assumptions

- `epic-cronometro` foi resolvido pelo slug. `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Cada item de ação é proposta.
- O texto da primeira revisão foi mantido; só os níveis dos títulos mudaram.

## Primeira revisão (2026-12-25)

Registro preservado, no commit `3707389`, com veredito `accepted-with-open-items`. Os números de linha são daquele commit.

### Epic summary

- **Épico:** [epic-cronometro.md](epic-cronometro.md) (épico 7, CAP-4, risco high, sem OKR), revisado no commit `3707389`. Nenhum ticket inacabado; os três estão em `built` (construídos, ainda não dados como concluídos).

  | História | Faixa | Commits de código |
  | --- | --- | --- |
  | 7.1 [Contar o bloco com o cronômetro](tickets/story-contar-o-bloco-com-o-cronometro.md) | `a438148..957db83` | `83fd63a`, `ae98019`, `f703183` |
  | 7.2 [Pausar sozinho por inatividade](tickets/story-pausar-sozinho-por-inatividade.md) | `957db83..5732db9` | `1b3c9ad` |
  | 7.3 [Estudar em Pomodoro](tickets/story-estudar-em-pomodoro.md) | `5732db9..3707389` (fim inferido: último commit do épico) | `3707389` |

- **`tickets.py trace`:** 36 de 36 requisitos cobertos por histórias, INV-10 ligada, três planos ligados, `clean: true`. O épico não tem OKR.
- **Evidência lida:** épico, D69 a D100, planos da 7.2 (até o fim) e da 7.3, fim do plano da 7.1, código do servidor, das contas e das telas, parte dos testes, e a seção do cronômetro em `decisao-tecnologia-e-dados.md` só por busca de termos.
- **Não lido:** os três documentos de pesquisa, as histórias por inteiro e os registros das sessões. Não há análise de processo a partir deles.
- **Lentes:** adversarial, casos de borda e lacunas de verificação, cada uma por um revisor separado, sobre o diff do épico. "Relato da lente" marca o que não repeti.

### Findings

#### Corrigir agora

- **R1 — Uma leitura do uso que falha depois de uma ausência faz a ausência contar como estudo.** Gravidade: média (raro neste computador, mas o dado errado fica gravado). Contraria E07-REQ-29, E07-REQ-10 e o Outcome ("sem inflar horas").
  - **Onde:** [uso.ts:95](../../../../app/server/uso.ts). Nas duas primeiras falhas nada é aplicado, e as rotas respondem com o estado do banco ([index.ts:180 e 189](../../../../app/server/index.ts)) como se a ausência não existisse.
  - **Como reproduzir:** bloco de 56 min "Com cronômetro" às 14:05, em uso até 14:20; app fechado e reaberto às 16:00, com a primeira leitura falhando.
  - **O que vi:** a tela diz "O cronômetro terminou com 56 min.". Registrar nesse momento grava 56 min com `ajustado` 0 e nenhuma pausa. O certo é 15 min, e é o que sai se a leitura não falha.
  - **Com a página já aberta e permissão dada:** sai "Cronômetro terminado" às 16:00. Às 16:01, com a leitura de volta, o painel mostra "Cronômetro pausado", e o aviso falso fecha. Depois de "Continuar", o fim verdadeiro, às 16:42, **não avisa**. Sem a falha, avisa.
  - **Diferença do risco declarado no plano da 7.2:** ele fala do `gdbus` quebrado por cerca de 1 min. Basta uma falha, o tempo gravado é permanente, e o plano não cita a perda do aviso do fim verdadeiro. Sem `gdbus`, deve ocorrer a cada reabertura (dedução).
  - **Mesmo ponto do código, duas variantes reproduzidas:**
    - a detecção para no meio de uma pausa por inatividade: a pausa das 14:10 fecha às 14:20:30 sem ninguém voltar, e o bloco chega ao fim. É o risco declarado e segue a D69, mas esbarra na letra do E07-REQ-26 ("quando o uso voltar");
    - só a leitura de 4 min 59 s falha: quem voltou às 14:24:45 perde 5 min, contra E07-REQ-25 e a D96. Sem a falha, nenhuma pausa.
  - **Conserto proposto:** repetir na hora a leitura que falhou, sobretudo se já há 5 min desde o último sinal, e não dar o cronômetro como terminado nem gravar o registro sobre uma ausência não conferida. A regra das três falhas (D69) precisa de decisão complementar.
- **R2 — Depois de um "Salvar registro" que falha, o campo fica preso num tempo que já não é o contado.** Gravidade: média-baixa (exige uma falha ao salvar). É fronteira da 7.1 com a 7.2.
  - **Onde:** [Registro.tsx:197](../../../../app/web/src/Registro.tsx). Só a marca `correcao` volta a seguir o cronômetro; a marca `envio`, nunca. A ajuda continua "Contado pelo cronômetro."
  - **Reproduzido na tela, três casos:**

    | Caso | Contado de verdade | Campo e registro | `ajustado` |
    | --- | --- | --- | --- |
    | Falha às 14:50; "Eu estava estudando" devolve 20 min; salvar | 45 | 25 | 0 |
    | Servidor fora das 14:20 às 14:50, sem uso; falha às 14:50; salvar depois da volta | 15 | 45, com "30 min por inatividade" ao lado | 1, sem o usuário mexer |
    | Falha aos 20 min; "Voltar"; estudar até o fim; salvar | 56 | 20 | 0 |

  - **Contra o quê:** o primeiro contraria E07-REQ-28 (o painel diz "20 min devolvidos.", e o registro não os tem); o segundo, E07-REQ-07, 15 e 16. O terceiro segue a letra da D83 ("nova tentativa leva o tempo do primeiro envio"), feita para a repetição imediata.
  - **Conserto proposto:** o decisor diz até quando vale o tempo do primeiro envio. Sugestão: até uma devolução, até o servidor informar menos do que o campo, ou até "Voltar".

#### Pode esperar

- **R3 — Um clique que falha cala "Cronômetro de volta".** Gravidade: baixa. Reproduzido: pausa das 14:20, "Continuar" falha às 14:26, o uso volta às 14:27. Painel, título e tempo certos; a notificação da pausa fecha, e nenhuma outra sai. **Contraria a letra do E07-REQ-10** ("voltar sozinho … por notificação"), num caso estreito. O aviso do clique sai antes do envio ([Inicio.tsx:406](../../../../app/web/src/Inicio.tsx), [lembrete.ts:331](../../../../app/web/src/lembrete.ts)), e nada o desfaz na falha. Conserto pequeno; cabe junto do R1.
- **R4 — Decisões alteradas sem marca (documentação).** Gravidade: baixa, mas quem lê só a decisão antiga erra. Em [decisoes-autonomas.md](decisoes-autonomas.md):
  - D71 (linha 71) ainda diz que a pausa do Pomodoro sempre começa no clique; a D97 exige 10 min ou mais por contar. Só a alteração da D94 está marcada.
  - D88 (linha 369) ainda traz "menos de n pausas gravadas"; a D98 a substituiu.
  - D86 (linha 343) diz que `sinal_em` nasce com o início; a D93 o mudou para início − 1 s na 7.2.
  - D75 traz "Cronômetro contando." para todo estado que conta; a D100 usa "Foco 1 de 2." com dois ou mais focos.
  - O código segue as decisões novas. As notas do épico citam as alterações da D71, da D88 e da D86; falta a marca nas próprias entradas.
- **R5 — Regras certas que nenhum teste protege.** Gravidade: baixa. Relato da lente, provado por mutação em cópia contra os testes de unidade do cronômetro (e2e não rodados contra as mutações):
  - bloco parcial recomeçado tem cronômetro próprio (`achar`, [cronometro.ts](../../../../app/server/cronometro.ts));
  - pausa sua antes de outra troca do Pomodoro (`contadoNoComeco`, [cronometro.ts:75](../../../../app/shared/cronometro.ts));
  - "Hora da pausa" na segunda troca de um bloco de 60 min;
  - o servidor volta a ler o uso depois de "Continuar", sem página aberta (`uso.rearmar`, [index.ts:193](../../../../app/server/index.ts));
  - `semDeteccao` na resposta dos botões ([index.ts:197](../../../../app/server/index.ts)).
  - O primeiro eu vi funcionar na tela.
- **R6 — Em Pomodoro, a pausa automática tira "Eu estava estudando".** Gravidade: baixa; pergunta ao usuário. Reproduzido: sem uso das 14:18 às 14:40, o tempo pode ser devolvido até 14:51:59, e às 14:52:00 já não. Segue a D71 ("some quando começa outra pausa"), mas E07-REQ-28 fala da última pausa **por inatividade**, e aqui o usuário não provocou a pausa que tirou o botão. Um pedido atendido nesse segundo é ignorado sem aviso, como manda a D84.
- **R7 — O contador de falhas passa de um bloco para o outro.** Gravidade: baixa. Relato da lente, reproduzido por ela no servidor: duas falhas num bloco e uma no seguinte já mostram o texto de falta de detecção ([uso.ts:56](../../../../app/server/uso.ts)).

#### Só observação (aceito)

- **Troca descoberta na resposta a um clique:** reproduzido com "Pausar" atendido às 14:30:00. "Hora da pausa" não sai; painel e título já mostram a pausa, e "Pausar" não faz nada (D84). Não contraria critério: o usuário acabou de clicar nessa tela, e E07-REQ-34 pede avisar, o que o painel faz.
- **Notificação da troca até 10 s atrasada**, se já há leitura em curso: lido no plano, não reproduzido. Nenhum critério fixa esse prazo.
- **Várias ausências curtas:** só a última pode ser devolvida (D71 e E07-REQ-28). Reproduzido pela lente.
- **"Desfazer início" apaga o tempo contado sem confirmar:** é o que E07-REQ-20 pede. Antes do épico, perdia-se menos.
- **`gdbus` travado** pode atrasar cada resposta em até 2 s. Lido.
- **Tamanho e dependências:** [Inicio.tsx](../../../../app/web/src/Inicio.tsx) tem 781 linhas, [cronometro.ts](../../../../app/shared/cronometro.ts) 494 e [lembrete.ts](../../../../app/web/src/lembrete.ts) 446. `lembrete.ts` junta título, quatro tipos de aviso, busca e canal entre abas, e R1 e R3 passam por ele. Os ciclos de importação em `shared/` são só de tipos. Não achei regra duplicada entre servidor e tela: as contas ficam em `shared/cronometro.ts`. Conferido por leitura e lista de importações, sem ferramenta de grafo.

### Behavior verification

Tudo com banco temporário e porta livre; as telas foram geradas de uma cópia do commit. Nenhum dado real foi aberto.

**Relógio, `gdbus` e entrada normais do app** (Chrome sem janela; a notificação é simulada). O computador estava de fato sem uso havia mais de 1 h 30 min, então a ausência real de 5 min, que os planos davam como não verificável, pôde ser vista:

| Item de `Done when` | O que vi |
| --- | --- |
| Inicia pelo Começar e termina no fim previsto | Contou desde o clique. Outro bloco, com o início recuado no banco, terminou na hora prevista com 56 min, e o campo trazia 56 |
| Sem interação, pausa e desconta | Último clique às 18:13:09; às 18:18:14, "sem uso do computador desde 18:13. Faltam 55:39." "Eu estava estudando" devolveu 5 min |
| Ao parar ou pausar, avisa | Painel, título e notificação nos dois casos |
| Pomodoro alterna e registra pausas à parte | Pausa às 18:13:03, foco às 18:18:03, os dois avisos; sem ninguém de volta, pausa por inatividade desde 18:18:03 (E07-REQ-36) |

**Relógio e uso simulados, pela tela:**

- **Três pausas no mesmo bloco, em Pomodoro, com duas abas:** 3 min suas (pausada numa aba e continuada na outra), 7 por inatividade e 5 do Pomodoro. As abas mostraram o mesmo. Salvo às 14:50 com 30 min; corrigido numa aba e continuado na outra; no fim, 56 min.
  - Resumo: "Pausas: 5 min do Pomodoro, 7 min por inatividade e 9 min suas."
  - Banco: 19 min de leitura (passivo) e 37 de questões (ativo), `ajustado` 0. "Minhas entregas": 56 min, ativo 37 e passivo 19. Nada em dobro, e INV-10 mantida.
- **Corrigir e devolver em Pomodoro:** campo de 16 para 31, `ajustado` 0. Corrigido outra vez e continuado, abriu a pausa do Pomodoro na hora do clique, como na D97.
- **Virada do dia:** início às 23:40, pausas dos dois lados da meia-noite, fim às 00:51. Textos com "ontem", "hoje" e "do dia seguinte" certos; os 56 min entraram no dia do início.
- **Desfazer e parcial em Pomodoro:** desfazer apagou cronômetro e pausas; o parcial de 13 min recomeçou com cronômetro próprio, e a soma deu 28.
- **Sem cronômetro:** tela, título e registro como no épico 4, sem linha em `cronometro`, `ajustado` 1.
- **Bloco começado em versão anterior**, criado com o servidor de cada uma: esquema 7 segue sem cronômetro; 7.1 não perde o tempo de antes da atualização; 7.2 trata o app fechado por 15 min como ausência, como E07-REQ-29 manda. Abrir o banco não mudou nenhuma linha.

Um alarme falso descartado: em duas abas, faltou "Cronômetro terminado" em alguns ensaios. Era a fila de buscas criada pelo avanço rápido do relógio simulado; esvaziada antes do fim, o aviso saiu nas 12 observações.

**Sequências sorteadas** (relato das lentes): cerca de 1.970, com pausas, devoluções, registros, app fechado e saltos de relógio, sem pausas sobrepostas nem contado fora dos limites.

**Suítes, em cópia limpa do commit:** `npm run typecheck` sem erros; `npm test` 456 de 456, nenhum pulado; e2e 259 de 259 em três partes (107, 81 e 71), nenhum pulado.

**Não verificado:** suspensão real, tela bloqueada, notificação real do GNOME, leitor de tela, redução de timers do Chrome em aba escondida, o banco do usuário e a tela em 375 px. Excluir a matéria em Pomodoro só foi lido (o código não olha o modo, e o modo simples tem teste).

#### Decisões conferidas

Li D69 a D100 com o código. As que exercitei fazem o que dizem: D70 a D72, D74 a D84, D87, D89, D91, D93, D94, D96 e D97. As demais só li. Nenhuma contraria decisão do usuário nem invariante. Duas esbarram em requisito do agente: D69 (R1) e D83 (R2).

### Previous-retro follow-through

De [epic-caderno-de-erros-retrospective.md](../epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md):

- **"Responder R2, R3, R4 e conferir a D66"** (usuário): sem evidência de resposta. As três perguntas continuam em [deferred-work.md](../../deferred-work.md).
- **"Tratar os adiados de `deferred-work.md`"** (decisor e construtor): os do épico 6 continuam abertos. Os dois do épico 4 escolhidos na D85, lembrete entre abas e mesmo segundo, foram resolvidos na 7.1.
- **"Decisão sobre fila deve ser testada com o mesmo caso repetido"** (decisor): sem caso neste épico.

### Action items

Todos propostos; nada foi aplicado.

1. **Decidir e corrigir o R1**, com teste de uma só falha ao reabrir, registro nesse instante e aviso do fim verdadeiro. Responsáveis: decisor e construtor.
2. **Decidir e corrigir o R2**, com os três casos da tabela como e2e. Responsáveis: decisor e construtor.
3. **Corrigir o R3** junto do R1. Responsável: construtor.
4. **Marcar D71, D75, D86 e D88 como alteradas (R4)**. Responsável: decisor.
5. **Levar R5, R6 e R7 a `deferred-work.md`**, com o R6 como pergunta ao usuário. Responsável: orquestrador.
6. **Processo:** risco declarado no plano deve citar o requisito que contraria e o efeito que fica gravado. O R1 passou como "aparece por cerca de 1 min". Responsável: construtor.
7. **Processo:** decisão que altera outra deve marcar a antiga no mesmo commit. Responsável: decisor.

### Decision records

Nenhuma proposta. As escolhas difíceis de reverter (ler o uso no GNOME, estado no servidor, esquema 8 e valor reservado de `sinal_em`) já estão em `decisoes-autonomas.md` (D69, D80, D82 e D93) e em `decisao-tecnologia-e-dados.md`.

### Acceptance verdict

**Aceito com itens abertos** (`accepted-with-open-items`), por critérios declarados.

- Os cinco itens de `Done when` foram vistos no app. Os três tickets estão construídos, e INV-10 foi mantida.
- Os requisitos valem no uso normal, também com as três histórias juntas.
- R1 e R2 descumprem requisitos só depois de uma falha: leitura do GNOME ou gravação sem resposta. Não impedem o uso, mas podem gravar tempo errado, e por isso devem ser corrigidos antes de fechar o épico.

### Open questions

- O usuário deve conferir as decisões marcadas "revisar": D70, D74 a D76, D78 a D80, D83, D93 e D97.
- R6: em Pomodoro, "Eu estava estudando" deve continuar disponível depois da pausa automática?
- R2: até quando vale o tempo do primeiro envio que falhou?

### Assumptions

- `epic-cronometro` foi resolvido pelo slug para esta pasta. `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Cada item de ação é proposta.
- O código do épico começa em `a438148`; os commits anteriores, desde `26a90cf`, só têm documentos.
- Itens que uma decisão manda foram tratados como aceitos, salvo quando esbarram num requisito.
