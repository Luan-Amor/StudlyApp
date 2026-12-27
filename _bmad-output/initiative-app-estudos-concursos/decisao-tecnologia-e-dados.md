---
title: "Decisão: tecnologia e modelo de dados do app"
status: final
created: 2026-12-23
ticket: _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/tickets/story-decidir-tecnologia-e-modelo-de-dados-do-app.md
covers: [E01-REQ-01]
invariants: [INV-12]
schema_version: 8
---

# Decisão: tecnologia e modelo de dados do app

Backlink: [iniciativa](initiative-app-estudos-concursos.md) · [glossário](glossary.md).

Contrato que os épicos 1 a 7 adotam. O esquema executável é [`app/server/db/schema.sql`](../../app/server/db/schema.sql); se este registro e o esquema divergirem, corrija os dois na mesma mudança.

**Status: final.** Aprovado pelo usuário em 2026-12-23.

## Tecnologia escolhida

**Opção A — Node 24 + TypeScript no servidor, SQLite embutido do Node (`node:sqlite`), telas em React + Vite.** Escolha do usuário em 2026-12-23.

| Peça | Escolha |
| --- | --- |
| Servidor | Node 24, `node:http` puro, sem framework. TypeScript roda direto no Node (remoção de tipos), sem passo de build. |
| Dados | SQLite pelo módulo `node:sqlite` do próprio Node: um arquivo no computador, sem servidor de banco. |
| Telas | React + Vite. `npm start` gera as telas e o servidor as serve prontas, junto com `/api/*`. |
| Testes | `node --test` no servidor, com banco em arquivo temporário. Playwright entra na história 1.2. |
| Rede | Servidor ouve só em `127.0.0.1`. Nada de nuvem, CDN ou fonte externa: fonte do sistema (DESIGN.md). |

**Motivo:** uma linguagem só (TypeScript) do banco à tela; o Node 24 já está instalado e traz SQLite embutido, então não há serviço nem binário extra para instalar; React + Vite comportam as telas interativas do cadastro (árvore do edital, semana-tipo, abas com "não salvo"); tudo roda com a rede desligada depois do `npm install`.

### Opções descartadas

| Opção | Prós | Contras | Por que não |
| --- | --- | --- | --- |
| B — Python/FastAPI + HTMX | Servidor simples; HTMX dispensa build das telas | Duas linguagens (Python + HTML/JS); árvore do edital e abas com estado local ficam trabalhosas em HTMX | O cadastro é interativo demais para HTMX sem JS próprio |
| C — Só navegador, IndexedDB | Nenhum servidor; abre como página | Dados presos a um perfil de navegador (limpar dados apaga tudo); backup e consultas mais difíceis | Risco de perder os registros que medem o OKR-1 |

## Como iniciar

Requisitos: Linux com Node 24.2 ou mais novo (`import.meta.main`) e npm.

```sh
cd app
npm install   # uma vez, com rede
npm start     # gera as telas e sobe o app
```

O app abre em **http://localhost:5317**, sem login nem conta. Outra porta: `PORT=5400 npm start`. Se a porta estiver ocupada, o app diz `Porta 5317 ocupada; rode com PORT=<outra>` e sai com erro.

## Onde ficam os dados

- Arquivo `studly.db` em `$XDG_DATA_HOME/studlyapp/` — padrão `~/.local/share/studlyapp/studly.db`.
- `STUDLY_DB=/caminho/arquivo.db` usa outro arquivo.
- Se o arquivo não existir, o app o cria vazio com o esquema completo. Reabrir o app reabre o mesmo arquivo; nada é apagado.
- Backup: com o app fechado, copie `studly.db` junto com `studly.db-wal` e `studly.db-shm`, se existirem (o banco usa WAL; copiar só o `.db` pode perder dados após uma queda).
- Versão do esquema em `PRAGMA user_version` (hoje `8`). Um arquivo de versão anterior é migrado na abertura, numa transação que só acrescenta tabelas e colunas. Um arquivo de versão mais nova que o app é recusado com mensagem.

## Modelo de dados

Convenções: `id` inteiro em toda tabela; datas `AAAA-MM-DD`; data e hora ISO 8601 local `AAAA-MM-DDTHH:MM:SS`; minutos como inteiros. Chaves estrangeiras ligadas (`PRAGMA foreign_keys = ON`).

