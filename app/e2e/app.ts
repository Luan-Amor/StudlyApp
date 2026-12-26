// App de verdade com banco temporário, para os testes ponta a ponta.
import { test as base, expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { bancoNovo, subir, type Servidor } from './servidor.ts';
import type { Cenario } from './uso-simulado.ts';

export interface App {
  url: string;
  dbPath: string;
  /** Para e sobe o servidor no mesmo banco (como fechar e reabrir o app). */
  reiniciar(antes?: () => void): Promise<void>;
  /** Fecha o app e o abre de novo nesta hora: no intervalo, ninguém lê o uso do computador. */
  fecharAte(quando: Date): Promise<void>;
  /** Fecha o app com as páginas abertas: até `abrir`, os pedidos delas falham, e `irPara` só leva o relógio da página. */
  fechar(): Promise<void>;
  /** Abre de novo o app fechado por `fechar`, nesta hora e na mesma porta: as páginas abertas voltam a falar com ele. */
  abrir(quando: Date): Promise<void>;
  /** O computador fica sem uso de `de` até `ate`. Fora desses períodos, está em uso o tempo todo. Vale para os próximos `irPara`. */
  semUso(de: Date, ate: Date): void;
  /** O computador deixa de informar o uso, ou volta a informar. */
  semInformar(falha: boolean): void;
  /**
   * Leva os dois relógios para esta hora: primeiro o do servidor, porque os prazos da página fazem pedidos.
   * `passo` dispara todos os prazos do caminho, como a passagem real do tempo; sem ele, a página salta.
   * Só em teste com `horaInicial`.
   */
  irPara(p: Page, quando: Date, passo?: 'passo'): Promise<void>;
  ler(): Promise<any>;
  put(secao: string, corpo: unknown): Promise<void>;
  /** Preenche o cadastro inteiro pela API (para os testes que começam depois do onboarding). */
  semear(opts?: { concluir?: boolean }): Promise<void>;
}

export const test = base.extend<{ app: App; horaInicial: Date | null }>({
  /** Hora em que o servidor sobe, parada até `irPara`. Nula = a hora de verdade, com a entrada do `npm start`. */
  horaInicial: [null, { option: true }],
  app: async ({ horaInicial }, use) => {
    const banco = bancoNovo();
    let hora = horaInicial ?? undefined;
    const cenario: Cenario = { semUso: [], falha: false };
    let srv: Servidor = await subir(banco.dbPath, hora, cenario);
    let fechado = false;
    const abrirEm = async (porta?: number) => {
      srv = await subir(banco.dbPath, hora, cenario, porta);
      fechado = false;
    };
    const app: App = {
      get url() {
        return srv.url;
      },
      dbPath: banco.dbPath,
      async reiniciar(antes) {
        await srv.parar();
        antes?.();
        await abrirEm();
      },
      async fecharAte(quando) {
        await srv.parar();
        hora = quando;
        await abrirEm();
      },
      async fechar() {
        await srv.parar();
        fechado = true;
      },
      async abrir(quando) {
        hora = quando;
        await abrirEm(Number(new URL(srv.url).port));
      },
      semUso(de, ate) {
        cenario.semUso.push([de.getTime(), ate.getTime()]);
      },
      semInformar(falha) {
        cenario.falha = falha;
      },
      async irPara(p, quando, passo) {
        hora = quando;
        if (!fechado) await srv.acertar(quando, cenario);
        const falta = quando.getTime() - (await p.evaluate(() => Date.now()));
        if (falta < 0) await p.clock.setSystemTime(quando);
        else if (passo) await p.clock.runFor(falta);
        else await p.clock.fastForward(falta);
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
