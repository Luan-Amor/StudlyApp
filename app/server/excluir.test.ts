// História 4.1: excluir do edital sem perder registros. A tela de registro ainda não existe, então
// os registros e os estados dos blocos são gravados direto no banco temporário.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openDb, transacao } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { atualizarCiclo, lerCiclo } from './ciclo.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import { faltas, hojeLocal, type Materia } from '../shared/cadastro.ts';
import { start } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-excluir-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const novo = () => join(tmp, `x${++n}.db`);

const HOJE = '2026-12-23'; // quarta-feira
const AMANHA = '2026-12-24';
const AGORA = new Date(2026, 11, 23, 14, 5, 9);
const RETIRADA = '2026-12-23T14:05:09';
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const HORA = Array(7).fill(60);
const assunto = (nome: string, ...topicos: string[]) => ({ nome, topicos: topicos.map((t) => ({ nome: t })) });
const DIREITO = { nome: 'Direito Administrativo', peso: 25, faixaBase: false, assuntos: [assunto('Atos', 'Atributos')] };
const EDITAL = [
  { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [assunto('Sintaxe', 'Concordância'), assunto('Crase', 'Casos')] },
  DIREITO,
];

type Linha = Record<string, any>;
const linhas = (db: DatabaseSync, sql: string, ...p: (string | number)[]): Linha[] => db.prepare(sql).all(...p).map((r) => ({ ...r }));
type Tabela = 'materia' | 'assunto' | 'topico';
/** A linha do item, ou undefined se foi apagado. */
const item = (db: DatabaseSync, tabela: Tabela, id: number) => linhas(db, `SELECT * FROM ${tabela} WHERE id = ?`, id)[0];
const idDe = (db: DatabaseSync, tabela: Tabela, nome: string): number => {
  const l = linhas(db, `SELECT id FROM ${tabela} WHERE nome = ?`, nome);
  assert.equal(l.length, 1, `${tabela} ${nome}`);
  return l[0].id;
};
const registros = (db: DatabaseSync) => linhas(db, 'SELECT * FROM registro_bloco ORDER BY id');
const blocos = (db: DatabaseSync) => linhas(db, 'SELECT * FROM bloco_planejado ORDER BY id');
const TODAS = ['materia', 'assunto', 'topico', 'ciclo', 'bloco_planejado', 'registro_bloco'];
const banco = (db: DatabaseSync) => TODAS.map((t) => linhas(db, `SELECT * FROM ${t} ORDER BY id`));

/** Roda o teste com o cadastro concluído em HOJE e fecha o banco no fim. */
function com(edital: unknown, fn: (db: DatabaseSync) => void) {
  const db = openDb(novo());
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-06-12' }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: HORA }, HOJE).ok);
    assert.ok(concluir(db, HOJE, AGORA).ok);
    fn(db);
  } finally {
    db.close();
  }
}
const salvar = (db: DatabaseSync, edital: unknown, agora = AGORA) =>
  assert.ok(salvarEdital(db, { modo: 'aba', edital }, hojeLocal(agora), agora).ok);
const semMateria = (e: Materia[], nome: string) => e.filter((m) => m.nome !== nome);
const semAssunto = (e: Materia[], nome: string) => e.map((m) => ({ ...m, assuntos: m.assuntos.filter((a) => a.nome !== nome) }));
const semTopico = (e: Materia[], nome: string) =>
  e.map((m) => ({ ...m, assuntos: m.assuntos.map((a) => ({ ...a, topicos: a.topicos.filter((t) => t.nome !== nome) })) }));
const edital = (db: DatabaseSync) => lerCadastro(db).edital;