```mermaid
erDiagram
  materia ||--o{ assunto : tem
  assunto ||--o{ topico : tem
  ciclo ||--o{ bloco_planejado : "tem"
  materia ||--o{ bloco_planejado : "planeja"
  assunto |o--o{ bloco_planejado : "planeja"
  bloco_planejado |o--o{ registro_bloco : "registra"
  assunto ||--o{ registro_bloco : "estudado em"
  topico |o--o{ registro_bloco : "estudado em"
  bloco_planejado |o--o{ cronometro : "conta"
  cronometro ||--o{ pausa : tem
```

`prova`, `cadastro`, `faixa_horario`, `limite_dia` e `caderno` não se ligam às demais.

### Edital: `materia` → `assunto` → `topico` (épico 1)

| Tabela | Campo | Tipo | Regra |
| --- | --- | --- | --- |
| materia | nome | texto | obrigatório |
| materia | peso | real | > 0; nulo enquanto não informado (o primeiro acesso salva campo a campo) |
| materia | faixa_base | 0/1 | 1 = faixa base (doses diárias); 0 = específica (rotação) |
| materia | ordem | inteiro | ordem na lista |
| assunto | materia_id, nome, ordem | — | apagar a matéria apaga os assuntos |
| topico | assunto_id, nome, ordem | — | apagar o assunto apaga os tópicos |
| materia, assunto, topico | retirado_em | data e hora | quando o item saiu do edital (esquema 5); nulo = está no edital |

**Excluir do edital (história 4.1).** Ao salvar o edital, o item que não veio é apagado se nada mais depende dele; senão, fica guardado como retirado, com a data da primeira retirada. Na mesma transação, nesta ordem:

1. **Blocos:** saem todos os da matéria excluída, nos três estados; os pendentes de assunto excluído ficam sem assunto.
2. **Tópico:** fica guardado se tem registro.
3. **Assunto:** fica guardado se tem registro, tópico guardado ou bloco feito ou em andamento.
4. **Matéria:** fica guardada se ainda tem assunto guardado.

Item retirado não aparece em tela alguma nem entra em faltas, pesos, prioridade ou ciclo: `lerCadastro` só lê `retirado_em` nulo. Salvar o edital com o id dele limpa `retirado_em`, e os registros voltam a valer; a matéria que volta não recupera os blocos apagados, e o `bloco_id` dos registros deles continua nulo; um item novo com o mesmo nome não herda nada. Item retirado que perdeu o último vínculo é apagado no salvamento seguinte do edital. Nenhum registro é apagado, e o banco continua a recusar a exclusão direta de assunto ou tópico com registros (`RESTRICT`). A revisão de assunto retirado some do caderno e volta com ele (história 6.1).

### Data da prova: `prova` (épico 1)

Linha única (`id = 1`). `data` nula enquanto não informada.

### Estado do cadastro: `cadastro` (épico 1)

Linha única (`id = 1`), criada com o banco. `concluido_em` **nulo = cadastro não concluído**: o app abre no passo 1. Preenchido com data e hora quando o usuário conclui o cadastro.

### Semana-tipo: `faixa_horario` (épico 1)

| Campo | Tipo | Regra |
| --- | --- | --- |
| tipo | texto | `trabalho`, `curso` ou `sono` |
| dia_semana | inteiro | 0 = domingo … 6 = sábado; o dia em que a faixa **começa** |
| inicio_min | inteiro | minutos desde 00:00 (0–1439) |
| fim_min | inteiro | 0–1439. **`fim_min < inicio_min` = termina no dia seguinte**; `fim_min = inicio_min` é recusado; terminar à meia-noite grava `fim_min = 0` |

Exemplo: sono de sexta 23:00 às 07:00 → `dia_semana = 5, inicio_min = 1380, fim_min = 420`; pertence à sexta e cobre também o sábado (regra "um dia tem sono quando qualquer parte de uma faixa cai nele", EXPERIENCE.md). A tela mostra essa faixa em dois pedaços. Domingo continua na segunda.

Sobreposição e sono obrigatório nos sete dias são regras de negócio da história 1.2, não do esquema.

### Limite de estudo por dia: `limite_dia` (épico 2, esquema 2)

| Campo | Tipo | Regra |
| --- | --- | --- |
| dia_semana | inteiro | chave; 0 = domingo … 6 = sábado |
| minutos | inteiro | 0–1440; 0 = dia sem estudo |

