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
import { lerCiclo } from './ciclo.ts';
import { openDb, SCHEMA_VERSION, schemaVersion } from './db/open.ts';
import { editalFechado } from './entregas.ts';
import { start } from './index.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import type { EstadoProximo } from '../shared/proximo.ts';
import { textoAtividade, textoFiltro } from '../shared/proximo.ts';
import { conferir, textoResumo } from '../shared/registro.ts';
import { lerEntregas } from './entregas.ts';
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

function com(fn: (db: DatabaseSync, path: string) => void, edital: unknown[] = EDITAL, minutos = 60) {
  const path = join(tmp, `c${++n}.db`);
  const db = openDb(path);
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-12-01' }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(minutos) }, HOJE).ok);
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

test('BUG-13 / INV-1, INV-3, INV-4 (D68): chute e consulta não contam nos 70% da revisão', () => {
  const sete = [ENTRA, revisao('2026-12-02', 10, 8)];
  assert.deepEqual(depois(...sete), dentro(7, '2026-12-09'));
  assert.deepEqual(depois(...sete, ['2026-12-09', 10, 8, 2, 0, true]), dentro(1, '2026-12-10'));
  assert.deepEqual(depois(...sete, ['2026-12-09', 10, 8, 0, 2, true]), dentro(1, '2026-12-10'));
  assert.deepEqual(depois(...sete, ['2026-12-09', 10, 9, 1, 1, true]), dentro(30, '2027-01-08'));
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

// História 6.2: fazer a revisão ----------------------------------------------

const as = (dia: string, h = 14) => new Date(`${dia}T${String(h).padStart(2, '0')}:00:00`);
type Andamento = Extract<EstadoProximo, { t: 'andamento' }>;
/** O ciclo em dia, sem a hora: o que uma revisão não pode mudar. */
const doCiclo = (db: DatabaseSync) => JSON.stringify([db.prepare("SELECT * FROM bloco_planejado WHERE atividade <> 'revisao' ORDER BY id").all(), db.prepare('SELECT * FROM ciclo').all()]);
function comecarRevisao(db: DatabaseSync, agora: Date): Andamento {
  const { estado } = proximoEmDia(db, agora);
  assert.ok(estado.t === 'bloco' && estado.bloco.revisao, JSON.stringify(estado));
  const r = comecar(db, estado.bloco, agora)!;
  assert.ok(r.estado.t === 'andamento' && r.estado.bloco.revisao && !r.aviso);
  return r.estado;
}
const pedidoRev = (e: Andamento, feitas: number, certas: number, x: object = {}) => ({
  id: e.bloco.id, iniciadoEm: e.iniciadoEm, refeitas: '6', refeitasCertas: '4', feitas: String(feitas), certas: String(certas), chute: '0', consulta: '0', tempo: '30', topico: null, ...x,
});
function gravar(db: DatabaseSync, p: object, agora: Date) {
  const r = registrar(db, p, agora);
  assert.ok(r && !('erros' in r), JSON.stringify(r));
  return r;
}
/** Uma revisão inteira no dia; devolve o texto do resumo. */
const revisar = (db: DatabaseSync, dia: string, feitas: number, certas: number) =>
  textoResumo(gravar(db, pedidoRev(comecarRevisao(db, as(dia)), feitas, certas), as(dia, 15)).registro!, as(dia, 15));

test('E06-REQ-14/15 / INV-8: a revisão mais atrasada abre a sessão; depois dela, o ciclo', () =>
  com((db) => {
    const semDivida = proximoEmDia(db, as(HOJE)).estado;
    assert.ok(semDivida.t === 'bloco' && !semDivida.bloco.revisao);
    reg(db, 'a1', '2026-12-21', 10, 8);
    reg(db, 'b1', '2026-12-20', 10, 8);
    reg(db, 'b2', HOJE, 10, 8); // Só vence amanhã.
    const e = proximoEmDia(db, as(HOJE)).estado;
    // O ciclo já dosado, antes da primeira revisão: 120 − 60 das duas revisões − 40 do registro de hoje.
    const { faixa: _, dia, ...bloco } = lerCiclo(db, lerCadastro(db), HOJE).blocos[0];
    const { id, materia, assunto } = semDivida.bloco;
    assert.deepEqual([bloco.id, bloco.materia, bloco.assunto, bloco.duracao], [id, materia, assunto, 20]);
    assert.deepEqual(e, { t: 'bloco', dia: HOJE, bloco: { id: 0, materia: 'B', assunto: 'b1', duracao: 30, questoes: 10, leitura: 0, revisao: true } });
    assert.ok(e.t === 'bloco');
    assert.equal(textoAtividade(e.bloco), 'Revisão (ativo): refazer as erradas por 10 min; depois, questões novas por 20 min');
    assert.equal(textoFiltro(e.bloco), 'b1, só as que você errou. Depois, b1, 10 questões novas');
    // O bloco do ciclo que a tela mostrava antes não começa na frente da dívida.
    assert.equal(comecar(db, semDivida.bloco, as(HOJE))!.aviso, 'proximoMudou');
    revisar(db, HOJE, 10, 8);
    const segunda = proximoEmDia(db, as(HOJE, 16)).estado;
    assert.ok(segunda.t === 'bloco' && segunda.bloco.assunto === 'a1' && segunda.bloco.revisao);
    assert.equal(segunda.bloco.duracao, 30);
    revisar(db, HOJE, 10, 8);
    assert.deepEqual(proximoEmDia(db, as(HOJE, 17)).estado, { t: 'bloco', dia, bloco });
  }, EDITAL, 120));

test('E06-REQ-14 / INV-9: começar, desfazer, registrar e corrigir a revisão não mudam o ciclo', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-21', 10, 8);
    proximoEmDia(db, as(HOJE));
    const ciclo = doCiclo(db);
    const oferta = proximoEmDia(db, as(HOJE)).estado;
    let e = comecarRevisao(db, as(HOJE));
    assert.equal(doCiclo(db), ciclo);
    // Repetir Começar mantém a hora e não cria outra.
    assert.ok(oferta.t === 'bloco');
    assert.deepEqual(comecar(db, oferta.bloco, as(HOJE, 15)), { estado: e });
    assert.deepEqual(desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, as(HOJE)), { estado: oferta });
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bloco_planejado WHERE atividade = 'revisao'").get()!.n, 0);
    assert.equal(doCiclo(db), ciclo);
    for (const feitas of [12, 5]) {
      e = comecarRevisao(db, as(HOJE));
      const p = pedidoRev(e, feitas, 5, { chute: '1', consulta: '1' });
      const { registro } = gravar(db, p, as(HOJE, 15));
      assert.equal(doCiclo(db), ciclo);
      // Pedido repetido: o mesmo resumo, sem gravar outra.
      assert.deepEqual(gravar(db, p, as(HOJE, 15)).registro, registro);
      assert.equal(gravar(db, { ...p, refeitas: '7' }, as(HOJE, 15)).aviso, 'jaRegistrado');
      const c = corrigir(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, plano: null }, as(HOJE, 16))!;
      assert.deepEqual(c.estado, e);
      assert.deepEqual(c.corrigido, { refeitas: 6, refeitasCertas: 4, feitas, certas: 5, chute: 1, consulta: 1, tempo: 30, comeco: 'direto', topico: e.topicos[0].id });
      assert.equal(doCiclo(db), ciclo);
      desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, as(HOJE));
      assert.deepEqual(nomes(db).aFazer, ['b1 1 2026-12-22']);
    }
  }));

