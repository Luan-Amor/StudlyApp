// Histórias 5.1 (tópicos fechados e "% do edital fechado") e 5.2 ("Minhas entregas").
import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Materia } from '../shared/cadastro.ts';
import { porcentoFechado, segundaDe, textoAcerto, textoAtivoPassivo, textoFeito, textoSemana, topicosFechados } from '../shared/entregas.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { openDb } from './db/open.ts';
import { editalFechado, lerEntregas } from './entregas.ts';
import { start } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-entregas-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const HOJE = '2026-12-23';
const SONO = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ tipo: 'sono', dia, inicio: 1380, fim: 420 }));
const materia = (nome: string, peso: number, assuntos: Record<string, string[]>) => ({
  nome,
  peso,
  faixaBase: false,
  assuntos: Object.entries(assuntos).map(([a, t]) => ({ nome: a, topicos: t.map((x) => ({ nome: x })) })),
});
/** Cada tópico de A vale 25%; cada um de B, 12,5%. */
const A = materia('A', 30, { a: ['a1', 'a2', 'a3'] });
const B = materia('B', 10, { b: ['b1', 'b2'] });

interface Caso {
  db: DatabaseSync;
  /** Grava um registro no assunto ou no tópico com esse nome. O início avança uma hora a cada um. */
  reg(onde: string, novas: number, certas: number, extra?: { chutes?: number; consultadas?: number; inicio?: string; minutos?: number; atividade?: 'questoes' | 'leitura' }): void;
  editar(fn: (e: Materia[]) => Materia[]): void;
  /** Confere a porcentagem. */
  da(porcento: number | null, msg?: string): void;
}
function com(edital: unknown[], fn: (c: Caso) => void, fechar = true) {
  const db = openDb(join(tmp, `e${++n}.db`));
  let hora = 0;
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-03-23' }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(60) }, HOJE).ok);
    if (fechar) assert.ok(concluir(db, HOJE, new Date(2026, 11, 23, 9)).ok);
    fn({
      db,
      reg(onde, novas, certas, { chutes = 0, consultadas = 0, inicio, minutos = 40, atividade = 'questoes' } = {}) {
        const t = db.prepare('SELECT id, assunto_id FROM topico WHERE nome = ?').get(onde) as { id: number; assunto_id: number } | undefined;
        const a = t?.assunto_id ?? (db.prepare('SELECT id FROM assunto WHERE nome = ?').get(onde) as { id: number }).id;
        db.prepare(
          `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes, novas_consultadas)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(a, t?.id ?? null, atividade, atividade === 'leitura' ? 'passivo' : 'ativo', inicio ?? `2026-12-23T${String(++hora).padStart(2, '0')}:00:00`, minutos, novas, certas, chutes, consultadas);
      },
      editar: (f) => assert.ok(salvarEdital(db, { modo: 'aba', edital: f(lerCadastro(db).edital) }, HOJE).ok),
      da: (p, msg) => assert.deepEqual(editalFechado(db), { porcento: p }, msg),
    });
  } finally {
    db.close();
  }
}
const semTopicos = (...nomes: string[]) => (e: Materia[]) =>
  e.map((m) => ({ ...m, assuntos: m.assuntos.map((a) => ({ ...a, topicos: a.topicos.filter((t) => !nomes.includes(t.nome)) })) }));

test('E05-REQ-01 / INV-2, INV-4, INV-5: fecha com 70% exatos de acerto limpo, em 10 ou mais novas', () => {
  const casos: [number, number, { chutes?: number; consultadas?: number }, number][] = [
    [10, 7, {}, 25],
    [10, 6, {}, 0],
    [13, 9, {}, 0], // 69,2%
    [200, 139, {}, 0], // 69,5%: arredondado, daria 70
    [10, 8, { chutes: 1, consultadas: 1 }, 0],
    [10, 9, { chutes: 1, consultadas: 1 }, 25],
    [9, 9, {}, 0],
  ];
  for (const [novas, certas, extra, porcento] of casos)
    com([A, B], ({ reg, da }) => {
      da(0);
      reg('a1', novas, certas, extra);
      da(porcento, `${certas} de ${novas}`);
    });
});

test('E05-REQ-01/04 / INV-5: decide o último bloco válido; o pequeno não fecha nem reabre', () =>
  com([A, B], ({ reg, da }) => {
    reg('a1', 10, 0);
    da(0);
    reg('a1', 10, 7);
    da(25, 'a soma daria 35%');
    reg('a1', 9, 0);
    da(25);
    reg('a1', 10, 6);
    da(0);
  }));

test('E05-REQ-01: o último é o de início mais recente; no empate, o registrado por último', () =>
  com([A, B], ({ reg, da }) => {
    reg('a1', 10, 10, { inicio: '2026-12-23T20:00:00' });
    reg('a1', 10, 0, { inicio: '2026-12-22T20:00:00' });
    da(25);
    reg('a1', 10, 0, { inicio: '2026-12-23T20:00:00' });
    da(0);
  }));

test('E05-REQ-02/04: "O assunto todo" conta para cada tópico; depois, só o tópico com bloco ruim reabre', () =>
  com([A, B], ({ reg, da }) => {
    reg('a', 14, 10);
    da(75);
    reg('a2', 10, 5);
    da(50);
    reg('a', 10, 10);
    da(75);
  }));

/** Acrescenta tópicos a um assunto. */
const criar = (assunto: string, ...nomes: string[]) => (e: Materia[]) =>
  e.map((m) => ({
    ...m,
    assuntos: m.assuntos.map((a) => (a.nome === assunto ? { ...a, topicos: [...a.topicos, ...nomes.map((nome) => ({ nome }))] } : a)),
  }));
/** x ainda sem tópico, y com um aberto; B aberta. */
const X = [materia('A', 30, { x: [], y: ['y1'] }), materia('B', 10, { b: ['b1'] })];

test('E05-REQ-02: o tópico criado depois herda o registro de "O assunto todo"', () => {
  for (const [onde, porcento] of [
    ['x2', 45],
    ['x', 0],
  ] as const)
    com(X, ({ reg, editar, da }) => {
      reg('x', 10, 8);
      da(37);
      editar(criar('x', 'x1', 'x2', 'x3', 'x4'));
      da(60);
      reg(onde, 10, 5);
      da(porcento, `bloco ruim em ${onde}`);
    });
});

test('E05-REQ-02: herda também o registro ruim: o tópico nasce aberto', () =>
  com(X, ({ db, reg, editar, da }) => {
    reg('x', 10, 8);
    da(37);
    reg('x', 10, 5);
    da(0);
    editar(criar('x', 'x1'));
    da(0);
    assert.deepEqual([ler(db).materias[0].fechados, ler(db).materias[0].total], [0, 2]);
  }));

test('E05-REQ-02: o tópico novo não herda o registro gravado com o id de outro', () =>
  com([materia('A', 30, { a: ['a1'] }), materia('B', 10, { b: ['b1'] })], ({ db, reg, editar, da }) => {
    reg('a1', 10, 8);
    da(75);
    editar(criar('a', 'a2'));
    da(37);
    assert.deepEqual([ler(db).materias[0].fechados, ler(db).materias[0].total], [1, 2]);
  }));

test('E05-REQ-03: assunto sem tópico conta como um tópico', () =>
  com([materia('A', 30, { a: ['a1'], solto: [] })], ({ db, reg, da }) => {
    reg('solto', 10, 7);
    da(50);
    const { edital } = lerCadastro(db);
    assert.deepEqual(
      topicosFechados(edital, []).map((t) => [t.fechados, t.total]),
      [[0, 2]],
    );
  }));

test('E05-REQ-03: assunto que perdeu todos os tópicos conta como um, com os registros que já tinha', () =>
  com([materia('A', 30, { a: ['a1', 'a2'], x: ['x1'] })], ({ reg, editar, da }) => {
    reg('a1', 10, 7);
    da(33);
    editar(semTopicos('a1'));
    da(0, 'o registro é do tópico retirado, e o assunto ainda tem outro');
    editar(semTopicos('a2'));
    da(50);
  }));

test('E05-REQ-05: cada matéria vale o seu peso; o que saiu do edital não entra', () =>
  com([A, B], ({ reg, editar, da }) => {
    reg('b1', 10, 7);
    da(12);
    reg('a1', 10, 7);
    da(37);
    editar((e) => e.slice(0, 1));
    da(33);
    editar(semTopicos('a2'));
    da(50);
  }));

test('E05-REQ-06: para baixo; 100% com tudo fechado e nunca antes', () => {
  com([materia('A', 20, { a: ['a1', 'a2', 'a3'] }), materia('B', 10, { b: ['b1', 'b2', 'b3'] })], ({ reg, da }) => {
    reg('a1', 10, 7);
    da(22);
    reg('a', 10, 7);
    reg('b', 10, 7);
    da(100);
  });
  com([materia('A', 1000, { a: ['a1'] }), materia('B', 0.001, { b: ['b1'] })], ({ reg, da }) => {
    reg('a1', 10, 10);
    da(99);
  });
});

test('E05-REQ-06: porcentagem inteira não perde 1 no erro das frações', () => {
  // t tópicos iguais em pesos fracionários: k de t fechados é exatamente k/t.
  for (let t = 1; t <= 100; t++) {
    const edital = [0.1, 0.7, 2.3].map((peso, id) => ({ id, nome: '', peso, faixaBase: false, assuntos: [] }));
    for (let k = 0; k <= t; k++) {
      const topicos = edital.map((m) => ({ id: m.id, fechados: k, total: t }));
      assert.equal(porcentoFechado(edital, topicos), Math.floor((k * 100) / t), `${k} de ${t}`);
    }
  }
});

test('E05-REQ-09: 0% enquanto o cadastro não está concluído, e num banco vazio', () => {
  com(
    [A, B],
    ({ db, reg, da }) => {
      reg('a1', 10, 10);
      da(0);
      db.exec('UPDATE materia SET peso = NULL');
      da(0, 'sem pesos');
    },
    false,
  );
  const db = openDb(join(tmp, 'vazio.db'));
  assert.deepEqual(editalFechado(db), { porcento: 0 });
  db.close();
});

test('E05-REQ-23: concluído sem matéria ou com matéria sem peso: nulo, com 0, 1 ou todos os tópicos fechados', async () => {
  const estados: [string, string[], number][] = [
    ['nenhum', [], 0],
    ['um', ['a1'], 25],
    ['todos', ['a', 'b'], 100],
  ];
  for (const [nome, fechar, porcento] of estados)
    com([A, B], ({ db, reg, da }) => {
      for (const onde of fechar) reg(onde, 10, 7);
      da(porcento, nome);
      db.exec("UPDATE materia SET peso = NULL WHERE nome = 'B'");
      da(null, `${nome}: B sem peso`);
      db.exec('UPDATE materia SET peso = NULL');
      da(null, `${nome}: nenhuma com peso`);
      db.exec("UPDATE materia SET peso = 30, retirado_em = '2026-12-23T10:00:00'");
      da(null, `${nome}: sem matéria`);
    });

  const dbPath = join(tmp, 'rota-nula.db');
  const app = await start({ port: 0, dbPath, webDir: tmp });
  try {
    assert.ok(salvarEdital(app.db, { modo: 'aba', edital: [A, B] }).ok);
    app.db.exec("UPDATE cadastro SET concluido_em = '2026-12-23T09:00:00'; UPDATE materia SET peso = NULL WHERE nome = 'B'");
    const r = await fetch(`http://127.0.0.1:${app.port}/api/edital-fechado`);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), '{"porcento":null}');
  } finally {
    await app.close();
  }
});

test('E05-REQ-07: GET /api/edital-fechado; outro método é recusado', async () => {
  const app = await start({ port: 0, dbPath: join(tmp, 'rota.db'), webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/edital-fechado`;
    assert.deepEqual(await (await fetch(url)).json(), { porcento: 0 });
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  } finally {
    await app.close();
  }
});

// História 5.2. HOJE é quarta-feira; a semana vai de 21 a 27 de dezembro. ----------------

const ler = (db: DatabaseSync, semana: string | null = null, hoje = HOJE) => lerEntregas(db, semana, hoje)!;
const limitar = (db: DatabaseSync, limites: number[]) =>
  assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites }, HOJE).ok);
/** Por dia_semana: 2 h de segunda a sexta. */
const uteis = (min: number) => [0, min, min, min, min, min, 0];
const concluidoEm = (db: DatabaseSync, dia: string) => db.prepare('UPDATE cadastro SET concluido_em = ?').run(`${dia}T09:00:00`);

test('E05-REQ-12/14/19: blocos, acerto e horas contam o que saiu do edital, em linha própria', () =>
  com([A, materia('C', 5, { c: ['c1'] }), B], ({ db, reg, editar }) => {
    reg('a1', 10, 7);
    reg('a2', 9, 3);
    reg('c1', 14, 9, { chutes: 1, consultadas: 1 });
    editar((e) => e.filter((m) => m.nome !== 'C'));
    const e = ler(db);
    assert.equal(e.blocos, 2);
    assert.deepEqual(
      e.materias.map((m) => [m.nome, m.fechados, m.total, textoAcerto(m)]),
      [
        ['A', 1, 3, '52% em 19 questões'],
        ['B', 0, 2, null],
      ],
    );
    assert.equal(textoAcerto(e.retirados), '50% em 14 questões');
    assert.equal(textoAcerto(e.total, 'questão nova', 'questões novas'), '51% em 33 questões novas');
    assert.equal(e.semana.ativo, 120);
  }));

test('E05-REQ-13/14: retirar o assunto leva o acerto para "retirados"; retirar só o tópico o deixa na matéria', () =>
  com([materia('A', 30, { a: ['a1', 'a2', 'a3'], d: ['d1'] }), B], ({ db, reg, editar }) => {
    reg('a1', 10, 7);
    reg('d1', 14, 7);
    const ver = () => {
      const { materias, retirados, total } = ler(db);
      const [m] = materias;
      return [m.fechados, m.total, textoAcerto(m), textoAcerto(retirados), textoAcerto(total)];
    };
    editar((e) => e.map((m) => ({ ...m, assuntos: m.assuntos.filter((a) => a.nome !== 'd') })));
    assert.deepEqual(ver(), [1, 3, '70% em 10 questões', '50% em 14 questões', '58% em 24 questões']);
    editar(semTopicos('a1'));
    assert.deepEqual(ver(), [0, 2, '70% em 10 questões', '50% em 14 questões', '58% em 24 questões']);
  }));

test('E05-REQ-13: os tópicos fechados são os da barra', () =>
  com([A, B], ({ db, reg, da }) => {
    reg('a1', 10, 7);
    reg('b1', 10, 7);
    const { materias } = ler(db);
    assert.deepEqual(
      materias.map((m) => [m.fechados, m.total]),
      [
        [1, 3],
        [1, 2],
      ],
    );
    assert.equal(porcentoFechado(lerCadastro(db).edital, materias), 37);
    da(37);
  }));

test('E05-REQ-17: previsto do cadastro atual, sem os dias anteriores à conclusão', () =>
  com([A], ({ db, reg }) => {
    limitar(db, uteis(120));
    concluidoEm(db, '2026-12-01');
    assert.equal(ler(db).semana.previsto, 600);
    concluidoEm(db, '2026-12-23');
    const { semana } = ler(db);
    assert.deepEqual(
      semana.dias.map((d) => [d.dia, d.previsto]),
      [
        ['2026-12-21', null],
        ['2026-12-22', null],
        ['2026-12-23', 120],
        ['2026-12-24', 120],
        ['2026-12-25', 120],
        ['2026-12-26', 0],
        ['2026-12-27', 0],
      ],
    );
    assert.equal(semana.previsto, 360);
    // Mudar o limite muda também a semana passada.
    concluidoEm(db, '2026-12-01');
    reg('a1', 10, 7, { inicio: '2026-12-15T10:00:00' });
    limitar(db, uteis(180));
    const passada = ler(db, '2026-12-16').semana;
    assert.deepEqual([passada.dias[0].dia, passada.previsto, passada.dias[1].previsto], ['2026-12-14', 900, 180]);
    // Semana inteira antes da conclusão.
    concluidoEm(db, '2026-12-23');
    assert.equal(ler(db, '2026-12-16').semana.previsto, null);
  }));

test('E05-REQ-17: dia com limite zero tem previsto zero, não nulo; o que foi feito nele entra na semana', () =>
  com([A], ({ db, reg }) => {
    limitar(db, [60, 60, 60, 0, 60, 60, 60]);
    concluidoEm(db, '2026-12-01');
    reg('a1', 10, 7, { minutos: 40 });
    const { semana } = ler(db);
    const quarta = semana.dias[2];
    assert.deepEqual([quarta.dia, quarta.previsto, quarta.ativo], [HOJE, 0, 40]);
    assert.equal(textoFeito(quarta), '40 min');
    assert.equal(textoFeito(semana), '40 min de 6 h');
  }));

test('E05-REQ-17: o previsto é limitado pelo tempo livre do dia', () =>
  com([A], ({ db }) => {
    concluidoEm(db, '2026-12-01');
    limitar(db, Array(7).fill(1440));
    // 24 h menos 8 h de sono.
    assert.deepEqual(ler(db).semana.dias.map((d) => d.previsto), Array(7).fill(960));
  }));

test('E05-REQ-18/19 / INV-10: ativo e passivo separados, no dia em que o bloco começou, com os parciais', () =>
  com([A], ({ db, reg }) => {
    const inicio = '2026-12-22T14:00:00';
    reg('a1', 0, 0, { inicio, minutos: 20, atividade: 'leitura' });
    reg('a1', 5, 3, { inicio, minutos: 40 });
    reg('a1', 10, 7, { inicio: '2026-12-20T23:40:00', minutos: 40 });
    reg('a1', 10, 7, { inicio: '2026-12-27T23:40:00', minutos: 30 });
    const atual = ler(db).semana;
    assert.deepEqual([atual.ativo, atual.passivo], [70, 20]);
    assert.deepEqual([atual.dias[1].ativo, atual.dias[1].passivo, atual.dias[6].ativo], [40, 20, 30]);
    const antes = ler(db, '2026-12-20').semana;
    assert.deepEqual([antes.ativo, antes.dias[6].dia, antes.dias[6].ativo], [40, '2026-12-20', 40]);
  }));

test('E05-REQ-20: da semana do primeiro registro à atual', () =>
  com([A], ({ db, reg }) => {
    const pontas = (semana: string | null) => {
      const { dias, temAnterior, temProxima } = ler(db, semana).semana;
      return [dias[0].dia, temAnterior, temProxima];
    };
    assert.deepEqual(pontas(null), ['2026-12-21', false, false]);
    reg('a1', 10, 7, { inicio: '2026-12-13T10:00:00' }); // domingo, duas semanas antes
    assert.deepEqual(pontas(null), ['2026-12-21', true, false]);
    assert.deepEqual(pontas('2026-12-14'), ['2026-12-14', true, true]);
    assert.deepEqual(pontas('2026-12-07'), ['2026-12-07', false, true]);
    assert.deepEqual(pontas('2020-01-01'), ['2026-12-07', false, true]);
    assert.deepEqual(pontas('2030-01-01'), ['2026-12-21', true, false]);
    assert.equal(lerEntregas(db, '2026-02-30', HOJE), null);
  }));

test('E05-REQ-20: o primeiro registro pode ser só de leitura ou de item retirado do edital', () => {
  const inicio = '2026-12-09T10:00:00';
  const voltar = (db: DatabaseSync) => {
    const { dias, temAnterior } = ler(db, '2020-01-01').semana;
    assert.equal(ler(db).semana.temAnterior, true);
    assert.deepEqual([dias[0].dia, temAnterior], ['2026-12-07', false]);
    assert.equal(ler(db, '2026-12-14').semana.temAnterior, true);
  };
  com([A], ({ db, reg }) => {
    reg('a1', 0, 0, { inicio, atividade: 'leitura' });
    voltar(db);
  });
  com([A, B], ({ db, reg, editar }) => {
    reg('b1', 10, 7, { inicio });
    editar((e) => e.filter((m) => m.nome !== 'B'));
    voltar(db);
  });
});

test('E05-REQ-14/15/17: textos', () => {
  assert.deepEqual(['2026-12-27', '2026-12-28', '2027-01-01'].map(segundaDe), ['2026-12-21', '2026-12-28', '2026-12-28']);
  assert.equal(textoSemana('2026-12-21'), 'Semana de 21 a 27 de dezembro');
  assert.equal(textoSemana('2026-12-28'), 'Semana de 28 de dezembro a 3 de janeiro');
  assert.equal(textoAcerto({ limpas: 0, novas: 0 }), null);
  assert.equal(textoAcerto({ limpas: 0, novas: 1 }), '0% em 1 questão');
  assert.equal(textoAcerto({ limpas: 29, novas: 100 }), '29% em 100 questões'); // 29 / 100 * 100 dá 28,999…
  assert.equal(textoFeito({ previsto: 120, ativo: 60, passivo: 20 }), '1 h 20 min de 2 h');
  assert.equal(textoFeito({ previsto: null, ativo: 40, passivo: 0 }), '40 min');
  assert.equal(textoAtivoPassivo({ previsto: 0, ativo: 0, passivo: 0 }), null);
  assert.equal(textoAtivoPassivo({ previsto: 0, ativo: 60, passivo: 20 }), 'Ativo 1 h · Passivo 20 min');
});

test('GET /api/entregas: método e semana inválidos são recusados; ler não muda o banco', async () => {
  const app = await start({ port: 0, dbPath: join(tmp, 'rota2.db'), webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/entregas`;
    const antes = app.db.prepare('SELECT total_changes() AS n').get();
    assert.equal((await fetch(url)).status, 200);
    assert.deepEqual(app.db.prepare('SELECT total_changes() AS n').get(), antes);
    assert.equal((await fetch(`${url}?semana=ontem`)).status, 400);
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  } finally {
    await app.close();
  }
});

test('E05-REQ-19: a semana é a do relógio deste computador, não a do UTC', async () => {
  const fuso = process.env.TZ;
  process.env.TZ = 'America/Sao_Paulo';
  // Domingo, 27 de dezembro, 23:30 em São Paulo. Só o `Date`: os temporizadores do `fetch` continuam.
  mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 28, 2, 30) });
  try {
    const app = await start({ port: 0, dbPath: join(tmp, 'fuso.db'), webDir: tmp });
    try {
      const { semana } = (await (await fetch(`http://127.0.0.1:${app.port}/api/entregas`)).json()) as ReturnType<typeof ler>;
      assert.deepEqual([semana.dias[0].dia, semana.dias[6].dia], ['2026-12-21', '2026-12-27']);
    } finally {
      await app.close();
    }
  } finally {
    mock.timers.reset();
    if (fuso === undefined) delete process.env.TZ;
    else process.env.TZ = fuso;
  }
});