Dia sem linha = limite ainda não informado. Tempo de estudo do dia = o menor entre o limite e o tempo livre da semana-tipo; é calculado, não gravado.

### Ciclo: `ciclo` e `bloco_planejado` (épico 2)

`ciclo` (esquema 3) tem uma linha por ciclo; a de maior `id` é o atual. `registro_ate` guarda o maior `registro_bloco.id` no momento em que o ciclo foi gerado (0 = nenhum): registro posterior só muda a prioridade no ciclo seguinte.

`bloco_ate` (esquema 6; agente, D31) guarda o maior `bloco_planejado.id` de antes de criar os blocos do ciclo. Serve para corrigir um registro que gerou ciclo: os pendentes de id maior nasceram com ele, e os outros já existiam. 0 = não se sabe: ciclo de banco migrado, ou edição que mudou algo que o ciclo lê. Mudar só a data da prova não o zera.

| Campo | Tipo | Regra |
| --- | --- | --- |
| faixa | texto | `base` ou `especifica` |
| materia_id | inteiro | obrigatório |
| assunto_id | inteiro | opcional |
| atividade | texto | `questoes`, `resumo`, `revisao`, `leitura`, `aula` |
| duracao_min | inteiro | > 0 |
| ordem | inteiro | posição no ciclo; bloco não feito continua na sequência (INV-9) |
| estado | texto | `pendente`, `em_andamento`, `feito` |
| dia | data | dia planejado (esquema 2); nulo = o bloco está na sequência, mas não cabe até a data da prova |
| leitura_min | inteiro | ≥ 0 (esquema 2); minutos iniciais de leitura ou resumo; > 0 = assunto novo |
| ciclo_id | inteiro | ciclo a que o bloco pertence (esquema 3); base que sobra passa para o ciclo seguinte |
| iniciado_em | data e hora | início do bloco (esquema 4); nulo enquanto pendente. O épico 4 o mantém ao passar para `feito` e o copia para o registro. Em andamento sem hora é aceito: o app não inventa uma |

O 1º ciclo é gravado na mesma transação que conclui o cadastro, ou na que salva os limites que faltavam num cadastro já concluído. O número de questões não é gravado: sai da duração (÷ 3, entre 10 e 20). Todo bloco do ciclo é gravado com `atividade = 'questoes'`.

O ciclo ao longo do tempo (história 2.2). Quem muda o estado de um bloco ou lê o ciclo passa antes por `atualizarCiclo` (`app/server/ciclo.ts`):

- **Atraso:** se há pendente com `dia` anterior a hoje, os pendentes são distribuídos de novo a partir de hoje, na mesma ordem em cada faixa, com `dia`, `ordem`, `duracao_min` e `leitura_min` recalculados.
- **Edição:** salvar edital ou semana-tipo com mudança em matéria, peso, faixa, assunto ou tempo de estudo apaga os pendentes e os gera de novo, na mesma transação. Blocos `feito` e `em_andamento` ficam e contam na rotação.
- **Fim:** o ciclo termina quando não há bloco específico em aberto; no ciclo só da base, quando não há bloco algum em aberto. Enquanto a última específica está em andamento, cada dia recebe a dose da base. Edição feita depois do fim gera o ciclo seguinte, em vez de esticar o que terminou.
- **Limites da prioridade:** uma específica recebe no máximo 10 blocos por ciclo, ou a razão entre o maior e o menor peso, se for maior. Na base, o acerto limpo conta no máximo 90%.
- **Base entre ciclos:** o rodízio da base continua de um ciclo para o outro, então um ciclo pode começar por uma matéria da base que não é a de maior prioridade. O ciclo só da base tem 7 dias, contando os já feitos.
- **Assunto:** no empate de acerto limpo, o assunto nunca visto antes do ciclo vem primeiro; depois, a ordem do edital.
- **Exclusão:** excluir a matéria apaga todos os blocos dela, inclusive os feitos e o em andamento, mesmo que ela fique guardada como retirada. Bloco feito ou em andamento de assunto retirado mantém o `assunto_id`; na tela inicial, o que está em andamento mostra "Assunto retirado do edital".

Começar e desfazer o início (história 3.1, `app/server/proximo.ts`). A conferência e a gravação ficam na mesma transação, com uma só leitura do relógio:

