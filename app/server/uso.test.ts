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

caso('E07-REQ-30 / BUG-06: sem detecção do começo ao fim, com o app fechado por 20 min: pausado desde 14:20 até "Continuar", e termina às 15:23 com 56', async (c) => {
  c.sim.cenario.falha = true;
  await c.ate(em(14, 20));
  await c.reabrir(em(14, 40));
  assert.equal(c.situacao(await c.ate(em(14, 42))), 'pausado');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', null, 0]]);
  await c.acao('continuar');
  assert.equal(c.situacao(await c.ate(em(15, 22, 59))), 'contando');
  const d = await c.ate(em(15, 23));
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:42:00', 0]]);
  assert.equal(c.situacao(d), 'terminado');
  assert.equal(c.minutos(d), 56);
});

// Leitura que falha (ticket 7.4, D101) -------------------------------------------

/** Em uso até 14:20, app fechado e reaberto em `quando`, com a leitura falhando. */
const reabertoFalhando = async (c: Cena, quando: Date) => {
  await c.ate(em(14, 20));
  c.sim.cenario.falha = true;
  return c.reabrir(quando);
};
/** Quantas tentativas o app fez nesta hora. */
const tentativas = (c: Cena, hora: string) => c.lidas().filter((h) => h === hora).length;
const ABERTA = [INAT, '14:20:00', null, 0];

caso('BUG-04/07: reaberto às 16:00 com a leitura falhando: pausado desde 14:20, sem o texto de falta de detecção', async (c) => {
  const d = await reabertoFalhando(c, em(16, 0));
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00.');
  assert.deepEqual([c.pausas(), d.semDeteccao], [[ABERTA], undefined]);
});

caso('BUG-09: registrar nesse instante: 15 min sem ajuste, e a pausa vai até a hora de salvar', async (c) => {
  await c.ate(em(14, 20));
  await c.app.close();
  c.sim.cenario.falha = true;
  c.sim.hora = em(16, 0).getTime();
  await c.subir();
  await c.registrar(15);
  assert.deepEqual([c.pausas(), c.tempos()], [[[INAT, '14:20:00', '16:00:00', 0]], [[15, 0]]]);
});

caso('BUG-04/06: a detecção volta às 16:00:30: pausado até "Continuar" às 16:01; termina às 16:42 com 56', async (c) => {
  assert.equal(c.situacao(await reabertoFalhando(c, em(16, 0))), 'pausado');
  c.sim.cenario.falha = false;
  assert.equal(c.situacao(await c.ate(em(16, 1))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
  await c.acao('continuar');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '16:01:00', 0]]);
  assert.equal(c.situacao(await c.ate(em(16, 41, 59))), 'contando');
  const d = await c.ate(em(16, 42));
  assert.deepEqual([c.situacao(d), c.minutos(d), c.pausas().length], ['terminado', 56, 1]);
});

caso('BUG-06/07/08: a detecção nunca volta: o texto só às 16:01, ainda pausado; "Continuar" conta até 16:42 com 56', async (c) => {
  assert.equal(c.situacao(await reabertoFalhando(c, em(16, 0))), 'pausado');
  assert.equal((await c.ate(em(16, 0, 30))).semDeteccao, undefined);
  const d = await c.ate(em(16, 1));
  assert.deepEqual([d.semDeteccao, c.situacao(d), c.pausas()], [true, 'pausado', [ABERTA]]);
  await c.acao('continuar');
  assert.equal(c.situacao(await c.ate(em(16, 41, 59))), 'contando');
  const fim = await c.ate(em(16, 42));
  assert.deepEqual([c.situacao(fim), c.minutos(fim), c.pausas()], ['terminado', 56, [[INAT, '14:20:00', '16:01:00', 0]]]);
});

caso('BUG-04/06: reaberto às 14:40, uma falha, e a leitura das 14:40:30 mostra uso: volta sozinho e termina às 15:21', async (c) => {
  assert.equal(c.situacao(await reabertoFalhando(c, em(14, 40))), 'pausado');
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 40, 30));
  // 20 min e 30 s de pausa: termina às 15:21:30, que a tela mostra como 15:21.
  assert.deepEqual([c.pausas(), c.situacao(d), c.fim(d)], [[[INAT, '14:20:00', '14:40:30', 0]], 'contando', '15:21']);
});