test('E06-REQ-17/18 / INV-3: 70% ou mais avança 1, 7, 30 e sai, mesmo com erros e com as refeitas erradas', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const e = comecarRevisao(db, as(HOJE));
    const r = gravar(db, pedidoRev(e, 10, 7, { refeitas: '6', refeitasCertas: '0' }), as(HOJE, 15)).registro!;
    assert.equal(
      textoResumo(r, as(HOJE, 15)),
      'Refeitas: 0 certas de 6. Acerto limpo: 70% (7 de 10). Conta como bloco concluído. Próxima revisão em 7 dias, 30/12/2026. Hoje conta como dia estudado.',
    );
    // Feita com um dia de atraso: conta do dia em que foi feita.
    assert.match(revisar(db, '2026-12-31', 20, 14), /Próxima revisão em 30 dias, 30\/01\/2027\./);
    assert.match(revisar(db, '2027-01-30', 10, 8), /O assunto saiu do caderno de erros\./);
    assert.deepEqual(nomes(db, '2027-01-30'), { aFazer: [], proximas: [], encerradas: ['b1 - 2027-01-30'] });
  }));

test('E06-REQ-19 / INV-6, INV-7: abaixo de 70% volta a 1 dia, e o tópico reabre', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    revisar(db, HOJE, 10, 8);
    assert.equal(editalFechado(db).porcento, 37);
    assert.match(revisar(db, '2026-12-30', 10, 6), /Abaixo de 70%, a revisão volta a 1 dia: 31\/12\/2026\./);
    assert.equal(editalFechado(db).porcento, 0);
    assert.deepEqual(nomes(db, '2026-12-30').proximas, ['b1 1 2026-12-31']);
  }));

