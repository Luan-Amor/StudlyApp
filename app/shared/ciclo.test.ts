import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dividirBlocos,
  dividirDia,
  dosarRevisoes,
  especificasNaoCabem,
  montarCiclo,
  prioridadeDe,
  questoes,
  type AssuntoCiclo,
  type BlocoMontado,
  type MateriaCiclo,
} from './ciclo.ts';

const HOJE = '2026-12-23'; // quarta-feira
const assunto = (id: number, x: Partial<AssuntoCiclo> = {}): AssuntoCiclo => ({ id, acerto: 0, visto: false, antigo: false, ...x });
const M = (id: number, peso: number, faixaBase: boolean, assuntos = [assunto(id * 10)]): MateriaCiclo => ({
  id,
  peso,
  prioridade: peso,
  faixaBase,
  assuntos,
});
const [PORT, RLM, CONST, ADM, INF] = [1, 2, 3, 4, 5];
// Fora da ordem de prioridade, para a estreia não sair certa por acaso.
const EDITAL = [M(INF, 10, false), M(RLM, 10, true), M(ADM, 20, false), M(PORT, 20, true), M(CONST, 40, false)];
const todoDia = (min: number) => Array<number>(7).fill(min);
const montar = (min: number, materias = EDITAL) => montarCiclo({ materias, tempos: todoDia(min), hoje: HOJE });
const doDia = (b: BlocoMontado[], dia = HOJE) => b.filter((x) => x.dia === dia);
const resumo = (b: BlocoMontado[]) => b.map((x) => [x.faixa, x.duracao, questoes(x.duracao)]);
const contar = (b: BlocoMontado[], id: number) => b.filter((x) => x.materiaId === id).length;

test('E02-REQ-06/08/10: dia de 4 h', () => {
  assert.deepEqual(resumo(doDia(montar(240))), [
    ['base', 36, 12],
    ['base', 36, 12],
    ['especifica', 56, 19],
    ['especifica', 56, 19],
    ['especifica', 56, 19],
  ]);
});

test('E02-REQ-09/10: dia de 1 h', () => {
  assert.deepEqual(resumo(doDia(montar(60))), [
    ['base', 18, 10],
    ['especifica', 42, 14],
  ]);
});

test('E02-REQ-07: piso de 15 min', () => {
  assert.deepEqual(resumo(doDia(montar(40))), [['especifica', 40, 13]]);
  assert.deepEqual(dividirDia(14, EDITAL), { base: 0, especifica: 0 });
  assert.deepEqual(dividirDia(10, EDITAL), { base: 0, especifica: 0 });
  assert.deepEqual(dividirDia(0, EDITAL), { base: 0, especifica: 0 });
  // As duas partes curtas: a maior leva tudo; no empate, a base.
  assert.deepEqual(dividirDia(20, EDITAL), { base: 0, especifica: 20 });
  assert.deepEqual(dividirDia(20, [M(1, 10, true), M(2, 10, false)]), { base: 20, especifica: 0 });
  assert.deepEqual(dividirDia(20, [M(1, 60, true), M(2, 40, false)]), { base: 20, especifica: 0 });
  // Só a parte das específicas abaixo do piso.
  assert.deepEqual(dividirDia(60, [M(1, 60, true), M(2, 10, false)]), { base: 60, especifica: 0 });
  // Exatamente 15 fica.
  assert.deepEqual(dividirDia(50, EDITAL), { base: 15, especifica: 35 });
});

test('E02-REQ-08: menor número de blocos de até 60 min, com diferença de no máximo 1 min', () => {
  for (let parte = 15; parte <= 1440; parte++) {
    const b = dividirBlocos(parte);
    assert.equal(b.length, Math.ceil(parte / 60));
    assert.equal(b.reduce((x, y) => x + y, 0), parte);
    assert.ok(Math.max(...b) <= 60 && Math.max(...b) - Math.min(...b) <= 1 && Math.min(...b) >= 15);
  }
  assert.deepEqual(dividirBlocos(0), []);
});

