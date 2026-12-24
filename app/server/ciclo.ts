// Ciclo de estudos (histórias 2.1 e 2.2): grava o ciclo, mantém em dia e o lê para "Meu ciclo".
// A montagem é pura e fica em shared/ciclo.ts; aqui só entram e saem dados do banco.
// O que grava roda dentro da transação de quem chama.
import type { DatabaseSync } from 'node:sqlite';
import { dataErro, faltas, PISO_MIN, tempoEstudo, type Cadastro } from '../shared/cadastro.ts';
import type { ItemCaderno } from '../shared/caderno.ts';
import {
  blocosDoDia,
  dividirDia,
  dosarRevisoes,
  especificasNaoCabem,
  montarCiclo,
  prioridadeDe,
  questoes,
  type BlocoAnterior,
  type BlocoCiclo,
  type BlocoPendente,
  type Ciclo,
  type FaixaCiclo,
  type MateriaCiclo,
  type Partes,
} from '../shared/ciclo.ts';
import { somarDias } from '../shared/entregas.ts';
import { NOVAS_MIN } from '../shared/registro.ts';
import { lerCaderno } from './caderno.ts';

interface CicloAtual {
  id: number;
  registro_ate: number;
}
type Estado = 'pendente' | 'em_andamento' | 'feito';
interface Linha extends BlocoPendente {
  estado: Estado;
  dia: string | null;
}

/** Minutos já usados num dia: os das faixas do ciclo e os das revisões do caderno. */
type Usado = Partes & { revisao: number };

/** 0 = domingo … 6 = sábado. */
const diaSemana = (dia: string) => new Date(`${dia}T00:00:00Z`).getUTCDay();
const temposDe = (c: Cadastro): number[] => [0, 1, 2, 3, 4, 5, 6].map((d) => tempoEstudo(c.semana, c.limites, d));
const comPeso = (c: Cadastro) => c.edital.flatMap((m) => (m.peso === null ? [] : [{ ...m, id: m.id!, peso: m.peso }]));

/** Sem específicas, ou sem dia que as comporte. */
const soBase = (c: Cadastro) => c.edital.every((m) => m.faixaBase) || especificasNaoCabem(comPeso(c), temposDe(c));

const cicloAtual = (db: DatabaseSync) =>
  db.prepare('SELECT id, registro_ate FROM ciclo ORDER BY id DESC LIMIT 1').get() as CicloAtual | undefined;

/** Concluído, com edital e semana completos: com peso ou limite faltando, o cadastro concluído não mexe no ciclo. */
const pronto = (c: Cadastro, hoje: string) =>
  c.concluido && !faltas(c, hoje, 'edital').length && !faltas(c, hoje, 'semana').length;

const provaPassada = (c: Cadastro, hoje: string) => c.concluido && dataErro(c.prova, hoje) !== '';

/**
 * Matérias com a prioridade e o acerto limpo de cada assunto, pelos registros que o ciclo viu ao ser
 * gerado, e o histórico de cada assunto até agora.
 */
function materiasDe(db: DatabaseSync, c: Cadastro, ciclo: CicloAtual): MateriaCiclo[] {
  // Acerto limpo: só questões novas, sem chute e sem consulta (glossário).
  const somas = new Map(
    (
      db
        .prepare(
          `SELECT assunto_id, SUM(novas_certas - novas_chutes - novas_consultadas) AS limpas, SUM(novas) AS novas
             FROM registro_bloco WHERE id <= ? GROUP BY assunto_id`,
        )
        .all(ciclo.registro_ate) as { assunto_id: number; limpas: number; novas: number }[]
    ).map((r) => [r.assunto_id, r]),
  );
  const acerto = (assuntos: readonly { id?: number }[]) => {
    const l = assuntos.flatMap((a) => somas.get(a.id!) ?? []);
    const novas = l.reduce((n, r) => n + r.novas, 0);
    return novas ? l.reduce((n, r) => n + r.limpas, 0) / novas : 0;
  };
  const ids = (sql: string, ...p: number[]) => new Set((db.prepare(sql).all(...p) as { assunto_id: number }[]).map((r) => r.assunto_id));
  const vistos = ids(
    `SELECT assunto_id FROM bloco_planejado WHERE assunto_id IS NOT NULL
      UNION SELECT assunto_id FROM registro_bloco`,
  );
  // Só o que veio antes do ciclo: o que acontece no meio dele não muda a sequência.
  const antigos = ids(
    `SELECT assunto_id FROM bloco_planejado WHERE assunto_id IS NOT NULL AND estado <> 'pendente' AND ciclo_id <> ?
      UNION SELECT assunto_id FROM registro_bloco WHERE id <= ?`,
    ciclo.id,
    ciclo.registro_ate,
  );
  return comPeso(c).map((m) => ({
    id: m.id,
    faixaBase: m.faixaBase,
    peso: m.peso,
    prioridade: prioridadeDe(m.peso, acerto(m.assuntos), m.faixaBase),
    assuntos: m.assuntos.map((a) => ({ id: a.id!, acerto: acerto([a]), visto: vistos.has(a.id!), antigo: antigos.has(a.id!) })),
  }));
}

