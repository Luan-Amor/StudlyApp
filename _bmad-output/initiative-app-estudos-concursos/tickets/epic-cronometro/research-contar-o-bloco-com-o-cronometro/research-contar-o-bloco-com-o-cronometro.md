---
title: 'Pesquisa: Contar o bloco com o cronômetro'
type: codebase
ticket: '1'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro'
commit: '9aaaaef66c38bfb4de387c71662775a92bea3355'
status: final
created: '2026-12-25'
---

# Pesquisa: Contar o bloco com o cronômetro

Caminhos a partir de `app/`. **Medido** = rodado em 2026-12-25 num protótipo descartável, fora do repositório, com bancos temporários. O resto foi lido no código ou é sugestão, e está dito quando é.

## Recomendação

Sem dependência nova, sem rota de leitura nova e, nesta história, sem timer no servidor. O servidor grava só fatos (início, pausas, `parado_em`); o contado sai de **uma função pura em `shared/`**, usada pelos dois lados.

1. **Banco:** o SQL da D80 no fim de `schema.sql` e `SCHEMA_VERSION = 8`. Nada em `MIGRACOES`.
2. **`shared/cronometro.ts` (novo):** `contado(cronometro, inicio, duracao, agora)` em segundos, o fim previsto, os minutos do registro e os textos.
3. **`server/cronometro.ts` (novo):** ler, pausar, continuar, parar, apagar e somar pausas. `emAndamento` (`server/proximo.ts:22`) devolve `cronometro` **só quando existe**: os testes de hoje, que comparam o estado inteiro, continuam iguais.
4. **Relógio:** `start({ agora?: () => Date })`, repassado a `createHandler`. Os e2e novos sobem `e2e/servidor-relogio.ts`, que muda a hora por mensagem entre processos (IPC).
5. **Telas:** `useLembrete` é o dono do cronômetro vivo e da busca de 10 s, porque vale em todas as telas. `Inicio` tira o bloco de `tela`, como hoje, e o cronômetro do lembrete. Isso cumpre a D87: a outra aba tira o cronômetro sem mexer no painel nem no digitado.

Medido com os itens 1 a 4 e o aviso entre abas (D85), sem as telas do cronômetro: typecheck limpo; 312 testes de unidade; os 179 e2e de hoje; e 7 testes próprios do protótipo. O único teste atual que precisou mudar foi `EXPECTED_TABLES` (`server/index.test.ts:19`), que ganha `cronometro` e `pausa`.

**Não prototipado:** contagem, título, notificações, campo de tempo, D87 na tela e busca de 10 s.

## Código existente

### Migração
- `openDb` (`server/db/open.ts:44`) roda `schema.sql`, migrações e `user_version` numa transação só. Tabela nova entra pelo `CREATE TABLE IF NOT EXISTS`, como o `caderno` no esquema 7.
- Medido, com um banco 7 criado pelo código atual (cadastro, ciclo, registro e bloco em andamento): todas as linhas e o SQL das tabelas antigas ficam iguais, também ao reabrir; `integrity_check` e `foreign_key_check` limpos; o bloco segue em andamento, sem cronômetro. Com falha provocada no meio, volta tudo ao 7, sem `cronometro`.
- Medido: os `CHECK` e o índice de pausa aberta recusam Pomodoro sem minutos, simples com minutos, segunda pausa aberta e pausa manual devolvida.
- Guardar o `schema.sql` atual como `schema-v7.fixture.sql` **antes** de mudá-lo. Modelo do teste: `server/ciclo.test.ts:620`. Popular com SQL: `salvarEdital` novo já exige a tabela `cronometro`.
- O app antigo recusa o banco 8 com mensagem (`open.ts:54`): voltar de versão não é possível. É a regra atual.

### Servidor: onde mexer

| Ponto | O que fazer |
| --- | --- |
| `comecar`, `proximo.ts:111` | Aceitar `cronometro` ausente ou `'simples'`; outro valor dá nulo (400), sem começar. Inserir na mesma transação. Repetir já devolve o estado na linha 120, e por isso mantém hora e modo |
| Início (R9), `proximo.ts:125` e `:130` | Se `MAX(iniciado_em)` dos registros do bloco for igual ou posterior a agora, usar esse máximo + 1 s |
| `desfazer`, `proximo.ts:140` | Apagar o cronômetro **antes** do `DELETE` da revisão (149) ou de `devolverBloco`: depois, `bloco_id` já é nulo |
| `registrar`, `registro.ts:181` | Decidir `ajustado` e gravar `parado_em = COALESCE(parado_em, agora)` antes de `devolverBloco` (233), que pode mudar a duração do bloco parcial |
| `lerSessao`, `resumoDe`, `registro.ts:79` e `:147` | Trazer `ajustado` e a soma das pausas. Procurar o cronômetro como a sessão: início e (`bloco_id` igual ou nulo) |
| `corrigir`, `registro.ts:244` | Não mexer em `parado_em` (D89); devolver o `ajustado` anterior em `corrigido` **e** em `Resumo.corrigir` |
| `tirarAusentes`, `cadastro.ts:222` | Apagar o cronômetro do bloco em andamento antes de `semBlocos` |
| `ACOES`, `index.ts:145` | Entram `/api/proximo/pausar` e `/continuar`, com um aviso novo em `AvisoProximo` |

