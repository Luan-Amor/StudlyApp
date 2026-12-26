// Registro do fim do bloco (histórias 4.2 e 4.3): grava ou corrige a sessão com a mudança no ciclo, ou
// nada, e conta os dias estudados. "Sessão" são os registros gravados de uma vez, um ou dois, com o mesmo início.
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal, dataValida, hojeLocal, type Cadastro } from '../shared/cadastro.ts';
import { minutosContados, somarPausas } from '../shared/cronometro.ts';
import type { AvisoProximo, PedidoCorrigir, PlanoBloco, Proximo } from '../shared/proximo.ts';
import {
  conferir,
  dividirMinutos,
  NOVAS_MIN,
  REFEITAS_VAZIO,
  TOPICO_SAIU,
  type Comeco,
  type ErrosRegistro,
  type Numeros,
  type PedidoRegistro,
  type Resumo,
} from '../shared/registro.ts';
import { situacaoDe } from './caderno.ts';
import { lerCadastro } from './cadastro.ts';
import { atualizarCiclo, devolverBloco, voltarCiclo } from './ciclo.ts';
import { lerCronometro, pararCronometro } from './cronometro.ts';
import { transacao } from './db/open.ts';
import { emAndamento, lerEstado, objeto, textoOuNulo } from './proximo.ts';

const digitado = (v: unknown) => textoOuNulo(v) || typeof v === 'number';
const COMECOS: unknown[] = ['leitura', 'resumo', 'direto', undefined] satisfies (Comeco | undefined)[];

function ehRegistro(v: unknown): v is PedidoRegistro {
  const p = objeto(v);
  return (
    Number.isInteger(p.id) &&
    textoOuNulo(p.iniciadoEm) &&
    [p.feitas, p.certas, p.chute, p.consulta, p.tempo].every(digitado) &&
    [p.refeitas, p.refeitasCertas].every((v) => v === undefined || digitado(v)) &&
    COMECOS.includes(p.comeco) &&
    (p.topico === null || Number.isInteger(p.topico)) &&
    (p.tempoContado === undefined || typeof p.tempoContado === 'boolean') &&
    (p.soConferir === undefined || typeof p.soConferir === 'boolean')
  );
}

function ehPlano(v: unknown): v is PlanoBloco {
  const p = objeto(v);
  const [duracao, leitura] = [p.duracao as number, p.leitura as number];
  return (
    Number.isInteger(duracao) &&
    duracao > 0 &&
    Number.isInteger(leitura) &&
    leitura >= 0 &&
    leitura <= duracao &&
    (p.dia === null || (typeof p.dia === 'string' && dataValida(p.dia)))
  );
}
function ehCorrigir(v: unknown): v is PedidoCorrigir {
  const p = objeto(v);
  return Number.isInteger(p.id) && typeof p.iniciadoEm === 'string' && (p.plano === null || ehPlano(p.plano));
}

interface Sessao {
  /** Nulo se o bloco foi apagado. */
  blocoId: number | null;
  /** O menor e o maior id dos registros dela. */
  de: number;
  ate: number;
  iniciadoEm: string;
  assuntoId: number;
  topicoId: number | null;
  comeco: Comeco;
  /** 0 ou 1. */
  revisao: number;
  refeitas: number;
  refeitasCertas: number;
  novas: number;
  certas: number;
  chutes: number;
  consultadas: number;
  minutos: number;
  /** 0 ou 1. */
  ajustado: number;
}

/** A sessão com esse início entre os registros do bloco; com `soltos`, também entre os que perderam o bloco. */
const lerSessao = (db: DatabaseSync, blocoId: number, inicio: string, soltos: boolean) =>
  db
    .prepare(
      `SELECT MAX(bloco_id) AS blocoId, MIN(id) AS de, MAX(id) AS ate,
              iniciado_em AS iniciadoEm, assunto_id AS assuntoId, topico_id AS topicoId,
              CASE WHEN SUM(atividade = 'leitura') THEN 'leitura' WHEN SUM(atividade = 'resumo') THEN 'resumo' ELSE 'direto' END AS comeco,
              MAX(atividade = 'revisao') AS revisao, SUM(refeitas) AS refeitas, SUM(refeitas_certas) AS refeitasCertas,
              SUM(novas) AS novas, SUM(novas_certas) AS certas, SUM(novas_chutes) AS chutes,
              SUM(novas_consultadas) AS consultadas, SUM(minutos) AS minutos, MAX(ajustado) AS ajustado
         FROM registro_bloco
        WHERE iniciado_em = ? AND (bloco_id = ? ${soltos ? 'OR bloco_id IS NULL' : ''})
        GROUP BY iniciado_em`,
    )
    .get(inicio, blocoId) as Sessao | undefined;