test('E02-REQ-10: questões entre 10 e 20', () => {
  assert.deepEqual([15, 29, 30, 60].map(questoes), [10, 10, 10, 20]);
});

test('E02-REQ-06: uma faixa só', () => {
  const semBase = montar(60, EDITAL.filter((m) => !m.faixaBase));
  assert.ok(semBase.every((b) => b.faixa === 'especifica' && b.duracao === 60));
  assert.equal(semBase.length, 7);

  const soBase = montar(60, EDITAL.filter((m) => m.faixaBase));
  assert.ok(soBase.every((b) => b.faixa === 'base' && b.duracao === 60));
  assert.equal(new Set(soBase.map((b) => b.dia)).size, 7);
  assert.equal(especificasNaoCabem(EDITAL.filter((m) => m.faixaBase), todoDia(60)), false);
});

test('E02-REQ-06/07: específicas que não cabem em dia algum: 7 dias só com a base', () => {
  const materias = [M(1, 60, true), M(2, 10, false)];
  const b = montar(60, materias);
  assert.ok(b.every((x) => x.faixa === 'base'));
  assert.deepEqual([b[0].dia, b.at(-1)!.dia, b.length], ['2026-12-23', '2026-12-29', 7]);
  assert.equal(especificasNaoCabem(materias, todoDia(60)), true);
  // Um dia longo basta para o ciclo ter a específica.
  const comDomingo = [240, 60, 60, 60, 60, 60, 60];
  assert.equal(especificasNaoCabem(materias, comDomingo), false);
  const c = montarCiclo({ materias, tempos: comDomingo, hoje: HOJE });
  assert.deepEqual(c.filter((x) => x.faixa === 'especifica').map((x) => x.dia), ['2026-12-27']);
});

test('E02-REQ-11/13: 4 Constitucional, 2 Administrativo, 1 Informática, com estreia nessa ordem e base antes', () => {
  for (const min of [40, 60, 90, 240, 600]) {
    const b = montar(min);
    const esp = b.filter((x) => x.faixa === 'especifica').map((x) => x.materiaId);
    assert.deepEqual(esp, [CONST, ADM, CONST, INF, CONST, ADM, CONST]);
    for (const dia of new Set(b.map((x) => x.dia))) {
      const faixas = doDia(b, dia!).map((x) => x.faixa);
      assert.deepEqual(faixas, [...faixas].sort()); // "base" < "especifica"
    }
  }
});

test('E02-REQ-11/13: prioridades que arredondam igual ainda estreiam por prioridade; empate na ordem do edital', () => {
  const b = montar(60, [M(1, 10, false), M(2, 10, false), M(3, 11, false)]);
  assert.deepEqual(b.map((x) => x.materiaId), [3, 1, 2]);
});

test('E02-REQ-12: seis blocos seguidos da base = 4 Português e 2 Raciocínio Lógico, contínuo entre os dias', () => {
  const b = montar(60).filter((x) => x.faixa === 'base').slice(0, 6);
  assert.equal(b.length, 6);
  assert.equal(b[0].materiaId, PORT);
  assert.deepEqual([contar(b, PORT), contar(b, RLM)], [4, 2]);
});

const comAssuntos = (a: AssuntoCiclo[]) => EDITAL.map((m) => (m.id === CONST ? { ...m, assuntos: a } : m));
const assuntosDe = (b: BlocoMontado[]) => b.filter((x) => x.materiaId === CONST).map((x) => x.assuntoId);

