# Studly

App pessoal de estudos para concursos. Roda no próprio computador (Linux), abre no navegador, sem conta, sem login e sem rede.

## Requisitos

- Linux
- Node 24.2 ou mais novo (traz o SQLite embutido) e npm

## Como iniciar

```sh
cd app
npm install   # só na primeira vez (precisa de rede)
npm start     # gera as telas e sobe o app
```

Abra **http://localhost:5317** no navegador. Para parar: `Ctrl+C`.

- Outra porta: `PORT=5400 npm start`. Se a porta estiver ocupada, o app avisa (`Porta 5317 ocupada; rode com PORT=<outra>`) e sai.
- O app só aceita conexões do próprio computador (`127.0.0.1`) e funciona com a rede desligada.

## Onde ficam os dados

- `~/.local/share/studlyapp/studly.db` (ou `$XDG_DATA_HOME/studlyapp/studly.db`, se a variável existir).
- Outro arquivo: `STUDLY_DB=/caminho/studly.db npm start`.
- Na primeira vez o arquivo é criado vazio. Para fazer backup, feche o app e copie `studly.db` junto com `studly.db-wal` e `studly.db-shm`, se existirem.
- Ao abrir um arquivo de uma versão anterior, o app acrescenta o que falta no banco e mantém seus dados. Um arquivo já aberto pela versão nova não abre mais na antiga.

## Desenvolvimento

```sh
cd app
npm test           # testes do servidor, das regras do cadastro, da montagem do ciclo e da API (node --test)
npm run typecheck  # checagem de tipos
npm run build      # só gera as telas em app/dist/web
npm run test:e2e   # gera as telas e roda os testes ponta a ponta no navegador (Playwright)
```

Os testes ponta a ponta usam o **Google Chrome instalado no sistema** (`/usr/bin/google-chrome`, canal `chrome` do Playwright); nenhum navegador é baixado. Cada teste sobe o servidor de verdade com um banco temporário, então seus dados em `~/.local/share/studlyapp` não são tocados.

As regras do cadastro (peso, data, sobreposição de horários, limite de estudo por dia, faltas para concluir) ficam em `app/shared/cadastro.ts` e valem igual para a tela e para o servidor. A montagem do ciclo de estudos fica em `app/shared/ciclo.ts`, sem depender do banco. `app/server/ciclo.ts` grava o ciclo e o mantém em dia: replaneja o atraso ao abrir "Meu ciclo", refaz os pendentes quando o cadastro muda e gera o ciclo seguinte. A conta dos tópicos fechados e da barra "% do edital fechado" fica em `app/shared/entregas.ts`; os blocos, o acerto limpo e as horas de "Minhas entregas" são somados em `app/server/entregas.ts`. O caderno de erros não é gravado: `app/shared/caderno.ts` o calcula dos registros.

Tecnologia e modelo de dados: [decisao-tecnologia-e-dados.md](_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md).
