import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fimPrevisto, textoAtividade, textoFiltro, textoHorario, textoNotificacao, textoOutroDia } from './proximo.ts';

const em = (d: number, h: number, min: number, s = 0) => new Date(2026, 11, d, h, min, s);

test('E03-REQ-03 / INV-10: atividade diz o que é ativo e o que é passivo', () => {
  assert.equal(textoAtividade({ duracao: 27, leitura: 0 }), 'Questões (ativo)');
  assert.equal(textoAtividade({ duracao: 42, leitura: 14 }), 'Leitura (passivo) ou resumo (ativo) por 14 min; depois, questões (ativo) por 28 min');
});

test('E03-REQ-02/04: filtro com o assunto; sem assunto, com a matéria', () => {
  assert.equal(textoFiltro({ materia: 'Direito Administrativo', assunto: 'Atos Administrativos', questoes: 14 }), 'Atos Administrativos, 14 questões');
  assert.equal(textoFiltro({ materia: 'Direito Administrativo', assunto: null, questoes: 14 }), 'Direito Administrativo, 14 questões');
});

test('E03-REQ-07: aviso do bloco de outro dia', () => {
  assert.equal(textoOutroDia('2026-12-23', '2026-12-23'), '');
  assert.equal(
    textoOutroDia('2026-12-24', '2026-12-23'),
    'Nada pendente para hoje. Este bloco é de amanhã, quinta-feira, 24 de dezembro. Se quiser, adiante.',
  );
  assert.equal(textoOutroDia('2026-12-26', '2026-12-23'), 'Nada pendente para hoje. Este bloco é de sábado, 26 de dezembro. Se quiser, adiante.');
});

test('E03-REQ-12: horário do bloco começado hoje', () => {
  const t = '2026-12-23T14:05:40';
  assert.equal(textoHorario(t, 56, em(23, 14, 5, 40)), 'Começou às 14:05. Fim previsto: 15:01.');
});

test('E04-REQ-31: no mesmo dia, o horário vai para o passado na hora exata do fim', () => {
  const t = '2026-12-23T14:05:40';
  assert.deepEqual(fimPrevisto(t, 56), em(23, 15, 1));
  assert.equal(textoHorario(t, 56, em(23, 15, 0, 59)), 'Começou às 14:05. Fim previsto: 15:01.');
  assert.equal(textoHorario(t, 56, em(23, 15, 1)), 'Começou às 14:05. O fim previsto era 15:01.');
  assert.equal(textoHorario(t, 56, em(23, 20, 0)), 'Começou às 14:05. O fim previsto era 15:01.');
});

test('E04-REQ-31: fim previsto depois da meia-noite e na virada do ano', () => {
  assert.deepEqual(fimPrevisto('2026-12-23T23:40:30', 40), em(24, 0, 20));
  assert.deepEqual(fimPrevisto('2026-12-23T23:20:00', 40), em(24, 0, 0));
  assert.deepEqual(fimPrevisto('2026-12-31T23:40:00', 40), new Date(2027, 0, 1, 0, 20));
});

test('E04-REQ-32: texto da notificação, com o assunto e com ele retirado do edital', () => {
  assert.equal(textoNotificacao({ materia: 'Raciocínio Lógico', assunto: 'Porcentagem' }), 'Raciocínio Lógico, Porcentagem. Registre o resultado.');
  assert.equal(textoNotificacao({ materia: 'Raciocínio Lógico', assunto: null }), 'Raciocínio Lógico. Registre o resultado.');
});

test('E03-REQ-12: bloco que cruza a meia-noite', () => {
  const t = '2026-12-23T23:40:30';
  const texto = (agora: Date) => textoHorario(t, 40, agora);
  assert.equal(texto(em(23, 23, 50)), 'Começou às 23:40. Fim previsto: 00:20 do dia seguinte.');
  assert.equal(texto(em(24, 0, 10)), 'Começou ontem, às 23:40. Fim previsto: 00:20.');
  assert.equal(texto(em(24, 0, 20, 59)), 'Começou ontem, às 23:40. Fim previsto: 00:20.');
  assert.equal(texto(em(24, 0, 21)), 'Começou ontem, às 23:40.');
  assert.equal(texto(em(24, 0, 30)), 'Começou ontem, às 23:40.');
  // Fim exatamente à meia-noite já é o dia seguinte.
  assert.equal(textoHorario('2026-12-23T23:20:00', 40, em(23, 23, 30)), 'Começou às 23:20. Fim previsto: 00:00 do dia seguinte.');
});

test('E03-REQ-12: começado ontem e antes de ontem', () => {
  assert.equal(textoHorario('2026-12-22T14:05:00', 56, em(23, 9, 0)), 'Começou ontem, às 14:05.');
  assert.equal(textoHorario('2026-12-21T14:05:00', 56, em(23, 9, 0)), 'Começou em 21 de dezembro, às 14:05.');
  assert.equal(textoHorario('2026-12-31T14:05:00', 56, new Date(2027, 0, 1, 9)), 'Começou ontem, às 14:05.');
});
