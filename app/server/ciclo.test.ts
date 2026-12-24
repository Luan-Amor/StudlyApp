import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDb, SCHEMA_VERSION, schemaVersion, transacao } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { atualizarCiclo, lerCiclo } from './ciclo.ts';
import { proximoEmDia } from './proximo.ts';
import type { Ciclo } from '../shared/ciclo.ts';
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
const VAZIO = { faltamLimites: true, provaPassada: false, especificasNaoCabem: false, nadaAteProva: false, revisoes: [], revisoesPassam: 0, haOutroDia: false, blocos: [] };

function semear(db: DatabaseSync, edital: unknown = EDITAL, limites: unknown = HORA, semana: unknown = SONO) {
  assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
  assert.ok(salvarProva(db, { modo: 'aba', data: '2027-06-12' }, HOJE).ok);
  assert.ok(salvarSemana(db, { modo: 'rascunho', semana, limites }, HOJE).ok);
}
/** O que GET /api/ciclo faz, com data simulada. */
const ciclo = (db: DatabaseSync, hoje = HOJE) =>
  transacao(db, () => {
    atualizarCiclo(db, lerCadastro(db), hoje);
    return lerCiclo(db, lerCadastro(db), hoje);
  });
const blocosNoBanco = (db: DatabaseSync) => (db.prepare('SELECT COUNT(*) AS n FROM bloco_planejado').get() as { n: number }).n;

const minutosEm = (c: Ciclo, dia: string) => c.blocos.filter((b) => b.dia === dia).reduce((n, b) => n + b.duracao, 0);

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
/** Ciclos de um banco antigo depois da migração: não se sabe onde começaram. */
const semLimite = (ciclos: object[]) => ciclos.map((l) => ({ ...l, bloco_ate: 0 }));
/** O retrato de um banco antigo depois da migração: as mesmas linhas, com nada retirado do edital. */
const comRetirada = <T extends object>(tabelas: T[][]) =>
  tabelas.map((linhas, i) => (i < 3 ? linhas.map((l) => ({ ...l, retirado_em: null })) : linhas));

test('E02-REQ-04: banco v1 migra sem tocar nos dados; salvar os limites que faltavam gera o 1º ciclo', () => {
  const path = bancoV1();
  const antigo = new DatabaseSync(path);
  const antes = comRetirada(retrato(antigo));
  antigo.close();

  let db = openDb(path);
  assert.equal(schemaVersion(db), SCHEMA_VERSION);
  assert.deepEqual(retrato(db), antes);
  assert.deepEqual(ciclo(db), VAZIO);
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

    // Salvar igual não muda nada; mudar os limites refaz os pendentes (E02-REQ-21).
    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites: HORA }, HOJE).ok);
    assert.deepEqual(ciclo(db), c);
    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites: Array(7).fill(240) }, HOJE).ok);
    assert.ok(minutosEm(ciclo(db), HOJE) > 60);
  } finally {
    db.close();
  }
});

test('banco v1 migrado tem as mesmas colunas de um banco novo', () => {
  const colunas = (path: string) => {
    const db = openDb(path);
    const c = ['materia', 'assunto', 'topico', 'ciclo', 'bloco_planejado'].map((t) =>
      db.prepare('SELECT name, type, "notnull", dflt_value FROM pragma_table_info(?)').all(t).map((r) => ({ ...r })),
    );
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
      // E02-REQ-23: o ciclo só da base continua até o último bloco; depois vem o seguinte.
      db.prepare("UPDATE bloco_planejado SET estado = 'feito' WHERE id <> ?").run(c.blocos[6].id);
      assert.deepEqual(ciclo(db).blocos.map((b) => b.id), [c.blocos[6].id]);
      db.exec("UPDATE bloco_planejado SET estado = 'feito'");
      const seguinte = ciclo(db, '2026-12-30');
      assert.deepEqual([seguinte.blocos.length, seguinte.blocos[0].dia, seguinte.especificasNaoCabem], [7, '2026-12-30', aviso]);
      // E02-REQ-21: com mais tempo, as específicas passam a caber e o aviso some.
      assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(600) }, '2026-12-30').ok);
      const maior = ciclo(db, '2026-12-30');
      assert.equal(maior.especificasNaoCabem, false);
      assert.equal(maior.blocos.some((b) => b.faixa === 'especifica'), aviso);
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
    // Prioridade 40 × (1 − 40%) = 24, contra 10 da Informática: 2 blocos (E02-REQ-24).
    assert.deepEqual(b.map((x) => [x.assunto, x.leitura]), [['A2', 0], ['A3', 0]]);
  } finally {
    db.close();
  }
});