test('E02-REQ-14/15: assuntos 1, 2, 3 e 1; com registros, menor acerto limpo primeiro', () => {
  assert.deepEqual(assuntosDe(montar(60, comAssuntos([assunto(1), assunto(2), assunto(3)]))), [1, 2, 3, 1]);
  const comRegistro = [assunto(1, { acerto: 0.8, visto: true }), assunto(2, { acerto: 0.3, visto: true }), assunto(3, { acerto: 0.3, visto: true })];
  assert.deepEqual(assuntosDe(montar(60, comAssuntos(comRegistro))), [2, 3, 1, 2]);
});

test('E02-REQ-16: leitura só no primeiro bloco do assunto novo', () => {
  const b = montar(60).filter((x) => x.materiaId === CONST);
  assert.deepEqual(b.map((x) => [x.duracao, x.leitura]), [[42, 14], [42, 0], [42, 0], [42, 0]]);
  const visto = montar(60, comAssuntos([assunto(1, { visto: true })])).filter((x) => x.materiaId === CONST);
  assert.ok(visto.every((x) => x.leitura === 0));
});

test('E02-REQ-05: começa hoje, segue o tempo de cada dia da semana e pula dia sem estudo', () => {
  const tempos = [0, 60, 0, 60, 0, 240, 10]; // qua 1 h, sex 4 h, seg 1 h
  const b = montarCiclo({ materias: EDITAL, tempos, hoje: HOJE });
  assert.deepEqual([...new Set(b.map((x) => x.dia))], ['2026-12-23', '2026-12-25', '2026-12-28', '2026-12-30', '2027-01-01']);
  // Último dia: só o que falta das específicas; a base recebe a dose normal.
  assert.deepEqual(doDia(b, '2027-01-01').map((x) => [x.faixa, x.duracao]), [['base', 36], ['base', 36], ['especifica', 56]]);
  // Primeiro dia sem estudo: o ciclo começa no próximo.
  assert.equal(montarCiclo({ materias: EDITAL, tempos, hoje: '2026-12-24' })[0].dia, '2026-12-25');
});

test('teto técnico: peso absurdo não trava a montagem', () => {
  const b = montar(60, [M(1, 1e12, false), M(2, 0.001, false)]);
  assert.equal(new Set(b.map((x) => x.dia)).size, 366);
  assert.deepEqual(montar(60, []), []);
});

const vezesDe = (materias: MateriaCiclo[]) => {
  const b = montar(60, materias).filter((x) => x.faixa === 'especifica');
  return materias.map((m) => contar(b, m.id));
};
const comAcerto = (id: number, peso: number, acerto: number): MateriaCiclo => ({ ...M(id, peso, false), prioridade: prioridadeDe(peso, acerto, false) });

test('E02-REQ-24: teto de 10 blocos por matéria, salvo se só os pesos já pedirem mais', () => {
  assert.deepEqual(vezesDe([comAcerto(1, 40, 0), comAcerto(2, 10, 0.98)]), [10, 1]);
  assert.deepEqual(vezesDe([comAcerto(1, 40, 0), comAcerto(2, 2, 0)]), [20, 1]);
  assert.deepEqual(vezesDe([comAcerto(1, 40, 0), comAcerto(2, 2, 0.9)]), [20, 1]);
});

test('E02-REQ-24: prioridade zero dá um bloco à específica; todas zeradas também', () => {
  assert.deepEqual(vezesDe([comAcerto(1, 40, 1), comAcerto(2, 20, 0), comAcerto(3, 10, 0)]), [1, 2, 1]);
  assert.deepEqual(vezesDe([comAcerto(1, 40, 1), comAcerto(2, 20, 1)]), [1, 1]);
});

test('E02-REQ-24: base com 100% conta 90% e continua no rodízio', () => {
  assert.ok(Math.abs(prioridadeDe(20, 1, true) - 2) < 1e-9);
  assert.equal(prioridadeDe(20, 1, false), 0);
  const materias = [{ ...M(PORT, 20, true), prioridade: prioridadeDe(20, 1, true) }, M(RLM, 10, true), M(CONST, 1, false), M(ADM, 12, false)];
  const base = montarCiclo({ materias, tempos: todoDia(60), hoje: HOJE }).filter((x) => x.faixa === 'base').slice(0, 12);
  assert.deepEqual([contar(base, PORT), contar(base, RLM)], [2, 10]);
});

