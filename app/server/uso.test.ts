// História 7.2: a leitura do uso do computador, as pausas por inatividade e a devolução, pelas rotas do app.
// O bloco tem 56 min e começa às 14:05:00 de 24 de dezembro de 2026. O teste manda na hora e no uso.
import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { UsoSimulado } from '../e2e/uso-simulado.ts';
import { agoraLocal } from '../shared/cadastro.ts';
import { minutosContados, situacao, textoContagem, textoHorarioCronometro, type Cronometro } from '../shared/cronometro.ts';
import { start, type Running } from './index.ts';
import { acompanharUso, lerSemUso } from './uso.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-uso-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const em = (h: number, min: number, s = 0, d = 0) => new Date(2026, 11, 24 + d, h, min, s);
const INICIO = '2026-12-24T14:05:00';
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const EDITAL = [{ nome: 'Raciocínio Lógico', peso: 20, faixaBase: true, assuntos: [{ nome: 'Porcentagem', topicos: [{ nome: 'T' }] }] }];

class Cena {
  sim = new UsoSimulado(em(14, 5).getTime());
  app!: Running;
  dbPath = join(tmp, `u${++n}.db`);
  bloco!: { id: number; iniciadoEm: string };

  async subir() {
    this.app = await start({ port: 0, dbPath: this.dbPath, webDir: tmp, agora: this.sim.agora, semUso: this.sim.ler });
  }
  async chamar(metodo: string, rota: string, corpo?: unknown) {
    const r = await fetch(`http://127.0.0.1:${this.app.port}/api/${rota}`, { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    return { status: r.status, corpo: (await r.json()) as any };
  }
  async comecar(com = true) {
    const { bloco } = (await this.chamar('GET', 'proximo')).corpo.estado;
    const { estado } = (await this.chamar('POST', 'proximo/comecar', { ...bloco, ...(com ? { cronometro: 'simples' } : {}) })).corpo;
    assert.equal(estado.t, 'andamento');
    this.bloco = { id: estado.bloco.id, iniciadoEm: estado.iniciadoEm };
    return estado;
  }
  /** O computador fica sem uso de `de` até `ate`. */
  ausente(de: Date, ate: Date) {
    this.sim.cenario.semUso.push([de.getTime(), ate.getTime()]);
  }
  /** Leva a hora até `ate`, com o app aberto, e devolve o cronômetro. */
  async ate(ate: Date): Promise<Cronometro> {
    await this.sim.passar(this.app.uso, ate.getTime());
    return this.ver();
  }
  async ver(): Promise<Cronometro> {
    return (await this.chamar('GET', 'proximo')).corpo.estado.cronometro;
  }
  /** Fecha o app e o abre em outra hora. */
  async reabrir(quando: Date) {
    await this.app.close();
    this.sim.hora = quando.getTime();
    await this.subir();
    return this.ver();
  }
  async acao(nome: string, resto: object = {}) {
    const r = await this.chamar('POST', `proximo/${nome}`, { ...this.bloco, ...resto });
    assert.equal(r.status, 200, JSON.stringify(r.corpo));
    return r.corpo;
  }
  registrar(tempo: number) {
    return this.acao('registrar', { feitas: '14', certas: '10', chute: '2', consulta: '0', tempo: String(tempo), topico: null, tempoContado: true });
  }
  linhas = (sql: string): any[] => this.app.db.prepare(sql).all().map((r) => ({ ...r }));
  /** Tipo, começo, fim e se foi devolvida. */
  pausas = () => this.linhas('SELECT * FROM pausa ORDER BY id').map((p) => [p.tipo, p.inicio_em.slice(11), p.fim_em?.slice(11) ?? null, p.devolvida]);
  sinal = () => this.linhas('SELECT sinal_em FROM cronometro')[0].sinal_em.slice(11);
  tempos = () => this.linhas('SELECT minutos, ajustado FROM registro_bloco').map((r) => [r.minutos, r.ajustado]);
  get b() {
    return { ...this.bloco, duracao: 56 };
  }
  minutos = (c: Cronometro) => minutosContados(c, this.b, this.sim.agora());
  situacao = (c: Cronometro, quando = this.sim.agora()) => situacao(c, this.b, quando);
  contagem = (c: Cronometro) => textoContagem(c, this.b, this.sim.agora());
  fim = (c: Cronometro) => textoHorarioCronometro(c, this.b, this.sim.agora()).slice(-6, -1);
  lidas = () => this.sim.leituras.map((d) => agoraLocal(d).slice(11));
}
/** Com o cadastro pronto e, salvo pedido, o bloco começado com cronômetro. */
const cena = async (fn: (c: Cena) => Promise<void>, comecado = true) => {
  const c = new Cena();
  await c.subir();
  try {
    await c.chamar('PUT', 'cadastro/edital', { modo: 'aba', edital: EDITAL });
    await c.chamar('PUT', 'cadastro/prova', { modo: 'aba', data: '2027-03-24' });
    await c.chamar('PUT', 'cadastro/semana', { modo: 'aba', semana: SONO, limites: Array(7).fill(56) });
    assert.equal((await c.chamar('POST', 'cadastro/concluir')).status, 200);
    if (comecado) await c.comecar();
    await fn(c);
  } finally {
    await c.app.close();
  }
};
const caso = (nome: string, fn: (c: Cena) => Promise<void>, comecado = true) => test(nome, () => cena(fn, comecado));
const [LONGE, INAT] = [em(23, 0, 0, 5), 'inatividade'];
/** Pausa por inatividade das 14:20 às 14:27. */
const SETE = [INAT, '14:20:00', '14:27:00', 0];

caso('E07-REQ-24: em uso o tempo todo: nenhuma pausa, termina às 15:01 e não lê mais', async (c) => {
  assert.equal(c.situacao(await c.ate(em(15, 0, 59))), 'contando');
  assert.equal(c.situacao(await c.ate(em(15, 1))), 'terminado');
  assert.deepEqual(c.pausas(), []);
  const lidas = c.sim.leituras.length;
  await c.ate(em(16, 0));
  assert.equal(c.sim.leituras.length, lidas);
  assert.equal(c.app.uso.proxima(), null);
});

caso('E07-REQ-24: sem cronômetro, nenhuma leitura', async (c) => {
  assert.ok(!('cronometro' in (await c.comecar(false))));
  await c.ate(em(16, 0));
  assert.deepEqual(c.sim.leituras, []);
}, false);

caso('E07-REQ-24: pausa do usuário por 20 min e parado por "Corrigir registro": nenhuma leitura nem pausa por inatividade', async (c) => {
  c.ausente(em(14, 20), LONGE);
  await c.ate(em(14, 20));
  await c.acao('pausar');
  c.sim.leituras = [];
  await c.ate(em(14, 40));
  assert.deepEqual([c.lidas(), c.pausas()], [[], [['manual', '14:20:00', null, 0]]]);
  await c.registrar(15);
  await c.acao('corrigir', { plano: null });
  await c.ate(em(15, 30));
  assert.deepEqual([c.lidas(), c.pausas()], [[], [['manual', '14:20:00', '14:40:00', 0]]]);
});

test('E07-REQ-24: o timer lê a cada 30 s e também às 14:24:59, 14:25:00 e 14:49:59', () =>
  cena(async (c) => {
    const { db } = c.app;
    mock.timers.enable({ apis: ['setTimeout', 'Date'], now: em(14, 4, 59) });
    const lidas: string[] = [];
    const uso = acompanharUso(db, () => new Date(), async () => {
      lidas.push(agoraLocal().slice(11));
      return Math.max(0, Date.now() - em(14, 20).getTime());
    });
    try {
      uso.comecar();
      for (let s = 0; s <= 46 * 60; s++) {
        await new Promise((ok) => setImmediate(ok));
        mock.timers.tick(1000);
      }
    } finally {
      uso.encerrar();
      mock.timers.reset();
    }
    const entre = (de: string, ate: string) => lidas.filter((h) => h >= de && h <= ate);
    assert.deepEqual(entre('14:19:00', '14:20:30'), ['14:19:00', '14:19:30', '14:20:00', '14:20:30']);
    assert.deepEqual(entre('14:24:30', '14:26:00'), ['14:24:30', '14:24:59', '14:25:00', '14:25:30', '14:26:00']);
    assert.deepEqual(entre('14:49:30', '14:50:30'), ['14:49:30', '14:49:59', '14:50:29']);
    assert.deepEqual(c.pausas(), [[INAT, '14:20:00', null, 0]]);
  }));

test('E07-REQ-24: leitura mais lenta que o intervalo, com pedidos no meio: nunca duas juntas', () =>
  cena(async (c) => {
    let [juntas, maximo, total] = [0, 0, 0];
    mock.timers.enable({ apis: ['setTimeout', 'Date'], now: em(14, 5) });
    const uso = acompanharUso(c.app.db, () => new Date(), async () => {
      total++;
      maximo = Math.max(maximo, ++juntas);
      await new Promise<void>((ok) => setTimeout(ok, 45_000));
      juntas--;
      return 0;
    });
    try {
      uso.comecar();
      for (let s = 0; s < 600; s++) {
        await new Promise((ok) => setImmediate(ok));
        void uso.emDia();
        mock.timers.tick(1000);
      }
    } finally {
      uso.encerrar();
      mock.timers.reset();
    }
    assert.equal(maximo, 1);
    assert.ok(total >= 12 && total <= 14, String(total));
  }));

caso('E07-REQ-24: buscas de 10 em 10 s não multiplicam as leituras', async (c) => {
  await c.ate(em(14, 6));
  const antes = c.sim.leituras.length;
  for (const s of [10, 20, 29]) {
    c.sim.hora = em(14, 6, s).getTime();
    await c.ver();
  }
  assert.equal(c.sim.leituras.length, antes);
  c.sim.hora = em(14, 6, 30).getTime();
  await Promise.all([c.ver(), c.ver(), c.ver()]);
  assert.equal(c.sim.leituras.length, antes + 1);
});

caso('E07-REQ-24/25: volta às 14:24:45, com a leitura de 30 s às 14:24:40: nenhuma pausa', async (c) => {
  c.ausente(em(14, 20), em(14, 24, 45));
  await c.reabrir(em(14, 5, 10));
  const d = await c.ate(em(14, 40));
  assert.ok(c.lidas().includes('14:24:40') && c.lidas().includes('14:24:59'));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[], 35]);
});

