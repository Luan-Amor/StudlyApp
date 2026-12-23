import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDb, schemaVersion } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { lerCiclo } from './ciclo.ts';
import { start } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-ciclo-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const novo = () => join(tmp, `c${++n}.db`);

const HOJE = '2026-12-23'; // quarta-feira
const materia = (nome: string, peso: number, faixaBase: boolean, assuntos = ['Único']) => ({
  nome,
  peso,
  faixaBase,
  assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: a }] })),
});
const EDITAL = [
  materia('Português', 20, true),
  materia('Raciocínio Lógico', 10, true),
  materia('Constitucional', 40, false, ['A1', 'A2', 'A3']),
  materia('Administrativo', 20, false),
  materia('Informática', 10, false),
];
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const HORA = Array(7).fill(60);

function semear(db: DatabaseSync, edital: unknown = EDITAL, limites: unknown = HORA, semana: unknown = SONO) {
  assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
  assert.ok(salvarProva(db, { modo: 'aba', data: '2027-06-12' }, HOJE).ok);
  assert.ok(salvarSemana(db, { modo: 'rascunho', semana, limites }, HOJE).ok);
}
const ciclo = (db: DatabaseSync) => lerCiclo(db, lerCadastro(db));
const blocosNoBanco = (db: DatabaseSync) => (db.prepare('SELECT COUNT(*) AS n FROM bloco_planejado').get() as { n: number }).n;

/** Banco criado pelo esquema antigo de verdade, com cadastro concluído. */
function bancoV1(): string {
  const path = novo();
  const db = new DatabaseSync(path);
  db.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v1.fixture.sql'), 'utf8'));
  db.exec(`
    PRAGMA user_version = 1;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (3, 'Português', 20, 1, 1), (7, 'Constitucional', 40.5, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (5, 3, 'Sintaxe', 1), (9, 7, 'Direitos', 1);
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (2, 5, 'Crase', 1), (4, 9, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
      VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
             ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420),('trabalho',1,480,1020);
  `);
  db.close();
  return path;
}
const TABELAS_V1 = ['materia', 'assunto', 'topico', 'prova', 'cadastro', 'faixa_horario', 'registro_bloco', 'caderno_erro'];
const retrato = (db: DatabaseSync) => TABELAS_V1.map((t) => db.prepare(`SELECT * FROM ${t} ORDER BY id`).all().map((r) => ({ ...r })));

test('E02-REQ-04: banco v1 migra sem tocar nos dados; salvar os limites que faltavam gera o 1º ciclo', () => {
  const path = bancoV1();
  const antigo = new DatabaseSync(path);
  const antes = retrato(antigo);
  antigo.close();

  let db = openDb(path);
  assert.equal(schemaVersion(db), 2);
  assert.deepEqual(retrato(db), antes);
  assert.deepEqual(ciclo(db), { faltamLimites: true, especificasNaoCabem: false, blocos: [] });
  db.close();

  // Reabrir não migra de novo.
  db = openDb(path);
  try {
    const semana = lerCadastro(db).semana;
    // Recusado: nada muda.
    assert.equal(salvarSemana(db, { modo: 'aba', semana, limites: Array(7).fill(0) }, HOJE).ok, false);
    assert.equal(blocosNoBanco(db), 0);
    // Salvar outra aba não pede os limites nem gera ciclo.
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-06-12' }, HOJE).ok);
    assert.equal(blocosNoBanco(db), 0);

    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites: HORA }, HOJE).ok);
    assert.deepEqual(retrato(db), antes);
    const c = ciclo(db);
    assert.equal(c.faltamLimites, false);
    assert.equal(c.blocos[0].dia, HOJE);
    assert.deepEqual(new Set(c.blocos.map((b) => b.faixa)), new Set(['base', 'especifica']));

    // Salvar a semana de novo não refaz o ciclo (história 2.2).
    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites: Array(7).fill(240) }, HOJE).ok);
    assert.deepEqual(ciclo(db), c);
  } finally {
    db.close();
  }
});

test('banco v1 migrado tem as mesmas colunas de um banco novo', () => {
  const colunas = (path: string) => {
    const db = openDb(path);
    const c = db.prepare('SELECT name, type, "notnull", dflt_value FROM pragma_table_info(\'bloco_planejado\')').all().map((r) => ({ ...r }));
    db.close();
    return c;
  };
  assert.deepEqual(colunas(bancoV1()), colunas(novo()));
});

