// História 6.3: as revisões dentro do tempo do dia, e o que elas mudam no ciclo.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal, hojeLocal, tempoEstudo } from '../shared/cadastro.ts';
import type { EstadoProximo } from '../shared/proximo.ts';
import { lerCaderno } from './caderno.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { atualizarCiclo, lerCiclo } from './ciclo.ts';
import { openDb, transacao } from './db/open.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import { corrigir, registrar } from './registro.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-dosar-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

/** `d` dias depois de HOJE, quarta-feira, 23 de dezembro de 2026. */
const em = (d = 0, h = 14, min = 0) => new Date(2026, 11, 23 + d, h, min, 0);
const dia = (d: number) => new Date(Date.UTC(2026, 11, 23 + d)).toISOString().slice(0, 10);
const HOJE = dia(0);
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const materia = (nome: string, peso: number, faixaBase: boolean, ...assuntos: string[]) => ({
  nome,
  peso,
  faixaBase,
  assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: a }] })),
});
/** Base com 40% dos pesos; específicas com 60%, em matérias iguais para o ciclo ter vários blocos. */
const EDITAL = [
  materia('P', 40, true, 'p1', 'p2'),
  materia('A', 15, false, 'a1', 'a2'),
  materia('B', 15, false, 'b1', 'b2'),
  materia('C', 15, false, 'c1', 'c2'),
  materia('D', 15, false, 'd1', 'd2'),
];
/** Limites da semana com hoje, amanhã e depois; os outros dias repetem o último. */
const semana = (...dias: number[]) => {
  const l = Array<number>(7).fill(0);
  for (let i = 0; i < 7; i++) l[(3 + i) % 7] = dias[Math.min(i, dias.length - 1)];
  return l;
};
function com(fn: (db: DatabaseSync) => void, limites = semana(120), edital: unknown = EDITAL, prova = dia(120)) {
  const db = openDb(join(tmp, `d${++n}.db`));
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: prova }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites }, HOJE).ok);
    assert.ok(concluir(db, HOJE, em(0, 7)).ok);
    fn(db);
  } finally {
    db.close();
  }
}
/** Bloco de 10 novas, sem bloco do ciclo: gasta os minutos no dia em que começou. */
const reg = (db: DatabaseSync, assunto: string, d: number, certas = 8, minutos = 40) =>
  db
    .prepare(
      `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
       SELECT id, 'questoes', 'ativo', ?, ?, 10, ? FROM assunto WHERE nome = ?`,
    )
    .run(`${dia(d)}T08:00:00`, minutos, certas, assunto);
/** Vencidas hoje, da mais antiga para a mais nova. */
const vencidas = (db: DatabaseSync, ...assuntos: string[]) => assuntos.forEach((a, i) => reg(db, a, -20 + i));
const CINCO = ['a1', 'b1', 'c1', 'd1', 'a2'];

type Linha = Record<string, any>;
const linhas = (db: DatabaseSync, sql: string): Linha[] => db.prepare(sql).all().map((r) => ({ ...r }));
const pendentes = (db: DatabaseSync) => linhas(db, "SELECT * FROM bloco_planejado WHERE estado = 'pendente' ORDER BY ordem, id");
/** O que uma dose nunca muda: os blocos de cada faixa, em sequência. */
const sequencia = (db: DatabaseSync) =>
  ['base', 'especifica'].map((f) => pendentes(db).filter((b) => b.faixa === f).map((b) => [b.id, b.materia_id, b.assunto_id]));
const meuCiclo = (db: DatabaseSync, hoje = HOJE) =>
  transacao(db, () => {
    atualizarCiclo(db, lerCadastro(db), hoje);
    return lerCiclo(db, lerCadastro(db), hoje);
  });
