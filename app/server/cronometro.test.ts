// História 7.1: o cronômetro no banco: começar, pausar, continuar, registrar, corrigir, desfazer, excluir e migrar.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { UsoSimulado } from '../e2e/uso-simulado.ts';
import { openDb, SCHEMA_VERSION, schemaVersion } from './db/open.ts';
import { lerEntregas } from './entregas.ts';
import { start } from './index.ts';
import { comecar, continuar, desfazer, pausar, proximoEmDia } from './proximo.ts';
import { corrigir, registrar } from './registro.ts';
import { hojeLocal } from '../shared/cadastro.ts';
import { minutosContados, situacao, textoContagem, textoHorarioCronometro, type Cronometro } from '../shared/cronometro.ts';
import { textoHorario, type EstadoProximo, type PlanoBloco, type Proximo } from '../shared/proximo.ts';
import { textoResumo, type PedidoRegistro } from '../shared/registro.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-cronometro-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const novo = () => join(tmp, `c${++n}.db`);

/** Hora de 24 de dezembro de 2026, quinta-feira, ou de `d` dias depois. */
const em = (h: number, min: number, s = 0, d = 0) => new Date(2026, 11, 24 + d, h, min, s);
const HOJE = '2026-12-24';
const INICIO = `${HOJE}T14:05:00`;
const as = (hora: string) => `${HOJE}T${hora}`;
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const materia = (nome: string, faixaBase: boolean, assunto: string) => ({ nome, peso: 20, faixaBase, assuntos: [{ nome: assunto, topicos: [{ nome: 'T' }] }] });
/** Uma matéria só, com limite de 56 min: cada dia tem um bloco de 56, o primeiro com 19 de leitura. */
const SO_BASE = [materia('Raciocínio Lógico', true, 'Porcentagem')];
const DUAS = [...SO_BASE, materia('Direito', false, 'Atos')];

type Linha = Record<string, any>;
const linhas = (db: DatabaseSync, sql: string): Linha[] => db.prepare(sql).all().map((r) => ({ ...r }));
const cronometros = (db: DatabaseSync) => linhas(db, 'SELECT * FROM cronometro ORDER BY id');
const pausas = (db: DatabaseSync) => linhas(db, 'SELECT tipo, inicio_em, fim_em FROM pausa ORDER BY id').map((p) => Object.values(p));
const registros = (db: DatabaseSync) => linhas(db, 'SELECT * FROM registro_bloco ORDER BY id');
const tempos = (db: DatabaseSync) => registros(db).map((r) => [r.minutos, r.ajustado]);

function com(fn: (db: DatabaseSync) => void, edital: unknown = SO_BASE, limite = 56) {
  const db = openDb(novo());
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-03-24' }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(limite) }, HOJE).ok);
    assert.ok(concluir(db, HOJE, em(14, 0)).ok);
    fn(db);
  } finally {
    db.close();
  }
}
type Andamento = Extract<EstadoProximo, { t: 'andamento' }> & { iniciadoEm: string };
const andamento = (r: Proximo | null): Andamento => {
  assert.ok(r?.estado.t === 'andamento', r?.estado.t);
  return r.estado as Andamento;
};
const doBloco = (e: Andamento) => ({ id: e.bloco.id, iniciadoEm: e.iniciadoEm });
const iniciar = (db: DatabaseSync, agora = em(14, 5), com = true): Andamento => {
  const { estado } = proximoEmDia(db, agora);
  assert.ok(estado.t === 'bloco', estado.t);
  return andamento(comecar(db, { ...estado.bloco, ...(com ? { cronometro: 'simples' } : {}) }, agora));
};
const pausa = (db: DatabaseSync, e: Andamento, agora: Date) => andamento(pausar(db, doBloco(e), agora));
const continua = (db: DatabaseSync, e: Andamento, agora: Date) => andamento(continuar(db, doBloco(e), agora));
const contagem = (e: Andamento, agora: Date) => textoContagem(e.cronometro!, { ...doBloco(e), duracao: e.bloco.duracao }, agora);
const minutos = (e: Andamento, agora: Date) => minutosContados(e.cronometro!, { ...doBloco(e), duracao: e.bloco.duracao }, agora);
const pedido = (e: Andamento, tempo: number, resto: Partial<PedidoRegistro> = {}): PedidoRegistro => ({
  ...doBloco(e), feitas: '14', certas: '10', chute: '2', consulta: '0', tempo: String(tempo), topico: null, tempoContado: true, ...resto,
});
const reg = (db: DatabaseSync, p: PedidoRegistro, agora: Date) => {
  const r = registrar(db, p, agora);
  assert.ok(r && !('erros' in r), JSON.stringify(r));
  return r;
};
const plano = (e: Andamento): PlanoBloco => ({ duracao: e.bloco.duracao, leitura: e.bloco.leitura, dia: e.dia });
const corrige = (db: DatabaseSync, e: Andamento, agora: Date) => {
  const r = corrigir(db, { ...doBloco(e), plano: plano(e) }, agora);
  assert.equal(r?.aviso, undefined);
  return { estado: andamento(r), corrigido: r!.corrigido! };
};
const editar = (db: DatabaseSync, fn: (e: any[]) => unknown, agora: Date) =>
  assert.ok(salvarEdital(db, { modo: 'aba', edital: fn(lerCadastro(db).edital) }, hojeLocal(agora), agora).ok);

