// Ciclo de estudos (histórias 2.1 e 2.2): grava o ciclo, mantém em dia e o lê para "Meu ciclo".
// A montagem é pura e fica em shared/ciclo.ts; aqui só entram e saem dados do banco.
// O que grava roda dentro da transação de quem chama.
import type { DatabaseSync } from 'node:sqlite';
import { dataErro, faltas, tempoEstudo, type Cadastro } from '../shared/cadastro.ts';
import {
  especificasNaoCabem,
  montarCiclo,
  prioridadeDe,
  questoes,
  type BlocoCiclo,
  type BlocoPendente,
  type Ciclo,
  type FaixaCiclo,
  type MateriaCiclo,
  type Partes,
} from '../shared/ciclo.ts';

interface CicloAtual {
  id: number;
  registro_ate: number;
}
type Estado = 'pendente' | 'em_andamento' | 'feito';
interface Linha extends BlocoPendente {
  estado: Estado;
}

const temposDe = (c: Cadastro): number[] => [0, 1, 2, 3, 4, 5, 6].map((d) => tempoEstudo(c.semana, c.limites, d));
const comPeso = (c: Cadastro) => c.edital.flatMap((m) => (m.peso === null ? [] : [{ ...m, id: m.id!, peso: m.peso }]));

/** Sem específicas, ou sem dia que as comporte. */
const soBase = (c: Cadastro) => c.edital.every((m) => m.faixaBase) || especificasNaoCabem(comPeso(c), temposDe(c));

const cicloAtual = (db: DatabaseSync) =>
  db.prepare('SELECT id, registro_ate FROM ciclo ORDER BY id DESC LIMIT 1').get() as CicloAtual | undefined;

/** Concluído, com edital e semana completos: um rascunho pela metade não mexe no ciclo. */
const pronto = (c: Cadastro, hoje: string) =>
  c.concluido && !faltas(c, hoje, 'edital').length && !faltas(c, hoje, 'semana').length;

const provaPassada = (c: Cadastro, hoje: string) => c.concluido && dataErro(c.prova, hoje) !== '';

/**
 * Matérias com a prioridade e o acerto limpo de cada assunto, pelos registros que o ciclo viu ao ser
 * gerado, e o histórico de cada assunto até agora.
 */
function materiasDe(db: DatabaseSync, c: Cadastro, registroAte: number): MateriaCiclo[] {
  // Acerto limpo: só questões novas, sem chute e sem consulta (glossário).
  const somas = new Map(
    (
      db
        .prepare(
          `SELECT assunto_id, SUM(novas_certas - novas_chutes - novas_consultadas) AS limpas, SUM(novas) AS novas
             FROM registro_bloco WHERE id <= ? GROUP BY assunto_id`,
        )
        .all(registroAte) as { assunto_id: number; limpas: number; novas: number }[]
    ).map((r) => [r.assunto_id, r]),
  );
  const acerto = (assuntos: readonly { id?: number }[]) => {
    const l = assuntos.flatMap((a) => somas.get(a.id!) ?? []);
    const novas = l.reduce((n, r) => n + r.novas, 0);
    return novas ? l.reduce((n, r) => n + r.limpas, 0) / novas : 0;
  };
  const vistos = new Set(
    (
      db
        .prepare(
          `SELECT assunto_id FROM bloco_planejado WHERE assunto_id IS NOT NULL
            UNION SELECT assunto_id FROM registro_bloco`,
        )
        .all() as { assunto_id: number }[]
    ).map((r) => r.assunto_id),
  );
  return comPeso(c).map((m) => ({
    id: m.id,
    faixaBase: m.faixaBase,
    peso: m.peso,
    prioridade: prioridadeDe(m.peso, acerto(m.assuntos), m.faixaBase),
    assuntos: m.assuntos.map((a) => ({ id: a.id!, acerto: acerto([a]), visto: vistos.has(a.id!) })),
  }));
}

