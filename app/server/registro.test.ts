// Histórias 4.2 e 4.3 e ticket 4.5: registrar o fim do bloco, contar os dias estudados, corrigir o registro e descontar o tempo do dia.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import { corrigir, diasEstudados, registrar } from './registro.ts';
import { agoraLocal, hojeLocal, tempoEstudo } from '../shared/cadastro.ts';
import { dividirDia } from '../shared/ciclo.ts';
import type { EstadoProximo, PedidoCorrigir, Proximo } from '../shared/proximo.ts';
import { linhaResumo, textoResumo, TOPICO_SAIU, type PedidoRegistro } from '../shared/registro.ts';
import { start } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-registro-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const novo = () => join(tmp, `r${++n}.db`);

/** `d` dias depois de HOJE, quarta-feira, 23 de dezembro de 2026. */
const em = (d = 0, h = 14, min = 5) => new Date(2026, 11, 23 + d, h, min, 9);
const dia = (d: number) => new Date(Date.UTC(2026, 11, 23 + d)).toISOString().slice(0, 10);
const HOJE = dia(0);
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const materia = (nome: string, peso: number, faixaBase: boolean, assuntos: Record<string, string[]>) => ({
  nome,
  peso,
  faixaBase,
  assuntos: Object.entries(assuntos).map(([a, t]) => ({ nome: a, topicos: t.map((x) => ({ nome: x })) })),
});
/** Uma matéria só: com limite de 56 min, a faixa de cada dia tem um bloco de 56. */
const SO_BASE = [materia('Raciocínio Lógico', 20, true, { Porcentagem: ['Juros'], Conjuntos: ['União', 'Interseção', 'Diferença'] })];
const DUAS = [...SO_BASE, materia('Direito', 25, false, { Atos: ['Atributos'], Poderes: ['Polícia'] })];

type Linha = Record<string, any>;
const linhas = (db: DatabaseSync, sql: string, ...p: (string | number)[]): Linha[] => db.prepare(sql).all(...p).map((r) => ({ ...r }));
const blocos = (db: DatabaseSync) => linhas(db, 'SELECT * FROM bloco_planejado ORDER BY ordem, id');
const bloco = (db: DatabaseSync, id: number) => blocos(db).find((b) => b.id === id)!;
const pendentes = (db: DatabaseSync) => blocos(db).filter((b) => b.estado === 'pendente');
const registros = (db: DatabaseSync) => linhas(db, 'SELECT * FROM registro_bloco ORDER BY id');
const banco = (db: DatabaseSync) => [blocos(db), registros(db), linhas(db, 'SELECT * FROM ciclo')];

function com(fn: (db: DatabaseSync) => void, edital: unknown = DUAS, limites: number[] = Array(7).fill(60)) {
  const db = openDb(novo());
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: dia(90) }, HOJE).ok);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites }, HOJE).ok);
    assert.ok(concluir(db, HOJE, em()).ok);
    fn(db);
  } finally {
    db.close();
  }
}
type Andamento = Extract<EstadoProximo, { t: 'andamento' }>;
const ler = (db: DatabaseSync, agora = em()) => proximoEmDia(db, agora).estado;
/** Começa o próximo bloco do ciclo. Se há revisão do caderno na frente (épico 6), ela é pulada: aqui o assunto é o ciclo. */
const iniciar = (db: DatabaseSync, agora = em()): Andamento => {
  const e = ler(db, agora);
  assert.ok(e.t === 'bloco', e.t);
  if (e.bloco.revisao) {
    const [{ id }] = linhas(db, "SELECT id FROM bloco_planejado WHERE estado = 'pendente' AND dia IS NOT NULL ORDER BY ordem, id");
    db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(agoraLocal(agora), id);
    return ler(db, agora) as Andamento;
  }
  const r = comecar(db, e.bloco, agora)!;
  assert.deepEqual([r.estado.t, r.aviso], ['andamento', undefined]);
  return r.estado as Andamento;
};
/** Começa um bloco escolhido, sem passar pela ordem da tela. */
const forcar = (db: DatabaseSync, filtro: string, inicio: string | null = '2026-12-23T14:05:09'): Andamento => {
  const [{ id }] = linhas(db, `SELECT b.id FROM bloco_planejado b WHERE b.estado = 'pendente' AND ${filtro} ORDER BY b.ordem`);
  db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(inicio, id);
  return ler(db) as Andamento;
};
/** Começa o primeiro bloco da base com o assunto dado. */
const comAssunto = (db: DatabaseSync, nome: string): Andamento => {
  const e = forcar(db, "b.faixa = 'base'");
  db.prepare('UPDATE bloco_planejado SET assunto_id = (SELECT id FROM assunto WHERE nome = ?) WHERE id = ?').run(nome, e.bloco.id);
  return ler(db) as Andamento;
};
const pedido = (e: Andamento, p: Partial<PedidoRegistro> = {}): PedidoRegistro => ({
  id: e.bloco.id,
  iniciadoEm: e.iniciadoEm,
  feitas: '14',
  certas: '10',
  chute: '2',
  consulta: '0',
  tempo: '42',
  ...(e.bloco.leitura ? { comeco: 'leitura' } : {}),
  topico: null,
  ...p,
});
const reg = (db: DatabaseSync, p: PedidoRegistro, agora = em()): Proximo => {
  const r = registrar(db, p, agora);
  assert.ok(r && !('erros' in r), JSON.stringify(r));
  return r;
};
const CINCO = { feitas: '5', certas: '3', chute: '0' };
const editar = (db: DatabaseSync, fn: (e: Linha[]) => unknown) =>
  assert.ok(salvarEdital(db, { modo: 'aba', edital: fn(lerCadastro(db).edital as unknown as Linha[]) }, HOJE, em()).ok);
const semAssunto = (nome: string) => (e: Linha[]) => e.map((m) => ({ ...m, assuntos: m.assuntos.filter((a: Linha) => a.nome !== nome) }));
const semTopico = (nome: string) => (e: Linha[]) =>
  e.map((m) => ({ ...m, assuntos: m.assuntos.map((a: Linha) => ({ ...a, topicos: a.topicos.filter((t: Linha) => t.nome !== nome) })) }));

test('E04-REQ-09/16/17 / INV-1, INV-2: concluído: grava tudo, mantém o plano e devolve resumo e próximo bloco', () =>
  com((db) => {
    const e = iniciar(db);
    const antes = bloco(db, e.bloco.id);
    const r = reg(db, pedido(e, { consulta: '1' }));
    assert.deepEqual(bloco(db, e.bloco.id), { ...antes, estado: 'feito' });
    const comum = { bloco_id: e.bloco.id, assunto_id: antes.assunto_id, iniciado_em: e.iniciadoEm, ajustado: 1, refeitas: 0, refeitas_certas: 0 };
    const topico_id = lerCadastro(db).edital[0].assuntos[0].topicos[0].id;
    assert.deepEqual(registros(db), [
      { id: 1, ...comum, topico_id, atividade: 'leitura', tempo_tipo: 'passivo', minutos: 14, novas: 0, novas_certas: 0, novas_chutes: 0, novas_consultadas: 0 },
      { id: 2, ...comum, topico_id, atividade: 'questoes', tempo_tipo: 'ativo', minutos: 28, novas: 14, novas_certas: 10, novas_chutes: 2, novas_consultadas: 1 },
    ]);
    assert.equal(r.aviso, undefined);
    assert.equal(linhaResumo(r.registro!), 'Raciocínio Lógico, Porcentagem');
    assert.equal(
      textoResumo(r.registro!, em()),
      'Acerto limpo: 50% (7 de 14). Fora da conta: 2 no chute e 1 com consulta. Conta como bloco concluído. Hoje conta como dia estudado.',
    );
    assert.ok(r.estado.t === 'bloco' && r.estado.bloco.id !== e.bloco.id);
    assert.deepEqual(r.estado, ler(db));
  }));

test('E04-REQ-17/18 / INV-5: 10 feitas concluem; 9 não', () => {
  for (const [feitas, estado] of [['10', 'feito'], ['9', 'pendente']]) {
    com((db) => {
      const e = iniciar(db);
      reg(db, pedido(e, { feitas, certas: '5' }));
      assert.equal(bloco(db, e.bloco.id).estado, estado);
    });
  }
});

test('E04-REQ-17/22: a última específica com acerto baixo: o ciclo seguinte já a vê na prioridade', () => {
  // Pesos iguais: só o acerto decide qual matéria ganha mais blocos no ciclo seguinte.
  const edital = [materia('X', 20, false, { X1: ['x'] }), materia('Y', 20, false, { Y1: ['y'] })];
  com((db) => {
    let ultimo: Linha;
    for (let i = 0; linhas(db, 'SELECT id FROM ciclo').length === 1; i++) {
      assert.ok(i < 50);
      const e = iniciar(db, em(i, 9));
      ultimo = bloco(db, e.bloco.id);
      const eUltimo = !pendentes(db).length;
      reg(db, pedido(e, { feitas: '10', certas: eUltimo ? '0' : '8', chute: '0' }), em(i, 10));
    }
    const [, ciclo] = linhas(db, 'SELECT * FROM ciclo ORDER BY id');
    assert.equal(ciclo.registro_ate, registros(db).at(-1)!.id);
    const por = (m: number) => pendentes(db).filter((b) => b.materia_id === m).length;
    const outra = linhas(db, 'SELECT id FROM materia WHERE id <> ?', ultimo!.materia_id)[0].id;
    assert.ok(por(ultimo!.materia_id) > por(outra), `${por(ultimo!.materia_id)} e ${por(outra)}`);
    assert.equal(pendentes(db)[0].materia_id, ultimo!.materia_id);
  }, edital);
});