caso('BUG-06: a detecção cai às 14:19, durante a pausa das 14:10: segue aberta, com o texto; volta às 14:27 com uso: termina ali', async (c) => {
  c.ausente(em(14, 10), em(14, 27));
  await c.ate(em(14, 18, 59));
  c.sim.cenario.falha = true;
  const caiu = await c.ate(em(14, 26, 59));
  assert.deepEqual([caiu.semDeteccao, c.pausas()], [true, [[INAT, '14:10:00', null, 0]]]);
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 27));
  assert.deepEqual([c.pausas(), d.semDeteccao, c.fim(d)], [[[INAT, '14:10:00', '14:27:00', 0]], undefined, '15:18']);
});

caso('BUG-06: o mesmo, sem a detecção voltar: pausado desde 14:10 até "Continuar"', async (c) => {
  c.ausente(em(14, 10), em(14, 27));
  await c.ate(em(14, 18, 59));
  c.sim.cenario.falha = true;
  assert.equal(c.situacao(await c.ate(em(14, 35))), 'pausado');
  assert.deepEqual(c.pausas(), [[INAT, '14:10:00', null, 0]]);
  const { estado } = await c.acao('continuar');
  assert.deepEqual([c.pausas(), c.fim(estado.cronometro)], [[[INAT, '14:10:00', '14:35:00', 0]], '15:26']);
});

caso('BUG-01/02: falha só a primeira tentativa das 14:24:59: a repetição dá certo, sem pausa, e não conta como falha', async (c) => {
  c.ausente(em(14, 20), em(14, 24, 45));
  await c.ate(em(14, 24, 58));
  c.sim.falham = 1;
  await c.ate(em(14, 24, 59));
  assert.equal(tentativas(c, '14:24:59'), 2);
  const d = await c.ate(em(14, 30));
  assert.deepEqual([c.pausas(), c.minutos(d)], [[], 25]);
});

caso('BUG-02: a falha que a repetição resolve não entra na conta: depois dela, só a terceira leitura que falha inteira mostra o texto', async (c) => {
  await c.ate(em(14, 10));
  c.sim.falham = 1;
  await c.ate(em(14, 10, 30));
  assert.equal(tentativas(c, '14:10:30'), 2);
  c.sim.cenario.falha = true;
  for (const [m, s, esperado] of [[11, 0, undefined], [11, 30, undefined], [12, 0, true]] as const) {
    assert.equal((await c.ate(em(14, m, s))).semDeteccao, esperado, `14:${m}:${s}`);
  }
});

caso('BUG-04: o computador dorme na primeira tentativa, das 14:24:50 às 16:00, e a segunda também falha: pausado desde 14:20', async (c) => {
  await c.ate(em(14, 20));
  c.sim.hora = em(14, 24, 50).getTime();
  const uso = acompanharUso(c.app.db, c.sim.agora, async () => {
    c.sim.hora = em(16, 0).getTime();
    throw new Error('sem detecção');
  });
  await uso.emDia();
  uso.encerrar();
  assert.deepEqual(c.pausas(), [ABERTA]);
});

caso('BUG-04: o computador dorme na segunda tentativa, das 14:24:50 às 16:00: quem esperava a leitura já encontra a pausa desde 14:20', async (c) => {
  await c.ate(em(14, 20));
  c.sim.hora = em(14, 24, 50).getTime();
  let tentativas = 0;
  const uso = acompanharUso(c.app.db, c.sim.agora, async () => {
    if (++tentativas === 2) c.sim.hora = em(16, 0).getTime();
    throw new Error('sem detecção');
  });
  await uso.emDia();
  uso.encerrar();
  assert.deepEqual([tentativas, c.pausas()], [2, [ABERTA]]);
});

caso('BUG-01: a primeira tentativa falha em 2 s, e a segunda dá certo: o sinal se mede da hora da segunda', async (c) => {
  await c.ate(em(14, 20));
  c.sim.hora = em(14, 24).getTime();
  let primeira = true;
  const uso = acompanharUso(c.app.db, c.sim.agora, async () => {
    if (!primeira) return 0;
    primeira = false;
    c.sim.hora += 2000;
    throw new Error('sem resposta');
  });
  await uso.emDia();
  uso.encerrar();
  assert.deepEqual([c.sinal(), c.pausas()], ['14:24:02', []]);
});