test('GET /api/ciclo responde o ciclo; outro método = 405', async () => {
  const app = await start({ port: 0, dbPath: novo(), webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/ciclo`;
    assert.deepEqual(await (await fetch(url)).json(), VAZIO);
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  } finally {
    await app.close();
  }
});

// História 2.2: o ciclo ao longo do tempo ------------------------------------

const maisDias = (n: number) => new Date(Date.parse(`${HOJE}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** Banco com o cadastro concluído em HOJE. */
function concluido(edital: unknown = EDITAL, limites: unknown = HORA): DatabaseSync {
  const db = openDb(novo());
  semear(db, edital, limites);
  assert.ok(concluir(db, HOJE).ok);
  return db;
}
const seq = (c: Ciclo, faixa: string) => c.blocos.filter((b) => b.faixa === faixa).map((b) => b.id);
const nomes = (c: Ciclo, faixa: string) => c.blocos.filter((b) => b.faixa === faixa).map((b) => `${b.materia}/${b.assunto}`);
const marcar = (db: DatabaseSync, id: number, estado = 'feito') =>
  db.prepare('UPDATE bloco_planejado SET estado = ? WHERE id = ?').run(estado, id);
const naoPendentes = (db: DatabaseSync) =>
  db.prepare("SELECT * FROM bloco_planejado WHERE estado <> 'pendente' ORDER BY id").all().map((r) => ({ ...r }));
const tudo = (db: DatabaseSync) => db.prepare('SELECT * FROM bloco_planejado ORDER BY id').all().map((r) => ({ ...r }));
function registrar(db: DatabaseSync, nome: string, novas: number, certas: number, chutes = 0, consultadas = 0) {
  const { id } = db.prepare('SELECT a.id FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE m.nome = ? LIMIT 1').get(nome) as { id: number };
  db.prepare(
    `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes, novas_consultadas)
     VALUES (?, 'questoes', 'ativo', '2026-12-23T08:00:00', 30, ?, ?, ?, ?)`,
  ).run(id, novas, certas, chutes, consultadas);
}
const comPesos = (db: DatabaseSync, pesos: Record<string, number>) =>
  lerCadastro(db).edital.map((m) => ({ ...m, peso: pesos[m.nome] ?? m.peso }));

test('E02-REQ-19 / INV-9: três dias perdidos deslocam o ciclo na mesma sequência; reabrir não muda nada', () => {
  const db = concluido();
  try {
    const antes = ciclo(db);
    const depois = ciclo(db, maisDias(3));
    assert.equal(depois.blocos[0].dia, maisDias(3));
    for (const f of ['base', 'especifica']) assert.deepEqual(seq(depois, f), seq(antes, f));
    const gravado = tudo(db);
    assert.deepEqual(ciclo(db, maisDias(3)), depois);
    assert.deepEqual(tudo(db), gravado);
  } finally {
    db.close();
  }
});

test('E02-REQ-19: depois de dias perdidos, hoje com 4 h recebe só 2 blocos da base', () => {
  const limites = [...HORA];
  limites[6] = 240; // 2026-12-26 é sábado
  const db = concluido(EDITAL, limites);
  try {
    const hoje = ciclo(db, maisDias(3)).blocos.filter((b) => b.dia === maisDias(3));
    assert.deepEqual(hoje.map((b) => [b.faixa, b.duracao]), [['base', 36], ['base', 36], ['especifica', 56], ['especifica', 56], ['especifica', 56]]);
  } finally {
    db.close();
  }
});

test('E02-REQ-19: a base feita antes das específicas continua o rodízio até a última', () => {
  const db = concluido();
  try {
    const c = ciclo(db);
    for (const id of seq(c, 'base')) marcar(db, id);
    const d = ciclo(db, maisDias(7));
    assert.deepEqual(seq(d, 'especifica'), seq(c, 'especifica'));
    // Sete blocos P R P P R P P; o oitavo em diante segue o mesmo rodízio.
    const dois = [...nomes(c, 'base'), ...nomes(d, 'base')].map((n) => n[0]).join('');
    assert.equal(dois, 'PRPPRPPRPPRPPR');
    assert.ok(d.blocos.every((b) => b.faixa === 'especifica' || b.leitura === 0));
  } finally {
    db.close();
  }
});

test('E02-REQ-19: bloco de hoje já feito desconta do tempo de hoje', () => {
  const db = concluido(EDITAL, Array(7).fill(240));
  try {
    const c = ciclo(db);
    marcar(db, seq(c, 'base')[0]);
    marcar(db, seq(c, 'especifica')[0], 'em_andamento');
    assert.ok(salvarEdital(db, { modo: 'aba', edital: comPesos(db, { Informática: 11 }) }, HOJE).ok);
    const usados = naoPendentes(db).reduce((n, b) => n + (b.duracao_min as number), 0);
    const hoje = ciclo(db).blocos.filter((b) => b.dia === HOJE);
    assert.deepEqual(hoje.map((b) => b.faixa), ['base', 'especifica', 'especifica']);
    assert.ok(usados + hoje.reduce((n, b) => n + b.duracao, 0) <= 240);
  } finally {
    db.close();
  }
});

test('E02-REQ-20: específica de 56 min que passa para dia de 1 h fica com 42 min, 14 questões e 14 de leitura', () => {
  const limites = [...HORA];
  limites[3] = 240; // HOJE é quarta
  const db = concluido(EDITAL, limites);
  try {
    const antes = ciclo(db).blocos.find((b) => b.faixa === 'especifica')!;
    assert.deepEqual([antes.duracao, antes.leitura], [56, 19]);
    const depois = ciclo(db, maisDias(1)).blocos.find((b) => b.id === antes.id)!;
    assert.deepEqual([depois.dia, depois.duracao, depois.questoes, depois.leitura], [maisDias(1), 42, 14, 14]);
  } finally {
    db.close();
  }
});

test('E02-REQ-21/22: mudar o peso refaz os pendentes e não toca no feito nem no em andamento', () => {
  const db = concluido();
  try {
    const c = ciclo(db);
    marcar(db, seq(c, 'especifica')[0]);
    marcar(db, seq(c, 'especifica')[1], 'em_andamento');
    const fixos = naoPendentes(db);
    const inf = (x: Ciclo) => nomes(x, 'especifica').filter((n) => n.startsWith('Informática')).length;
    assert.equal(inf(ciclo(db)), 1);
    assert.ok(salvarEdital(db, { modo: 'aba', edital: comPesos(db, { Informática: 40 }) }, HOJE).ok);
    const d = ciclo(db);
    assert.deepEqual(naoPendentes(db), fixos);
    // 40/20/40 = 2, 1 e 2 blocos; Constitucional e Administrativo já têm um cada.
    assert.deepEqual(nomes(d, 'especifica').sort(), ['Constitucional/A2', 'Informática/Único', 'Informática/Único']);
  } finally {
    db.close();
  }
});

test('E02-REQ-21/25: registro novo no meio do ciclo não muda a sequência, nem ao virar o dia nem ao refazer por limite', () => {
  const db = concluido();
  try {
    const c = ciclo(db);
    marcar(db, seq(c, 'especifica')[0]);
    marcar(db, seq(c, 'base')[0]);
    const [base, esp] = [nomes(c, 'base').slice(1), nomes(c, 'especifica').slice(1)];
    registrar(db, 'Constitucional', 10, 10);
    registrar(db, 'Português', 10, 10);
    const conferir = (x: Ciclo) => {
      assert.deepEqual(nomes(x, 'especifica'), esp);
      assert.deepEqual(nomes(x, 'base').slice(0, base.length), base);
    };
    conferir(ciclo(db));
    conferir(ciclo(db, maisDias(1)));
    const antes = tudo(db);
    assert.ok(salvarEdital(db, { modo: 'aba', edital: lerCadastro(db).edital }, maisDias(1)).ok);
    assert.deepEqual(tudo(db), antes);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(61) }, maisDias(1)).ok);
    conferir(ciclo(db, maisDias(1)));
  } finally {
    db.close();
  }
});

test('E02-REQ-21: excluir a matéria tira todos os blocos dela; recusa e falha não mudam nada', () => {
  const db = concluido();
  try {
    const c = ciclo(db);
    marcar(db, c.blocos.find((b) => b.materia === 'Administrativo')!.id);
    const antes = tudo(db);
    const r = salvarEdital(db, { modo: 'aba', edital: comPesos(db, { Informática: 0 }) }, HOJE);
    assert.deepEqual([r.ok, tudo(db)], [false, antes]);

    db.exec("CREATE TRIGGER quebra BEFORE INSERT ON bloco_planejado BEGIN SELECT RAISE(ABORT, 'disco cheio'); END");
    const cadastro = lerCadastro(db);
    assert.throws(() => salvarEdital(db, { modo: 'aba', edital: comPesos(db, { Informática: 40 }) }, HOJE), /disco cheio/);
    assert.deepEqual([lerCadastro(db), tudo(db)], [cadastro, antes]);
    db.exec('DROP TRIGGER quebra');

    const { id } = cadastro.edital.find((m) => m.nome === 'Administrativo')!;
    assert.ok(salvarEdital(db, { modo: 'aba', edital: cadastro.edital.filter((m) => m.id !== id) }, HOJE).ok);
    assert.equal(tudo(db).filter((b) => b.materia_id === id).length, 0);
    assert.deepEqual(new Set(ciclo(db).blocos.map((b) => b.materia)), new Set(['Português', 'Raciocínio Lógico', 'Constitucional', 'Informática']));
  } finally {
    db.close();
  }
});

test('E02-REQ-23/24 / INV-2: feitas as específicas, o ciclo seguinte segue o acerto limpo; a base pendente vem primeiro', () => {
  const db = concluido([materia('Português', 10, true), materia('B', 20, false), materia('A', 20, false), materia('C', 20, false)]);
  try {
    const c = ciclo(db);
    assert.deepEqual(nomes(c, 'especifica'), ['B/Único', 'A/Único', 'C/Único']);
    registrar(db, 'A', 10, 9, 6);
    registrar(db, 'B', 10, 5);
    registrar(db, 'C', 10, 10);
    const [ultima, ...outras] = seq(c, 'especifica').reverse();
    for (const id of outras) marcar(db, id);
    marcar(db, ultima, 'em_andamento');
    assert.deepEqual(seq(ciclo(db), 'especifica'), []); // em andamento ainda não terminou
    marcar(db, ultima);
    const feitos = naoPendentes(db);
    const d = ciclo(db, maisDias(1));
    // A 14, B 10, C 0: estreia por prioridade, e C (100%) recebe um bloco.
    assert.deepEqual(nomes(d, 'especifica'), ['A/Único', 'B/Único', 'C/Único']);
    assert.deepEqual(seq(d, 'base').slice(0, seq(c, 'base').length), seq(c, 'base'));
    assert.deepEqual(naoPendentes(db), feitos);
  } finally {
    db.close();
  }
});

test('E02-REQ-24: consulta também não é acerto limpo', () => {
  const db = concluido([materia('B', 20, false), materia('A', 20, false)]);
  try {
    registrar(db, 'A', 10, 9, 0, 6);
    registrar(db, 'B', 10, 5);
    for (const b of ciclo(db).blocos) marcar(db, b.id);
    assert.deepEqual(nomes(ciclo(db, maisDias(1)), 'especifica'), ['A/Único', 'B/Único']);
  } finally {
    db.close();
  }
});

test('E02-REQ-26: prova passada pede nova data sem blocos; com a data nova, a sequência continua de hoje', () => {
  const db = concluido();
  try {
    const c = ciclo(db);
    assert.ok(salvarProva(db, { modo: 'aba', data: maisDias(2) }, HOJE).ok);
    const curto = ciclo(db);
    assert.deepEqual([...new Set(curto.blocos.map((b) => b.dia))], [HOJE, maisDias(1), maisDias(2)]);
    assert.equal(tudo(db).filter((b) => (b.dia as string | null) !== null && (b.dia as string) > maisDias(2)).length, 0);

    const passou = ciclo(db, maisDias(3));
    assert.deepEqual([passou.provaPassada, passou.blocos], [true, []]);
    assert.equal(salvarProva(db, { modo: 'aba', data: maisDias(2) }, maisDias(3)).ok, false);
    assert.equal(ciclo(db, maisDias(3)).provaPassada, true);
    assert.ok(salvarProva(db, { modo: 'aba', data: maisDias(60) }, maisDias(3)).ok);
    const volta = ciclo(db, maisDias(3));
    assert.deepEqual([volta.provaPassada, volta.blocos[0].dia], [false, maisDias(3)]);
    for (const f of ['base', 'especifica']) assert.deepEqual(seq(volta, f), seq(c, f));
  } finally {
    db.close();
  }
});

test('E02-REQ-26: nada cabe até a prova: a tela recebe o aviso', () => {
  const limites = [...HORA];
  limites[3] = 0; // HOJE é quarta
  const db = concluido(EDITAL, limites);
  try {
    assert.ok(salvarProva(db, { modo: 'aba', data: HOJE }, HOJE).ok);
    const c = ciclo(db);
    assert.deepEqual([c.nadaAteProva, c.provaPassada, c.blocos], [true, false, []]);
  } finally {
    db.close();
  }
});

for (const [erros, certas, duracao, leitura] of [['', [10, 10], 40, 13], [', com a revisão dos registros com erro', [5, 7], 30, 10]] as const)
test(`E02-REQ-22: banco v2 migra sem mudar cadastro nem blocos, e o ciclo continua${erros}`, () => {
  const path = novo();
  const v2 = new DatabaseSync(path);
  v2.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v2.fixture.sql'), 'utf8'));
  v2.exec(`
    PRAGMA user_version = 2;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
      VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
             ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60);
    INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min)
      VALUES (4, 'base', 1, 1, 'questoes', 20, 1, 'feito', '2026-12-22', 7),
             (6, 'especifica', 2, 2, 'questoes', 40, 2, 'pendente', '2026-12-22', 13);
    INSERT INTO registro_bloco (id, bloco_id, assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
      VALUES (3, NULL, 2, 'questoes', 'ativo', '2026-12-21T08:00:00', 30, 10, ${certas[0]}), (8, 4, 1, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, ${certas[1]});
  `);
  const retratoV2 = (d: DatabaseSync) => [
    ...retrato(d),
    d.prepare('SELECT id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min FROM bloco_planejado ORDER BY id').all().map((r) => ({ ...r })),
  ];
  const antes = retratoV2(v2);
  v2.close();
  const db = openDb(path);
  try {
    assert.deepEqual(retratoV2(db), comRetirada(antes));
    assert.deepEqual(db.prepare('SELECT id, registro_ate FROM ciclo').all().map((r) => ({ ...r })), [{ id: 1, registro_ate: 8 }]);
    assert.ok(tudo(db).every((b) => b.ciclo_id === 1));
    const c = ciclo(db);
    assert.deepEqual(c.blocos.filter((b) => b.faixa === 'especifica').map((b) => [b.id, b.dia, b.duracao, b.leitura]), [[6, HOJE, duracao, leitura]]);
    assert.deepEqual(c.revisoes.map((r) => [r.assunto, r.duracao]), erros ? [['Direitos', 30]] : []);
  } finally {
    db.close();
  }
});

test('E03-REQ-18: banco v3 com os três estados e registros migra sem mudar nada; em andamento fica sem hora', () => {
  const path = novo();
  const v3 = new DatabaseSync(path);
  v3.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v3.fixture.sql'), 'utf8'));
  v3.exec(`
    PRAGMA user_version = 3;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
      VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
             ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60);
    INSERT INTO ciclo (id, registro_ate) VALUES (1, 0), (2, 3);
    INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min, ciclo_id)
      VALUES (4, 'base', 1, 1, 'questoes', 20, 1, 'feito', '2026-12-22', 7, 1),
             (6, 'especifica', 2, 2, 'questoes', 40, 2, 'em_andamento', '2026-12-23', 13, 2),
             (7, 'base', 1, 1, 'questoes', 20, 3, 'pendente', '2026-12-23', 0, 2);
    INSERT INTO registro_bloco (id, bloco_id, assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
      VALUES (3, 4, 1, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 7);
  `);
  const tabelas = (d: DatabaseSync) => [
    ...retrato(d),
    ...['limite_dia', 'ciclo'].map((t) => d.prepare(`SELECT * FROM ${t} ORDER BY 1`).all().map((r) => ({ ...r }))),
  ];
  const [antes, blocos] = [tabelas(v3), tudo(v3)];
  v3.close();
  const db = openDb(path);
  try {
    assert.equal(schemaVersion(db), SCHEMA_VERSION);
    assert.deepEqual(tabelas(db), [...comRetirada(antes.slice(0, -1)), semLimite(antes.at(-1)!)]);
    assert.deepEqual(tudo(db), blocos.map((b) => ({ ...b, iniciado_em: null })));
    const { estado } = proximoEmDia(db, new Date(2026, 11, 23, 9));
    assert.ok(estado.t === 'andamento');
    assert.deepEqual([estado.bloco.id, estado.iniciadoEm], [6, null]);
  } finally {
    db.close();
  }
});

test('E04-REQ-30: banco v4 com os três estados e registros migra sem mudar nada; nada fica retirado', () => {
  const path = novo();
  const v4 = new DatabaseSync(path);
  v4.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v4.fixture.sql'), 'utf8'));
  v4.exec(`
    PRAGMA user_version = 4;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
      VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
             ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60);
    INSERT INTO ciclo (id, registro_ate) VALUES (1, 0), (2, 3);
    INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min, ciclo_id, iniciado_em)
      VALUES (4, 'base', 1, 1, 'questoes', 20, 1, 'feito', '2026-12-22', 7, 1, '2026-12-22T08:00:00'),
             (6, 'especifica', 2, 2, 'questoes', 40, 2, 'em_andamento', '2026-12-23', 13, 2, '2026-12-23T08:30:00'),
             (7, 'base', 1, 1, 'questoes', 20, 3, 'pendente', '2026-12-23', 0, 2, NULL);
    INSERT INTO registro_bloco (id, bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
      VALUES (3, 4, 1, 1, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 7);
  `);
  const tabelas = (d: DatabaseSync) => [
    ...retrato(d),
    ...['limite_dia', 'ciclo'].map((t) => d.prepare(`SELECT * FROM ${t} ORDER BY 1`).all().map((r) => ({ ...r }))),
  ];
  const [antes, blocos] = [tabelas(v4), tudo(v4)];
  v4.close();
  const db = openDb(path);
  try {
    assert.equal(schemaVersion(db), SCHEMA_VERSION);
    assert.deepEqual(tabelas(db), [...comRetirada(antes.slice(0, -1)), semLimite(antes.at(-1)!)]);
    assert.deepEqual(tudo(db), blocos);
    const { estado } = proximoEmDia(db, new Date(2026, 11, 23, 9));
    assert.ok(estado.t === 'andamento');
    assert.deepEqual([estado.bloco.id, estado.iniciadoEm], [6, '2026-12-23T08:30:00']);
  } finally {
    db.close();
  }
});

test('E04-REQ-30: banco v5 com ciclos, os três estados, retirados e registros migra sem mudar nada; `bloco_ate` 0', () => {
  const path = novo();
  const v5 = new DatabaseSync(path);
  v5.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v5.fixture.sql'), 'utf8'));
  v5.exec(`
    PRAGMA user_version = 5;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
    INSERT INTO assunto (id, materia_id, nome, ordem, retirado_em) VALUES (3, 2, 'Saiu', 2, '2026-12-21T10:00:00');
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
      VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
             ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60);
    INSERT INTO ciclo (id, registro_ate) VALUES (1, 0), (2, 3);
    INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min, ciclo_id, iniciado_em)
      VALUES (4, 'base', 1, 1, 'questoes', 20, 1, 'feito', '2026-12-22', 7, 1, '2026-12-22T08:00:00'),
             (6, 'especifica', 2, 2, 'questoes', 40, 2, 'em_andamento', '2026-12-23', 13, 2, '2026-12-23T08:30:00'),
             (7, 'base', 1, 1, 'questoes', 20, 3, 'pendente', '2026-12-23', 0, 2, NULL);
    INSERT INTO registro_bloco (id, bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
      VALUES (2, NULL, 3, NULL, 'questoes', 'ativo', '2026-12-20T08:00:00', 20, 10, 7),
             (3, 4, 1, 1, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 7);
  `);
  const tabelas = (d: DatabaseSync) => [
    ...retrato(d),
    ...['limite_dia', 'ciclo'].map((t) => d.prepare(`SELECT * FROM ${t} ORDER BY 1`).all().map((r) => ({ ...r }))),
  ];
  const [antes, blocos] = [tabelas(v5), tudo(v5)];
  v5.close();
  const db = openDb(path);
  try {
    assert.equal(schemaVersion(db), SCHEMA_VERSION);
    assert.deepEqual(tabelas(db), [...antes.slice(0, -1), semLimite(antes.at(-1)!)]);
    assert.deepEqual(tudo(db), blocos);
    const { estado } = proximoEmDia(db, new Date(2026, 11, 23, 9));
    assert.ok(estado.t === 'andamento');
    assert.deepEqual([estado.bloco.id, estado.iniciadoEm], [6, '2026-12-23T08:30:00']);
  } finally {
    db.close();
  }
});

test('INV-9: 30 dias com faltas alternadas: nenhum bloco some, se repete ou sai da sequência', () => {
  const limites = [60, 240, 0, 40, 90, 60, 180];
  const db = concluido(EDITAL, limites);
  try {
    const feitos: number[] = [];
    let anterior = ciclo(db);
    let ciclos = 1;
    for (let d = 0; d < 30; d++) {
      const hoje = maisDias(d);
      const c = ciclo(db, hoje);
      const total = (db.prepare('SELECT COUNT(*) AS n FROM ciclo').get() as { n: number }).n;
      const novoCiclo = total > ciclos;
      ciclos = total;
      for (const f of ['base', 'especifica']) {
        const restavam = seq(anterior, f).filter((id) => !feitos.includes(id));
        // O que restava continua no começo da faixa, na mesma ordem.
        assert.deepEqual(seq(c, f).slice(0, restavam.length), restavam, `dia ${d}, ${f}`);
        if (f === 'especifica' && !novoCiclo) assert.equal(seq(c, f).length, restavam.length);
      }
      assert.ok(c.blocos.every((b) => b.dia >= hoje && !feitos.includes(b.id)));
      const porDia = Map.groupBy(c.blocos, (b) => b.dia);
      for (const [dia, l] of porDia) {
        const lim = limites[new Date(`${dia}T00:00:00Z`).getUTCDay()];
        assert.ok(l.reduce((n, b) => n + b.duracao, 0) <= lim, `limite de ${dia}`);
      }
      anterior = c;
      // Dia sim, dia não: estuda tudo, falta, faz só o primeiro, falta…
      const deHoje = porDia.get(hoje) ?? [];
      const faz = d % 2 ? [] : d % 4 ? deHoje.slice(0, 1) : deHoje;
      for (const b of faz) {
        marcar(db, b.id);
        feitos.push(b.id);
      }
    }
    assert.ok(ciclos >= 2, `${ciclos} ciclos`);
    assert.equal(tudo(db).filter((b) => b.estado === 'feito').length, feitos.length);
  } finally {
    db.close();
  }
});

// Revisão da história 2.2 ----------------------------------------------------

const ciclos = (db: DatabaseSync) => (db.prepare('SELECT COUNT(*) AS n FROM ciclo').get() as { n: number }).n;
const fazerTudo = (db: DatabaseSync, filtro = '1 = 1') => db.exec(`UPDATE bloco_planejado SET estado = 'feito' WHERE ${filtro}`);
const edital = (db: DatabaseSync, hoje: string, e: unknown) => assert.ok(salvarEdital(db, { modo: 'aba', edital: e }, hoje).ok);

test('o rodízio da base continua entre ciclos curtos: Raciocínio Lógico também aparece', () => {
  const db = concluido([EDITAL[0], EDITAL[1], materia('Constitucional', 30, false)]);
  try {
    const base: string[] = [];
    for (let d = 0; d < 6; d++) {
      base.push(...nomes(ciclo(db, maisDias(d)), 'base').map((n) => n[0]));
      fazerTudo(db);
    }
    assert.equal(ciclos(db), 6);
    assert.equal(base.join(''), 'PRPPRP');
  } finally {
    db.close();
  }
});

test('ciclos seguidos cobrem os assuntos nunca vistos antes de repetir', () => {
  const db = concluido([materia('E', 20, false, ['A1', 'A2', 'A3'])]);
  try {
    const vistos: string[] = [];
    for (let d = 0; d < 3; d++) {
      vistos.push(...nomes(ciclo(db, maisDias(d)), 'especifica'));
      fazerTudo(db);
    }
    assert.deepEqual(vistos, ['E/A1', 'E/A2', 'E/A3']);
  } finally {
    db.close();
  }
});

test('E02-REQ-19: com a última específica em andamento, a base segue dia a dia e não some ao editar', () => {
  const db = concluido([materia('Português', 20, true), materia('A', 20, false), materia('B', 20, false)]);
  try {
    const [a, b] = seq(ciclo(db), 'especifica');
    marcar(db, a);
    marcar(db, b, 'em_andamento');
    edital(db, HOJE, comPesos(db, { Português: 21 }));
    assert.equal(seq(ciclo(db), 'base').length, 1);
    for (let d = 0; d < 4; d++) {
      const c = ciclo(db, maisDias(d));
      assert.deepEqual(c.blocos.map((x) => [x.faixa, x.dia]), [['base', maisDias(d)]]);
      marcar(db, c.blocos[0].id);
      assert.deepEqual(ciclo(db, maisDias(d)).blocos, []); // a dose de hoje já foi
    }
    assert.equal(ciclos(db), 1);
  } finally {
    db.close();
  }
});

test('E02-REQ-23: ciclo só da base nunca nasce vazio nem se repete a cada leitura', () => {
  const limites = [0, 0, 0, 60, 0, 0, 0]; // só quarta, e HOJE é quarta
  const db = concluido([materia('Português', 20, true)], limites);
  try {
    fazerTudo(db);
    for (let i = 0; i < 3; i++) assert.deepEqual(ciclo(db).blocos.map((b) => b.dia), [maisDias(7)]);
    assert.equal(ciclos(db), 2);
  } finally {
    db.close();
  }
});

test('editar um ciclo só da base conta os dias já feitos: não recomeça os 7', () => {
  const db = concluido([EDITAL[0], EDITAL[1]]);
  try {
    fazerTudo(db, `dia < '${maisDias(5)}'`);
    edital(db, maisDias(5), comPesos(db, { Português: 21 }));
    assert.deepEqual(ciclo(db, maisDias(5)).blocos.map((b) => b.dia), [maisDias(5), maisDias(6)]);
  } finally {
    db.close();
  }
});

test('E02-REQ-23/24: editar depois do fim gera o ciclo seguinte com o acerto novo e mantém a base que sobrou', () => {
  const db = concluido([materia('Português', 20, true), materia('A', 20, false), materia('B', 20, false)]);
  try {
    const sobra = seq(ciclo(db), 'base');
    registrar(db, 'A', 10, 9);
    fazerTudo(db, "faixa = 'especifica'");
    edital(db, HOJE, comPesos(db, { A: 21 }));
    const c = ciclo(db);
    assert.equal(ciclos(db), 2);
    assert.equal(nomes(c, 'especifica')[0], 'B/Único');
    assert.deepEqual(seq(c, 'base').slice(0, sobra.length), sobra);

    // A base que a edição tirou da faixa não vai junto.
    fazerTudo(db, "faixa = 'especifica'");
    edital(db, HOJE, lerCadastro(db).edital.map((m) => ({ ...m, faixaBase: false })));
    assert.equal(ciclos(db), 3);
    assert.deepEqual(seq(ciclo(db), 'base'), []);
  } finally {
    db.close();
  }
});

test('E02-REQ-21: mudar só os horários da semana-tipo refaz pelo novo tempo livre', () => {
  const limites = Array(7).fill(240);
  const db = concluido(EDITAL, limites);
  try {
    assert.equal(minutosEm(ciclo(db), HOJE), 240);
    const semana = [...SONO, ...[0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'trabalho', dia: d, inicio: 480, fim: 1320 }))];
    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites }, HOJE).ok);
    assert.equal(minutosEm(ciclo(db), HOJE), 120);
  } finally {
    db.close();
  }
});