/** [revisões de hoje, minutos da base, minutos das específicas, quantas passam]. */
function doDia(db: DatabaseSync, d = 0) {
  const c = meuCiclo(db, dia(d));
  const min = (f: string) => c.blocos.filter((b) => b.dia === dia(d) && b.faixa === f).reduce((t, b) => t + b.duracao, 0);
  return [c.revisoes.map((r) => r.duracao), min('base'), min('especifica'), c.revisoesPassam];
}
const oferta = (db: DatabaseSync, agora = em()) => {
  const { estado } = proximoEmDia(db, agora);
  assert.ok(estado.t === 'bloco', JSON.stringify(estado));
  return estado;
};
/** [é revisão?, assunto, minutos, dia]. */
const curto = ({ bloco, dia }: Extract<EstadoProximo, { t: 'bloco' }>) => [!!bloco.revisao, bloco.assunto, bloco.duracao, dia];
type Andamento = Extract<EstadoProximo, { t: 'andamento' }>;
function iniciar(db: DatabaseSync, agora = em()): Andamento {
  const r = comecar(db, oferta(db, agora).bloco, agora)!;
  assert.ok(r.estado.t === 'andamento' && !r.aviso);
  return r.estado;
}
function gravar(db: DatabaseSync, e: Andamento, agora = em(), feitas = 10, certas = feitas, tempo = e.bloco.duracao) {
  const refeitas = e.bloco.revisao ? { refeitas: '2', refeitasCertas: '1' } : {};
  const r = registrar(
    db,
    { id: e.bloco.id, iniciadoEm: e.iniciadoEm, feitas: `${feitas}`, certas: `${certas}`, chute: '0', consulta: '0', tempo: `${tempo}`, topico: null, ...refeitas },
    agora,
  );
  assert.ok(r && !('erros' in r) && !r.aviso, JSON.stringify(r));
}
const fazer = (db: DatabaseSync, agora = em(), feitas = 10, certas = feitas, tempo?: number) => gravar(db, iniciar(db, agora), agora, feitas, certas, tempo);
const voltar = (db: DatabaseSync, e: Andamento, agora = em()) => {
  const plano = { duracao: e.bloco.duracao, leitura: e.bloco.leitura, dia: e.dia };
  assert.deepEqual(corrigir(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, plano }, agora)!.estado, e);
};
const largar = (db: DatabaseSync, e: Andamento, agora = em()) => desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, agora);

test('E06-REQ-21/23/24/25: a dose de hoje, o resto para o ciclo e quantas passam', () => {
  const casos: [number, number, unknown[]][] = [
    [14, 1, [[], 0, 0, 1]],
    [20, 1, [[20], 0, 0, 0]],
    [40, 5, [[40], 0, 0, 4]],
    [45, 1, [[30], 0, 15, 0]],
    [60, 1, [[30], 0, 30, 0]],
    [60, 5, [[30], 0, 30, 4]],
    [120, 1, [[60], 24, 36, 0]],
    [120, 2, [[30, 30], 24, 36, 0]],
    [120, 5, [[30, 30], 24, 36, 3]],
    [240, 1, [[60], 72, 108, 0]],
    [240, 5, [[30, 30, 30, 30], 48, 72, 1]],
    [250, 5, [[32, 31, 31, 31], 50, 75, 1]],
  ];
  for (const [t, quantas, esperado] of casos) {
    com((db) => {
      const antes = sequencia(db);
      vencidas(db, ...CINCO.slice(0, quantas));
      assert.deepEqual(doDia(db), esperado, `T ${t}, ${quantas}`);
      assert.deepEqual(sequencia(db)[1], antes[1]);
      assert.deepEqual(sequencia(db)[0].slice(0, antes[0].length), antes[0]);
    }, semana(t, 60));
  }
});

test('E06-REQ-14/21: três vencidas em 2 h: a tela inicial oferece duas de 30 min e depois o ciclo', () =>
  com((db) => {
    vencidas(db, 'a1', 'b1', 'c1');
    const c = meuCiclo(db);
    assert.deepEqual(c.revisoes[0], { materia: 'A', assunto: 'a1', duracao: 30, questoes: 10 });
    assert.deepEqual([c.revisoes.length, c.revisoesPassam, c.haOutroDia], [2, 1, true]);
    for (const assunto of ['a1', 'b1']) {
      assert.deepEqual(curto(oferta(db)), [true, assunto, 30, HOJE]);
      fazer(db);
    }
    const { bloco } = oferta(db);
    assert.deepEqual([bloco.revisao, bloco.id], [undefined, c.blocos[0].id]);
  }));

test('E06-REQ-22/24: data, peso e ordem do edital; as que passam mantêm a ordem no dia seguinte', () =>
  com((db) => {
    reg(db, 'c1', -5);
    reg(db, 'b1', -5); // Mesmo peso e data de c1: ordem do edital.
    reg(db, 'p1', -5); // Mesma data, peso maior.
    reg(db, 'd1', -6);
    const ordem = (d: number) => meuCiclo(db, dia(d)).revisoes.map((r) => r.assunto);
    assert.deepEqual(ordem(0), ['d1', 'p1']);
    fazer(db);
    fazer(db);
    assert.deepEqual(ordem(1), ['b1', 'c1']);
    assert.deepEqual(lerCaderno(db, dia(1)).aFazer.map((i) => i.data), [dia(-4), dia(-4)]);
  }));