/**
 * Minutos de hoje em diante já usados, por dia: a duração planejada dos blocos feitos ou em andamento
 * e os minutos gravados das sessões com menos de 10 questões novas, ou cujo bloco foi apagado com a
 * matéria (D41), no dia em que começaram. A sessão são os registros do mesmo bloco com o mesmo início
 * (o de leitura tem 0 novas). A faixa é a do bloco; se ele foi apagado, a da matéria. A revisão do
 * caderno tem parte própria; a curta fica `feito`, e por isso é reconhecida pelo registro.
 */
function usadosDe(db: DatabaseSync, hoje: string): Map<string, Usado> {
  const usados = new Map<string, Usado>();
  for (const r of db
    .prepare(
      `SELECT dia, CASE atividade WHEN 'revisao' THEN 'revisao' ELSE faixa END AS parte, SUM(duracao_min) AS min FROM bloco_planejado b
        WHERE estado <> 'pendente' AND dia >= ?
          AND NOT (atividade = 'revisao' AND EXISTS
                   (SELECT 1 FROM registro_bloco r WHERE r.bloco_id = b.id AND r.atividade = 'revisao' AND r.novas < ?))
        GROUP BY dia, parte
       UNION ALL
       SELECT dia, parte, SUM(min) AS min FROM (
         SELECT substr(r.iniciado_em, 1, 10) AS dia, SUM(r.minutos) AS min,
                CASE WHEN r.atividade = 'revisao' THEN 'revisao'
                     ELSE COALESCE(MAX(b.faixa), CASE MAX(m.faixa_base) WHEN 1 THEN 'base' ELSE 'especifica' END) END AS parte
           FROM registro_bloco r
           JOIN assunto a ON a.id = r.assunto_id
           JOIN materia m ON m.id = a.materia_id
           LEFT JOIN bloco_planejado b ON b.id = r.bloco_id
          WHERE r.iniciado_em >= ? GROUP BY r.iniciado_em, r.bloco_id, r.atividade = 'revisao' HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL)
        GROUP BY dia, parte`,
    )
    .all(hoje, NOVAS_MIN, hoje, NOVAS_MIN) as { dia: string; parte: keyof Usado; min: number }[]) {
    const p = usados.get(r.dia) ?? { base: 0, especifica: 0, revisao: 0 };
    p[r.parte] += r.min;
    usados.set(r.dia, p);
  }
  return usados;
}

/** Revisões do caderno e o tempo delas. Nada disto é gravado: sai do tempo do dia, dos registros e do que já foi usado. */
export interface Revisoes {
  /** As já vencidas e, depois, as próximas, na ordem em que são oferecidas; sem a que está em andamento. */
  itens: ItemCaderno[];
  usados: Map<string, Usado>;
  /** Minutos de cada revisão que cabe em `dia`, contando as que vencem até lá. As primeiras de `itens` são as dele. */
  dose(dia: string): number[];
}