test('E07-REQ-03: começar grava um cronômetro com o início do bloco; repetir, com ou sem ele, mantém hora e modo', () =>
  com((db) => {
    const { estado } = proximoEmDia(db, em(14, 5));
    assert.ok(estado.t === 'bloco');
    const e = iniciar(db);
    assert.deepEqual(e.cronometro, { modo: 'simples', paradoEm: null, pausas: [] });
    const [linha] = cronometros(db);
    assert.deepEqual(linha, {
      id: 1, bloco_id: e.bloco.id, iniciado_em: INICIO, modo: 'simples', foco_min: null, pausa_min: null, sinal_em: as('14:04:59'), parado_em: null,
    });
    for (const cronometro of [undefined, 'simples'] as const) {
      assert.deepEqual(comecar(db, { ...estado.bloco, cronometro }, em(14, 9)), { estado: e });
    }
    assert.deepEqual(cronometros(db), [linha]);
  }));

test('E07-REQ-03: começado sem cronômetro, repetir com ele não o liga', () =>
  com((db) => {
    const { estado } = proximoEmDia(db, em(14, 5));
    assert.ok(estado.t === 'bloco');
    const e = iniciar(db, em(14, 5), false);
    assert.ok(!('cronometro' in e));
    assert.deepEqual(comecar(db, { ...estado.bloco, cronometro: 'simples' }, em(14, 9)), { estado: e });
    assert.deepEqual(cronometros(db), []);
  }));

test('E07-REQ-01: modo desconhecido é recusado, e nada começa', () =>
  com((db) => {
    const { estado } = proximoEmDia(db, em(14, 5));
    assert.ok(estado.t === 'bloco');
    for (const cronometro of ['outro', '', null, true, 1]) assert.equal(comecar(db, { ...estado.bloco, cronometro }, em(14, 5)), null);
    assert.deepEqual(proximoEmDia(db, em(14, 5)).estado, estado);
    assert.deepEqual(cronometros(db), []);
  }));

test('E07-REQ-01: bloco sem assunto começa sem cronômetro', () =>
  com((db) => {
    // Cadastro que ficou incompleto depois de montado o ciclo: o bloco pendente fica sem assunto.
    db.exec("UPDATE bloco_planejado SET assunto_id = NULL; UPDATE cadastro SET concluido_em = NULL");
    const { estado } = proximoEmDia(db, em(14, 5));
    assert.ok(estado.t === 'bloco' && estado.bloco.assunto === null, JSON.stringify(estado));
    const e = andamento(comecar(db, { ...estado.bloco, cronometro: 'simples' }, em(14, 5)));
    assert.deepEqual([e.semAssunto, 'cronometro' in e, cronometros(db).length], [true, false, 0]);
  }));

test('E07-REQ-03: a revisão do caderno conta com o cronômetro, registra e se desfaz', () =>
  com((db) => {
    db.exec(`INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
             SELECT id, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 2 FROM assunto`);
    let e = iniciar(db);
    assert.equal(e.bloco.revisao, true);
    assert.equal(cronometros(db)[0].bloco_id, e.bloco.id);
    desfazer(db, doBloco(e), em(14, 6));
    assert.deepEqual(cronometros(db), []);
    e = iniciar(db);
    assert.equal(minutos(e, em(14, 15)), 10);
    reg(db, pedido(e, 10, { refeitas: '3', refeitasCertas: '3' }), em(14, 15));
    assert.deepEqual(tempos(db).at(-1), [10, 0]);
  }));

test('E07-REQ-04: sem cronômetro, do início ao registro: nenhuma linha, e `ajustado` 1 mesmo com tempoContado', () =>
  com((db) => {
    const e = iniciar(db, em(14, 5), false);
    assert.deepEqual(pausar(db, doBloco(e), em(14, 20)), { estado: e });
    const r = reg(db, pedido(e, 20), em(14, 41));
    assert.deepEqual([cronometros(db), pausas(db), tempos(db)], [[], [], [[20, 1]]]);
    assert.ok(!('pausas' in r.registro!) && !('ajustado' in r.registro!.corrigir!));
  }));