test('E06-REQ-23 / INV-5: a revisão curta gasta os minutos gravados e só volta hoje se couber', () => {
  for (const [t, minutos, esperado] of [
    [60, 5, [[25], 0, 30, 0]],
    [60, 20, [[], 16, 24, 1]],
    [120, 20, [[40], 24, 36, 0]],
  ] as const) {
    com((db) => {
      vencidas(db, 'a1');
      fazer(db, em(), 5, 5, minutos);
      assert.deepEqual(doDia(db), esperado, `T ${t}, ${minutos} min`);
      assert.deepEqual(lerCaderno(db, HOJE).aFazer.map((i) => i.assunto), ['a1']);
      assert.equal(!!oferta(db).bloco.revisao, esperado[0].length > 0);
    }, semana(t));
  }
});

// A revisão curta espera a vez (ticket 6.4) ----------------------------------

const aFazer = (db: DatabaseSync, d = 0) => lerCaderno(db, dia(d)).aFazer.map((i) => i.assunto);

/** Faz tudo o que a tela oferece para o dia, por 7 dias, com `a1` sempre curta; devolve as revisões de cada dia. */
function seteDias(db: DatabaseSync, novas: number): string[][] {
  vencidas(db, 'a1', 'b1', 'a2');
  return [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const feitas: string[] = [];
    for (let h = 8; ; h++) {
      const e = proximoEmDia(db, em(d, h)).estado;
      if (e.t !== 'bloco' || e.dia !== dia(d)) return feitas;
      assert.ok(h < 23, `dia ${d}`);
      if (e.bloco.revisao) feitas.push(e.bloco.assunto!);
      if (e.bloco.revisao && e.bloco.assunto === 'a1') fazer(db, em(d, h), novas, novas, 20);
      else fazer(db, em(d, h));
    }
  });
}
for (const [ids, novas] of [['BUG-01/06', 8], ['BUG-05/06', 0]] as const) {
  for (const t of [20, 60, 120]) {
    test(`${ids}/08 (D66): com a1 sempre com ${novas} novas e ${t} min por dia, as outras vencidas são oferecidas`, () =>
      com((db) => {
        const dias = seteDias(db, novas);
        if (t === 120) assert.deepEqual(dias.map((l) => [...new Set(l)]), [['a1', 'b1'], ['a2', 'a1'], ['a1'], ['a1'], ['a1'], ['a1'], ['a1']]);
        else assert.deepEqual(dias, [['a1'], ['b1'], ['a2'], ['a1'], ['a1'], ['a1'], ['a1']]);
        // BUG-08: as curtas não mudam a data nem o degrau.
        assert.deepEqual(lerCaderno(db, dia(6)).aFazer.map((i) => [i.assunto, i.degrau, i.data]), [['a1', 1, dia(-19)]]);
      }, semana(t)));
  }
}

/** `p1`, de peso maior, vencida em 19/12 e curta às 9 h; `a1` vence hoje. */
function curtaDeHoje(db: DatabaseSync) {
  reg(db, 'p1', -5);
  reg(db, 'a1', -1);
  assert.deepEqual(aFazer(db), ['p1', 'a1']);
  fazer(db, em(0, 9), 8, 8, 20);
}
test('BUG-02 (D66): no mesmo dia de espera, a que não teve curta vem antes, mesmo com peso menor', () =>
  com((db) => {
    curtaDeHoje(db);
    assert.deepEqual(aFazer(db), ['a1', 'p1']);
  }));

test('BUG-03 (D66): entre duas curtas do mesmo dia, vem antes a que começou primeiro', () =>
  com((db) => {
    curtaDeHoje(db);
    const e = iniciar(db, em(0, 15));
    assert.equal(e.bloco.assunto, 'a1');
    gravar(db, e, em(0, 15), 8, 8, 20);
    assert.deepEqual(aFazer(db), ['p1', 'a1']);
    // Curta de novo, mais tarde: vale a última, e a ordem se inverte.
    fazer(db, em(0, 16), 8, 8, 20);
    assert.deepEqual(aFazer(db), ['a1', 'p1']);
  }));

/** `a1` curta às 9 h, com `b1` também vencida, e corrigida às 10 h: volta a em andamento. */
function reabrir(db: DatabaseSync): Andamento {
  vencidas(db, 'a1', 'b1');
  const e = iniciar(db, em(0, 9));
  gravar(db, e, em(0, 9), 8, 8, 20);
  assert.deepEqual(aFazer(db), ['b1', 'a1']);
  assert.deepEqual(curto(oferta(db, em(0, 10))), [true, 'b1', 40, HOJE]);
  voltar(db, e, em(0, 10));
  assert.equal(e.bloco.assunto, 'a1');
  assert.deepEqual(aFazer(db), ['a1', 'b1']);
  return e;
}
test('BUG-09 / E06-REQ-07 (D66): corrigir a curta a reabre e desfaz a ida para o fim', () => com((db) => void reabrir(db)));