// Revisão da história 2.2 ----------------------------------------------------

test('E02-REQ-12: a base retomada do meio segue igual à que não parou, para pesos variados', () => {
  for (const pesos of [[20, 10], [7, 5, 3], [50, 1, 1], [9, 8, 7, 6, 5], [1, 1, 1, 30], [2.5, 40, 11, 0.5]]) {
    const materias = pesos.map((p, i) => M(i + 1, p, true));
    const inteiro = montarCiclo({ materias, tempos: todoDia(600), hoje: HOJE }).map((b) => b.materiaId);
    for (let k = 1; k < 40; k++) {
      const resto = montarCiclo({ materias, tempos: todoDia(600), hoje: HOJE, baseAntes: inteiro.slice(0, k) }).map((b) => b.materiaId);
      assert.deepEqual(resto.slice(0, inteiro.length - k), inteiro.slice(k), `${pesos} em ${k}`);
    }
  }
});

test('matéria nova na base não recebe de uma vez tudo o que não teve antes', () => {
  const materias = [M(1, 20, true), M(2, 20, true)];
  const b = montarCiclo({ materias, tempos: todoDia(60), hoje: HOJE, baseAntes: Array(100).fill(1) }).map((x) => x.materiaId);
  assert.ok(b.indexOf(1) <= 3, b.join());
});

test('no empate de acerto, o assunto nunca visto antes do ciclo vem primeiro; acerto menor continua na frente', () => {
  const visto = { visto: true, antigo: true };
  assert.deepEqual(assuntosDe(montar(60, comAssuntos([assunto(1, visto), assunto(2), assunto(3)]))), [2, 3, 1, 2]);
  assert.deepEqual(assuntosDe(montar(60, comAssuntos([assunto(1, { ...visto, acerto: 0.5 }), assunto(2, visto)]))), [2, 1, 2, 1]);
});

// História 6.3: as revisões no dia ---------------------------------------------

/** Base com 40% dos pesos, específicas com 60%. */
const E40 = [M(1, 40, true), M(2, 15, false), M(3, 15, false), M(4, 15, false), M(5, 15, false)];
const soma = (l: readonly number[]) => l.reduce((n, x) => n + x, 0);
/** Minutos do ciclo hoje: [base, específicas]. */
const cicloDeHoje = (tempo: number, revisoesHoje: number, materias = E40) => {
  const b = doDia(montarCiclo({ materias, tempos: todoDia(tempo), hoje: HOJE, revisoesHoje }));
  return ['base', 'especifica'].map((f) => soma(b.filter((x) => x.faixa === f).map((x) => x.duracao)));
};

test('E06-REQ-21/23/25: uma vencida, em cada tamanho de dia', () => {
  const casos = [[14, 0, 0], [20, 20, 0], [31, 31, 0], [40, 40, 0], [44, 44, 0], [45, 30, 15], [60, 30, 30], [120, 60, 60], [240, 60, 180]];
  for (const [t, revisao, ciclo] of casos) {
    const dose = dosarRevisoes(t, 1);
    assert.deepEqual([soma(dose), dose.length], [revisao, revisao ? 1 : 0], `T ${t}`);
    assert.equal(soma(cicloDeHoje(t, soma(dose))), ciclo, `T ${t}`);
  }
});

test('E06-REQ-21/23/24: cinco vencidas dividem a parte por igual', () => {
  const casos: [number, number[]][] = [[60, [30]], [120, [30, 30]], [240, [30, 30, 30, 30]], [250, [32, 31, 31, 31]]];
  for (const [t, dose] of casos) assert.deepEqual(dosarRevisoes(t, 5), dose);
  assert.deepEqual(dosarRevisoes(240, 2), [60, 60]);
});

