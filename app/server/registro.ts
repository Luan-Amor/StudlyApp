// Registro do fim do bloco (história 4.2): grava a sessão e a mudança no ciclo, ou nada, e conta os
// dias estudados. "Sessão" são os registros gravados de uma vez, um ou dois, com o mesmo início.
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal, dataValida, hojeLocal, type Cadastro } from '../shared/cadastro.ts';
import type { AvisoProximo, Proximo } from '../shared/proximo.ts';
import {
  conferir,
  dividirMinutos,
  NOVAS_MIN,
  TOPICO_SAIU,
  type Comeco,
  type ErrosRegistro,
  type Numeros,
  type PedidoRegistro,
  type Resumo,
} from '../shared/registro.ts';
import { lerCadastro } from './cadastro.ts';
import { atualizarCiclo, devolverBloco } from './ciclo.ts';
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
    COMECOS.includes(p.comeco) &&
    (p.topico === null || Number.isInteger(p.topico)) &&
    (p.soConferir === undefined || typeof p.soConferir === 'boolean')
  );
}

interface Sessao {
  iniciadoEm: string;
  assuntoId: number;
  topicoId: number | null;
  comeco: Comeco;
  novas: number;
  certas: number;
  chutes: number;
  consultadas: number;
  minutos: number;
}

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
  if (inicio === undefined) return undefined;
  return db
    .prepare(
      `SELECT iniciado_em AS iniciadoEm, assunto_id AS assuntoId, topico_id AS topicoId,
              CASE WHEN SUM(atividade = 'leitura') THEN 'leitura' WHEN SUM(atividade = 'resumo') THEN 'resumo' ELSE 'direto' END AS comeco,
              SUM(novas) AS novas, SUM(novas_certas) AS certas, SUM(novas_chutes) AS chutes,
              SUM(novas_consultadas) AS consultadas, SUM(minutos) AS minutos
         FROM registro_bloco
        WHERE iniciado_em = ? AND (bloco_id = ? OR bloco_id IS NULL)
        GROUP BY iniciado_em`,
    )
    .get(inicio, blocoId) as Sessao | undefined;
}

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
    n.feitas === s.novas &&
    n.certas === s.certas &&
    n.chute === s.chutes &&
    n.consulta === s.consultadas &&
    n.tempo === s.minutos
  );
}

function resumoDe(db: DatabaseSync, s: Sessao): Resumo {
  const dia = s.iniciadoEm.slice(0, 10);
  const nomes = db
    .prepare(
      `SELECT CASE WHEN m.retirado_em IS NULL THEN m.nome END AS materia, CASE WHEN a.retirado_em IS NULL THEN a.nome END AS assunto
         FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE a.id = ?`,
    )
    .get(s.assuntoId) as Pick<Resumo, 'materia' | 'assunto'>;
  return {
    materia: nomes.materia,
    assunto: nomes.assunto,
    dia,
    novas: s.novas,
    certas: s.certas,
    chutes: s.chutes,
    consultadas: s.consultadas,
    diaConta: diasEstudados(db, dia, dia)!.total > 0,
  };
}

/**
 * Registra o bloco em andamento se ele ainda é o que a tela mostrava: 10 ou mais questões novas o
 * concluem; com menos, ele volta a pendente. Repetir o pedido devolve a sessão já gravada. Com
 * `soConferir`, só procura essa sessão. Nulo se o corpo não tem a forma esperada.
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
      return { estado, registro: resumoDe(db, s), ...aviso };
    };
    if (!atual || !mesmo) return semGravar(buscarSessao(db, pedido.id, pedido.iniciadoEm));
    const { bloco } = atual.estado;
    const { assuntoId } = atual;
    if (assuntoId === null) return semGravar();

    const topicos = topicosDe(c, assuntoId);
    if (pedido.topico !== null && !topicos.some((t) => t.id === pedido.topico)) return { erros: { topico: TOPICO_SAIU } };
    const topicoId = pedido.topico ?? (topicos.length === 1 ? topicos[0].id! : null);

    // Os registros entram antes de o ciclo ser posto em dia: o ciclo seguinte já os vê.
    const inicio = pedido.iniciadoEm ?? agoraLocal(agora);
    const partes = dividirMinutos(bloco, pedido.comeco ?? 'direto', n.feitas, n.tempo);
    const grava = db.prepare(
      `INSERT INTO registro_bloco (bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos,
                                   novas, novas_certas, novas_chutes, novas_consultadas, ajustado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    );
    for (const { atividade, minutos } of partes) {
      const numeros = atividade === 'questoes' ? [n.feitas, n.certas, n.chute, n.consulta] : [0, 0, 0, 0];
      const tipo = atividade === 'leitura' ? 'passivo' : 'ativo'; // INV-10
      grava.run(bloco.id, assuntoId, topicoId, atividade, tipo, inicio, minutos, ...numeros);
    }
    if (n.feitas >= NOVAS_MIN) {
      db.prepare("UPDATE bloco_planejado SET estado = 'feito' WHERE id = ?").run(bloco.id);
      atualizarCiclo(db, c, hoje);
    } else {
      // A leitura ou o resumo já foi feito: o bloco volta só com as questões.
      if (partes[0].atividade !== 'questoes') db.prepare('UPDATE bloco_planejado SET leitura_min = 0 WHERE id = ?').run(bloco.id);
      devolverBloco(db, bloco.id, c, hoje);
    }
    return { estado: lerEstado(db, c, hoje), registro: resumoDe(db, buscarSessao(db, bloco.id, inicio)!) };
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