interface Reg {
  topico?: number | null;
  bloco?: number | null;
  em?: string;
  novas?: number;
  certas?: number;
}
const registrar = (db: DatabaseSync, assuntoId: number, r: Reg = {}) =>
  db
    .prepare(
      `INSERT INTO registro_bloco (bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
       VALUES (?, ?, ?, 'questoes', 'ativo', ?, 30, ?, ?)`,
    )
    .run(r.bloco ?? null, assuntoId, r.topico ?? null, r.em ?? '2026-12-22T08:00:00', r.novas ?? 12, r.certas ?? 9);
/** Mais um bloco no ciclo atual. */
const bloco = (db: DatabaseSync, assuntoId: number, estado: string): number =>
  Number(
    db
      .prepare(
        `INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, ciclo_id, iniciado_em)
         SELECT CASE m.faixa_base WHEN 1 THEN 'base' ELSE 'especifica' END, m.id, a.id, 'questoes', 20, 0, ?, ?, (SELECT MAX(id) FROM ciclo), ?
           FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE a.id = ?`,
      )
      .run(estado, HOJE, estado === 'pendente' ? null : '2026-12-23T08:00:00', assuntoId).lastInsertRowid,
  );
const fazer = (db: DatabaseSync, filtro = '1 = 1') => db.exec(`UPDATE bloco_planejado SET estado = 'feito' WHERE ${filtro}`);
const ciclo = (db: DatabaseSync, hoje = HOJE) =>
  transacao(db, () => {
    atualizarCiclo(db, lerCadastro(db), hoje);
    return lerCiclo(db, lerCadastro(db), hoje);
  });
const inicial = (db: DatabaseSync) => proximoEmDia(db, AGORA).estado;
/** Tudo o que as telas recebem do servidor. */
const telas = (db: DatabaseSync) => JSON.stringify([lerCadastro(db), ciclo(db), inicial(db)]);

test('E04-REQ-27/28: assunto com registros fica guardado como retirado, fora das telas, com os registros iguais', () =>
  com(EDITAL, (db) => {
    const [sintaxe, concordancia] = [idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'topico', 'Concordância')];
    const feito = bloco(db, sintaxe, 'feito');
    registrar(db, sintaxe, { bloco: feito });
    registrar(db, sintaxe, { topico: concordancia, em: '2026-12-23T08:00:00' });
    const [antes, linha] = [registros(db), item(db, 'assunto', sintaxe)];
    assert.match(telas(db), /Sintaxe/);

    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    assert.deepEqual(item(db, 'assunto', sintaxe), { ...linha, retirado_em: RETIRADA });
    assert.equal(item(db, 'topico', concordancia).retirado_em, RETIRADA);
    assert.deepEqual(registros(db), antes);
    assert.doesNotMatch(telas(db), /Sintaxe|Concordância/);
    assert.ok(ciclo(db).blocos.every((b) => b.assunto !== null));
    // O resto do edital não foi tocado.
    assert.deepEqual(linhas(db, 'SELECT nome FROM assunto WHERE retirado_em IS NULL ORDER BY id').map((a) => a.nome), ['Crase', 'Atos']);
    // O banco continua a proteger o que tem registro.
    assert.throws(() => db.prepare('DELETE FROM assunto WHERE id = ?').run(sintaxe), /FOREIGN KEY/);
  }));

test('E04-REQ-27: tópico com registro é guardado; sem registro, apagado', () =>
  com([{ ...EDITAL[0], assuntos: [assunto('Sintaxe', 'Concordância', 'Regência', 'Período')] }, DIREITO], (db) => {
    const [sintaxe, com1, sem1] = [idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'topico', 'Concordância'), idDe(db, 'topico', 'Regência')];
    registrar(db, sintaxe, { topico: com1 });
    const antes = registros(db);
    salvar(db, semTopico(semTopico(edital(db), 'Concordância'), 'Regência'));
    assert.equal(item(db, 'topico', com1).retirado_em, RETIRADA);
    assert.equal(item(db, 'topico', sem1), undefined);
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, null);
    assert.deepEqual(edital(db)[0].assuntos[0].topicos.map((t) => t.nome), ['Período']);
    assert.deepEqual(registros(db), antes);
  }));