caso('E07-REQ-24/26: volta às 14:49:45, com a leitura de 30 s às 14:49:40: volta sozinho', async (c) => {
  c.ausente(em(14, 20), em(14, 49, 45));
  await c.ate(em(14, 30));
  await c.reabrir(em(14, 30, 10));
  await c.ate(em(14, 55));
  assert.ok(c.lidas().includes('14:49:40'));
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:49:59', 0]]);
});

caso('E07-REQ-25: sinal às 14:24:59: conta tudo', async (c) => {
  c.ausente(em(14, 20), em(14, 24, 59));
  const d = await c.ate(em(14, 30));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[], 25]);
});

caso('E07-REQ-25: sem sinal às 14:25:00: pausado desde 14:20, com 15 min', async (c) => {
  c.ausente(em(14, 20), LONGE);
  assert.equal(c.situacao(await c.ate(em(14, 24, 59))), 'contando');
  const d = await c.ate(em(14, 25));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[[INAT, '14:20:00', null, 0]], 15]);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00.');
});

caso('E07-REQ-25: depois da pausa do usuário de 14:20 a 14:30, a por inatividade começa às 14:30', async (c) => {
  c.ausente(em(14, 20), LONGE);
  await c.ate(em(14, 20));
  await c.acao('pausar');
  await c.ate(em(14, 30));
  await c.acao('continuar');
  await c.ate(em(14, 40));
  assert.deepEqual(c.pausas(), [['manual', '14:20:00', '14:30:00', 0], [INAT, '14:30:00', null, 0]]);
});