test('E07-REQ-06 a 09: pausar às 14:20 e continuar às 14:27: fim às 15:08, com 56', () =>
  com((db) => {
    let e = pausa(db, iniciar(db), em(14, 20));
    assert.equal(contagem(e, em(14, 25)), 'Cronômetro pausado por você às 14:20. Faltam 41:00.');
    e = continua(db, e, em(14, 27));
    assert.deepEqual(pausas(db), [['manual', as('14:20:00'), as('14:27:00')]]);
    const b = { ...doBloco(e), duracao: 56 };
    assert.equal(textoHorarioCronometro(e.cronometro!, b, em(14, 27)), 'Começou às 14:05. Fim previsto: 15:08.');
    assert.deepEqual([situacao(e.cronometro!, b, em(15, 7, 59)), situacao(e.cronometro!, b, em(15, 8))], ['contando', 'terminado']);
    // Terminado é definitivo: nenhum dos dois pedidos muda nada.
    assert.deepEqual([pausa(db, e, em(15, 8)), continua(db, e, em(15, 9))], [e, e]);
  }));

test('E07-REQ-06: a pausa fica aberta depois de virar o dia', () =>
  com((db) => {
    const e = pausa(db, iniciar(db), em(14, 20));
    for (const d of [1, 2]) assert.deepEqual(proximoEmDia(db, em(9, 0, 0, d)).estado, e);
    assert.equal(contagem(e, em(9, 0, 0, 2)), 'Cronômetro pausado por você em 24 de dezembro, às 14:20. Faltam 41:00.');
  }));

test('E07-REQ-07: relógio atrasado: pausar, continuar e registrar não falham nem contam a mais', () =>
  com((db) => {
    let e = pausa(db, iniciar(db), em(13, 50));
    assert.deepEqual(pausas(db), [['manual', INICIO, null]]);
    e = continua(db, e, em(13, 55));
    assert.deepEqual(pausas(db), [['manual', INICIO, INICIO]]);
    e = continua(db, pausa(db, e, em(14, 20)), em(14, 27));
    // De volta às 14:10: a pausa nova não começa antes do fim da anterior.
    e = continua(db, pausa(db, e, em(14, 10)), em(14, 30));
    assert.deepEqual(pausas(db).at(-1), ['manual', as('14:27:00'), as('14:30:00')]);
    assert.equal(minutos(e, em(14, 40)), 25);
    e = pausa(db, e, em(14, 40));
    reg(db, pedido(e, 25), em(14, 35));
    assert.deepEqual(pausas(db).at(-1), ['manual', as('14:40:00'), as('14:40:00')]);
    assert.equal(cronometros(db)[0].parado_em, as('14:40:00'));
    assert.deepEqual(tempos(db), [[25, 0]]);
  }));

test('E07-REQ-07/19: registrado com o relógio antes do início: parado no início, e "Continuar" não desconta o que veio antes', () =>
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e, 1), em(13, 50));
    assert.equal(cronometros(db)[0].parado_em, INICIO);
    const c = continua(db, corrige(db, e, em(13, 55)).estado, em(14, 10));
    assert.deepEqual(pausas(db), [['manual', INICIO, as('14:10:00')]]);
    assert.equal(minutos(c, em(14, 20)), 10);
  }));

test('E07-REQ-14: pausar duas vezes, continuar duas vezes e pedido atrasado: uma pausa só, sem aviso', () =>
  com((db) => {
    const e = iniciar(db);
    const p = pausar(db, doBloco(e), em(14, 20));
    assert.deepEqual(pausar(db, doBloco(e), em(14, 21)), p);
    assert.deepEqual(pausas(db), [['manual', as('14:20:00'), null]]);
    const c = continuar(db, doBloco(e), em(14, 27));
    assert.deepEqual(continuar(db, doBloco(e), em(14, 28)), c);
    assert.ok(!('aviso' in c!));
    assert.deepEqual(pausas(db), [['manual', as('14:20:00'), as('14:27:00')]]);
  }));

test('E07-REQ-14: outro bloco em andamento, ou nenhum: nada muda e avisa; corpo inválido é recusado', () =>
  com((db) => {
    const e = iniciar(db);
    for (const p of [{ ...doBloco(e), id: e.bloco.id + 1 }, { ...doBloco(e), iniciadoEm: as('14:04:00') }]) {
      for (const mudar of [pausar, continuar]) assert.deepEqual(mudar(db, p, em(14, 20)), { estado: e, aviso: 'cronometroMudou' });
    }
    assert.deepEqual(pausas(db), []);
    desfazer(db, doBloco(e), em(14, 21));
    const r = pausar(db, doBloco(e), em(14, 22));
    assert.deepEqual([r?.estado.t, r?.aviso], ['bloco', 'cronometroMudou']);
    for (const p of [null, {}, { id: '1', iniciadoEm: INICIO }, { id: 1, iniciadoEm: null }]) assert.equal(pausar(db, p, em(14, 20)), null);
  }));