caso('BUG-05/08: app fechado de 14:20 a 14:24 e tudo falhando: as duas primeiras falhas não mudam o sinal, e termina às 15:01 com 56', async (c) => {
  await reabertoFalhando(c, em(14, 24));
  assert.equal(c.sinal(), '14:20:00');
  await c.ate(em(14, 24, 30));
  assert.equal(c.sinal(), '14:20:00');
  assert.equal(c.situacao(await c.ate(em(15, 0, 59))), 'contando');
  const d = await c.ate(em(15, 1));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'terminado', 56]);
});

caso('BUG-01/03: tudo falha desde 14:20:30: duas tentativas nas três primeiras leituras, depois uma; depois de uma certa, duas', async (c) => {
  await c.ate(em(14, 20));
  c.sim.cenario.falha = true;
  await c.ate(em(14, 22, 30));
  c.sim.cenario.falha = false;
  await c.ate(em(14, 23));
  c.sim.cenario.falha = true;
  await c.ate(em(14, 23, 30));
  assert.deepEqual(
    ['14:20:30', '14:21:00', '14:21:30', '14:22:00', '14:22:30', '14:23:00', '14:23:30'].map((h) => tentativas(c, h)),
    [2, 2, 2, 1, 1, 1, 2],
  );
});

caso('BUG-04/08: sem detecção há mais de três leituras, e o computador suspenso de 14:20 a 14:40: pausado desde 14:20', async (c) => {
  await c.ate(em(14, 10));
  c.sim.cenario.falha = true;
  assert.equal((await c.ate(em(14, 20))).semDeteccao, true);
  c.sim.hora = em(14, 40).getTime();
  assert.equal(c.situacao(await c.ver()), 'pausado');
  assert.equal(c.situacao(await c.ate(em(14, 45))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
});

caso('BUG-12: começado na 7.1, com as leituras falhando desde 14:50: nenhuma pausa, e às 14:51 conta com 46', async (c) => {
  c.sim.cenario.falha = true;
  const antes = await da71(c, em(14, 50));
  assert.deepEqual([c.pausas(), c.situacao(antes)], [[], 'contando']);
  const d = await c.ate(em(14, 51));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'contando', 46]);
});

caso('BUG-31: sem detecção, a resposta de "Pausar" e a de "Continuar" também dizem', async (c) => {
  await c.ate(em(14, 10));
  c.sim.cenario.falha = true;
  await c.ate(em(14, 11, 30));
  for (const nome of ['pausar', 'continuar']) assert.equal((await c.acao(nome)).estado.cronometro.semDeteccao, true, nome);
});

caso('BUG-32: duas falhas num bloco e uma no seguinte: aparece o texto, nenhuma pausa, e segue contando', async (c) => {
  await c.ate(em(14, 20));
  c.sim.cenario.falha = true;
  assert.equal((await c.ate(em(14, 21))).semDeteccao, undefined);
  await c.registrar(16);
  await c.ate(em(14, 40));
  await c.comecar();
  assert.equal((await c.ver()).semDeteccao, true);
  const d = await c.ate(em(14, 50));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'contando', 10]);
});

// A detecção cai pouco antes dos 5 min (ticket 7.5, R9: D105 a D108) -------------

/** Em uso até `uso`, com leituras certas até a última antes de `queda`; dela em diante, todas falham. */
const caiEm = async (c: Cena, uso: Date, queda: Date, volta = LONGE) => {
  c.ausente(uso, volta);
  await c.ate(new Date(queda.getTime() - 1000));
  c.sim.cenario.falha = true;
};
/** Volta a dar certo depois das falhas até `ultima`. */
const detectaDepoisDe = async (c: Cena, ultima: Date) => {
  await c.ate(ultima);
  c.sim.cenario.falha = false;
};
/** O computador fica suspenso até `quando`, com o app aberto: a primeira leitura da volta. */
const suspensoAte = (c: Cena, quando: Date) => {
  c.sim.hora = quando.getTime();
  return c.ver();
};
/** Conta até o fim previsto, sem pausa por inatividade. */
const terminaAs1501 = async (c: Cena) => {
  assert.equal(c.situacao(await c.ate(em(15, 0, 59))), 'contando');
  const d = await c.ate(em(15, 1));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'terminado', 56]);
};
const aberta = (hora: string) => [INAT, hora, null, 0];

