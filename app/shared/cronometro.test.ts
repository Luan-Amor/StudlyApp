// História 7.1: contas e textos do cronômetro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aplicarLeitura,
  contado,
  falta,
  fimDoCronometro,
  minutosContados,
  pausaADevolver,
  proximoMinuto,
  situacao,
  somarPausas,
  textoContagem,
  textoDevolvidos,
  textoHorarioCronometro,
  textoNotificacaoFim,
  textoNotificacaoPausa,
  textoNotificacaoVolta,
  textoPausas,
  textoTerminado,
  textoVolta,
  tituloCronometro,
  type Cronometro,
  type Pausa,
} from './cronometro.ts';
import { textoHorario } from './proximo.ts';
import { textoResumo, type Resumo } from './registro.ts';

/** Dia de dezembro de 2026. */
const em = (d: number, h: number, min: number, s = 0) => new Date(2026, 11, d, h, min, s);
const iso = (d: number, hora: string) => `2026-12-${d}T${hora}`;
const pausa = (inicio: string, fim: string | null = null, resto: Partial<Pausa> = {}): Pausa => ({ id: 1, tipo: 'manual', inicio, fim, devolvida: false, ...resto });
const cron = (...pausas: Pausa[]): Cronometro => ({ modo: 'simples', paradoEm: null, pausas });
const B = { iniciadoEm: iso(24, '14:05:00'), duracao: 56 };
const PAUSADO = cron(pausa(iso(24, '14:20:00')));
const as1420 = (d: number, h: string) => cron(pausa(iso(24, '14:20:00'), iso(d, h)));

test('E07-REQ-05: às 14:19:40, "Faltam 41:20 para terminar." e "42 min" no título', () => {
  assert.equal(textoContagem(cron(), B, em(24, 14, 19, 40)), 'Faltam 41:20 para terminar.');
  assert.equal(tituloCronometro(cron(), B, em(24, 14, 19, 40)), '42 min · Studly');
  assert.equal(tituloCronometro(cron(), B, em(24, 14, 20)), '41 min · Studly');
  assert.equal(tituloCronometro(PAUSADO, B, em(24, 14, 30)), 'Pausado · Studly');
  assert.equal(tituloCronometro(cron(), B, em(24, 15, 1)), 'Registrar bloco · Studly');
  assert.equal(textoContagem(cron(), { ...B, duracao: 60 }, em(24, 14, 5)), 'Faltam 60:00 para terminar.');
});

test('E07-REQ-06 a 09: pausar 14:20 e continuar 14:27: sem fim, depois 15:08, e termina com 56', () => {
  assert.equal(textoContagem(PAUSADO, B, em(24, 14, 25)), 'Cronômetro pausado por você às 14:20. Faltam 41:00.');
  assert.equal(fimDoCronometro(PAUSADO, B), null);
  assert.equal(proximoMinuto(PAUSADO, B, em(24, 14, 25)), null);
  assert.equal(textoHorarioCronometro(PAUSADO, B, em(24, 14, 25)), 'Começou às 14:05.');
  const c = as1420(24, '14:27:00');
  assert.equal(textoHorarioCronometro(c, B, em(24, 14, 27)), 'Começou às 14:05. Fim previsto: 15:08.');
  assert.deepEqual(fimDoCronometro(c, B), em(24, 15, 8));
  assert.deepEqual([falta(c, B, em(24, 15, 7, 59)), situacao(c, B, em(24, 15, 7, 59))], [1, 'contando']);
  assert.deepEqual([contado(c, B, em(24, 15, 8)), situacao(c, B, em(24, 15, 8))], [56 * 60, 'terminado']);
  assert.equal(textoTerminado(56), 'O cronômetro terminou com 56 min. Registre o bloco.');
  assert.equal(textoContagem(c, B, em(24, 15, 8)), '');
  assert.equal(textoHorarioCronometro(c, B, em(24, 15, 8)), 'Começou às 14:05.');
});