caso('E07-REQ-25: último sinal às 14:58: termina às 15:01 com 56, sem pausa', async (c) => {
  c.ausente(em(14, 58), LONGE);
  const d = await c.ate(em(15, 30));
  assert.deepEqual([c.pausas(), c.situacao(d, em(15, 1)), c.minutos(d)], [[], 'terminado', 56]);
});

caso('E07-REQ-26/17/18: sinal às 14:27: pausa de 14:20 a 14:27, fim às 15:08 e registro de 56 sem ajuste', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  const d = await c.ate(em(14, 28));
  assert.deepEqual([c.pausas(), c.fim(d), c.situacao(d)], [[SETE], '15:08', 'contando']);
  await c.ate(em(15, 8));
  const { registro } = await c.registrar(56);
  assert.deepEqual([c.tempos(), registro.pausas], [[[56, 0]], { inatividade: 420 }]);
});

caso('E07-REQ-26: sinal às 14:49:59: volta sozinho', async (c) => {
  c.ausente(em(14, 20), em(14, 49, 59));
  await c.ate(em(14, 55));
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:49:59', 0]]);
});

caso('E07-REQ-27: sinal às 14:50:00: espera "Continuar" às 15:00, com pausa de 40 min e fim às 15:41', async (c) => {
  c.ausente(em(14, 20), em(14, 50));
  assert.equal(c.situacao(await c.ate(em(15, 0))), 'pausado');
  const { estado } = await c.acao('continuar');
  assert.deepEqual([c.pausas(), c.fim(estado.cronometro)], [[[INAT, '14:20:00', '15:00:00', 0]], '15:41']);
});

