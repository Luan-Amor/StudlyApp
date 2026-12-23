import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openDb, resolveDbPath, schemaVersion } from './db/open.ts';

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

export function createHandler(db: DatabaseSync, webDir: string) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, schemaVersion: schemaVersion(db) });
        return;
      }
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