- **Um por vez:** só um bloco fica `em_andamento`. Se houver mais de um, por gravação direta, vale o de menor `ordem`. Ele continua assim depois da virada do dia e do fechamento do app.
- **Começar:** muda só `estado` e `iniciado_em`; `dia`, duração, leitura e ordem ficam como planejados, mesmo num bloco adiantado. Só começa se matéria, assunto, duração e leitura mostrados na tela forem os do próximo bloco. Repetir o pedido mantém a primeira hora.
- **Desfazer:** confere `id` e `iniciado_em`, volta o bloco a `pendente` com `iniciado_em` nulo e replaneja os pendentes. Sem mudança no dia nem no cadastro, eles ficam iguais aos de antes; senão, salvo nos casos do item seguinte, o bloco volta como o primeiro da sua faixa, com dia e duração recalculados. Se não couber até a data da prova, volta sem dia e ganha um quando ela for adiada.
- **Desfazer depois de editar:** o bloco larga o assunto retirado. Se o assunto saiu do edital, a matéria trocou de faixa ou a faixa não cabe mais em nenhum dia da semana, os pendentes são refeitos como numa edição.

### Registro de fim de bloco: `registro_bloco` (épico 4)

| Campo | Tipo | Regra |
| --- | --- | --- |
| bloco_id | inteiro | bloco planejado de origem; opcional; fica nulo quando o bloco é apagado com a matéria |
| assunto_id | inteiro | obrigatório |
| topico_id | inteiro | opcional; o tópico escolhido ou o único do assunto; nulo = o assunto todo, ou assunto sem tópico |
| atividade | texto | mesmas de `bloco_planejado` |
| tempo_tipo | texto | `ativo` (questões, resumo, revisão) ou `passivo` (leitura, aula); o banco recusa combinação errada (INV-10) |
| iniciado_em | data e hora | início do bloco; se ele não tem hora, a de salvar o registro |
| minutos | inteiro | ≥ 0 |
| refeitas, refeitas_certas | inteiros | questões erradas refeitas na revisão; não decidem nada (INV-3) |
| novas, novas_certas | inteiros | questões novas; certas ≤ feitas |
| novas_chutes | inteiro | acertos marcados como chute antes do gabarito (INV-1); ≤ certas |
| novas_consultadas | inteiro | acertos com consulta (não são acerto limpo, INV-2); chutes + consultadas ≤ certas |
| ajustado | 0/1 | 0 = tempo contado pelo cronômetro e aceito sem mudança (épico 7); 1 = informado ou mudado à mão, e todo registro sem cronômetro |

Registrar o fim do bloco (história 4.2, `app/server/registro.ts`; decisões do agente em `tickets/epic-registro-de-bloco/decisoes-autonomas.md`). A conferência, os registros e a mudança no ciclo ficam na mesma transação: grava tudo ou nada.

- **Sessão (D2):** os registros gravados de uma vez, com o mesmo `bloco_id` e o mesmo `iniciado_em`. É um registro, ou dois quando o bloco começou por leitura ou resumo e teve questões: primeiro o de `leitura` ou `resumo`, com zero questões, depois o de `questoes`. O tempo total é dividido na proporção planejada (`leitura_min` ÷ `duracao_min`). Só leitura ou só resumo grava um registro, com o tempo todo.
- **Tópico (D1):** o registro pede o tópico só se o assunto tem dois ou mais, com "O assunto todo" (nulo) já escolhido.
- **Concluído (D21):** com 10 ou mais novas, o bloco passa a `feito` e mantém dia, duração, leitura, ordem e início. O tempo do dia continua a usar a duração planejada, não os minutos reais. Única exceção (D41): se o bloco foi apagado com a matéria, saem os minutos gravados da sessão, no dia em que ela começou e na faixa da matéria, mesmo que a matéria volte ao edital.
- **Parcial (D8):** com menos de 10 novas, os registros ficam, e o bloco volta a `pendente` como o primeiro da sua faixa; se houve leitura ou resumo, volta com `leitura_min = 0`. Os minutos reais saem do tempo da faixa (a do bloco ou, se ele foi apagado, a da matéria) no dia em que ele começou. Parciais não se somam, mas entram no acerto limpo da prioridade. Bloco de assunto retirado do edital não volta.
- **Ordem (D21):** os registros entram antes de o ciclo ser posto em dia, então o ciclo seguinte já os vê na prioridade.
- **Pedido repetido (D15, D26, D29):** a sessão gravada é achada por `iniciado_em`, com `bloco_id` igual ou nulo; em bloco sem hora, pelo último registro com esse `bloco_id`. O app devolve o resumo dela e não grava outra. Com `soConferir`, o pedido só procura a sessão e nunca grava (D30). Com `ajustado` 0 na sessão gravada e `tempoContado` no pedido, o tempo não entra na comparação (D102).

