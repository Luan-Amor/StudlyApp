// História 6.1: quem entra no caderno de erros, quando é a revisão e em que aba aparece.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { situacoes, textoData, type RegistroCaderno } from '../shared/caderno.ts';
import { lerCaderno } from './caderno.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { openDb, SCHEMA_VERSION, schemaVersion } from './db/open.ts';
import { editalFechado } from './entregas.ts';
import { start } from './index.ts';
import { comecar, proximoEmDia } from './proximo.ts';
import { corrigir, registrar } from './registro.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-caderno-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const HOJE = '2026-12-23';
const SONO = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ tipo: 'sono', dia, inicio: 1380, fim: 420 }));
const materia = (nome: string, peso: number, ...assuntos: string[]) => ({
  nome,
  peso,
  faixaBase: false,
  assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: `${a}.1` }] })),
});
const EDITAL = [materia('A', 10, 'a1', 'a2'), materia('B', 30, 'b1', 'b2')];

function com(fn: (db: DatabaseSync, path: string) => void, edital: unknown[] = EDITAL) {
  const path = join(tmp, `c${++n}.db`);
  const db = openDb(path);
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-12-01' }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(60) }, HOJE).ok);
    assert.ok(concluir(db, HOJE, new Date(2026, 11, 23, 9)).ok);
    fn(db, path);
  } finally {
    if (db.isOpen) db.close();
  }
}
function reg(db: DatabaseSync, assunto: string, dia: string, novas: number, certas: number, x: { chutes?: number; consultadas?: number; atividade?: string } = {}) {
  db.prepare(
    `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes, novas_consultadas)
     SELECT id, ?, ?, ?, 40, ?, ?, ?, ? FROM assunto WHERE nome = ?`,
  ).run(x.atividade ?? 'questoes', x.atividade === 'leitura' ? 'passivo' : 'ativo', `${dia}T10:00:00`, novas, certas, x.chutes ?? 0, x.consultadas ?? 0, assunto);
}
const nomes = (db: DatabaseSync, hoje = HOJE) => {
  const c = lerCaderno(db, hoje);
  const l = (itens: typeof c.aFazer) => itens.map((i) => `${i.assunto} ${i.degrau ?? '-'} ${i.data}`);
  return { aFazer: l(c.aFazer), proximas: l(c.proximas), encerradas: l(c.encerradas) };
};

/** Situação depois de registros do assunto 1: [dia, novas, certas, chutes, consultadas, revisão]. */
type R = [dia: string, novas: number, certas: number, chutes?: number, consultadas?: number, revisao?: boolean];
const depois = (...l: R[]) =>
  situacoes(
    l.map(([dia, novas, certas, chutes = 0, consultadas = 0, revisao = false]): RegistroCaderno => ({
      assuntoId: 1, dia, novas, certas, chutes, consultadas, revisao, historico: false,
    })),
  ).get(1);
const dentro = (degrau: number, data: string) => ({ t: 'dentro', degrau, data });

test('E06-REQ-01 / INV-1: erro ou chute leva ao caderno, também em bloco curto', () => {
  assert.deepEqual(depois(['2026-12-31', 14, 12]), dentro(1, '2027-01-01'));
  assert.deepEqual(depois([HOJE, 10, 10, 1]), dentro(1, '2026-12-24'));
  assert.deepEqual(depois([HOJE, 5, 4]), dentro(1, '2026-12-24'));
  assert.equal(depois([HOJE, 10, 10]), undefined);
});

test('E06-REQ-02: consulta sem erro só leva ao caderno abaixo de 70%, em 10 ou mais novas', () => {
  assert.equal(depois([HOJE, 10, 10, 0, 3]), undefined);
  assert.deepEqual(depois([HOJE, 10, 10, 0, 4]), dentro(1, '2026-12-24'));
  assert.equal(depois([HOJE, 5, 5, 0, 5]), undefined);
});

const ENTRA: R = ['2026-12-01', 10, 8];
const revisao = (dia: string, novas: number, certas: number): R => [dia, novas, certas, 0, 0, true];

test('E06-REQ-03/04: bloco normal só mexe na revisão se ficar abaixo de 70%', () => {
  const sete = [ENTRA, revisao('2026-12-02', 10, 8)];
  assert.deepEqual(depois(...sete), dentro(7, '2026-12-09'));
  assert.deepEqual(depois(...sete, ['2026-12-05', 10, 6]), dentro(1, '2026-12-06'));
  assert.deepEqual(depois(...sete, ['2026-12-05', 10, 7]), dentro(7, '2026-12-09'));
  assert.deepEqual(depois(...sete, ['2026-12-05', 5, 0]), dentro(7, '2026-12-09'));
});

