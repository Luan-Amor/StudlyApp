---
epic: epic-caderno-de-erros
date: 2026-12-24
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Pagar a dívida, caderno de erros com revisão espaçada

> **Segunda revisão, 2026-12-24, no commit `4e5fb8b`.** O [ticket 6.4](tickets/bug-revisao-que-sempre-fica-curta-trava-as-outras-vencidas.md) resolveu R1 (D66), R9 e a segunda parte do R7 (D68). Não achei regressão, e nada pede correção agora. R2, R3 e R4 são perguntas ao usuário, junto com a D66. O resto está em [deferred-work.md](../../deferred-work.md) ou aceito. O que não traz a marca "segunda revisão" vem da primeira e não foi refeito.

## Epic summary

- **Épico:** [epic-caderno-de-erros.md](epic-caderno-de-erros.md) (épico 6, CAP-6, risco high, sem OKR), revisado no commit `d00f672` e, na segunda revisão, em `4e5fb8b`. Nenhum ticket inacabado; os quatro estão em `built` (construídos, ainda não dados como concluídos).

  | História | Faixa | Commits revisados |
  | --- | --- | --- |
  | 6.1 [Ver no caderno os assuntos com erro](tickets/story-ver-no-caderno-os-assuntos-com-erro.md) (medium, revisão quick) | `87a88e5..1bae316` | `50fa3ed`, `1bae316` |
  | 6.2 [Fazer a revisão vencida](tickets/story-fazer-a-revisao-vencida.md) (high, quatro lentes) | `1bae316..70dba06` | `937d78d`, `70dba06` |
  | 6.3 [Dosar as revisões no dia](tickets/story-dosar-as-revisoes-no-dia-de-estudo.md) (high, quatro lentes) | `e7d8afb..d00f672` | `d00f672` |
  | 6.4 [Revisão curta trava as outras](tickets/bug-revisao-que-sempre-fica-curta-trava-as-outras-vencidas.md) (correção, medium, quatro lentes) | `395d98e..4e5fb8b` | `4e5fb8b` |

- **Corte:** a faixa da 6.2 contém commits do épico 5 (ticket 5.3, `5617066`). Eles não foram revisados; só a convivência foi conferida.
- **`tickets.py trace`:** 26 de 26 requisitos cobertos por histórias, sete invariantes ligadas, três planos ligados (quatro na segunda revisão, sem requisito descoberto). Dá `clean: false` porque os planos da 6.1 e da 6.2 não listam todos os requisitos e documentos de contexto do ticket.
- **Evidência lida:** épico, histórias, planos, D49 a D65, invariantes da iniciativa, partes citadas do épico 2 e do modelo de dados, código de produção do épico e parte dos testes.
- **Não lido:** o documento de pesquisa da 6.3 e os registros das sessões. Por isso não há análise de processo a partir deles.

## Findings

### Corrigir agora

Nada em aberto.

### Resolvidos no ticket 6.4 (segunda revisão)

- **R1 — Uma revisão que sempre fica curta travava todas as outras.** Era média-alta. Resolvido em [caderno.ts](../../../../app/server/caderno.ts) (`lerCaderno`): a curta vai para depois das outras vencidas, sem mudar data nem degrau.
  - **Como era:** `a1`, `b1` e `a2` vencidas, com `a1` sempre com 8 novas em 20 min. Em 7 dias, com T de 60, 120 e 240, a tela só oferecia `a1`.
  - **Agora, com a mesma reprodução:** T de 60 dá `a1`, `b1`, `a2`, `a1`; com T de 120, as três saem até o segundo dia; com 240, no primeiro. Na tela, com T de 60, a ordem dos quatro dias foi a mesma.
  - **Sem fila presa ao contrário:** a espera da curta conta da última tentativa, e as que vencem depois ficam atrás dela.
  - **O que resta, aceito na D66:** o assunto sem 10 questões novas não sai do caderno. Sozinho na fila, gasta a parte das revisões todo dia.