test('E06-REQ-20 / INV-5, INV-10: com menos de 10 novas, grava o tempo ativo e a revisão continua vencida', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const texto = revisar(db, HOJE, 9, 9);
    assert.match(texto, /não conta como bloco concluído\. A revisão continua vencida\./);
    assert.doesNotMatch(texto, /ciclo/);
    assert.match(revisar(db, HOJE, 0, 0), /O tempo ficou registrado\. A revisão continua vencida\./);
    assert.deepEqual(nomes(db).aFazer, ['b1 1 2026-12-23']);
    const hoje = lerEntregas(db, null, HOJE)!.semana.dias.find((d) => d.dia === HOJE)!;
    assert.deepEqual([hoje.ativo, hoje.passivo], [60, 0]);
  }, EDITAL, 120));

test('E06-REQ-08/14: assunto ou matéria retirados com a revisão em andamento', () => {
  for (const tirar of ['assunto', 'materia']) {
    com((db) => {
      reg(db, 'b1', '2026-12-22', 10, 8);
      const e = comecarRevisao(db, as(HOJE));
      const edital = lerCadastro(db).edital;
      const sem = tirar === 'materia' ? edital.filter((m) => m.nome !== 'B') : edital.map((m) => ({ ...m, assuntos: m.assuntos.filter((a) => a.nome !== 'b1') }));
      assert.ok(salvarEdital(db, { modo: 'aba', edital: sem }, HOJE).ok);
      const r = registrar(db, pedidoRev(e, 10, 8), as(HOJE, 15));
      assert.ok(r && !('erros' in r));
      if (tirar === 'materia') assert.equal(r.aviso, 'registroMudou'); // O bloco foi apagado com ela.
      else assert.match(textoResumo(r.registro!, as(HOJE, 15)), /O assunto saiu do edital, e a revisão dele fica guardada\./);
      assert.ok(r.estado.t === 'bloco' && !r.estado.bloco.revisao);
      assert.deepEqual(nomes(db).aFazer, []);
    });
  }
});

test('E06-REQ-16: recusas das refeitas; fora da revisão os campos não existem', () => {
  const base = { feitas: '10', certas: '8', chute: '0', consulta: '0', tempo: '30' };
  const erros = (refeitas: string, refeitasCertas: string) => {
    const r = conferir({ ...base, refeitas, refeitasCertas });
    return r.ok ? r.numeros : r.erros;
  };
  assert.deepEqual(erros('', ''), { refeitas: 'Informe quantas questões erradas você refez. Se não refez nenhuma, escreva 0.' });
  assert.deepEqual(erros('3', ''), { refeitasCertas: 'Informe quantas das refeitas você acertou. Se não acertou nenhuma, escreva 0.' });
  assert.deepEqual(erros('3', '4'), { refeitasCertas: 'As certas (4) não podem passar das refeitas (3).' });
  assert.deepEqual(erros('x', '-1'), { refeitas: 'Use um número inteiro, como 14.', refeitasCertas: 'O número não pode ser negativo.' });
  const numeros = { feitas: 10, certas: 8, chute: 0, consulta: 0, tempo: 30 };
  assert.deepEqual(erros('0', ''), { ...numeros, refeitas: 0, refeitasCertas: 0 });
  assert.deepEqual(conferir(base), { ok: true, numeros });
});

test('E06-REQ-16: o servidor recusa a revisão sem as refeitas e não grava nada', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const e = comecarRevisao(db, as(HOJE));
    const { refeitas: _, refeitasCertas: __, ...sem } = pedidoRev(e, 10, 8);
    const vazio = { erros: { refeitas: 'Informe quantas questões erradas você refez. Se não refez nenhuma, escreva 0.' } };
    assert.deepEqual(registrar(db, sem, as(HOJE, 15)), vazio);
    assert.deepEqual(registrar(db, { ...sem, refeitas: '3', refeitasCertas: '4' }, as(HOJE, 15)), {
      erros: { refeitasCertas: 'As certas (4) não podem passar das refeitas (3).' },
    });
    assert.deepEqual(proximoEmDia(db, as(HOJE, 15)).estado, e);
    assert.deepEqual(nomes(db).aFazer, ['b1 1 2026-12-23']);
  }));

