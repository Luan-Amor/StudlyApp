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
import { textoAtividade, textoFiltro, textoHorario, type EstadoProximo, type Proximo } from '../shared/proximo.ts';
import { start } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-proximo-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const novo = () => join(tmp, `p${++n}.db`);

/** `d` dias depois de HOJE, quarta-feira, 23 de dezembro de 2026. */
const em = (d = 0, h = 14, min = 5) => new Date(2026, 11, 23 + d, h, min, 9);
const dia = (d: number) => new Date(Date.UTC(2026, 11, 23 + d)).toISOString().slice(0, 10);
const HOJE = dia(0);
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const HORA = Array(7).fill(60);
const materia = (nome: string, peso: number, faixaBase: boolean, assuntos: string[]) => ({
  nome,
  peso,
  faixaBase,
  assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: a }] })),
});
/** O edital de teste da história, com mais um assunto na específica (para poder excluir um). */
const EDITAL = [materia('Língua Portuguesa', 20, true, ['Sintaxe']), materia('Direito Administrativo', 25, false, ['Atos', 'Poderes'])];

function concluido(edital: unknown = EDITAL, limites: number[] = HORA): DatabaseSync {
  const db = openDb(novo());
  assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
  assert.ok(salvarProva(db, { modo: 'aba', data: dia(90) }, HOJE).ok);
  assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites }, HOJE).ok);
  assert.ok(concluir(db, HOJE, em()).ok);
  return db;
}
/** Roda o teste com o banco e o fecha no fim. */
const com = (db: DatabaseSync, fn: (db: DatabaseSync) => void) => {
  try {
    fn(db);
  } finally {
    db.close();
  }
};
type Linha = Record<string, any>;
const tudo = (db: DatabaseSync): Linha[] => db.prepare('SELECT * FROM bloco_planejado ORDER BY ordem, id').all().map((r) => ({ ...r }));
const pendentes = (db: DatabaseSync) => tudo(db).filter((b) => b.estado === 'pendente');
const linha = (db: DatabaseSync, id: number) => tudo(db).find((b) => b.id === id)!;
const blocoDe = (e: EstadoProximo) => {
  assert.ok(e.t === 'bloco' || e.t === 'andamento', e.t);
  return e.bloco;
};
const ler = (db: DatabaseSync, agora = em()) => proximoEmDia(db, agora).estado;
/** Aciona Começar no que a tela mostra. */
const iniciar = (db: DatabaseSync, agora = em()) => {
  const r = comecar(db, blocoDe(ler(db, agora)), agora)!;
  assert.deepEqual([r.estado.t, r.aviso], ['andamento', undefined]);
  return r.estado as Extract<EstadoProximo, { t: 'andamento' }>;
};
const pedidoDe = (e: EstadoProximo) => {
  assert.ok(e.t === 'andamento');
  return { id: e.bloco.id, iniciadoEm: e.iniciadoEm };
};
/** Aciona "Desfazer início" no que a tela mostra. */
const voltar = (db: DatabaseSync, agora = em()): Proximo => desfazer(db, pedidoDe(ler(db, agora)), agora)!;
/** Deixa a primeira específica em andamento. */
const iniciarEspecifica = (db: DatabaseSync) => {
  const { id } = pendentes(db).find((b) => b.faixa === 'especifica')!;
  db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = '2026-12-23T14:05:09' WHERE id = ?").run(id);
  return id;
};
const editar = (db: DatabaseSync, fn: (e: Linha[]) => unknown, hoje = HOJE) =>
  assert.ok(salvarEdital(db, { modo: 'aba', edital: fn(lerCadastro(db).edital as unknown as Linha[]) }, hoje).ok);
const peso = (nome: string, p: number) => (e: Linha[]) => e.map((m) => (m.nome === nome ? { ...m, peso: p } : m));
const limites = (db: DatabaseSync, l: number[], hoje = HOJE) =>
  assert.ok(salvarSemana(db, { modo: 'aba', semana: SONO, limites: l }, hoje).ok);
