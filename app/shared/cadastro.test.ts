import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  conflitos,
  dataErro,
  dataPorExtenso,
  diasSemSono,
  faixaErro,
  faltas,
  hojeLocal,
  minutos,
  minutosLivres,
  participacoes,
  pesoErro,
  rotuloFaixa,
  segmentos,
  sobreposicoes,
  terminaNoDiaSeguinte,
  textoConflito,
  textoFaltaSono,
  type Faixa,
} from './cadastro.ts';

const H = (s: string) => minutos(s)!;
const F = (tipo: Faixa['tipo'], dia: number, de: string, ate: string): Faixa => ({ tipo, dia, inicio: H(de), fim: H(ate) });
const DOM = 0, SEG = 1, SEX = 5, SAB = 6;

test('peso: vazio, zero, negativo e texto recusados com o texto de Voice and Tone', () => {
  assert.equal(pesoErro(''), 'Informe o peso. Copie do edital o número de questões ou de pontos da matéria.');
  assert.equal(pesoErro('  '), pesoErro(null));
  assert.equal(pesoErro('0'), 'O peso precisa ser maior que zero.');
  assert.equal(pesoErro('-1'), 'O peso precisa ser maior que zero.');
  assert.equal(pesoErro('−1'), 'O peso precisa ser maior que zero.');
  assert.equal(pesoErro(0), 'O peso precisa ser maior que zero.');
  assert.equal(pesoErro('abc'), 'O peso precisa ser um número, como 20 ou 1,5.');
  assert.equal(pesoErro('1,5,2'), 'O peso precisa ser um número, como 20 ou 1,5.');
  assert.equal(pesoErro('Infinity'), 'O peso precisa ser um número, como 20 ou 1,5.');
  assert.equal(pesoErro('20'), '');
  assert.equal(pesoErro('1,5'), '');
  assert.equal(pesoErro('1.5'), '');
  assert.equal(pesoErro(2), '');
});

test('participação: só pesos válidos entram na soma', () => {
  assert.deepEqual(participacoes(['20', '10', '0', '']), [67, 33, null, null]);
  assert.deepEqual(participacoes(['', 'x']), [null, null]);
});

test('data: hoje aceita, ontem recusada com a data no texto', () => {
  const hoje = '2026-12-23';
  assert.equal(dataErro('2026-12-23', hoje), '');
  assert.equal(dataErro('2027-06-12', hoje), '');
  assert.equal(
    dataErro('2026-12-22', hoje),
    'Essa data já passou (22/12/2026). Informe a data de hoje ou uma data futura.',
  );
  assert.equal(dataErro(null, hoje), 'Informe a data da prova.');
  assert.notEqual(dataErro('2026-02-30', hoje), '');
  assert.match(dataPorExtenso('2026-12-23', hoje), /: é hoje$/);
  assert.match(dataPorExtenso('2026-12-24', hoje), /quinta-feira, 24 de dezembro de 2026: falta 1 dia$/);
  assert.match(dataPorExtenso('2027-01-02', hoje), /: faltam 10 dias$/);
  assert.match(hojeLocal(new Date(2026, 0, 5, 23, 59)), /^2026-01-05$/);
});

test('madrugada: fim menor que início termina no dia seguinte e vira dois pedaços', () => {
  const sono = F('sono', DOM, '23:00', '07:00');
  assert.equal(terminaNoDiaSeguinte(sono.inicio, sono.fim), true);
  assert.deepEqual(segmentos(sono), [
    { dia: DOM, de: 1380, ate: 1440 },
    { dia: SEG, de: 0, ate: 420 },
  ]);
  // Sábado continua no domingo.
  assert.deepEqual(segmentos(F('sono', SAB, '23:00', '07:00'))[1], { dia: DOM, de: 0, ate: 420 });
  // Terminar à meia-noite: um pedaço só, sem "dia seguinte".
  const meia = F('curso', SEG, '20:00', '00:00');
  assert.equal(terminaNoDiaSeguinte(meia.inicio, meia.fim), false);
  assert.deepEqual(segmentos(meia), [{ dia: SEG, de: 1200, ate: 1440 }]);
  assert.equal(faixaErro(F('sono', SEG, '07:00', '07:00')), 'O início e o fim são iguais. Mude um dos dois.');
  assert.equal(faixaErro(sono), '');
});

test('sobreposição: 08–17 × 16–19 na segunda, com o texto de cada par', () => {
  const trabalho = F('trabalho', SEG, '08:00', '17:00');
  const curso = F('curso', SEG, '16:00', '19:00');
  const c = conflitos([curso], [trabalho]);
  assert.equal(c.length, 1);
  assert.equal(
    textoConflito(c[0]),
    'Curso de segunda, 16:00–19:00 bate com Trabalho de segunda, 08:00–17:00.',
  );
  assert.equal(rotuloFaixa(trabalho), 'Trabalho de segunda, 08:00–17:00');
});