test('E06-REQ-14 / INV-9: refazer o plano do dia depois de uma revisão mantém dias e durações do ciclo', () => {
  for (const feitas of [10, 5]) {
    com((db) => {
      // Vencida desde ontem: a curta deixa a dívida, e o bloco do ciclo só começa sem ela.
      reg(db, 'b1', '2026-12-21', 10, 8);
      proximoEmDia(db, as(HOJE));
      const ciclo = doCiclo(db);
      revisar(db, HOJE, feitas, feitas === 10 ? 8 : 5);
      if (feitas < 10) revisar(db, HOJE, 10, 8);
      const { estado } = proximoEmDia(db, as(HOJE, 16));
      assert.ok(estado.t === 'bloco' && !estado.bloco.revisao);
      const e = comecar(db, estado.bloco, as(HOJE, 16))!.estado;
      assert.ok(e.t === 'andamento');
      // Desfazer distribui os pendentes de novo.
      desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, as(HOJE, 17));
      assert.equal(doCiclo(db), ciclo);
    }, EDITAL, 120);
  }
});

/** A prova é hoje, e hoje tem estes minutos de estudo; os outros dias, 60. */
function provaHoje(db: DatabaseSync, minutos: number) {
  const limites = Array(7).fill(60);
  limites[new Date(`${HOJE}T12:00:00`).getDay()] = minutos;
  assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites }, HOJE).ok);
  assert.ok(salvarProva(db, { modo: 'aba', data: HOJE }, HOJE).ok);
}

test('E06-REQ-14/21 / INV-8: a revisão vencida é oferecida mesmo sem bloco do ciclo que caiba até a prova', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    provaHoje(db, 40);
    const { estado } = proximoEmDia(db, as(HOJE));
    assert.ok(estado.t === 'bloco' && estado.bloco.revisao);
    assert.deepEqual([estado.bloco.duracao, estado.dia], [40, HOJE]);
    assert.match(revisar(db, HOJE, 10, 8), /Próxima revisão em 7 dias/);
    assert.equal(proximoEmDia(db, as(HOJE, 16)).estado.t, 'nadaAteProva');
    // Com a prova passada, o app pede a data nova antes de tudo.
    assert.equal(proximoEmDia(db, as('2027-01-10')).estado.t, 'provaPassada');
  }));

test('E06-REQ-21/24: prova hoje e dia sem estudo: a revisão não é oferecida e continua em "A fazer"', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    provaHoje(db, 0);
    assert.equal(proximoEmDia(db, as(HOJE)).estado.t, 'nadaAteProva');
    assert.deepEqual(nomes(db).aFazer, ['b1 1 2026-12-23']);
    const { revisoes, revisoesPassam, haOutroDia } = lerCiclo(db, lerCadastro(db), HOJE);
    assert.deepEqual([revisoes, revisoesPassam, haOutroDia], [[], 1, false]);
  }));

test('BUG-01/08 / E06-REQ-20/22 (D66): a revisão curta vai para depois da outra vencida, com a mesma data e o mesmo degrau', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-21', 10, 8);
    reg(db, 'a1', '2026-12-22', 10, 8);
    revisar(db, HOJE, 9, 5);
    assert.deepEqual(nomes(db).aFazer, ['a1 1 2026-12-23', 'b1 1 2026-12-22']);
    const { estado } = proximoEmDia(db, as(HOJE, 16));
    assert.ok(estado.t === 'bloco' && estado.bloco.revisao && estado.bloco.assunto === 'a1');
  }, EDITAL, 120));

test('BUG-01 / E06-REQ-22 (D66): a curta de antes do vencimento atual não conta', () =>
  com((db) => {
    reg(db, 'a1', '2026-12-08', 10, 8);
    reg(db, 'a1', '2026-12-10', 5, 5, { atividade: 'revisao' });
    reg(db, 'a1', '2026-12-11', 10, 8, { atividade: 'revisao' });
    reg(db, 'b1', '2026-12-16', 10, 8);
    const ordem = ['b1 1 2026-12-17', 'a1 7 2026-12-18'];
    assert.deepEqual(nomes(db).aFazer, ordem);
    assert.deepEqual(nomes(db, '2026-12-16').proximas, ordem);
  }));