test('E04-REQ-27: assunto sem registro próprio é guardado se um tópico dele (movido) tem registro', () =>
  com(EDITAL, (db) => {
    const [sintaxe, crase, topico] = [idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'assunto', 'Crase'), idDe(db, 'topico', 'Concordância')];
    registrar(db, sintaxe, { topico });
    const antes = registros(db);
    const e = edital(db);
    e[0].assuntos[1].topicos.push(...e[0].assuntos[0].topicos.splice(0));
    salvar(db, e);
    salvar(db, semAssunto(edital(db), 'Crase').map((m, i) => (i ? m : { ...m, assuntos: [...m.assuntos, assunto('Outro', 'x')] })));
    assert.deepEqual([item(db, 'topico', topico).assunto_id, item(db, 'topico', topico).retirado_em], [crase, RETIRADA]);
    assert.equal(item(db, 'assunto', crase).retirado_em, RETIRADA);
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, null);
    assert.deepEqual(registros(db), antes);
  }));

test('E04-REQ-27: assunto sem registro, com bloco feito ou em andamento, é guardado e o bloco mantém o vínculo', () => {
  for (const estado of ['feito', 'em_andamento']) {
    com(EDITAL, (db) => {
      const [sintaxe, concordancia] = [idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'topico', 'Concordância')];
      const id = bloco(db, sintaxe, estado);
      const antes = blocos(db).find((b) => b.id === id);
      salvar(db, semAssunto(edital(db), 'Sintaxe'));
      assert.equal(item(db, 'assunto', sintaxe).retirado_em, RETIRADA);
      assert.equal(item(db, 'topico', concordancia), undefined);
      assert.deepEqual(blocos(db).find((b) => b.id === id), antes);
      assert.ok(blocos(db).every((b) => b.id === id || (b.assunto_id !== null && b.assunto_id !== sintaxe)));
      const e = inicial(db);
      // O bloco feito já gastou a base de hoje: o próximo é o da específica.
      if (estado === 'feito') assert.ok(e.t === 'bloco' && e.bloco.assunto === 'Atos');
      // Assunto nulo é o que a tela inicial mostra como "Assunto retirado do edital".
      else assert.ok(e.t === 'andamento' && e.bloco.id === id && e.bloco.assunto === null);
    });
  }
});

test('E04-REQ-27: assunto sem registro e só com blocos pendentes é apagado', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    assert.ok(blocos(db).some((b) => b.assunto_id === sintaxe));
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    assert.equal(item(db, 'assunto', sintaxe), undefined);
    assert.ok(blocos(db).every((b) => b.assunto_id !== null));
  }));

test('E04-REQ-27: "Desfazer início" de bloco de assunto retirado refaz os pendentes sem ele', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    const tela = inicial(db);
    assert.ok(tela.t === 'bloco' && tela.bloco.assunto === 'Sintaxe');
    const e = comecar(db, tela.bloco, AGORA)!.estado;
    assert.ok(e.t === 'andamento');
    registrar(db, sintaxe);
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    const r = desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, AGORA)!;
    assert.equal(r.aviso, undefined);
    assert.ok(r.estado.t === 'bloco' && r.estado.bloco.assunto === 'Crase');
    assert.ok(blocos(db).length > 0);
    for (const b of blocos(db)) {
      assert.equal(b.estado, 'pendente');
      assert.ok(b.assunto_id !== null && b.assunto_id !== sintaxe);
    }
    assert.equal(registros(db)[0].assunto_id, sintaxe);
  }));

test('E04-REQ-27: assunto guardado só por um bloco desfeito sai no salvamento seguinte', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    const id = bloco(db, sintaxe, 'em_andamento');
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    assert.ok(desfazer(db, { id, iniciadoEm: '2026-12-23T08:00:00' }, AGORA));
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, RETIRADA);
    salvar(db, edital(db));
    assert.equal(item(db, 'assunto', sintaxe), undefined);
  }));