const prova = (db: DatabaseSync, data: string, hoje = HOJE) => assert.ok(salvarProva(db, { modo: 'aba', data }, hoje).ok);
/** O bloco lido antes de desfazer voltou pendente, sem hora, como o primeiro da faixa dele (o id sozinho pode ser de outro). */
const conferirVolta = (db: DatabaseSync, antes: Linha) => {
  const b = linha(db, antes.id);
  assert.deepEqual([b.estado, b.iniciado_em], ['pendente', null]);
  assert.deepEqual([b.materia_id, b.assunto_id], [antes.materia_id, antes.assunto_id]);
  assert.equal(pendentes(db).find((x) => x.faixa === b.faixa)!.id, antes.id);
  return b;
};

test('E03-REQ-01/02/04: primeiro pendente com dia, com os dados do bloco e sem a faixa', () =>
  com(concluido(), (db) => {
    const e = ler(db);
    assert.ok(e.t === 'bloco');
    const { id: _, ...b } = e.bloco;
    assert.deepEqual(b, { materia: 'Língua Portuguesa', assunto: 'Sintaxe', duracao: 27, questoes: 10, leitura: 9 });
    assert.equal(e.dia, HOJE);
  }));

test('E03-REQ-03: bloco de assunto já visto não tem leitura', () =>
  com(concluido([materia('Língua Portuguesa', 20, true, ['Sintaxe'])]), (db) => {
    db.exec("UPDATE bloco_planejado SET estado = 'feito' WHERE ordem = 1");
    assert.equal(textoAtividade(blocoDe(ler(db, em(1)))), 'Questões (ativo)');
  }));

test('E03-REQ-02: assunto do bloco em andamento excluído', () =>
  com(concluido(), (db) => {
    iniciarEspecifica(db);
    editar(db, (e) => e.map((m) => ({ ...m, assuntos: m.assuntos.filter((a: Linha) => a.nome !== 'Atos') })));
    const b = blocoDe(ler(db));
    assert.equal(b.assunto, null);
    assert.equal(textoFiltro(b), 'Direito Administrativo, 11 questões');
  }));

test('E03-REQ-11/12: Começar grava só o estado e a hora local; 14:05 com 56 min termina às 15:01', () =>
  com(concluido([materia('Língua Portuguesa', 20, true, ['Sintaxe'])], Array(7).fill(56)), (db) => {
    const antes = tudo(db);
    const e = iniciar(db);
    assert.equal(e.iniciadoEm, '2026-12-23T14:05:09');
    assert.equal(textoHorario(e.iniciadoEm!, e.bloco.duracao, em()), 'Começou às 14:05. Fim previsto: 15:01.');
    const [primeiro, ...resto] = antes;
    assert.deepEqual(tudo(db), [{ ...primeiro, estado: 'em_andamento', iniciado_em: '2026-12-23T14:05:09' }, ...resto]);
  }));

test('E03-REQ-07/11: adiantar o bloco de amanhã mantém dia, duração, leitura e ordem', () => {
  const semHoje = [...HORA];
  semHoje[3] = 0;
  com(concluido(EDITAL, semHoje), (db) => {
    const e = ler(db);
    assert.ok(e.t === 'bloco');
    assert.equal(e.dia, dia(1));
    const antes = linha(db, e.bloco.id);
    iniciar(db);
    assert.deepEqual(linha(db, e.bloco.id), { ...antes, estado: 'em_andamento', iniciado_em: '2026-12-23T14:05:09' });
    // Desfeito no mesmo dia, volta igual.
    voltar(db);
    assert.deepEqual(linha(db, e.bloco.id), antes);
  });
});

test('E03-REQ-08/09: limites antes da prova; nada cabe; nenhum pendente; Começar não grava em nenhum deles', () =>
  com(concluido(), (db) => {
    const tela = blocoDe(ler(db));
    const recusa = (t: string, agora = em()) => {
      assert.equal(ler(db, agora).t, t);
      const antes = tudo(db);
      const r = comecar(db, tela, agora)!;
      assert.deepEqual([r.estado.t, r.aviso], [t, 'proximoMudou']);
      assert.deepEqual(tudo(db), antes);
    };
    recusa('provaPassada', em(91));
    db.exec('DELETE FROM limite_dia');
    recusa('faltamLimites');
    recusa('faltamLimites', em(91));
    limites(db, [60, 60, 60, 0, 60, 60, 60]);
    prova(db, HOJE);
    recusa('nadaAteProva');
  }));

