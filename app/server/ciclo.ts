// Ciclo de estudos (história 2.1): grava o 1º ciclo e o lê para "Meu ciclo".
// A montagem é pura e fica em shared/ciclo.ts; aqui só entram e saem dados do banco.
import type { DatabaseSync } from 'node:sqlite';
import { tempoEstudo, type Cadastro } from '../shared/cadastro.ts';
import {
  montarCiclo,
  questoes,
  type BlocoCiclo,
  type Ciclo,
  type FaixaCiclo,
  type MateriaCiclo,
} from '../shared/ciclo.ts';

const temposDe = (c: Cadastro): number[] => [0, 1, 2, 3, 4, 5, 6].map((d) => tempoEstudo(c.semana, c.limites, d));

/** Matérias com peso, com o acerto limpo e o histórico de cada assunto. */
function materiasDe(db: DatabaseSync, c: Cadastro): MateriaCiclo[] {
  // Acerto limpo: só questões novas, sem chute e sem consulta (glossário).
  const acertos = new Map(
    (
      db
        .prepare(
          `SELECT assunto_id, SUM(novas_certas - novas_chutes - novas_consultadas) * 1.0 / SUM(novas) AS acerto
             FROM registro_bloco GROUP BY assunto_id`,
        )
        .all() as { assunto_id: number; acerto: number | null }[]
    ).map((r) => [r.assunto_id, r.acerto ?? 0]),
  );
  const planejados = new Set(
    (
      db.prepare('SELECT DISTINCT assunto_id FROM bloco_planejado WHERE assunto_id IS NOT NULL').all() as { assunto_id: number }[]
    ).map((r) => r.assunto_id),
  );
  return c.edital
    .filter((m) => m.peso !== null)
    .map((m) => ({
      id: m.id!,
      faixaBase: m.faixaBase,
      peso: m.peso!,
      prioridade: m.peso!,
      assuntos: m.assuntos.map((a) => ({
        id: a.id!,
        acerto: acertos.get(a.id!) ?? 0,
        visto: acertos.has(a.id!) || planejados.has(a.id!),
      })),
    }));
}

/** Monta e grava o 1º ciclo, se ainda não houver blocos. Chamar dentro de uma transação. */
export function garantirCiclo(db: DatabaseSync, c: Cadastro, hoje: string): void {
  if (db.prepare('SELECT 1 FROM bloco_planejado LIMIT 1').get()) return;
  const ins = db.prepare(
    `INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, dia, leitura_min)
     VALUES (?, ?, ?, 'questoes', ?, ?, ?, ?)`,
  );
  montarCiclo({ materias: materiasDe(db, c), tempos: temposDe(c), hoje }).forEach((b, i) =>
    ins.run(b.faixa, b.materiaId, b.assuntoId, b.duracao, i + 1, b.dia, b.leitura),
  );
}

/** Blocos pendentes em sequência, e o que "Meu ciclo" precisa avisar. */
export function lerCiclo(db: DatabaseSync, c: Cadastro): Ciclo {
  const blocos: BlocoCiclo[] = (
    db
      .prepare(
        `SELECT b.id, b.dia, b.faixa, m.nome AS materia, a.nome AS assunto, b.duracao_min, b.leitura_min
           FROM bloco_planejado b
           JOIN materia m ON m.id = b.materia_id
           LEFT JOIN assunto a ON a.id = b.assunto_id
          WHERE b.estado = 'pendente' AND b.dia IS NOT NULL
          ORDER BY b.ordem, b.id`,
      )
      .all() as {
      id: number;
      dia: string;
      faixa: FaixaCiclo;
      materia: string;
      assunto: string | null;
      duracao_min: number;
      leitura_min: number;
    }[]
  ).map((b) => ({
    id: b.id,
    dia: b.dia,
    faixa: b.faixa,
    materia: b.materia,
    assunto: b.assunto,
    duracao: b.duracao_min,
    questoes: questoes(b.duracao_min),
    leitura: b.leitura_min,
  }));
  const faltamLimites = c.limites.some((l) => l === null);
  // Pelo ciclo gravado (blocos em qualquer estado), não pelos limites de agora: editar não o refaz.
  const faixas = (db.prepare('SELECT DISTINCT faixa FROM bloco_planejado').all() as { faixa: FaixaCiclo }[]).map((r) => r.faixa);
  return {
    faltamLimites,
    especificasNaoCabem:
      !faltamLimites && c.edital.some((m) => !m.faixaBase) && faixas.length > 0 && !faixas.includes('especifica'),
    blocos,
  };
}