test('E04-REQ-27: no ciclo terminado, a base que sobrou não fica com o assunto retirado', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    registrar(db, sintaxe);
    bloco(db, sintaxe, 'pendente');
    fazer(db, "faixa = 'especifica'");
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    const p = blocos(db).filter((b) => b.estado === 'pendente');
    assert.ok(p.length > 0 && p.every((b) => b.assunto_id !== null && b.assunto_id !== sintaxe));
  }));

test('E04-REQ-27: com os limites faltando, o pendente também larga o assunto retirado', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    registrar(db, sintaxe);
    db.exec('DELETE FROM limite_dia');
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, RETIRADA);
    assert.ok(blocos(db).every((b) => b.assunto_id !== sintaxe));
    // Informados os limites, os pendentes voltam a ter assunto.
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: HORA }, HOJE).ok);
    assert.ok(ciclo(db).blocos.length > 0 && ciclo(db).blocos.every((b) => b.assunto !== null));
  }));

/** Língua Portuguesa com blocos nos três estados e um registro de cada bloco começado. */
function materiaComTudo(db: DatabaseSync) {
  const [lp, sintaxe, crase] = [idDe(db, 'materia', 'Língua Portuguesa'), idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'assunto', 'Crase')];
  registrar(db, sintaxe, { bloco: bloco(db, sintaxe, 'feito'), topico: idDe(db, 'topico', 'Concordância') });
  registrar(db, sintaxe, { bloco: bloco(db, sintaxe, 'em_andamento'), em: '2026-12-23T08:00:00' });
  const estados = new Set(blocos(db).flatMap((b) => (b.materia_id === lp ? [b.estado] : [])));
  assert.deepEqual(estados, new Set(['feito', 'em_andamento', 'pendente']));
  return { lp, sintaxe, crase };
}

test('E04-REQ-27/28: matéria com registros e blocos nos três estados: saem os blocos, ficam os registros', () =>
  com(EDITAL, (db) => {
    const { lp, sintaxe, crase } = materiaComTudo(db);
    const antes = registros(db);
    assert.ok(antes.every((r) => r.bloco_id !== null));
    salvar(db, semMateria(edital(db), 'Língua Portuguesa'));
    assert.deepEqual(blocos(db).filter((b) => b.materia_id === lp), []);
    assert.deepEqual(registros(db), antes.map((r) => ({ ...r, bloco_id: null })));
    assert.equal(item(db, 'materia', lp).retirado_em, RETIRADA);
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, RETIRADA);
    assert.equal(item(db, 'assunto', crase), undefined);
    assert.doesNotMatch(telas(db), /Língua Portuguesa|Sintaxe|Concordância/);
    assert.match(telas(db), /Direito Administrativo/);
  }));

test('E04-REQ-27: matéria retirada não entra em pesos, faltas nem ciclo; salvar de novo mantém a data da retirada', () =>
  com(EDITAL, (db) => {
    const { lp, sintaxe } = materiaComTudo(db);
    salvar(db, semMateria(edital(db), 'Língua Portuguesa'));
    const guardados = () => [item(db, 'materia', lp), item(db, 'assunto', sintaxe)];
    const antes = guardados();
    salvar(db, edital(db), new Date(2026, 11, 23, 20));
    assert.deepEqual(guardados(), antes);

    // Tudo igual a um cadastro que nunca teve a matéria, no ciclo atual e no seguinte.
    com([DIREITO], (so) => {
      const visto = (d: DatabaseSync, hoje: string) => ciclo(d, hoje).blocos.map(({ id: _, ...b }) => b);
      const semIds = (d: DatabaseSync) => edital(d).map((m) => [m.nome, m.peso, m.assuntos.map((a) => a.nome)]);
      assert.deepEqual(semIds(db), semIds(so));
      assert.deepEqual(faltas(lerCadastro(db), HOJE), []);
      assert.ok(visto(db, HOJE).length > 0);
      // Só o primeiro bloco de hoje muda: os 30 min já estudados na matéria continuam descontados do dia (D41).
      const [p, ...resto] = visto(so, HOJE);
      assert.deepEqual(visto(db, HOJE), [{ ...p, duracao: 30, questoes: 10, leitura: 10 }, ...resto]);
      for (const d of [db, so]) fazer(d);
      assert.ok(visto(db, AMANHA).length > 0);
      assert.deepEqual(visto(db, AMANHA), visto(so, AMANHA));
    });
    assert.deepEqual(guardados(), antes);
  }));