test('E03-REQ-09: nenhum pendente', () =>
  com(openDb(novo()), (db) => {
    // Limites informados e cadastro ainda não concluído: não há ciclo.
    db.exec('INSERT INTO limite_dia VALUES (0,60),(1,60),(2,60),(3,60),(4,60),(5,60),(6,60)');
    assert.deepEqual(ler(db), { t: 'nenhum' });
  }));

test('E03-REQ-12: em andamento vem antes da prova passada e dos limites; o pedido aparece depois de desfazer', () =>
  com(concluido(), (db) => {
    const antes = linha(db, iniciar(db).bloco.id);
    assert.equal(ler(db, em(91)).t, 'andamento');
    const r = voltar(db, em(91));
    assert.deepEqual([r.estado.t, r.aviso], ['provaPassada', undefined]);
    // Com a nova data, ele volta a ser o primeiro, de hoje em diante.
    prova(db, dia(200), dia(91));
    assert.equal(conferirVolta(db, antes).dia, dia(91));

    iniciar(db, em(91));
    db.exec('DELETE FROM limite_dia');
    assert.equal(ler(db, em(91)).t, 'andamento');
    assert.equal(voltar(db, em(91)).estado.t, 'faltamLimites');
  }));

test('E03-REQ-12: em andamento sem início gravado: sem hora, e pode ser desfeito', () =>
  com(concluido(), (db) => {
    const id = iniciarEspecifica(db);
    db.exec('UPDATE bloco_planejado SET iniciado_em = NULL');
    const e = ler(db);
    assert.ok(e.t === 'andamento');
    assert.deepEqual([e.bloco.id, e.iniciadoEm], [id, null]);
    const antes = linha(db, id);
    assert.equal(voltar(db).aviso, undefined);
    conferirVolta(db, antes);
  }));

test('E03-REQ-13: repetir Começar mantém a primeira hora e não avisa', () =>
  com(concluido(), (db) => {
    const tela = blocoDe(ler(db));
    const e = iniciar(db);
    const antes = tudo(db);
    assert.deepEqual(comecar(db, tela, em(0, 14, 30)), { estado: e });
    assert.deepEqual(tudo(db), antes);
  }));

test('E03-REQ-13: aba antiga não começa outro bloco', () =>
  com(concluido(), (db) => {
    iniciar(db);
    const antes = tudo(db);
    const outro = { materia: 'Direito Administrativo', assunto: 'Atos', duracao: 33, leitura: 11 };
    const r = comecar(db, outro, em(0, 15))!;
    assert.deepEqual([r.estado.t, r.aviso, blocoDe(r.estado).materia], ['andamento', 'outroEmAndamento', 'Língua Portuguesa']);
    assert.deepEqual(tudo(db), antes);
  }));

test('E03-REQ-14: limite mudou em outra aba: nada gravado, aviso e o bloco atual', () =>
  com(concluido(), (db) => {
    const tela = blocoDe(ler(db));
    limites(db, Array(7).fill(90));
    const antes = tudo(db);
    const r = comecar(db, tela, em())!;
    assert.deepEqual([r.estado.t, r.aviso, blocoDe(r.estado).duracao], ['bloco', 'proximoMudou', 40]);
    assert.deepEqual(tudo(db), antes);
  }));

test('E03-REQ-14: matéria, assunto ou leitura diferente também recusa', () =>
  com(concluido(), (db) => {
    const tela = blocoDe(ler(db));
    for (const muda of [{ materia: 'X' }, { assunto: null }, { leitura: 0 }]) {
      assert.equal(comecar(db, { ...tela, ...muda }, em())!.aviso, 'proximoMudou');
    }
    assert.equal(ler(db).t, 'bloco');
  }));

test('E03-REQ-14: bloco igual recriado com outro id começa', () =>
  com(concluido(), (db) => {
    const tela = blocoDe(ler(db));
    // Reserva os ids antigos, para os pendentes refeitos ganharem outros.
    db.exec("UPDATE bloco_planejado SET id = id + 1000");
    db.exec("INSERT INTO bloco_planejado (id, faixa, materia_id, atividade, duracao_min, ordem, estado) SELECT 5000, 'base', id, 'questoes', 1, 0, 'feito' FROM materia LIMIT 1");
    const antes = pendentes(db).map((b) => b.id);
    editar(db, (e) => [e[0], { ...e[1], assuntos: [...e[1].assuntos, { nome: 'Licitações', topicos: [{ nome: 'x' }] }] }]);
    assert.ok(pendentes(db).every((b) => !antes.includes(b.id) && b.id !== tela.id));
    const r = comecar(db, tela, em())!;
    assert.deepEqual([r.estado.t, r.aviso], ['andamento', undefined]);
    assert.notEqual(blocoDe(r.estado).id, tela.id);
  }));