test('E02-REQ-05/10/16/18: concluir grava o ciclo a partir de hoje com os dados de cada bloco', () => {
  const db = openDb(novo());
  try {
    semear(db);
    assert.ok(concluir(db, HOJE).ok);
    const { blocos, especificasNaoCabem } = ciclo(db);
    assert.equal(especificasNaoCabem, false);
    assert.equal(blocos.length, 14);
    const { id: _, ...primeiro } = blocos[0];
    assert.deepEqual(primeiro, {
      dia: HOJE, faixa: 'base', materia: 'Português', assunto: 'Único', duracao: 18, questoes: 10, leitura: 6,
    });
    const constitucional = blocos.filter((b) => b.materia === 'Constitucional');
    assert.deepEqual(constitucional.map((b) => [b.assunto, b.duracao, b.questoes, b.leitura]), [
      ['A1', 42, 14, 14], ['A2', 42, 14, 14], ['A3', 42, 14, 14], ['A1', 42, 14, 0],
    ]);
    assert.deepEqual(
      db.prepare('SELECT DISTINCT atividade, estado FROM bloco_planejado').all().map((r) => ({ ...r })),
      [{ atividade: 'questoes', estado: 'pendente' }],
    );
    // Concluir de novo não duplica.
    assert.ok(concluir(db, HOJE).ok);
    assert.equal(blocosNoBanco(db), 14);
    // Só os pendentes aparecem.
    db.prepare("UPDATE bloco_planejado SET estado = 'feito' WHERE ordem = 1").run();
    assert.equal(ciclo(db).blocos.length, 13);
  } finally {
    db.close();
  }
});

test('E02-REQ-05: se a gravação do ciclo falhar, o cadastro continua não concluído', () => {
  const db = openDb(novo());
  try {
    semear(db);
    db.exec("CREATE TRIGGER quebra BEFORE INSERT ON bloco_planejado WHEN NEW.ordem = 3 BEGIN SELECT RAISE(ABORT, 'disco cheio'); END");
    assert.throws(() => concluir(db, HOJE), /disco cheio/);
    assert.equal(lerCadastro(db).concluido, false);
    assert.equal(blocosNoBanco(db), 0);
    db.exec('DROP TRIGGER quebra');
    assert.ok(concluir(db, HOJE).ok);
  } finally {
    db.close();
  }
});

test('E02-REQ-03: limite de 4 h com 2 h livres planeja 120 min', () => {
  const db = openDb(novo());
  try {
    // Todo dia: sono 00:00–08:00 e trabalho 08:00–22:00.
    const semana = [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [
      { tipo: 'sono', dia: d, inicio: 0, fim: 480 },
      { tipo: 'trabalho', dia: d, inicio: 480, fim: 1320 },
    ]);
    semear(db, EDITAL, Array(7).fill(240), semana);
    assert.ok(concluir(db, HOJE).ok);
    const total = ciclo(db).blocos.filter((b) => b.dia === HOJE).reduce((s, b) => s + b.duracao, 0);
    assert.equal(total, 120);
  } finally {
    db.close();
  }
});

test('E02-REQ-06/07: aviso só quando há específicas que não couberam', () => {
  for (const [edital, aviso] of [
    [[materia('Base', 60, true), materia('Específica', 10, false)], true],
    [[materia('Base', 60, true)], false],
  ] as const) {
    const db = openDb(novo());
    try {
      semear(db, edital);
      assert.ok(concluir(db, HOJE).ok);
      const c = ciclo(db);
      assert.equal(c.especificasNaoCabem, aviso);
      assert.equal(c.blocos.length, 7);
      assert.ok(c.blocos.every((b) => b.faixa === 'base'));
      // Aumentar os limites não refaz o ciclo, então os blocos e o aviso ficam.
      assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(600) }, HOJE).ok);
      assert.deepEqual(ciclo(db), c);
      // Blocos feitos também contam.
      db.prepare("UPDATE bloco_planejado SET estado = 'feito'").run();
      assert.deepEqual(ciclo(db), { ...c, blocos: [] });
    } finally {
      db.close();
    }
  }
});

test('E02-REQ-14/16: registros decidem o assunto (sem chute nem consulta) e tiram a leitura', () => {
  const db = openDb(novo());
  try {
    semear(db);
    const ids = lerCadastro(db).edital[2].assuntos.map((a) => a.id!);
    const reg = db.prepare(
      `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes, novas_consultadas)
       VALUES (?, 'questoes', 'ativo', '2026-12-22T08:00:00', 30, 10, ?, ?, ?)`,
    );
    reg.run(ids[0], 5, 0, 0); // 50%
    reg.run(ids[1], 9, 4, 2); // 30%
    reg.run(ids[2], 4, 0, 0); // 40%
    assert.ok(concluir(db, HOJE).ok);
    const b = ciclo(db).blocos.filter((x) => x.materia === 'Constitucional');
    assert.deepEqual(b.map((x) => [x.assunto, x.leitura]), [['A2', 0], ['A3', 0], ['A1', 0], ['A2', 0]]);
  } finally {
    db.close();
  }
});

test('GET /api/ciclo responde o ciclo; outro método = 405', async () => {
  const app = await start({ port: 0, dbPath: novo(), webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/ciclo`;
    assert.deepEqual(await (await fetch(url)).json(), { faltamLimites: true, especificasNaoCabem: false, blocos: [] });
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  } finally {
    await app.close();
  }
});