for (const [nome, h, m, s, p, esperado] of [
  ['às 14:41:59', 14, 41, 59, { tempo: '36' }, [36, 0]],
  ['às 14:05:20', 14, 5, 20, { tempo: '1' }, [1, 0]],
  ['mudado para 30', 14, 41, 59, { tempo: '30', tempoContado: false }, [30, 1]],
  ['mudado e de volta ao mesmo número', 14, 41, 59, { tempo: '36', tempoContado: false }, [36, 1]],
  ['sem dizer que é o contado', 14, 41, 59, { tempo: '36', tempoContado: undefined }, [36, 1]],
  ['pedido direto maior que o contado (BUG-20)', 14, 41, 59, { tempo: '37' }, [36, 0]],
  ['nova tentativa às 14:45', 14, 45, 0, { tempo: '36' }, [36, 0]],
] as const) {
  test(`E07-REQ-15/16: registro ${nome}: ${esperado[0]} min e ajustado ${esperado[1]}`, () =>
    com((db) => {
      const e = iniciar(db);
      reg(db, pedido(e, 0, p), em(h, m, s));
      assert.deepEqual(tempos(db), [esperado]);
    }));
}

test('E07-REQ-16: tempoContado que não é verdadeiro ou falso: corpo recusado', () =>
  com((db) => {
    const e = iniciar(db);
    assert.equal(registrar(db, { ...pedido(e, 1), tempoContado: 1 }, em(14, 6)), null);
  }));

test('E07-REQ-15 / INV-10: 56 min com 19 de leitura: 19 passivo e 37 ativo, os dois sem ajuste, um cronômetro', () =>
  com((db) => {
    const e = iniciar(db);
    assert.deepEqual([e.bloco.duracao, e.bloco.leitura], [56, 19]);
    reg(db, pedido(e, 56, { comeco: 'leitura' }), em(15, 1));
    assert.deepEqual(registros(db).map((r) => [r.tempo_tipo, r.minutos, r.ajustado]), [['passivo', 19, 0], ['ativo', 37, 0]]);
    assert.deepEqual(cronometros(db).map((c) => c.parado_em), [as('15:01:00')]);
  }));

test('BUG-20 / INV-10: pedido de 37 min às 14:41:59, com 19 de leitura no plano: 12 passivo e 24 ativo, os dois sem ajuste', () =>
  com((db) => {
    reg(db, pedido(iniciar(db), 37, { comeco: 'leitura' }), em(14, 41, 59));
    assert.deepEqual(registros(db).map((r) => [r.tempo_tipo, r.minutos, r.ajustado]), [['passivo', 12, 0], ['ativo', 24, 0]]);
  }));

test('BUG-20: revisão do caderno, pedido de 12 min com 10 contados: grava 10, sem ajuste', () =>
  com((db) => {
    db.exec(`INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
             SELECT id, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 2 FROM assunto`);
    const e = iniciar(db);
    assert.equal(e.bloco.revisao, true);
    reg(db, pedido(e, 12, { refeitas: '3', refeitasCertas: '3' }), em(14, 15));
    assert.deepEqual(tempos(db).at(-1), [10, 0]);
  }));

test('BUG-22: gravado com 30 digitados, e repetido com 36 contados: o tempo se compara, e vale o primeiro registro', () =>
  com((db) => {
    const e = iniciar(db);
    const r = reg(db, pedido(e, 30, { tempoContado: false }), em(14, 41));
    const antes = registros(db);
    assert.deepEqual(reg(db, pedido(e, 36), em(14, 41)), { ...r, aviso: 'jaRegistrado' });
    assert.deepEqual([registros(db), tempos(db)], [antes, [[30, 1]]]);
  }));

test('BUG-22: gravado às 14:25 com 20, e repetido às 14:27 com 22: o resumo do que foi gravado, sem aviso nem outra sessão', () =>
  com((db) => {
    const e = iniciar(db);
    const r = reg(db, pedido(e, 20), em(14, 25));
    const antes = registros(db);
    assert.deepEqual(reg(db, pedido(e, 22), em(14, 27)), r);
    assert.equal(r.registro!.corrigir!.tempo, 20);
    assert.deepEqual([registros(db), tempos(db)], [antes, [[20, 0]]]);
  }));

test('BUG-21/23: repetido com outro campo diferente, ou com outro tempo sem ser o contado: vale o primeiro registro', () =>
  com((db) => {
    const e = iniciar(db);
    const r = reg(db, pedido(e, 20), em(14, 25));
    const antes = registros(db);
    for (const p of [pedido(e, 20, { feitas: '15' }), pedido(e, 21, { tempoContado: false })]) {
      assert.deepEqual(reg(db, p, em(14, 27)), { ...r, aviso: 'jaRegistrado' });
      assert.deepEqual(registros(db), antes);
    }
  }));