test('E04-REQ-17: bloco adiantado concluído mantém o plano; o de ontem, registrado hoje, não gasta o tempo de hoje', () => {
  com((db) => {
    const semHoje = Array(7).fill(56);
    semHoje[3] = 0;
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: semHoje }, HOJE).ok);
    const e = iniciar(db);
    const antes = bloco(db, e.bloco.id);
    assert.equal(antes.dia, dia(1));
    reg(db, pedido(e));
    assert.deepEqual(bloco(db, e.bloco.id), { ...antes, estado: 'feito' });
    assert.ok(pendentes(db).every((b) => b.dia > dia(1)));
  }, SO_BASE);
  com((db) => {
    const e = iniciar(db);
    const r = reg(db, pedido(e, { certas: '14', chute: '0' }), em(1, 9));
    assert.ok(r.estado.t === 'bloco');
    assert.deepEqual([r.estado.dia, r.estado.bloco.duracao], [dia(1), 56]);
    assert.match(textoResumo(r.registro!, em(1, 9)), /Ontem, 23 de dezembro, conta como dia estudado\.$/);
  }, SO_BASE, Array(7).fill(56));
});

test('E04-REQ-18/19 / INV-9: parcial de 20 min volta primeiro, hoje, com 36 min; de 50, no próximo dia', () => {
  for (const [tempo, d, duracao, questoes] of [['20', 0, 36, 12], ['50', 1, 56, 19]] as const) {
    com((db) => {
      const e = iniciar(db);
      assert.equal(e.bloco.duracao, 56);
      const r = reg(db, pedido(e, { ...CINCO, tempo }));
      assert.ok(r.estado.t === 'bloco');
      assert.deepEqual(
        [r.estado.bloco.id, r.estado.dia, r.estado.bloco.duracao, r.estado.bloco.questoes, r.estado.bloco.leitura],
        [e.bloco.id, dia(d), duracao, questoes, 0],
      );
      assert.equal(bloco(db, e.bloco.id).iniciado_em, null);
      // O desconto continua depois de editar o edital, que apaga os pendentes.
      editar(db, (x) => [{ ...x[0], assuntos: [...x[0].assuntos, { nome: 'Novo', topicos: [{ nome: 'n' }] }] }]);
      assert.equal(pendentes(db)[0].dia, dia(d));
      assert.equal(pendentes(db)[0].duracao_min, duracao);
    }, SO_BASE, Array(7).fill(56));
  }
});

test('E04-REQ-17: concluído com leitura gasta só a duração planejada, também ao replanejar no mesmo dia', () =>
  com((db) => {
    assert.deepEqual(pendentes(db).filter((b) => b.dia === HOJE).map((b) => b.duracao_min), [56, 56]);
    const e = iniciar(db);
    assert.ok(e.bloco.leitura > 0);
    reg(db, pedido(e));
    assert.deepEqual(registros(db).map((r) => r.atividade), ['leitura', 'questoes']);
    editar(db, (x) => [{ ...x[0], assuntos: [...x[0].assuntos, { nome: 'Novo', topicos: [{ nome: 'n' }] }] }]);
    assert.deepEqual([pendentes(db)[0].dia, pendentes(db)[0].duracao_min], [HOJE, 56]);
  }, SO_BASE, Array(7).fill(112)));

test('E04-REQ-18: só leitura, depois 12 questões; e 6 mais 8 não se somam', () => {
  for (const comeco of ['leitura', 'resumo'] as const) {
    for (const feitas of ['0', '5']) {
      com((db) => {
        const e = iniciar(db);
        assert.ok(e.bloco.leitura > 0);
        reg(db, pedido(e, { ...CINCO, feitas, certas: '0', comeco, tempo: '20' }));
        const b = bloco(db, e.bloco.id);
        assert.deepEqual([b.estado, b.leitura_min], ['pendente', 0], `${comeco}, ${feitas}`);
      });
    }
  }
  com((db) => {
    const e = iniciar(db);
    assert.ok(e.bloco.leitura > 0);
    reg(db, pedido(e, { feitas: '0', certas: '', chute: '', tempo: '20' }));
    assert.deepEqual([bloco(db, e.bloco.id).estado, bloco(db, e.bloco.id).leitura_min], ['pendente', 0]);
    assert.deepEqual(registros(db).map((r) => [r.atividade, r.tempo_tipo, r.minutos]), [['leitura', 'passivo', 20]]);
    const f = forcar(db, `b.id = ${e.bloco.id}`, '2026-12-23T16:00:00');
    assert.equal(f.bloco.leitura, 0);
    reg(db, pedido(f, { feitas: '12' }));
    assert.equal(bloco(db, e.bloco.id).estado, 'feito');
  });
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e, { feitas: '6', certas: '3', comeco: 'direto', tempo: '15' }));
    assert.ok(bloco(db, e.bloco.id).leitura_min > 0); // não houve leitura: ela continua no plano
    const f = forcar(db, `b.id = ${e.bloco.id}`, '2026-12-23T16:00:00');
    reg(db, pedido(f, { feitas: '8', certas: '3', comeco: 'direto', tempo: '15' }));
    assert.equal(bloco(db, e.bloco.id).estado, 'pendente');
    assert.deepEqual(registros(db).map((r) => r.novas), [6, 8]);
    assert.equal(diasEstudados(db, HOJE, HOJE)!.total, 0);
  });
});

test('E04-REQ-06 / INV-10: partes gravadas conforme o começo, com o mesmo início', () => {
  for (const [p, esperado] of [
    [{}, [['leitura', 'passivo', 14], ['questoes', 'ativo', 28]]],
    [{ tempo: '60' }, [['leitura', 'passivo', 20], ['questoes', 'ativo', 40]]],
    [{ tempo: '30' }, [['leitura', 'passivo', 10], ['questoes', 'ativo', 20]]],
    [{ comeco: 'resumo' }, [['resumo', 'ativo', 14], ['questoes', 'ativo', 28]]],
    [{ comeco: 'direto' }, [['questoes', 'ativo', 42]]],
    [{ comeco: undefined }, [['questoes', 'ativo', 42]]],
    [{ feitas: '0', certas: '', chute: '' }, [['leitura', 'passivo', 42]]],
  ] as [Partial<PedidoRegistro>, unknown][]) {
    com((db) => {
      db.exec('UPDATE bloco_planejado SET duracao_min = 42, leitura_min = 14 WHERE leitura_min > 0');
      const e = iniciar(db);
      reg(db, pedido(e, p));
      assert.deepEqual(registros(db).map((r) => [r.atividade, r.tempo_tipo, r.minutos]), esperado);
      assert.deepEqual(new Set(registros(db).map((r) => r.iniciado_em)), new Set([e.iniciadoEm]));
    });
  }
});

test('E04-REQ-04: tópicos na tela e no registro: nenhum, o único, o assunto todo e o escolhido', () => {
  const edital = [{ ...SO_BASE[0], assuntos: [...SO_BASE[0].assuntos, { nome: 'Sem tópico', topicos: [] }] }];
  const ids = (db: DatabaseSync) => new Map(linhas(db, 'SELECT id, nome FROM topico').map((t) => [t.nome, t.id]));
  for (const [assunto, nomes, escolhido, gravado] of [
    ['Sem tópico', [], null, null],
    ['Porcentagem', ['Juros'], null, 'Juros'],
    ['Conjuntos', ['União', 'Interseção', 'Diferença'], null, null],
    ['Conjuntos', ['União', 'Interseção', 'Diferença'], 'Interseção', 'Interseção'],
  ] as const) {
    com((db) => {
      const e = comAssunto(db, assunto);
      assert.deepEqual(e.topicos.map((t) => t.nome), nomes);
      reg(db, pedido(e, { topico: escolhido && ids(db).get(escolhido)! }));
      assert.deepEqual(new Set(registros(db).map((r) => r.topico_id)), new Set([gravado && ids(db).get(gravado)!]));
    }, edital);
  }
});

test('E04-REQ-04: tópico escolhido que saiu do edital, ou é de outro assunto: nada gravado, motivo no campo', () =>
  com((db) => {
    const e = comAssunto(db, 'Conjuntos');
    const topico = e.topicos[1].id;
    const outro = linhas(db, "SELECT id FROM topico WHERE nome = 'Juros'")[0].id;
    editar(db, semTopico('Interseção'));
    const antes = banco(db);
    for (const t of [topico, outro]) assert.deepEqual(registrar(db, pedido(e, { topico: t }), em()), { erros: { topico: TOPICO_SAIU } });
    assert.deepEqual(banco(db), antes);
  }));

