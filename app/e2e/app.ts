// App de verdade com banco temporário, para os testes ponta a ponta.
import { test as base, expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { bancoNovo, subir, type Servidor } from './servidor.ts';

export interface App {
  url: string;
  dbPath: string;
  /** Para e sobe o servidor no mesmo banco (como fechar e reabrir o app). */
  reiniciar(antes?: () => void): Promise<void>;
  ler(): Promise<any>;
  put(secao: string, corpo: unknown): Promise<void>;
  /** Preenche o cadastro inteiro pela API (para os testes que começam depois do onboarding). */
  semear(opts?: { concluir?: boolean }): Promise<void>;
}

export const test = base.extend<{ app: App }>({
  app: async ({}, use) => {
    const banco = bancoNovo();
    let srv: Servidor = await subir(banco.dbPath);
    const app: App = {
      get url() {
        return srv.url;
      },
      dbPath: banco.dbPath,
      async reiniciar(antes) {
        await srv.parar();
        antes?.();
        srv = await subir(banco.dbPath);
      },
      ler: async () => (await fetch(`${srv.url}/api/cadastro`)).json(),
      async put(secao, corpo) {
        const r = await fetch(`${srv.url}/api/cadastro/${secao}`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(corpo),
        });
        expect(r.status).toBe(200);
      },
      async semear(opts = {}) {
        await app.put('edital', {
          modo: 'aba',
          edital: [
            {
              nome: 'Língua Portuguesa',
              peso: 20,
              faixaBase: true,
              assuntos: [{ nome: 'Sintaxe', topicos: [{ nome: 'Concordância' }, { nome: 'Regência' }] }],
            },
            { nome: 'Direito Administrativo', peso: 25, faixaBase: false, assuntos: [{ nome: 'Atos', topicos: [{ nome: 'Atributos' }] }] },
          ],
        });
        await app.put('prova', { modo: 'aba', data: dia(90) });
        await app.put('semana', {
          modo: 'aba',
          semana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 })),
          limites: Array(7).fill(60),
        });
        if (opts.concluir) {
          const r = await fetch(`${srv.url}/api/cadastro/concluir`, { method: 'POST' });
          expect(r.status).toBe(200);
        }
      },
    };
    await use(app);
    await srv.parar();
    banco.limpar();
  },
});

/** Data local daqui a n dias, 'AAAA-MM-DD'. */
export function dia(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const br = (iso: string) => iso.split('-').reverse().join('/');

/** Mexe no banco com o app fechado (o passar dos dias e o bloco feito ainda não têm tela). */
export const noBanco = (app: App, sql: string) =>
  app.reiniciar(() => {
    const db = new DatabaseSync(app.dbPath);
    db.exec(sql);
    db.close();
  });

/** Lê o banco com o app aberto. */
export function consultar(app: App, sql: string): any[] {
  const db = new DatabaseSync(app.dbPath, { readOnly: true });
  try {
    return db.prepare(sql).all().map((r) => ({ ...r }));
  } finally {
    db.close();
  }
}

/** Escreve o mesmo limite nos sete dias (Semana-tipo ou "Meu ciclo"). */
export async function preencherLimites(p: Page, valor: string): Promise<void> {
  for (const d of [1, 2, 3, 4, 5, 6, 0]) await p.locator(`#limite-${d}`).fill(valor);
}
