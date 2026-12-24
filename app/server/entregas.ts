// Entregas (história 5.1): lê os registros e calcula quanto do edital está fechado. Só leitura.
import type { DatabaseSync } from 'node:sqlite';
import { porcentoFechado, topicosFechados, type EditalFechado, type RegistroNovas } from '../shared/entregas.ts';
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