test('E04-REQ-03/18/20: assunto retirado: aceito com 12 e com 5; com 5, o bloco não volta; o nome não aparece', () => {
  for (const [p, fim] of [
    [{ feitas: '12' }, /Conta como bloco concluído\. Hoje conta como dia estudado\.$/],
    [CINCO, /O assunto saiu do edital, então o bloco não volta para o ciclo\. Hoje ainda não conta como dia estudado\.$/],
  ] as const) {
    com((db) => {
      const e = iniciar(db);
      const { assunto_id } = bloco(db, e.bloco.id);
      editar(db, semAssunto('Porcentagem'));
      const tela = ler(db) as Andamento;
      assert.deepEqual([tela.bloco.assunto, tela.topicos, tela.semAssunto], [null, [], false]);
      const r = reg(db, pedido(e, p));
      assert.ok(registros(db).length && registros(db).every((x) => x.assunto_id === assunto_id && x.topico_id === null));
      assert.equal(linhaResumo(r.registro!), 'Raciocínio Lógico, assunto retirado do edital');
      assert.match(textoResumo(r.registro!, em()), fim);
      assert.doesNotMatch(JSON.stringify(r), /Porcentagem/);
      assert.ok(pendentes(db).length && pendentes(db).every((b) => b.assunto_id !== null && b.assunto_id !== assunto_id));
      // Repetido depois de a matéria também sair.
      if (p === CINCO) {
        editar(db, (x) => x.slice(1));
        assert.equal(linhaResumo(reg(db, pedido(e, p)).registro!), 'Matéria retirada do edital');
      }
    });
  }
});

test('E04-REQ-03: bloco sem assunto no banco não é registrado, e pode ser desfeito', () =>
  com((db) => {
    const e = iniciar(db);
    db.exec("UPDATE bloco_planejado SET assunto_id = NULL WHERE estado = 'em_andamento'");
    assert.equal((ler(db) as Andamento).semAssunto, true);
    const antes = banco(db);
    const r = reg(db, pedido(e));
    assert.deepEqual([r.aviso, r.estado.t, r.registro], ['registroMudou', 'andamento', undefined]);
    assert.deepEqual(banco(db), antes);
    assert.equal(desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, em())!.estado.t, 'bloco');
  }));

test('E04-REQ-10/11: sem hora de início: grava a hora de salvar, e repetir devolve a mesma sessão', () => {
  for (const p of [{ feitas: '12' }, CINCO]) {
    com((db) => {
      const e = forcar(db, "b.faixa = 'base'", null);
      assert.equal(e.iniciadoEm, null);
      const r = reg(db, pedido(e, p), em(0, 15, 30));
      assert.equal(registros(db)[0].iniciado_em, '2026-12-23T15:30:09');
      assert.equal(bloco(db, e.bloco.id).iniciado_em, null);
      const antes = banco(db);
      assert.deepEqual(reg(db, pedido(e, p), em(0, 15, 40)), r);
      assert.equal(reg(db, pedido(e, { ...p, consulta: '1' }), em(0, 15, 40)).aviso, 'jaRegistrado');
      assert.deepEqual(banco(db), antes);
    });
  }
});

test('E04-REQ-11: pedido repetido: uma sessão só; aviso só se algo é diferente', () => {
  com((db) => {
    const e = comAssunto(db, 'Conjuntos');
    const p = pedido(e, { topico: e.topicos[0].id });
    const r = reg(db, p);
    const antes = banco(db);
    assert.deepEqual(reg(db, p, em(0, 15)), r);
    assert.deepEqual(reg(db, { ...p, consulta: '', tempo: '42 min' }), r);
    for (const muda of [
      { feitas: '15' },
      { certas: '9' },
      { chute: '1' },
      { consulta: '1' },
      { tempo: '41' },
      { comeco: 'resumo' },
      { comeco: 'direto' },
      { topico: null },
      { topico: e.topicos[1].id },
    ] as Partial<PedidoRegistro>[]) {
      assert.deepEqual(reg(db, { ...p, ...muda }), { ...r, aviso: 'jaRegistrado' }, JSON.stringify(muda));
    }
    assert.deepEqual(banco(db), antes);
    // O tópico gravado sai do edital: o mesmo pedido não é recusado.
    editar(db, semTopico('União'));
    assert.deepEqual(reg(db, p).aviso, undefined);
  });
  // Assunto com um tópico, que o servidor preenche; e leitura arredondada para 0 min.
  for (const muda of [{}, { tempo: '1' }]) {
    com((db) => {
      const e = iniciar(db);
      const r = reg(db, pedido(e, muda));
      assert.deepEqual(reg(db, pedido(e, muda)), r);
      assert.equal(registros(db).length, 'tempo' in muda ? 1 : 2);
      // O único tópico sai depois: continua a ser o mesmo pedido.
      editar(db, semTopico('Juros'));
      assert.equal(reg(db, pedido(e, muda)).aviso, undefined);
    });
  }
  // O bloco sai com a matéria: a sessão ainda é achada pela hora, e só por ela.
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e));
    editar(db, (x) => x.slice(1));
    assert.ok(registros(db).every((r) => r.bloco_id === null));
    assert.ok(reg(db, pedido(e)).registro);
    assert.equal(reg(db, pedido(e, { iniciadoEm: '2026-12-23T14:05:10' })).aviso, 'registroMudou');
  });
});

test('E04-REQ-12: desfeito, apagado, recomeçado ou outro em andamento: nada gravado, aviso e estado atual', () => {
  const mudancas: ((db: DatabaseSync, e: Andamento) => void)[] = [
    (db, e) => void desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, em()),
    (db) => editar(db, (x) => x.slice(1)),
    (db, e) => {
      desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, em());
      iniciar(db, em(0, 15));
    },
  ];
  for (const mudar of mudancas) {
    com((db) => {
      const e = iniciar(db);
      mudar(db, e);
      const antes = banco(db);
      for (const p of [pedido(e), pedido(e, { soConferir: true })]) assert.deepEqual(reg(db, p), { estado: ler(db), aviso: 'registroMudou' });
      assert.deepEqual(banco(db), antes);
    });
  }
});

test('E04-REQ-13: soConferir: sessão gravada, com e sem diferença; e bloco ainda em andamento', () =>
  com((db) => {
    const e = iniciar(db);
    let antes = banco(db);
    assert.deepEqual(reg(db, pedido(e, { soConferir: true })), { estado: e });
    assert.deepEqual(banco(db), antes);
    const r = reg(db, pedido(e));
    antes = banco(db);
    assert.deepEqual(reg(db, pedido(e, { soConferir: true })), r);
    assert.deepEqual(reg(db, pedido(e, { soConferir: true, feitas: '15' })), { ...r, aviso: 'jaRegistrado' });
    // Com o bloco seguinte já começado.
    const f = iniciar(db);
    antes = banco(db);
    assert.deepEqual(reg(db, pedido(e, { soConferir: true })), { ...r, estado: f });
    assert.deepEqual(banco(db), antes);
  }));

test('E04-REQ-07: cada recusa da tabela, direto no servidor: o campo, o texto exato e nada gravado', () =>
  com((db) => {
    const e = iniciar(db);
    const antes = banco(db);
    const NEGATIVO = 'O número não pode ser negativo.';
    const INTEIRO = 'Use um número inteiro, como 14.';
    const TEMPO = 'Informe o tempo em minutos, como 42, ou 1h10.';
    for (const [p, erros] of [
      [{ feitas: '' }, { feitas: 'Informe quantas questões você fez. Se não fez nenhuma, escreva 0.' }],
      [{ certas: '' }, { certas: 'Informe quantas você acertou. Se não acertou nenhuma, escreva 0.' }],
      [{ chute: '' }, { chute: 'Informe quantos acertos foram no chute. Se nenhum, escreva 0.' }],
      [{ feitas: '-1' }, { feitas: NEGATIVO }],
      [{ feitas: 'x' }, { feitas: INTEIRO }],
      [{ certas: '1,5' }, { certas: INTEIRO }],
      [{ feitas: '201' }, { feitas: 'O máximo é 200 questões por bloco. Confira o número.' }],
      [{ certas: '15' }, { certas: 'As certas (15) não podem passar das feitas (14).' }],
      [{ chute: '12' }, { chute: 'Os acertos no chute (12) não podem passar das certas (10).' }],
      [{ consulta: '10' }, { consulta: 'Chute e consulta somam 12, mais que as 10 certas. Se foi chute e consulta, conte só em um.' }],
      [{ tempo: '' }, { tempo: TEMPO }],
      [{ tempo: 'x' }, { tempo: TEMPO }],
      [{ tempo: '1,5' }, { tempo: TEMPO }],
      [{ tempo: '0' }, { tempo: 'O tempo precisa ser de pelo menos 1 minuto.' }],
      [{ tempo: '241' }, { tempo: 'O máximo é 4 horas por bloco. Confira o tempo.' }],
    ] as [Partial<PedidoRegistro>, object][]) {
      assert.deepEqual(registrar(db, pedido(e, p), em()), { erros }, JSON.stringify(p));
    }
    assert.deepEqual(banco(db), antes);
  }));