test('E04-REQ-27/28: excluir o assunto, salvar, e depois a matéria: cada um guarda a data da sua retirada', () =>
  com(EDITAL, (db) => {
    const [lp, sintaxe] = [idDe(db, 'materia', 'Língua Portuguesa'), idDe(db, 'assunto', 'Sintaxe')];
    registrar(db, sintaxe);
    registrar(db, sintaxe, { topico: idDe(db, 'topico', 'Concordância'), em: '2026-12-23T08:00:00' });
    const antes = registros(db);
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    assert.deepEqual([item(db, 'assunto', sintaxe).retirado_em, item(db, 'materia', lp).retirado_em], [RETIRADA, null]);
    salvar(db, semMateria(edital(db), 'Língua Portuguesa'), new Date(2026, 11, 23, 20));
    assert.deepEqual([item(db, 'assunto', sintaxe).retirado_em, item(db, 'materia', lp).retirado_em], [RETIRADA, '2026-12-23T20:00:00']);
    assert.deepEqual(registros(db), antes);
  }));

test('E04-REQ-27: matéria sem registros é apagada com tudo, mesmo com bloco feito', () =>
  com(EDITAL, (db) => {
    const lp = idDe(db, 'materia', 'Língua Portuguesa');
    bloco(db, idDe(db, 'assunto', 'Sintaxe'), 'feito');
    salvar(db, semMateria(edital(db), 'Língua Portuguesa'));
    assert.deepEqual(['materia', 'assunto', 'topico'].map((t) => linhas(db, `SELECT nome FROM ${t}`).map((r) => r.nome)), [
      ['Direito Administrativo'], ['Atos'], ['Atributos'],
    ]);
    assert.deepEqual(blocos(db).filter((b) => b.materia_id === lp), []);
  }));