caso('BUG-41/43: de volta às 14:24:10, e tudo falha desde 14:24:30: conta, com o texto às 14:25:00, e termina às 15:01 com 56', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 30), em(14, 24, 10));
  assert.equal((await c.ate(em(14, 24, 59))).semDeteccao, undefined);
  const d = await c.ate(em(14, 25));
  assert.deepEqual([d.semDeteccao, c.situacao(d), c.sinal(), c.pausas()], [true, 'contando', '14:25:00', []]);
  await terminaAs1501(c);
});

caso('BUG-41/43: ainda ausente na leitura certa das 14:24:59, e tudo falha desde 14:25:00: conta, com o texto às 14:26:00', async (c) => {
  await caiEm(c, em(14, 20), em(14, 25));
  assert.equal((await c.ate(em(14, 25, 59))).semDeteccao, undefined);
  assert.equal((await c.ate(em(14, 26))).semDeteccao, true);
  await terminaAs1501(c);
});

caso('BUG-46: a leitura certa das 14:25:00 já pausou, e tudo falha depois: pausado desde 14:20 até "Continuar"', async (c) => {
  await caiEm(c, em(14, 20), em(14, 25, 30));
  assert.equal(c.situacao(await c.ate(em(14, 40))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
  await c.acao('continuar');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:40:00', 0]]);
});

caso('BUG-46: pausado desde 14:10, e a detecção cai às 14:19: segue aberta, e só uma leitura com uso a termina', async (c) => {
  await caiEm(c, em(14, 10), em(14, 19), em(14, 30));
  await c.ate(em(14, 32));
  assert.deepEqual(c.pausas(), [aberta('14:10:00')]);
  c.sim.cenario.falha = false;
  await c.ate(em(14, 32, 30));
  assert.deepEqual(c.pausas(), [[INAT, '14:10:00', '14:32:30', 0]]);
});

caso('BUG-42: falham 14:24:59 e 14:25:00: o último uso continua 14:20, nenhuma pausa, "Faltam 36:00 para terminar."', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59));
  const d = await c.ate(em(14, 25));
  assert.deepEqual([c.sinal(), c.pausas(), c.contagem(d)], ['14:20:00', [], 'Faltam 36:00 para terminar.']);
});

caso('BUG-44: duas falhas, e às 14:25:30 há uso: pausa já fechada de 14:20:00 a 14:25:30, com 15 min, que se pode devolver', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59), em(14, 25, 30));
  await detectaDepoisDe(c, em(14, 25));
  const d = await c.ate(em(14, 25, 30));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[[INAT, '14:20:00', '14:25:30', 0]], 'contando', 15]);
  const { estado } = await c.acao('devolver', { pausa: pausaId(d) });
  assert.deepEqual([c.pausas()[0][3], c.situacao(estado.cronometro), c.minutos(estado.cronometro)], [1, 'contando', 20]);
});

caso('BUG-44: duas falhas, e às 14:25:30 o último uso ainda é 14:20: pausado desde 14:20', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59));
  await detectaDepoisDe(c, em(14, 25));
  assert.equal(c.situacao(await c.ate(em(14, 25, 30))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
});

caso('BUG-45: três falhas, e às 14:26:00 há uso: nenhuma pausa, e termina às 15:01 com 56', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59), em(14, 26));
  await detectaDepoisDe(c, em(14, 25, 30));
  assert.equal((await c.ate(em(14, 26))).semDeteccao, undefined);
  await terminaAs1501(c);
});

caso('BUG-45: três falhas, e às 14:26:00 o último uso ainda é 14:20: conta, e às 14:30:30 pausa desde 14:25:30, com 20 min', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59), em(14, 40));
  await detectaDepoisDe(c, em(14, 25, 30));
  assert.equal(c.situacao(await c.ate(em(14, 30, 29))), 'contando');
  const d = await c.ate(em(14, 30, 30));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[aberta('14:25:30')], 'pausado', 20]);
});

caso('BUG-44: só a leitura das 14:24:59 falha, de volta desde 14:24:45: pausa já fechada de 14:20:00 a 14:25:00', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59), em(14, 24, 45));
  await detectaDepoisDe(c, em(14, 24, 59));
  assert.equal(c.situacao(await c.ate(em(14, 25))), 'contando');
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:25:00', 0]]);
});