test('BUG-27: parcial recomeçado: o segundo cronômetro é outro, sem as pausas do primeiro', () =>
  com((db) => {
    const um = pausa(db, iniciar(db), em(14, 10));
    continua(db, um, em(14, 12));
    const parcial = { feitas: '5', certas: '3', chute: '0' };
    reg(db, pedido(um, 11, parcial), em(14, 18));
    const dois = iniciar(db, em(14, 20));
    assert.equal(dois.bloco.id, um.bloco.id);
    assert.deepEqual(dois.cronometro, { modo: 'simples', paradoEm: null, pausas: [] });
    const { registro } = reg(db, pedido(dois, 15, parcial), em(14, 35));
    assert.ok(!registro!.pausas);
    assert.deepEqual(tempos(db), [[11, 0], [15, 0]]);
    const [primeiro] = cronometros(db);
    assert.deepEqual(linhas(db, 'SELECT cronometro_id, inicio_em, fim_em FROM pausa'), [
      { cronometro_id: primeiro.id, inicio_em: as('14:10:00'), fim_em: as('14:12:00') },
    ]);
  }));

test('E07-REQ-17/18 / INV-10: pausa de 7 min: fica na pausa e no resumo, fora de "Minhas entregas" e do tempo do dia', () =>
  com((db) => {
    let e = pausa(db, iniciar(db), em(14, 20));
    e = continua(db, e, em(14, 27));
    const r = reg(db, pedido(e, 56), em(15, 8));
    assert.match(textoResumo(r.registro!, em(15, 8)), / Pausas: 7 min suas\.$/);
    assert.deepEqual(tempos(db), [[56, 0]]);
    const { semana } = lerEntregas(db, null, HOJE)!;
    assert.equal(semana.ativo + semana.passivo, 56);
    // O dia gastou a duração planejada: o próximo bloco é de amanhã.
    assert.ok(r.estado.t === 'bloco' && r.estado.dia === '2026-12-25');
  }));

test('E07-REQ-17/18: registrar pausado às 14:30 termina a pausa ali; pausa de 20 s não aparece', () =>
  com((db) => {
    let e = pausa(db, iniciar(db), em(14, 20));
    const r = reg(db, pedido(e, 15), em(14, 30));
    assert.deepEqual(pausas(db), [['manual', as('14:20:00'), as('14:30:00')]]);
    assert.equal(cronometros(db)[0].parado_em, as('14:30:00'));
    assert.deepEqual([tempos(db), r.registro!.pausas], [[[15, 0]], { manual: 600 }]);
    const c = corrige(db, e, em(14, 31));
    assert.equal(contagem(c.estado, em(14, 31)), 'Cronômetro pausado por você às 14:30. Faltam 41:00.');
    desfazer(db, doBloco(e), em(14, 32));
    e = pausa(db, iniciar(db, em(15, 0)), em(15, 10));
    e = continua(db, e, em(15, 10, 20));
    assert.doesNotMatch(textoResumo(reg(db, pedido(e, 10), em(15, 11)).registro!, em(15, 11)), /Pausas/);
  }));

/** Pausa de 14:20 a 14:27, salvo às 14:50 e corrigido às 14:55. */
function corrigido(db: DatabaseSync, resto: Partial<PedidoRegistro> = {}) {
  const e = continua(db, pausa(db, iniciar(db), em(14, 20)), em(14, 27));
  const r = reg(db, pedido(e, 38, resto), em(14, 50));
  return { e, r, c: corrige(db, e, em(14, 55)) };
}
test('E07-REQ-19: corrigido volta parado às 14:50; "Continuar" às 15:00 grava a pausa; termina às 15:18', () =>
  com((db) => {
    const { r, c } = corrigido(db);
    assert.equal(r.registro!.corrigir!.ajustado, 0);
    assert.deepEqual([c.corrigido.tempo, c.corrigido.ajustado], [38, 0]);
    assert.equal(contagem(c.estado, em(14, 55)), 'Cronômetro pausado por você às 14:50. Faltam 18:00.');
    assert.deepEqual(pausas(db), [['manual', as('14:20:00'), as('14:27:00')]]);
    const e = continua(db, c.estado, em(15, 0));
    assert.deepEqual(pausas(db).at(-1), ['manual', as('14:50:00'), as('15:00:00')]);
    assert.equal(cronometros(db)[0].parado_em, null);
    const b = { ...doBloco(e), duracao: 56 };
    assert.deepEqual([situacao(e.cronometro!, b, em(15, 17, 59)), situacao(e.cronometro!, b, em(15, 18))], ['contando', 'terminado']);
    assert.match(textoResumo(reg(db, pedido(e, 56), em(15, 18)).registro!, em(15, 18)), / Pausas: 17 min suas\.$/);
    assert.deepEqual(tempos(db), [[56, 0]]);
  }));

