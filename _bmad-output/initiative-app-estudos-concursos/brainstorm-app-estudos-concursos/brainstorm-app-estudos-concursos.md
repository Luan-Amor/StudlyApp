---
title: App pessoal de organização de estudos para concursos — Documento de intenção
date: 2026-12-21
source: _bmad-output/brainstorm-app-estudos-concursos/ideas.md
---

# App de estudos para concursos — Intenção

## Contexto e usuário
- Uso estritamente pessoal, não comercial. Um único usuário.
- Trabalha de casa, perto do computador. Não tem Mac.
- Faz um curso preparatório (~3,5 h/dia), que termina tarde, e trabalha logo depois. Precisa de descanso.
- Já assina o QConcursos (banco de questões).
- **Problema:** baixa constância. Causa: falta de plano de estudos → questões aleatórias → nenhuma sensação de progresso → a frequência cai.
- **Job:** ao fechar o app, sentir dever cumprido, com resposta a duas perguntas: "estudei o bastante?" (quantidade) e "estudei bem?" (qualidade = resolver questões sem consultar o material).

## Princípio central: progresso REAL
- **Honesto:** chute = erro; tempo ativo separado do passivo; a revisão avança pelo acerto em questões novas. É o antídoto contra o autoengano (leitura passiva contada como estudo, acerto no chute contado como acerto).
- **Visível:** progresso medido por entregas (blocos, tópicos fechados, % do edital, acerto limpo), não por horas.
- **Sem decisão:** o app elimina a pergunta "o que estudo agora?". Ele rege a rotina (plano → bloco → registro → revisão → progresso).

## Plataforma
- O computador é a plataforma principal: app web local, compatível com Linux, sem loja e sem conta Apple.
- Celular opcional (no máximo, notificações).
- As questões são resolvidas no QConcursos; o app só registra os resultados e aponta o que fazer (ex.: "QConcursos: filtro Atos Administrativos, 20 questões").
- **Sem raspagem de dados** do QConcursos (termos de uso). Registro manual rápido, ou uma exportação oficial se a plataforma oferecer.

## Escopo v1 — MUST (validado)
1. **Onboarding:** edital em árvore (matéria → assunto → tópico), data da prova, semana-tipo (trabalho, curso, sono). Ao final, o app entrega o 1º ciclo.
2. **Ciclo de estudos em 2 faixas, ponderado:** faixa base (Português, Raciocínio Lógico) em doses diárias + faixa de específicas em rotação. Prioridade por peso × (1 − acerto). Atraso só desloca o ciclo, não o quebra.
3. **Tela "Próximo bloco":** uma única coisa na tela (matéria, assunto, atividade, duração) e o botão Começar.
4. **Cronômetro de apoio:** blocos com fim definido, pausa por inatividade, aviso ao parar. É opcional: a verdade do progresso vem das entregas.
5. **Registro de fim de bloco em ~10 s:** assunto, tempo, questões feitas/certas/chutes. Lembrete no fim do bloco previsto.
6. **Caderno de erros com revisão espaçada** (subiu de SHOULD):
   - Revisão = refazer as questões erradas (filtro de erros do QConcursos) e **depois** resolver questões novas do mesmo assunto.
   - Acerto limpo nas questões **novas** ≥ 70% → avança um degrau (1 → 7 → 30 dias); depois do degrau de 30 dias, o assunto sai do caderno.
   - Abaixo de 70% → volta para 1 dia.
   - Chute conta como erro. O acerto nas questões refeitas **não** decide.
   - Cada assunto que sai do caderno é uma vitória mensurável.
   - As revisões vencidas entram como **bloco fixo no início da sessão** ("pague a dívida primeiro"), antes da matéria nova.
   - O tamanho do bloco de revisão depende do **tempo disponível no dia**: de 10 a 20 questões novas por revisão, conforme o tempo. As revisões que não cabem passam para o dia seguinte, **com prioridade**.
7. **Painel de entregas:** blocos concluídos, tópicos fechados, acerto limpo e barra "% do edital fechado" (métrica-mãe, visível em todas as telas). Horas em segundo plano.

## SHOULD — v1.1
- Relatório semanal (desceu de MUST): veredito em uma frase + 3 perguntas (quanto estudei, ativo vs. passivo; quão bem, acerto limpo; estou no ritmo) + 1 ação recomendada. Todo número vem com comparação e significado.
- GPS da aprovação: projeção de cobertura do edital até a prova no ritmo atual.
- Cenários de recuperação de atraso (+tempo/dia, cortar baixo peso, mais fim de semana); o usuário escolhe e o app reescreve o plano.
- Dia mínimo (ex.: 15 min + 5 questões) após um dia perdido + constância tolerante ("dias estudados nos últimos 14"), sem streak que zera.
- Aulas do curso como blocos fixos (tempo passivo), gerando revisão/questões nas 24 h seguintes.

## COULD
Redação semanal cronometrada com nota por critérios · linha do tempo com marcos e "espelho de progresso" · bloqueio de distrações no PC · relatório percepção vs. realidade · botão "travei" (quebra o assunto em partes menores) · mapa de cobertura curso × edital · importação automática do edital (texto → árvore).

## WON'T (agora)
App nativo para iPhone / conta Apple · banco de questões próprio ou raspagem do QConcursos · nota de corte histórica · PDFs dentro do app.

## Definições-chave
- **Acerto limpo:** acerto sem consulta e com certeza. Acerto com consulta ou no chute não conta.
- **Chute = erro:** o grau de confiança é marcado antes do gabarito; acerto no chute conta como erro e vai para o caderno de erros.
- **Bloco concluído:** assunto estudado + N questões feitas. O ritmo é medido em blocos por semana vs. blocos necessários para cobrir o edital até a prova.
- **Tempo ativo vs. passivo:** ativo = questões, resumo, revisão. Passivo = leitura, aulas. Leitura só vira estudo válido se fechada com questões ou um resumo de memória.
- **Prioridade:** peso da matéria no edital × (1 − acerto limpo).
- **Tópico fechado:** acerto limpo ≥ 70% nas questões novas do tópico (mesmo limiar da revisão espaçada). É o que alimenta a barra "% do edital fechado". Se um tópico fechado volta a ter erros e entra no caderno de erros, ele **reabre** e a barra cai até o tópico voltar a ≥ 70% (progresso honesto, sem ilusão).

- **N ajustável (10–20):** a quantidade de questões novas de um bloco, de matéria nova ou de revisão, se ajusta ao tempo disponível, entre 10 e 20. Abaixo de 10, o bloco não conta como concluído e o critério de 70% não vale.
- **Peso das matérias:** vem do edital, informado no cadastro.

## Questões em aberto
Nenhuma: todas foram resolvidas pelo usuário em 2026-12-21.