/** Sem cadastro concluído, sem os limites ou com a prova passada, nenhuma revisão é marcada. */
function lerRevisoes(db: DatabaseSync, c: Cadastro, hoje: string): Revisoes {
  const usados = usadosDe(db, hoje);
  let itens: ItemCaderno[] = [];
  if (c.concluido && c.limites.every((l) => l !== null) && !provaPassada(c, hoje)) {
    const abertas = new Set(
      (db.prepare("SELECT assunto_id AS id FROM bloco_planejado WHERE estado = 'em_andamento' AND atividade = 'revisao'").all() as { id: number }[]).map((b) => b.id),
    );
    const { aFazer, proximas } = lerCaderno(db, hoje, c);
    itens = [...aFazer, ...proximas].filter((i) => !abertas.has(i.assuntoId));
  }
  const tempos = temposDe(c);
  const dose = (dia: string) => {
    const u = usados.get(dia);
    return dosarRevisoes(tempos[diaSemana(dia)], itens.filter((i) => i.data <= dia).length, u?.revisao, u && u.base + u.especifica);
  };
  return { itens, usados, dose };
}

/** Minutos de hoje que não são do ciclo: revisões feitas, em andamento e por fazer. */
const minutosRevisao = ({ usados, dose }: Revisoes, hoje: string) =>
  dose(hoje).reduce((n, min) => n + min, usados.get(hoje)?.revisao ?? 0);

/** Distribui os pendentes a partir de hoje (gerando os que faltam, se `gerar`) e grava. */
function planejar(
  db: DatabaseSync,
  c: Cadastro,
  hoje: string,
  ciclo: CicloAtual,
  gerar: boolean,
  { criarBase = true, revisoes = lerRevisoes(db, c, hoje) }: { criarBase?: boolean; revisoes?: Revisoes } = {},
): void {
  // Os pendentes são sempre do ciclo atual, ou sobras da base que passam a ser dele.
  const linhas = db
    .prepare(
      `SELECT id, faixa, materia_id AS materiaId, assunto_id AS assuntoId, duracao_min AS duracao, leitura_min AS leitura, estado, dia
         FROM bloco_planejado WHERE ciclo_id = ? OR estado = 'pendente' ORDER BY ordem, id`,
    )
    .all(ciclo.id) as unknown as Linha[];
  const feitos = linhas.filter((b) => b.estado !== 'pendente');
  const baseAntes = db
    .prepare("SELECT materia_id AS id FROM bloco_planejado WHERE faixa = 'base' AND estado <> 'pendente' AND ciclo_id <> ? ORDER BY ordem, id")
    .all(ciclo.id) as { id: number }[];
  const blocos = montarCiclo({
    materias: materiasDe(db, c, ciclo),
    tempos: temposDe(c),
    hoje,
    prova: c.prova,
    gerar,
    feitos,
    pendentes: linhas.filter((b) => b.estado === 'pendente'),
    usados: revisoes.usados,
    revisoesHoje: minutosRevisao(revisoes, hoje),
    criarBase,
    baseAntes: baseAntes.map((b) => b.id),
    especificaAberta: feitos.some((b) => b.estado === 'em_andamento' && b.faixa === 'especifica'),
    diasFeitos: new Set(feitos.flatMap((b) => (b.dia !== null && b.dia < hoje ? [b.dia] : []))).size,
  });
  const { n } = db.prepare("SELECT COALESCE(MAX(ordem), 0) AS n FROM bloco_planejado WHERE estado <> 'pendente'").get() as { n: number };
  const muda = db.prepare('UPDATE bloco_planejado SET duracao_min = ?, ordem = ?, dia = ?, leitura_min = ?, ciclo_id = ? WHERE id = ?');
  const insere = db.prepare(
    `INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, dia, leitura_min, ciclo_id)
     VALUES (?, ?, ?, 'questoes', ?, ?, ?, ?, ?)`,
  );
  blocos.forEach((b, i) => {
    const ordem = n + i + 1;
    if (b.id !== undefined) muda.run(b.duracao, ordem, b.dia, b.leitura, ciclo.id, b.id);
    else insere.run(b.faixa, b.materiaId, b.assuntoId, b.duracao, ordem, b.dia, b.leitura, ciclo.id);
  });
}

