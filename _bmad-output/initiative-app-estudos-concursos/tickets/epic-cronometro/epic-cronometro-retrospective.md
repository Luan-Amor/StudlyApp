---
epic: epic-cronometro
date: 2026-12-25
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Cronômetro de apoio

## Epic summary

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

## Findings

### Corrigir agora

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

### Pode esperar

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

### Só observação (aceito)

- **Troca descoberta na resposta a um clique:** reproduzido com "Pausar" atendido às 14:30:00. "Hora da pausa" não sai; painel e título já mostram a pausa, e "Pausar" não faz nada (D84). Não contraria critério: o usuário acabou de clicar nessa tela, e E07-REQ-34 pede avisar, o que o painel faz.
- **Notificação da troca até 10 s atrasada**, se já há leitura em curso: lido no plano, não reproduzido. Nenhum critério fixa esse prazo.
- **Várias ausências curtas:** só a última pode ser devolvida (D71 e E07-REQ-28). Reproduzido pela lente.
- **"Desfazer início" apaga o tempo contado sem confirmar:** é o que E07-REQ-20 pede. Antes do épico, perdia-se menos.
- **`gdbus` travado** pode atrasar cada resposta em até 2 s. Lido.
- **Tamanho e dependências:** [Inicio.tsx](../../../../app/web/src/Inicio.tsx) tem 781 linhas, [cronometro.ts](../../../../app/shared/cronometro.ts) 494 e [lembrete.ts](../../../../app/web/src/lembrete.ts) 446. `lembrete.ts` junta título, quatro tipos de aviso, busca e canal entre abas, e R1 e R3 passam por ele. Os ciclos de importação em `shared/` são só de tipos. Não achei regra duplicada entre servidor e tela: as contas ficam em `shared/cronometro.ts`. Conferido por leitura e lista de importações, sem ferramenta de grafo.

## Behavior verification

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

### Decisões conferidas

Li D69 a D100 com o código. As que exercitei fazem o que dizem: D70 a D72, D74 a D84, D87, D89, D91, D93, D94, D96 e D97. As demais só li. Nenhuma contraria decisão do usuário nem invariante. Duas esbarram em requisito do agente: D69 (R1) e D83 (R2).

## Previous-retro follow-through

De [epic-caderno-de-erros-retrospective.md](../epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md):

- **"Responder R2, R3, R4 e conferir a D66"** (usuário): sem evidência de resposta. As três perguntas continuam em [deferred-work.md](../../deferred-work.md).
- **"Tratar os adiados de `deferred-work.md`"** (decisor e construtor): os do épico 6 continuam abertos. Os dois do épico 4 escolhidos na D85, lembrete entre abas e mesmo segundo, foram resolvidos na 7.1.
- **"Decisão sobre fila deve ser testada com o mesmo caso repetido"** (decisor): sem caso neste épico.

## Action items

Todos propostos; nada foi aplicado.

1. **Decidir e corrigir o R1**, com teste de uma só falha ao reabrir, registro nesse instante e aviso do fim verdadeiro. Responsáveis: decisor e construtor.
2. **Decidir e corrigir o R2**, com os três casos da tabela como e2e. Responsáveis: decisor e construtor.
3. **Corrigir o R3** junto do R1. Responsável: construtor.
4. **Marcar D71, D75, D86 e D88 como alteradas (R4)**. Responsável: decisor.
5. **Levar R5, R6 e R7 a `deferred-work.md`**, com o R6 como pergunta ao usuário. Responsável: orquestrador.
6. **Processo:** risco declarado no plano deve citar o requisito que contraria e o efeito que fica gravado. O R1 passou como "aparece por cerca de 1 min". Responsável: construtor.
7. **Processo:** decisão que altera outra deve marcar a antiga no mesmo commit. Responsável: decisor.

## Decision records

Nenhuma proposta. As escolhas difíceis de reverter (ler o uso no GNOME, estado no servidor, esquema 8 e valor reservado de `sinal_em`) já estão em `decisoes-autonomas.md` (D69, D80, D82 e D93) e em `decisao-tecnologia-e-dados.md`.

## Acceptance verdict

**Aceito com itens abertos** (`accepted-with-open-items`), por critérios declarados.

- Os cinco itens de `Done when` foram vistos no app. Os três tickets estão construídos, e INV-10 foi mantida.
- Os requisitos valem no uso normal, também com as três histórias juntas.
- R1 e R2 descumprem requisitos só depois de uma falha: leitura do GNOME ou gravação sem resposta. Não impedem o uso, mas podem gravar tempo errado, e por isso devem ser corrigidos antes de fechar o épico.

## Open questions

- O usuário deve conferir as decisões marcadas "revisar": D70, D74 a D76, D78 a D80, D83, D93 e D97.
- R6: em Pomodoro, "Eu estava estudando" deve continuar disponível depois da pausa automática?
- R2: até quando vale o tempo do primeiro envio que falhou?

## Assumptions

- `epic-cronometro` foi resolvido pelo slug para esta pasta. `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Cada item de ação é proposta.
- O código do épico começa em `a438148`; os commits anteriores, desde `26a90cf`, só têm documentos.
- Itens que uma decisão manda foram tratados como aceitos, salvo quando esbarram num requisito.
