import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { hojeLocal } from '../shared/cadastro.ts';
import { openDb, resolveDbPath, schemaVersion, transacao } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana, type Resultado } from './cadastro.ts';
import { atualizarCiclo, lerCiclo } from './ciclo.ts';
import { comecar, desfazer, proximoEmDia } from './proximo.ts';
import { lerCaderno } from './caderno.ts';
import { editalFechado, lerEntregas } from './entregas.ts';
import { corrigir, diasEstudados, registrar } from './registro.ts';

export const DEFAULT_PORT = 5317;
const HOST = '127.0.0.1';
const DEFAULT_WEB_DIR = resolve(import.meta.dirname, '..', 'dist', 'web');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export interface StartOptions {
  port?: number;
  dbPath?: string;
  webDir?: string;
}

export interface Running {
  server: Server;
  db: DatabaseSync;
  port: number;
  dbPath: string;
  close(): Promise<void>;
}

/** Erro de início com mensagem pronta para o usuário. */
export class StartError extends Error {}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': MIME['.json'], 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function serveStatic(webDir: string, urlPath: string, res: ServerResponse): Promise<void> {
  let rel: string;
  try {
    rel = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400).end();
    return;
  }
  const candidate = normalize(join(webDir, rel));
  const inside = candidate === webDir || candidate.startsWith(webDir + sep);
  let file = inside ? candidate : join(webDir, 'index.html');
  try {
    if (!(await stat(file)).isFile()) file = join(webDir, 'index.html');
  } catch {
    // Rota das telas (SPA): devolve a página principal.
    file = join(webDir, 'index.html');
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('As telas ainda não foram geradas. Rode "npm start" (ou "npm run build").');
  }
}

const MAX_CORPO = 2 * 1024 * 1024;

/** Lê o corpo JSON; undefined se vier malformado ou grande demais. */
async function lerJson(req: IncomingMessage): Promise<{ ok: true; valor: unknown } | { ok: false }> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const p of req) {
    total += (p as Buffer).length;
    if (total > MAX_CORPO) return { ok: false };
    partes.push(p as Buffer);
  }
  const texto = Buffer.concat(partes).toString('utf8');
  if (texto.trim() === '') return { ok: true, valor: {} };
  try {
    return { ok: true, valor: JSON.parse(texto) };
  } catch {
    return { ok: false };
  }
}

function responder(res: ServerResponse, r: Resultado): void {
  if (r.ok) sendJson(res, 200, r.cadastro);
  else sendJson(res, r.status, { erros: r.erros });
}

const SECOES = {
  '/api/cadastro/edital': salvarEdital,
  '/api/cadastro/prova': salvarProva,
  '/api/cadastro/semana': salvarSemana,
} as const;

/** Rotas /api/cadastro*; false se a rota não for do cadastro. */
async function rotaCadastro(db: DatabaseSync, req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
  if (path === '/api/cadastro') {
    if (req.method !== 'GET') return metodo(res);
    sendJson(res, 200, lerCadastro(db));
    return true;
  }
  if (path === '/api/cadastro/concluir') {
    if (req.method !== 'POST') return metodo(res);
    await lerJson(req);
    responder(res, concluir(db));
    return true;
  }
  if (Object.hasOwn(SECOES, path)) {
    if (req.method !== 'PUT') return metodo(res);
    const corpo = await lerJson(req);
    if (!corpo.ok) {
      sendJson(res, 400, { erros: ['corpo JSON inválido'] });
      return true;
    }
    responder(res, SECOES[path as keyof typeof SECOES](db, corpo.valor));
    return true;
  }
  return false;
}

/** O ciclo depois de replanejar o atraso e, se for o caso, gerar o seguinte. */
function cicloEmDia(db: DatabaseSync) {
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal();
    atualizarCiclo(db, c, hoje);
    return lerCiclo(db, c, hoje);
  });
}

const ACOES = {
  '/api/proximo/comecar': comecar,
  '/api/proximo/desfazer': desfazer,
  '/api/proximo/registrar': registrar,
  '/api/proximo/corrigir': corrigir,
} as const;