test('E06-REQ-25: o ciclo divide o resto do dia; os dias seguintes não mudam', () => {
  assert.deepEqual(cicloDeHoje(120, 60), [24, 36]);
  assert.deepEqual(cicloDeHoje(60, 30), [0, 30]);
  // Só hoje é dosado (D54): amanhã aparece inteiro.
  const amanha = doDia(montarCiclo({ materias: E40, tempos: todoDia(120), hoje: HOJE, revisoesHoje: 60 }), '2026-12-24');
  assert.equal(soma(amanha.map((b) => b.duracao)), 120);
});

test('E06-REQ-21/23: o que já foi feito sai da parte das revisões e do dia', () => {
  // Revisão curta: [T, vencidas, minutos dela, o que ainda cabe].
  const curtas: [number, number, number, number[]][] = [
    [20, 1, 5, [15]], [20, 1, 6, []], [40, 1, 10, [30]], [60, 1, 5, [25]], [60, 1, 20, []], [60, 1, 50, []],
    [120, 1, 20, [40]], [120, 2, 20, [40]], [240, 5, 10, [37, 37, 36]],
  ];
  for (const [t, vencidas, gasto, dose] of curtas) assert.deepEqual(dosarRevisoes(t, vencidas, gasto), dose, `${t}, ${gasto}`);
  // Ciclo já feito, com T de 120 e duas vencidas.
  const feitos: [number, number[]][] = [[60, [30, 30]], [80, [40]], [100, [20]], [106, []], [120, []]];
  for (const [gasto, dose] of feitos) assert.deepEqual(dosarRevisoes(120, 2, 0, gasto), dose, `${gasto}`);
});

test('E06-REQ-21/23: varredura: o dia e a metade nunca são passados, e fazer a primeira não muda as outras', () => {
  for (let t = 0; t <= 960; t++) {
    for (let vencidas = 1; vencidas <= 20; vencidas++) {
      const dose = dosarRevisoes(t, vencidas);
      const minutos = soma(dose);
      const chave = `T ${t}, ${vencidas} vencidas`;
      const { base, especifica } = dividirDia(Math.max(0, t - minutos), E40);
      assert.ok(minutos + base + especifica <= t, chave);
      if (t >= 60) assert.ok(minutos <= t / 2, chave);
      if (t >= 15) assert.ok(dose.length >= 1 && dose[0] - dose.at(-1)! <= 1 && dose[0] <= 60 && dose.at(-1)! >= Math.min(t, 30), chave);
      else assert.deepEqual(dose, [], chave);
      if (dose.length) assert.deepEqual(dosarRevisoes(t, vencidas - 1, dose[0]), dose.slice(1), chave);
    }
  }
});

test('E06-REQ-25 (D60): sem criar base, os pendentes só mudam de dia, duração e leitura; o padrão cria a que falta', () => {
  const pendentes = montarCiclo({ materias: E40, tempos: todoDia(120), hoje: HOJE }).map((b, i) => ({ ...b, id: i + 1 }));
  const entrada = { materias: E40, tempos: todoDia(120), hoje: HOJE, gerar: false, pendentes, revisoesHoje: 60 };
  const seq = (l: BlocoMontado[], f: string) => l.filter((b) => b.faixa === f).map((b) => [b.id, b.materiaId, b.assuntoId]);
  const sem = montarCiclo({ ...entrada, criarBase: false });
  const padrao = montarCiclo(entrada);
  assert.equal(sem.length, pendentes.length);
  for (const f of ['base', 'especifica']) assert.deepEqual(seq(sem, f), seq(pendentes, f));
  assert.ok(padrao.length > sem.length);
  assert.ok(padrao.filter((b) => b.id === undefined).every((b) => b.faixa === 'base'));
  assert.deepEqual(seq(padrao, 'especifica'), seq(pendentes, 'especifica'));
});
