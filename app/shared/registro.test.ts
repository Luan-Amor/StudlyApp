import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  conferir,
  dividirMinutos,
  linhaResumo,
  tempoMinutos,
  tempoPronto,
  textoConta,
  textoResumo,
  type NumerosDigitados,
  type Resumo,
} from './registro.ts';

const BOM: NumerosDigitados = { feitas: '14', certas: '10', chute: '2', consulta: '0', tempo: '42' };
const erros = (d: Partial<NumerosDigitados>) => {
  const r = conferir({ ...BOM, ...d });
  return r.ok ? {} : r.erros;
};
const COM_LEITURA = { duracao: 42, leitura: 14 };
const agora = (d: number, h = 14, min = 5, s = 30) => new Date(2026, 11, d, h, min, s);

test('E04-REQ-02/05: números digitados ou já lidos dão no mesmo; vazio vale 0 onde pode', () => {
  const numeros = { feitas: 14, certas: 10, chute: 2, consulta: 0, tempo: 42 };
  assert.deepEqual(conferir(BOM), { ok: true, numeros });
  assert.deepEqual(conferir(numeros), { ok: true, numeros });
  assert.deepEqual(conferir({ ...BOM, feitas: ' 14 ', consulta: '' }), { ok: true, numeros });
  for (const vazio of ['', null]) {
    assert.deepEqual(conferir({ feitas: '0', certas: vazio, chute: vazio, consulta: vazio, tempo: '42' }), {
      ok: true,
      numeros: { feitas: 0, certas: 0, chute: 0, consulta: 0, tempo: 42 },
    });
  }
});

test('E04-REQ-07: cada recusa, com o texto da história, no campo certo', () => {
  const NEGATIVO = 'O número não pode ser negativo.';
  const INTEIRO = 'Use um número inteiro, como 14.';
  const TEMPO = 'Informe o tempo em minutos, como 42, ou 1h10.';
  const CURTO = 'O tempo precisa ser de pelo menos 1 minuto.';
  const LONGO = 'O máximo é 4 horas por bloco. Confira o tempo.';
  for (const [d, esperado] of [
    [{ feitas: '' }, { feitas: 'Informe quantas questões você fez. Se não fez nenhuma, escreva 0.' }],
    [{ certas: '' }, { certas: 'Informe quantas você acertou. Se não acertou nenhuma, escreva 0.' }],
    [{ chute: '' }, { chute: 'Informe quantos acertos foram no chute. Se nenhum, escreva 0.' }],
    ...(['feitas', 'certas', 'chute', 'consulta'] as const).flatMap((c) => [
      ...['-1', '−2', '-1,5', -3].map((v) => [{ [c]: v }, { [c]: NEGATIVO }]),
      ...['abc', '1,5', '14.0', '1 4', 2.5].map((v) => [{ [c]: v }, { [c]: INTEIRO }]),
    ]),
    [{ feitas: '201' }, { feitas: 'O máximo é 200 questões por bloco. Confira o número.' }],
    [{ certas: '15' }, { certas: 'As certas (15) não podem passar das feitas (14).' }],
    [{ chute: '12' }, { chute: 'Os acertos no chute (12) não podem passar das certas (10).' }],
    [{ consulta: '10' }, { consulta: 'Chute e consulta somam 12, mais que as 10 certas. Se foi chute e consulta, conte só em um.' }],
    ...['', null, 'abc', '1,5', '42.0', 1.5].map((tempo) => [{ tempo }, { tempo: TEMPO }]),
    ...['0', '-5', '- 5', '0 min', 0].map((tempo) => [{ tempo }, { tempo: CURTO }]),
    ...['241', '4h01', 241].map((tempo) => [{ tempo }, { tempo: LONGO }]),
    // Sem número válido nos dois campos, não há comparação; com feitas vazio, só ele é cobrado.
    [{ feitas: 'x', certas: '15' }, { feitas: INTEIRO }],
    [{ certas: 'x', chute: '99' }, { certas: INTEIRO }],
    [{ feitas: '', certas: '', chute: '' }, { feitas: 'Informe quantas questões você fez. Se não fez nenhuma, escreva 0.' }],
    [{ feitas: '0', certas: '3', chute: '' }, { certas: 'As certas (3) não podem passar das feitas (0).' }],
  ] as [Partial<NumerosDigitados>, object][]) {
    assert.deepEqual(erros(d), esperado, JSON.stringify(d));
  }
  assert.deepEqual(erros({ feitas: '200', certas: '200', tempo: '240' }), {});
});

test('E04-REQ-05: formatos do tempo', () => {
  const lidos = ['42', '42 min', '1h', '1h10', '1:10', '1,5h', '240'].map(tempoMinutos);
  assert.deepEqual(lidos, [42, 42, 60, 70, 70, 90, 240]);
});

test('E04-REQ-05: tempo pronto = o menor entre o previsto e o decorrido, no mínimo 1', () => {
  const inicio = '2026-12-23T14:05:59';
  const em = (...a: Parameters<typeof agora>) => tempoPronto(inicio, 42, agora(...a));
  assert.deepEqual([em(23, 14, 35), em(23, 15, 30), em(24)], [30, 42, 42]);
  assert.deepEqual([em(23, 14, 5), em(23, 14, 0)], [1, 1]);
  assert.equal(tempoPronto(null, 42, agora(23)), 42);
});