test('E07-REQ-06: a pausa das 14:20 vista no mesmo dia, em 25 e em 26: continua com 15 min contados, com o dia no texto', () => {
  for (const [d, quando] of [[24, 'às 14:20'], [25, 'ontem, às 14:20'], [26, 'em 24 de dezembro, às 14:20']] as const) {
    const agora = em(d, 23, 59, 59);
    assert.equal(contado(PAUSADO, B, agora), 15 * 60);
    assert.equal(textoContagem(PAUSADO, B, agora), `Cronômetro pausado por você ${quando}. Faltam 41:00.`);
  }
  // A virada, e o relógio atrasado (pausa "no futuro").
  assert.match(textoContagem(PAUSADO, B, em(25, 0, 0)), /por você ontem, às 14:20/);
  assert.equal(textoContagem(PAUSADO, B, em(24, 14, 10)), 'Cronômetro pausado por você às 14:20. Faltam 41:00.');
  assert.match(textoContagem(PAUSADO, B, em(23, 14, 10)), /por você às 14:20/);
});

test('E07-REQ-09: a pausa de 24, continuada em outro dia: "de amanhã" só até o dia virar', () => {
  const linha = (c: Cronometro, agora: Date) => textoHorarioCronometro(c, B, agora);
  const c = as1420(25, '23:50:00');
  assert.equal(linha(c, em(25, 23, 50)), 'Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã.');
  assert.equal(linha(c, em(26, 0, 0, 10)), 'Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31.');
  assert.equal(linha(as1420(25, '23:19:00'), em(25, 23, 19)), 'Começou ontem, às 14:05. Fim previsto: 00:00 de amanhã.');
  assert.equal(linha(as1420(26, '23:50:00'), em(26, 23, 50)), 'Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31 de amanhã.');
});

test('E07-REQ-09/04: bloco de hoje que termina amanhã: o mesmo texto com e sem cronômetro', () => {
  const b = { iniciadoEm: iso(24, '23:40:00'), duracao: 56 };
  for (const [agora, texto] of [
    [em(24, 23, 45), 'Começou às 23:40. Fim previsto: 00:36 do dia seguinte.'],
    [em(25, 0, 5), 'Começou ontem, às 23:40. Fim previsto: 00:36.'],
  ] as const) {
    assert.equal(textoHorarioCronometro(cron(), b, agora), texto);
    assert.equal(textoHorario(b.iniciadoEm, b.duracao, agora), texto);
  }
});

test('E07-REQ-07: relógio atrasado: conta 0, nunca negativo; de volta às 14:20, 15 min', () => {
  assert.equal(textoContagem(cron(), B, em(24, 13, 50)), 'Faltam 56:00 para terminar.');
  assert.equal(contado(cron(), B, em(24, 13, 50)), 0);
  assert.equal(contado(cron(), B, em(24, 14, 20)), 15 * 60);
  // No meio de uma pausa já fechada, só a parte que passou é descontada.
  assert.equal(contado(as1420(24, '14:27:00'), B, em(24, 14, 22)), 15 * 60);
});

test('E07-REQ-08: em segundos: começado às 14:05:40, falta 1 s às 15:01:39 e termina às 15:01:40', () => {
  const b = { iniciadoEm: iso(24, '14:05:40'), duracao: 56 };
  assert.equal(falta(cron(), b, em(24, 15, 1, 39)), 1);
  assert.equal(situacao(cron(), b, em(24, 15, 1, 40)), 'terminado');
  assert.equal(contado(cron(), b, em(24, 16, 0)), 56 * 60);
});

test('E07-REQ-15: minutos inteiros, no mínimo 1; o próximo minuto é quando o campo muda', () => {
  assert.equal(minutosContados(cron(), B, em(24, 14, 41, 59)), 36);
  assert.equal(minutosContados(cron(), B, em(24, 14, 5, 20)), 1);
  assert.deepEqual(proximoMinuto(cron(), B, em(24, 14, 41, 59)), em(24, 14, 42));
  assert.deepEqual(proximoMinuto(cron(), B, em(24, 14, 42)), em(24, 14, 43));
  assert.deepEqual(proximoMinuto(as1420(24, '14:27:30'), B, em(24, 14, 30)), em(24, 14, 30, 30));
  assert.equal(proximoMinuto(cron(), B, em(24, 15, 1)), null);
});

test('E07-REQ-19: parado pelo registro: conta até a hora de salvar, como pausa sua', () => {
  const c = { ...as1420(24, '14:27:00'), paradoEm: iso(24, '14:50:00') };
  assert.equal(textoContagem(c, B, em(24, 14, 55)), 'Cronômetro pausado por você às 14:50. Faltam 18:00.');
  assert.equal(minutosContados(c, B, em(25, 9, 0)), 38);
  assert.equal(situacao({ ...c, paradoEm: iso(24, '15:30:00') }, B, em(24, 15, 31)), 'terminado');
});