const pausaId = (c: Cronometro) => c.pausas.at(-1)!.id;
caso('E07-REQ-28: devolver às 14:28 a pausa fechada: termina às 15:01; repetir só devolve o estado', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  const pausa = pausaId(await c.ate(em(14, 28)));
  const r = await c.acao('devolver', { pausa });
  assert.deepEqual([c.pausas(), c.fim(r.estado.cronometro)], [[[...SETE.slice(0, 3), 1]], '15:01']);
  assert.deepEqual(await c.acao('devolver', { pausa }), r);
  assert.equal(c.situacao(await c.ate(em(15, 1))), 'terminado');
});

caso('E07-REQ-28: devolver às 14:31 a pausa aberta: "Faltam 30:00" e fim às 15:01', async (c) => {
  c.ausente(em(14, 20), em(14, 31));
  await c.ate(em(14, 30, 30));
  c.sim.hora = em(14, 31).getTime();
  c.sim.cenario.semUso = [[em(14, 20).getTime(), LONGE.getTime()]];
  const { estado } = await c.acao('devolver', { pausa: 1 });
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:31:00', 1]]);
  assert.equal(c.contagem(estado.cronometro), 'Faltam 30:00 para terminar.');
  assert.equal(c.fim(estado.cronometro), '15:01');
  // O clique valeu como sinal: a próxima ausência conta dele.
  await c.ate(em(14, 36));
  assert.deepEqual(c.pausas().at(-1), [INAT, '14:31:00', null, 0]);
});

caso('E07-REQ-28: devolver às 15:10 a pausa aberta: termina na hora com 56', async (c) => {
  c.ausente(em(14, 20), LONGE);
  await c.ate(em(15, 10));
  const { estado } = await c.acao('devolver', { pausa: 1 });
  assert.deepEqual([c.pausas(), c.situacao(estado.cronometro), c.minutos(estado.cronometro)], [[[INAT, '14:20:00', '15:10:00', 1]], 'terminado', 56]);
});

for (const [h, m] of [[15, 8], [15, 40]] as const) {
  caso(`E07-REQ-28: devolução atendida às ${h}:${String(m).padStart(2, '0')}: marcada, com o mesmo contado e sem ajuste`, async (c) => {
    c.ausente(em(14, 20), em(14, 27));
    const antes = await c.ate(em(h, m));
    assert.deepEqual([c.situacao(antes), c.minutos(antes)], ['terminado', 56]);
    const { estado } = await c.acao('devolver', { pausa: 1 });
    assert.deepEqual([c.pausas()[0][3], c.situacao(estado.cronometro), c.minutos(estado.cronometro)], [1, 'terminado', 56]);
    const { registro } = await c.registrar(56);
    assert.ok(!registro.pausas && c.tempos().every(([, ajustado]) => ajustado === 0));
  });
}