test('E04-REQ-09: falha no meio: nem registro nem mudança no ciclo', () => {
  for (const [p, coluna] of [[{}, 'estado'], [CINCO, 'estado'], [CINCO, 'dia']] as const) {
    com((db) => {
      const e = iniciar(db);
      db.exec(`CREATE TRIGGER quebra BEFORE UPDATE OF ${coluna} ON bloco_planejado BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`);
      const antes = banco(db);
      assert.throws(() => registrar(db, pedido(e, p), em()), /disco cheio/);
      assert.deepEqual(banco(db), antes);
    });
  }
});

test('E04-REQ-23: prova vencida ou limites faltando: grava, e o estado é o pedido de data ou de limites', () => {
  for (const p of [{}, CINCO]) {
    com((db) => {
      const e = iniciar(db);
      const r = reg(db, pedido(e, p), em(91));
      assert.deepEqual([r.estado.t, !!r.registro, r.aviso], ['provaPassada', true, undefined]);
    });
    com((db) => {
      const e = iniciar(db);
      db.exec('DELETE FROM limite_dia');
      const r = reg(db, pedido(e, p));
      assert.deepEqual([r.estado.t, !!r.registro, r.aviso], ['faltamLimites', true, undefined]);
      assert.equal(registros(db).length, 2);
    });
  }
});

test('E04-REQ-20: parcial depois de um bloco concluído no mesmo dia', () =>
  com((db) => {
    reg(db, pedido(iniciar(db)));
    const r = reg(db, pedido(iniciar(db, em(0, 16)), CINCO), em(0, 17));
    assert.match(textoResumo(r.registro!, em(0, 17)), /Ele volta para o ciclo\. Hoje já conta como dia estudado\.$/);
  }));

test('E04-REQ-21 (OKR-1): datas distintas de início, com os extremos', () =>
  com((db) => {
    const [{ id }] = linhas(db, 'SELECT id FROM assunto LIMIT 1');
    for (const [inicio, novas] of [
      ['2026-12-20T09:00:00', 14],
      ['2026-12-20T15:00:00', 12],
      ['2026-12-21T09:00:00', 7],
      ['2026-12-22T23:40:00', 10],
    ] as const) {
      db.prepare("INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas) VALUES (?, 'questoes', 'ativo', ?, 40, ?)").run(id, inicio, novas);
    }
    assert.deepEqual(diasEstudados(db, '2026-12-20', '2026-12-23'), { total: 2, dias: ['2026-12-20', '2026-12-22'] });
    assert.deepEqual(diasEstudados(db, '2026-12-21', '2026-12-22'), { total: 1, dias: ['2026-12-22'] });
    assert.deepEqual(diasEstudados(db, '2026-12-20', '2026-12-20'), { total: 1, dias: ['2026-12-20'] });
    assert.deepEqual(diasEstudados(db, '2026-12-23', '2026-12-23'), { total: 0, dias: [] });
  }));

/** Sorteio repetível. */
function sorteio(semente: number) {
  let s = semente;
  return (max: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * max);
  };
}

test('E04-REQ-18/19/22: cadastros variados, registros seguidos: nada some, nada se repete, nenhum dia passa do limite', () => {
  let [parciais, ciclos] = [0, 0];
  for (let semente = 1; semente <= 25; semente++) {
    const ate = sorteio(semente);
    const edital = Array.from({ length: 2 + ate(4) }, (_, i) =>
      materia(`M${i}`, 5 + ate(40), i > 0 && ate(2) === 0, Object.fromEntries(Array.from({ length: 1 + ate(3) }, (_, j) => [`A${i}.${j}`, ['t']]))),
    );
    const limites = Array.from({ length: 7 }, (_, i) => (i && ate(4) === 0 ? 0 : 40 + ate(180)));
    com((db) => {
      let agora = em(0, 7, 0).getTime();
      const sessoesParciais: { dia: string; faixa: string; min: number }[] = [];
      for (let i = 0; i < 40; i++) {
        agora += (1 + ate(5)) * 60 * 60_000;
        const inicio = new Date(agora);
        const e = iniciar(db, inicio);
        const feito = bloco(db, e.bloco.id);
        const antes = pendentes(db);
        const [ciclo] = linhas(db, 'SELECT MAX(id) AS id FROM ciclo');
        const parcial = ate(2) === 0;
        const min = 1 + ate(90);
        const fim = new Date((agora += 60_000));
        reg(db, pedido(e, { ...(parcial ? CINCO : {}), tempo: String(min) }), fim);
        if (parcial) sessoesParciais.push({ dia: e.iniciadoEm!.slice(0, 10), faixa: feito.faixa, min });
        const depois = pendentes(db);
        const chave = `semente ${semente}, registro ${i}`;
        const daFaixa = (l: Linha[], f: string) => l.filter((b) => b.faixa === f).map((b) => b.id);
        if (linhas(db, 'SELECT MAX(id) AS id FROM ciclo')[0].id === ciclo.id) {
          for (const f of ['base', 'especifica']) {
            const esperado = [...(parcial && feito.faixa === f ? [feito.id] : []), ...daFaixa(antes, f)];
            // A base do dia pode ser completada enquanto há específica: só acrescenta no fim.
            assert.deepEqual(daFaixa(depois, f).slice(0, esperado.length), esperado, chave);
          }
        } else {
          assert.ok(!parcial, chave);
          ciclos++;
        }
        if (parcial) parciais++;
        assert.equal(new Set(depois.map((b) => b.id)).size, depois.length, chave);
        // Em cada dia de hoje em diante: feitos, parciais do dia e pendentes cabem no limite.
        const c = lerCadastro(db);
        const hoje = hojeLocal(fim);
        for (const d of new Set(depois.map((b) => b.dia as string | null))) {
          if (d === null) continue;
          assert.ok(d >= hoje, chave);
          const [a, m, x] = d.split('-').map(Number);
          const tempo = tempoEstudo(c.semana, c.limites, new Date(a, m - 1, x).getDay());
          const doDia = sessoesParciais.filter((p) => p.dia === d).reduce((t, p) => t + p.min, 0);
          const [{ planejado }] = linhas(db, 'SELECT SUM(duracao_min) AS planejado FROM bloco_planejado WHERE dia = ?', d);
          // Só há pendente no dia se tudo, com o estudo real dos parciais, cabe no limite.
          assert.ok(planejado + doDia <= tempo, `${chave}, ${d}: ${planejado} + ${doDia} de ${tempo}`);
          const partes = dividirDia(tempo, c.edital.map((y) => ({ ...y, peso: y.peso! })));
          for (const f of ['base', 'especifica'] as const) {
            const pendente = depois.filter((b) => b.dia === d && b.faixa === f).reduce((t, b) => t + b.duracao_min, 0);
            if (!pendente) continue;
            const [{ feitos }] = linhas(db, "SELECT COALESCE(SUM(duracao_min), 0) AS feitos FROM bloco_planejado WHERE estado = 'feito' AND dia = ? AND faixa = ?", d, f);
            const usado = sessoesParciais.filter((p) => p.dia === d && p.faixa === f).reduce((t, p) => t + p.min, 0);
            assert.ok(feitos + usado + pendente <= partes[f], `${chave}, ${d} ${f}: ${feitos} + ${usado} + ${pendente} de ${partes[f]}`);
          }
        }
      }
    }, edital, limites);
  }
  assert.ok(parciais > 100 && ciclos > 0, `${parciais} parciais, ${ciclos} ciclos novos`);
});

// Corrigir o registro recém-salvo (história 4.3) -----------------------------

/** O pedido da aba que mostrava o bloco em andamento `e` e guardou o plano dele. */
const aCorrigir = (e: Andamento): PedidoCorrigir => ({
  id: e.bloco.id,
  iniciadoEm: e.iniciadoEm!,
  plano: { duracao: e.bloco.duracao, leitura: e.bloco.leitura, dia: e.dia },
});
/** Corrige e confere que o bloco voltou como estava em andamento. */
const corr = (db: DatabaseSync, e: Andamento, agora = em(), p: Partial<PedidoCorrigir> = {}): Proximo => {
  const r = corrigir(db, { ...aCorrigir(e), ...p }, agora)!;
  assert.deepEqual([r.aviso, r.registro, !!r.corrigido], [undefined, undefined, true]);
  assert.deepEqual(r.estado, e);
  return r;
};
const editarEm = (db: DatabaseSync, agora: Date, fn: (e: Linha[]) => unknown) =>
  assert.ok(salvarEdital(db, { modo: 'aba', edital: fn(lerCadastro(db).edital as unknown as Linha[]) }, hojeLocal(agora), agora).ok);
