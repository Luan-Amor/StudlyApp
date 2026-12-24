import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start, type Running } from './index.ts';
import { hojeLocal, JA_CONCLUIDO, LIMITE_ALTO, LIMITE_NEGATIVO, LIMITE_TEXTO, SEMANA_CURTA, SEMANA_SEM_ESTUDO, type Cadastro, type Materia } from '../shared/cadastro.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-cadastro-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const webDir = join(tmp, 'web');
mkdirSync(webDir);
writeFileSync(join(webDir, 'index.html'), '<!doctype html><title>Studly</title>');

let n = 0;
async function app(dbPath = join(tmp, `db${++n}.db`)): Promise<Running & { api: Api }> {
  const r = await start({ port: 0, dbPath, webDir });
  return Object.assign(r, { api: api(`http://127.0.0.1:${r.port}`) });
}

type Resp = { status: number; body: any };
type Api = ReturnType<typeof api>;
function api(base: string) {
  const call = async (method: string, path: string, body?: unknown): Promise<Resp> => {
    const r = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: await r.json() };
  };
  return {
    get: () => call('GET', '/api/cadastro'),
    edital: (edital: unknown, modo = 'rascunho') => call('PUT', '/api/cadastro/edital', { modo, edital }),
    prova: (data: string | null, modo = 'rascunho') => call('PUT', '/api/cadastro/prova', { modo, data }),
    semana: (semana: unknown, modo = 'rascunho', limites?: unknown) =>
      call('PUT', '/api/cadastro/semana', { modo, semana, limites }),
    concluir: () => call('POST', '/api/cadastro/concluir'),
    raw: call,
  };
}

const dia = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return hojeLocal(d);
};

const EDITAL: Materia[] = [
  {
    nome: 'Língua Portuguesa',
    peso: 20,
    faixaBase: true,
    assuntos: [
      { nome: 'Interpretação', topicos: [{ nome: 'Textos' }] },
      { nome: 'Sintaxe', topicos: [{ nome: 'Concordância' }, { nome: 'Regência' }] },
    ],
  },
  { nome: 'Raciocínio Lógico', peso: 10, faixaBase: true, assuntos: [{ nome: 'Lógica', topicos: [{ nome: 'Conectivos' }] }] },
];
const SONO_TODOS = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const LIMITES = [0, 60, 90, 60, 60, 60, 240];
const SEM_LIMITES = Array(7).fill(null);

test('banco novo: cadastro vazio e não concluído', async () => {
  const a = await app();
  try {
    const r = await a.api.get();
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { concluido: false, edital: [], prova: null, semana: [], limites: SEM_LIMITES });
  } finally {
    await a.close();
  }
});

test('rascunho aceita peso nulo e matéria sem tópico; recusa peso 0 sem gravar nada', async () => {
  const a = await app();
  try {
    const ok = await a.api.edital([{ nome: 'Direito', peso: null, faixaBase: false, assuntos: [] }]);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.edital[0].peso, null);
    assert.ok(Number.isInteger(ok.body.edital[0].id));

    const zero = await a.api.edital([{ id: ok.body.edital[0].id, nome: 'Direito', peso: 0, faixaBase: false, assuntos: [] }]);
    assert.equal(zero.status, 422);
    assert.deepEqual(zero.body.erros, ['Direito: O peso precisa ser maior que zero.']);
    const neg = await a.api.edital([{ nome: 'X', peso: -1, faixaBase: false, assuntos: [] }]);
    assert.equal(neg.status, 422);
    assert.equal((await a.api.get()).body.edital[0].peso, null);
  } finally {
    await a.close();
  }
});