caso('E07-REQ-28: corrigir e devolver sem continuar: de 38 para 45, sem ajuste, e segue pausado', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  await c.ate(em(14, 50));
  const { registro } = await c.registrar(38);
  const { estado } = await c.acao('corrigir', { plano: registro.corrigir.plano ?? { duracao: 56, leitura: 0, dia: null } });
  assert.equal(c.minutos(estado.cronometro), 38);
  await c.ate(em(14, 55));
  const { cronometro } = (await c.acao('devolver', { pausa: 1 })).estado;
  assert.deepEqual([c.minutos(cronometro), c.situacao(cronometro), cronometro.paradoEm], [45, 'pausado', '2026-12-24T14:50:00']);
  await c.registrar(45);
  assert.ok(c.tempos().every(([, ajustado]) => ajustado === 0));
});

caso('E07-REQ-28: só a última pausa por inatividade se devolve; id de outra, pausa sua ou corpo inválido não mudam nada', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  c.ausente(em(14, 30), em(14, 36));
  await c.ate(em(14, 40));
  const antes = c.pausas();
  assert.equal(antes.length, 2);
  for (const pausa of [1, 99]) assert.ok(!('aviso' in (await c.acao('devolver', { pausa }))));
  for (const pausa of [undefined, '2', null]) assert.equal((await c.chamar('POST', 'proximo/devolver', { ...c.bloco, pausa })).status, 400);
  assert.equal((await c.chamar('POST', 'proximo/devolver', { ...c.bloco, id: 99, pausa: 2 })).corpo.aviso, 'cronometroMudou');
  await c.acao('pausar');
  await c.acao('devolver', { pausa: 2 });
  await c.acao('devolver', { pausa: 3 });
  assert.deepEqual(c.pausas(), [...antes, ['manual', '14:40:00', null, 0]]);
});

caso('E07-REQ-24: "Pausar" com a pausa por inatividade vencida: ela termina no clique, e a sua começa ali', async (c) => {
  c.ausente(em(14, 20), LONGE);
  await c.ate(em(14, 26));
  await c.acao('pausar');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:26:00', 0], ['manual', '14:26:00', null, 0]]);
});

caso('E07-REQ-27: "Pausar" com 30 min ou mais sem uso: segue a pausa por inatividade', async (c) => {
  c.ausente(em(14, 20), LONGE);
  await c.ate(em(14, 55));
  await c.acao('pausar');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', null, 0]]);
});

caso('E07-REQ-29/11: app fechado de 14:20 a 14:24: conta', async (c) => {
  await c.ate(em(14, 20));
  const d = await c.reabrir(em(14, 24));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[], 19]);
});

caso('E07-REQ-29/11: app fechado de 14:20 a 14:40: pausa de 20 min e volta sozinho', async (c) => {
  await c.ate(em(14, 20));
  const d = await c.reabrir(em(14, 40));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[[INAT, '14:20:00', '14:40:00', 0]], 'contando', 15]);
});

caso('E07-REQ-29/11: app fechado das 14:20 às 9:00 do dia seguinte: pausado com 15 min, à espera de "Continuar"', async (c) => {
  await c.ate(em(14, 20));
  const d = await c.reabrir(em(9, 0, 0, 1));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[[INAT, '14:20:00', null, 0]], 15]);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde ontem, às 14:20. Faltam 41:00.');
  await c.ate(em(9, 5, 0, 1));
  assert.equal(c.situacao(await c.ver()), 'pausado');
});

test('E07-REQ-29: a mesma ausência, vista na hora ou com o app fechado durante ela, dá a mesma pausa', async () => {
  for (const [h, m] of [[14, 24], [14, 25], [14, 27], [14, 49], [14, 50], [15, 30]] as const) {
    const vistas: unknown[] = [];
    for (const aberto of [true, false]) {
      await cena(async (c) => {
        c.ausente(em(14, 20), em(h, m));
        await c.ate(em(14, 20));
        if (aberto) await c.ate(em(h, m));
        else await c.reabrir(em(h, m));
        const d = await c.ate(em(h, m, 30));
        vistas.push([c.pausas(), c.minutos(d)]);
      });
    }
    assert.deepEqual(vistas[1], vistas[0], `volta às ${h}:${m}`);
  }
});

