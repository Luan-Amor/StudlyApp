// Notification simulada, para os testes do lembrete e do cronômetro.
import type { BrowserContext, Page } from '@playwright/test';

export interface Simulada {
  titulo: string;
  body: string;
  tag: string;
  opcoes: string[];
  fechada: boolean;
  onclick: (() => void) | null;
}
declare global {
  interface Window {
    notificacoes: Simulada[];
    pedidos: number;
    responder(p: NotificationPermission): void;
    eventos: string[];
  }
}
/** Troca a Notification das páginas abertas a partir daqui. O pedido fica esperando `responder`. */
export const simular = (c: BrowserContext, permissao: NotificationPermission, lancar = false) =>
  c.addInitScript(
    ([permissao, lancar]) => {
      window.notificacoes = [];
      window.pedidos = 0;
      class Falsa implements Simulada {
        static permission = permissao;
        static requestPermission() {
          window.pedidos++;
          return new Promise<NotificationPermission>((ok) => {
            window.responder = (p) => {
              Falsa.permission = p;
              ok(p);
            };
          });
        }
        titulo: string;
        body: string;
        tag: string;
        opcoes: string[];
        fechada = false;
        onclick: (() => void) | null = null;
        constructor(titulo: string, o: NotificationOptions = {}) {
          if (lancar) throw new TypeError('Illegal constructor');
          this.titulo = titulo;
          this.body = o.body ?? '';
          this.tag = o.tag ?? '';
          this.opcoes = Object.keys(o).sort();
          window.notificacoes.push(this);
        }
        close() {
          this.fechada = true;
        }
      }
      Object.defineProperty(window, 'Notification', { value: Falsa, configurable: true, writable: true });
    },
    [permissao, lancar] as const,
  );
export const notificacoes = (p: Page) => p.evaluate(() => window.notificacoes.map(({ titulo, body, tag, fechada }) => ({ titulo, body, tag, fechada })));