test('E03-REQ-14 / BUG-08: tela lida às 23:55 e Começar às 00:05: começa com o dia novo, ou avisa se o limite de amanhã é outro', () => {
  const amanha90 = [...HORA];
  amanha90[4] = 90;
  for (const [l, estado, aviso] of [[HORA, 'andamento', undefined], [amanha90, 'bloco', 'proximoMudou']] as const) {
    com(concluido(EDITAL, l), (db) => {
      const tela = blocoDe(ler(db, em(0, 23, 55)));
      // Direto, sem ler de novo: é Começar que põe o ciclo em dia.
      const r = comecar(db, tela, em(1, 0, 5))!;
      assert.deepEqual([r.estado.t, r.aviso, linha(db, blocoDe(r.estado).id).dia], [estado, aviso, dia(1)]);
      assert.deepEqual(
        tudo(db).filter((b) => b.estado !== 'pendente').map((b) => b.iniciado_em),
        aviso ? [] : ['2026-12-24T00:05:09'],
      );
    });
  }
});

test('E03-REQ-15: três dias depois, o mesmo bloco e o mesmo início', () => {
  const path = novo();
  const db = concluido();
  const e = iniciar(db);
  db.exec(`VACUUM INTO '${path}'`);
  db.close();
  com(openDb(path), (d) => assert.deepEqual(ler(d, em(3)), e));
});

test('E03-REQ-16: começar e desfazer sem outra mudança deixa todas as colunas iguais', () => {
  const variados = [90, 240, 60, 200, 0, 45, 120];
  for (const l of [HORA, variados, Array(7).fill(20)]) {
    com(concluido(EDITAL, l), (db) => {
      const tela = ler(db);
      const antes = tudo(db);
      iniciar(db);
      ler(db);
      assert.deepEqual(voltar(db), { estado: tela });
      assert.deepEqual(tudo(db), antes);
    });
  }
});

test('E03-REQ-16: desfazer no dia seguinte e depois de reduzir o limite', () => {
  com(concluido(), (db) => {
    const antes = linha(db, iniciar(db).bloco.id);
    voltar(db, em(1));
    const b = conferirVolta(db, antes);
    assert.deepEqual([b.dia, b.duracao_min], [dia(1), 27]);
    assert.ok(pendentes(db).every((b) => b.dia >= dia(1)));
  });
  com(concluido(), (db) => {
    const { bloco } = iniciar(db);
    limites(db, Array(7).fill(40));
    const antes = linha(db, bloco.id);
    assert.equal(antes.duracao_min, 27); // em andamento não muda
    voltar(db);
    const b = conferirVolta(db, antes);
    assert.deepEqual([b.dia, b.duracao_min, b.leitura_min], [HOJE, 18, 6]);
  });
});

test('E03-REQ-16: peso, matéria nova ou data da prova mudou: volta primeiro na faixa e com dia', () => {
  const mudancas: ((db: DatabaseSync) => void)[] = [
    (db) => editar(db, peso('Direito Administrativo', 40)),
    (db) => editar(db, (e) => [...e, materia('Informática', 50, false, ['Redes']), materia('Raciocínio Lógico', 50, true, ['Lógica'])]),
    (db) => prova(db, dia(30)),
  ];
  for (const mudar of mudancas) {
    for (const comeco of [(db: DatabaseSync) => iniciar(db).bloco.id, iniciarEspecifica]) {
      com(concluido(), (db) => {
        const antes = linha(db, comeco(db));
        mudar(db);
        assert.equal(voltar(db).aviso, undefined);
        const b = conferirVolta(db, antes);
        assert.ok(b.dia >= HOJE);
      });
    }
  }
});