/** Como a versão 7.1 gravava. */
const da71 = async (c: Cena, primeira: Date) => {
  c.app.db.prepare('UPDATE cronometro SET sinal_em = iniciado_em').run();
  return c.reabrir(primeira);
};
caso('E07-REQ-29: começado na 7.1, primeira leitura às 14:50: segue contando com 45, sem pausa', async (c) => {
  const d = await da71(c, em(14, 50));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d), c.sinal()], [[], 'contando', 45, '14:50:00']);
});
caso('E07-REQ-29: começado na 7.1, primeira leitura às 15:20: segue terminado com 56, sem pausa', async (c) => {
  const d = await da71(c, em(15, 20));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'terminado', 56]);
});
caso('E07-REQ-29: começado na 7.1, primeira leitura às 14:30 e sem uso de 14:35 a 14:42: uma pausa só', async (c) => {
  c.ausente(em(14, 35), em(14, 42));
  await da71(c, em(14, 30));
  await c.ate(em(14, 50));
  assert.deepEqual(c.pausas(), [[INAT, '14:35:00', '14:42:00', 0]]);
});

caso('E07-REQ-29/25: novo e sem uso desde "Começar": sinal às 14:04:59; às 14:10, pausado desde 14:05 com 0 min', async (c) => {
  c.ausente(em(14, 5), LONGE);
  await c.comecar();
  assert.equal(c.sinal(), '14:04:59');
  const d = await c.ate(em(14, 10));
  assert.equal(c.sinal(), '14:04:59');
  assert.deepEqual(c.pausas(), [[INAT, '14:05:00', null, 0]]);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:05. Faltam 56:00.');
}, false);

caso('E07-REQ-29: relógio atrasado até o segundo do início: grava 14:04:59, nunca o próprio início', async (c) => {
  await c.ate(em(14, 20));
  assert.equal(c.sinal(), '14:20:00');
  await c.reabrir(em(14, 5));
  assert.equal(c.sinal(), '14:04:59');
  await c.ate(em(14, 30));
  assert.deepEqual(c.pausas(), []);
});

caso('E07-REQ-30: duas falhas: sem aviso; três: aviso; uma certa: sai', async (c) => {
  await c.ate(em(14, 10));
  c.sim.cenario.falha = true;
  for (const [m, s, esperado] of [[10, 30, undefined], [11, 0, undefined], [11, 30, true], [12, 0, true]] as const) {
    assert.equal((await c.ate(em(14, m, s))).semDeteccao, esperado, `14:${m}:${s}`);
  }
  c.sim.cenario.falha = false;
  assert.ok(!('semDeteccao' in (await c.ate(em(14, 12, 30)))));
  assert.deepEqual(c.pausas(), []);
});

caso('E07-REQ-30: sem detecção do começo ao fim: nenhuma pausa e termina com 56; app fechado por 20 min ainda é descontado', async (c) => {
  c.sim.cenario.falha = true;
  await c.ate(em(14, 20));
  await c.reabrir(em(14, 40));
  const d = await c.ate(em(15, 21));
  assert.deepEqual(c.pausas().map((p) => [p[0], p[2]]), [[INAT, '14:40:00']]);
  assert.equal(c.situacao(d), 'terminado');
  assert.equal(c.minutos(d), 56);
});

/** Espera, sem pedido nenhum ao servidor, até o app ler o uso por conta própria. */
async function leSozinho(c: Cena) {
  const limite = Date.now() + 3000;
  while (!c.sim.leituras.length && Date.now() < limite) await new Promise((ok) => setTimeout(ok, 5));
  assert.ok(c.sim.leituras.length > 0, 'o servidor não leu o uso sozinho');
}

caso('E07-REQ-24: depois de "Começar", o servidor lê o uso sozinho, sem nenhuma aba pedir', async (c) => {
  assert.deepEqual(c.sim.leituras, []);
  await c.comecar();
  await leSozinho(c);
}, false);

caso('E07-REQ-24/29: aberto com o bloco em andamento, o servidor lê o uso sozinho, sem nenhuma aba pedir', async (c) => {
  await c.app.close();
  c.sim.leituras = [];
  c.sim.hora = em(14, 6).getTime();
  await c.subir();
  await leSozinho(c);
});

caso('E07-REQ-24/26: registrar com a leitura vencida: antes de gravar, o uso é lido, e a ausência vira pausa', async (c) => {
  c.ausente(em(14, 20), em(14, 40));
  await c.ate(em(14, 20));
  c.sim.hora = em(14, 40).getTime();
  await c.registrar(15);
  assert.deepEqual([c.pausas(), c.tempos()], [[[INAT, '14:20:00', '14:40:00', 0]], [[15, 0]]]);
});