`GET /api/proximo` com bloco em andamento: menos de 1 ms por leitura e nenhuma linha gravada (medido, 200 leituras num banco pequeno). Serve para a busca de 10 s.

### Relógio do servidor
- Hoje a hora real entra em `index.ts:139, 156, 162, 194 e 202` e, por valor padrão, em `salvarEdital`, `salvarProva`, `salvarSemana` e `concluir` (`cadastro.ts:238, 346, 373, 417`; chamadas em `index.ts:119 e 129`). Trocar **todas**: esquecer o cadastro mistura dois "hoje" no mesmo teste.
- Medido: `subir(dbPath, hora)` lança `e2e/servidor-relogio.ts` com `stdio: [..., 'ipc']`; `send({ agora })` espera a confirmação. Começar às 14:05, pausar às 14:20, **reiniciar** e continuar às 14:27 gravou exatamente 14:20–14:27, numa data de 2027.
- Manter `server/index.ts` como padrão da fixture: os e2e atuais continuam a testar a entrada real. O arquivo novo precisa tratar `SIGTERM` e `disconnect`.
- Nos testes, acertar **primeiro o servidor** e depois avançar a página: os timers dela fazem pedidos. Um só auxiliar para os dois relógios evita erro de ordem.

### Lembrete e abas
- `lembrete.ts:13`: `Conhecido.fim` é fixo. Com cronômetro, vem do estado atual e não existe em pausa.
- `:168`: `conferirEdital` sai cedo se esta aba não conhece bloco. O aviso às outras abas (D85) tem de sair **antes** desse retorno.
- Medido: uma mensagem sem bloco, `mudou`, enviada em Começar e ao salvar o edital, faz a outra aba reler e aplicar o estado. A aba B, aberta antes, ganhou o título do lembrete e manteve o painel "Próximo bloco".

### Tela e registro
- `Inicio.tsx:193`, `:395` e `:428` usam `fimPrevisto`, que ignora os segundos (`shared/proximo.ts:102`). O cronômetro conta segundos; não mudar a função do bloco sem cronômetro.
- `api.comecar` (`web/src/api.ts:321`) escolhe os campos um a um: sem incluir o novo, ele se perde em silêncio.
- Rascunho (`Registro.tsx:25`): `tempo: null` = segue o relógio. Falta distinguir "fixo sem o usuário mexer" (falha no envio, corrigir) de "digitado". Sugestão: `contado?: boolean` ao lado do texto; rascunho antigo, sem ele, vale como digitado.
- Reaproveitar: `.chips` (`Registro.tsx:260`), `.sr` (`styles.css:48`), `agir` (clique duplo, foco e falha, `Inicio.tsx:228`) e `refAvisar` (foco de botão que some, `:214`).
- `decisao-tecnologia-e-dados.md:58` e `:183` mudam junto.

### Testes que cobrem a área
`server/registro.test.ts`, `proximo.test.ts`, `ciclo.test.ts` (migração), `excluir.test.ts`; `e2e/lembrete`, `registro` e `proximo`. O e2e do lembrete leva cerca de 50 s; os 179, cerca de 3 min em dois processos.

## O que a internet diz

