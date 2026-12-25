// Tela inicial (história 3.1): lê o próximo bloco, começa, desfaz o início, pausa e continua o cronômetro (história 7.1), devolve o tempo de uma pausa (história 7.2) e volta ao foco (história 7.3). Registrar fica em registro.ts.
// Cada pedido põe o ciclo em dia, confere e grava na mesma transação, com um só "agora".
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal, hojeLocal, type Cadastro } from '../shared/cadastro.ts';
import { questoes } from '../shared/ciclo.ts';
import { somarDias } from '../shared/entregas.ts';
import type { EstadoProximo, PedidoComecar, PedidoCronometro, PedidoDesfazer, PedidoDevolver, Proximo } from '../shared/proximo.ts';
import { lerCadastro } from './cadastro.ts';
import { atualizarCiclo, devolverBloco, lerDia } from './ciclo.ts';
import { apagarCronometro, continuarCronometro, devolverPausa, iniciarCronometro, lerCronometro, pausarCronometro, voltarAoFoco } from './cronometro.ts';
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
              b.assunto_id AS assuntoId, b.dia, b.atividade
         FROM bloco_planejado b
         JOIN materia m ON m.id = b.materia_id
         LEFT JOIN assunto a ON a.id = b.assunto_id AND a.retirado_em IS NULL
        WHERE b.estado = 'em_andamento'
        ORDER BY b.ordem, b.id LIMIT 1`,
    )
    .get() as (PedidoComecar & PedidoDesfazer & { assuntoId: number | null; dia: string | null; atividade: string }) | undefined;
  if (!r) return undefined;
  const { iniciadoEm, assuntoId, dia, atividade, ...b } = r;
  const revisao = atividade === 'revisao' ? { revisao: true as const } : {};
  const assunto = c.edital.flatMap((m) => m.assuntos).find((a) => a.id === assuntoId);
  const topicos = (assunto?.topicos ?? []).map((t) => ({ id: t.id!, nome: t.nome }));
  const cronometro = iniciadoEm === null ? undefined : lerCronometro(db, b.id, iniciadoEm);
  return {
    estado: {
      t: 'andamento',
      bloco: { ...b, ...revisao, questoes: questoes(b.duracao) },
      dia,
      iniciadoEm,
      topicos,
      semAssunto: assuntoId === null,
      ...(cronometro ? { cronometro } : {}),
    },
    assuntoId,
  };
}

/**
 * O estado da tela inicial e, se ele oferece uma revisão, o assunto dela. Cada dia tem as revisões e
 * depois o ciclo (INV-8): a revisão que não coube hoje vem depois dos blocos de hoje, adiantada do
 * primeiro dia em que couber, antes do ciclo dele. Só se adianta a que já venceu.
 */
function lerOferta(db: DatabaseSync, c: Cadastro, hoje: string): { estado: EstadoProximo; assuntoId?: number } {
  const atual = emAndamento(db, c);
  if (atual) return { estado: atual.estado };
  const { ciclo, revisoes } = lerDia(db, c, hoje);
  if (ciclo.faltamLimites) return { estado: { t: 'faltamLimites' } };
  if (ciclo.provaPassada) return { estado: { t: 'provaPassada' } };
  const vencida = revisoes.itens.find((i) => i.data <= hoje);
  /** A primeira revisão vencida, se couber em `dia`: as outras do dia vêm depois dela na ordem. */
  const revisao = (dia: string) => {
    const [duracao] = revisoes.dose(dia);
    if (!vencida || duracao === undefined) return undefined;
    const { materia, assunto, assuntoId } = vencida;
    const bloco = { id: 0, materia, assunto, duracao, questoes: questoes(duracao), leitura: 0, revisao: true as const };
    return { estado: { t: 'bloco' as const, bloco, dia }, assuntoId };
  };
  const [proximo] = ciclo.blocos;
  // O ciclo parado por falta de peso pode ter blocos depois de uma prova antecipada.
  const ultimo = proximo && proximo.dia < c.prova! ? proximo.dia : c.prova!;
  if (vencida) {
    const deHoje = revisao(hoje);
    if (deHoje) return deHoje;
    for (let dia = somarDias(hoje, 1); dia <= ultimo; dia = somarDias(dia, 1)) {
      const adiantada = revisao(dia);
      if (adiantada) return adiantada;
    }
  }
  if (proximo) {
    const { dia, faixa: _, ...bloco } = proximo;
    return { estado: { t: 'bloco', bloco, dia } };
  }
  return { estado: { t: ciclo.nadaAteProva || vencida ? 'nadaAteProva' : 'nenhum' } };
}

export const lerEstado = (db: DatabaseSync, c: Cadastro, hoje: string): EstadoProximo => lerOferta(db, c, hoje).estado;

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
  return (
    typeof p.materia === 'string' &&
    textoOuNulo(p.assunto) &&
    Number.isInteger(p.duracao) &&
    Number.isInteger(p.leitura) &&
    [undefined, true].includes(p.revisao as undefined) &&
    [undefined, 'simples', 'pomodoro'].includes(p.cronometro as undefined)
  );
}
function ehDesfazer(v: unknown): v is PedidoDesfazer {
  const p = objeto(v);
  return Number.isInteger(p.id) && textoOuNulo(p.iniciadoEm);
}
const ehCronometro = (v: unknown): v is PedidoCronometro => ehDesfazer(v) && v.iniciadoEm !== null;
const ehDevolver = (v: unknown): v is PedidoDevolver => ehCronometro(v) && Number.isInteger(objeto(v).pausa);

/**
 * A hora do novo início. A sessão é achada pelo bloco e pelo início: recomeçar o bloco no segundo de uma
 * sessão já registrada, ou antes dela com o relógio atrasado, grava 1 segundo depois da última.
 */
function inicioProprio(db: DatabaseSync, blocoId: number, agora: Date): string {
  const hora = agoraLocal(agora);
  const { ultimo } = db.prepare('SELECT MAX(iniciado_em) AS ultimo FROM registro_bloco WHERE bloco_id = ?').get(blocoId) as { ultimo: string | null };
  if (ultimo === null || ultimo < hora) return hora;
  const seguinte = new Date(ultimo);
  seguinte.setSeconds(seguinte.getSeconds() + 1);
  return agoraLocal(seguinte);
}

/**
 * Começa o próximo bloco se ele ainda é o que a tela mostrava (o conteúdo, não o id: uma edição
 * recria blocos iguais). Repetir o pedido mantém a primeira hora e o primeiro modo. O cronômetro começa
 * na mesma transação; bloco sem assunto começa sem ele. Nulo se o corpo não tem a forma esperada.
 */
export function comecar(db: DatabaseSync, pedido: unknown, agora: Date): Proximo | null {
  if (!ehComecar(pedido)) return null;
  const igual = (b: PedidoComecar) =>
    b.materia === pedido.materia && b.assunto === pedido.assunto && b.duracao === pedido.duracao && b.leitura === pedido.leitura && b.revisao === pedido.revisao;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const hoje = hojeLocal(agora);
    atualizarCiclo(db, c, hoje);
    const { estado, assuntoId } = lerOferta(db, c, hoje);
    if (estado.t === 'andamento') return igual(estado.bloco) ? { estado } : { estado, aviso: 'outroEmAndamento' };
    if (estado.t !== 'bloco' || !igual(estado.bloco)) return { estado, aviso: 'proximoMudou' };
    let id = estado.bloco.id;
    let inicio = agoraLocal(agora);
    if (assuntoId !== undefined) {
      // Só entra no banco ao começar, e fora de qualquer ciclo: a sequência dele não muda. O tempo sai do dia planejado.
      const r = db.prepare(
        `INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, iniciado_em)
         SELECT CASE m.faixa_base WHEN 1 THEN 'base' ELSE 'especifica' END, m.id, a.id, 'revisao', ?, 0, 'em_andamento', ?, ?
           FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE a.id = ?`,
      ).run(estado.bloco.duracao, estado.dia, inicio, assuntoId);
      id = Number(r.lastInsertRowid);
    } else {
      inicio = inicioProprio(db, id, agora);
      db.prepare("UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = ? WHERE id = ?").run(inicio, id);
    }
    if (pedido.cronometro && pedido.assunto !== null) iniciarCronometro(db, id, inicio, pedido.cronometro);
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
    // Antes de o bloco sair do banco: depois, o cronômetro já não teria o vínculo.
    if (mesmo && pedido.iniciadoEm !== null) apagarCronometro(db, pedido.id, pedido.iniciadoEm);
    if (mesmo && !atual.bloco.revisao) devolverBloco(db, pedido.id, c, hoje);
    else {
      if (mesmo) db.prepare('DELETE FROM bloco_planejado WHERE id = ?').run(pedido.id);
      atualizarCiclo(db, c, hoje);
    }
    const estado = lerEstado(db, c, hoje);
    return atual && !mesmo ? { estado, aviso: 'andamentoMudou' } : { estado };
  });
}

/**
 * Muda o cronômetro do bloco em andamento, se ele ainda é o que a tela mostrava. Pedido repetido, ou que
 * chegou depois de o cronômetro mudar de estado, só devolve o estado atual. Nulo se o corpo não tem a forma esperada.
 */
function mudarCronometro(db: DatabaseSync, pedido: unknown, agora: Date, mudar: typeof pausarCronometro): Proximo | null {
  if (!ehCronometro(pedido)) return null;
  return transacao(db, () => {
    const c = lerCadastro(db);
    const atual = emAndamento(db, c)?.estado;
    if (atual?.bloco.id === pedido.id && atual.iniciadoEm === pedido.iniciadoEm) {
      mudar(db, pedido.id, { iniciadoEm: pedido.iniciadoEm, duracao: atual.bloco.duracao }, agora);
      return { estado: emAndamento(db, c)!.estado };
    }
    const hoje = hojeLocal(agora);
    atualizarCiclo(db, c, hoje);
    return { estado: lerEstado(db, c, hoje), aviso: 'cronometroMudou' };
  });
}
export const pausar = (db: DatabaseSync, pedido: unknown, agora: Date) => mudarCronometro(db, pedido, agora, pausarCronometro);
export const continuar = (db: DatabaseSync, pedido: unknown, agora: Date) => mudarCronometro(db, pedido, agora, continuarCronometro);
export const devolver = (db: DatabaseSync, pedido: unknown, agora: Date) =>
  ehDevolver(pedido) ? mudarCronometro(db, pedido, agora, (...a) => devolverPausa(...a, pedido.pausa)) : null;
export const voltar = (db: DatabaseSync, pedido: unknown, agora: Date) =>
  ehDevolver(pedido) ? mudarCronometro(db, pedido, agora, (...a) => voltarAoFoco(...a, pedido.pausa)) : null;