test('INV-3, INV-5, INV-6: a revisão avança 1, 7, 30 e sai; abaixo de 70% volta; curta não muda', () => {
  const ate30 = [ENTRA, revisao('2026-12-02', 10, 7), revisao('2026-12-10', 20, 14)];
  assert.deepEqual(depois(...ate30), dentro(30, '2027-01-09'));
  assert.deepEqual(depois(...ate30, revisao('2027-01-09', 9, 9)), dentro(30, '2027-01-09'));
  assert.deepEqual(depois(...ate30, revisao('2027-01-09', 200, 139)), dentro(1, '2027-01-10'));
  const saiu = [...ate30, revisao('2027-01-09', 10, 8)];
  assert.deepEqual(depois(...saiu), { t: 'saiu', data: '2027-01-09' });
  assert.deepEqual(depois(...saiu, ['2027-02-01', 10, 10]), { t: 'saiu', data: '2027-01-09' });
  assert.deepEqual(depois(...saiu, ['2027-02-01', 10, 9]), dentro(1, '2027-02-02'));
});

test('E06-REQ-05 / INV-7: entra no caderno com o tópico fechado; abaixo de 70% reabre', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 14, 12);
    assert.deepEqual(nomes(db).aFazer, ['b1 1 2026-12-23']);
    assert.equal(editalFechado(db).porcento, 37);
    reg(db, 'b1', HOJE, 10, 6);
    assert.equal(editalFechado(db).porcento, 0);
    assert.deepEqual(nomes(db).proximas, ['b1 1 2026-12-24']);
  }));

test('E06-REQ-06: banco do esquema 6 entra pelo último bloco com questões de cada assunto', () =>
  com((db, path) => {
    reg(db, 'a1', '2026-12-10', 10, 5);
    reg(db, 'a1', '2026-12-12', 10, 10);
    reg(db, 'a2', '2026-12-10', 10, 10);
    reg(db, 'a2', '2026-12-15', 10, 8);
    reg(db, 'a2', '2026-12-16', 0, 0, { atividade: 'leitura' });
    db.exec('DROP TABLE caderno; PRAGMA user_version = 6');
    const TABELAS = ['materia', 'assunto', 'registro_bloco', 'bloco_planejado', 'ciclo', 'cadastro', 'prova', 'limite_dia', 'faixa_horario'];
    const retrato = (d: DatabaseSync) => TABELAS.map((t) => d.prepare(`SELECT * FROM ${t}`).all());
    const antes = retrato(db);
    db.close();
    for (let vez = 0; vez < 2; vez++) {
      const novo = openDb(path);
      try {
        assert.equal(schemaVersion(novo), SCHEMA_VERSION);
        if (!vez) {
          assert.deepEqual(retrato(novo), antes);
          assert.deepEqual(nomes(novo), { aFazer: ['a2 1 2026-12-16'], proximas: [], encerradas: [] });
          // Depois de ligado, o assunto só sai pelas revisões; reabrir não move o fim do histórico.
          reg(novo, 'b1', '2026-12-20', 10, 5);
          reg(novo, 'b1', '2026-12-21', 10, 10);
        }
        assert.deepEqual(nomes(novo).aFazer, ['a2 1 2026-12-16', 'b1 1 2026-12-21']);
      } finally {
        novo.close();
      }
    }
  }));

test('E06-REQ-07: corrigir o registro desfaz a entrada, sem passar por Encerradas', () =>
  com((db) => {
    const em = new Date(2026, 11, 23, 14, 0, 0);
    const p = proximoEmDia(db, em).estado;
    assert.ok(p.t === 'bloco');
    const a = comecar(db, p.bloco, em)!.estado;
    assert.ok(a.t === 'andamento');
    const pedido = { id: a.bloco.id, iniciadoEm: a.iniciadoEm, feitas: '10', certas: '8', chute: '0', consulta: '0', tempo: '40', comeco: 'direto', topico: null };
    registrar(db, pedido, em);
    assert.equal(nomes(db).proximas.length, 1);
    corrigir(db, { id: a.bloco.id, iniciadoEm: a.iniciadoEm, plano: null }, em);
    assert.deepEqual(nomes(db), { aFazer: [], proximas: [], encerradas: [] });
    registrar(db, { ...pedido, certas: '10' }, em);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM registro_bloco WHERE novas = 10').get()!.n, 1);
    assert.deepEqual(nomes(db), { aFazer: [], proximas: [], encerradas: [] });
  }));