/** Terminou: nenhuma específica em aberto; no ciclo só da base, nenhum bloco em aberto. */
function terminou(db: DatabaseSync, c: Cadastro, ciclo: CicloAtual): boolean {
  const filtro = soBase(c) ? '' : "AND faixa = 'especifica'";
  return !db.prepare(`SELECT 1 FROM bloco_planejado WHERE ciclo_id = ? AND estado <> 'feito' ${filtro} LIMIT 1`).get(ciclo.id);
}

/** Gera um ciclo com a prioridade de agora. A base que sobrou do anterior vem primeiro. */
function gerarCiclo(db: DatabaseSync, c: Cadastro, hoje: string): void {
  db.exec(
    `INSERT INTO ciclo (registro_ate, bloco_ate)
     VALUES ((SELECT COALESCE(MAX(id), 0) FROM registro_bloco), (SELECT COALESCE(MAX(id), 0) FROM bloco_planejado))`,
  );
  planejar(db, c, hoje, cicloAtual(db)!, true);
}

/** Há pendente que ficou para trás, ou não resta nenhum e o ciclo ainda não terminou (falta a base de hoje). */
const atrasado = (db: DatabaseSync, hoje: string) =>
  !!db.prepare("SELECT 1 FROM bloco_planejado WHERE estado = 'pendente' AND dia < ? LIMIT 1").get(hoje) ||
  !db.prepare("SELECT 1 FROM bloco_planejado WHERE estado = 'pendente' LIMIT 1").get();

/**
 * Os pendentes de hoje são os que o tempo de hoje comporta? `mudou` = as revisões de hoje são outras.
 * `faltaBase` = a base tem parte hoje, não há pendente dela que chegue e ainda há específica pendente;
 * no ciclo só da base, isso é o fim dele, e não falta.
 */
function conferirHoje(db: DatabaseSync, c: Cadastro, hoje: string, revisoes: Revisoes): { mudou: boolean; faltaBase: boolean } {
  const pendentes = db
    .prepare("SELECT faixa, dia, duracao_min AS duracao FROM bloco_planejado WHERE estado = 'pendente' ORDER BY ordem, id")
    .all() as { faixa: FaixaCiclo; dia: string | null; duracao: number }[];
  const cabem = blocosDoDia(temposDe(c)[diaSemana(hoje)], comPeso(c), revisoes.usados.get(hoje), minutosRevisao(revisoes, hoje));
  const da = (f: FaixaCiclo) => pendentes.filter((b) => b.faixa === f);
  const mudou = (['base', 'especifica'] as const).some((f) =>
    da(f).some((b, i) => (i < cabem[f].length ? b.dia !== hoje || b.duracao !== cabem[f][i] : b.dia === hoje)),
  );
  return { mudou, faltaBase: da('base').length < cabem.base.length && da('especifica').length > 0 && !soBase(c) };
}

/**
 * Põe o ciclo em dia: gera o 1º ou o seguinte, se for a hora, ou distribui de novo os pendentes, na
 * mesma sequência, se algum ficou para trás ou se as revisões de hoje mudaram. `replanejar` força isso:
 * 'completo' (a data da prova mudou, bloco parcial) ou 'semBase' (início desfeito). Só pela dose das
 * revisões ou por 'semBase', a base não ganha blocos, salvo os que faltam para hoje: criados antes da
 * hora, eles sobrariam ao corrigir o registro. Sem nada a fazer, não grava.
 */
export function atualizarCiclo(db: DatabaseSync, c: Cadastro, hoje: string, replanejar?: 'completo' | 'semBase'): void {
  if (!pronto(c, hoje) || provaPassada(c, hoje)) return;
  const ciclo = cicloAtual(db);
  if (!ciclo || terminou(db, c, ciclo)) return gerarCiclo(db, c, hoje);
  if (replanejar === 'completo' || atrasado(db, hoje)) return planejar(db, c, hoje, ciclo, false);
  const revisoes = lerRevisoes(db, c, hoje);
  const { mudou, faltaBase } = conferirHoje(db, c, hoje, revisoes);
  if (replanejar || mudou || faltaBase) planejar(db, c, hoje, ciclo, false, { criarBase: faltaBase, revisoes });
}