caso('BUG-44: só a leitura das 14:25:00 falha, sem uso desde 14:20: às 14:25:30, pausado desde 14:20', async (c) => {
  await caiEm(c, em(14, 20), em(14, 25));
  assert.equal(c.situacao(await c.ate(em(14, 25))), 'contando');
  c.sim.cenario.falha = false;
  assert.equal(c.situacao(await c.ate(em(14, 25, 30))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
});

for (const quando of [em(14, 25), em(14, 40)]) {
  caso(`BUG-40: app fechado de 14:20 a ${agoraLocal(quando).slice(11, 16)}, e a leitura falha ao reabrir: pausado desde 14:20 já na primeira`, async (c) => {
    assert.equal(c.situacao(await reabertoFalhando(c, quando)), 'pausado');
    assert.deepEqual(c.pausas(), [ABERTA]);
  });
}

caso('BUG-41: app fechado de 14:20 a 14:24:30, e tudo falha: conta, e termina às 15:01 com 56', async (c) => {
  await reabertoFalhando(c, em(14, 24, 30));
  await terminaAs1501(c);
});

caso('BUG-40: uso até 14:17, app fechado de 14:20 a 14:24, e a leitura falha ao reabrir: pausado desde 14:17', async (c) => {
  c.ausente(em(14, 17), LONGE);
  await reabertoFalhando(c, em(14, 24));
  assert.deepEqual(c.pausas(), [aberta('14:17:00')]);
});

caso('BUG-39: app aberto, computador suspenso de 14:20 a 14:40, e a leitura falha na volta: pausado desde 14:20', async (c) => {
  await caiEm(c, em(14, 20), em(14, 20, 1));
  assert.equal(c.situacao(await suspensoAte(c, em(14, 40))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
});

for (const [volta, esperado] of [[em(14, 25), 'pausado desde 14:17'], [em(14, 24), 'conta, sem pausa']] as const) {
  const pausa = volta.getMinutes() === 25;
  caso(`${pausa ? 'BUG-39' : 'BUG-41'}: uso até 14:17, suspenso de 14:20 a 14:${volta.getMinutes()}, e tudo falha: ${esperado}`, async (c) => {
    await caiEm(c, em(14, 17), em(14, 20, 1));
    await suspensoAte(c, volta);
    if (!pausa) return terminaAs1501(c);
    assert.deepEqual(c.pausas(), [aberta('14:17:00')]);
  });
}

caso('BUG-39: falham 14:24:59 e 14:25:00, e o computador dorme até 14:40, com a leitura falhando: pausado desde 14:20', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59));
  await c.ate(em(14, 25));
  assert.equal(c.situacao(await suspensoAte(c, em(14, 40))), 'pausado');
  assert.deepEqual(c.pausas(), [ABERTA]);
});

caso('BUG-39/45: falham 14:24:59 a 14:26:00, e o computador dorme até 14:40: pausado desde 14:26:00, também depois da leitura certa', async (c) => {
  await caiEm(c, em(14, 20), em(14, 24, 59));
  await c.ate(em(14, 26));
  assert.equal(c.situacao(await suspensoAte(c, em(14, 40))), 'pausado');
  assert.deepEqual(c.pausas(), [aberta('14:26:00')]);
  c.sim.cenario.falha = false;
  await c.ate(em(14, 40, 30));
  assert.deepEqual(c.pausas(), [aberta('14:26:00')]);
});

// A leitura certa corrige a pausa aberta por uma falha (ticket 7.5, R8: D109 a D111) -----

/** Em uso até 14:20, app fechado; o computador segue em uso até `uso` e fica sem uso até `volta`; reaberto em `quando`, com a leitura falhando. */
const reabertoAusente = async (c: Cena, uso: Date, volta: Date, quando: Date) => {
  c.ausente(uso, volta);
  const d = await reabertoFalhando(c, quando);
  assert.deepEqual([c.situacao(d), c.pausas()], ['pausado', [ABERTA]]);
  return d;
};
const r8 = (c: Cena) => reabertoAusente(c, em(14, 24, 50), em(14, 40), em(14, 35));
/** Como o R8 fica às 14:41, com qualquer número de falhas. */
const certoAs1441 = async (c: Cena) => {
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 41));
  assert.deepEqual([c.pausas(), c.contagem(d)], [[[INAT, '14:24:50', '14:40:00', 0]], 'Faltam 35:10 para terminar.']);
  return d;
};