test('E03-REQ-16: assunto excluído ou faixa trocada: nenhum pendente sem assunto nem na faixa errada', () => {
  const mudancas: ((e: Linha[]) => unknown)[] = [
    (e) => e.map((m) => ({ ...m, assuntos: m.assuntos.filter((a: Linha) => a.nome !== 'Atos') })),
    (e) => e.map((m) => ({ ...m, faixaBase: true })),
  ];
  for (const mudar of mudancas) {
    com(concluido(), (db) => {
      iniciarEspecifica(db);
      editar(db, mudar);
      assert.equal(voltar(db).aviso, undefined);
      const faixas = new Map(lerCadastro(db).edital.map((m) => [m.id, m.faixaBase ? 'base' : 'especifica']));
      assert.ok(pendentes(db).length > 0);
      for (const b of tudo(db)) {
        assert.equal(b.estado, 'pendente');
        assert.notEqual(b.assunto_id, null);
        assert.equal(b.faixa, faixas.get(b.materia_id));
      }
    });
  }
});

/** Duas matérias por faixa: uma só pode mudar, e a outra mantém a faixa cabendo. */
const QUATRO = [
  materia('P', 20, true, ['P1']),
  materia('Q', 20, true, ['Q1']),
  materia('X', 25, false, ['X1', 'X2']),
  materia('Y', 25, false, ['Y1', 'Y2']),
];

test('E03-REQ-16 / BUG-05: só a matéria do bloco troca de faixa: nenhum pendente na faixa errada', () =>
  com(concluido(QUATRO), (db) => {
    const { materia_id } = linha(db, iniciarEspecifica(db));
    editar(db, (e) => e.map((m) => (m.nome === 'X' ? { ...m, faixaBase: true } : m)));
    const edital = lerCadastro(db).edital;
    assert.equal(edital.find((m) => m.id === materia_id)!.nome, 'X');
    assert.equal(voltar(db).aviso, undefined);
    const faixas = new Map(edital.map((m) => [m.id, m.faixaBase ? 'base' : 'especifica']));
    assert.deepEqual(new Set(pendentes(db).map((b) => b.faixa)), new Set(['base', 'especifica']));
    for (const b of pendentes(db)) assert.equal(b.faixa, faixas.get(b.materia_id));
  }));

test('E03-REQ-16 / BUG-06: a faixa não cabe só no dia sem estudo: volta o mesmo bloco', () =>
  com(concluido(QUATRO, [60, 60, 60, 60, 60, 60, 0]), (db) => {
    const antes = linha(db, iniciarEspecifica(db));
    editar(db, peso('Y', 60));
    assert.equal(voltar(db).aviso, undefined);
    conferirVolta(db, antes);
  }));

test('E03-REQ-16 / BUG-07: a base não cabe mais em dia algum: ela sai e a específica fica', () =>
  com(concluido([materia('Base', 40, true, ['B']), materia('Específica', 30, false, ['E'])], Array(7).fill(20)), (db) => {
    assert.equal(iniciar(db).bloco.materia, 'Base');
    editar(db, peso('Base', 10));
    assert.equal(voltar(db).aviso, undefined);
    assert.ok(pendentes(db).length > 0);
    assert.ok(pendentes(db).every((b) => b.faixa === 'especifica' && b.dia !== null));
  }));

test('E03-REQ-16: a faixa do bloco não cabe mais em dia algum: ele sai e o ciclo seguinte é gerado', () =>
  com(concluido([materia('Base', 30, true, ['B']), materia('Específica', 40, false, ['E'])], Array(7).fill(20)), (db) => {
    iniciarEspecifica(db);
    editar(db, peso('Específica', 10));
    assert.equal(voltar(db).aviso, undefined);
    assert.ok(pendentes(db).length > 0);
    assert.ok(pendentes(db).every((b) => b.faixa === 'base' && b.dia !== null));
    const ciclos = () => (db.prepare('SELECT COUNT(*) AS n FROM ciclo').get() as { n: number }).n;
    assert.equal(ciclos(), 1);
    db.exec("UPDATE bloco_planejado SET estado = 'feito'");
    assert.equal(ler(db, em(7)).t, 'bloco');
    assert.equal(ciclos(), 2);
  }));