- **Tempo do cronômetro (D83):** a tela diz, em `tempoContado`, se o usuário não mexeu no campo. Se ela tem cronômetro e `tempoContado` é verdadeiro, o servidor grava o menor entre o tempo enviado e os minutos inteiros que ele mesmo contou (no mínimo 1), com `ajustado` 0 nos dois registros da sessão. Senão, grava o tempo enviado, com 1 (D102).
- **Parar o cronômetro (D80):** na mesma transação, a pausa aberta termina na hora de salvar, e `cronometro.parado_em` recebe essa hora, se ainda estava nulo.

Corrigir o registro recém-salvo (história 4.3; D17, D31 a D34). "Corrigir registro", no resumo, apaga a sessão e devolve o bloco a `em_andamento` com o mesmo `iniciado_em`, tudo ou nada; o formulário reabre com os valores que estavam gravados. Até salvar de novo, o registro não existe e o dia pode deixar de contar.

- **Quando vale (D34):** só para a última sessão gravada, com o bloco ainda no ciclo e nenhum outro em andamento. Senão, nada muda e a tela avisa. Bloco sem hora de início não se corrige. Repetir o pedido devolve o bloco já em andamento.
- **Concluído:** o bloco mantém o plano; só o estado muda.
- **Cronômetro (D89):** nada muda nele: `parado_em` continua preenchido, e o bloco volta pausado desde essa hora, ou terminado. O `ajustado` anterior volta com os outros valores: era 0 e o tempo não mudou, continua 0; senão, 1.
- **Parcial (D32, D33):** duração, leitura e dia de antes vêm da aba que registrou, porque o banco não os guarda. Os outros blocos não mudam; podem sobrar blocos da base a mais no fim da base. Se uma edição refez os pendentes, o bloco não existe mais e a correção é recusada.
- **Ciclo gerado pelo registro (D31):** todo ciclo com `registro_ate` maior ou igual ao menor id da sessão é retirado. Os pendentes de id até `bloco_ate` voltam ao ciclo anterior, com os mesmos ids, e os de id maior são apagados. Com `bloco_ate` 0, os pendentes são refeitos conforme o cadastro atual, menos no ciclo só da base, em que gerar criaria dias que não existiam.

### Cronômetro do bloco: `cronometro` e `pausa` (épico 7, esquema 8)

O cronômetro é opcional: bloco sem ele não tem linha nenhuma. O banco guarda só fatos, e o tempo contado não é gravado: sai do início, das pausas e da duração do bloco, em `app/shared/cronometro.ts`, que o servidor e a tela usam igual.

| Tabela | Campo | Tipo | Regra |
| --- | --- | --- | --- |
| cronometro | bloco_id | inteiro | bloco contado; fica nulo quando o bloco registrado é apagado com a matéria |
| cronometro | iniciado_em | data e hora | o mesmo do bloco e do registro; com `bloco_id`, identifica a sessão e não se repete |
| cronometro | modo | texto | `simples` ou `pomodoro` |
| cronometro | foco_min, pausa_min | inteiros | > 0 em `pomodoro`; nulos em `simples` |
| cronometro | sinal_em | data e hora | último uso conhecido do computador; nasce com o início − 1 s. Igual ao início = começado na versão 7.1, uso nunca lido (D93) |
| cronometro | parado_em | data e hora | quando o registro o parou; com o bloco de novo em andamento, espera "Continuar" |
| pausa | cronometro_id | inteiro | apagar o cronômetro apaga as pausas |
| pausa | tipo | texto | `manual`, `inatividade` ou `pomodoro` |
| pausa | inicio_em, fim_em | data e hora | fim ≥ início; fim nulo = pausa aberta, no máximo uma por cronômetro |
| pausa | devolvida | 0/1 | 1 = o tempo voltou a contar; só em pausa de inatividade já fechada |

