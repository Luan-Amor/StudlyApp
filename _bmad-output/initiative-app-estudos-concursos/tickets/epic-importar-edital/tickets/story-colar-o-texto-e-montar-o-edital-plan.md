---
title: "Colar o texto e montar o edital"
ticket: 1
status: blocked
blocked_at: "2026-12-25"
blocked_reason: "intent gap"
---

## Auto Run Result

Status: blocked
Blocking condition: intent gap

Parou no planejamento. Nenhum código foi escrito, então não há `.patch`.

### Pergunta

**Em que ordem aparecem as "Partes do texto que ficaram de fora" quando uma "Observação:" vem logo depois de um título de seção?** A história pede duas coisas incompatíveis no trecho 3 (FCC, TRT da 15ª Região):

- A tabela da etapa 2 (e a D209) diz: "aberto, cada linha na ordem do texto". No texto colado, "CONTEÚDO PROGRAMÁTICO" é a 2ª linha, e "Observação: …", a 3ª e a 4ª.
- A verificação dos E08-REQ-02, 03, 06 a 09 pede "as partes de fora escritas ali, iguais". `exemplos-de-edital.md`, no "Fora" do trecho 3, põe a "Observação: …" (duas linhas) **antes** de "CONTEÚDO PROGRAMÁTICO". O mesmo arquivo define "Fora" como o que aparece na tela.

A regra de desempate (E08-REQ-03, "vale `exemplos-de-edital.md`") fala da D205. A ordem do texto está na própria história e na D209, então ela não resolve o caso.

| Leitura | O que muda |
| --- | --- |
| A. Vale a ordem do texto | No trecho 3, a tela mostra ANEXO III / CONTEÚDO PROGRAMÁTICO / Observação… O "Fora" do trecho 3 precisa ser corrigido: a linha "CONTEÚDO PROGRAMÁTICO" sobe para a 2ª posição. Nada mais muda no contrato |
| B. Vale o exemplo como está | A tela mostra ANEXO III / Observação… / CONTEÚDO PROGRAMÁTICO, fora da ordem do texto. A frase "na ordem do texto" da história precisa de exceção: título pendente entra depois da observação que o segue |
| C. Os dois ao pé da letra | A função devolve a ordem do exemplo, e a tela reordena. O contrato deixa de descrever o que a tela mostra, ao contrário do que o arquivo diz |

### Evidência

- Conferido por script, comparando cada "Fora" com a posição da linha no texto colado: os trechos 1, 2, 4 e 5 e os casos 16, 19 a 24 estão na ordem do texto. Só o trecho 3 não está (linhas 1, 3, 4, 2, 5, 20, 21).
- A causa provável é o protótipo que gerou as árvores: ele segura o título até ver a linha seguinte e, se ela é uma observação, guarda a observação antes. Nenhuma parte da D205 pede essa inversão. Isso favorece a leitura A, mas o contrato é explícito e não cabe a esta execução mudá-lo.

### O que já foi conferido

- As cinco árvores, as contagens e a saída dos 30 casos, contra as sete partes da D205 e contra a D206, a D208 e a D214, por leitura: fora a ordem acima, não achei divergência.
- As afirmações da pesquisa sobre `App.tsx`, `Edital.tsx`, `api.ts` e `ctx.ts` valem no código atual.
- Não achei outra lacuna que mude o resultado visível.