test('E03-REQ-16: prova antes do único dia em que a faixa cabe: volta sem dia, e ganha dia ao adiar', () => {
  // A específica (25 de 45) só cabe na sexta, daqui a dois dias; nos outros dias, só a base.
  const soSexta = [20, 20, 20, 20, 20, 60, 20];
  com(concluido([materia('Base', 30, true, ['B']), materia('Específica', 15, false, ['E'])], soSexta), (db) => {
    const antes = linha(db, iniciarEspecifica(db));
    assert.equal(antes.dia, dia(2));
    prova(db, dia(1));
    voltar(db);
    assert.equal(conferirVolta(db, antes).dia, null);
    prova(db, dia(60));
    assert.equal(conferirVolta(db, antes).dia, dia(2));
  });
});

test('E03-REQ-16: aba antiga não desfaz outro bloco, nem o mesmo id com outra hora', () =>
  com(concluido(), (db) => {
    const e = iniciar(db);
    const antes = tudo(db);
    for (const p of [{ ...pedidoDe(e), id: e.bloco.id + 1 }, { ...pedidoDe(e), iniciadoEm: '2026-12-22T10:00:00' }, { ...pedidoDe(e), iniciadoEm: null }]) {
      assert.deepEqual(desfazer(db, p, em()), { estado: e, aviso: 'andamentoMudou' });
    }
    assert.deepEqual(tudo(db), antes);
    // Já desfeito em outra aba, ou matéria excluída: só o estado atual, sem aviso.
    voltar(db);
    assert.deepEqual(desfazer(db, pedidoDe(e), em()), { estado: ler(db) });
    const f = iniciar(db);
    editar(db, (x) => x.slice(1));
    assert.deepEqual(desfazer(db, pedidoDe(f), em()), { estado: ler(db) });
    assert.equal(blocoDe(ler(db)).materia, 'Direito Administrativo');
  }));

test('mais de um em andamento por gravação direta: a tela mostra o de menor ordem', () =>
  com(concluido(), (db) => {
    db.exec("UPDATE bloco_planejado SET estado = 'em_andamento'");
    assert.equal(blocoDe(ler(db)).id, tudo(db)[0].id);
  }));

test('"Meu ciclo" segue só com os pendentes', () =>
  com(concluido(), (db) => {
    const { bloco } = iniciar(db);
    const c = transacao(db, () => {
      atualizarCiclo(db, lerCadastro(db), HOJE);
      return lerCiclo(db, lerCadastro(db), HOJE);
    });
    assert.ok(c.blocos.length > 0 && c.blocos.every((b) => b.id !== bloco.id));
  }));

test('falha ao gravar o desfazer não muda nada', () =>
  com(concluido(), (db) => {
    const e = iniciar(db);
    db.exec("CREATE TRIGGER quebra BEFORE UPDATE OF dia ON bloco_planejado BEGIN SELECT RAISE(ABORT, 'disco cheio'); END");
    const antes = tudo(db);
    assert.throws(() => desfazer(db, pedidoDe(e), em()), /disco cheio/);
    assert.deepEqual(tudo(db), antes);
  }));

test('rotas /api/proximo: estado, começar e desfazer; corpo sem a forma = 400; outro método = 405', async () => {
  const path = novo();
  const app = await start({ port: 0, dbPath: path, webDir: tmp });
  try {
    const url = `http://127.0.0.1:${app.port}/api/proximo`;
    const post = (rota: string, body: string) => fetch(`${url}/${rota}`, { method: 'POST', body });
    assert.deepEqual(await (await fetch(url)).json(), { estado: { t: 'faltamLimites' } });
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
    for (const rota of ['comecar', 'desfazer']) {
      assert.equal((await fetch(`${url}/${rota}`)).status, 405);
      for (const corpo of ['', '{', 'null', '[]', '{"id":"1","iniciadoEm":3,"materia":1}']) assert.equal((await post(rota, corpo)).status, 400, corpo);
    }
    const ok = await post('comecar', JSON.stringify({ materia: 'X', assunto: null, duracao: 20, leitura: 0 }));
    assert.deepEqual([ok.status, await ok.json()], [200, { estado: { t: 'faltamLimites' }, aviso: 'proximoMudou' }]);
    const nada = await post('desfazer', JSON.stringify({ id: 1, iniciadoEm: null }));
    assert.deepEqual([nada.status, await nada.json()], [200, { estado: { t: 'faltamLimites' } }]);
  } finally {
    await app.close();
  }
});