/**
 * A sessão já gravada para o bloco do pedido. Com hora, vale também se o bloco foi apagado depois, mas
 * nunca só pelo id: o de um bloco apagado pode voltar em outro. Sem hora, é a última desse bloco (D26).
 */
function buscarSessao(db: DatabaseSync, blocoId: number, iniciadoEm: string | null): Sessao | undefined {
  const inicio =
    iniciadoEm ??
    (
      db.prepare('SELECT iniciado_em AS em FROM registro_bloco WHERE bloco_id = ? ORDER BY id DESC LIMIT 1').get(blocoId) as
        | { em: string }
        | undefined
    )?.em;
  return inicio === undefined ? undefined : lerSessao(db, blocoId, inicio, true);
}

/**
 * O estado do bloco se ele aceita voltar a em andamento: feito, ou pendente com assunto. O parcial de
 * assunto retirado fica sem assunto quando o cadastro está incompleto, em vez de sair do ciclo.
 */
const corrigivel = (db: DatabaseSync, blocoId: number) =>
  (
    db
      .prepare("SELECT estado FROM bloco_planejado WHERE id = ? AND (estado = 'feito' OR (estado = 'pendente' AND assunto_id IS NOT NULL))")
      .get(blocoId) as { estado: 'feito' | 'pendente' } | undefined
  )?.estado;

const topicosDe = (c: Cadastro, assuntoId: number) =>
  c.edital.flatMap((m) => m.assuntos).find((a) => a.id === assuntoId)?.topicos ?? [];

/** O pedido repetido traz o mesmo que foi gravado (D29). */
function igual(c: Cadastro, s: Sessao, p: PedidoRegistro, n: Numeros): boolean {
  const topicos = topicosDe(c, s.assuntoId);
  // Sem escolha, o servidor gravou o único tópico do assunto. Se ele saiu do edital depois, não há mais
  // como saber que era o único, e o pedido também vale como igual.
  const unico = topicos.length === 1 && topicos[0].id === s.topicoId;
  const saiu = !topicos.some((t) => t.id === s.topicoId);
  const mesmoTopico = p.topico === s.topicoId || (p.topico === null && (unico || saiu));
  // Com 1 min no total, a leitura foi arredondada para 0 e não ficou gravada.
  const mesmoComeco = (p.comeco ?? 'direto') === s.comeco || (s.comeco === 'direto' && s.minutos === 1);
  return (
    mesmoTopico &&
    mesmoComeco &&
    (n.refeitas ?? 0) === s.refeitas &&
    (n.refeitasCertas ?? 0) === s.refeitasCertas &&
    n.feitas === s.novas &&
    n.certas === s.certas &&
    n.chute === s.chutes &&
    n.consulta === s.consultadas &&
    // Contado pelo cronômetro nas duas vezes: vale o que o servidor contou, e a tela pode já mostrar outro (D102).
    ((!s.ajustado && p.tempoContado === true) || n.tempo === s.minutos)
  );
}

/** O tempo foi o contado pelo cronômetro, sem mudança. */
const semAjuste = (s: Sessao): { ajustado?: 0 } => (s.ajustado ? {} : { ajustado: 0 });

/** O resumo da sessão, para quem a pediu com o bloco e o início dados. */
function resumoDe(db: DatabaseSync, s: Sessao, p: Pick<PedidoRegistro, 'id' | 'iniciadoEm'>): Resumo {
  const dia = s.iniciadoEm.slice(0, 10);
  const nomes = db
    .prepare(
      `SELECT CASE WHEN m.retirado_em IS NULL THEN m.nome END AS materia, CASE WHEN a.retirado_em IS NULL THEN a.nome END AS assunto
         FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE a.id = ?`,
    )
    .get(s.assuntoId) as Pick<Resumo, 'materia' | 'assunto'>;
  const corrigir =
    p.iniciadoEm !== null && s.blocoId === p.id && corrigivel(db, p.id)
      ? { corrigir: { id: p.id, iniciadoEm: p.iniciadoEm, tempo: s.minutos, comeco: s.comeco, topico: s.topicoId, ...semAjuste(s) } }
      : {};
  const pausas = somarPausas(lerCronometro(db, s.blocoId, s.iniciadoEm)?.pausas ?? []);
  return {
    materia: nomes.materia,
    assunto: nomes.assunto,
    dia,
    novas: s.novas,
    certas: s.certas,
    chutes: s.chutes,
    consultadas: s.consultadas,
    ...(s.revisao
      ? { revisao: { refeitas: s.refeitas, refeitasCertas: s.refeitasCertas, situacao: situacaoDe(db, s.assuntoId, s.ate) } }
      : {}),
    diaConta: diasEstudados(db, dia, dia)!.total > 0,
    ...corrigir,
    ...(Object.keys(pausas).length ? { pausas } : {}),
  };
}