caso('BUG-48/49: uso até 14:24:50, reaberto às 14:35 com uma falha: a leitura certa só muda o começo da mesma pausa', async (c) => {
  const antes = await r8(c);
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 35, 30));
  assert.deepEqual([c.pausas(), pausaId(d)], [[aberta('14:24:50')], pausaId(antes)]);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:24. Faltam 36:10.');
  assert.equal(pausaId(await certoAs1441(c)), pausaId(antes));
});

caso('BUG-48: o mesmo, com três falhas antes da leitura certa das 14:36:30', async (c) => {
  await r8(c);
  assert.equal((await c.ate(em(14, 36))).semDeteccao, true);
  await certoAs1441(c);
});

caso('BUG-48: o mesmo, com o computador suspenso no lugar do app fechado', async (c) => {
  await c.ate(em(14, 20));
  c.ausente(em(14, 24, 50), em(14, 40));
  c.sim.cenario.falha = true;
  await suspensoAte(c, em(14, 35));
  assert.deepEqual(c.pausas(), [ABERTA]);
  await certoAs1441(c);
});

caso('BUG-51: reaberto de novo às 14:36:00, entre a falha e a leitura certa: a mesma correção', async (c) => {
  const antes = await r8(c);
  await c.ate(em(14, 35, 30));
  c.sim.cenario.falha = false;
  const d = await c.reabrir(em(14, 36));
  assert.deepEqual([c.pausas(), pausaId(d)], [[aberta('14:24:50')], pausaId(antes)]);
  await certoAs1441(c);
});

caso('BUG-48: uso até 14:26:00, 5 min ou mais depois do começo: são duas pausas, como sem a falha', async (c) => {
  await reabertoAusente(c, em(14, 26), em(14, 40), em(14, 35));
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 41));
  assert.deepEqual(c.pausas(), [[INAT, '14:20:00', '14:26:00', 0], [INAT, '14:26:00', '14:40:00', 0]]);
  assert.equal(c.contagem(d), 'Faltam 40:00 para terminar.');
});

caso('BUG-48: reaberto às 14:52, e sem uso de 14:24:50 a 14:58: pausado desde 14:24:50, à espera de "Continuar"', async (c) => {
  await reabertoAusente(c, em(14, 24, 50), em(14, 58), em(14, 52));
  c.sim.cenario.falha = false;
  const d = await c.ate(em(15, 0));
  assert.deepEqual([c.pausas(), c.situacao(d)], [[aberta('14:24:50')], 'pausado']);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:24. Faltam 36:10.');
});

caso('BUG-48: pausa sua de 14:12 a 14:20 e último uso às 14:15: uma pausa por inatividade só, desde 14:20, e nenhuma de 0 s', async (c) => {
  await c.ate(em(14, 12));
  await c.acao('pausar');
  c.ausente(em(14, 15), LONGE);
  await c.ate(em(14, 20));
  c.sim.cenario.falha = true;
  await c.acao('continuar');
  const sua = ['manual', '14:12:00', '14:20:00', 0];
  await c.reabrir(em(14, 35));
  assert.deepEqual(c.pausas(), [sua, ABERTA]);
  c.sim.cenario.falha = false;
  await c.ate(em(14, 41));
  assert.deepEqual(c.pausas(), [sua, ABERTA]);
});

caso('BUG-50: uso até 14:24:50, reaberto às 14:26:00 com falha: às 14:26:30 a pausa sai, com 21 min; às 14:29:50 abre a verdadeira', async (c) => {
  await reabertoAusente(c, em(14, 24, 50), em(14, 40), em(14, 26));
  c.sim.cenario.falha = false;
  const d = await c.ate(em(14, 26, 30));
  assert.deepEqual([c.pausas(), c.situacao(d), c.minutos(d)], [[], 'contando', 21]);
  assert.equal(c.situacao(await c.ate(em(14, 29, 49))), 'contando');
  assert.equal(c.situacao(await c.ate(em(14, 29, 50))), 'pausado');
  assert.deepEqual(c.pausas(), [aberta('14:24:50')]);
});