test('E06-REQ-04/07: corrigir a última sessão de antes do caderno não torna histórico o que vem depois', () =>
  com((db) => {
    const em = new Date(2026, 11, 23, 14, 0, 0);
    const p = proximoEmDia(db, em).estado;
    assert.ok(p.t === 'bloco');
    const a = comecar(db, p.bloco, em)!.estado;
    assert.ok(a.t === 'andamento');
    const outro = ['a1', 'a2', 'b1', 'b2'].find((x) => x !== a.bloco.assunto)!;
    reg(db, outro, '2026-12-20', 10, 5);
    const pedido = { id: a.bloco.id, iniciadoEm: a.iniciadoEm, feitas: '10', certas: '10', chute: '0', consulta: '0', tempo: '40', comeco: 'leitura', topico: null };
    registrar(db, pedido, em); // Leitura e questões: dois ids.
    db.exec('UPDATE caderno SET registro_ate = (SELECT MAX(id) FROM registro_bloco)');
    corrigir(db, { id: a.bloco.id, iniciadoEm: a.iniciadoEm, plano: null }, em);
    registrar(db, { ...pedido, comeco: 'direto' }, em); // Um id só: o seguinte é reaproveitado.
    reg(db, outro, HOJE, 10, 10);
    assert.deepEqual(nomes(db).aFazer, [`${outro} 1 2026-12-21`]);
  }));

test('E06-REQ-08: assunto retirado do edital some e volta com a mesma data', () =>
  com((db) => {
    reg(db, 'a1', '2026-12-20', 10, 5);
    const antes = lerCadastro(db).edital;
    const sem = antes.map((m) => ({ ...m, assuntos: m.assuntos.filter((a) => a.nome !== 'a1') }));
    assert.ok(salvarEdital(db, { modo: 'aba', edital: sem }, HOJE).ok);
    assert.deepEqual(nomes(db).aFazer, []);
    assert.ok(salvarEdital(db, { modo: 'aba', edital: antes }, HOJE).ok);
    assert.deepEqual(nomes(db).aFazer, ['a1 1 2026-12-21']);
  }));

test('E06-REQ-10: abas e ordem', () =>
  com((db) => {
    // Mesma data: a matéria de maior peso vem antes.
    reg(db, 'a1', '2026-12-21', 10, 5);
    reg(db, 'b1', '2026-12-21', 10, 5);
    reg(db, 'b2', '2026-12-22', 10, 5);
    reg(db, 'a2', '2026-12-20', 10, 5);
    assert.deepEqual(nomes(db).aFazer, ['a2 1 2026-12-21', 'b1 1 2026-12-22', 'a1 1 2026-12-22', 'b2 1 2026-12-23']);
    // Na véspera, o que vence amanhã está em Próximas.
    assert.deepEqual(nomes(db, '2026-12-22').proximas, ['b2 1 2026-12-23']);
    for (const a of ['a1', 'b1']) for (const d of ['2027-01-02', '2027-01-10', a === 'a1' ? '2027-02-10' : '2027-02-11']) reg(db, a, d, 10, 8, { atividade: 'revisao' });
    assert.deepEqual(nomes(db).encerradas, ['b1 - 2027-02-11', 'a1 - 2027-02-10']);
  }));

test('E06-REQ-12: textos da data', () => {
  const t = (data: string, degrau: 1 | null = 1) => textoData({ degrau, data }, HOJE);
  assert.equal(t(HOJE), 'Vence hoje');
  assert.equal(t('2026-12-22'), 'Atrasada há 1 dia');
  assert.equal(t('2026-11-23'), 'Atrasada há 30 dias');
  assert.equal(t('2026-12-31'), 'Em 31/12/2026');
  assert.equal(t('2026-12-01', null), 'Saiu em 01/12/2026');
});

test('GET /api/caderno: devolve as três listas e recusa outro método', async () => {
  const path = join(tmp, 'http.db');
  openDb(path).close();
  const srv = await start({ port: 0, dbPath: path, webDir: tmp });
  try {
    const r = await fetch(`http://127.0.0.1:${srv.port}/api/caderno`);
    assert.equal(r.status, 200);
    const { hoje, ...listas } = (await r.json()) as { hoje: string };
    assert.match(hoje, /^\d{4}-\d\d-\d\d$/);
    assert.deepEqual(listas, { aFazer: [], proximas: [], encerradas: [] });
    assert.equal((await fetch(`http://127.0.0.1:${srv.port}/api/caderno`, { method: 'POST' })).status, 405);
  } finally {
    await srv.close();
  }
});