/** Rotas /api/proximo*, que devolvem o estado da tela inicial ou, em Registrar, o motivo de cada campo recusado; false se a rota for outra. */
async function rotaProximo(db: DatabaseSync, req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
  if (path === '/api/proximo') {
    if (req.method !== 'GET') return metodo(res);
    sendJson(res, 200, proximoEmDia(db, new Date()));
    return true;
  }
  if (Object.hasOwn(ACOES, path)) {
    if (req.method !== 'POST') return metodo(res);
    const corpo = await lerJson(req);
    const r = corpo.ok ? ACOES[path as keyof typeof ACOES](db, corpo.valor, new Date()) : null;
    if (r) sendJson(res, 'erros' in r ? 422 : 200, r);
    else sendJson(res, 400, { erros: ['corpo inválido'] });
    return true;
  }
  return false;
}

function metodo(res: ServerResponse): true {
  sendJson(res, 405, { error: 'método não permitido' });
  return true;
}

export function createHandler(db: DatabaseSync, webDir: string) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, schemaVersion: schemaVersion(db) });
        return;
      }
      if (url.pathname === '/api/ciclo') {
        if (req.method !== 'GET') metodo(res);
        else sendJson(res, 200, cicloEmDia(db));
        return;
      }
      if (url.pathname === '/api/edital-fechado') {
        if (req.method !== 'GET') metodo(res);
        else sendJson(res, 200, editalFechado(db));
        return;
      }
      if (url.pathname === '/api/entregas') {
        const entregas = lerEntregas(db, url.searchParams.get('semana'), hojeLocal());
        if (req.method !== 'GET') metodo(res);
        else if (entregas) sendJson(res, 200, entregas);
        else sendJson(res, 400, { erros: ['semana inválida: use ?semana=AAAA-MM-DD'] });
        return;
      }
      if (url.pathname === '/api/caderno') {
        if (req.method !== 'GET') metodo(res);
        else sendJson(res, 200, lerCaderno(db, hojeLocal()));
        return;
      }
      if (url.pathname === '/api/dias-estudados') {
        const dias = diasEstudados(db, url.searchParams.get('de'), url.searchParams.get('ate'));
        if (req.method !== 'GET') metodo(res);
        else if (dias) sendJson(res, 200, dias);
        else sendJson(res, 400, { erros: ['janela inválida: use ?de=AAAA-MM-DD&ate=AAAA-MM-DD'] });
        return;
      }
      if (await rotaProximo(db, req, res, url.pathname)) return;
      if (await rotaCadastro(db, req, res, url.pathname)) return;
      sendJson(res, 404, { error: 'não encontrado' });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }
    await serveStatic(webDir, url.pathname, res);
  };
}

/** Abre o banco e sobe o servidor só em 127.0.0.1. */
export async function start(opts: StartOptions = {}): Promise<Running> {
  const port = opts.port ?? DEFAULT_PORT;
  const dbPath = opts.dbPath ?? resolveDbPath();
  const webDir = resolve(opts.webDir ?? DEFAULT_WEB_DIR);
  const db = openDb(dbPath);
  const handler = createHandler(db, webDir);
  const server = createServer((req, res) => {
    handler(req, res).catch(() => {
      if (!res.headersSent) sendJson(res, 500, { error: 'erro interno' });
      else res.end();
    });
  });

  await new Promise<void>((ok, fail) => {
    const onError = (err: NodeJS.ErrnoException) => {
      db.close();
      if (err.code === 'EADDRINUSE') {
        fail(new StartError(`Porta ${port} ocupada; rode com PORT=<outra>`));
      } else {
        fail(err);
      }
    };
    server.once('error', onError);
    server.listen(port, HOST, () => {
      server.off('error', onError);
      ok();
    });
  });

  const actualPort = (server.address() as { port: number }).port;
  let closing: Promise<void> | undefined;
  return {
    server,
    db,
    port: actualPort,
    dbPath,
    close: () =>
      (closing ??= new Promise<void>((ok) => {
        server.closeAllConnections();
        server.close(() => {
          db.close();
          ok();
        });
      })),
  };
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined || raw === '') return DEFAULT_PORT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    throw new StartError(`PORT inválida: "${raw}". Use um número de 1 a 65535.`);
  }
  return n;
}

if (import.meta.main) {
  try {
    const running = await start({ port: parsePort(process.env.PORT) });
    console.log(`Studly rodando em http://localhost:${running.port}`);
    console.log(`Dados em ${running.dbPath}`);
    console.log('Para parar: Ctrl+C');
    const stop = () => {
      running.close().then(() => process.exit(0));
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
