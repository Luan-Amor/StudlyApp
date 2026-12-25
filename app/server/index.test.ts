import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { start, StartError } from './index.ts';
import { openDb, resolveDbPath, SCHEMA_VERSION } from './db/open.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const webDir = join(tmp, 'web');
mkdirSync(webDir);
writeFileSync(join(webDir, 'index.html'), '<!doctype html><title>Studly</title><div id="root"></div>');

const EXPECTED_TABLES = [
  'assunto',
  'bloco_planejado',
  'cadastro',
  'caderno', 'caderno_erro', 'ciclo', 'cronometro',
  'faixa_horario',
  'limite_dia',
  'materia',
  'pausa',
  'prova',
  'registro_bloco',
  'topico',
];

function tables(db: DatabaseSync): string[] {
  return (
    db
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all() as { name: string }[]
  ).map((r) => r.name);
}

test('sobe, serve a página sem login e responde a API', async () => {
  const dbPath = join(tmp, 'a', 'studly.db');
  const app = await start({ port: 0, dbPath, webDir });
  try {
    const base = `http://127.0.0.1:${app.port}`;

    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await page.text(), /Studly/);

    // Rota das telas cai na página principal (SPA).
    const deep = await fetch(`${base}/cadastro/edital`);
    assert.equal(deep.status, 200);
    assert.match(await deep.text(), /Studly/);

    // Não escapa da pasta das telas.
    const escape = await fetch(`${base}/..%2f..%2fetc%2fpasswd`);
    assert.doesNotMatch(await escape.text(), /root:/);

    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, schemaVersion: SCHEMA_VERSION });

    const missing = await fetch(`${base}/api/nada`);
    assert.equal(missing.status, 404);
  } finally {
    await app.close();
  }
});

test('primeira abertura cria o arquivo com o esquema completo e cadastro não concluído', () => {
  const dbPath = join(tmp, 'novo', 'sub', 'studly.db');
  assert.equal(existsSync(dbPath), false);
  openDb(dbPath).close();
  assert.equal(existsSync(dbPath), true);

  const db = new DatabaseSync(dbPath);
  try {
    assert.deepEqual(tables(db), EXPECTED_TABLES);
    assert.equal((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.deepEqual({ ...db.prepare('SELECT id, concluido_em FROM cadastro').get() }, { id: 1, concluido_em: null });
  } finally {
    db.close();
  }
});

test('reabrir mantém os dados no mesmo arquivo', () => {
  const dbPath = join(tmp, 'reabre.db');
  const first = openDb(dbPath);
  first.prepare("INSERT INTO materia (nome, peso, faixa_base, ordem) VALUES ('Português', 2, 1, 1)").run();
  first.close();

  const again = openDb(dbPath);
  try {
    assert.deepEqual(
      (again.prepare('SELECT nome FROM materia').all() as { nome: string }[]).map((r) => r.nome),
      ['Português'],
    );
    assert.equal((again.prepare('SELECT COUNT(*) AS n FROM cadastro').get() as { n: number }).n, 1);
  } finally {
    again.close();
  }
});

test('modelo aceita faixa que termina no dia seguinte e recusa valores fora do domínio', () => {
  const db = openDb(join(tmp, 'modelo.db'));
  try {
    // Sono de sexta 23:00 às 07:00 de sábado: pertence à sexta (5).
    db.prepare("INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min) VALUES ('sono', 5, 1380, 420)").run();
    assert.throws(() =>
      db.prepare("INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min) VALUES ('sono', 7, 0, 60)").run(),
    );
    assert.throws(() =>
      db.prepare("INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min) VALUES ('lazer', 1, 0, 60)").run(),
    );
    // Início igual ao fim é recusado.
    assert.throws(() =>
      db.prepare("INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min) VALUES ('sono', 1, 600, 600)").run(),
    );

    const m = db.prepare("INSERT INTO materia (nome, peso, ordem) VALUES ('Direito', 3, 1)").run();
    const a = db.prepare('INSERT INTO assunto (materia_id, nome, ordem) VALUES (?, ?, 1)').run(m.lastInsertRowid, 'Atos');
    // Leitura é tempo passivo; marcar como ativo é recusado (INV-10).
    assert.throws(() =>
      db
        .prepare(
          "INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos) VALUES (?, 'leitura', 'ativo', '2026-12-23T08:00:00', 30)",
        )
        .run(a.lastInsertRowid),
    );
    // Chutes não passam das certas.
    assert.throws(() =>
      db
        .prepare(
          "INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas, novas_chutes) VALUES (?, 'questoes', 'ativo', '2026-12-23T08:00:00', 30, 10, 5, 6)",
        )
        .run(a.lastInsertRowid),
    );
    // Um assunto só fica uma vez por vez no caderno de erros.
    const ins = db.prepare(
      "INSERT INTO caderno_erro (assunto_id, degrau, proxima_revisao, entrou_em) VALUES (?, 1, '2026-12-24', '2026-12-23')",
    );
    ins.run(a.lastInsertRowid);
    assert.throws(() => ins.run(a.lastInsertRowid));
  } finally {
    db.close();
  }
});

test('nenhuma tabela ou coluna prevê leitura automática do QConcursos (INV-12)', () => {
  const db = openDb(join(tmp, 'inv12.db'));
  try {
    const cols = tables(db).flatMap((t) =>
      (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => `${t}.${c.name}`),
    );
    for (const c of cols) assert.doesNotMatch(c, /qconcursos|raspa|scrap|import|sync/i);
  } finally {
    db.close();
  }
});

test('porta ocupada: erro com a porta na mensagem', async () => {
  const blocker = createServer();
  await new Promise<void>((ok) => blocker.listen(0, '127.0.0.1', () => ok()));
  const port = (blocker.address() as { port: number }).port;
  try {
    await assert.rejects(start({ port, dbPath: join(tmp, 'porta.db'), webDir }), (err: unknown) => {
      assert.ok(err instanceof StartError);
      assert.equal(err.message, `Porta ${port} ocupada; rode com PORT=<outra>`);
      return true;
    });
  } finally {
    await new Promise<void>((ok) => blocker.close(() => ok()));
  }
});

test('sem rede: só ouve no próprio computador e as telas não carregam nada de fora', async () => {
  const app = await start({ port: 0, dbPath: join(tmp, 'rede.db'), webDir });
  try {
    assert.equal((app.server.address() as { address: string }).address, '127.0.0.1');
  } finally {
    await app.close();
  }

  // Fontes das telas: nenhuma URL externa em src, href, url() ou import.
  const webSrc = join(import.meta.dirname, '..', 'web');
  const files = readdirSync(webSrc, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && /\.(html|tsx?|css)$/.test(d.name))
    .map((d) => join(d.parentPath, d.name));
  assert.ok(files.length > 0);
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.doesNotMatch(
      text,
      /(src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|from\s+["']https?:|@import\s+["']?(url\()?https?:/i,
      `URL externa em ${f}`,
    );
  }
});

test('local padrão do arquivo de dados', () => {
  assert.equal(resolveDbPath({ STUDLY_DB: '/x/y.db' }), '/x/y.db');
  assert.equal(resolveDbPath({ XDG_DATA_HOME: '/dados' }), '/dados/studlyapp/studly.db');
  assert.match(resolveDbPath({}), /\/\.local\/share\/studlyapp\/studly\.db$/);
});