- **Aba escondida:** depois de 5 min escondida e em silêncio, o Chrome verifica timers encadeados uma vez por minuto. Sustenta os 60 s da D77 e a regra de nunca somar segundos. https://developer.chrome.com/blog/timer-throttling-in-chrome-88
- **Congelamento:** desde o Chrome 133, com a Economia de energia ativa, uma aba escondida há mais de 5 min e com uso alto de CPU pode ser congelada. A página não lista notificações como exceção. https://developer.chrome.com/blog/freezing-on-energy-saver.md.txt
- **Descarte de abas:** a Economia de memória pode desativar abas; notificações da página e formulário preenchido em parte estão entre o que pode impedir. https://support.google.com/chrome/answer/12929150
- **Playwright (1.66.1 aqui):** o relógio é do contexto e vale para todas as abas. `fastForward` dispara cada timer vencido no máximo uma vez; `runFor` dispara todos. Para "a região só muda nos dois cliques", usar `runFor`. https://playwright.dev/docs/api/class-clock
- **Node 24:** `stdio: 'ipc'` habilita `send()`; ouvir `message` mantém o filho vivo, daí tratar `disconnect`. https://nodejs.org/docs/latest-v24.x/api/child_process.html
- **SQLite (3.50.4 aqui):** nulos são distintos em índice único, então vários cronômetros sem bloco convivem. https://www.sqlite.org/lang_createindex.html Índice único parcial garante uma pausa aberta por cronômetro. https://www.sqlite.org/partialindex.html `foreign_keys` vale por conexão; `openDb` já liga. https://www.sqlite.org/foreignkeys.html
- **`role="timer"`:** `aria-live` implícito desligado; não é lido a cada segundo. https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/timer_role

## Armadilhas

1. **Apagar cronômetro só por `bloco_id` perde dados.** Um bloco parcial recomeçado tem dois: o da sessão registrada e o atual. Apagar sempre por bloco **e** início. Medido: excluir a matéria com a segunda sessão aberta guardou a primeira, com a pausa.
2. **Relógio atrasado derruba o pedido.** `CHECK (fim_em >= inicio_em)` lança erro ao fechar a pausa. Gravar `MAX(inicio_em, agora)`, em Continuar e em Registrar.
3. **Notificação desarmada cedo demais.** `ver` faz `armado = false` antes de conferir no servidor (`lembrete.ts:120`). Se outra aba pausou e esta ainda não sabia, a conferência traz "pausado": não notificar e **armar de novo**, ou o fim verdadeiro passa em silêncio.
4. **A busca não pode parar quando o bloco sai.** `aplicar` põe `bloco.current = null` (`:139`), e a D87 pede que o cronômetro reapareça. Continuar enquanto a tela inicial mostrar um bloco que tinha cronômetro.
5. **`voltou` não basta com cronômetro.** Hoje só reativa o que a aba já tinha (`:187`); `parado_em` e pausas podem ter mudado. Reler o estado, mas só com cronômetro: sem ele, um e2e exige zero buscas (`e2e/lembrete.spec.ts:756`).
6. **Resposta fora de ordem.** Uma busca enviada logo depois de Pausar pode ser lida antes e ter número maior; `aplicar` descartaria a resposta de Pausar. Não buscar com ação em envio.
7. **Contagem no `App`.** `useLembrete` vive no `App`: um `setState` por segundo redesenharia o cadastro inteiro. Contagem em componente próprio e título escrito direto; estado só quando muda a situação.
8. **Tempo no formulário quando o bloco sai.** Sem cronômetro, `Registro.tsx:168` cairia em `tempoPronto`, e o número saltaria. Guardar o último valor mostrado.
9. **`localStorage` só ao marcar.** Gravar o padrão ao abrir quebra `e2e/lembrete.spec.ts:864`, que exige os dois armazenamentos vazios.
10. **Tag da notificação:** a D77 inclui o acontecimento; sem cronômetro, título e tag ficam exatamente iguais, porque o e2e os compara.
11. **R9 com relógio atrasado:** se o computador voltou 2 h, o início próprio fica 2 h no futuro e a contagem espera em 56:00. É o que E07-REQ-23 e E07-REQ-07 mandam; não inventar outra regra.

## Não encontrado

**Para o `epico-decisor` (muda texto visível):**

- **P1 — Pausa de outro dia.** "Cronômetro pausado por você às 14:20." visto no dia seguinte parece ser de hoje, e E07-REQ-06 prevê esse caso. Sugestão: "pausado por você ontem, às 14:20" e "em 23/12, às 14:20", como a linha de horário.
- **P2 — Fim no dia seguinte ao de hoje.** Só o cronômetro permite começar ontem, continuar hoje às 23:50 e terminar amanhã às 00:20. "Começou ontem, às 14:05. Fim previsto: 00:20." não diz o dia. Sugestão: acrescentar " de amanhã" só nesse caso.

**Limites sem decisão a tomar:**

- Os 60 s de E07-REQ-12 e o aviso de fim não são garantidos em aba congelada ou descartada pelo Chrome. O contado não se perde: a aba se acerta ao voltar. Não testei congelamento, descarte nem a redução real de timers.
- Não testei leitor de tela real nem banco do usuário.