test('aba recusa matéria sem tópico e não grava nada da aba', async () => {
  const a = await app();
  try {
    await a.api.edital(EDITAL, 'aba');
    const antes = (await a.api.get()).body as Cadastro;
    const novo = [...antes.edital.map((m) => ({ ...m, peso: 30 })), { nome: 'Informática', peso: 5, faixaBase: false, assuntos: [] }];
    const r = await a.api.edital(novo, 'aba');
    assert.equal(r.status, 422);
    assert.deepEqual(r.body.erros, ['Informática: falta pelo menos um tópico.']);
    assert.deepEqual((await a.api.get()).body, antes);
    // Peso nulo também é recusado na aba.
    const semPeso = await a.api.edital([{ ...antes.edital[0], peso: null }], 'aba');
    assert.equal(semPeso.status, 422);
    assert.deepEqual(semPeso.body.erros, ['Língua Portuguesa: falta o peso.']);
  } finally {
    await a.close();
  }
});

test('ids de matéria, assunto e tópico se mantêm ao renomear e incluir; faixa base gravada', async () => {
  const a = await app();
  try {
    const c1 = (await a.api.edital(EDITAL)).body as Cadastro;
    const port = c1.edital[0];
    port.nome = 'Português';
    port.assuntos[1].topicos[0].nome = 'Concordância verbal';
    port.assuntos[1].topicos.push({ nome: 'Crase' });
    const c2 = (await a.api.edital(c1.edital)).body as Cadastro;
    assert.equal(c2.edital[0].id, c1.edital[0].id);
    assert.equal(c2.edital[0].nome, 'Português');
    assert.equal(c2.edital[0].assuntos[1].id, c1.edital[0].assuntos[1].id);
    assert.equal(c2.edital[0].assuntos[1].topicos[0].id, c1.edital[0].assuntos[1].topicos[0].id);
    assert.deepEqual(c2.edital[0].assuntos[1].topicos.map((t) => t.nome), ['Concordância verbal', 'Regência', 'Crase']);
    assert.deepEqual(
      a.db.prepare('SELECT nome FROM materia WHERE faixa_base = 1 ORDER BY ordem').all().map((r: any) => r.nome),
      ['Português', 'Raciocínio Lógico'],
    );
  } finally {
    await a.close();
  }
});

test('excluir assunto leva os tópicos; desfazer recria com os mesmos ids', async () => {
  const a = await app();
  try {
    const c1 = (await a.api.edital(EDITAL)).body as Cadastro;
    const sintaxe = c1.edital[0].assuntos[1];
    const sem = structuredClone(c1.edital);
    sem[0].assuntos.splice(1, 1);
    // Um item novo depois da exclusão não pode tomar o id do que vai voltar.
    sem[1].assuntos.push({ nome: 'Novo', topicos: [{ nome: 'T' }] });
    const c2 = (await a.api.edital(sem)).body as Cadastro;
    assert.equal(c2.edital[0].assuntos.length, 1);
    const topicos = a.db.prepare('SELECT COUNT(*) AS n FROM topico WHERE assunto_id = ?').get(sintaxe.id!) as { n: number };
    assert.equal(topicos.n, 0);

    const volta = structuredClone(c1.edital);
    volta[1].assuntos.push(c2.edital[1].assuntos[1]);
    const c3 = (await a.api.edital(volta)).body as Cadastro;
    assert.deepEqual(c3.edital[0].assuntos[1], sintaxe);
    assert.deepEqual(c3.edital[1].assuntos[1], c2.edital[1].assuntos[1]);
  } finally {
    await a.close();
  }
});

test('data: hoje aceita, ontem recusada com o motivo; a última válida continua', async () => {
  const a = await app();
  try {
    assert.equal((await a.api.prova(dia(0))).status, 200);
    const r = await a.api.prova(dia(-1));
    assert.equal(r.status, 422);
    assert.match(r.body.erros[0], /^Essa data já passou \(\d{2}\/\d{2}\/\d{4}\)\. Informe a data de hoje ou uma data futura\.$/);
    assert.equal((await a.api.get()).body.prova, dia(0));
    assert.equal((await a.api.prova(null, 'aba')).status, 422);
    assert.equal((await a.api.prova('2027-02-30')).status, 422);
  } finally {
    await a.close();
  }
});