/** O que o ciclo lê do edital e da semana: matérias, pesos, faixas, assuntos e tempo de cada dia. */
const lidoPeloCiclo = (c: Cadastro) =>
  JSON.stringify([c.edital.map((m) => [m.id, m.peso, m.faixaBase, m.assuntos.map((a) => a.id)]), temposDe(c)]);

/** O ciclo antes de uma edição, para refazerCiclo comparar. Chamar antes de gravar. */
export interface AntesDeSalvar {
  /** Nulo se o cadastro não estava completo. */
  lido: string | null;
  terminou: boolean;
}
export function antesDeSalvar(db: DatabaseSync, c: Cadastro, hoje: string): AntesDeSalvar {
  if (!pronto(c, hoje)) return { lido: null, terminou: false };
  const ciclo = cicloAtual(db);
  return { lido: lidoPeloCiclo(c), terminou: !!ciclo && terminou(db, c, ciclo) };
}

/**
 * O cadastro foi salvo: se mudou algo que o ciclo lê, refaz os pendentes; feitos e em andamento
 * ficam e contam na rotação. Ciclo que já tinha terminado não se estica: vem o seguinte. Se mudou,
 * os blocos de antes não valem mais, e `bloco_ate` do ciclo atual volta a 0.
 */
export function refazerCiclo(db: DatabaseSync, antes: AntesDeSalvar, c: Cadastro, hoje: string): void {
  if (!pronto(c, hoje)) return;
  const ciclo = cicloAtual(db);
  const mudou = antes.lido !== lidoPeloCiclo(c);
  if (ciclo && antes.terminou) {
    // A base que sobrou passa para o ciclo seguinte, menos o que a edição tirou dela.
    db.exec(
      `DELETE FROM bloco_planejado WHERE estado = 'pendente'
          AND (assunto_id IS NULL OR materia_id IN (SELECT id FROM materia WHERE faixa_base = 0))`,
    );
    if (!provaPassada(c, hoje)) gerarCiclo(db, c, hoje);
  } else {
    if (ciclo && mudou) {
      db.exec("DELETE FROM bloco_planejado WHERE estado = 'pendente'");
      planejar(db, c, hoje, ciclo, true);
    }
    atualizarCiclo(db, c, hoje);
  }
  if (mudou) db.exec('UPDATE ciclo SET bloco_ate = 0 WHERE id = (SELECT MAX(id) FROM ciclo)');
}

/**
 * Os registros de id `desde` em diante foram apagados, e o bloco deles já está em andamento de novo.
 * Os ciclos que os viram são retirados: os pendentes que já existiam voltam ao ciclo anterior, iguais,
 * e saem os criados depois. Se uma edição refez os pendentes no meio, eles são gerados de novo pelo
 * cadastro atual, menos no ciclo só da base: ele conta sete dias, e gerar criaria dias que não existiam.
 * Se nenhum ciclo viu os registros, só põe o atual em dia, ou o replaneja se `replanejar`.
 */
export function voltarCiclo(db: DatabaseSync, desde: number, c: Cadastro, hoje: string, replanejar: boolean): void {
  const { teto } = db.prepare('SELECT MIN(bloco_ate) AS teto FROM ciclo WHERE registro_ate >= ?').get(desde) as { teto: number | null };
  if (teto === null) return atualizarCiclo(db, c, hoje, replanejar ? 'completo' : undefined);
  const apagarNovos = () => db.prepare("DELETE FROM bloco_planejado WHERE estado = 'pendente' AND id > ?").run(teto);
  apagarNovos();
  // Os blocos saem do ciclo antes de ele ser apagado: a chave recusaria.
  db.prepare(
    `UPDATE bloco_planejado SET ciclo_id = (SELECT MAX(id) FROM ciclo WHERE registro_ate < ?)
      WHERE ciclo_id IN (SELECT id FROM ciclo WHERE registro_ate >= ?)`,
  ).run(desde, desde);
  db.prepare('DELETE FROM ciclo WHERE registro_ate >= ?').run(desde);
  const ciclo = cicloAtual(db);
  if (ciclo && pronto(c, hoje)) planejar(db, c, hoje, ciclo, teto === 0 && !soBase(c));
  // Num dia seguinte ao do início, replanejar completa a base de hoje, que antes não existia.
  if (teto > 0) apagarNovos();
}