- **Contado:** tempo desde o início menos as pausas fechadas não devolvidas, medido até a pausa aberta, até `parado_em` ou até agora; entre 0 e a duração do bloco. A pausa `pomodoro` é gravada já com o fim, no futuro: dela, desconta-se só a parte que passou. Ao chegar à duração, o cronômetro termina.
- **Começar:** a linha entra na transação que começa o bloco. Repetir o pedido mantém a hora e o modo.
- **Pausar e continuar:** conferem o bloco e o início. Pedido repetido ou atrasado só devolve o estado. A pausa nunca começa antes do início nem do fim da anterior, e nunca termina antes de começar, mesmo com o relógio atrasado.
- **Continuar depois de corrigir (D89):** grava uma pausa `manual` de `parado_em` até agora e limpa `parado_em`. Salvar de novo sem continuar não grava pausa.
- **Inatividade (D69, D70, D72):** o servidor lê do GNOME, por `gdbus`, só há quanto tempo o computador está sem uso. Com 5 min ou mais desde o último sinal, o início ou o fim da última pausa (o que for mais tarde), grava uma pausa `inatividade` que começa ali, salvo se o cronômetro terminar antes dos 5 min. Com menos de 30 min, ela termina no primeiro sinal de uma leitura que deu certo; com 30 min ou mais, só em "Continuar" ou "Eu estava estudando". App fechado ou computador suspenso seguem a mesma regra, na primeira leitura da volta.
- **Leituras (D96):** a cada 30 s, e também 4 min 59 s e 5 min depois do ponto de onde se mede e 29 min 59 s depois do começo da pausa por inatividade aberta. Em Pomodoro, também na hora de cada troca; durante a pausa `pomodoro` gravada, nenhuma até o fim dela. Nenhuma sem cronômetro, com pausa `manual` aberta, com `parado_em` preenchido ou com o cronômetro terminado. A leitura que falha é repetida uma vez, na hora; depois de três falhas seguidas, há uma só tentativa, até uma dar certo. Leitura que falha nunca termina uma pausa por inatividade (D101). Só abre uma, desde o ponto de onde se mede, se passaram 5 min ou mais desde esse ponto e desde a leitura anterior, certa ou não, feita desde que o app abriu; a hora dessa leitura fica só em memória (D105, D108). Senão, as duas primeiras falhas não mudam o sinal. A pausa aberta por uma falha é provisória: a primeira leitura certa deixa as mesmas pausas que daria sem a falha, e para isso pode mudar o começo dela, com o mesmo `id`, ou apagá-la (D109, D110). Um clique ou o registro a torna definitiva (D111). Com três falhas seguidas e nenhuma pausa aberta, a hora de cada leitura vale como sinal, e o painel avisa que não há detecção. A contagem de falhas não vai ao banco nem recomeça em outro bloco.
- **Devolver (D71, D94):** "Eu estava estudando" grava `devolvida` = 1 na última pausa, se for `inatividade` e ainda não devolvida; se estava aberta, termina na hora do clique. O tempo volta a contar, até a duração do bloco, sem mudar o `ajustado` nem `parado_em`.
- **Cronômetro da versão 7.1 (D93):** ela gravava `sinal_em` igual ao início e não lia o uso. Por isso esse valor é reservado: a primeira leitura só o troca pela hora dela, sem criar pausa. A partir da 7.2, `sinal_em` nasce 1 s antes do início e nunca é gravado igual a ele. O 1 s não muda o tempo contado.
- **Focos do Pomodoro (D78, D79):** `foco_min` = 25 e `pausa_min` = 5, gravados ao começar, também quando o bloco cabe em um foco só. Os focos somam a duração do bloco, e as pausas ficam por fora. Há uma troca a cada `foco_min` contados, só se ainda faltarem 10 min ou mais; a sobra menor se junta ao último foco.
- **Troca (D88, D98):** a pausa `pomodoro` começa na hora em que o contado chega à troca e dura `pausa_min`. Ainda falta a troca cujo contado é maior que o contado no começo da última pausa `pomodoro`; sem nenhuma, faltam todas. Quem grava é a leitura do uso, um clique do cronômetro ou o registro, nunca a consulta da tela; até lá, as contas supõem gravada a pausa cuja hora já chegou, e dão o mesmo resultado. A leitura segue a ordem dos fatos: se os 5 min sem uso se completam até a troca, vale a inatividade. O número do foco e o fim previsto, que soma as pausas por vir, também são calculados.
- **Troca no clique (D97, D98):** se "Eu estava estudando" ou "Continuar" deixam o contado depois de uma troca que falta, uma só pausa `pomodoro` começa na hora do clique, na mesma transação, e vale por todas as trocas passadas. Com `parado_em` preenchido, devolver não grava nenhuma.
- **Troca sem pausa (D97):** pausa `pomodoro` com início igual ao fim quer dizer que um foco acabou sem descanso, porque o tempo devolvido deixou menos de 10 min por contar ou terminou o cronômetro. Também é o que fica se "Voltar ao foco" for acionado no segundo em que a pausa começou. Não soma tempo nem aparece na tela.
- **Voltar ao foco (E07-REQ-35):** termina na hora do clique a pausa `pomodoro` em curso, e vale como uso do computador. Registrar durante ela também a termina, antes de gravar `parado_em`.
- **Desfazer o início** apaga o cronômetro e as pausas. **Excluir a matéria** apaga o do bloco em andamento; o de uma sessão já registrada fica, sem bloco.
- **Horas (INV-10):** pausa nunca entra em `registro_bloco`, nas horas de "Minhas entregas" nem no tempo usado do dia, que continua a gastar a duração planejada.
- **Mesmo segundo (D85):** começar um bloco que já tem registro com início igual ou posterior a agora grava o maior desses inícios mais 1 segundo, com ou sem cronômetro.