const comPeso = (nome: string, peso: number) => (e: Linha[]) => e.map((m) => (m.nome === nome ? { ...m, peso } : m));
const TRES = [
  ...SO_BASE,
  materia('X', 20, false, { X1: ['x'], X2: ['x'] }),
  materia('Y', 20, false, { Y1: ['y'] }),
];
/**
 * Dois blocos por dia, a base e a específica, concluídos, até um deles gerar o ciclo seguinte. Devolve esse bloco em andamento e o
 * banco de antes de salvá-lo.
 */
function ateCicloNovo(db: DatabaseSync, ultimo: Partial<PedidoRegistro> = {}) {
  for (let i = 0; i < 60; i++) {
    const [d, h] = [Math.floor(i / 2), 9 + 2 * (i % 2)];
    const e = iniciar(db, em(d, h));
    const antes = banco(db);
    const fim = em(d, h + 1);
    const eUltimo = !pendentes(db).some((b) => b.faixa === 'especifica') && bloco(db, e.bloco.id).faixa === 'especifica';
    const r = reg(db, pedido(e, eUltimo ? ultimo : {}), fim);
    if (linhas(db, 'SELECT * FROM ciclo').length > antes[2].length) return { e, antes, fim, r };
  }
  throw new Error('nenhum ciclo novo');
}

test('E04-REQ-24/25: corrigir de 15 para 5 certas: uma sessão só, com 25%', () =>
  com((db) => {
    const e = iniciar(db);
    const antes = banco(db);
    const r = reg(db, pedido(e, { feitas: '20', certas: '15', chute: '0' }));
    assert.equal(diasEstudados(db, HOJE, HOJE)!.total, 1);
    corr(db, e, em(0, 15));
    assert.deepEqual(banco(db), antes);
    assert.deepEqual(registros(db), []);
    assert.equal(diasEstudados(db, HOJE, HOJE)!.total, 0);
    const novo = reg(db, pedido(e, { feitas: '20', certas: '5', chute: '0' }), em(0, 15));
    assert.match(textoResumo(novo.registro!, em()), /^Acerto limpo: 25% \(5 de 20\)\./);
    assert.deepEqual(novo.estado, r.estado);
    assert.deepEqual(new Set(registros(db).map((x) => x.iniciado_em)), new Set([e.iniciadoEm]));
    assert.equal(registros(db).reduce((t, x) => t + x.novas, 0), 20);
  }));

test('E04-REQ-24: os valores voltam como foram gravados, no resumo e na correção, também depois de "Vale o primeiro registro"', () => {
  for (const comeco of ['leitura', 'resumo', 'direto'] as const) {
    for (const parcial of [false, true]) {
      com((db) => {
        db.exec('UPDATE bloco_planejado SET duracao_min = 42, leitura_min = 14');
        const e = comAssunto(db, 'Conjuntos');
        const topico = e.topicos[1].id;
        const p = pedido(e, { feitas: parcial ? '8' : '14', certas: '7', chute: '2', consulta: '1', tempo: '1h10', comeco, topico });
        const gravados = { tempo: 70, comeco, topico };
        assert.deepEqual(reg(db, p).registro!.corrigir, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, ...gravados });
        const outro = reg(db, { ...p, feitas: '12', certas: '12', tempo: '30', topico: null, comeco: undefined });
        assert.equal(outro.aviso, 'jaRegistrado');
        assert.deepEqual([outro.registro!.novas, outro.registro!.corrigir], [parcial ? 8 : 14, { id: e.bloco.id, iniciadoEm: e.iniciadoEm, ...gravados }]);
        assert.deepEqual(corr(db, e).corrigido, { feitas: parcial ? 8 : 14, certas: 7, chute: 2, consulta: 1, ...gravados });
      });
    }
  }
});

test('E04-REQ-24: resumo sem `corrigir`: sem hora de início, parcial de assunto retirado, bloco apagado', () => {
  for (const p of [{}, CINCO]) {
    com((db) => {
      const e = forcar(db, "b.faixa = 'base'", null);
      for (let i = 0; i < 2; i++) assert.ok(!('corrigir' in reg(db, pedido(e, p)).registro!));
    });
    // Assunto retirado, com o cadastro completo e sem os limites: só o concluído se corrige.
    for (const incompleto of [false, true]) {
      com((db) => {
        iniciar(db);
        editar(db, semAssunto('Porcentagem'));
        if (incompleto) db.exec('DELETE FROM limite_dia');
        const e = ler(db) as Andamento;
        const r = reg(db, pedido(e, p));
        assert.equal('corrigir' in r.registro!, p !== CINCO);
        if (p !== CINCO) return void corr(db, e);
        const antes = banco(db);
        assert.equal(corrigir(db, aCorrigir(e), em())!.aviso, 'cicloMudou');
        assert.deepEqual(banco(db), antes);
      });
    }
    com((db) => {
      const e = iniciar(db);
      assert.ok(reg(db, pedido(e, p)).registro!.corrigir);
      editar(db, (x) => x.slice(1));
      assert.ok(!('corrigir' in reg(db, pedido(e, p)).registro!));
    });
  }
});

test('E04-REQ-25 / INV-9: parcial com leitura: duração, leitura, dia e minutos de antes; "Desfazer início" devolve o bloco', () => {
  for (const tempo of ['20', '50']) {
    com((db) => {
      const e = iniciar(db);
      assert.deepEqual([e.bloco.duracao, e.bloco.leitura, e.dia], [56, 19, HOJE]);
      const [antes] = banco(db);
      reg(db, pedido(e, { ...CINCO, tempo }));
      assert.notDeepEqual(blocos(db), antes);
      corr(db, e);
      assert.deepEqual(blocos(db), antes);
      assert.deepEqual(registros(db), []);
      const r = desfazer(db, { id: e.bloco.id, iniciadoEm: e.iniciadoEm }, em())!;
      assert.ok(r.estado.t === 'bloco');
      assert.deepEqual([r.estado.bloco, r.estado.dia], [e.bloco, HOJE]);
    }, SO_BASE, Array(7).fill(56));
  }
});

test('E04-REQ-25: a última específica: ciclo novo retirado, tudo igual, e salvar de novo gera o ciclo com os números novos', () => {
  const p = { feitas: '20', certas: '20', chute: '0' };
  let direto: unknown;
  com((db) => {
    ateCicloNovo(db, { ...p, certas: '0' });
    direto = banco(db);
  }, TRES);
  com((db) => {
    const { e, antes, fim } = ateCicloNovo(db, p);
    assert.notDeepEqual(banco(db), direto);
    corr(db, e, fim);
    assert.deepEqual(banco(db), antes);
    reg(db, pedido(e, { ...p, certas: '0' }), fim);
    assert.deepEqual(banco(db), direto);
  }, TRES);
});

test('E04-REQ-25: concluído que gerou ciclo, com o peso mudado depois: pendentes como se a edição viesse com o bloco em andamento', () => {
  const conteudo = (db: DatabaseSync) => pendentes(db).map(({ id: _, ordem: __, ...b }) => b);
  let esperado: Linha[] = [];
  let alvo = 0;
  com((db) => {
    const { e, fim } = ateCicloNovo(db);
    alvo = e.bloco.id;
    editarEm(db, fim, comPeso('X', 60));
    assert.equal(linhas(db, 'SELECT * FROM ciclo').at(-1)!.bloco_ate, 0);
    corr(db, e, fim);
    assert.equal(linhas(db, 'SELECT * FROM ciclo').length, 1);
    esperado = conteudo(db);
    assert.ok(esperado.some((b) => b.faixa === 'especifica'));
  }, TRES);
  com((db) => {
    for (let i = 0; ; i++) {
      const [d, h] = [Math.floor(i / 2), 9 + 2 * (i % 2)];
      const e = iniciar(db, em(d, h));
      if (e.bloco.id === alvo) {
        editarEm(db, em(d, h + 1), comPeso('X', 60));
        return assert.deepEqual(conteudo(db), esperado);
      }
      reg(db, pedido(e), em(d, h + 1));
    }
  }, TRES);
});

test('D31: `bloco_ate`: o maior id de antes do ciclo; só a data da prova não o zera, e mudar o cadastro zera', () =>
  com((db) => {
    const { e, antes, fim } = ateCicloNovo(db);
    const ate = () => linhas(db, 'SELECT * FROM ciclo ORDER BY id').at(-1)!.bloco_ate;
    const maior = Math.max(...antes[0].map((b) => b.id));
    assert.equal(ate(), maior);
    assert.ok(salvarProva(db, { modo: 'aba', data: dia(120) }, hojeLocal(fim)).ok);
    editarEm(db, fim, (x) => x.map((m) => ({ ...m, nome: `${m.nome}.` })));
    assert.equal(ate(), maior);
    assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: Array(7).fill(90) }, hojeLocal(fim)).ok);
    assert.equal(ate(), 0);
    corrigir(db, aCorrigir(e), fim);
    assert.equal(linhas(db, 'SELECT * FROM ciclo').length, 1);
  }, TRES));