/**
 * O início do bloco foi desfeito: ele volta a pendente, sem hora, e os pendentes são distribuídos de
 * novo; sem mudança no dia nem no cadastro, tudo fica como antes de começar. O bloco larga o assunto
 * que foi retirado do edital. Se o assunto saiu, a matéria trocou de faixa ou a faixa não cabe mais em
 * dia algum, os pendentes são refeitos como numa edição: só replanejar deixaria um bloco que não pode
 * mais ser estudado, ou travaria o ciclo. `parcial` = ele volta por um registro com menos de 10 novas, e
 * a base completa os dias seguintes.
 */
export function devolverBloco(db: DatabaseSync, id: number, c: Cadastro, hoje: string, parcial = false): void {
  db.prepare(
    `UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL,
            assunto_id = (SELECT a.id FROM assunto a WHERE a.id = bloco_planejado.assunto_id AND a.retirado_em IS NULL)
      WHERE id = ?`,
  ).run(id);
  const bloco = db
    .prepare('SELECT faixa, materia_id AS materiaId, assunto_id AS assuntoId FROM bloco_planejado WHERE id = ?')
    .get(id) as unknown as BlocoAnterior;
  const materias = comPeso(c);
  const refazer =
    bloco.assuntoId === null ||
    (bloco.faixa === 'base') !== c.edital.find((m) => m.id === bloco.materiaId)!.faixaBase ||
    temposDe(c).every((t) => !dividirDia(t, materias)[bloco.faixa]);
  if (refazer) refazerCiclo(db, { lido: null, terminou: false }, c, hoje);
  else atualizarCiclo(db, c, hoje, parcial ? 'completo' : 'semBase');
}

/** Revisões de hoje e blocos pendentes em sequência, e o que "Meu ciclo" precisa pedir ou avisar. */
export const lerCiclo = (db: DatabaseSync, c: Cadastro, hoje: string): Ciclo => lerDia(db, c, hoje).ciclo;

/** O ciclo com a leitura das revisões que o dosou, para a tela inicial não reler o caderno. */
export function lerDia(db: DatabaseSync, c: Cadastro, hoje: string): { ciclo: Ciclo; revisoes: Revisoes } {
  const faltamLimites = c.limites.some((l) => l === null);
  const passou = provaPassada(c, hoje);
  const pendentes = passou
    ? []
    : (db
        .prepare(
          `SELECT b.id, b.dia, b.faixa, m.nome AS materia, a.nome AS assunto, b.duracao_min AS duracao, b.leitura_min AS leitura
             FROM bloco_planejado b
             JOIN materia m ON m.id = b.materia_id
             LEFT JOIN assunto a ON a.id = b.assunto_id
            WHERE b.estado = 'pendente'
            ORDER BY b.ordem, b.id`,
        )
        .all() as unknown as (Omit<BlocoCiclo, 'dia' | 'questoes'> & { dia: string | null })[]);
  const blocos = pendentes.flatMap(({ dia, ...b }) => (dia === null ? [] : [{ ...b, dia, questoes: questoes(b.duracao) }]));
  const revisoes = lerRevisoes(db, c, hoje);
  const dose = revisoes.dose(hoje);
  const tempos = temposDe(c);
  const ciclo: Ciclo = {
    faltamLimites,
    provaPassada: passou,
    especificasNaoCabem: !faltamLimites && cicloAtual(db) !== undefined && especificasNaoCabem(comPeso(c), tempos),
    nadaAteProva: pendentes.length > 0 && !blocos.length,
    revisoes: dose.map((duracao, i) => ({ materia: revisoes.itens[i].materia, assunto: revisoes.itens[i].assunto, duracao, questoes: questoes(duracao) })),
    revisoesPassam: revisoes.itens.filter((i) => i.data <= hoje).length - dose.length,
    // Depois de sete dias, a semana se repete.
    haOutroDia: [1, 2, 3, 4, 5, 6, 7].map((n) => somarDias(hoje, n)).some((d) => c.prova !== null && d <= c.prova && tempos[diaSemana(d)] >= PISO_MIN),
    blocos,
  };
  return { ciclo, revisoes };
}