test('E07-REQ-07/17: pausa devolvida volta a contar e sai da soma', () => {
  const c = cron(pausa(iso(24, '14:20:00'), iso(24, '14:27:00'), { tipo: 'inatividade', devolvida: true }));
  assert.equal(contado(c, B, em(24, 14, 30)), 25 * 60);
  assert.deepEqual(somarPausas(c.pausas), {});
});

test('E07-REQ-10: texto da notificação do fim; sem assunto, só a matéria', () => {
  const b = { materia: 'Raciocínio Lógico', assunto: 'Porcentagem', duracao: 56 };
  assert.equal(textoNotificacaoFim(b), 'Raciocínio Lógico, Porcentagem: 56 min contados. Registre o resultado.');
  assert.equal(textoNotificacaoFim({ ...b, assunto: null }), 'Raciocínio Lógico: 56 min contados. Registre o resultado.');
});

test('E07-REQ-18: soma os segundos, arredonda ao minuto mais próximo e omite o zero; é a última frase do resumo', () => {
  const tres = [pausa(iso(24, '14:10:00'), iso(24, '14:10:50')), pausa(iso(24, '14:20:00'), iso(24, '14:21:40')), pausa(iso(24, '14:30:00'))];
  assert.deepEqual(somarPausas(tres), { manual: 150 });
  for (const [s, texto] of [[0, ''], [20, ''], [29, ''], [30, 'Pausas: 1 min suas.'], [149, 'Pausas: 2 min suas.'], [420, 'Pausas: 7 min suas.']] as const) {
    assert.equal(textoPausas({ manual: s }), texto);
  }
  const r: Resumo = { materia: 'M', assunto: 'A', dia: '2026-12-24', novas: 14, certas: 10, chutes: 0, consultadas: 0, diaConta: true, pausas: { manual: 420 } };
  assert.match(textoResumo(r, em(24, 15, 8)), /Hoje conta como dia estudado\. Pausas: 7 min suas\.$/);
  assert.match(textoResumo({ ...r, pausas: { manual: 20 } }, em(24, 15, 8)), /Hoje conta como dia estudado\.$/);
});

// História 7.2: inatividade --------------------------------------------------------

const inatividade = (inicio: string, fim: string | null = null, resto: Partial<Pausa> = {}) => pausa(inicio, fim, { tipo: 'inatividade', ...resto });

test('E07-REQ-25/29: pausa por inatividade aberta desde 24 de dezembro, vista em 24, 25 e 26', () => {
  const c = cron(inatividade(iso(24, '14:20:00')));
  for (const [d, desde] of [[24, '14:20'], [25, 'ontem, às 14:20'], [26, '24 de dezembro, às 14:20']] as const) {
    assert.equal(textoContagem(c, B, em(d, 16, 0)), `Cronômetro pausado: sem uso do computador desde ${desde}. Faltam 41:00.`);
  }
  assert.equal(tituloCronometro(c, B, em(24, 16, 0)), 'Pausado · Studly');
  assert.equal(textoHorarioCronometro(c, B, em(24, 16, 0)), 'Começou às 14:05.');
});

test('E07-REQ-26: depois da volta, vista em 24, 25 e 26; e a pausa que virou o dia', () => {
  const p = inatividade(iso(24, '14:20:00'), iso(24, '14:27:00'));
  for (const [d, periodo] of [[24, ', das'], [25, ' ontem, das'], [26, ' em 24 de dezembro, das']] as const) {
    assert.equal(textoVolta(p, em(d, 14, 28)), `Você ficou 7 min sem usar o computador${periodo} 14:20 às 14:27. Esse tempo não conta.`);
    // O botão continua lá.
    assert.equal(pausaADevolver(cron(p), { ...B, duracao: 60 * 72 }, em(d, 14, 28)), p);
  }
  const virou = inatividade(iso(24, '23:50:00'), iso(25, '00:10:00'));
  for (const [d, periodo] of [
    [25, 'de ontem, às 23:50, até hoje, às 00:10'],
    [26, 'de 24 de dezembro, às 23:50, até ontem, às 00:10'],
    [27, 'de 24 de dezembro, às 23:50, até 25 de dezembro, às 00:10'],
  ] as const) {
    assert.equal(textoVolta(virou, em(d, 0, 15)), `Você ficou 20 min sem usar o computador, ${periodo}. Esse tempo não conta.`);
  }
  // Relógio atrasado: o texto de hoje.
  assert.match(textoVolta(virou, em(24, 14, 0)), /computador, das 23:50 às 00:10\. /);
});