test('semana: sobreposição recusada (inclusive na madrugada) sem gravar nada; encostar passa', async () => {
  const a = await app();
  try {
    const trabalho = { tipo: 'trabalho', dia: 1, inicio: 480, fim: 1020 };
    const r = await a.api.semana([trabalho, { tipo: 'curso', dia: 1, inicio: 960, fim: 1140 }]);
    assert.equal(r.status, 422);
    assert.deepEqual(r.body.erros, ['Curso de segunda, 16:00–19:00 bate com Trabalho de segunda, 08:00–17:00.']);
    assert.deepEqual((await a.api.get()).body.semana, []);

    const madrugada = await a.api.semana([
      { tipo: 'sono', dia: 0, inicio: 1380, fim: 420 },
      { tipo: 'trabalho', dia: 1, inicio: 360, fim: 900 },
    ]);
    assert.equal(madrugada.status, 422);

    const encosta = await a.api.semana([trabalho, { tipo: 'curso', dia: 1, inicio: 1020, fim: 1140 }]);
    assert.equal(encosta.status, 200);
    assert.equal(encosta.body.semana.length, 2);

    const igual = await a.api.semana([{ tipo: 'sono', dia: 1, inicio: 600, fim: 600 }]);
    assert.equal(igual.status, 422);
    assert.deepEqual(igual.body.erros, ['O início e o fim são iguais. Mude um dos dois.']);

    // Aba exige sono nos sete dias; sono de sexta 23–07 cobre o sábado.
    const semSono = await a.api.semana(SONO_TODOS.filter((f) => f.dia >= 1 && f.dia <= 5), 'aba', LIMITES);
    assert.equal(semSono.status, 422);
    assert.deepEqual(semSono.body.erros, ['Falta o sono em: domingo.']);
    assert.equal(encosta.body.semana.length, (await a.api.get()).body.semana.length);
  } finally {
    await a.close();
  }
});

