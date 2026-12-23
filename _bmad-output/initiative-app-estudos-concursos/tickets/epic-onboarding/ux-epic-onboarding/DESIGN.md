---
name: App de estudos
description: Tokens visuais mínimos do cadastro, base para as telas dos próximos épicos.
status: final
updated: 2026-12-23
colors:
  canvas: '#EFF4F1'
  surface: '#FFFFFF'
  line: '#BCD0C5'
  line-strong: '#6F8A7C'
  ink: '#17231D'
  muted: '#4C6056'
  primary: '#1F3FA8'
  on-primary: '#FFFFFF'
  selected: '#E6EBFA'
  danger: '#B3261E'
  danger-surface: '#FCEBE9'
  warn: '#7A4B00'
  warn-surface: '#FFF3D9'
  trabalho: '#CBD5E3'
  curso: '#F3D9A4'
  sono: '#D9CFEA'
typography:
  title: { fontFamily: 'system-ui, Noto Sans, Ubuntu, Cantarell, sans-serif', fontSize: 28px, fontWeight: 700, lineHeight: '1.2' }
  heading: { fontSize: 18px, fontWeight: 700, lineHeight: '1.3' }
  body: { fontSize: 16px, fontWeight: 400, lineHeight: '1.5' }
  support: { fontSize: 14px, fontWeight: 400, lineHeight: '1.5' }
rounded:
  DEFAULT: 4px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '6': 24px
  page-max: 1120px
components:
  button: { backgroundColor: '{colors.surface}', textColor: '{colors.ink}', borderColor: '{colors.line-strong}', rounded: '{rounded.DEFAULT}', height: 40px }
  button-primary: { backgroundColor: '{colors.primary}', textColor: '{colors.on-primary}', rounded: '{rounded.DEFAULT}', height: 40px }
  field: { backgroundColor: '{colors.surface}', borderColor: '{colors.line-strong}', rounded: '{rounded.DEFAULT}', height: 40px }
  field-invalid: { borderColor: '{colors.danger}', textColor: '{colors.ink}' }
  step-marker: { backgroundColor: '{colors.surface}', borderColor: '{colors.line-strong}', rounded: '{rounded.full}', size: 28px }
  step-marker-done: { backgroundColor: '{colors.ink}', textColor: '{colors.on-primary}' }
  row-selected: { backgroundColor: '{colors.selected}', borderColor: '{colors.primary}' }
  error-summary: { backgroundColor: '{colors.danger-surface}', borderColor: '{colors.danger}' }
  warning-note: { backgroundColor: '{colors.warn-surface}', textColor: '{colors.warn}' }
---

# App de estudos: base visual

## Brand & Style

A referência é o cartão-resposta de prova: papel claro, linhas finas esverdeadas e tinta escura. A bolinha numerada do passo fica preenchida quando o passo está completo, como no gabarito.

## Colors

- `{colors.primary}` é o azul de caneta. Marca só ação, seleção e foco.
- `{colors.danger}` marca só o que o app recusou. `{colors.warn}` marca avisos que não bloqueiam.
- `{colors.trabalho}`, `{colors.curso}` e `{colors.sono}` aparecem só nas faixas da semana, sempre com o nome escrito.
- `{colors.muted}` é texto de apoio sobre `{colors.canvas}` ou `{colors.surface}`.
- Só há tema claro nesta versão.

## Typography

Fonte do sistema, para o app abrir igual sem rede. Pesos, porcentagens e horários usam algarismos de largura fixa (`tabular-nums`).

## Layout & Spacing

Largura máxima `{spacing.page-max}`. Duas colunas a partir de 901px; abaixo disso, uma coluna.

## Elevation & Depth

Sem sombras. Linhas de 1px separam as áreas.

## Shapes

`{rounded.DEFAULT}` em tudo; `{rounded.full}` só na bolinha do passo.

## Components

- `button-primary`: um por tela, a ação que avança, conclui ou salva.
- `field-invalid`: borda de 2px mais a mensagem escrita logo abaixo.
- `step-marker`: vazio quando falta algo; `step-marker-done` quando completo; anel `{colors.primary}` no passo atual.
- Faixa em conflito: a existente recebe borda contínua de 3px em `{colors.danger}`; a recusada aparece por cima com borda tracejada.

## Do's and Don'ts

- Escreva o erro; não use só a cor.
- Não use verde para "certo": reserve essa decisão para o painel de entregas (épico 5).