test('E07-REQ-19: salvo de novo às 14:56 sem continuar: 38, sem ajuste, 7 min suas e a primeira hora de parada', () =>
  com((db) => {
    const { c } = corrigido(db);
    const r = reg(db, pedido(c.estado, 38), em(14, 56));
    assert.match(textoResumo(r.registro!, em(14, 56)), / Pausas: 7 min suas\.$/);
    assert.deepEqual([tempos(db), cronometros(db)[0].parado_em], [[[38, 0]], as('14:50:00')]);
  }));

test('E07-REQ-19: o tempo mudado na correção fica ajustado; o que era ajustado volta sem a marca', () =>
  com((db) => {
    const { c, r } = corrigido(db, { tempoContado: false });
    assert.ok(!('ajustado' in c.corrigido) && !('ajustado' in r.registro!.corrigir!));
    reg(db, pedido(c.estado, 38, { tempoContado: false }), em(14, 56));
    assert.deepEqual(tempos(db), [[38, 1]]);
  }));

test('E07-REQ-19: corrigir depois de terminado: volta terminado', () =>
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e, 56), em(15, 30));
    const { estado } = corrige(db, e, em(15, 40));
    assert.equal(situacao(estado.cronometro!, { ...doBloco(e), duracao: 56 }, em(15, 40)), 'terminado');
    assert.deepEqual(continua(db, estado, em(15, 41)), estado);
    assert.deepEqual(pausas(db), []);
  }));

test('E07-REQ-19: corrigir um registro parcial devolve o cronômetro com a duração de antes', () =>
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e, 20, { feitas: '5', certas: '3', chute: '0', comeco: 'leitura' }), em(14, 25));
    const { estado } = corrige(db, e, em(14, 26));
    assert.equal(contagem(estado, em(14, 26)), 'Cronômetro pausado por você às 14:25. Faltam 36:00.');
  }));

test('E07-REQ-20: desfazer apaga cronômetro e pausas', () =>
  com((db) => {
    const e = pausa(db, iniciar(db), em(14, 20));
    desfazer(db, doBloco(e), em(14, 21));
    assert.deepEqual([cronometros(db), pausas(db)], [[], []]);
  }));

test('E07-REQ-20: excluir a matéria: some o do bloco em andamento; o da sessão registrada fica, sem bloco', () =>
  com((db) => {
    // Parcial com uma pausa, e o mesmo bloco recomeçado: dois cronômetros no mesmo bloco.
    const um = continua(db, pausa(db, iniciar(db), em(14, 6)), em(14, 8));
    const { materia: nome } = um.bloco;
    reg(db, pedido(um, 5, { feitas: '5', certas: '3', chute: '0' }), em(14, 12));
    db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(as('14:20:00'), um.bloco.id);
    db.prepare("INSERT INTO cronometro (bloco_id, iniciado_em, modo, sinal_em) VALUES (?, ?, 'simples', ?)").run(um.bloco.id, as('14:20:00'), as('14:20:00'));
    const dois = andamento(proximoEmDia(db, em(14, 20)));
    pausa(db, dois, em(14, 25));
    assert.equal(cronometros(db).length, 2);
    editar(db, (e) => e.filter((m) => m.nome !== nome), em(14, 30));
    assert.deepEqual(cronometros(db).map((c) => [c.bloco_id, c.iniciado_em, c.parado_em]), [[null, INICIO, as('14:12:00')]]);
    assert.deepEqual(pausas(db), [['manual', as('14:06:00'), as('14:08:00')]]);
    // O pedido repetido ainda acha a sessão com as pausas dela.
    const r = reg(db, pedido(um, 5, { feitas: '5', certas: '3', chute: '0' }), em(14, 31));
    assert.deepEqual(r.registro!.pausas, { manual: 120 });
  }, DUAS, 120));

test('E07-REQ-20: excluir a matéria de um bloco feito: o cronômetro e as pausas dele ficam, sem bloco', () =>
  com((db) => {
    const e = continua(db, pausa(db, iniciar(db), em(14, 6)), em(14, 8));
    reg(db, pedido(e, 5), em(14, 12));
    assert.deepEqual(linhas(db, `SELECT estado, iniciado_em FROM bloco_planejado WHERE id = ${e.bloco.id}`), [{ estado: 'feito', iniciado_em: INICIO }]);
    editar(db, (m) => m.filter((x) => x.nome !== e.bloco.materia), em(14, 30));
    assert.deepEqual(cronometros(db).map((c) => [c.bloco_id, c.iniciado_em, c.parado_em]), [[null, INICIO, as('14:12:00')]]);
    assert.deepEqual(pausas(db), [['manual', as('14:06:00'), as('14:08:00')]]);
  }, DUAS, 120));