test('concluir incompleto = 422 com as faltas; completo grava e o GET devolve concluído', async () => {
  const a = await app();
  try {
    await a.api.edital([...EDITAL, { nome: 'Direito', peso: null, faixaBase: false, assuntos: [] }]);
    const r = await a.api.concluir();
    assert.equal(r.status, 422);
    assert.deepEqual(r.body.erros, [
      'Direito: falta o peso.',
      'Direito: falta pelo menos um tópico.',
      'Data da prova: falta informar.',
      'Falta o sono dos sete dias.',
      'Falta o limite de estudo dos sete dias.',
    ]);
    assert.equal((await a.api.get()).body.concluido, false);

    await a.api.edital(EDITAL);
    await a.api.prova(dia(30));
    await a.api.semana(SONO_TODOS, 'rascunho', LIMITES);
    const ok = await a.api.concluir();
    assert.equal(ok.status, 200);
    assert.equal(ok.body.concluido, true);
    assert.equal((await a.api.get()).body.concluido, true);
    const { concluido_em } = a.db.prepare('SELECT concluido_em FROM cadastro').get() as { concluido_em: string };
    assert.match(concluido_em, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  } finally {
    await a.close();
  }
});

test('dados sobrevivem a fechar e reabrir o banco', async () => {
  const dbPath = join(tmp, 'persiste.db');
  const a = await app(dbPath);
  let antes: Cadastro;
  try {
    await a.api.edital(EDITAL);
    await a.api.prova(dia(10));
    await a.api.semana(SONO_TODOS, 'rascunho', LIMITES);
    antes = (await a.api.get()).body;
  } finally {
    await a.close();
  }
  const b = await app(dbPath);
  try {
    assert.deepEqual((await b.api.get()).body, antes);
  } finally {
    await b.close();
  }
});

test('entrada malformada = 400; método errado = 405', async () => {
  const a = await app();
  try {
    assert.equal((await a.api.raw('PUT', '/api/cadastro/edital', { modo: 'x', edital: [] })).status, 400);
    assert.equal((await a.api.raw('PUT', '/api/cadastro/edital', { modo: 'aba', edital: 'x' })).status, 400);
    assert.equal((await a.api.raw('PUT', '/api/cadastro/semana', { modo: 'aba', semana: [{ tipo: 'lazer' }] })).status, 400);
    assert.equal((await a.api.raw('POST', '/api/cadastro/edital', {})).status, 405);
    const r = await fetch(`http://127.0.0.1:${a.port}/api/cadastro/prova`, { method: 'PUT', body: '{' });
    assert.equal(r.status, 400);
  } finally {
    await a.close();
  }
});

/** Edital, prova, semana e limites gravados, concluídos, com um registro de questões. */
async function concluido() {
  const a = await app();
  await a.api.edital(EDITAL);
  await a.api.prova(dia(30));
  await a.api.semana(SONO_TODOS, 'rascunho', LIMITES);
  assert.equal((await a.api.concluir()).status, 200);
  a.db.exec(`INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
             SELECT id, 'questoes', 'ativo', '${dia(0)}T08:00:00', 30, 10, 7 FROM assunto WHERE nome = 'Sintaxe'`);
  return a;
}

test('E05-REQ-21: com o cadastro concluído, o rascunho das três seções é recusado só com esse motivo, e nada muda', async () => {
  assert.equal(JA_CONCLUIDO, 'O cadastro foi concluído enquanto esta tela estava aberta.');
  const a = await concluido();
  try {
    const { edital } = (await a.api.get()).body as Cadastro;
    const foto = () =>
      ['cadastro', 'materia', 'assunto', 'topico', 'prova', 'faixa_horario', 'limite_dia', 'bloco_planejado', 'registro_bloco'].map((t) =>
        a.db.prepare(`SELECT * FROM ${t}`).all(),
      );
    const antes = foto();
    assert.ok(antes.every((l) => l.length > 0));
    const mudancas = () => (a.db.prepare('SELECT total_changes() AS n').get() as { n: number }).n;
    const n = mudancas();
    const trabalho = { tipo: 'trabalho', dia: 1, inicio: 480, fim: 1020 };
    const casos: [string, () => Promise<Resp>][] = [
      ['edital igual', () => a.api.edital(edital)],
      ['edital sem pesos', () => a.api.edital(edital.map((m) => ({ ...m, peso: null })))],
      ['edital vazio', () => a.api.edital([])],
      ['prova vazia', () => a.api.prova(null)],
      ['outra data', () => a.api.prova(dia(60))],
      ['semana e limites vazios', () => a.api.semana([], 'rascunho', SEM_LIMITES)],
      ['semana sem limites no corpo', () => a.api.semana([])],
      // Com outros erros de conteúdo, o motivo continua um só.
      ['matéria sem nome e peso negativo', () => a.api.edital([{ nome: ' ', peso: -1, faixaBase: false, assuntos: [] }])],
      ['prova passada', () => a.api.prova(dia(-1))],
      ['faixas sobrepostas', () => a.api.semana([trabalho, { ...trabalho, tipo: 'curso' }], 'rascunho', LIMITES)],
      ['limite negativo', () => a.api.semana(SONO_TODOS, 'rascunho', LIMITES.map(() => -1))],
    ];
    for (const [nome, pedir] of casos) {
      assert.deepEqual(await pedir(), { status: 422, body: { erros: [JA_CONCLUIDO] } }, nome);
      assert.deepEqual(foto(), antes, nome);
      assert.equal(mudancas(), n, nome);
    }
  } finally {
    await a.close();
  }
});

test('com o cadastro concluído, o rascunho malformado continua 400', async () => {
  const a = await concluido();
  try {
    const { edital } = (await a.api.get()).body as Cadastro;
    const casos: [string, () => Promise<Resp>][] = [
      ['edital não é lista', () => a.api.edital('x')],
      ['id repetido', () => a.api.edital([edital[0], edital[0]])],
      ['semana não é lista', () => a.api.semana('x')],
      ['limites com uma posição', () => a.api.semana(SONO_TODOS, 'rascunho', [60])],
      ['data não é texto', () => a.api.raw('PUT', '/api/cadastro/prova', { modo: 'rascunho', data: 5 })],
    ];
    for (const [nome, pedir] of casos) assert.equal((await pedir()).status, 400, nome);
  } finally {
    await a.close();
  }
});

test('id liberado por exclusão não vai para item novo: Desfazer devolve o antigo sem colidir', async () => {
  const a = await app();
  try {
    const c1 = (await a.api.edital(EDITAL)).body as Cadastro;
    const maxAssunto = Math.max(...c1.edital.flatMap((m) => m.assuntos.map((x) => x.id!)));

    // 1. Exclui o assunto de maior id e salva.
    const semMaior = structuredClone(c1.edital).map((m) => ({ ...m, assuntos: m.assuntos.filter((x) => x.id !== maxAssunto) }));
    const removido = c1.edital.flatMap((m) => m.assuntos).find((x) => x.id === maxAssunto)!;
    const c2 = (await a.api.edital(semMaior)).body as Cadastro;

    // 2. Inclui um assunto novo e salva: não pode reaproveitar o id liberado.
    c2.edital[0].assuntos.push({ nome: 'Novo', topicos: [{ nome: 'T novo' }] });
    const c3 = (await a.api.edital(c2.edital)).body as Cadastro;
    const novo = c3.edital[0].assuntos.find((x) => x.nome === 'Novo')!;
    assert.notEqual(novo.id, removido.id);
    const topicosRemovidos = removido.topicos.map((t) => t.id);
    assert.ok(!topicosRemovidos.includes(novo.topicos[0].id));

    // 3. Desfazer: devolve o assunto com o id antigo.
    const dono = c1.edital.findIndex((m) => m.assuntos.some((x) => x.id === maxAssunto));
    const volta = structuredClone(c3.edital);
    volta[dono].assuntos.push(removido);
    const r = await a.api.edital(volta);
    assert.equal(r.status, 200);
    const assuntos = (r.body as Cadastro).edital.flatMap((m) => m.assuntos);
    assert.deepEqual(assuntos.find((x) => x.id === removido.id), removido);
    assert.deepEqual(assuntos.find((x) => x.id === novo.id), novo);
    assert.equal(new Set(assuntos.map((x) => x.id)).size, assuntos.length);
  } finally {
    await a.close();
  }
});

test('E02-REQ-01/02: limites recusados com o motivo da tela, sem gravar nada; semana sem estudo não conclui', async () => {
  const a = await app();
  try {
    await a.api.edital(EDITAL);
    await a.api.prova(dia(30));
    assert.deepEqual((await a.api.semana(SONO_TODOS, 'rascunho', LIMITES)).body.limites, LIMITES);
    const com = (terca: unknown) => LIMITES.map((l, d) => (d === 2 ? terca : l));
    for (const [v, motivo] of [[-1, LIMITE_NEGATIVO], ['abc', LIMITE_TEXTO], [1500, LIMITE_ALTO]] as const) {
      const r = await a.api.semana([], 'rascunho', com(v));
      assert.equal(r.status, 422);
      assert.deepEqual(r.body.erros, [`Limite de terça: ${motivo}`]);
    }
    assert.equal((await a.api.semana(SONO_TODOS, 'rascunho', [60])).status, 400);
    // Sem limites no corpo, ficam os salvos.
    assert.deepEqual((await a.api.semana(SONO_TODOS)).body.limites, LIMITES);

    for (const [limites, erro] of [
      [com(null), 'Falta o limite de estudo em: terça.'],
      [Array(7).fill(0), SEMANA_SEM_ESTUDO],
      [Array(7).fill(14), SEMANA_CURTA],
    ] as const) {
      const antes = (await a.api.get()).body;
      const aba = await a.api.semana(SONO_TODOS, 'aba', limites);
      assert.equal(aba.status, 422);
      assert.deepEqual(aba.body.erros, [erro]);
      assert.deepEqual((await a.api.get()).body, antes);
      await a.api.semana(SONO_TODOS, 'rascunho', limites);
      const r = await a.api.concluir();
      assert.equal(r.status, 422);
      assert.deepEqual(r.body.erros, [erro]);
      assert.equal((await a.api.get()).body.concluido, false);
    }
  } finally {
    await a.close();
  }
});