test('sobreposição: sono de domingo 23–07 bate com trabalho de segunda 06–15', () => {
  const sono = F('sono', DOM, '23:00', '07:00');
  const trabalho = F('trabalho', SEG, '06:00', '15:00');
  assert.equal(conflitos([trabalho], [sono]).length, 1);
  assert.equal(sobreposicoes([sono, trabalho]).length, 1);
  // Volta da semana: sono de sábado 23–07 bate com trabalho de domingo 06:00.
  assert.equal(conflitos([F('trabalho', DOM, '06:00', '10:00')], [F('sono', SAB, '23:00', '07:00')]).length, 1);
});

test('sobreposição: faixas que só se encostam (17:00/17:00) não conflitam; mesmo tipo conflita', () => {
  assert.equal(conflitos([F('curso', SEG, '17:00', '19:00')], [F('trabalho', SEG, '08:00', '17:00')]).length, 0);
  assert.equal(conflitos([F('trabalho', SEG, '07:00', '08:00')], [F('sono', DOM, '23:00', '07:00')]).length, 0);
  assert.equal(conflitos([F('trabalho', SEG, '10:00', '12:00')], [F('trabalho', SEG, '08:00', '11:00')]).length, 1);
  // As próprias novas também se conferem.
  assert.equal(conflitos([F('sono', SEG, '20:00', '10:00'), F('trabalho', 2, '08:00', '09:00')], []).length, 1);
});

test('sono: sábado 00:30 coberto pelo sono de sexta; textos de falta', () => {
  const semana = [SEG, 2, 3, 4, SEX].map((d) => F('sono', d, '23:00', '07:00'));
  // Sono de sexta 23–07 cobre sexta e sábado: falta só domingo.
  assert.deepEqual(diasSemSono(semana), [DOM]);
  // Sono só de segunda a sexta, terminando antes da meia-noite: faltam sábado e domingo.
  const curtos = [SEG, 2, 3, 4, SEX].map((d) => F('sono', d, '21:00', '23:59'));
  assert.deepEqual(diasSemSono(curtos), [SAB, DOM]);
  assert.equal(textoFaltaSono(diasSemSono(curtos)), 'Falta o sono em: sábado, domingo.');
  assert.equal(textoFaltaSono(diasSemSono([])), 'Falta o sono dos sete dias.');
  // Quem dorme sábado só depois da meia-noite (sono de domingo 00:30) tem sábado coberto pela sexta.
  assert.deepEqual(diasSemSono([...semana, F('sono', DOM, '00:30', '08:00')]), []);
});

test('horas livres por dia contam os pedaços que caem no dia', () => {
  const semana = [F('sono', DOM, '23:00', '07:00'), F('trabalho', SEG, '08:00', '17:00')];
  assert.equal(minutosLivres(semana, SEG), 1440 - 420 - 540);
  assert.equal(minutosLivres(semana, DOM), 1440 - 60);
});

test('faltas: matéria sem tópico, peso, data e sono, com alvo de cada uma', () => {
  const hoje = '2026-12-23';
  const c = {
    edital: [
      { nome: 'Língua Portuguesa', peso: '20', assuntos: [{ topicos: [{}] }] },
      { nome: 'Raciocínio Lógico', peso: '', assuntos: [] },
      { nome: 'Direito', peso: '0', assuntos: [{ topicos: [] }] },
    ],
    prova: '2026-12-22',
    semana: [SEG, 2, 3, 4, SEX].map((d) => F('sono', d, '21:00', '23:00')),
  };
  const f = faltas(c, hoje);
  assert.deepEqual(
    f.map((x) => x.texto),
    [
      'Raciocínio Lógico: falta o peso.',
      'Raciocínio Lógico: falta pelo menos um tópico.',
      'Direito: o peso informado não é válido.',
      'Direito: falta pelo menos um tópico.',
      'Data da prova: a data informada já passou.',
      'Falta o sono em: sábado, domingo.',
    ],
  );
  assert.deepEqual(f[1].alvo, { aba: 'edital', campo: 'topico', materia: 1 });
  assert.deepEqual(f[5].alvo, { aba: 'semana', dias: [SAB, DOM] });
  // Por aba: só a aba pedida.
  assert.deepEqual(faltas(c, hoje, 'prova').map((x) => x.texto), ['Data da prova: a data informada já passou.']);
  assert.deepEqual(faltas({ edital: [], prova: null, semana: [] }, hoje).map((x) => x.texto), [
    'Edital: cadastre pelo menos uma matéria com um tópico.',
    'Data da prova: falta informar.',
    'Falta o sono dos sete dias.',
  ]);
});