test('E07-REQ-23: parcial e recomeço no mesmo segundo: inícios com 1 s de diferença; corrigir apaga só a segunda', () =>
  com((db) => {
    for (const cronometro of [true, false]) {
      db.exec('DELETE FROM registro_bloco; DELETE FROM cronometro');
      const CINCO = { feitas: '5', certas: '3', chute: '0' };
      const um = iniciar(db, em(14, 5), cronometro);
      reg(db, pedido(um, 1, CINCO), em(14, 5));
      const dois = iniciar(db, em(14, 5), cronometro);
      assert.deepEqual([dois.bloco.id, um.iniciadoEm, dois.iniciadoEm], [um.bloco.id, INICIO, as('14:05:01')]);
      assert.equal(cronometros(db).length, cronometro ? 2 : 0);
      const r = reg(db, pedido(dois, 1, { ...CINCO, feitas: '6' }), em(14, 5));
      assert.equal(r.registro!.novas, 6);
      const { estado } = corrige(db, dois, em(14, 5, 30));
      assert.deepEqual(registros(db).map((x) => [x.iniciado_em, x.novas]), [[INICIO, 5]]);
      desfazer(db, doBloco(estado), em(14, 6));
      assert.equal(cronometros(db).length, cronometro ? 1 : 0);
    }
  }));

test('E07-REQ-23: com o relógio atrasado, o início é 1 s depois do maior registrado', () =>
  com((db) => {
    reg(db, pedido(iniciar(db), 1, { feitas: '5', certas: '3', chute: '0' }), em(14, 6));
    assert.equal(iniciar(db, em(12, 0)).iniciadoEm, as('14:05:01'));
  }));

// Banco ----------------------------------------------------------------------

/** Um banco da versão 7, com cadastro, dois ciclos, registros e um bloco em andamento desde 14:05. */
function v7(): string {
  const path = novo();
  const db = new DatabaseSync(path);
  db.exec(readFileSync(join(import.meta.dirname, 'db', 'schema-v7.fixture.sql'), 'utf8'));
  db.exec(`
    PRAGMA user_version = 7;
    INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
    INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
    INSERT INTO assunto (id, materia_id, nome, ordem, retirado_em) VALUES (3, 2, 'Saiu', 2, '2026-12-21T10:00:00');
    INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
    INSERT INTO prova (id, data) VALUES (1, '2027-06-12');
    UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
    INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min) VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),
      ('sono',3,1380,420),('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60);
    INSERT INTO ciclo (id, registro_ate, bloco_ate) VALUES (1, 0, 0), (2, 3, 5);
    INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, leitura_min, ciclo_id, iniciado_em)
      VALUES (4, 'base', 1, 1, 'questoes', 20, 1, 'feito', '2026-12-23', 7, 1, '2026-12-23T08:00:00'),
             (6, 'especifica', 2, 2, 'questoes', 56, 2, 'em_andamento', '2026-12-24', 0, 2, '${INICIO}'),
             (7, 'base', 1, 1, 'questoes', 20, 3, 'pendente', '2026-12-24', 0, 2, NULL);
    INSERT INTO registro_bloco (id, bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, ajustado)
      VALUES (2, NULL, 3, NULL, 'questoes', 'ativo', '2026-12-20T08:00:00', 20, 10, 7, 1), (3, 4, 1, 1, 'questoes', 'ativo', '2026-12-23T08:00:00', 20, 10, 7, 1);
    UPDATE caderno SET registro_ate = 2;
  `);
  db.close();
  return path;
}
const NOVAS = ['cronometro', 'pausa'];
/** O SQL e as linhas de tudo o que o esquema 7 tinha. */
function retrato(path: string) {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const esquema = linhas(db, "SELECT type, name, tbl_name, sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY name").filter((t) => !NOVAS.includes(t.tbl_name));
    return [esquema, ...esquema.filter((t) => t.type === 'table').map((t) => linhas(db, `SELECT * FROM ${t.name} ORDER BY 1`))];
  } finally {
    db.close();
  }
}

test('E07-REQ-21: banco 7 migra para o 8 com tudo igual; o bloco em andamento segue sem cronômetro, com o fim de hoje', () => {
  const path = v7();
  const antes = retrato(path);
  for (const vez of [1, 2]) {
    const db = openDb(path);
    try {
      assert.deepEqual([schemaVersion(db), SCHEMA_VERSION], [8, 8]);
      assert.deepEqual(retrato(path), antes, `abertura ${vez}`);
      assert.deepEqual([linhas(db, 'PRAGMA integrity_check'), linhas(db, 'PRAGMA foreign_key_check')], [[{ integrity_check: 'ok' }], []]);
      assert.deepEqual([cronometros(db), pausas(db)], [[], []]);
    } finally {
      db.close();
    }
  }
  const db = openDb(path);
  try {
    const e = andamento(proximoEmDia(db, em(14, 30)));
    assert.deepEqual([e.bloco.id, e.iniciadoEm, 'cronometro' in e], [6, INICIO, false]);
    assert.equal(textoHorario(e.iniciadoEm, e.bloco.duracao, em(14, 30)), 'Começou às 14:05. Fim previsto: 15:01.');
    reg(db, pedido(e, 56), em(15, 1));
    assert.deepEqual(tempos(db).at(-1), [56, 1]);
  } finally {
    db.close();
  }
});