- **R9 — Chute e consulta na decisão dos 70% da revisão.** Resolvido com teste. Repeti as duas quebras numa cópia: sem descontar o chute, falha 1 teste; sem descontar a consulta, falham 2.
- **R7, segunda parte — texto de "Próximas" vazia.** Resolvido. Li a frase nova na tela, e o e2e a confere inteira.

### Pode esperar

Pedem confirmação do usuário:

- **R2 — Com até 60 min por dia, uma parte do estudo quase para.** Gravidade: alta para quem estuda pouco por dia; não é defeito do código. Repeti a conta da D64 com simulação própria: 90 dias, 32 assuntos, erro em todo bloco novo, 85% das revisões boas.

  | T | Pesos (base / específicas) | Minutos de base / específicas | Dias sem matéria nova |
  | --- | --- | --- | --- |
  | 20 | 40 / 60 | 0 / 560 | 62 de 90 |
  | 40 | 40 / 60 | 208 / 312 | 77 de 90 |
  | 60 | 60 / 40 | 2.718 / 72 | 0 |
  | 60 | 40 / 60 | 216 / 2.754 | 0 |
  | 90 | 60 / 40 | 2.457 / 1.638 | 0 |
  | 120 | 40 / 60 | 2.472 / 3.708 | 0 |

  A D64 informa 9% para as específicas no terceiro caso; aqui deu 3%. A conta segue o que o usuário aprovou, mas o efeito é maior que o texto de "Done when" sugere ("a matéria nova continua").
- **R3 — A revisão de um só tópico encerra o assunto inteiro.** Gravidade: média. [caderno.ts:35](../../../../app/shared/caderno.ts) não olha o tópico, e o formulário da revisão oferece o campo. Reproduzido: erro em `t2` (2 de 10) e três revisões só em `t1` (10 de 10) levam o assunto a Encerradas, com `t2` aberto na barra. Só ocorre se a pessoa trocar "O assunto todo" por um tópico. O caderno é por assunto, por requisito; o caso não foi decidido.
- **R4 — Ir mal num bloco normal adia a revisão já vencida.** Gravidade: baixa. Reproduzido: vencida em 15/12, um bloco normal com 1 de 10 a passa para amanhã, e ela perde o atraso. É a letra do E06-REQ-03, aprovada pelo usuário; o efeito sobre as vencidas não aparece em nenhuma decisão.

Defeitos raros ou pequenos:

- **R5 — Corrigir a última sessão do histórico pode criar uma dívida.** Gravidade: baixa. [registro.ts](../../../../app/server/registro.ts) (`corrigir`, `UPDATE caderno`). Reproduzido no servidor: histórico com 5/10 e depois 10/10; corrigir o último e salvar os mesmos números põe o assunto em "A fazer", com data antiga. Veio da correção em `1bae316`. Só ocorre com um registro de antes do esquema 7 corrigido depois, por uma aba que ficou aberta durante a atualização.
- **R6 — Ritmo apertado na revisão de 15 a 29 min.** Gravidade: baixa. Com 15 min, são 5 para refazer e 10 para 10 novas. Resulta do mínimo de 10 novas com o primeiro terço, e aumenta a chance de R1.
- **R7, primeira parte — Resumo.** Gravidade: baixa. O resumo de um bloco normal não diz que o assunto entrou no caderno.
- **R8 — Teclado e atualização (lidos no código, não reproduzidos).** Gravidade: baixa. As abas do caderno não respondem às setas; "Tentar de novo" perde o foco, como R4 do épico 5; "Meu ciclo" não se atualiza ao voltar à janela depois de uma revisão feita em outra aba.

Lacunas de teste (o código está certo hoje):