caso('BUG-52: depois da correção, "Eu estava estudando" devolve a pausa inteira: faltam 20:00', async (c) => {
  await r8(c);
  const d = await certoAs1441(c);
  const { estado } = await c.acao('devolver', { pausa: pausaId(d) });
  assert.deepEqual(c.pausas(), [[INAT, '14:24:50', '14:40:00', 1]]);
  assert.equal(c.contagem(estado.cronometro), 'Faltam 20:00 para terminar.');
});

for (const [nome, rota, devolvida, minutos] of [['Continuar', 'continuar', 0, 15], ['Eu estava estudando', 'devolver', 1, 30]] as const) {
  caso(`BUG-53: "${nome}" às 14:35, antes da leitura certa: a pausa de 14:20 a 14:35 fica como está`, async (c) => {
    const pausa = pausaId(await r8(c));
    const { cronometro } = (await c.acao(rota, { pausa })).estado;
    const deixou = [[INAT, '14:20:00', '14:35:00', devolvida]];
    assert.deepEqual([c.pausas(), c.situacao(cronometro), c.minutos(cronometro)], [deixou, 'contando', minutos]);
    c.sim.cenario.falha = false;
    await c.ate(em(14, 36));
    assert.deepEqual(c.pausas(), deixou);
  });
}

caso('BUG-53/INV-10: registrar às 14:35, antes da leitura certa: 15 min sem ajuste, e a pausa de 14:20 a 14:35 fica como está', async (c) => {
  await r8(c);
  await c.registrar(15);
  c.sim.cenario.falha = false;
  await c.ate(em(14, 41));
  assert.deepEqual([c.pausas(), c.tempos()], [[[INAT, '14:20:00', '14:35:00', 0]], [[15, 0]]]);
});

// O tempo do registro (ticket 7.4, D102) ------------------------------------------

caso('BUG-20: servidor fora de 14:20 a 14:50, sem uso, e a tela ainda manda 45: grava 15 sem ajuste, com a pausa no resumo e sem aviso', async (c) => {
  c.ausente(em(14, 20), em(14, 50));
  await c.ate(em(14, 20));
  await c.reabrir(em(14, 50));
  const r = await c.registrar(45);
  assert.deepEqual([c.tempos(), r.registro.pausas, r.aviso], [[[15, 0]], { inatividade: 1800 }, undefined]);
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

caso('BUG-30: "Pausar" às 14:20 e "Continuar" às 14:30: o servidor volta a ler o uso sozinho, sem nenhuma aba pedir', async (c) => {
  await c.ate(em(14, 20));
  await c.acao('pausar');
  await c.ate(em(14, 30));
  c.sim.leituras = [];
  await c.acao('continuar');
  await leSozinho(c);
  assert.equal(c.lidas()[0], '14:30:00');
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
    const gravado = () => [c.linhas('SELECT * FROM cronometro'), c.linhas('SELECT * FROM pausa')];
    const antes = gravado();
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
    assert.deepEqual(gravado(), antes);
  }));

caso('E07-REQ-24 / BUG-01: encerrar no meio da leitura, com mais de 5 min sem uso: uma tentativa só, e nenhuma pausa', async (c) => {
  await c.ate(em(14, 20));
  c.sim.hora = em(14, 26).getTime();
  let tentativas = 0;
  const uso = acompanharUso(c.app.db, c.sim.agora, async (fim) => {
    tentativas++;
    fim.throwIfAborted();
    return new Promise((_, falha) => fim.addEventListener('abort', () => falha(new Error('abandonada'))));
  });
  const leitura = uso.emDia();
  uso.encerrar();
  await assert.rejects(leitura);
  assert.deepEqual([tentativas, c.pausas(), c.sinal()], [1, [], '14:20:00']);
});

test('E07-REQ-24: com a porta ocupada, a segunda cópia do app não lê o uso', () =>
  cena(async (c) => {
    let leituras = 0;
    const semUso = async () => (leituras++, 0);
    await assert.rejects(start({ port: c.app.port, dbPath: c.dbPath, webDir: tmp, agora: c.sim.agora, semUso }), /ocupada/);
    await new Promise((ok) => setTimeout(ok, 50));
    assert.equal(leituras, 0);
  }));