test('BUG-10 / E06-REQ-07 (D66): corrigida para 10 novas, vale o resultado', () =>
  com((db) => {
    gravar(db, reabrir(db), em(0, 10));
    const { aFazer: fila, proximas } = lerCaderno(db, HOJE);
    assert.deepEqual([fila.map((i) => i.assunto), proximas.map((i) => [i.assunto, i.degrau, i.data])], [['b1'], [['a1', 7, dia(7)]]]);
    assert.deepEqual(curto(oferta(db, em(0, 11))).slice(0, 2), [true, 'b1']);
  }));

test('BUG-11 / E06-REQ-07 (D66): corrigida e curta de novo, vai para depois das outras', () =>
  com((db) => {
    gravar(db, reabrir(db), em(0, 10), 8, 8, 20);
    assert.deepEqual(aFazer(db), ['b1', 'a1']);
    assert.deepEqual(curto(oferta(db, em(0, 11))).slice(0, 2), [true, 'b1']);
  }));

test('BUG-12 / E06-REQ-07 (D66): corrigida e com o início desfeito, volta ao lugar de antes', () =>
  com((db) => {
    largar(db, reabrir(db), em(0, 10));
    assert.deepEqual(aFazer(db), ['a1', 'b1']);
    assert.deepEqual(curto(oferta(db, em(0, 11))).slice(0, 2), [true, 'a1']);
  }));

test('BUG-07 / E06-REQ-24 (D66): a que não teve curta é a adiantada e a primeira de amanhã', () =>
  com((db) => {
    vencidas(db, 'a1', 'b1', 'c1');
    fazer(db, em(0, 8), 8, 8, 30);
    assert.equal(oferta(db, em(0, 9)).bloco.assunto, 'b1');
    fazer(db, em(0, 9), 10, 10, 30);
    for (let h = 10; oferta(db, em(0, h)).dia === HOJE; h++) {
      assert.equal(oferta(db, em(0, h)).bloco.revisao, undefined);
      fazer(db, em(0, h));
    }
    assert.equal(meuCiclo(db).revisoesPassam, 2);
    assert.deepEqual(curto(oferta(db, em(0, 20))), [true, 'c1', 30, dia(1)]);
    assert.deepEqual(meuCiclo(db, dia(1)).revisoes.map((r) => r.assunto), ['c1', 'a1']);
  }));

test('E06-REQ-21: o ciclo já feito hoje limita as revisões ao que sobra do dia', () => {
  for (const [feito, revisoes] of [[60, [30, 30]], [80, [40]], [100, [20]], [106, []]] as const) {
    com((db) => {
      vencidas(db, 'a1', 'b1');
      reg(db, 'd2', 0, 10, feito);
      const [dose, base, especifica, passam] = doDia(db);
      assert.deepEqual([dose, passam], [revisoes, 2 - revisoes.length], `${feito}`);
      assert.ok(feito + revisoes.reduce((a, b) => a + b, 0) + Number(base) + Number(especifica) <= 120);
    });
  }
});

test('E06-REQ-21: blocos do ciclo concluídos hoje gastam a duração planejada, não o tempo real', () =>
  com((db) => {
    fazer(db, em(), 10, 10, 5);
    fazer(db, em(), 10, 10, 5);
    assert.deepEqual(linhas(db, "SELECT duracao_min AS min FROM bloco_planejado WHERE estado = 'feito' ORDER BY ordem").map((b) => b.min), [48, 36]);
    vencidas(db, 'a1', 'b1');
    assert.deepEqual(doDia(db), [[36], 0, 0, 1]);
  }));