- **R10 — Outras regras que podem quebrar sem aviso.** Gravidade: baixa. Relato da lente, por mutação numa cópia:
  - o registro exato no limite do histórico;
  - o gasto da revisão concluída cuja matéria foi excluída;
  - a revisão fora do rodízio da base;
  - a volta do bloco para hoje ao corrigir com T de 40;
  - as refeitas quando a resposta de "Corrigir" se perde;
  - o dia só com revisão em `diasEstudados`;
  - o próximo dia com menos de 15 min;
  - a recusa de pedido que só difere em `revisao`;
  - o arredondamento do tempo de refazer;
  - a ordem de "Próximas".
  - Por leitura: a migração usa um banco 7 rebaixado, não um esquema 6 real, e a virada do dia no caderno não tem teste.

### Destino de cada achado (segunda revisão)

| Achado | Gravidade | Destino registrado |
| --- | --- | --- |
| R1, R9, R7 (segunda parte) | — | Resolvidos no ticket 6.4 |
| R2 | Alta para quem estuda pouco por dia | Pergunta ao usuário, em `deferred-work.md` |
| R3 | Média | Pergunta ao usuário, em `deferred-work.md` |
| R4 | Baixa | Pergunta ao usuário, em `deferred-work.md` |
| R5, R7 (primeira parte), R8, R10 | Baixa | `deferred-work.md`; o foco do R8 já estava lá desde o épico 5 |
| R6 | Baixa | Aceito sem conserto (D67): vem das 10 novas e do primeiro terço, aprovados pelo usuário |
| Pendente que mudou ao corrigir um parcial | Não apurada | `deferred-work.md` |

### Só observação

- **Segunda revisão, D66:** o pedido para o usuário conferi-la está nas notas do épico, mas não em `deferred-work.md`, onde estão R2 a R4.
- **Segunda revisão, D51:** o texto dela ainda diz que a curta "volta como a primeira ainda hoje", sem apontar para a D66. Só a D66 e as notas dos tickets dizem que isso mudou.
- **Segunda revisão, "A fazer":** uma revisão atrasada há 6 dias pode aparecer abaixo de outra atrasada há 1, sem explicação na tela. É o efeito aceito na D66.

- **Ciclo de imports:** `cadastro.ts` → `ciclo.ts` → `caderno.ts` → `cadastro.ts`. Funciona, porque só há uso dentro de funções.
- **Duplicação:** a conta de um terço para refazer está em `shared/proximo.ts` e em `MeuCiclo.tsx`.
- **Descartado:** perder a revisão em andamento ao mover o assunto de matéria. Não achei na tela como mover um assunto.

### Decisões conferidas

| Ponto | Conclusão |
| --- | --- |
| D57, dia curto | Não contraria o usuário: segue "pelo menos uma" e os 30 a 60 min aprovados. Relativiza "a matéria nova continua" de "Done when" por nota do agente; falta a confirmação do usuário (R2) |
| D64, faixa com zero | Não contraria: o piso de 15 min e a passagem do tempo à outra faixa são do usuário (E02-REQ-07). No acumulado, a proporção de sempre se perde (R2) |
| D65, peso faltando | Preserva o INV-8 e deixa a soma passar de T. O limite do usuário fala do ciclo, que sozinho não passa. O app recusa salvar assim desde a 5.3; só um banco antigo chega lá |
| INV-8 | D57, D64 e D65 não abrem exceção. O ciclo só vem antes de uma vencida quando a parte das revisões acabou (D51 e D53), o que decorre da metade do dia aprovada |
| Teste do banco v2, `ciclo.test.ts` | Não perdeu força, ganhou. Os registros originais continuam num segundo caso, e os dois conferem também a duração e as revisões |
| D66, ordem das vencidas (segunda revisão) | Respeita o usuário. As decisões dele em [ideas.md](../../brainstorm-app-estudos-concursos/ideas.md) pedem a dívida antes da matéria nova e prioridade para as que não cabem; nenhuma fixa a ordem entre as vencidas. INV-3, INV-5 e INV-8 e a metade do dia não mudam |
| D66, clareza dos documentos (segunda revisão) | Boa. As decisões, a nota do épico e o ticket dizem que o E06-REQ-22 mudou por decisão do agente e que o usuário deve conferir. "Sem aprovação registrada" confere: o requisito entrou como proposta em `87a88e5`, e nenhuma nota de aprovação o cita. As notas das histórias 6.1 a 6.3 trazem "(agente, D66)" |
| Demais decisões | D49 a D56, D58 a D63: o código e os testes lidos fazem o que dizem. Não achei decisão descumprida |