/** Minutos de hoje em diante já usados por blocos feitos ou em andamento, por dia. */
function usadosDe(db: DatabaseSync, hoje: string): Map<string, Partes> {
  const usados = new Map<string, Partes>();
  for (const r of db
    .prepare(
      `SELECT dia, faixa, SUM(duracao_min) AS min FROM bloco_planejado
        WHERE estado <> 'pendente' AND dia >= ? GROUP BY dia, faixa`,
    )
    .all(hoje) as { dia: string; faixa: FaixaCiclo; min: number }[]) {
    const p = usados.get(r.dia) ?? { base: 0, especifica: 0 };
    p[r.faixa] = r.min;
    usados.set(r.dia, p);
  }
  return usados;
}

/** Distribui os pendentes a partir de hoje (gerando os que faltam, se `gerar`) e grava. */
function planejar(db: DatabaseSync, c: Cadastro, hoje: string, ciclo: CicloAtual, gerar: boolean): void {
  // Os pendentes são sempre do ciclo atual, ou sobras da base que passam a ser dele.
  const linhas = db
    .prepare(
      `SELECT id, faixa, materia_id AS materiaId, assunto_id AS assuntoId, duracao_min AS duracao, leitura_min AS leitura, estado
         FROM bloco_planejado WHERE ciclo_id = ? OR estado = 'pendente' ORDER BY ordem, id`,
    )
    .all(ciclo.id) as unknown as Linha[];
  const blocos = montarCiclo({
    materias: materiasDe(db, c, ciclo.registro_ate),
    tempos: temposDe(c),
    hoje,
    prova: c.prova,
    gerar,
    feitos: linhas.filter((b) => b.estado !== 'pendente'),
    pendentes: linhas.filter((b) => b.estado === 'pendente'),
    usados: usadosDe(db, hoje),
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
  db.exec('INSERT INTO ciclo (registro_ate) SELECT COALESCE(MAX(id), 0) FROM registro_bloco');
  planejar(db, c, hoje, cicloAtual(db)!, true);
}

/**
 * Põe o ciclo em dia: gera o 1º ou o seguinte, se for a hora, ou replaneja os pendentes que ficaram
 * para trás, na mesma sequência. `replanejar` força isso (a data da prova mudou). Sem nada a fazer,
 * não grava.
 */
export function atualizarCiclo(db: DatabaseSync, c: Cadastro, hoje: string, replanejar = false): void {
  if (!pronto(c, hoje) || provaPassada(c, hoje)) return;
  const ciclo = cicloAtual(db);
  if (!ciclo || terminou(db, c, ciclo)) gerarCiclo(db, c, hoje);
  else if (replanejar || db.prepare("SELECT 1 FROM bloco_planejado WHERE estado = 'pendente' AND dia < ? LIMIT 1").get(hoje)) {
    planejar(db, c, hoje, ciclo, false);
  }
}

/** O que o ciclo lê do edital e da semana: matérias, pesos, faixas, assuntos e tempo de cada dia. */
const lidoPeloCiclo = (c: Cadastro) =>
  JSON.stringify([c.edital.map((m) => [m.id, m.peso, m.faixaBase, m.assuntos.map((a) => a.id)]), temposDe(c)]);

/**
 * O cadastro foi salvo: se mudou algo que o ciclo lê, refaz os pendentes; feitos e em andamento
 * ficam e contam na rotação.
 */
export function refazerCiclo(db: DatabaseSync, antes: Cadastro, c: Cadastro, hoje: string): void {
  if (!pronto(c, hoje)) return;
  const ciclo = cicloAtual(db);
  if (ciclo && !(pronto(antes, hoje) && lidoPeloCiclo(antes) === lidoPeloCiclo(c))) {
    db.exec("DELETE FROM bloco_planejado WHERE estado = 'pendente'");
    planejar(db, c, hoje, ciclo, true);
  }
  atualizarCiclo(db, c, hoje);
}

/** Blocos pendentes em sequência, e o que "Meu ciclo" precisa pedir ou avisar. */
export function lerCiclo(db: DatabaseSync, c: Cadastro, hoje: string): Ciclo {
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
  return {
    faltamLimites,
    provaPassada: passou,
    especificasNaoCabem: !faltamLimites && cicloAtual(db) !== undefined && especificasNaoCabem(comPeso(c), temposDe(c)),
    nadaAteProva: pendentes.length > 0 && !blocos.length,
    blocos,
  };
}