test('E06-REQ-24/25 / INV-8 (D59): depois de hoje, as revisões de amanhã e o ciclo de amanhã; adiantar não muda os pendentes', () =>
  com((db) => {
    vencidas(db, ...CINCO);
    const feitos: unknown[] = [];
    for (let i = 0; i < 4; i++) {
      feitos.push(curto(oferta(db)));
      const antes = pendentes(db);
      const e = iniciar(db);
      assert.equal(e.dia, feitos.length > 2 ? dia(1) : HOJE);
      largar(db, e);
      assert.deepEqual(pendentes(db), antes);
      fazer(db);
      if (e.bloco.revisao) assert.deepEqual(pendentes(db), antes);
    }
    const [revisao, ciclo, ...adiantadas] = feitos as unknown[][];
    assert.deepEqual(revisao, [true, 'a1', 30, HOJE]);
    assert.deepEqual([ciclo[0], ciclo[2], ciclo[3]], [false, 30, HOJE]);
    assert.deepEqual(adiantadas, [[true, 'b1', 30, dia(1)], [true, 'c1', 30, dia(1)]]);
    const antes = pendentes(db);
    const amanha = iniciar(db);
    assert.deepEqual([amanha.bloco.revisao, amanha.dia], [undefined, dia(1)]);
    largar(db, amanha);
    assert.deepEqual(pendentes(db), antes);
    assert.deepEqual(doDia(db, 1), [[], 24, 36, 2]);
  }, semana(60, 120)));

test('E06-REQ-24: num dia sem estudo, só a já vencida é adiantada; ela conta com as que vencem até lá', () =>
  com((db) => {
    vencidas(db, 'a1');
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 60, dia(1)]);
    reg(db, 'b1', 0, 8, 0); // Só vence amanhã.
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 60, dia(1)]);
    fazer(db);
    assert.deepEqual([oferta(db).bloco.revisao, oferta(db).dia], [undefined, dia(1)]);
    // Amanhã, a adiantada já gastou 60 dos 120 das revisões.
    assert.deepEqual(doDia(db, 1), [[60], 48, 72, 0]);
  }, semana(0, 240)));

test('E06-REQ-24: sem dia de estudo até a prova, a revisão não é oferecida', () =>
  com((db) => {
    vencidas(db, 'a1');
    assert.equal(proximoEmDia(db, em()).estado.t, 'nadaAteProva');
    const c = meuCiclo(db);
    assert.deepEqual([c.revisoes, c.revisoesPassam, c.haOutroDia], [[], 1, false]);
  }, semana(0, 0, 60), EDITAL, dia(1)));

test('E06-REQ-24 (D53): a que só vence no dia de destino conta na divisão', () =>
  com((db) => {
    vencidas(db, 'a1');
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 60, dia(1)]);
    reg(db, 'b1', 0, 8, 0); // Só vence amanhã.
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 30, dia(1)]);
    fazer(db);
    assert.equal(oferta(db).bloco.revisao, undefined);
    assert.deepEqual(doDia(db, 1), [[30], 24, 36, 0]);
  }, semana(0, 120)));

test('E06-REQ-23/24 (D53): a adiantada curta gasta os minutos de hoje, e o dia de destino fica inteiro', () =>
  com((db) => {
    vencidas(db, 'a1');
    fazer(db, em(), 5, 5, 20);
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 60, dia(1)]);
    // Hoje passa a ter 2 h: das 60 min das revisões, 20 já foram.
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: semana(120) }, HOJE).ok);
    assert.deepEqual(doDia(db), [[40], 24, 36, 0]);
    assert.deepEqual(doDia(db, 1), [[60], 24, 36, 0]);
  }, semana(0, 120)));

test('E06-REQ-24/25 (D61): adiantada de ontem, registrada no dia de destino abaixo de 70%, gasta a duração planejada', () => {
  for (const [t, esperado] of [[120, [[], 24, 36, 1]], [240, [[60], 48, 72, 0]]] as const) {
    com((db) => {
      vencidas(db, 'a1');
      const e = iniciar(db, em(0, 23));
      assert.deepEqual([e.bloco.duracao, e.dia], [60, dia(1)]);
      gravar(db, e, em(1), 10, 6, 5);
      assert.deepEqual(lerCaderno(db, dia(1)).aFazer.map((i) => i.assunto), ['a1']);
      assert.deepEqual(doDia(db, 1), esperado, `T ${t}`);
    }, semana(0, t));
  }
});

test('E06-REQ-24 (D53): com o ciclo parado e a prova antecipada, a revisão não é marcada para depois da prova', () =>
  com((db) => {
    vencidas(db, 'a1');
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 30, dia(2)]);
    db.exec("UPDATE materia SET peso = NULL WHERE nome = 'D'");
    assert.ok(salvarProva(db, { modo: 'aba', data: dia(1) }, HOJE).ok);
    assert.equal(meuCiclo(db).blocos[0].dia, dia(2));
    assert.equal(oferta(db).bloco.revisao, undefined);
  }, semana(0, 0, 60)));