test('E04-REQ-29: pela API, salvar com o id antigo devolve o assunto, os registros e o acerto limpo', async () => {
  const a = await start({ port: 0, dbPath: novo(), webDir: tmp });
  try {
    const { db } = a;
    const pedir = async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await fetch(`http://127.0.0.1:${a.port}/api/${rota}`, {
        method: metodo,
        headers: { 'content-type': 'application/json' },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
      assert.equal(r.status, 200, rota);
      return (await r.json()) as any;
    };
    const gravar = async (e: unknown) => (await pedir('PUT', 'cadastro/edital', { modo: 'aba', edital: e })).edital as Materia[];
    const daqui90 = new Date();
    daqui90.setDate(daqui90.getDate() + 90);
    const original = await gravar(EDITAL);
    await pedir('PUT', 'cadastro/prova', { modo: 'aba', data: hojeLocal(daqui90) });
    await pedir('PUT', 'cadastro/semana', { modo: 'aba', semana: SONO, limites: HORA });
    await pedir('POST', 'cadastro/concluir');
    const [sintaxe, crase] = original[0].assuntos;
    registrar(db, sintaxe.id!, { novas: 10, certas: 9 });
    registrar(db, sintaxe.id!, { novas: 10, certas: 9, topico: sintaxe.topicos[0].id });
    registrar(db, crase.id!, { novas: 10, certas: 5 });
    const antes = registros(db);

    const sem = await gravar(semAssunto(original, 'Sintaxe'));
    assert.deepEqual(sem[0].assuntos.map((x) => x.nome), ['Crase']);
    assert.match(item(db, 'assunto', sintaxe.id!).retirado_em, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);

    // Com o ciclo todo feito, a gravação gera o seguinte, que já lê os registros.
    fazer(db);
    assert.deepEqual(await gravar(original), original);
    assert.equal(item(db, 'assunto', sintaxe.id!).retirado_em, null);
    assert.equal(item(db, 'topico', sintaxe.topicos[0].id!).retirado_em, null);
    assert.deepEqual(registros(db), antes);
    // Crase (50%) vem antes de Sintaxe (90%); sem o histórico, Sintaxe teria 0% e viria primeiro.
    const { blocos: b } = await pedir('GET', 'ciclo');
    assert.equal(b.find((x: Linha) => x.materia === 'Língua Portuguesa').assunto, 'Crase');
  } finally {
    await a.close();
  }
});

test('o acerto limpo da matéria usa só os assuntos no edital, e o do retirado volta com ele', () => {
  const A = { nome: 'A', peso: 20, faixaBase: false, assuntos: [assunto('A1', 'a1'), assunto('A2', 'a2')] };
  com([A, { nome: 'B', peso: 20, faixaBase: false, assuntos: [assunto('B1', 'b1')] }], (db) => {
    const original = edital(db);
    registrar(db, idDe(db, 'assunto', 'A1'), { novas: 10, certas: 10 });
    registrar(db, idDe(db, 'assunto', 'B1'), { novas: 10, certas: 5 });
    const primeiro = () => ciclo(db).blocos[0].materia;
    // Sem A1, A tem 0% e passa na frente de B (50%).
    fazer(db);
    salvar(db, semAssunto(original, 'A1'));
    assert.equal(primeiro(), 'A');
    // De volta, A tem 100%.
    fazer(db);
    salvar(db, original);
    assert.equal(primeiro(), 'B');
  });
});

test('E04-REQ-29: matéria inteira volta com os mesmos ids', () =>
  com(EDITAL, (db) => {
    const { lp } = materiaComTudo(db);
    const original = edital(db);
    const antes = registros(db);
    salvar(db, semMateria(original, 'Língua Portuguesa'));
    assert.equal(item(db, 'materia', lp).retirado_em, RETIRADA);
    salvar(db, original);
    assert.deepEqual(edital(db), original);
    for (const t of ['materia', 'assunto', 'topico']) {
      assert.deepEqual(linhas(db, `SELECT id FROM ${t} WHERE retirado_em IS NOT NULL`), [], t);
    }
    assert.deepEqual(registros(db), antes.map((r) => ({ ...r, bloco_id: null })));
  }));

test('E04-REQ-29: outro assunto com o mesmo nome é novo, sem registros', () =>
  com(EDITAL, (db) => {
    const sintaxe = idDe(db, 'assunto', 'Sintaxe');
    registrar(db, sintaxe);
    const antes = registros(db);
    salvar(db, semAssunto(edital(db), 'Sintaxe'));
    const e = edital(db);
    salvar(db, [{ ...e[0], assuntos: [assunto('Sintaxe', 'Concordância'), ...e[0].assuntos] }, e[1]]);
    const nova = edital(db)[0].assuntos[0];
    assert.equal(nova.nome, 'Sintaxe');
    assert.notEqual(nova.id, sintaxe);
    assert.deepEqual(linhas(db, 'SELECT id FROM registro_bloco WHERE assunto_id = ?', nova.id!), []);
    assert.equal(item(db, 'assunto', sintaxe).retirado_em, RETIRADA);
    assert.deepEqual(registros(db), antes);
  }));

test('E04-REQ-29: renomear o assunto e mover o tópico mantêm os registros nos mesmos itens', () =>
  com(EDITAL, (db) => {
    const [sintaxe, crase, topico] = [idDe(db, 'assunto', 'Sintaxe'), idDe(db, 'assunto', 'Crase'), idDe(db, 'topico', 'Concordância')];
    registrar(db, sintaxe, { topico });
    const antes = registros(db);
    const e = edital(db);
    e[0].assuntos[0].nome = 'Sintaxe da oração';
    e[0].assuntos[1].topicos.push(...e[0].assuntos[0].topicos.splice(0));
    salvar(db, e);
    assert.deepEqual(edital(db), e);
    assert.deepEqual([item(db, 'assunto', sintaxe).nome, item(db, 'topico', topico).assunto_id], ['Sintaxe da oração', crase]);
    assert.deepEqual(registros(db), antes);
  }));

test('E04-REQ-28/29: assunto movido para outra matéria no salvamento que exclui a antiga fica no edital com os registros', () =>
  com(EDITAL, (db) => {
    const [lp, da, sintaxe] = [idDe(db, 'materia', 'Língua Portuguesa'), idDe(db, 'materia', 'Direito Administrativo'), idDe(db, 'assunto', 'Sintaxe')];
    registrar(db, sintaxe, { bloco: bloco(db, sintaxe, 'feito') });
    registrar(db, sintaxe);
    const antes = registros(db);
    const [portugues, direito] = edital(db);
    const e = [{ ...direito, assuntos: [...direito.assuntos, portugues.assuntos[0]] }];
    salvar(db, e);
    assert.deepEqual(edital(db), e);
    assert.deepEqual([item(db, 'assunto', sintaxe).materia_id, item(db, 'assunto', sintaxe).retirado_em], [da, null]);
    assert.equal(item(db, 'materia', lp), undefined);
    assert.deepEqual(registros(db), antes.map((r) => ({ ...r, bloco_id: null })));
  }));

test('E04-REQ-27: edição recusada (peso 0) ou falha no meio, junto com exclusão, não muda nada', () =>
  com(EDITAL, (db) => {
    materiaComTudo(db);
    const antes = banco(db);
    const e = semAssunto(edital(db), 'Sintaxe');
    const r = salvarEdital(db, { modo: 'aba', edital: [e[0], { ...e[1], peso: 0 }] }, HOJE, AGORA);
    assert.ok(!r.ok && r.status === 422);
    assert.deepEqual(banco(db), antes);

    // A matéria é a última a sair: blocos, tópicos e assuntos já tinham mudado.
    db.exec("CREATE TRIGGER quebra BEFORE UPDATE OF retirado_em ON materia WHEN NEW.retirado_em IS NOT NULL BEGIN SELECT RAISE(ABORT, 'disco cheio'); END");
    assert.throws(() => salvarEdital(db, { modo: 'aba', edital: semMateria(edital(db), 'Língua Portuguesa') }, HOJE, AGORA), /disco cheio/);
    assert.deepEqual(banco(db), antes);
  }));

test('E04-REQ-28: excluir a matéria não muda a contagem de dias com 10 ou mais questões novas', () =>
  com(EDITAL, (db) => {
    const { sintaxe } = materiaComTudo(db);
    registrar(db, sintaxe, { em: '2026-12-20T08:00:00', novas: 10, certas: 4 });
    registrar(db, sintaxe, { em: '2026-12-21T08:00:00', novas: 7, certas: 4 });
    registrar(db, idDe(db, 'assunto', 'Atos'), { em: '2026-12-20T20:00:00' });
    const dias = () => linhas(db, 'SELECT DISTINCT date(iniciado_em) AS dia FROM registro_bloco WHERE novas >= 10 ORDER BY dia').map((r) => r.dia);
    assert.deepEqual(dias(), ['2026-12-20', '2026-12-22', '2026-12-23']);
    salvar(db, semMateria(edital(db), 'Língua Portuguesa'));
    assert.deepEqual(dias(), ['2026-12-20', '2026-12-22', '2026-12-23']);
  }));
