import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const APP = resolve(import.meta.dirname, '..');

export interface Servidor {
  url: string;
  dbPath: string;
  parar(): Promise<void>;
}

async function portaLivre(): Promise<number> {
  return new Promise((ok, falha) => {
    const s = createServer();
    s.once('error', falha);
    s.listen(0, '127.0.0.1', () => {
      const p = (s.address() as { port: number }).port;
      s.close(() => ok(p));
    });
  });
}

/** Sobe `node server/index.ts` (o mesmo do `npm start`, telas já geradas) num banco dado. */
export async function subir(dbPath: string): Promise<Servidor> {
  const porta = await portaLivre();
  const filho: ChildProcess = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.ts'], {
    cwd: APP,
    env: { ...process.env, PORT: String(porta), STUDLY_DB: dbPath },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let saida = '';
  await new Promise<void>((ok, falha) => {
    const t = setTimeout(() => falha(new Error(`servidor não subiu: ${saida}`)), 15_000);
    const ver = (b: Buffer) => {
      saida += b.toString();
      if (saida.includes('rodando em')) {
        clearTimeout(t);
        ok();
      }
    };
    filho.stdout!.on('data', ver);
    filho.stderr!.on('data', ver);
    filho.once('exit', (c) => {
      clearTimeout(t);
      falha(new Error(`servidor saiu (${c}): ${saida}`));
    });
  });
  return {
    url: `http://127.0.0.1:${porta}`,
    dbPath,
    parar: () =>
      new Promise<void>((ok) => {
        if (filho.exitCode !== null) return ok();
        filho.once('exit', () => ok());
        filho.kill('SIGTERM');
      }),
  };
}

/** Pasta temporária com um banco novo. */
export function bancoNovo(): { dbPath: string; limpar(): void } {
  const dir = mkdtempSync(join(tmpdir(), 'studly-e2e-'));
  return { dbPath: join(dir, 'studly.db'), limpar: () => rmSync(dir, { recursive: true, force: true }) };
}