test('E06-REQ-26 (D55): faltando limites, ou com a prova passada, não há revisões nem contagem', () => {
  com((db) => {
    vencidas(db, 'a1');
    const c = meuCiclo(db, dia(121));
    assert.deepEqual([c.provaPassada, c.revisoes, c.revisoesPassam], [true, [], 0]);
    assert.equal(lerCaderno(db, dia(121)).aFazer.length, 1);
  });
  com((db) => {
    vencidas(db, 'a1');
    db.exec('DELETE FROM limite_dia WHERE dia_semana = 4');
    const c = meuCiclo(db);
    assert.deepEqual([c.faltamLimites, c.revisoes, c.revisoesPassam], [true, [], 0]);
  });
});

test('E06-REQ-21/24: 40 min por dia e duas vencidas: uma por dia, e no terceiro o ciclo', () =>
  com((db) => {
    vencidas(db, 'a1', 'b1');
    const antes = sequencia(db)[1];
    for (const [d, assunto] of [[0, 'a1'], [1, 'b1']] as const) {
      assert.deepEqual(curto(oferta(db, em(d))), [true, assunto, 40, dia(d)]);
      assert.equal(meuCiclo(db, dia(d)).blocos.some((b) => b.dia === dia(d)), false);
      fazer(db, em(d));
    }
    assert.deepEqual(doDia(db, 2), [[], 16, 24, 0]);
    assert.deepEqual(sequencia(db)[1], antes);
  }, semana(40)));

test('E06-REQ-25 / INV-9: começar, desfazer, registrar e corrigir a revisão de hoje', () => {
  for (const [t, minutos] of [[60, 20], [120, 20], [250, 45]]) {
    com((db) => {
      vencidas(db, ...CINCO.slice(0, 3));
      meuCiclo(db);
      const [antes, seq] = [pendentes(db), sequencia(db)];
      let e = iniciar(db);
      assert.deepEqual(pendentes(db), antes);
      largar(db, e);
      assert.deepEqual(pendentes(db), antes);
      for (const certas of [10, 3]) {
        e = iniciar(db);
        gravar(db, e, em(), 10, certas, 90);
        assert.deepEqual(pendentes(db), antes);
        voltar(db, e);
        assert.deepEqual(pendentes(db), antes);
        largar(db, e);
      }
      e = iniciar(db);
      gravar(db, e, em(), 5, 5, minutos);
      assert.deepEqual(sequencia(db)[1], seq[1]);
      voltar(db, e);
      // D32: só pode sobrar base a mais, depois de toda a outra.
      const ids = new Set(antes.map((b) => b.id));
      const semOrdem = (l: Linha[]) => l.map(({ ordem: _, ...b }) => b);
      const depois = pendentes(db);
      assert.deepEqual(semOrdem(depois.filter((b) => ids.has(b.id))), semOrdem(antes));
      assert.deepEqual(sequencia(db)[0].slice(0, seq[0].length), seq[0]);
      assert.ok(depois.filter((b) => !ids.has(b.id)).every((b) => b.faixa === 'base'));
    }, semana(t));
  }
});

test('E06-REQ-25 / E04-REQ-25 (D60): bloco de ontem registrado hoje com erro encolhe o ciclo; corrigir devolve tudo', () =>
  com((db) => {
    const e = iniciar(db, em(0, 23));
    meuCiclo(db, dia(1));
    const antes = pendentes(db);
    gravar(db, e, em(1), 10, 5);
    assert.deepEqual(doDia(db, 1), [[60], 24, 36, 0]);
    assert.deepEqual(oferta(db, em(1)).bloco.assunto, e.bloco.assunto);
    voltar(db, e, em(1));
    assert.deepEqual(pendentes(db), antes);
  }));

test('E06-REQ-25 / INV-8 (D61): revisão de ontem registrada hoje: abaixo de 70% vence hoje e dosa o dia', () => {
  for (const certas of [6, 8]) {
    com((db) => {
      vencidas(db, 'a1');
      const e = iniciar(db, em(0, 23));
      const minutos = () => doDia(db, 1).slice(1, 3).reduce((a, b) => Number(a) + Number(b), 0);
      assert.equal(minutos(), 120);
      const antes = pendentes(db);
      gravar(db, e, em(1), 10, certas);
      if (certas === 6) {
        assert.deepEqual(curto(oferta(db, em(1))), [true, 'a1', 60, dia(1)]);
        assert.equal(minutos(), 60);
      } else {
        assert.equal(oferta(db, em(1)).bloco.revisao, undefined);
        assert.deepEqual(pendentes(db), antes);
      }
      voltar(db, e, em(1));
      assert.deepEqual(pendentes(db), antes);
    });
  }
});