test('D31: edição com o ciclo já terminado e sem o seguinte: o que ela gera também nasce com `bloco_ate` 0', () =>
  com((db) => {
    // Tudo feito por gravação direta: ninguém gerou o ciclo seguinte.
    db.exec("UPDATE bloco_planejado SET estado = 'feito'");
    editar(db, comPeso('X', 60));
    assert.deepEqual(linhas(db, 'SELECT id, bloco_ate FROM ciclo ORDER BY id'), [{ id: 1, bloco_ate: 0 }, { id: 2, bloco_ate: 0 }]);
  }, TRES));

test('D31: ciclo só da base, com o peso mudado depois: corrigir não cria dias novos; salvar de novo gera o ciclo seguinte', () =>
  com((db) => {
    const ciclos = () => linhas(db, 'SELECT * FROM ciclo').length;
    let [e, i] = [iniciar(db), 0];
    for (; ; e = iniciar(db, em(++i))) {
      assert.ok(i < 20);
      reg(db, pedido(e), em(i, 15));
      if (ciclos() === 2) break;
    }
    editarEm(db, em(i, 15), comPeso('Raciocínio Lógico', 60));
    corr(db, e, em(i, 15));
    assert.equal(ciclos(), 1);
    assert.deepEqual(pendentes(db), []);
    assert.deepEqual(blocos(db).filter((b) => b.estado !== 'feito').map((b) => b.id), [e.bloco.id]);
    reg(db, pedido(e), em(i, 15));
    assert.equal(ciclos(), 2);
    assert.ok(pendentes(db).length > 0);
  }, SO_BASE, Array(7).fill(56)));

test('D31: corrigir no dia seguinte, com sobra da base menor que a dose do dia: os mesmos blocos, só com outro dia', () => {
  // O registro no mesmo dia do início; e no dia seguinte, sem ler o estado antes.
  for (const registro of [em(0, 15), em(1, 9)]) {
    com((db) => {
      const deixar = (f: string) => `id <> (SELECT MIN(id) FROM bloco_planejado WHERE faixa = '${f}')`;
      db.exec(`UPDATE bloco_planejado SET estado = 'feito' WHERE ${deixar('base')} AND ${deixar('especifica')}`);
      const e = forcar(db, "b.faixa = 'especifica'");
      const antes = blocos(db);
      assert.deepEqual(antes.filter((b) => b.estado === 'pendente').map((b) => [b.faixa, b.dia]), [['base', HOJE]]);
      reg(db, pedido(e), registro);
      assert.equal(linhas(db, 'SELECT * FROM ciclo').length, 2);
      corr(db, e, em(1, 10));
      assert.equal(linhas(db, 'SELECT * FROM ciclo').length, 1);
      const semDia = (l: Linha[]) =>
        l.map((b) => (b.estado === 'pendente' ? { ...b, dia: null, ordem: null } : b)).sort((a, b) => a.id - b.id);
      assert.deepEqual(semDia(blocos(db)), semDia(antes));
      assert.deepEqual(pendentes(db).map((b) => b.dia), [dia(1)]);
    }, TRES, Array(7).fill(240));
  }
});

test('E04-REQ-26: recusas: nada muda, aviso e estado atual', () => {
  type Caso = [string, Partial<PedidoRegistro>, (db: DatabaseSync, e: Andamento) => void, Partial<PedidoCorrigir>?];
  const casos: Caso[] = [];
  for (const p of [{}, CINCO]) {
    casos.push(
      ['outro em andamento', p, (db) => void iniciar(db, em(0, 16))],
      ['outra sessão depois', p, (db) => void reg(db, pedido(iniciar(db, em(0, 16))), em(0, 17))],
      ['matéria excluída', p, (db) => editar(db, (x) => x.slice(1))],
      ['outro início', p, () => {}, { iniciadoEm: '2026-12-23T14:05:10' }],
      ['outro bloco', p, () => {}, { id: 9999 }],
    );
  }
  casos.push(['parcial e peso', CINCO, (db) => editar(db, comPeso('Direito', 60))], ['parcial sem plano', CINCO, () => {}, { plano: null }]);
  for (const [nome, p, mudar, parte] of casos) {
    com((db) => {
      const e = iniciar(db);
      reg(db, pedido(e, p));
      mudar(db, e);
      const antes = banco(db);
      assert.deepEqual(corrigir(db, { ...aCorrigir(e), ...parte }, em(0, 18)), { estado: ler(db, em(0, 18)), aviso: 'cicloMudou' }, nome);
      assert.deepEqual(banco(db), antes, nome);
    });
  }
  // Concluído: o plano não faz falta, e a edição não atrapalha.
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e));
    editar(db, comPeso('Direito', 60));
    corr(db, e, em(), { plano: null });
  });
});

test('E04-REQ-26: pedido repetido: o mesmo estado, sem aviso, e nada gravado', () => {
  for (const p of [{}, CINCO]) {
    com((db) => {
      const e = iniciar(db);
      reg(db, pedido(e, p));
      corr(db, e);
      const antes = banco(db);
      assert.deepEqual(corrigir(db, aCorrigir(e), em(0, 15)), { estado: e });
      assert.deepEqual(banco(db), antes);
    });
  }
});

test('E04-REQ-26: forma errada: nulo, e nada muda', () =>
  com((db) => {
    const e = iniciar(db);
    reg(db, pedido(e, CINCO));
    const antes = banco(db);
    const bom = aCorrigir(e);
    const plano = bom.plano!;
    for (const ruim of [
      null,
      [],
      { ...bom, id: '1' },
      { ...bom, id: 1.5 },
      { ...bom, iniciadoEm: null },
      { ...bom, iniciadoEm: 3 },
      { ...bom, plano: undefined },
      { ...bom, plano: 'x' },
      ...[
        { duracao: 0 },
        { duracao: 1.5 },
        { duracao: '56' },
        { leitura: -1 },
        { leitura: 0.5 },
        { leitura: plano.duracao + 1 },
        { leitura: undefined },
        { dia: '2026-02-30' },
        { dia: '' },
        { dia: 3 },
        { dia: undefined },
      ].map((x) => ({ ...bom, plano: { ...plano, ...x } })),
    ]) {
      assert.equal(corrigir(db, ruim, em()), null, JSON.stringify(ruim));
    }
    assert.deepEqual(banco(db), antes);
    corr(db, e);
  }));

test('E04-REQ-25: falha no meio da correção: registro, bloco e ciclo iguais', () => {
  const quebrar = (db: DatabaseSync, quando: string) =>
    db.exec(`CREATE TRIGGER quebra ${quando} BEGIN SELECT RAISE(ABORT, 'disco cheio'); END`);
  for (const quando of [
    'AFTER DELETE ON registro_bloco',
    'AFTER UPDATE OF estado ON bloco_planejado',
    'AFTER DELETE ON bloco_planejado',
    'AFTER UPDATE OF ciclo_id ON bloco_planejado',
    'AFTER DELETE ON ciclo',
  ]) {
    com((db) => {
      // Só resta uma específica, e a base sobra para o ciclo seguinte.
      db.exec("UPDATE bloco_planejado SET estado = 'feito' WHERE faixa = 'especifica' AND ordem < (SELECT MAX(ordem) FROM bloco_planejado WHERE faixa = 'especifica')");
      const e = forcar(db, "b.faixa = 'especifica'");
      reg(db, pedido(e));
      assert.equal(linhas(db, 'SELECT * FROM ciclo').length, 2);
      quebrar(db, quando);
      const antes = banco(db);
      assert.throws(() => corrigir(db, aCorrigir(e), em()), /disco cheio/, quando);
      assert.deepEqual(banco(db), antes, quando);
    }, TRES);
  }
  for (const coluna of ['estado', 'leitura_min', 'ordem']) {
    com((db) => {
      const e = iniciar(db);
      reg(db, pedido(e, CINCO));
      quebrar(db, `AFTER UPDATE OF ${coluna} ON bloco_planejado`);
      const antes = banco(db);
      assert.throws(() => corrigir(db, aCorrigir(e), em()), /disco cheio/, coluna);
      assert.deepEqual(banco(db), antes, coluna);
    });
  }
});

