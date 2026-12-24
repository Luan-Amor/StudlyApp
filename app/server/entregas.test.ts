// História 5.1: tópicos fechados e "% do edital fechado".
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Materia } from '../shared/cadastro.ts';
import { porcentoFechado, topicosFechados } from '../shared/entregas.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { openDb } from './db/open.ts';
import { editalFechado } from './entregas.ts';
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
  reg(onde: string, novas: number, certas: number, extra?: { chutes?: number; consultadas?: number; inicio?: string }): void;
  editar(fn: (e: Materia[]) => Materia[]): void;
  /** Confere a porcentagem. */
  da(porcento: number, msg?: string): void;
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
      reg(onde, novas, certas, { chutes = 0, consultadas = 0, inicio } = {}) {
        const t = db.prepare('SELECT id, assunto_id FROM topico WHERE nome = ?').get(onde) as { id: number; assunto_id: number } | undefined;
        const a = t?.assunto_id ?? (db.prepare('SELECT id FROM assunto WHERE nome = ?').get(onde) as { id: number }).id;
        db.prepare(
          `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes, novas_consultadas)
           VALUES (?, ?, 'questoes', 'ativo', ?, 40, ?, ?, ?, ?)`,
        ).run(a, t?.id ?? null, inicio ?? `2026-12-23T${String(++hora).padStart(2, '0')}:00:00`, novas, certas, chutes, consultadas);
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
  com([A, B], ({ reg, da }) => (reg('a1', 10, 10), da(0)), false);
  const db = openDb(join(tmp, 'vazio.db'));
  assert.deepEqual(editalFechado(db), { porcento: 0 });
  db.close();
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