// A leitura de verdade -----------------------------------------------------------

/** Roda com um `gdbus` falso, ou sem nenhum, no PATH. */
async function comGdbus<T>(script: string | null, fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = join(tmp, `bin${++n}`);
  mkdirSync(dir);
  if (script !== null) {
    writeFileSync(join(dir, 'gdbus'), `#!/bin/sh\n${script}\n`);
    chmodSync(join(dir, 'gdbus'), 0o755);
  }
  const antes = process.env.PATH;
  process.env.PATH = script === null ? dir : `${dir}${delimiter}${antes}`;
  try {
    return await fn(dir);
  } finally {
    process.env.PATH = antes;
  }
}
const ler = () => lerSemUso(new AbortController().signal);

test('E07-REQ-24: só pergunta ao GNOME há quanto tempo não há uso, e lê a resposta em milissegundos', () =>
  comGdbus('printf "%s\\n" "$@" > "$(dirname "$0")/args"; echo "(uint64 371166,)"', async (dir) => {
    assert.equal(await ler(), 371166);
    assert.deepEqual(readFileSync(join(dir, 'args'), 'utf8').trim().split('\n'), [
      'call', '--session', '--dest', 'org.gnome.Mutter.IdleMonitor', '--object-path', '/org/gnome/Mutter/IdleMonitor/Core',
      '--method', 'org.gnome.Mutter.IdleMonitor.GetIdletime',
    ]);
  }));

test('E07-REQ-30: comando ausente, com erro ou com resposta estranha: falha', async () => {
  for (const script of [null, 'exit 1', 'echo "(uint32 5,)"', 'echo "(uint64 -5,)"', 'echo "x (uint64 5,)"', 'true']) {
    await assert.rejects(comGdbus(script, ler), Error, String(script));
  }
});

test('E07-REQ-30: comando que não responde e ignora o pedido de parar: falha em 2 s', async () => {
  const antes = Date.now();
  await assert.rejects(comGdbus("trap '' TERM; while :; do :; done", ler));
  const levou = Date.now() - antes;
  assert.ok(levou >= 1900 && levou < 4000, `${levou} ms`);
});

test('E07-REQ-24: encerrar abandona a leitura em curso: fecha logo, sem gravar nada nem deixar o comando rodando', () =>
  cena(async (c) => {
    await c.ate(em(14, 20));
    const antes = c.linhas('SELECT * FROM cronometro');
    await c.app.close();
    await comGdbus('echo $$ > "$(dirname "$0")/pid"; while :; do :; done', async (dir) => {
      c.sim.hora = em(14, 40).getTime();
      const app = await start({ port: 0, dbPath: c.dbPath, webDir: tmp, agora: c.sim.agora });
      const pedido = fetch(`http://127.0.0.1:${app.port}/api/proximo`).then(() => 'respondeu', () => 'caiu');
      while (!existsSync(join(dir, 'pid')) || !readFileSync(join(dir, 'pid'), 'utf8').trim()) await new Promise((ok) => setTimeout(ok, 5));
      const pid = Number(readFileSync(join(dir, 'pid'), 'utf8'));
      const inicio = Date.now();
      await app.close();
      assert.ok(Date.now() - inicio < 1000);
      assert.equal(await pedido, 'caiu');
      await new Promise((ok) => setTimeout(ok, 100));
      assert.throws(() => process.kill(pid, 0), /ESRCH/);
    });
    await c.subir();
    assert.deepEqual(c.linhas('SELECT * FROM cronometro'), antes);
  }));

test('E07-REQ-24: com a porta ocupada, a segunda cópia do app não lê o uso', () =>
  cena(async (c) => {
    let leituras = 0;
    const semUso = async () => (leituras++, 0);
    await assert.rejects(start({ port: c.app.port, dbPath: c.dbPath, webDir: tmp, agora: c.sim.agora, semUso }), /ocupada/);
    await new Promise((ok) => setTimeout(ok, 50));
    assert.equal(leituras, 0);
  }));
