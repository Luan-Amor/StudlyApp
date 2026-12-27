// História 7.3: focos e pausas do Pomodoro, pelas rotas do app. O bloco começa às 14:05:00 de 24 de dezembro de
// 2026 e tem 56 min, salvo indicação. O teste manda na hora e no uso do computador.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UsoSimulado } from '../e2e/uso-simulado.ts';
import { agoraLocal } from '../shared/cadastro.ts';
import { contado, situacao, textoContagem, textoHorarioCronometro, textoPausas, type Cronometro } from '../shared/cronometro.ts';
import { start, type Running } from './index.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-pomodoro-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const em = (h: number, min: number, s = 0, d = 0) => new Date(2026, 11, 24 + d, h, min, s);
const SONO = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
const EDITAL = [{ nome: 'Raciocínio Lógico', peso: 20, faixaBase: true, assuntos: [{ nome: 'Porcentagem', topicos: [{ nome: 'T' }] }] }];

class Cena {
  sim = new UsoSimulado(em(14, 5).getTime());
  app!: Running;
  dbPath = join(tmp, `p${++n}.db`);
  bloco!: { id: number; iniciadoEm: string };
  duracao: number;
  constructor(duracao: number) {
    this.duracao = duracao;
  }

  async subir() {
    this.app = await start({ port: 0, dbPath: this.dbPath, webDir: tmp, agora: this.sim.agora, semUso: this.sim.ler });
  }
  async chamar(metodo: string, rota: string, corpo?: unknown) {
    const r = await fetch(`http://127.0.0.1:${this.app.port}/api/${rota}`, { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    return { status: r.status, corpo: (await r.json()) as any };
  }
  async preparar() {
    await this.subir();
    await this.chamar('PUT', 'cadastro/edital', { modo: 'aba', edital: EDITAL });
    await this.chamar('PUT', 'cadastro/prova', { modo: 'aba', data: '2027-03-24' });
    await this.chamar('PUT', 'cadastro/semana', { modo: 'aba', semana: SONO, limites: Array(7).fill(this.duracao) });
    assert.equal((await this.chamar('POST', 'cadastro/concluir')).status, 200);
    const { bloco } = (await this.chamar('GET', 'proximo')).corpo.estado;
    assert.equal(bloco.duracao, this.duracao);
    const { estado } = (await this.chamar('POST', 'proximo/comecar', { ...bloco, cronometro: 'pomodoro' })).corpo;
    this.bloco = { id: estado.bloco.id, iniciadoEm: estado.iniciadoEm };
  }
  /** O computador fica sem uso de `de` até `ate`. */
  ausente(de: Date, ate: Date) {
    this.sim.cenario.semUso.push([de.getTime(), ate.getTime()]);
  }
  /** Leva a hora até `ate`, com o app aberto e nenhuma página. */
  passar = (ate: Date) => this.sim.passar(this.app.uso, ate.getTime());
  /** O mesmo, e devolve o cronômetro. */
  async ate(ate: Date): Promise<Cronometro> {
    await this.passar(ate);
    return this.ver();
  }
  async ver(): Promise<Cronometro> {
    return (await this.chamar('GET', 'proximo')).corpo.estado.cronometro;
  }
  async reabrir(quando: Date) {
    await this.app.close();
    this.sim.hora = quando.getTime();
    await this.subir();
    return this.ver();
  }
  async acao(nome: string, resto: object = {}) {
    const r = await this.chamar('POST', `proximo/${nome}`, { ...this.bloco, ...resto });
    assert.equal(r.status, 200, JSON.stringify(r.corpo));
    assert.ok(!('aviso' in r.corpo), r.corpo.aviso);
    return r.corpo;
  }
  /** Um clique do cronômetro, e o cronômetro que ele deixa. */
  clicar = async (nome: string, resto: object = {}): Promise<Cronometro> => (await this.acao(nome, resto)).estado.cronometro;
  /** "Eu estava estudando", na última pausa por inatividade. */
  devolver = () => this.clicar('devolver', { pausa: this.linhas("SELECT MAX(id) AS id FROM pausa WHERE tipo = 'inatividade'")[0].id });
  /** Salva e devolve as pausas como o resumo as mostra. */
  async registrar(tempo: number): Promise<string> {
    const { registro } = await this.acao('registrar', { feitas: '14', certas: '10', chute: '2', consulta: '0', tempo: String(tempo), topico: null, tempoContado: true });
    return textoPausas(registro.pausas ?? {});
  }
  corrigir = () => this.clicar('corrigir', { plano: null });
  linhas = (sql: string): any[] => this.app.db.prepare(sql).all().map((r) => ({ ...r }));
  /** Tipo, começo, fim e se foi devolvida. */
  pausas = () => this.linhas('SELECT * FROM pausa ORDER BY id').map((p) => [p.tipo, p.inicio_em.slice(11), p.fim_em?.slice(11) ?? null, p.devolvida]);
  paradoEm = () => this.linhas('SELECT parado_em FROM cronometro')[0].parado_em?.slice(11) ?? null;
  tempos = () => this.linhas('SELECT SUM(minutos) AS minutos, MAX(ajustado) AS ajustado FROM registro_bloco').map((r) => [r.minutos, r.ajustado])[0];
  get b() {
    return { iniciadoEm: this.bloco.iniciadoEm, duracao: this.duracao };
  }
  minutos = (c: Cronometro) => contado(c, this.b, this.sim.agora()) / 60;
  situacao = (c: Cronometro) => situacao(c, this.b, this.sim.agora());
  contagem = (c: Cronometro) => textoContagem(c, this.b, this.sim.agora());
  horario = (c: Cronometro) => textoHorarioCronometro(c, this.b, this.sim.agora());
  fim = (c: Cronometro) => this.horario(c).slice(-6, -1);
}
const caso = (nome: string, fn: (c: Cena) => Promise<void>, duracao = 56) =>
  test(nome, async () => {
    const c = new Cena(duracao);
    try {
      await c.preparar();
      await fn(c);
    } finally {
      await c.app.close();
    }
  });
const pomodoro = (de: string, ate: string) => ['pomodoro', `${de}:00`, `${ate}:00`, 0];
const inatividade = (de: string, ate: string | null, devolvida = 0) => ['inatividade', `${de}:00`, ate && `${ate}:00`, devolvida];
const SEM_PAUSA = 'Foco 2 de 2. Faltam 05:00 para terminar.';

caso('E07-REQ-03: "Pomodoro" grava 25 e 5 com o cronômetro, e o estado os traz', async (c) => {
  assert.deepEqual(c.linhas('SELECT modo, foco_min, pausa_min FROM cronometro'), [{ modo: 'pomodoro', foco_min: 25, pausa_min: 5 }]);
  assert.deepEqual(await c.ver(), { modo: 'pomodoro', focoMin: 25, pausaMin: 5, paradoEm: null, pausas: [] });
});

caso('E07-REQ-31/34: 60 min até o fim, sem página aberta: duas pausas na hora exata, e termina às 15:15 com 60', async (c) => {
  await c.passar(em(14, 30));
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
  await c.passar(em(15, 14, 59));
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35'), pomodoro('15:00', '15:05')]);
  assert.equal(c.situacao(await c.ver()), 'contando');
  const d = await c.ate(em(15, 15));
  assert.deepEqual([c.situacao(d), c.minutos(d)], ['terminado', 60]);
  assert.equal(c.app.uso.proxima(), null);
}, 60);

caso('E07-REQ-24/34: durante a pausa gravada, o servidor não lê o uso; no fim dela, lê', async (c) => {
  await c.passar(em(14, 34));
  await c.ver();
  const lidas = c.sim.leituras.map((d) => agoraLocal(d).slice(11));
  assert.equal(lidas.at(-1), '14:30:00');
  assert.deepEqual(c.app.uso.proxima(), em(14, 35));
  // Fechado e reaberto no meio da pausa, também não.
  c.sim.leituras = [];
  await c.reabrir(em(14, 34, 30));
  assert.deepEqual(c.sim.leituras, []);
  await c.passar(em(14, 35));
  assert.equal(c.sim.leituras.length, 1);
});

caso('E07-REQ-31/34: app fechado das 14:28 às 14:32: pausa de 14:30 a 14:35', async (c) => {
  await c.passar(em(14, 28));
  const d = await c.reabrir(em(14, 32));
  assert.deepEqual([c.pausas(), c.contagem(d)], [[pomodoro('14:30', '14:35')], 'Pausa. O foco volta sozinho em 03:00.']);
});

caso('E07-REQ-34/36/29: app fechado das 14:28 às 16:00: a pausa do Pomodoro e, depois dela, a por inatividade', async (c) => {
  await c.passar(em(14, 28));
  const d = await c.reabrir(em(16, 0));
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35'), inatividade('14:35', null)]);
  assert.deepEqual([c.situacao(d), c.minutos(d)], ['pausado', 25]);
});

caso('E07-REQ-35: "Voltar ao foco" às 14:32 termina a pausa e vale como uso; repetir não muda nada', async (c) => {
  const { pausas } = await c.ate(em(14, 32));
  const d = await c.clicar('voltar', { pausa: pausas[0].id });
  assert.deepEqual([c.pausas(), c.fim(d)], [[pomodoro('14:30', '14:32')], '15:03']);
  assert.equal(c.contagem(d), 'Foco 2 de 2. Faltam 31:00 para terminar.');
  assert.equal(c.linhas('SELECT sinal_em FROM cronometro')[0].sinal_em.slice(11), '14:32:00');
  c.sim.hora = em(14, 32, 10).getTime();
  for (const pausa of [pausas[0].id, 0]) await c.clicar('voltar', { pausa });
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:32')]);
  assert.equal(c.situacao(await c.ate(em(15, 3))), 'terminado');
});

caso('E07-REQ-35: "Voltar ao foco" no segundo em que a pausa começou: fica uma linha de 0 s, e a pausa não volta', async (c) => {
  await c.passar(em(14, 30));
  const d = await c.clicar('voltar', { pausa: 1 });
  assert.deepEqual([c.contagem(d), c.fim(d)], ['Foco 2 de 2. Faltam 31:00 para terminar.', '15:01']);
  assert.equal(c.situacao(await c.ate(em(15, 0, 59))), 'contando');
  assert.equal(c.situacao(await c.ate(em(15, 1))), 'terminado');
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:30')]);
});

caso('E07-REQ-35: 0 vale pela pausa em curso; id de outra, corpo inválido, foco e outro bloco não mudam nada', async (c) => {
  await c.passar(em(14, 29));
  await c.clicar('voltar', { pausa: 0 });
  assert.deepEqual(c.pausas(), []);
  // Sem nenhuma leitura entre a troca e o clique: a do próprio clique grava a pausa.
  c.sim.cenario.falha = true;
  await c.passar(em(14, 30, 20));
  assert.deepEqual(c.pausas(), []);
  await c.clicar('voltar', { pausa: 99 });
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
  for (const pausa of [undefined, '0', null, 1.5]) assert.equal((await c.chamar('POST', 'proximo/voltar', { ...c.bloco, pausa })).status, 400);
  assert.equal((await c.chamar('POST', 'proximo/voltar', { ...c.bloco, id: 99, pausa: 0 })).corpo.aviso, 'cronometroMudou');
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
  await c.clicar('voltar', { pausa: 0 });
  assert.deepEqual(c.pausas(), [['pomodoro', '14:30:00', '14:30:20', 0]]);
});

caso('E07-REQ-34: "Pausar" e "Continuar" atrasados durante a pausa: nada muda, sem aviso', async (c) => {
  await c.passar(em(14, 31));
  for (const acao of ['pausar', 'continuar']) assert.equal(c.situacao(await c.clicar(acao)), 'descanso');
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
});

caso('E07-REQ-36: sem uso das 14:30 às 14:50: inatividade desde o fim da pausa, e termina às 15:21', async (c) => {
  c.ausente(em(14, 30), em(14, 50));
  const d = await c.ate(em(14, 50));
  assert.deepEqual([c.pausas(), c.fim(d)], [[pomodoro('14:30', '14:35'), inatividade('14:35', '14:50')], '15:21']);
  assert.equal(c.situacao(await c.ate(em(15, 21))), 'terminado');
});

caso('E07-REQ-31/17/18: sem uso das 14:20 às 14:27: o foco continua de onde parou, e o registro tem 56 sem ajuste', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  await c.passar(em(14, 40));
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:27'), pomodoro('14:37', '14:42')]);
  assert.equal(c.fim(await c.ver()), '15:13');
  assert.equal(c.situacao(await c.ate(em(15, 13))), 'terminado');
  assert.equal(await c.registrar(56), 'Pausas: 5 min do Pomodoro e 7 min por inatividade.');
  assert.deepEqual(c.tempos(), [56, 0]);
});

caso('E07-REQ-34: a mesma ausência devolvida às 14:28: pausa na hora de sempre, e fim às 15:06', async (c) => {
  c.ausente(em(14, 20), em(14, 27));
  await c.passar(em(14, 28));
  await c.devolver();
  assert.equal(c.fim(await c.ate(em(14, 40))), '15:06');
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:27', 1), pomodoro('14:30', '14:35')]);
});

caso('E07-REQ-34: sem uso das 14:20 às 14:35, devolvido às 14:36: a pausa começa no clique; devolver de novo não muda nada', async (c) => {
  c.ausente(em(14, 20), em(14, 35));
  await c.passar(em(14, 36));
  const d = await c.devolver();
  const pausas = [inatividade('14:20', '14:35', 1), pomodoro('14:36', '14:41')];
  assert.deepEqual([c.pausas(), c.fim(d), c.situacao(d)], [pausas, '15:06', 'descanso']);
  await c.devolver();
  assert.deepEqual(c.pausas(), pausas);
  assert.equal(c.situacao(await c.ate(em(15, 6))), 'terminado');
  assert.deepEqual(c.pausas(), pausas);
});

caso('E07-REQ-32/34/18: devolver às 14:51: faltam 10 min, e ainda há pausa', async (c) => {
  c.ausente(em(14, 20), em(14, 51));
  await c.passar(em(14, 51));
  const d = await c.devolver();
  assert.deepEqual([c.minutos(d), c.fim(d)], [46, '15:06']);
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:51', 1), pomodoro('14:51', '14:56')]);
  await c.passar(em(15, 6));
  assert.equal(await c.registrar(56), 'Pausas: 5 min do Pomodoro.');
});

caso('E07-REQ-32/34/18: devolver às 14:56: o foco segue, com uma pausa de 0 s no banco e nada no resumo', async (c) => {
  c.ausente(em(14, 20), em(14, 56));
  await c.passar(em(14, 56));
  const d = await c.devolver();
  assert.deepEqual([c.minutos(d), c.contagem(d), c.fim(d)], [51, SEM_PAUSA, '15:01']);
  const pausas = [inatividade('14:20', '14:56', 1), pomodoro('14:56', '14:56')];
  assert.deepEqual(c.pausas(), pausas);
  assert.equal(c.situacao(await c.ate(em(15, 1))), 'terminado');
  assert.deepEqual(c.pausas(), pausas);
  assert.equal(await c.registrar(56), '');
});

caso('E07-REQ-32/34/18: devolver às 15:03: termina na hora, com uma pausa de 0 s no banco e nada no resumo', async (c) => {
  c.ausente(em(14, 20), em(15, 3));
  await c.passar(em(15, 3));
  const d = await c.devolver();
  assert.deepEqual([c.minutos(d), c.situacao(d)], [56, 'terminado']);
  await c.passar(em(15, 30));
  assert.equal(await c.registrar(56), '');
  assert.deepEqual(c.pausas(), [inatividade('14:20', '15:03', 1), pomodoro('15:03', '15:03')]);
});

caso('E07-REQ-34: 60 min, devolver às 14:40: passou de uma troca, e a outra vem na hora', async (c) => {
  c.ausente(em(14, 20), em(14, 40));
  await c.passar(em(14, 40));
  await c.devolver();
  assert.equal(c.contagem(await c.ate(em(14, 45))), 'Foco 2 de 3. Faltam 15:00 para a pausa.');
  const d = await c.ate(em(15, 14, 59));
  assert.equal(c.situacao(d), 'contando');
  assert.deepEqual(c.pausas().slice(1), [pomodoro('14:40', '14:45'), pomodoro('15:00', '15:05')]);
  assert.equal(c.minutos(await c.ate(em(15, 15))), 60);
}, 60);

caso('E07-REQ-34/18: 60 min, devolver às 14:55: uma pausa vale pelas duas trocas', async (c) => {
  c.ausente(em(14, 20), em(14, 55));
  await c.passar(em(14, 55));
  await c.devolver();
  const d = await c.ate(em(15, 0));
  assert.deepEqual([c.contagem(d), c.fim(d)], ['Foco 3 de 3. Faltam 10:00 para terminar.', '15:10']);
  assert.equal(c.situacao(await c.ate(em(15, 10))), 'terminado');
  assert.deepEqual(c.pausas().slice(1), [pomodoro('14:55', '15:00')]);
  assert.equal(await c.registrar(60), 'Pausas: 5 min do Pomodoro.');
}, 60);

caso('E07-REQ-34/18: 60 min, devolver às 14:56: sem pausa, com uma só linha de 0 s', async (c) => {
  c.ausente(em(14, 20), em(14, 56));
  await c.passar(em(14, 56));
  const d = await c.devolver();
  assert.deepEqual([c.contagem(d), c.fim(d)], ['Foco 3 de 3. Faltam 09:00 para terminar.', '15:05']);
  assert.equal(c.situacao(await c.ate(em(15, 5))), 'terminado');
  assert.deepEqual(c.pausas().slice(1), [pomodoro('14:56', '14:56')]);
}, 60);

caso('E07-REQ-32/34: 30 min, devolver às 14:33: um foco só, nenhuma pausa do Pomodoro', async (c) => {
  c.ausente(em(14, 20), em(14, 33));
  await c.passar(em(14, 33));
  const d = await c.devolver();
  assert.deepEqual([c.minutos(d), c.fim(d), c.contagem(d)], [28, '14:35', 'Faltam 02:00 para terminar.']);
  await c.passar(em(14, 40));
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:33', 1)]);
}, 30);

caso('E07-REQ-34: salvar às 14:36, corrigir e devolver não gravam nada do Pomodoro; "Continuar" às 14:40 começa a pausa', async (c) => {
  c.ausente(em(14, 20), em(14, 40));
  await c.passar(em(14, 36));
  await c.registrar(15);
  await c.corrigir();
  const antes = await c.devolver();
  assert.equal(c.contagem(antes), 'Cronômetro pausado por você às 14:36. Faltam 25:00.');
  assert.deepEqual([c.paradoEm(), c.pausas()], ['14:36:00', [inatividade('14:20', '14:36', 1)]]);
  await c.passar(em(14, 40));
  const d = await c.clicar('continuar');
  assert.deepEqual(c.pausas().slice(1), [['manual', '14:36:00', '14:40:00', 0], pomodoro('14:40', '14:45')]);
  assert.equal(c.fim(d), '15:10');
});

caso('E07-REQ-34: o mesmo salvando às 14:56: a linha de 0 s só às 15:00, em "Continuar"', async (c) => {
  c.ausente(em(14, 20), em(15, 0));
  await c.passar(em(14, 56));
  await c.registrar(15);
  await c.corrigir();
  await c.devolver();
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:56', 1)]);
  await c.passar(em(15, 0));
  const d = await c.clicar('continuar');
  assert.deepEqual([c.contagem(d), c.fim(d)], [SEM_PAUSA, '15:05']);
  assert.deepEqual(c.pausas().slice(1), [['manual', '14:56:00', '15:00:00', 0], pomodoro('15:00', '15:00')]);
});

caso('E07-REQ-34: o mesmo salvando às 15:03: fica terminado com 56, sem pausa do Pomodoro', async (c) => {
  c.ausente(em(14, 20), em(15, 3));
  await c.passar(em(15, 3));
  await c.registrar(15);
  await c.corrigir();
  const d = await c.devolver();
  assert.deepEqual([c.situacao(d), c.minutos(d)], ['terminado', 56]);
  await c.clicar('continuar');
  assert.deepEqual(c.pausas(), [inatividade('14:20', '15:03', 1)]);
});

caso('E07-REQ-34: devolver com o relógio um minuto atrasado: a pausa começa no fim da última, nunca antes', async (c) => {
  c.ausente(em(14, 20), em(14, 35));
  await c.passar(em(14, 35));
  c.sim.hora = em(14, 34).getTime();
  await c.devolver();
  assert.deepEqual(c.pausas(), [inatividade('14:20', '14:35', 1), pomodoro('14:35', '14:40')]);
});

caso('E07-REQ-34: o mesmo com menos de 10 min por contar: a linha de 0 s também', async (c) => {
  c.ausente(em(14, 25), em(14, 54));
  await c.passar(em(14, 54));
  c.sim.hora = em(14, 53).getTime();
  await c.devolver();
  assert.deepEqual(c.pausas(), [inatividade('14:25', '14:54', 1), pomodoro('14:54', '14:54')]);
});

caso('E07-REQ-34: relógio 1 h atrasado durante a pausa, e depois certo: volta à mesma pausa', async (c) => {
  await c.passar(em(14, 31));
  for (const [h, m] of [[13, 31], [13, 0], [13, 50]] as const) {
    c.sim.hora = em(h, m).getTime();
    assert.ok(c.minutos(await c.ver()) >= 0);
  }
  c.sim.hora = em(14, 32).getTime();
  const d = await c.ver();
  assert.deepEqual([c.situacao(d), c.minutos(d), c.pausas()], ['descanso', 25, [pomodoro('14:30', '14:35')]]);
  assert.equal(c.situacao(await c.ate(em(15, 6))), 'terminado');
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
});

caso('E07-REQ-34: abrir a tela não grava a troca só por causa do relógio; o estado já serve para mostrá-la', async (c) => {
  await c.passar(em(14, 29, 59));
  c.sim.cenario.falha = true;
  const d = await c.ate(em(14, 30, 10));
  assert.deepEqual([c.pausas(), d.pausas], [[], []]);
  assert.equal(c.contagem(d), 'Pausa. O foco volta sozinho em 04:50.');
});

caso('E07-REQ-17/30: registrar às 14:30:10 a pausa que nenhuma leitura gravou: ela entra e termina ali', async (c) => {
  await c.passar(em(14, 29, 59));
  c.sim.cenario.falha = true;
  await c.passar(em(14, 30, 10));
  await c.registrar(25);
  assert.deepEqual([c.pausas(), c.paradoEm()], [[['pomodoro', '14:30:00', '14:30:10', 0]], '14:30:10']);
  assert.deepEqual(c.tempos(), [25, 0]);
});

caso('E07-REQ-17/19: salvar às 14:32 corta a pausa; corrigir às 14:33 e continuar às 14:40 leva ao foco seguinte', async (c) => {
  await c.passar(em(14, 32));
  await c.registrar(25);
  assert.deepEqual([c.pausas(), c.paradoEm()], [[pomodoro('14:30', '14:32')], '14:32:00']);
  await c.passar(em(14, 33));
  assert.equal(c.contagem(await c.corrigir()), 'Cronômetro pausado por você às 14:32. Faltam 31:00.');
  await c.passar(em(14, 40));
  const d = await c.clicar('continuar');
  assert.deepEqual([c.contagem(d), c.fim(d)], ['Foco 2 de 2. Faltam 31:00 para terminar.', '15:11']);
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:32'), ['manual', '14:32:00', '14:40:00', 0]]);
  assert.equal(c.situacao(await c.ate(em(15, 11))), 'terminado');
  assert.equal(c.pausas().length, 2);
});

caso('E07-REQ-31/09: pausado às 14:20, visto e continuado no dia seguinte: o dia na pausa e no fim previsto', async (c) => {
  await c.passar(em(14, 20));
  await c.clicar('pausar');
  assert.equal(c.contagem(await c.ate(em(9, 0, 0, 1))), 'Cronômetro pausado por você ontem, às 14:20. Faltam 41:00.');
  await c.passar(em(23, 45, 0, 1));
  await c.clicar('continuar');
  const fim = 'Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã.';
  const foco = await c.ate(em(23, 50, 0, 1));
  assert.deepEqual([c.situacao(foco), c.horario(foco)], ['contando', fim]);
  const pausa = await c.ate(em(23, 56, 0, 1));
  assert.deepEqual([c.situacao(pausa), c.horario(pausa)], ['descanso', fim]);
});

caso('BUG-04: app fechado às 14:28 e reaberto às 16:00 com a leitura falhando: a pausa do Pomodoro, e pausado desde 14:35 com 25 min', async (c) => {
  await c.passar(em(14, 28));
  c.sim.cenario.falha = true;
  const d = await c.reabrir(em(16, 0));
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35'), inatividade('14:35', null)]);
  assert.equal(c.contagem(d), 'Cronômetro pausado: sem uso do computador desde 14:35. Faltam 31:00.');
  assert.equal(c.minutos(d), 25);
});

caso('BUG-08: todas as leituras falham do começo ao fim: a pausa do Pomodoro na hora, e termina às 15:06 com 56', async (c) => {
  c.sim.cenario.falha = true;
  const d = await c.ate(em(15, 6));
  assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
  assert.deepEqual([c.situacao(d), c.minutos(d)], ['terminado', 56]);
});

for (const [uso, queda] of [[em(14, 29), em(14, 39, 59)], [em(14, 24, 45), em(14, 29, 44)]] as const) {
  const [de, desde] = [uso, queda].map((d) => agoraLocal(d).slice(11));
  caso(`BUG-41/47: uso até ${de}, e tudo falha desde ${desde}: só a pausa do Pomodoro, na hora, e termina às 15:06 com 56`, async (c) => {
    c.ausente(uso, em(23, 0));
    await c.passar(new Date(queda.getTime() - 1000));
    c.sim.cenario.falha = true;
    assert.equal(c.situacao(await c.ate(em(15, 5, 59))), 'contando');
    const d = await c.ate(em(15, 6));
    assert.deepEqual(c.pausas(), [pomodoro('14:30', '14:35')]);
    assert.deepEqual([c.situacao(d), c.minutos(d)], ['terminado', 56]);
  });
}

caso('BUG-47/48: fechado às 14:22, uso até 14:26, reaberto às 14:45 com falha: a leitura certa põe a pausa do Pomodoro e muda o começo da provisória', async (c) => {
  await c.passar(em(14, 22));
  c.ausente(em(14, 26), em(14, 50));
  c.sim.cenario.falha = true;
  const [provisoria] = (await c.reabrir(em(14, 45))).pausas;
  assert.deepEqual(c.pausas(), [inatividade('14:22', null)]);
  c.sim.cenario.falha = false;
  const { pausas } = await c.ate(em(14, 45, 30));
  assert.deepEqual(pausas.map((p) => [p.tipo, p.inicio.slice(11), p.fim?.slice(11) ?? null]), [['pomodoro', '14:30:00', '14:35:00'], ['inatividade', '14:35:00', null]]);
  assert.equal(pausas[1].id, provisoria.id);
  assert.equal(c.contagem(await c.ate(em(14, 51))), 'Foco 2 de 2. Faltam 30:00 para terminar.');
});

caso('BUG-28: 60 min com pausa sua de 14:10 a 14:40: as duas pausas do Pomodoro às 15:00 e às 15:30, e fim às 15:45 com 60', async (c) => {
  await c.passar(em(14, 10));
  await c.clicar('pausar');
  await c.passar(em(14, 40));
  assert.equal(c.fim(await c.clicar('continuar')), '15:45');
  assert.equal(c.situacao(await c.ate(em(15, 44, 59))), 'contando');
  const d = await c.ate(em(15, 45));
  assert.deepEqual(c.pausas().slice(1), [pomodoro('15:00', '15:05'), pomodoro('15:30', '15:35')]);
  assert.deepEqual([c.situacao(d), c.minutos(d)], ['terminado', 60]);
}, 60);

caso('INV-10: 56 min em Pomodoro, registrados no fim: "Minhas entregas" soma 56, sem a pausa', async (c) => {
  await c.passar(em(15, 6));
  assert.equal(await c.registrar(56), 'Pausas: 5 min do Pomodoro.');
  const { semana } = (await c.chamar('GET', 'entregas')).corpo;
  assert.equal(semana.ativo + semana.passivo, 56);
});