## Behavior verification

App de verdade, com Chrome do sistema, banco temporário, porta livre e relógio simulado a partir de 04/01/2027. Servidores encerrados.

| "Done when" | O que vi |
| --- | --- |
| Erro ou chute entra no caderno | 12 de 14 foi para Próximas, para o dia seguinte. 10 de 10 com 1 chute, corrigido para 10 de 10, não ficou no caderno |
| Vencidas no início da sessão; o resto passa | T de 120 e três vencidas: 30 + 30, base 24, específicas 36, e "1 revisão passa para o próximo dia de estudo.". Depois dos blocos de hoje, a terceira foi oferecida como de amanhã, antes do ciclo de amanhã. A exceção, R1, foi resolvida depois |
| 1 → 7 → 30 e sai; abaixo de 70% volta | 8/10, 7/10 e 9/10 deram 7 dias, 30 dias e "O assunto saiu do caderno de erros."; 6/10 voltou a 1 dia. Refeitas 0 de 6 não mudaram o resultado |
| Três abas | A fazer, Próximas e Encerradas, com "Atrasada há 1 dia" |
| Tópico continua fechado; reabre abaixo de 70% | Barra em 60% com o assunto no caderno; caiu a 0% com a revisão de 6/10 |
| No máximo metade do dia, com matéria nova | T de 60, 120 e 240: 30, 60 e 120 min de revisão. T de 20 e 40: o dia todo é da revisão (D57) |

- **Também:** revisão curta de 20 min volta com 40; dia sem estudo mostra a nota e oferece a revisão de amanhã; 375 px sem rolagem lateral; nenhum erro de página nem pedido externo nos roteiros principais.
- **Convivência com o épico 5:** a barra subiu, caiu e se manteve certa junto com o caderno. O 5.3 só mudou um comentário em `ciclo.ts`.
- **Testes neste commit:** `npm test` 295 de 295 e `typecheck` limpo, rodados por mim. Os e2e (178 de 178) são relato de quem pediu a revisão.
- **Simulações das lentes:** 60 cadastros por 40 dias e 40 por 50 dias, com edições e correções. Nenhum dia passou de T, e reabrir não gravou nada. Ao corrigir registros parciais surgiram diferenças. Uma lente viu só base a mais, que a D32 aceita. A outra, em 3 de 5 casos com edição no meio do bloco, viu mudar também um pendente que já existia; a causa não foi investigada.

**Segunda revisão, em `4e5fb8b`:**

- **Na tela, com T de 60 e três vencidas:** depois da curta, "A fazer" mostrou as outras antes dela, com as datas e o degrau de antes. Nenhum erro de página nem pedido externo.
- **Ordem comparada com a versão anterior:** 240 leituras de cadernos sorteados. Sem revisão curta, resultado idêntico. Com curta, Próximas e Encerradas ficaram iguais, e "A fazer" teve os mesmos itens, só em outra ordem.
- **Dose do dia:** a simulação de R2 com T de 60 e de 120 deu os mesmos minutos.
- **Testes:** `caderno.test.ts` e `dosar.test.ts`, 68 de 68, e `typecheck` limpo, rodados por mim. `npm test` 312 de 312 e e2e 179 de 179 são relato de quem pediu a revisão.

**Não verificado:** peso faltando (D65) na tela; troca real da meia-noite com a tela aberta; leitor de tela; Firefox e Safari; migração do banco real do usuário.

