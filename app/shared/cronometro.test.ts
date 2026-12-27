// Histórias 7.1 a 7.3: contas e textos do cronômetro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aplicarFalha,
  aplicarLeitura,
  avisoPomodoro,
  comPausasDaHora,
  contado,
  falta,
  fimDoCronometro,
  minutosContados,
  minutosNaHora,
  pausaADevolver,
  pausaDoClique,
  proximaLeitura,
  proximaMudanca,
  proximoMinuto,
  situacao,
  somarPausas,
  textoContagem,
  textoDevolvidos,
  textoFocos,
  textoHorarioCronometro,
  textoNotificacaoFim,
  textoNotificacaoPausa,
  textoNotificacaoVolta,
  textoPausas,
  textoSituacao,
  textoTerminado,
  textoVolta,
  tituloCronometro,
  type Cronometro,
  type Pausa,
} from './cronometro.ts';
import { agoraLocal } from './cadastro.ts';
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

test('BUG-14/16/17: minutos contados numa hora passada, com as pausas conhecidas hoje', () => {
  const as1450 = em(24, 14, 50);
  assert.equal(minutosNaHora(cron(), B, as1450), 45);
  // A ausência descoberta depois diminui; as pausas e a parada que vieram depois, não.
  for (const c of [PAUSADO, as1420(24, '14:51:00')]) assert.equal(minutosNaHora(c, B, as1450), 15);
  assert.equal(minutosNaHora(cron(pausa(iso(24, '14:52:00'), iso(24, '14:55:00'))), B, as1450), 45);
  assert.equal(minutosNaHora(cron(pausa(iso(24, '14:52:00'))), B, as1450), 45);
  assert.equal(minutosNaHora({ ...cron(), paradoEm: iso(24, '14:55:00') }, B, as1450), 45);
  assert.equal(minutosNaHora({ ...cron(), paradoEm: iso(24, '14:40:00') }, B, as1450), 35);
  // Devolvida, volta a contar.
  assert.equal(minutosNaHora(cron(pausa(iso(24, '14:20:00'), iso(24, '14:40:00'), { tipo: 'inatividade', devolvida: true })), B, as1450), 45);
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

test('BUG-04/05/06/08/12: a leitura que falhou: abre a pausa com 5 min, nunca termina uma, e só sem detecção vale como uso', () => {
  const falha = (c: Cronometro, sinal: string, quando: Date, semDeteccao = false) => aplicarFalha(c, B, iso(24, sinal), quando, semDeteccao, null);
  const abre = { sinalEm: iso(24, '14:20:00'), novas: [{ tipo: 'inatividade', inicio: iso(24, '14:20:00'), fim: null }] };
  for (const sem of [false, true]) {
    assert.deepEqual(falha(cron(), '14:20:00', em(24, 14, 25), sem), abre);
    assert.deepEqual(falha(cron(), '14:20:00', em(24, 16, 0), sem), abre);
    // Pausado, por inatividade ou pelo usuário, ou parado pelo registro: nada muda.
    for (const c of [cron(inatividade(iso(24, '14:20:00'), null)), PAUSADO, { ...cron(), paradoEm: iso(24, '14:20:00') }]) {
      assert.equal(falha(c, '14:20:00', em(24, 14, 40), sem), null);
    }
  }
  assert.equal(falha(cron(), '14:20:00', em(24, 14, 24, 59)), null);
  assert.deepEqual(falha(cron(), '14:20:00', em(24, 14, 24, 59), true), { sinalEm: iso(24, '14:24:59'), novas: [] });
  // Mede do fim da última pausa.
  assert.equal(falha(as1420(24, '14:27:00'), '14:20:00', em(24, 14, 31, 59)), null);
  assert.deepEqual(falha(as1420(24, '14:27:00'), '14:20:00', em(24, 14, 32))!.novas, [{ tipo: 'inatividade', inicio: iso(24, '14:27:00'), fim: null }]);
  // Começado na 7.1.
  assert.equal(falha(cron(), '14:05:00', em(24, 14, 50)), null);
  assert.deepEqual(falha(cron(), '14:05:00', em(24, 14, 51), true), { sinalEm: iso(24, '14:51:00'), novas: [] });
});

test('BUG-39/40/41/42/43: a leitura que falhou só pausa com 5 min também desde a leitura anterior', () => {
  const falha = (quando: Date, anterior: Date | null, semDeteccao = false) => aplicarFalha(cron(), B, iso(24, '14:20:00'), quando, semDeteccao, anterior);
  const as = (min: number, s = 0) => em(24, 14, min, s);
  const abre = { sinalEm: iso(24, '14:20:00'), novas: [{ tipo: 'inatividade', inicio: iso(24, '14:20:00'), fim: null }] };
  for (const sem of [false, true]) {
    assert.deepEqual(falha(as(25), null, sem), abre);
    assert.deepEqual(falha(as(40), as(35), sem), abre);
  }
  assert.equal(falha(as(39, 59), as(35)), null);
  // Sem detecção, a hora vale como uso, e o trecho das falhas não vira pausa.
  assert.deepEqual(falha(as(39, 59), as(35), true), { sinalEm: iso(24, '14:39:59'), novas: [] });
});

test('BUG-43 / D93: a leitura que falha no segundo do início, sem detecção, não grava o valor reservado', () => {
  assert.deepEqual(aplicarFalha(cron(), B, iso(24, '14:04:59'), em(24, 14, 5), true, null), { sinalEm: iso(24, '14:04:59'), novas: [] });
});

test('BUG-53: um clique com o relógio atrasado termina a pausa aberta, e nunca a corrige', () => {
  const c = cron(inatividade(iso(24, '14:20:00'), null));
  for (const quando of [em(24, 14, 22), em(24, 14, 26)]) {
    const m = aplicarLeitura(c, B, iso(24, '14:10:00'), quando, quando)!;
    assert.deepEqual([m.fechar, m.corrigir], [agoraLocal(quando), undefined]);
  }
});

// Pomodoro (história 7.3) ---------------------------------------------------------

const pomo = (...pausas: Pausa[]): Cronometro => ({ modo: 'pomodoro', focoMin: 25, pausaMin: 5, paradoEm: null, pausas });
const h = (min: number, s = 0) => em(24, 14, min, s);
const p24 = (tipo: Pausa['tipo'], de: string, ate: string | null, resto: Partial<Pausa> = {}) =>
  pausa(iso(24, de), ate && iso(24, ate), { tipo, ...resto });

test('E07-REQ-31/32/33: a divisão de cada duração, com o texto sob a opção, e as trocas que ela dá', () => {
  const UM = 'Este bloco cabe em um foco só, sem pausa.';
  const dois = (a: number, b: number) => `2 focos, de ${a} e ${b} min, com pausa de 5 min entre eles.`;
  for (const [duracao, texto, pausas] of [
    [15, UM, 0],
    [34, UM, 0],
    [35, dois(25, 10), 1],
    [45, dois(25, 20), 1],
    [50, dois(25, 25), 1],
    [56, dois(25, 31), 1],
    [59, dois(25, 34), 1],
    [60, '3 focos, de 25, 25 e 10 min, com pausas de 5 min entre eles.', 2],
  ] as const) {
    const b = { ...B, duracao };
    assert.equal(textoFocos(duracao), texto);
    assert.deepEqual(fimDoCronometro(pomo(), b), new Date(2026, 11, 24, 14, 5 + duracao + 5 * pausas), String(duracao));
    assert.equal(comPausasDaHora(pomo(), b, em(24, 20, 0)).pausas.length, pausas);
    assert.equal(contado(pomo(), b, em(24, 20, 0)), duracao * 60);
  }
});

test('E07-REQ-05/09/34: foco, pausa e segundo foco: textos, títulos e fim previsto', () => {
  for (const [quando, texto, titulo, status] of [
    [h(17, 30), 'Foco 1 de 2. Faltam 12:30 para a pausa.', '13 min · Studly', 'Foco 1 de 2.'],
    [h(30, 50), 'Pausa. O foco volta sozinho em 04:10.', 'Pausa · Studly', 'Pausa de 5 min.'],
    [h(35, 1), 'Foco 2 de 2. Faltam 30:59 para terminar.', '31 min · Studly', 'Foco 2 de 2.'],
  ] as const) {
    assert.equal(textoContagem(pomo(), B, quando), texto);
    assert.equal(tituloCronometro(pomo(), B, quando), titulo);
    assert.equal(textoSituacao(pomo(), B, quando), status);
    assert.equal(textoHorarioCronometro(pomo(), B, quando), 'Começou às 14:05. Fim previsto: 15:06.');
  }
  assert.equal(situacao(pomo(), B, h(29, 59)), 'contando');
  assert.equal(situacao(pomo(), B, h(30)), 'descanso');
  assert.equal(situacao(pomo(), B, h(34, 59)), 'descanso');
  assert.equal(situacao(pomo(), B, h(35)), 'contando');
  assert.equal(situacao(pomo(), B, em(24, 15, 5, 59)), 'contando');
  assert.equal(situacao(pomo(), B, em(24, 15, 6)), 'terminado');
});

test('E07-REQ-34: um foco só: os textos do modo simples', () => {
  const b = { ...B, duracao: 30 };
  assert.equal(textoContagem(pomo(), b, h(15)), 'Faltam 20:00 para terminar.');
  assert.equal(tituloCronometro(pomo(), b, h(15)), '20 min · Studly');
  assert.equal(textoSituacao(pomo(), b, h(15)), 'Cronômetro contando.');
  assert.equal(textoSituacao(cron(), B, h(15)), 'Cronômetro contando.');
  assert.equal(textoSituacao(PAUSADO, B, h(25)), 'Cronômetro pausado.');
});

test('E07-REQ-34: a tela acorda em cada minuto e em cada troca, também com o relógio atrás de uma pausa já gravada', () => {
  assert.deepEqual(proximoMinuto(pomo(), B, h(29, 10)), h(30));
  assert.deepEqual(proximoMinuto(pomo(), B, h(30)), h(35));
  assert.deepEqual(proximoMinuto(pomo(), B, h(35)), h(36));
  assert.deepEqual(proximaMudanca(pomo(), B, h(10)), h(30));
  assert.deepEqual(proximaMudanca(pomo(), B, h(31)), h(35));
  assert.deepEqual(proximaMudanca(pomo(), B, h(35)), em(24, 15, 6));
  assert.equal(proximaMudanca(pomo(), B, em(24, 15, 6)), null);
  // Sessenta minutos, com o servidor parado desde antes da primeira troca.
  assert.deepEqual(proximaMudanca(pomo(), { ...B, duracao: 60 }, h(40)), em(24, 15, 0));
  const doClique = pomo(p24('inatividade', '14:20:00', '14:35:00', { devolvida: true }), p24('pomodoro', '14:36:05', '14:41:05', { id: 2 }));
  assert.deepEqual(proximoMinuto(doClique, B, h(36, 3)), h(36, 5));
  assert.deepEqual(proximaMudanca(doClique, B, h(36, 3)), h(36, 5));
  assert.equal(proximaMudanca(pomo(p24('manual', '14:20:00', null)), B, h(25)), null);
});

test('E07-REQ-34: contado, situação e fim iguais com a pausa por gravar e já gravada', () => {
  const b = { ...B, duracao: 60 };
  for (let s = 0; s <= 72 * 60; s += 7) {
    const agora = new Date(h(5).getTime() + s * 1000);
    const gravado = comPausasDaHora(pomo(), b, agora);
    for (const conta of [contado, situacao, textoContagem, tituloCronometro, textoHorarioCronometro, proximoMinuto, proximaMudanca]) {
      assert.deepEqual(conta(gravado, b, agora), conta(pomo(), b, agora), `${conta.name} ${agora}`);
    }
  }
});

test('E07-REQ-34: devolver com o relógio atrasado: a pausa, também a de 0 s, não começa antes do início nem da última pausa', () => {
  const ate = (fim: string) => pomo(p24('inatividade', '14:20:00', fim, { devolvida: true }));
  assert.deepEqual(pausaDoClique(ate('14:35:00'), B, h(34)), { inicio: iso(24, '14:35:00'), fim: iso(24, '14:40:00') });
  assert.deepEqual(pausaDoClique(ate('14:56:00'), B, h(34)), { inicio: iso(24, '14:56:00'), fim: iso(24, '14:56:00') });
  assert.equal(pausaDoClique(pomo(), B, em(24, 13, 0)), null);
  assert.equal(pausaDoClique({ ...ate('14:35:00'), paradoEm: iso(24, '14:36:00') }, B, h(40)), null);
  assert.equal(pausaDoClique({ ...ate('14:35:00'), modo: 'simples' }, B, h(40)), null);
});

test('E07-REQ-34: devolver com 46 a 49 min contados em 60: uma pausa, um foco curto e outra pausa (D98)', () => {
  const c = pomo(p24('inatividade', '14:20:00', '14:53:00', { devolvida: true }), p24('pomodoro', '14:53:00', '14:58:00', { id: 2 }));
  assert.equal(textoContagem(c, { ...B, duracao: 60 }, h(58)), 'Foco 2 de 3. Faltam 02:00 para a pausa.');
  assert.equal(textoContagem(c, { ...B, duracao: 60 }, em(24, 15, 0)), 'Pausa. O foco volta sozinho em 05:00.');
});

const avisoDe = (c: Cronometro, agora: Date, b = B) => {
  const a = avisoPomodoro(c, b, agora);
  return a && [a.momento, a.notificacao && `${a.notificacao.titulo}: ${a.notificacao.texto}`];
};
test('E07-REQ-10: a troca automática avisa o começo e o fim; antes da hora, nada; por gravar, nada', () => {
  const c = pomo(p24('inatividade', '14:20:00', '14:27:00'), p24('pomodoro', '14:37:00', '14:42:00', { id: 2 }));
  assert.equal(avisoDe(c, h(36, 58)), null);
  assert.deepEqual(avisoDe(c, h(37)), ['pausa', 'Hora da pausa: 5 min de pausa. O foco volta às 14:42.']);
  assert.deepEqual(avisoDe(c, h(41, 58)), ['pausa', 'Hora da pausa: 5 min de pausa. O foco volta às 14:42.']);
  for (const quando of [h(42), h(43)]) assert.deepEqual(avisoDe(c, quando), ['foco', 'Fim da pausa: Foco 2 de 2, de 31 min.']);
  assert.equal(avisoDe(c, em(24, 15, 13)), null);
  assert.equal(avisoDe({ ...c, paradoEm: iso(24, '14:42:00') }, h(43)), null);
  assert.equal(avisoDe(pomo(), h(31)), null);
});

test('BUG-29: 60 min: a segunda troca, às 15:00, também avisa', () => {
  const c = pomo(p24('pomodoro', '14:30:00', '14:35:00'), p24('pomodoro', '15:00:00', '15:05:00', { id: 2 }));
  assert.deepEqual(avisoDe(c, h(60), { ...B, duracao: 60 }), ['pausa', 'Hora da pausa: 5 min de pausa. O foco volta às 15:05.']);
});

test('E07-REQ-10: pausa que um clique começou só avisa o fim, com o que falta do foco; a que ele encurtou não avisa', () => {
  const devolvidaAs = (volta: string, de: string, ate: string) =>
    pomo(p24('inatividade', '14:20:00', volta, { devolvida: true }), p24('pomodoro', de, ate, { id: 2 }));
  const as36 = devolvidaAs('14:35:00', '14:36:00', '14:41:00');
  assert.deepEqual(avisoDe(as36, h(36)), ['pausa', null]);
  // Com o aviso 60 s atrasado, o mesmo número.
  for (const quando of [h(41), h(42)]) assert.deepEqual(avisoDe(as36, quando), ['foco', 'Fim da pausa: Foco 2 de 2, de 25 min.']);
  const comSegundos = devolvidaAs('14:35:00', '14:36:20', '14:41:20');
  assert.deepEqual(avisoDe(comSegundos, h(41, 20)), ['foco', 'Fim da pausa: Foco 2 de 2, de 25 min.']);
  const sessenta = devolvidaAs('14:40:00', '14:40:00', '14:45:00');
  assert.deepEqual(avisoDe(sessenta, h(45), { ...B, duracao: 60 }), ['foco', 'Fim da pausa: Foco 2 de 3, de 15 min.']);
  assert.deepEqual(avisoDe(pomo(p24('pomodoro', '14:30:00', '14:32:00')), h(32)), ['foco', null]);
  assert.deepEqual(avisoDe(devolvidaAs('14:56:00', '14:56:00', '14:56:00'), h(56)), ['foco', null]);
});

test('E07-REQ-10: devolver com o contado exato de uma troca: a pausa é do clique, e só o fim dela avisa', () => {
  const b = { ...B, duracao: 60 };
  const c = pomo(p24('inatividade', '14:20:00', '14:55:00', { devolvida: true }), p24('pomodoro', '14:55:00', '15:00:00', { id: 2 }));
  assert.equal(contado(c, b, h(55)), 50 * 60);
  assert.deepEqual(avisoDe(c, h(55), b), ['pausa', null]);
  assert.deepEqual(avisoDe(c, em(24, 15, 0), b), ['foco', 'Fim da pausa: Foco 3 de 3, de 10 min.']);
});

test('E07-REQ-34: a próxima leitura é na hora da troca, também fora da grade de 30 s', () => {
  assert.deepEqual(proximaLeitura(pomo(), B, iso(24, '14:29:47'), h(29, 47), h(29, 50)), h(30));
});

test('E07-REQ-34: "Eu estava estudando" some quando a troca chega, mesmo ainda não gravada', () => {
  const inatividade = p24('inatividade', '14:20:00', '14:27:00');
  assert.deepEqual(pausaADevolver(pomo(inatividade), B, h(36, 59)), inatividade);
  assert.equal(pausaADevolver(pomo(inatividade), B, h(37)), null);
});

test('E07-REQ-03/34: as contas usam os minutos gravados com o cronômetro, e não os de hoje', () => {
  const c = { ...pomo(), focoMin: 20, pausaMin: 7 };
  assert.equal(situacao(c, B, h(24, 59)), 'contando');
  assert.equal(situacao(c, B, h(25)), 'descanso');
  assert.equal(textoSituacao(c, B, h(25)), 'Pausa de 7 min.');
  assert.equal(situacao(c, B, h(32)), 'contando');
  assert.deepEqual(fimDoCronometro(c, B), em(24, 15, 15));
});

test('E07-REQ-18: os três tipos de pausa no resumo, com o Pomodoro primeiro; a de 0 s não aparece', () => {
  assert.equal(textoPausas({ manual: 180, inatividade: 420, pomodoro: 300 }), 'Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas.');
  assert.equal(textoPausas({ inatividade: 420, pomodoro: 300 }), 'Pausas: 5 min do Pomodoro e 7 min por inatividade.');
  assert.equal(textoPausas({ pomodoro: 300 }), 'Pausas: 5 min do Pomodoro.');
  assert.equal(textoPausas(somarPausas([p24('pomodoro', '14:56:00', '14:56:00')])), '');
});

test('E07-REQ-34: na hora ou de uma vez, com usos sorteados: as mesmas pausas, sem sobreposição, e o contado nunca anda para trás', () => {
  // Gerador com semente: uma falha se repete.
  let x = 73;
  const sorteio = (ate: number) => ((x = (x * 48271) % 2147483647) % ate);
  let [comPomodoro, comInatividade] = [0, 0];
  for (let vez = 0; vez < 200; vez++) {
    const b = { ...B, duracao: 15 + sorteio(46) };
    const zero = h(5).getTime();
    const ausencias: [number, number][] = [];
    for (let t = zero; t < zero + 7200_000; ) {
      const de = t + sorteio(1500) * 1000;
      t = de + 1000 + sorteio(sorteio(2) ? 420 : 1700) * 1000;
      ausencias.push([de, t]);
    }
    const ausente = (t: number) => ausencias.find(([de, ate]) => de <= t && t < ate);
    /** Uma leitura em `t`, com o que o servidor grava. */
    const ler = (e: { c: Cronometro; sinal: string }, t: number) => {
      const m = aplicarLeitura(e.c, b, e.sinal, new Date(t), new Date(ausente(t)?.[0] ?? t))!;
      const pausas = e.c.pausas.map((p) => (p.fim === null && m.fechar ? { ...p, fim: m.fechar } : p));
      e.c = { ...e.c, pausas: [...pausas, ...m.novas.map((n, i) => ({ ...n, id: pausas.length + i + 1, devolvida: false }))] };
      e.sinal = m.sinalEm;
      return m;
    };
    const novo = () => ({ c: pomo(), sinal: iso(24, '14:04:59') });
    const [naHora, deUmaVez] = [novo(), novo()];
    let ultima: Date | null = null;
    let antes = 0;
    let jaLida: [number, number] | undefined;
    for (let t = zero; ; ) {
      const proxima = proximaLeitura(naHora.c, b, naHora.sinal, ultima, new Date(t));
      if (!proxima) break;
      t = Math.max(t, proxima.getTime());
      const agora = new Date(t);
      const suposto = contado(naHora.c, b, agora);
      const m = ler(naHora, t);
      ultima = agora;
      const agoraContado = contado(naHora.c, b, agora);
      if (!m.fechar && m.novas.every((n) => n.tipo === 'pomodoro')) assert.equal(agoraContado, suposto, `sorteio ${vez}`);
      // Só a pausa por inatividade desconta o que já tinha sido contado.
      if (!m.novas.some((n) => n.tipo === 'inatividade')) assert.ok(agoraContado >= antes, `sorteio ${vez}`);
      antes = agoraContado;
      // De cada ausência, só a primeira leitura, que traz a hora do último uso: o resto vem de uma vez, na volta.
      const nesta = ausente(t);
      if (!nesta || nesta !== jaLida) ler(deUmaVez, t);
      jaLida = nesta;
      const aberta = naHora.c.pausas.find((p) => p.fim === null);
      // Trinta minutos: só sairia dali com um clique.
      if (aberta && t - new Date(aberta.inicio).getTime() > 31 * 60_000 && !ausente(t)) break;
    }
    const pausas = naHora.c.pausas.map((p) => [p.tipo, p.inicio, p.fim]);
    if (!ausente(ultima!.getTime())) assert.deepEqual(deUmaVez.c.pausas.map((p) => [p.tipo, p.inicio, p.fim]), pausas, `sorteio ${vez}`);
    naHora.c.pausas.forEach((p, i, todas) => i && assert.ok(todas[i - 1].fim! <= p.inicio, `sorteio ${vez}`));
    if (pausas.some(([tipo]) => tipo === 'pomodoro')) comPomodoro++;
    if (pausas.some(([tipo]) => tipo === 'inatividade')) comInatividade++;
  }
  assert.ok(comPomodoro > 50 && comInatividade > 100, `${comPomodoro} ${comInatividade}`);
});

test('BUG-48: ausências sorteadas, nos dois modos: uma ou duas falhas ao reabrir deixam as mesmas pausas que reabrir só na leitura certa', () => {
  // Gerador com semente: uma falha se repete.
  let x = 48;
  const sorteio = (ate: number) => ((x = (x * 48271) % 2147483647) % ate);
  let [mudou, tirou, manteve] = [0, 0, 0];
  for (let vez = 0; vez < 400; vez++) {
    const b = { ...B, duracao: 15 + sorteio(46) };
    const zero = h(5).getTime();
    const ausencias: [number, number][] = [];
    for (let t = zero; t < zero + 10_800_000; ) {
      const de = t + sorteio(900) * 1000;
      t = de + 1000 + sorteio(sorteio(3) ? 1500 : 3000) * 1000;
      ausencias.push([de, t]);
    }
    interface Estado {
      c: Cronometro;
      sinal: string;
    }
    /** O que o servidor grava. */
    const gravar = (e: Estado, m: ReturnType<typeof aplicarLeitura>): Estado => {
      if (!m) return e;
      const { corrigir, fechar, novas, sinalEm } = m;
      const pausas = e.c.pausas
        .filter((p) => p.id !== corrigir?.id || corrigir.inicio !== null)
        .map((p) => (p.id === corrigir?.id ? { ...p, inicio: corrigir.inicio! } : p))
        .map((p) => (p.fim === null && fechar ? { ...p, fim: fechar } : p));
      const id = Math.max(0, ...pausas.map((p) => p.id));
      const todas = [...pausas, ...novas.map((n, i) => ({ ...n, id: id + i + 1, devolvida: false }))];
      return { c: { ...e.c, pausas: todas.sort((p, q) => (p.inicio < q.inicio ? -1 : p.inicio > q.inicio ? 1 : p.id - q.id)) }, sinal: sinalEm };
    };
    const ler = (e: Estado, t: number) => gravar(e, aplicarLeitura(e.c, b, e.sinal, new Date(t), new Date(ausencias.find(([de, ate]) => de <= t && t < ate)?.[0] ?? t)));
    const passar = (e: Estado, de: number, ate: number) => {
      let ultima: Date | null = null;
      for (let t = de; ; ) {
        const proxima = proximaLeitura(e.c, b, e.sinal, ultima, new Date(t));
        if (!proxima || proxima.getTime() > ate) return e;
        t = Math.max(t, proxima.getTime());
        ultima = new Date(t);
        e = ler(e, t);
      }
    };
    const fechou = zero + sorteio(2400) * 1000;
    // Metade reabre pouco depois dos 5 min, onde a leitura certa às vezes não dá pausa nenhuma.
    const reabriu = fechou + (sorteio(2) ? 300 + sorteio(240) : sorteio(2400)) * 1000;
    const falhas = 1 + sorteio(2);
    const certa = reabriu + falhas * 30_000;
    const antes = passar({ c: vez % 2 ? pomo() : cron(), sinal: iso(24, '14:04:59') }, zero, fechou);
    let comFalha = antes;
    for (let i = 0; i < falhas; i++) {
      const em = reabriu + i * 30_000;
      comFalha = gravar(comFalha, aplicarFalha(comFalha.c, b, comFalha.sinal, new Date(em), false, i ? new Date(em - 30_000) : null));
    }
    const vistas = ({ c }: Estado) => c.pausas.map((p) => [p.tipo, p.inicio, p.fim]);
    const provisoria = comFalha.c.pausas.find((p) => p.fim === null && !antes.c.pausas.some((q) => q.id === p.id && q.fim === null));
    const [a, d] = [ler(comFalha, certa), ler(antes, certa)];
    assert.deepEqual(vistas(a), vistas(d), `sorteio ${vez}`);
    assert.equal(a.sinal, d.sinal, `sorteio ${vez}`);
    if (provisoria) {
      const depois = a.c.pausas.find((p) => p.id === provisoria.id);
      if (!depois) tirou++;
      else if (depois.inicio !== provisoria.inicio) mudou++;
      else manteve++;
    }
  }
  assert.ok(mudou > 20 && tirou > 5 && manteve > 100, `${mudou} ${tirou} ${manteve}`);
});
