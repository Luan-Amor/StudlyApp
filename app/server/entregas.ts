// Entregas (histórias 5.1 e 5.2): lê os registros e calcula quanto do edital está fechado e o que foi estudado. Só leitura.
import type { DatabaseSync } from 'node:sqlite';
import { dataValida, tempoEstudo } from '../shared/cadastro.ts';
import {
  porcentoFechado,
  segundaDe,
  somarDias,
  topicosFechados,
  type Acerto,
  type DiaEntregas,
  type EditalFechado,
  type Entregas,
  type RegistroNovas,
} from '../shared/entregas.ts';
import { NOVAS_MIN } from '../shared/registro.ts';
import { lerCadastro } from './cadastro.ts';

/** Registros com questões novas, do bloco começado há mais tempo ao mais recente; no empate, na ordem em que foram gravados. */
function registrosNovas(db: DatabaseSync): RegistroNovas[] {
  return db
    .prepare(
      `SELECT assunto_id AS assuntoId, topico_id AS topicoId, novas,
              novas_certas - novas_chutes - novas_consultadas AS limpas
         FROM registro_bloco WHERE novas > 0 ORDER BY iniciado_em, id`,
    )
    .all() as unknown as RegistroNovas[];
}

/** "% do edital fechado"; 0 enquanto o cadastro não for concluído. */
export function editalFechado(db: DatabaseSync): EditalFechado {
  const { concluido, edital } = lerCadastro(db);
  return { porcento: concluido ? porcentoFechado(edital, topicosFechados(edital, registrosNovas(db))) : 0 };
}

/**
 * "Minhas entregas", com as horas da semana em que cai `data` (nula = a atual), limitada entre a do
 * primeiro registro e a atual. Nulo se a data é inválida.
 */
export function lerEntregas(db: DatabaseSync, data: string | null, hoje: string): Entregas | null {
  if (data !== null && !dataValida(data)) return null;
  const { edital, semana, limites } = lerCadastro(db);
  const novas = registrosNovas(db);
  const somar = (l: readonly RegistroNovas[]): Acerto => ({
    limpas: l.reduce((n, r) => n + r.limpas, 0),
    novas: l.reduce((n, r) => n + r.novas, 0),
  });
  const materiaDe = new Map(edital.flatMap((m) => m.assuntos.map((a) => [a.id!, m.id!] as const)));
  const topicos = topicosFechados(edital, novas);

  const atual = segundaDe(hoje);
  const { primeiro } = db.prepare('SELECT MIN(substr(iniciado_em, 1, 10)) AS primeiro FROM registro_bloco').get() as {
    primeiro: string | null;
  };
  const primeira = primeiro !== null && primeiro < atual ? segundaDe(primeiro) : atual;
  const pedida = data === null ? atual : segundaDe(data);
  const inicio = pedida < primeira ? primeira : pedida > atual ? atual : pedida;

  const { concluido_em } = db.prepare('SELECT concluido_em FROM cadastro WHERE id = 1').get() as { concluido_em: string | null };
  const conclusao = concluido_em?.slice(0, 10);
  const minutos = new Map(
    (
      db
        .prepare(
          `SELECT substr(iniciado_em, 1, 10) AS dia,
                  SUM(CASE tempo_tipo WHEN 'ativo' THEN minutos ELSE 0 END) AS ativo,
                  SUM(CASE tempo_tipo WHEN 'passivo' THEN minutos ELSE 0 END) AS passivo
             FROM registro_bloco WHERE substr(iniciado_em, 1, 10) BETWEEN ? AND ? GROUP BY 1`,
        )
        .all(inicio, somarDias(inicio, 6)) as { dia: string; ativo: number; passivo: number }[]
    ).map((r) => [r.dia, r]),
  );
  const dias = Array.from({ length: 7 }, (_, i): DiaEntregas => {
    const dia = somarDias(inicio, i);
    const { ativo = 0, passivo = 0 } = minutos.get(dia) ?? {};
    // A semana começa na segunda (dia_semana 1) e termina no domingo (0).
    return { dia, previsto: conclusao && dia >= conclusao ? tempoEstudo(semana, limites, (i + 1) % 7) : null, ativo, passivo };
  });
  const previstos = dias.flatMap((d) => d.previsto ?? []);

  return {
    blocos: novas.filter((r) => r.novas >= NOVAS_MIN).length,
    materias: edital.map((m, i) => ({
      ...topicos[i],
      nome: m.nome,
      ...somar(novas.filter((r) => materiaDe.get(r.assuntoId) === m.id)),
    })),
    retirados: somar(novas.filter((r) => !materiaDe.has(r.assuntoId))),
    total: somar(novas),
    semana: {
      previsto: previstos.length ? previstos.reduce((a, b) => a + b, 0) : null,
      ativo: dias.reduce((n, d) => n + d.ativo, 0),
      passivo: dias.reduce((n, d) => n + d.passivo, 0),
      dias,
      temAnterior: inicio > primeira,
      temProxima: inicio < atual,
    },
  };
}