/**
 * Registra o bloco em andamento se ele ainda é o que a tela mostrava: 10 ou mais questões novas o
 * concluem; com menos, ele volta a pendente. A revisão termina de todo jeito: com menos, continua
 * vencida. Repetir o pedido devolve a sessão já gravada. Com `soConferir`, só procura essa sessão.
 * Nulo se o corpo não tem a forma esperada.
 */
export function registrar(db: DatabaseSync, pedido: unknown, agora: Date): Proximo | { erros: ErrosRegistro } | null {
  if (!ehRegistro(pedido)) return null;
  const conferido = conferir(pedido);
  if (!conferido.ok) return { erros: conferido.erros };
  const n = conferido.numeros;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    const atual = emAndamento(db, c);
    const mesmo = atual?.estado.bloco.id === pedido.id && atual.estado.iniciadoEm === pedido.iniciadoEm;
    if (atual && mesmo && pedido.soConferir) return { estado: atual.estado };
    /** Nada a gravar: a sessão que já existe, se houver, e o estado atual. */
    const semGravar = (s?: Sessao): Proximo => {
      atualizarCiclo(db, c, hoje);
      const estado = lerEstado(db, c, hoje);
      if (!s) return { estado, aviso: 'registroMudou' };
      const aviso: { aviso?: AvisoProximo } = igual(c, s, pedido, n) ? {} : { aviso: 'jaRegistrado' };
      return { estado, registro: resumoDe(db, s, pedido), ...aviso };
    };
    if (!atual || !mesmo) return semGravar(buscarSessao(db, pedido.id, pedido.iniciadoEm));
    const { bloco } = atual.estado;
    const { assuntoId } = atual;
    if (assuntoId === null) return semGravar();
    // `conferir` não sabe que o bloco é de revisão; uma aba de versão anterior não manda as refeitas.
    if (bloco.revisao && n.refeitas === undefined) return { erros: { refeitas: REFEITAS_VAZIO } };

    const topicos = topicosDe(c, assuntoId);
    if (pedido.topico !== null && !topicos.some((t) => t.id === pedido.topico)) return { erros: { topico: TOPICO_SAIU } };
    const topicoId = pedido.topico ?? (topicos.length === 1 ? topicos[0].id! : null);

    // Os registros entram antes de o ciclo ser posto em dia: o ciclo seguinte já os vê.
    const inicio = pedido.iniciadoEm ?? agoraLocal(agora);
    // Medido antes de parar o cronômetro e de o ciclo mudar a duração de um parcial. O servidor não
    // acredita em um tempo maior do que contou: grava o menor (D102). A tela pode não saber ainda de uma pausa.
    const { cronometro } = atual.estado;
    const contado = { iniciadoEm: inicio, duracao: bloco.duracao };
    const aceito = cronometro && pedido.tempoContado === true;
    const tempo = aceito ? Math.min(n.tempo, minutosContados(cronometro, contado, agora)) : n.tempo;
    if (cronometro) pararCronometro(db, bloco.id, contado, agora);
    const partes = bloco.revisao
      ? [{ atividade: 'revisao', minutos: tempo }]
      : dividirMinutos(bloco, pedido.comeco ?? 'direto', n.feitas, tempo);
    const refeitas = bloco.revisao ? [n.refeitas ?? 0, n.refeitasCertas ?? 0] : [0, 0];
    const grava = db.prepare(
      `INSERT INTO registro_bloco (bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos,
                                   refeitas, refeitas_certas, novas, novas_certas, novas_chutes, novas_consultadas, ajustado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const { atividade, minutos } of partes) {
      const numeros = atividade === 'questoes' || atividade === 'revisao' ? [n.feitas, n.certas, n.chute, n.consulta] : [0, 0, 0, 0];
      const tipo = atividade === 'leitura' ? 'passivo' : 'ativo'; // INV-10
      grava.run(bloco.id, assuntoId, topicoId, atividade, tipo, inicio, minutos, ...refeitas, ...numeros, aceito ? 0 : 1);
    }
    if (n.feitas >= NOVAS_MIN || bloco.revisao) {
      db.prepare("UPDATE bloco_planejado SET estado = 'feito' WHERE id = ?").run(bloco.id);
      atualizarCiclo(db, c, hoje);
    } else {
      // A leitura ou o resumo já foi feito: o bloco volta só com as questões.
      if (partes[0].atividade !== 'questoes') db.prepare('UPDATE bloco_planejado SET leitura_min = 0 WHERE id = ?').run(bloco.id);
      devolverBloco(db, bloco.id, c, hoje, true);
    }
    return { estado: lerEstado(db, c, hoje), registro: resumoDe(db, buscarSessao(db, bloco.id, inicio)!, pedido) };
  });
}

/**
 * Apaga a sessão recém-gravada, põe o bloco em andamento com o mesmo início e desfaz o que ela mudou no
 * ciclo. Só vale para a última sessão, com o bloco ainda no ciclo e nenhum outro em andamento. Repetir o
 * pedido devolve o estado. O cronômetro volta parado na hora do registro, ou terminado (D89). Nulo se o corpo não tem a forma esperada.
 */
export function corrigir(db: DatabaseSync, pedido: unknown, agora: Date): Proximo | null {
  if (!ehCorrigir(pedido)) return null;
  const { id, iniciadoEm, plano } = pedido;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    const atual = emAndamento(db, c)?.estado;
    if (atual?.bloco.id === id && atual.iniciadoEm === iniciadoEm) return { estado: atual };

    const s = lerSessao(db, id, iniciadoEm, false);
    const { ultimo } = db.prepare('SELECT MAX(id) AS ultimo FROM registro_bloco').get() as { ultimo: number | null };
    const estado = corrigivel(db, id);
    const parcial = estado === 'pendente';
    if (atual || !s || s.ate !== ultimo || !estado || (parcial && !plano)) {
      atualizarCiclo(db, c, hoje);
      return { estado: lerEstado(db, c, hoje), aviso: 'cicloMudou' };
    }

    db.prepare('DELETE FROM registro_bloco WHERE bloco_id = ? AND iniciado_em = ?').run(id, iniciadoEm);
    // Os ids apagados voltam em registros novos, que não são do histórico do caderno.
    db.prepare('UPDATE caderno SET registro_ate = MIN(registro_ate, ?)').run(s.de - 1);
    db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(iniciadoEm, id);
    // O bloco feito mantém o plano; o parcial voltou ao ciclo com outro.
    if (parcial) {
      db.prepare('UPDATE bloco_planejado SET duracao_min = ?, leitura_min = ?, dia = ? WHERE id = ?').run(plano!.duracao, plano!.leitura, plano!.dia, id);
    }
    voltarCiclo(db, s.de, c, hoje, parcial);
    return {
      estado: lerEstado(db, c, hoje),
      corrigido: {
        ...(s.revisao ? { refeitas: s.refeitas, refeitasCertas: s.refeitasCertas } : {}),
        feitas: s.novas,
        certas: s.certas,
        chute: s.chutes,
        consulta: s.consultadas,
        tempo: s.minutos,
        comeco: s.comeco,
        topico: s.topicoId,
        ...semAjuste(s),
      },
    };
  });
}

/** Datas, com os extremos, em que começou um bloco concluído (OKR-1). Nulo se a janela é inválida. */
export function diasEstudados(db: DatabaseSync, de: string | null, ate: string | null): { total: number; dias: string[] } | null {
  if (de === null || ate === null || !dataValida(de) || !dataValida(ate) || de > ate) return null;
  const dias = (
    db
      .prepare(
        `SELECT DISTINCT substr(iniciado_em, 1, 10) AS dia FROM registro_bloco
          WHERE novas >= ? AND substr(iniciado_em, 1, 10) BETWEEN ? AND ? ORDER BY dia`,
      )
      .all(NOVAS_MIN, de, ate) as { dia: string }[]
  ).map((r) => r.dia);
  return { total: dias.length, dias };
}