test('E07-REQ-28: a pausa que se pode devolver: a última, por inatividade, não devolvida, até terminar', () => {
  const [ab, fe] = [inatividade(iso(24, '14:20:00')), inatividade(iso(24, '14:20:00'), iso(24, '14:27:00'))];
  assert.equal(pausaADevolver(cron(ab), B, em(24, 18, 0)), ab);
  assert.equal(pausaADevolver(cron(fe), B, em(24, 15, 7, 59)), fe);
  assert.equal(pausaADevolver(cron(fe), B, em(24, 15, 8)), null);
  assert.equal(pausaADevolver({ ...cron(fe), paradoEm: iso(24, '14:50:00') }, B, em(24, 18, 0)), fe);
  assert.equal(pausaADevolver(cron({ ...fe, devolvida: true }), B, em(24, 14, 30)), null);
  assert.equal(pausaADevolver(cron(fe, pausa(iso(24, '14:30:00'))), B, em(24, 14, 31)), null);
  assert.equal(pausaADevolver(cron(), B, em(24, 14, 31)), null);
  assert.equal(textoDevolvidos(fe), '7 min devolvidos.');
  assert.equal(textoDevolvidos({ ...ab, fim: iso(24, '15:10:00') }), '50 min devolvidos.');
});

test('E07-REQ-10: notificação da pausa, com a data se começou antes do dia em que sai; e a da volta', () => {
  assert.equal(textoNotificacaoPausa(inatividade(iso(24, '23:50:00')), em(24, 23, 55)), 'Sem uso do computador desde 23:50. Esse tempo não conta.');
  assert.equal(
    textoNotificacaoPausa(inatividade(iso(24, '23:58:00')), em(25, 0, 3)),
    'Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta.',
  );
  assert.equal(
    textoNotificacaoVolta(inatividade(iso(24, '14:20:00'), iso(24, '14:27:00'))),
    '7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco.',
  );
});

test('E07-REQ-17/18: resumo com 7 min por inatividade e 3 do usuário; devolvida, só os 3', () => {
  const sua = pausa(iso(24, '14:30:00'), iso(24, '14:33:00'));
  const inat = inatividade(iso(24, '14:20:00'), iso(24, '14:27:00'));
  assert.equal(textoPausas(somarPausas([inat, sua])), 'Pausas: 7 min por inatividade e 3 min suas.');
  assert.equal(textoPausas(somarPausas([inat])), 'Pausas: 7 min por inatividade.');
  assert.equal(textoPausas(somarPausas([{ ...inat, devolvida: true }, sua])), 'Pausas: 3 min suas.');
});

test('E07-REQ-29: ausências sorteadas: as leituras de 30 em 30 s e as de uma vez no fim de cada ausência dão as mesmas pausas', () => {
  // Gerador fixo: a falha se repete.
  let semente = 7;
  const sorteio = (max: number) => (semente = (semente * 48271) % 2147483647) % max;
  const t0 = em(24, 14, 5).getTime();
  const hora = (s: number) => new Date(t0 + s * 1000);
  for (let vez = 0; vez < 400; vez++) {
    // Uso e ausência alternados, em múltiplos de 30 s, para a volta cair em uma leitura.
    const ausencias: [number, number][] = [];
    for (let s = 0; s < 5400; ) {
      const de = s + 30 * (1 + sorteio(30));
      s = de + 30 * (1 + sorteio(sorteio(4) ? 24 : 80));
      ausencias.push([de, s]);
    }
    const fim = ausencias.at(-1)![1] + 30;
    const rodar = (noFim: boolean) => {
      let [pausas, sinalEm]: [Pausa[], string] = [[], iso(24, '14:04:59')];
      for (let s = 0; s <= fim; s += 30) {
        const a = ausencias.find(([de, ate]) => de <= s && s < ate);
        if (noFim && a && s > a[0]) continue;
        const m = aplicarLeitura(cron(...pausas), B, sinalEm, hora(s), hora(a ? a[0] : s));
        if (!m) continue;
        sinalEm = m.sinalEm;
        if (m.fechar) pausas = pausas.map((p) => (p.fim === null ? { ...p, fim: m.fechar! } : p));
        pausas = [...pausas, ...m.novas.map((x) => inatividade(x.inicio, x.fim))];
      }
      return pausas;
    };
    assert.deepEqual(rodar(true), rodar(false), `vez ${vez}: ${JSON.stringify(ausencias)}`);
  }
});
