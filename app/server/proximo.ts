// Tela inicial (história 3.1): lê o próximo bloco, começa e desfaz o início. Registrar fica em registro.ts.
// Cada pedido põe o ciclo em dia, confere e grava na mesma transação, com um só "agora".
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal, hojeLocal, type Cadastro } from '../shared/cadastro.ts';
import { questoes } from '../shared/ciclo.ts';
import type { EstadoProximo, PedidoComecar, PedidoDesfazer, Proximo } from '../shared/proximo.ts';
import { lerCadastro } from './cadastro.ts';
import { atualizarCiclo, devolverBloco, lerCiclo } from './ciclo.ts';
import { transacao } from './db/open.ts';

interface EmAndamento {
  estado: Extract<EstadoProximo, { t: 'andamento' }>;
  /** O do banco, mesmo que retirado do edital. */
  assuntoId: number | null;
}

/**
 * O bloco em andamento; se houver mais de um, por gravação direta, o de menor ordem. O assunto
 * retirado do edital vem nulo: o vínculo continua no banco, mas a tela não mostra o nome.
 */
export function emAndamento(db: DatabaseSync, c: Cadastro): EmAndamento | undefined {
  const r = db
    .prepare(
      `SELECT b.id, m.nome AS materia, a.nome AS assunto, b.duracao_min AS duracao, b.leitura_min AS leitura, b.iniciado_em AS iniciadoEm,
              b.assunto_id AS assuntoId, b.dia
         FROM bloco_planejado b
         JOIN materia m ON m.id = b.materia_id
         LEFT JOIN assunto a ON a.id = b.assunto_id AND a.retirado_em IS NULL
        WHERE b.estado = 'em_andamento'
        ORDER BY b.ordem, b.id LIMIT 1`,
    )
    .get() as (PedidoComecar & PedidoDesfazer & { assuntoId: number | null; dia: string | null }) | undefined;
  if (!r) return undefined;
  const { iniciadoEm, assuntoId, dia, ...b } = r;
  const assunto = c.edital.flatMap((m) => m.assuntos).find((a) => a.id === assuntoId);
  const topicos = (assunto?.topicos ?? []).map((t) => ({ id: t.id!, nome: t.nome }));
  return {
    estado: { t: 'andamento', bloco: { ...b, questoes: questoes(b.duracao) }, dia, iniciadoEm, topicos, semAssunto: assuntoId === null },
    assuntoId,
  };
}

export function lerEstado(db: DatabaseSync, c: Cadastro, hoje: string): EstadoProximo {
  const atual = emAndamento(db, c);
  if (atual) return atual.estado;
  const ciclo = lerCiclo(db, c, hoje);
  if (ciclo.faltamLimites) return { t: 'faltamLimites' };
  if (ciclo.provaPassada) return { t: 'provaPassada' };
  if (ciclo.blocos.length) {
    const { dia, faixa: _, ...bloco } = ciclo.blocos[0];
    return { t: 'bloco', bloco, dia };
  }
  return { t: ciclo.nadaAteProva ? 'nadaAteProva' : 'nenhum' };
}

/** O estado da tela inicial, com o ciclo em dia. */
export function proximoEmDia(db: DatabaseSync, agora: Date): Proximo {
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    atualizarCiclo(db, c, hoje);
    return { estado: lerEstado(db, c, hoje) };
  });
}

export const objeto = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
export const textoOuNulo = (v: unknown) => v === null || typeof v === 'string';

function ehComecar(v: unknown): v is PedidoComecar {
  const p = objeto(v);
  return typeof p.materia === 'string' && textoOuNulo(p.assunto) && Number.isInteger(p.duracao) && Number.isInteger(p.leitura);
}
function ehDesfazer(v: unknown): v is PedidoDesfazer {
  const p = objeto(v);
  return Number.isInteger(p.id) && textoOuNulo(p.iniciadoEm);
}

/**
 * Começa o próximo bloco se ele ainda é o que a tela mostrava (o conteúdo, não o id: uma edição
 * recria blocos iguais). Repetir o pedido mantém a primeira hora. Nulo se o corpo não tem a forma esperada.
 */
export function comecar(db: DatabaseSync, pedido: unknown, agora: Date): Proximo | null {
  if (!ehComecar(pedido)) return null;
  const igual = (b: PedidoComecar) =>
    b.materia === pedido.materia && b.assunto === pedido.assunto && b.duracao === pedido.duracao && b.leitura === pedido.leitura;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    atualizarCiclo(db, c, hoje);
    const estado = lerEstado(db, c, hoje);
    if (estado.t === 'andamento') return igual(estado.bloco) ? { estado } : { estado, aviso: 'outroEmAndamento' };
    if (estado.t !== 'bloco' || !igual(estado.bloco)) return { estado, aviso: 'proximoMudou' };
    db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(agoraLocal(agora), estado.bloco.id);
    return { estado: lerEstado(db, c, hoje) };
  });
}

/**
 * Desfaz o início se o bloco em andamento ainda é o que a tela mostrava. Confere também a hora: o id
 * de um bloco apagado pode voltar em outro. Nulo se o corpo não tem a forma esperada.
 */
export function desfazer(db: DatabaseSync, pedido: unknown, agora: Date): Proximo | null {
  if (!ehDesfazer(pedido)) return null;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    const atual = emAndamento(db, c)?.estado;
    const mesmo = atual?.bloco.id === pedido.id && atual.iniciadoEm === pedido.iniciadoEm;
    if (mesmo) devolverBloco(db, pedido.id, c, hoje);
    else atualizarCiclo(db, c, hoje);
    const estado = lerEstado(db, c, hoje);
    return atual && !mesmo ? { estado, aviso: 'andamentoMudou' } : { estado };
  });
}