## Previous-retro follow-through

Da [retrospectiva do épico 5](../epic-painel-de-entregas/epic-painel-de-entregas-retrospective.md):

| Item | Responsável | Resultado |
| --- | --- | --- |
| Decidir R3, R4, R6 e R9 | Decisor | Sem evidência encontrada; seguem em [deferred-work.md](../../deferred-work.md) |
| Escrever o teste de R10 | Construtor | Sem evidência encontrada; `concluirCadastro` não mudou neste épico |
| Confirmar a D44 | Usuário | Sem evidência encontrada |
| O que uma decisão deixa para outro épico vai para `deferred-work.md` | Orquestrador | Sem evidência encontrada; o arquivo não mudou desde `1cf4814` |
| História high não fica só com a lente quick | Orquestrador | Feito: 6.2 e 6.3 passaram por quatro lentes |

Os itens do épico 4 ainda abertos (R3, R4, R5, R6, R7 e R8) também seguem em `deferred-work.md`, sem evidência de avanço.

## Action items

Abertos depois da segunda revisão, todos propostos.

1. **Responder R2, R3, R4 e conferir a D66.** Responsável: usuário.
2. **Tratar os adiados de `deferred-work.md`:** R5, R7 (primeira parte), R8, R10 e o pendente que mudou ao corrigir um parcial. Responsáveis: decisor e construtor.
3. **Processo:** decisão sobre fila deve ser testada com o mesmo caso repetido por vários dias. R1 passou porque as simulações sorteavam revisões curtas. A D66 já foi testada assim. Responsável: decisor.

Feitos desde a primeira revisão: decidir e corrigir R1, escrever o teste de R9 e corrigir o texto do R7 (`4e5fb8b`); levar os adiados e as perguntas a `deferred-work.md` (`395d98e`).

## Decision records

Nenhum proposto. O caderno calculado dos registros e a dose não gravada já estão em [decisao-tecnologia-e-dados.md](../../decisao-tecnologia-e-dados.md).

## Acceptance verdict

**accepted-with-open-items**, com critérios declarados. Os seis itens de "Done when" foram vistos funcionando na tela; o último vale com a ressalva da D57. Os 26 requisitos estão cobertos, não há ticket inacabado e nenhuma decisão contraria o usuário.

**Segunda revisão:** R1, que a primeira pedia corrigir antes de encerrar o épico, está resolvido, e nada em aberto pede correção agora. O veredito continua com itens abertos por causa das perguntas ao usuário e dos adiados. Dos adiados apurados, nenhum perde registros nem impede o uso normal; falta apurar o caso do pendente que mudou.

## Open questions

1. Com 60 min por dia ou menos, o usuário aceita que a faixa menor, ou toda a matéria nova, quase pare enquanto houver revisão? (R2, D57 e D64)
2. O usuário confirma que a revisão curta vai para depois das outras vencidas? E o assunto sem 10 questões novas deve poder sair do caderno, com uma exceção ao INV-5? (R1, D66)
3. A revisão deve valer para o assunto todo, sem escolha de tópico? (R3)
4. Ir mal num bloco normal pode adiar para amanhã uma revisão já vencida? (R4)

## Assumptions

- `epic-caderno-de-erros` resolveu para esta pasta; `pending_tickets` vazio.
- O veredito é da máquina, sem decisão humana. Os itens de ação são propostas.
- As três lentes de código rodaram em subagentes. Na primeira revisão, reproduzi R1, R3, R4, R5 e R9 e refiz a conta de R2. R6 a R8 e R10 são relato delas ou leitura.
- Na segunda revisão, apliquei as lentes eu mesmo, sem subagentes, só ao diff da 6.4, que já tinha passado por quatro lentes. R3 a R6, R8 e R10 não foram reproduzidos de novo.
- Nenhum status mudou, e nenhum outro arquivo foi alterado.
