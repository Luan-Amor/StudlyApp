// Caderno de erros (história 6.1): lê os registros e separa os assuntos do edital nas três abas. Só leitura.
import type { DatabaseSync } from 'node:sqlite';
import type { Cadastro } from '../shared/cadastro.ts';
import { situacoes, type Caderno, type ItemCaderno, type RegistroCaderno, type Situacao } from '../shared/caderno.ts';
import { lerCadastro } from './cadastro.ts';

/** `ate`: o maior id lido; sem ele, todos. */
function registrosCaderno(db: DatabaseSync, ate = Number.MAX_SAFE_INTEGER): RegistroCaderno[] {
  return (
    db
      .prepare(
        `SELECT assunto_id AS assuntoId, substr(iniciado_em, 1, 10) AS dia, atividade = 'revisao' AS revisao,
                id <= (SELECT registro_ate FROM caderno WHERE id = 1) AS historico,
                novas, novas_certas AS certas, novas_chutes AS chutes, novas_consultadas AS consultadas
           FROM registro_bloco WHERE novas > 0 AND id <= ? ORDER BY iniciado_em, id`,
      )
      .all(ate) as unknown as (Omit<RegistroCaderno, 'revisao' | 'historico'> & { revisao: number; historico: number })[]
  ).map((r) => ({ ...r, revisao: r.revisao === 1, historico: r.historico === 1 }));
}

/** Situação do assunto logo depois do registro `ate`, mesmo que ele esteja retirado do edital. */
export const situacaoDe = (db: DatabaseSync, assuntoId: number, ate: number): Situacao | null =>
  situacoes(registrosCaderno(db, ate)).get(assuntoId) ?? null;

/** O caderno em `hoje`. Assunto retirado do edital não aparece, mas a situação dele volta com ele. */
export function lerCaderno(db: DatabaseSync, hoje: string, c: Cadastro = lerCadastro(db)): Caderno {
  const mapa = situacoes(registrosCaderno(db));
  const itens = c.edital.flatMap((m) =>
    m.assuntos.flatMap((a) => {
      const s = mapa.get(a.id!);
      if (!s) return [];
      const item: ItemCaderno = { assuntoId: a.id!, materia: m.nome, assunto: a.nome, degrau: s.t === 'dentro' ? s.degrau : null, data: s.data };
      return [{ item, peso: m.peso ?? 0 }];
    }),
  );
  // A ordenação é estável: no empate final, vale a ordem do edital.
  const porData = [...itens].sort((x, y) => x.item.data.localeCompare(y.item.data) || y.peso - x.peso).map((i) => i.item);
  const dentro = porData.filter((i) => i.degrau !== null);
  return {
    hoje,
    aFazer: dentro.filter((i) => i.data <= hoje),
    proximas: dentro.filter((i) => i.data > hoje),
    encerradas: itens
      .map((i) => i.item)
      .filter((i) => i.degrau === null)
      .sort((x, y) => y.data.localeCompare(x.data)),
  };
}