test('BUG-01 / E06-REQ-22 (D66): bloco normal curto e leitura não mandam a revisão para o fim', () =>
  com((db) => {
    reg(db, 'a1', '2026-12-20', 10, 8);
    reg(db, 'b1', '2026-12-21', 10, 8);
    reg(db, 'a1', HOJE, 5, 5);
    reg(db, 'a1', HOJE, 0, 0, { atividade: 'leitura' });
    assert.deepEqual(nomes(db).aFazer, ['a1 1 2026-12-21', 'b1 1 2026-12-22']);
  }));

test('BUG-01 / E06-REQ-22 (D66): a curta de ontem vem antes da que vence hoje', () =>
  com((db) => {
    reg(db, 'a1', '2026-12-20', 10, 8);
    reg(db, 'a1', '2026-12-22', 5, 5, { atividade: 'revisao' });
    reg(db, 'b1', '2026-12-22', 10, 8);
    assert.deepEqual(nomes(db).aFazer, ['a1 1 2026-12-21', 'b1 1 2026-12-23']);
  }));

test('E06-REQ-17: revisão começada antes da meia-noite conta do dia em que começou, também ao corrigir', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const e = comecarRevisao(db, as(HOJE, 23));
    const amanha = as('2026-12-24', 1);
    const texto = (feitas: number, certas: number) => textoResumo(gravar(db, pedidoRev(e, feitas, certas), amanha).registro!, amanha);
    assert.match(texto(10, 8), /Próxima revisão em 7 dias, 30\/12\/2026\./);
    const ciclo = doCiclo(db);
    assert.deepEqual(corrigir(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, plano: null }, amanha)!.estado, e);
    assert.equal(doCiclo(db), ciclo);
    // Vence no próprio dia do registro: a mesma matéria volta a abrir a sessão.
    assert.match(texto(10, 6), /Abaixo de 70%, a revisão volta a 1 dia: 24\/12\/2026\./);
    assert.deepEqual(nomes(db, '2026-12-24').aFazer, ['b1 1 2026-12-24']);
  }));

test('E06-REQ-17: o pedido repetido depois de outro bloco do assunto mostra o resultado daquela revisão', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const p = pedidoRev(comecarRevisao(db, as(HOJE)), 10, 8, { refeitas: '1', refeitasCertas: '1' });
    const { registro } = gravar(db, p, as(HOJE, 15));
    assert.match(textoResumo(registro!, as(HOJE, 15)), /^Refeitas: 1 certa de 1\. .*Próxima revisão em 7 dias, 30\/12\/2026\./);
    reg(db, 'b1', '2026-12-24', 10, 2);
    const depois = gravar(db, { ...p, soConferir: true }, as('2026-12-24')).registro!;
    assert.deepEqual(depois.revisao, registro!.revisao);
  }));

test('E06-REQ-14: corrigir a revisão depois de editar o edital mantém o ciclo já refeito', () =>
  com((db) => {
    reg(db, 'b1', '2026-12-22', 10, 8);
    const e = comecarRevisao(db, as(HOJE));
    gravar(db, pedidoRev(e, 10, 8), as(HOJE, 15));
    const edital = lerCadastro(db).edital.map((m) => (m.nome === 'A' ? { ...m, peso: 40 } : m));
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    const ciclo = doCiclo(db);
    assert.deepEqual(corrigir(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, plano: null }, as(HOJE, 16))!.estado, e);
    assert.equal(doCiclo(db), ciclo);
  }));

test('E06-REQ-01/14: bloco com erro de ontem, registrado hoje, já traz a revisão', () =>
  com((db) => {
    const { estado } = proximoEmDia(db, as(HOJE));
    assert.ok(estado.t === 'bloco');
    const e = comecar(db, estado.bloco, as(HOJE, 22))!.estado;
    assert.ok(e.t === 'andamento');
    const p = { id: e.bloco.id, iniciadoEm: e.iniciadoEm, feitas: '10', certas: '8', chute: '0', consulta: '0', tempo: '30', comeco: 'direto', topico: null };
    const seguinte = gravar(db, p, as('2026-12-24', 9)).estado;
    assert.ok(seguinte.t === 'bloco' && seguinte.bloco.revisao);
    assert.equal(seguinte.bloco.assunto, e.bloco.assunto);
  }));
