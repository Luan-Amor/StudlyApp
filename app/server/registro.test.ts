// História 4.2: registrar o fim do bloco e contar os dias estudados.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import { diasEstudados, registrar } from './registro.ts';
import { hojeLocal, tempoEstudo } from '../shared/cadastro.ts';
import { dividirDia } from '../shared/ciclo.ts';
import type { EstadoProximo, Proximo } from '../shared/proximo.ts';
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
const iniciar = (db: DatabaseSync, agora = em()): Andamento => {
  const e = ler(db, agora);
  assert.ok(e.t === 'bloco', e.t);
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
    const r = reg(db, pedido(e), em(1, 9));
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