test('E04-REQ-25 / INV-9: cadastros variados: corrigir cada registro devolve os blocos de antes, e salvar de novo repete o resultado', () => {
  const casos = { meio: 0, parcial: 0, ciclo: 0, comSobra: 0, semSobra: 0, diaSeguinte: 0 };
  for (let semente = 101; semente <= 118; semente++) {
    const ate = sorteio(semente);
    const edital = Array.from({ length: 2 + ate(4) }, (_, i) =>
      materia(`M${i}`, 5 + ate(40), i > 0 && ate(2) === 0, Object.fromEntries(Array.from({ length: 1 + ate(3) }, (_, j) => [`A${i}.${j}`, ['t']]))),
    );
    const limites = Array.from({ length: 7 }, (_, i) => (i && ate(4) === 0 ? 0 : 40 + ate(180)));
    com((db) => {
      let agora = em(0, 7, 0).getTime();
      for (let i = 0; i < 40; i++) {
        const chave = `semente ${semente}, registro ${i}`;
        agora += (1 + ate(5)) * 60 * 60_000;
        const { iniciadoEm, bloco: { id } } = iniciar(db, new Date(agora));
        const vira = ate(4) === 0;
        const fim = new Date((agora += (vira ? 24 * 60 : 1) * 60_000));
        // A tela foi buscada no dia de salvar: o ciclo já está em dia.
        const e = ler(db, fim) as Andamento;
        assert.deepEqual([e.bloco.id, e.iniciadoEm], [id, iniciadoEm]);
        const antes = banco(db);
        const parcial = ate(2) === 0;
        const p = pedido(e, { ...(parcial ? CINCO : {}), tempo: String(1 + ate(90)) });
        reg(db, p, fim);
        const depois = banco(db);
        const gerou = depois[2].length > antes[2].length;
        corr(db, e, fim);
        assert.deepEqual(banco(db).slice(1), antes.slice(1), chave);
        if (!parcial) {
          assert.deepEqual(blocos(db), antes[0], chave);
          reg(db, p, fim);
          assert.deepEqual(banco(db), depois, chave);
        } else {
          const semOrdem = (l: Linha[]) => l.map(({ ordem: _, ...b }) => b);
          // D32: só pode haver a mais pendentes da base, depois de todos os outros da base.
          const ids = new Set(antes[0].map((b) => b.id));
          const extra = (b: Linha) => !ids.has(b.id) && b.faixa === 'base' && b.estado === 'pendente';
          const agoraEstao = blocos(db);
          assert.deepEqual(semOrdem(agoraEstao.filter((b) => !extra(b))), semOrdem(antes[0]), chave);
          const base = agoraEstao.filter((b) => b.faixa === 'base');
          assert.ok(base.slice(base.findIndex(extra)).every(extra) || !base.some(extra), chave);
          reg(db, p, fim);
        }
        if (gerou) {
          casos.ciclo++;
          casos[antes[0].some((b) => b.estado === 'pendente') ? 'comSobra' : 'semSobra']++;
          if (vira) casos.diaSeguinte++;
        } else casos[parcial ? 'parcial' : 'meio']++;
      }
    }, edital, limites);
  }
  assert.ok(Object.values(casos).every((x) => x >= 10), JSON.stringify(casos));
});

// Tempo do dia depois de excluir do edital (ticket 4.5) ------------------------

const semMateria = (nome: string) => (e: Linha[]) => e.filter((m) => m.nome !== nome);
const LP = 'Língua Portuguesa';
const DIREITO = 'Direito Administrativo';
/** Língua Portuguesa (base), Direito Administrativo, com dois assuntos, e Informática, com estes pesos. */
const tresMaterias = (lp: number, direito: number, informatica: number) => [
  materia(LP, lp, true, { Sintaxe: ['Regência'] }),
  materia(DIREITO, direito, false, { Atos: ['Atributos'], Poderes: ['Polícia'] }),
  materia('Informática', informatica, false, { Redes: ['Protocolos'] }),
];
const EDITAL_A = tresMaterias(25, 50, 6);
const EDITAL_B = tresMaterias(25, 28, 28);
const EDITAL_C = [materia(LP, 20, true, { Sintaxe: ['Regência'] }), materia(DIREITO, 25, false, { Atos: ['Atributos'] })];
const DUAS_HORAS = Array(7).fill(120);
/** Minutos pendentes a `d` dias de hoje: [base, específica]. */
const minutos = (db: DatabaseSync, d = 0) =>
  ['base', 'especifica'].map((f) => pendentes(db).filter((b) => b.dia === dia(d) && b.faixa === f).reduce((t, b) => t + b.duracao_min, 0));
/** Começa o primeiro bloco pendente da matéria. */
const forcarDe = (db: DatabaseSync, nome: string, inicio?: string) =>
  forcar(db, `b.materia_id = (SELECT id FROM materia WHERE nome = '${nome}')`, inicio);
const gravados = (db: DatabaseSync) => registros(db).reduce((t, r) => t + r.minutos, 0);

test('BUG-01/04 (E04-REQ-36): dois blocos concluídos no tempo planejado, e a matéria do segundo excluída: 120 min no total', () =>
  com((db) => {
    for (const [nome, duracao, inicio] of [[LP, 37, '2026-12-23T09:00:00'], [DIREITO, 42, '2026-12-23T10:00:00']] as const) {
      const e = forcarDe(db, nome, inicio);
      assert.equal(e.bloco.duracao, duracao);
      reg(db, pedido(e, { tempo: String(duracao) }));
    }
    assert.deepEqual(minutos(db), [0, 41]);
    editar(db, semMateria(DIREITO));
    const [base, especifica] = minutos(db);
    assert.equal(base + especifica, 41);
    assert.equal(gravados(db) + base + especifica, 120);
  }, EDITAL_A, DUAS_HORAS));

test('BUG-01/04 (E04-REQ-36): matéria devolvida ao edital com o id antigo: os blocos não voltam, e os minutos gravados seguem descontados', () =>
  com((db) => {
    reg(db, pedido(forcarDe(db, LP, '2026-12-23T09:00:00'), { tempo: '37' }));
    reg(db, pedido(forcarDe(db, DIREITO, '2026-12-23T10:00:00'), { tempo: '42' }));
    const { edital } = lerCadastro(db);
    editar(db, semMateria(DIREITO));
    editar(db, () => edital);
    assert.deepEqual(linhas(db, 'SELECT id FROM materia WHERE retirado_em IS NOT NULL'), []);
    const deDireito = registros(db).filter((r) => r.iniciado_em === '2026-12-23T10:00:00');
    assert.deepEqual(deDireito.map((r) => [r.bloco_id, r.minutos]), [[null, 14], [null, 28]]);
    assert.deepEqual(minutos(db), [0, 41]);
    assert.equal(gravados(db) + 41, 120);
  }, EDITAL_A, DUAS_HORAS));

test('BUG-01/04 (E04-REQ-36): tempo real diferente do planejado: a matéria excluída desconta os minutos gravados', () => {
  // Sem a base, o ciclo tem um bloco só: ele encolhe para caber hoje ou vai inteiro para amanhã.
  for (const [tempo, resta, amanha] of [['20', 40, 0], ['30', 30, 0], ['50', 0, 60], ['90', 0, 60]] as const) {
    com((db) => {
      reg(db, pedido(forcarDe(db, LP), { tempo }));
      editar(db, semMateria(LP));
      assert.deepEqual(minutos(db), [0, resta], tempo);
      assert.deepEqual(minutos(db, 1), [0, amanha], tempo);
    }, EDITAL_C);
  }
});

test('BUG-01 (E04-REQ-36): bloco de amanhã concluído hoje: a matéria excluída gasta o tempo de hoje, e amanhã fica livre', () =>
  com((db) => {
    const e = forcar(db, `b.faixa = 'base' AND b.dia = '${dia(1)}'`);
    reg(db, pedido(e, { tempo: '20' }));
    assert.equal(bloco(db, e.bloco.id).dia, dia(1));
    editar(db, semMateria(LP));
    assert.deepEqual([minutos(db), minutos(db, 1)], [[0, 40], [0, 60]]);
  }, tresMaterias(20, 50, 10)));

test('BUG-01 (E04-REQ-36): sessão começada ontem: a matéria excluída não gasta o tempo de hoje', () =>
  com((db) => {
    reg(db, pedido(forcarDe(db, LP, '2026-12-22T23:40:00'), { tempo: '50' }));
    editar(db, semMateria(LP));
    assert.deepEqual(minutos(db), [0, 60]);
  }, EDITAL_C));

test('BUG-02/03 (E04-REQ-36): leitura e questões da matéria excluída: a soma sai uma vez, da faixa dela', () =>
  com((db) => {
    const e = forcarDe(db, DIREITO);
    assert.deepEqual([e.bloco.duracao, e.bloco.leitura], [42, 14]);
    reg(db, pedido(e));
    assert.deepEqual(registros(db).map((r) => [r.atividade, r.minutos]), [['leitura', 14], ['questoes', 28]]);
    editar(db, semMateria(DIREITO));
    assert.ok(registros(db).every((r) => r.bloco_id === null));
    assert.deepEqual(minutos(db), [57, 21]);
  }, EDITAL_B, DUAS_HORAS));

test('BUG-05 (D21): concluído com o bloco no banco: excluir só o assunto desconta a duração planejada, não os minutos gravados', () => {
  for (const tempo of ['20', '60']) {
    com((db) => {
      const e = forcarDe(db, DIREITO);
      reg(db, pedido(e, { tempo }));
      editar(db, semAssunto(e.bloco.assunto!));
      assert.deepEqual([bloco(db, e.bloco.id).estado, bloco(db, e.bloco.id).duracao_min], ['feito', 42]);
      assert.deepEqual(minutos(db), [37, 41], tempo);
    }, EDITAL_B, DUAS_HORAS);
  }
});

test('BUG-06 (E04-REQ-19): parcial: excluir o assunto ou a matéria continua a descontar os minutos gravados, na faixa dela', () => {
  for (const [excluir, esperado] of [['assunto', [37, 63]], ['matéria', [57, 43]]] as const) {
    com((db) => {
      const e = forcarDe(db, DIREITO);
      reg(db, pedido(e, { ...CINCO, tempo: '20' }));
      editar(db, excluir === 'assunto' ? semAssunto(e.bloco.assunto!) : semMateria(DIREITO));
      assert.deepEqual(minutos(db), esperado, excluir);
    }, EDITAL_B, DUAS_HORAS);
  }
});