test('E04-REQ-06 / INV-10: minutos na proporção planejada; uma parte só leva tudo', () => {
  const partes = (...a: [any, number, number]) => dividirMinutos(COM_LEITURA, ...a).map((p) => [p.atividade, p.minutos]);
  assert.deepEqual(partes('leitura', 14, 42), [['leitura', 14], ['questoes', 28]]);
  assert.deepEqual(partes('leitura', 14, 60), [['leitura', 20], ['questoes', 40]]);
  assert.deepEqual(partes('resumo', 14, 30), [['resumo', 10], ['questoes', 20]]);
  assert.deepEqual(partes('leitura', 0, 42), [['leitura', 42]]);
  assert.deepEqual(partes('direto', 0, 42), [['questoes', 42]]);
  assert.deepEqual(partes('leitura', 14, 1), [['questoes', 1]]);
  assert.deepEqual(dividirMinutos({ duracao: 42, leitura: 0 }, 'leitura', 0, 42), [{ atividade: 'questoes', minutos: 42 }]);
});

test('E04-REQ-06: a conta mostra só o que será gravado', () => {
  const conta = (comeco: any, feitas: string, tempo = '42') => textoConta(COM_LEITURA, comeco, feitas, tempo);
  for (const feitas of ['', '14', 'x']) assert.equal(conta('leitura', feitas), 'Leitura: 14 min. Questões: 28 min.');
  assert.equal(conta('resumo', '14'), 'Resumo: 14 min. Questões: 28 min.');
  assert.equal(conta('leitura', '0'), 'Leitura: 42 min.');
  assert.equal(conta('resumo', '0'), 'Resumo: 42 min.');
  for (const c of [conta('direto', '14'), conta('leitura', '14', ''), conta('leitura', '14', '1'), textoConta({ duracao: 42, leitura: 0 }, 'leitura', '14', '42')])
    assert.equal(c, '');
});

const resumo = (r: Partial<Resumo> = {}): Resumo => ({
  materia: 'Raciocínio Lógico',
  assunto: 'Porcentagem',
  dia: '2026-12-23',
  novas: 14,
  certas: 10,
  chutes: 2,
  consultadas: 0,
  diaConta: true,
  ...r,
});

test('E04-REQ-16/20 / INV-1, INV-2: textos do resumo', () => {
  const t = (r: Partial<Resumo>) => textoResumo(resumo(r), agora(23));
  assert.equal(
    t({}),
    'Acerto limpo: 57% (8 de 14). Fora da conta: 2 no chute. Conta como bloco concluído. Hoje conta como dia estudado.',
  );
  assert.match(t({ consultadas: 1 }), /^Acerto limpo: 50% \(7 de 14\)\. Fora da conta: 2 no chute e 1 com consulta\. Conta/);
  assert.match(t({ chutes: 0, consultadas: 1 }), /Fora da conta: 1 com consulta\. /);
  assert.match(t({ novas: 23, certas: 16, chutes: 0 }), /^Acerto limpo: 69% \(16 de 23\)\. Conta/);
  assert.match(t({ novas: 100, certas: 29, chutes: 0 }), /^Acerto limpo: 29% /);
  const parcial = { novas: 7, certas: 4, chutes: 0 };
  const inicio = 'Acerto limpo: 57% (4 de 7). Com menos de 10 questões novas, não conta como bloco concluído.';
  assert.equal(t(parcial), `${inicio} Ele volta para o ciclo. Hoje já conta como dia estudado.`);
  assert.equal(
    t({ ...parcial, assunto: null, diaConta: false }),
    `${inicio} O assunto saiu do edital, então o bloco não volta para o ciclo. Hoje ainda não conta como dia estudado.`,
  );
  const zero = { novas: 0, certas: 0, chutes: 0, diaConta: false };
  assert.equal(
    t(zero),
    'Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado, e o bloco volta para o ciclo. Hoje ainda não conta como dia estudado.',
  );
  assert.equal(
    t({ ...zero, assunto: null }),
    'Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado. O assunto saiu do edital, então o bloco não volta para o ciclo. Hoje ainda não conta como dia estudado.',
  );
});

test('E04-REQ-20: a frase do dia segue o relógio', () => {
  const frase = (d: number, r: Partial<Resumo> = {}) => textoResumo(resumo(r), agora(d)).split('concluído. ')[1];
  assert.equal(frase(24), 'Ontem, 23 de dezembro, conta como dia estudado.');
  assert.equal(frase(25), 'O dia 23 de dezembro conta como dia estudado.');
  assert.equal(frase(22), 'Hoje conta como dia estudado.');
  const parcial = { novas: 7, certas: 4, chutes: 0, diaConta: false };
  assert.equal(frase(24, parcial), 'Ele volta para o ciclo. Ontem, 23 de dezembro, não conta como dia estudado.');
  assert.equal(frase(25, parcial), 'Ele volta para o ciclo. O dia 23 de dezembro não conta como dia estudado.');
});

test('E04-REQ-20: matéria e assunto na linha do resumo; o que saiu do edital não tem nome', () => {
  assert.equal(linhaResumo(resumo()), 'Raciocínio Lógico, Porcentagem');
  assert.equal(linhaResumo(resumo({ assunto: null })), 'Raciocínio Lógico, assunto retirado do edital');
  assert.equal(linhaResumo(resumo({ materia: null, assunto: null })), 'Matéria retirada do edital');
});
