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

## Desenvolvimento

```sh
cd app
npm test           # testes do servidor (node --test)
npm run typecheck  # checagem de tipos
npm run build      # só gera as telas em app/dist/web
```

Tecnologia e modelo de dados: [decisao-tecnologia-e-dados.md](_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md).