test('E02-REQ-21/22: trocar a faixa de uma matéria muda os pendentes dela, não o feito', () => {
  const db = concluido();
  try {
    marcar(db, ciclo(db).blocos.find((b) => b.materia === 'Administrativo')!.id);
    const fixos = naoPendentes(db);
    edital(db, HOJE, lerCadastro(db).edital.map((m) => ({ ...m, faixaBase: m.faixaBase || m.nome === 'Administrativo' })));
    const adm = ciclo(db).blocos.filter((b) => b.materia === 'Administrativo');
    assert.ok(adm.length > 0 && adm.every((b) => b.faixa === 'base'));
    assert.deepEqual(naoPendentes(db), fixos);
  } finally {
    db.close();
  }
});

test('E02-REQ-21: trocar um assunto do edital refaz os pendentes com o novo', () => {
  const db = concluido();
  try {
    const e = lerCadastro(db).edital.map((m) =>
      m.nome === 'Constitucional' ? { ...m, assuntos: [...m.assuntos.slice(1), { nome: 'A4', topicos: [{ nome: 'x' }] }] } : m,
    );
    edital(db, HOJE, e);
    const c = ciclo(db);
    assert.ok(c.blocos.every((b) => b.assunto !== null));
    assert.deepEqual(nomes(c, 'especifica').filter((n) => n.startsWith('Const')), ['A2', 'A3', 'A4', 'A2'].map((a) => `Constitucional/${a}`));
  } finally {
    db.close();
  }
});