test('BUG-06/12 (E04-REQ-19): parcial de matéria da base excluída, com outra base no edital: os minutos saem da base', () =>
  com((db) => {
    reg(db, pedido(forcarDe(db, LP), { ...CINCO, tempo: '20' }));
    editar(db, semMateria(LP));
    assert.deepEqual(minutos(db), [17, 83]);
  }, [...tresMaterias(25, 28, 28), materia('Raciocínio Lógico', 25, true, { Porcentagem: ['Juros'] })], DUAS_HORAS));

test('BUG-04 (E04-REQ-36): cadastros variados, com concluídos, parciais e matérias excluídas: hoje não passa do limite', () => {
  const casos = { concluidaHoje: 0, parcialHoje: 0, outra: 0 };
  for (let semente = 201; semente <= 260; semente++) {
    const ate = sorteio(semente);
    const edital = Array.from({ length: 3 + ate(4) }, (_, i) =>
      materia(`M${i}`, 5 + ate(40), i > 0 && ate(2) === 0, Object.fromEntries(Array.from({ length: 1 + ate(3) }, (_, j) => [`A${i}.${j}`, ['t']]))),
    );
    const limites = Array.from({ length: 7 }, (_, i) => (i && ate(4) === 0 ? 0 : 40 + ate(180)));
    com((db) => {
      let agora = em(0, 7, 0).getTime();
      for (let i = 0; i < 25; i++) {
        const chave = `semente ${semente}, passo ${i}`;
        agora += (1 + ate(3)) * 60 * 60_000;
        const quando = new Date(agora);
        const hoje = hojeLocal(quando);
        const materias = lerCadastro(db).edital;
        if (ate(4) > 0 || materias.length === 1) {
          reg(db, pedido(iniciar(db, quando), { ...(ate(2) ? CINCO : {}), tempo: String(1 + ate(90)) }), new Date((agora += 60_000)));
          continue;
        }
        const fora = materias[ate(materias.length)];
        const deHoje = linhas(
          db,
          `SELECT MAX(r.novas) AS novas FROM registro_bloco r JOIN assunto a ON a.id = r.assunto_id
            WHERE a.materia_id = ? AND substr(r.iniciado_em, 1, 10) = ? GROUP BY r.iniciado_em`,
          fora.id!,
          hoje,
        );
        casos[deHoje.some((s) => s.novas >= 10) ? 'concluidaHoje' : deHoje.length ? 'parcialHoje' : 'outra']++;
        const semBloco = () => registros(db).map(({ bloco_id: _, ...r }) => r);
        const antes = [semBloco(), diasEstudados(db, HOJE, dia(30))];
        editarEm(db, quando, semMateria(fora.nome));
        assert.deepEqual([semBloco(), diasEstudados(db, HOJE, dia(30))], antes, chave);

        // O descontado, sem a consulta do servidor: cada sessão começa em uma hora diferente.
        const sessoes = new Map<string, Linha[]>();
        for (const r of registros(db)) sessoes.set(r.iniciado_em, [...(sessoes.get(r.iniciado_em) ?? []), r]);
        let descontado = 0;
        for (const [inicio, s] of sessoes) {
          const conta = s[0].bloco_id === null || s.every((r) => r.novas < 10);
          if (inicio.startsWith(hoje) && conta) descontado += s.reduce((t, r) => t + r.minutos, 0);
        }
        let pendente = 0;
        for (const b of blocos(db)) {
          if (b.dia !== hoje) continue;
          if (b.estado === 'pendente') pendente += b.duracao_min;
          else descontado += b.duracao_min;
        }
        const c = lerCadastro(db);
        const tempo = tempoEstudo(c.semana, c.limites, quando.getDay());
        assert.ok(pendente <= Math.max(0, tempo - descontado), `${chave}: ${pendente} pendentes, ${descontado} descontados de ${tempo}`);
      }
    }, edital, limites);
  }
  assert.ok(Object.values(casos).every((x) => x >= 20), JSON.stringify(casos));
});

test('rotas: corrigir (200, 400, 405, 500)', async () => {
  const app = await start({ port: 0, dbPath: novo(), webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/proximo/corrigir`;
    const post = async (corpo: unknown) => {
      const r = await fetch(url, { method: 'POST', body: JSON.stringify(corpo) });
      return [r.status, await r.json()] as [number, any];
    };
    app.db.exec(`INSERT INTO materia (id, nome, peso, ordem) VALUES (1, 'X', 1, 1); INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'A', 1);
      INSERT INTO ciclo (id, registro_ate) VALUES (1, 0);
      INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, iniciado_em, ciclo_id)
        VALUES (1, 'especifica', 1, 1, 'questoes', 42, 1, 'feito', '2026-12-22T23:40:00', 1);
      INSERT INTO registro_bloco (id, bloco_id, assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas) VALUES (1, 1, 1, 'questoes', 'ativo', '2026-12-22T23:40:00', 40, 12);
      CREATE TRIGGER quebra BEFORE UPDATE ON bloco_planejado BEGIN SELECT RAISE(ABORT, 'x'); END`);
    const bom = { id: 1, iniciadoEm: '2026-12-22T23:40:00', plano: { duracao: 42, leitura: 0, dia: null } };
    assert.equal((await fetch(url)).status, 405);
    for (const ruim of [null, { ...bom, id: 'x' }, { ...bom, plano: { ...bom.plano, duracao: 0 } }]) assert.equal((await post(ruim))[0], 400);
    assert.equal((await post(bom))[0], 500);
    assert.equal(registros(app.db).length, 1);
    app.db.exec('DROP TRIGGER quebra');
    const [status, r] = await post(bom);
    assert.deepEqual([status, r.estado.t, r.estado.iniciadoEm, r.corrigido.feitas], [200, 'andamento', bom.iniciadoEm, 12]);
    assert.equal(registros(app.db).length, 0);
  } finally {
    await app.close();
  }
});

test('rotas: registrar (200, 400, 405, 422, 500) e dias estudados', async () => {
  const path = novo();
  const app = await start({ port: 0, dbPath: path, webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api`;
    const post = async (corpo: unknown) => {
      const r = await fetch(`${url}/proximo/registrar`, { method: 'POST', body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
      return [r.status, await r.json()] as [number, any];
    };
    const bom = { id: 1, iniciadoEm: null, feitas: 14, certas: 10, chute: 2, consulta: 0, tempo: 42, topico: null };
    assert.equal((await fetch(`${url}/proximo/registrar`)).status, 405);
    for (const ruim of ['', '{', 'null', '[]', { ...bom, id: '1' }, { ...bom, iniciadoEm: 3 }, { ...bom, feitas: [14] }, { ...bom, tempo: undefined }, { ...bom, comeco: 'x' }, { ...bom, topico: 'a' }, { ...bom, soConferir: 1 }]) {
      assert.equal((await post(ruim))[0], 400, JSON.stringify(ruim));
    }
    assert.deepEqual(await post({ ...bom, certas: 15, tempo: '' }), [
      422,
      { erros: { certas: 'As certas (15) não podem passar das feitas (14).', tempo: 'Informe o tempo em minutos, como 42, ou 1h10.' } },
    ]);
    assert.deepEqual(await post(bom), [200, { estado: { t: 'faltamLimites' }, aviso: 'registroMudou' }]);

    app.db.exec(`INSERT INTO materia (id, nome, peso, ordem) VALUES (1, 'X', 1, 1); INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'A', 1);
      INSERT INTO bloco_planejado (id, faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, iniciado_em)
        VALUES (1, 'especifica', 1, 1, 'questoes', 42, 1, 'em_andamento', '2026-12-22T23:40:00');
      CREATE TRIGGER quebra BEFORE UPDATE ON bloco_planejado BEGIN SELECT RAISE(ABORT, 'x'); END`);
    const vale = { ...bom, iniciadoEm: '2026-12-22T23:40:00' };
    assert.equal((await post(vale))[0], 500);
    assert.equal(registros(app.db).length, 0);
    app.db.exec('DROP TRIGGER quebra');
    assert.equal((await post(vale))[1].registro.novas, 14);

    const dias = (q: string) => fetch(`${url}/dias-estudados${q}`);
    assert.deepEqual(await (await dias('?de=2026-12-10&ate=2026-12-23')).json(), { total: 1, dias: ['2026-12-22'] });
    for (const q of ['', '?de=2026-12-10', '?de=2026-02-30&ate=2026-12-23', '?de=x&ate=y', '?de=2026-12-24&ate=2026-12-23']) assert.equal((await dias(q)).status, 400, q);
    assert.equal((await fetch(`${url}/dias-estudados?de=2026-12-10&ate=2026-12-23`, { method: 'POST' })).status, 405);
  } finally {
    await app.close();
  }
});