### Caderno de erros: calculado dos registros (épico 6, esquema 7)

O caderno não é gravado: `app/shared/caderno.ts` o calcula de `registro_bloco`, em ordem de `iniciado_em` e `id`. Corrigir um registro, retirar um assunto do edital ou trazê-lo de volta acerta o caderno sem gravar mais nada.

- **Entrada:** registro com erro ou chute em questões novas, ou com `novas` ≥ 10 e menos de 70% de acerto limpo → degrau 1, revisão no dia seguinte ao início do bloco.
- **Já no caderno, bloco normal:** com `novas` ≥ 10 e menos de 70%, volta ao degrau 1; senão, nada muda.
- **Já no caderno, `atividade = 'revisao'`:** com `novas` ≥ 10, avança 1 → 7 → 30 → sai com 70% ou mais e volta a 1 abaixo disso; com menos de 10, nada muda.

**Fazer a revisão (história 6.2).** A revisão que espera há mais tempo é o próximo bloco, antes do ciclo; a espera conta do vencimento ou, se depois dele houve revisão curta, da última curta. Ela só entra em `bloco_planejado` ao começar, com `atividade = 'revisao'`, `ciclo_id` nulo e `ordem` 0, e nunca fica `pendente`: desfazer o início apaga a linha, e registrar a passa a `feito`, com qualquer número de novas. Ela não entra na sequência do ciclo, mas o tempo dela sai do tempo do dia antes de o ciclo dividir o resto (história 6.3): com 60 min ou mais, as de hoje ocupam até metade dele; de 45 a 59, 30 min; de 15 a 44, o dia todo. As que não cabem passam para o próximo dia de estudo; a adiantada é gravada com o `dia` de destino e gasta a duração planejada nele, e a curta gasta os minutos gravados, no dia em que começou. A dose não é gravada: sai do tempo do dia, dos registros e do que já foi gasto. O registro é um só, com `refeitas` e `refeitas_certas`.

`caderno` tem uma linha (`id = 1`), criada na abertura que traz o esquema 7. `registro_ate` guarda o maior `registro_bloco.id` daquele momento (0 = nenhum). Dos registros até ele, só o último com questões novas de cada assunto conta. Corrigir uma sessão do histórico recua esse limite, porque o banco reaproveita os ids apagados.

`caderno_erro` (`assunto_id`, `degrau`, `proxima_revisao`, `entrou_em`, `saiu_em`) existe desde o esquema 1, nunca foi usada e continua vazia: a migração não apaga nada.

## Termos do glossário no modelo

Os termos calculados não têm coluna: saem dos dados acima, como descrito.