test('E06-REQ-25 (D64): a faixa que fica com zero espera na mesma sequência', () =>
  com((db) => {
    const primeira = sequencia(db)[1][0];
    vencidas(db, 'e1');
    assert.deepEqual(doDia(db), [[30], 30, 0, 0]);
    fazer(db);
    assert.deepEqual(doDia(db, 1), [[], 36, 24, 0]);
    assert.deepEqual(sequencia(db)[1][0], primeira);
  }, semana(60), [materia('Base', 60, true, 'p1', 'p2'), materia('E', 40, false, 'e1', 'e2')]));

test('E06-REQ-25 / INV-8 (D65): com um peso faltando, a revisão é oferecida e o ciclo fica parado', () =>
  com((db) => {
    vencidas(db, 'a1');
    const [antes, edital] = [pendentes(db), lerCadastro(db).edital];
    db.exec("UPDATE materia SET peso = NULL WHERE nome = 'D'");
    assert.deepEqual(curto(oferta(db)), [true, 'a1', 60, HOJE]);
    const [dose, base, especifica] = doDia(db);
    assert.deepEqual([dose, Number(base) + Number(especifica)], [[60], 120]);
    assert.deepEqual(pendentes(db), antes);
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.deepEqual(doDia(db), [[60], 24, 36, 0]);
  }));

const gravacoes = (db: DatabaseSync) => (db.prepare('SELECT total_changes() AS n').get() as { n: number }).n;

test('E06-REQ-25: o dia vira com revisão vencida e sem atraso: o ciclo encolhe, e abrir de novo não grava', () =>
  com((db) => {
    // Hoje não tem estudo: nada fica para trás quando o dia vira.
    reg(db, 'a1', 0, 8, 0);
    meuCiclo(db);
    const seq = sequencia(db);
    assert.ok(pendentes(db).every((b) => b.dia !== HOJE));
    assert.deepEqual(doDia(db, 1), [[60], 24, 36, 0]);
    assert.deepEqual(sequencia(db), seq);
    const antes = gravacoes(db);
    proximoEmDia(db, em(1));
    meuCiclo(db, dia(1));
    assert.equal(gravacoes(db), antes);
  }, semana(0, 120)));

test('E06-REQ-25 (D60): a base que falta para hoje é criada, no fim, enquanto há específica pendente', () =>
  com((db) => {
    // A dose de hoje empurra as específicas um dia, e a base não ganha blocos por isso.
    vencidas(db, 'a1');
    const inicio = sequencia(db);
    assert.equal(doDia(db)[1], 24);
    assert.deepEqual(sequencia(db), inicio);
    for (const d of [0, 1]) while (oferta(db, em(d)).dia === dia(d)) fazer(db, em(d));
    const [antes, seq, ultimoId] = [pendentes(db), sequencia(db), linhas(db, 'SELECT MAX(id) AS id FROM bloco_planejado')[0].id];
    assert.deepEqual([seq[0].length, seq[1].length > 0], [0, true]);
    assert.ok(antes.every((b) => b.dia >= dia(2)));
    const ordemFeita = linhas(db, "SELECT MAX(ordem) AS n FROM bloco_planejado WHERE faixa = 'base'")[0].n;
    assert.equal(doDia(db, 2)[1], 48);
    const novas = pendentes(db).filter((b) => b.faixa === 'base');
    assert.ok(novas.length > 0 && novas.every((b) => b.id > ultimoId && b.ordem > ordemFeita));
    assert.deepEqual(sequencia(db)[1], seq[1]);
    const gravou = gravacoes(db);
    proximoEmDia(db, em(2));
    meuCiclo(db, dia(2));
    assert.equal(gravacoes(db), gravou);
  }));

/** Números de 0 a k − 1, sempre os mesmos para a mesma semente. */
function sorteio(semente: number) {
  let s = semente;
  return (k: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * k);
  };
}