test('E02-REQ-21/26: edição feita com a prova vencida vale quando a nova data chega', () => {
  const db = concluido();
  try {
    assert.ok(salvarProva(db, { modo: 'aba', data: maisDias(2) }, HOJE).ok);
    edital(db, maisDias(3), comPesos(db, { Informática: 40 }));
    assert.deepEqual(ciclo(db, maisDias(3)).blocos, []);
    assert.ok(salvarProva(db, { modo: 'aba', data: maisDias(60) }, maisDias(3)).ok);
    const c = ciclo(db, maisDias(3));
    assert.equal(c.blocos[0].dia, maisDias(3));
    assert.equal(nomes(c, 'especifica').filter((n) => n.startsWith('Inf')).length, 2);
  } finally {
    db.close();
  }
});

test('E02-REQ-24: o acerto limpo da base decide o ciclo seguinte, e a de 100% não some', () => {
  const db = concluido([materia('Português', 20, true), materia('Raciocínio Lógico', 10, true)], Array(7).fill(120));
  try {
    registrar(db, 'Português', 10, 10);
    fazerTudo(db);
    const base = nomes(ciclo(db, maisDias(7)), 'base').map((n) => n[0]);
    const [p, r] = ['P', 'R'].map((x) => base.filter((n) => n === x).length);
    assert.ok(p >= 1 && r >= 4 * p, base.join(''));
  } finally {
    db.close();
  }
});

test('o banco espera a gravação de outro processo em vez de falhar na hora', () => {
  const db = openDb(novo());
  assert.equal((db.prepare('PRAGMA busy_timeout').get() as { timeout: number }).timeout, 5000);
  db.close();
});