| Termo | Onde fica |
| --- | --- |
| Acerto limpo | Calculado de `registro_bloco`: (`novas_certas` − `novas_chutes` − `novas_consultadas`) ÷ `novas`. Só questões novas (INV-3). |
| Chute | Campo `registro_bloco.novas_chutes`; conta como erro e leva o assunto ao caderno (INV-1). |
| Bloco concluído | Calculado de `registro_bloco`: `novas` ≥ 10 no bloco (INV-5). Abaixo disso não conta nem aplica o limiar. |
| Ritmo | Calculado de: blocos concluídos por semana (`registro_bloco`) vs. blocos necessários até `prova.data` para cobrir os `topico` ainda não fechados. |
| Tempo ativo / passivo | Campo `registro_bloco.tempo_tipo` (+ `atividade`, `minutos`). Validade da leitura calculada de `registro_bloco` do mesmo `assunto_id`: uma leitura conta como estudo válido quando existe um registro de `id` maior, desse assunto, de `resumo` ou de `questoes` com `novas` ≥ 1, começado até 7 dias depois da data da leitura, com o 7º dia incluído (agente, D20). Leitura no dia 1: questões no dia 8 validam; no dia 9, não. Nenhuma tela usa esta regra ainda. |
| Prioridade | Calculado de: `materia.peso` × (1 − acerto limpo da matéria). |
| Tópico fechado | Calculado de `registro_bloco`: acerto limpo ≥ 70% nas novas (INV-4) do **último** registro com `novas` ≥ 10 (INV-5; usuário, 2026-12-24); estar no caderno não muda isso (INV-7; usuário, 2026-12-24). Alimenta a barra "% do edital fechado". **Contrato para o épico 5:** os registros de um tópico são os com o `topico_id` dele mais os do assunto dele com `topico_id` nulo (agente, D1); vale o mais recente deles. Assunto sem tópico no edital conta como um tópico, com todos os registros do assunto, inclusive os de tópicos retirados (usuário, 2026-12-24). A conta única fica em `app/shared/entregas.ts`. Na barra, o peso da matéria é dividido por igual entre os tópicos dela. Exemplo: assunto com 3 tópicos, "O assunto todo", 14 novas e 10 limpas (71%): os três fecham, até que um registro mais novo de um deles fique abaixo de 70%. |
| Revisão | `registro_bloco` com `atividade = 'revisao'`: `refeitas`/`refeitas_certas` e depois `novas`. Só as novas decidem. O filtro de erros do QConcursos é só indicado na tela. |
| Degraus da revisão | Calculado de `registro_bloco` em `app/shared/caderno.ts`: 1 → 7 → 30, depois sai. Abaixo de 70% volta a 1 (INV-6). |
| Faixa base / específicas | Campo `materia.faixa_base` e `bloco_planejado.faixa`. |

Outros termos da iniciativa: edital = `materia`/`assunto`/`topico`; data da prova = `prova`; semana-tipo = `faixa_horario`; limite de estudo por dia = `limite_dia`; ciclo = `ciclo` e `bloco_planejado`; **dias estudados (OKR-1)** = calculado de: dias distintos de `registro_bloco.iniciado_em` com pelo menos um bloco concluído, em qualquer janela. Um bloco que cruza a meia-noite conta só no dia em que começou (data de `iniciado_em`). Concluído = registro com `novas` ≥ 10; os extremos da janela contam. Registro de assunto retirado do edital também conta. Confere-se em `GET /api/dias-estudados?de=AAAA-MM-DD&ate=AAAA-MM-DD`, que devolve `total` e `dias` (D11).

## Dois modos de salvar (EXPERIENCE.md)

O modelo serve aos dois sem mudança:

- **Primeiro acesso, campo a campo:** cada valor válido vira um `UPDATE`/`INSERT` próprio; colunas que podem faltar durante o cadastro (`materia.peso`, `prova.data`) aceitam nulo, e `cadastro.concluido_em` nulo marca o cadastro como incompleto.
- **Edição, aba inteira:** "Salvar" grava a aba numa única transação; se algo for recusado, nada da aba é gravado.

## Fora do modelo (INV-12)

Nenhuma tabela ou coluna guarda leitura automática, raspagem ou importação do QConcursos. Os resultados entram só por registro manual em `registro_bloco`. Um teste automático confere isso nos nomes do esquema.

## Aprovação

- [x] Aprovado pelo usuário em: 2026-12-23.