test('E06-REQ-21/23/25 / INV-9: 60 dias de revisões boas, ruins, curtas, desfeitas e corrigidas', () => {
  const casos = { revisoes: 0, curtas: 0, ruins: 0, desfeitos: 0, corrigidos: 0, viradas: 0 };
  for (let semente = 1; semente <= 2; semente++) {
    const ate = sorteio(semente * 7919);
    const edital = Array.from({ length: 2 + ate(4) }, (_, i) => materia(`M${i}`, 5 + ate(40), i > 0 && ate(2) === 0, ...Array.from({ length: 1 + ate(3) }, (_, j) => `m${i}.${j}`)));
    const limites = Array.from({ length: 7 }, (_, i) => (i && ate(5) === 0 ? 0 : 15 + ate(200)));
    com((db) => {
      const { semana } = lerCadastro(db);
      /** Põe o ciclo em dia e confere o dia, a metade e que abrir de novo não grava. */
      const conferir = (agora: Date, chave: string) => {
        const hoje = hojeLocal(agora);
        const c = meuCiclo(db, hoje);
        const antes = gravacoes(db);
        proximoEmDia(db, agora);
        assert.equal(gravacoes(db), antes, chave);
        const t = tempoEstudo(semana, limites, new Date(`${hoje}T12:00:00`).getDay());
        const curta = (b: Linha) => linhas(db, `SELECT 1 FROM registro_bloco WHERE bloco_id = ${b.id} AND atividade = 'revisao' AND novas < 10`).length > 0;
        const planejado = linhas(db, `SELECT * FROM bloco_planejado WHERE estado <> 'pendente' AND dia = '${hoje}'`).filter((b) => b.atividade !== 'revisao' || !curta(b));
        const parciais = linhas(
          db,
          `SELECT atividade = 'revisao' AS revisao, SUM(minutos) AS min FROM registro_bloco WHERE iniciado_em LIKE '${hoje}%'
            GROUP BY bloco_id, iniciado_em HAVING SUM(novas) < 10`,
        );
        const gasto = (revisao: boolean) =>
          planejado.filter((b) => (b.atividade === 'revisao') === revisao).reduce((s, b) => s + b.duracao_min, 0) +
          parciais.filter((r) => !!r.revisao === revisao).reduce((s, r) => s + r.min, 0);
        const dose = c.revisoes.reduce((s, r) => s + r.duracao, 0);
        const marcado = dose + c.blocos.filter((b) => b.dia === hoje).reduce((s, b) => s + b.duracao, 0);
        // Quem adianta ou demora mais que o planejado pode passar; aí nada mais é marcado para o dia.
        if (marcado) assert.ok(gasto(true) + gasto(false) + marcado <= t, `${chave}: ${gasto(true)} + ${gasto(false)} + ${marcado} > ${t}`);
        if (dose && t >= 60) assert.ok(gasto(true) + dose <= t / 2, chave);
      };
      /** `depois` tem os blocos de `antes`, na mesma sequência, menos o que foi feito; novos, só no fim. */
      const mesmaSequencia = (antes: ReturnType<typeof sequencia>, feito: number | null, chave: string) =>
        sequencia(db).forEach((l, f) => {
          const ficam = antes[f].filter(([id]) => id !== feito);
          assert.deepEqual(l.slice(0, ficam.length), ficam, chave);
        });
      for (let d = 0; d < 60; d++) {
        for (let i = 0; i < 1 + ate(4); i++) {
          const chave = `semente ${semente}, dia ${d}, bloco ${i}`;
          const agora = em(d, 8 + i * 3);
          conferir(agora, chave);
          if (proximoEmDia(db, agora).estado.t !== 'bloco') break;
          let [antes, seq] = [pendentes(db), sequencia(db)];
          if (ate(4) === 0) {
            largar(db, iniciar(db, agora), agora);
            assert.deepEqual(pendentes(db), antes, chave);
            casos.desfeitos++;
          }
          const e = iniciar(db, agora);
          const vira = ate(6) === 0;
          const fim = vira ? em(d + 1, 7) : agora;
          if (vira) {
            casos.viradas++;
            meuCiclo(db, hojeLocal(fim));
            mesmaSequencia(seq, e.bloco.id, chave);
          }
          [antes, seq] = [pendentes(db), sequencia(db)];
          const curto = ate(5) === 0;
          const certas = curto ? ate(6) : 4 + ate(7);
          const tempo = 1 + ate(90);
          const salvar = () => gravar(db, e, fim, curto ? 5 : 10, Math.min(certas, curto ? 5 : 10), tempo);
          salvar();
          if (e.bloco.revisao) casos[curto ? 'curtas' : certas < 7 ? 'ruins' : 'revisoes']++;
          if (e.bloco.revisao || !curto) mesmaSequencia(seq, null, chave);
          conferir(fim, chave);
          if (ate(3) === 0) {
            voltar(db, e, fim);
            if (curto) mesmaSequencia(seq, null, chave);
            else assert.deepEqual(pendentes(db), antes, chave);
            salvar();
            conferir(fim, chave);
            casos.corrigidos++;
          }
          if (vira) break;
        }
      }
    }, limites, edital);
  }
  assert.ok(Object.values(casos).every((x) => x >= 10), JSON.stringify(casos));
});