test('E07-REQ-21: falha no meio da migração: volta tudo ao 7', () => {
  const path = v7();
  // Uma tabela `pausa` alheia faz o índice novo falhar depois de `cronometro` já ter sido criada.
  let db = new DatabaseSync(path);
  db.exec('CREATE TABLE pausa (x TEXT)');
  db.close();
  const antes = retrato(path);
  assert.throws(() => openDb(path));
  db = new DatabaseSync(path);
  try {
    assert.equal(schemaVersion(db), 7);
    assert.deepEqual(linhas(db, "SELECT name FROM sqlite_schema WHERE name = 'cronometro'"), []);
    assert.deepEqual(retrato(path), antes);
  } finally {
    db.close();
  }
});

test('E07-REQ-17: o banco recusa segunda pausa aberta, fim antes do início e modo com minutos errados', () =>
  com((db) => {
    pausa(db, iniciar(db), em(14, 20));
    for (const sql of [
      `INSERT INTO pausa (cronometro_id, tipo, inicio_em) VALUES (1, 'manual', '${as('14:30:00')}')`,
      `INSERT INTO pausa (cronometro_id, tipo, inicio_em, fim_em) VALUES (1, 'manual', '${as('14:30:00')}', '${as('14:29:00')}')`,
      `INSERT INTO pausa (cronometro_id, tipo, inicio_em, fim_em, devolvida) VALUES (1, 'manual', '${as('14:30:00')}', '${as('14:31:00')}', 1)`,
      `INSERT INTO cronometro (iniciado_em, modo, sinal_em) VALUES ('${INICIO}', 'pomodoro', '${INICIO}')`,
      `INSERT INTO cronometro (iniciado_em, modo, foco_min, pausa_min, sinal_em) VALUES ('${INICIO}', 'simples', 25, 5, '${INICIO}')`,
    ]) assert.throws(() => db.exec(sql), /constraint/i, sql);
  }));

test('E07-REQ-01/11/14: pelas rotas, com o relógio do servidor: 400 em modo desconhecido; reiniciar mantém o cronômetro', async () => {
  const dbPath = novo();
  // Sempre em uso, com as leituras que o tempo real faria no caminho.
  const simulado = new UsoSimulado(em(14, 5).getTime());
  const subir = () => start({ port: 0, dbPath, webDir: tmp, agora: simulado.agora, semUso: simulado.ler });
  let app = await subir();
  const chamar = async (metodo: string, rota: string, corpo?: unknown) => {
    const r = await fetch(`http://127.0.0.1:${app.port}/api/${rota}`, { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    return { status: r.status, corpo: (await r.json()) as any };
  };
  try {
    await chamar('PUT', 'cadastro/edital', { modo: 'aba', edital: SO_BASE });
    await chamar('PUT', 'cadastro/prova', { modo: 'aba', data: '2027-03-24' });
    await chamar('PUT', 'cadastro/semana', { modo: 'aba', semana: SONO, limites: Array(7).fill(56) });
    assert.equal((await chamar('POST', 'cadastro/concluir')).status, 200);
    // O cadastro também segue o relógio dado.
    assert.equal(linhas(app.db, 'SELECT concluido_em FROM cadastro')[0].concluido_em, INICIO);
    const { bloco, dia } = (await chamar('GET', 'proximo')).corpo.estado;
    assert.equal(dia, HOJE);
    assert.equal((await chamar('POST', 'proximo/comecar', { ...bloco, cronometro: 'outro' })).status, 400);
    assert.equal((await chamar('GET', 'proximo')).corpo.estado.t, 'bloco');
    const { estado } = (await chamar('POST', 'proximo/comecar', { ...bloco, cronometro: 'simples' })).corpo;
    const p = { id: estado.bloco.id, iniciadoEm: estado.iniciadoEm };
    await simulado.passar(app.uso, em(14, 20).getTime());
    assert.equal((await chamar('GET', 'proximo/pausar')).status, 405);
    assert.equal((await chamar('POST', 'proximo/pausar', { id: 'x' })).status, 400);
    const pausado = await chamar('POST', 'proximo/pausar', p);
    assert.equal(pausado.status, 200);
    await app.close();
    app = await subir();
    assert.deepEqual((await chamar('GET', 'proximo')).corpo, pausado.corpo);
    await simulado.passar(app.uso, em(14, 27).getTime());
    const { cronometro } = (await chamar('POST', 'proximo/continuar', p)).corpo.estado as { cronometro: Cronometro };
    assert.deepEqual(cronometro.pausas, [{ id: 1, tipo: 'manual', inicio: as('14:20:00'), fim: as('14:27:00'), devolvida: false }]);
  } finally {
    await app.close();
  }
});
