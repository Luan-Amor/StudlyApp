// Uso do computador (história 7.2): lê no GNOME há quanto tempo ninguém usa teclado, mouse ou touchpad, em
// qualquer programa, e só isso. Lê apenas com um cronômetro contando ou pausado por inatividade; a regra dos 5
// e dos 30 minutos fica em shared/cronometro.ts.
import { execFile } from 'node:child_process';
import type { DatabaseSync } from 'node:sqlite';
import { proximaLeitura, type BlocoContado } from '../shared/cronometro.ts';
import { lerCadastro } from './cadastro.ts';
import { achar, aplicarFalhaDeUso, aplicarUso } from './cronometro.ts';
import { transacao } from './db/open.ts';
import { emAndamento } from './proximo.ts';

/** Há quantos milissegundos o computador está sem uso. Falha se ele não informa. Outra fonte entra no lugar desta função. */
export type LerSemUso = (abandonar: AbortSignal) => Promise<number>;

const MONITOR = 'org.gnome.Mutter.IdleMonitor';
const PEDIDO = ['call', '--session', '--dest', MONITOR, '--object-path', '/org/gnome/Mutter/IdleMonitor/Core', '--method', `${MONITOR}.GetIdletime`];

/** Pergunta ao GNOME, sem shell. Sem resposta em 2 s, o comando é encerrado. */
export const lerSemUso: LerSemUso = (abandonar) =>
  new Promise((ok, falha) => {
    execFile('gdbus', PEDIDO, { timeout: 2000, killSignal: 'SIGKILL', signal: abandonar }, (erro, saida) => {
      const lido = erro ? null : /^\(uint64 (\d+),\)\s*$/.exec(saida);
      if (lido) ok(Number(lido[1]));
      else falha(erro ?? new Error('resposta inesperada do gdbus'));
    });
  });

/** Tantas falhas seguidas, e o app diz que não há detecção. */
const FALHAS = 3;
/** O maior prazo que `setTimeout` aceita. */
const ESPERA_MAX = 2 ** 31 - 1;

export interface Uso {
  /** Começa a ler. Só depois de o servidor ter a porta: uma segunda cópia do app não pode mexer no banco. */
  comecar(): void;
  /** Lê se já está na hora, e resolve com o banco em dia. Com uma leitura em curso, espera por ela. */
  emDia(): Promise<void>;
  /** O usuário acionou um botão do cronômetro: é uso do computador. */
  clique(agora: Date): void;
  /** Quando é a próxima leitura; nulo se não há o que ler. */
  proxima(): Date | null;
  /** O cronômetro pode ter mudado: acerta a hora da próxima leitura. */
  rearmar(): void;
  semDeteccao(): boolean;
  /** Abandona a leitura em curso, sem gravar nada. Antes de fechar o banco. */
  encerrar(): void;
}

export function acompanharUso(db: DatabaseSync, relogio: () => Date, ler: LerSemUso = lerSemUso): Uso {
  const fim = new AbortController();
  let ligado = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let emCurso: Promise<void> | undefined;
  /** Hora da última leitura feita, com ou sem resposta. */
  let ultima: Date | null = null;
  /** Leituras seguidas que falharam. É do computador, e não do bloco: só uma certa a zera. */
  let falhas = 0;

  /** O bloco em andamento, se tem cronômetro. Sem assunto, a tela só pede para desfazer. */
  const contado = (): (BlocoContado & { id: number }) | null => {
    const e = emAndamento(db, lerCadastro(db))?.estado;
    if (!e?.cronometro || e.iniciadoEm === null || e.semAssunto) return null;
    return { id: e.bloco.id, iniciadoEm: e.iniciadoEm, duracao: e.bloco.duracao };
  };
  /** Relê o bloco na própria transação: ele pode ter mudado durante a leitura. */
  const noBloco = (fn: (b: BlocoContado & { id: number }) => void) =>
    transacao(db, () => {
      const b = contado();
      if (b) fn(b);
    });
  const aplicar = (em: Date, sinal: Date) => noBloco((b) => aplicarUso(db, b.id, b, em, sinal));
  const proxima = (): Date | null => {
    const b = contado();
    const a = b && achar(db, b.id, b.iniciadoEm);
    return a ? proximaLeitura(a.cronometro, b, a.sinalEm, ultima, relogio()) : null;
  };

  /** Uma leitura: a que falha é repetida uma vez, na hora, salvo se já não há detecção (D101). */
  const fazerLeitura = async () => {
    const anterior = ultima;
    ultima = relogio();
    for (let tentativas = falhas < FALHAS ? 2 : 1; tentativas > 0; tentativas--) {
      // Antes de perguntar: se o computador dormir no meio, o sinal não fica no futuro. A segunda tentativa tem a própria
      // hora: a primeira pode ter levado 2 s, ou o computador pode ter dormido nela.
      const em = relogio();
      let semUso: number | null;
      try {
        semUso = await ler(fim.signal);
      } catch {
        semUso = null;
      }
      // Quem esperava por esta leitura também para aqui, e não chega ao banco, que está sendo fechado.
      fim.signal.throwIfAborted();
      if (semUso !== null) {
        falhas = 0;
        aplicar(em, new Date(em.getTime() - semUso));
        return;
      }
    }
    falhas++;
    // A hora de agora, e não a da pergunta: se o computador dormiu no meio, quem espera por esta leitura já encontra a pausa.
    const falhouEm = relogio();
    noBloco((b) => aplicarFalhaDeUso(db, b.id, b, falhouEm, falhas >= FALHAS, anterior));
  };

  const emDia = async (): Promise<void> => {
    if (!emCurso) {
      const quando = proxima();
      if (!quando || quando > relogio()) return;
      emCurso = fazerLeitura().finally(() => {
        emCurso = undefined;
        rearmar();
      });
    }
    return emCurso;
  };

  const rearmar = () => {
    clearTimeout(timer);
    if (!ligado || fim.signal.aborted) return;
    const quando = proxima();
    if (!quando) return;
    const espera = Math.min(Math.max(quando.getTime() - relogio().getTime(), 0), ESPERA_MAX);
    // Se o prazo disparou antes da hora, ou a leitura já estava em curso, só rearma.
    timer = setTimeout(() => void emDia().then(rearmar, () => {}), espera);
  };

  return {
    comecar: () => {
      ligado = true;
      rearmar();
    },
    emDia,
    clique: (agora) => aplicar(agora, agora),
    proxima,
    rearmar,
    semDeteccao: () => falhas >= FALHAS,
    encerrar: () => {
      clearTimeout(timer);
      fim.abort();
    },
  };
}
