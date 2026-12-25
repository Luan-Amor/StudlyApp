// Cadastro do primeiro acesso e edição (história 1.2): leitura e gravação por seção.
// As regras vêm de shared/cadastro.ts, as mesmas da tela: o servidor recusa o que a tela recusa.
import type { DatabaseSync } from 'node:sqlite';
import {
  agoraLocal,
  faixaErro,
  faltas,
  dataErro,
  hojeLocal,
  JA_CONCLUIDO,
  limiteErro,
  LIMITE_TEXTO,
  NOME_DIA,
  pesoErro,
  sobreposicoes,
  textoConflito,
  TIPOS,
  type Assunto,
  type Cadastro,
  type Faixa,
  type Materia,
  type Modo,
  type Topico,
} from '../shared/cadastro.ts';
import { antesDeSalvar, atualizarCiclo, refazerCiclo } from './ciclo.ts';
import { apagarCronometroDaMateria } from './cronometro.ts';
import { transacao } from './db/open.ts';

/** Resultado de uma gravação: o cadastro inteiro, ou a lista do que foi recusado (nada gravado). */
export type Resultado = { ok: true; cadastro: Cadastro } | { ok: false; status: 400 | 422; erros: string[] };

/** Entrada que não tem a forma esperada (corpo malformado). */
class Malformado extends Error {}

interface Marcas {
  materia: number;
  assunto: number;
  topico: number;
}
/** Próximo id livre de cada tabela do edital, por banco aberto (só sobe). */
const MARCAS = new WeakMap<DatabaseSync, Marcas>();

function marcas(db: DatabaseSync): Marcas {
  let m = MARCAS.get(db);
  if (!m) {
    const max = (t: string) => (db.prepare(`SELECT COALESCE(MAX(id), 0) AS n FROM ${t}`).get() as { n: number }).n + 1;
    m = { materia: max('materia'), assunto: max('assunto'), topico: max('topico') };
    MARCAS.set(db, m);
  }
  return m;
}

// Leitura -----------------------------------------------------------------

/** O cadastro como as telas e o ciclo o veem: item retirado do edital fica de fora. */
export function lerCadastro(db: DatabaseSync): Cadastro {
  const mats = db.prepare('SELECT id, nome, peso, faixa_base FROM materia WHERE retirado_em IS NULL ORDER BY ordem, id').all() as {
    id: number;
    nome: string;
    peso: number | null;
    faixa_base: number;
  }[];
  const asss = db.prepare('SELECT id, materia_id, nome FROM assunto WHERE retirado_em IS NULL ORDER BY ordem, id').all() as {
    id: number;
    materia_id: number;
    nome: string;
  }[];
  const tops = db.prepare('SELECT id, assunto_id, nome FROM topico WHERE retirado_em IS NULL ORDER BY ordem, id').all() as {
    id: number;
    assunto_id: number;
    nome: string;
  }[];
  const edital: Materia[] = mats.map((m) => ({
    id: m.id,
    nome: m.nome,
    peso: m.peso,
    faixaBase: m.faixa_base === 1,
    assuntos: asss
      .filter((a) => a.materia_id === m.id)
      .map((a) => ({
        id: a.id,
        nome: a.nome,
        topicos: tops.filter((t) => t.assunto_id === a.id).map((t) => ({ id: t.id, nome: t.nome })),
      })),
  }));
  const prova = (db.prepare('SELECT data FROM prova WHERE id = 1').get() as { data: string | null } | undefined)?.data ?? null;
  const semana = (
    db.prepare('SELECT id, tipo, dia_semana, inicio_min, fim_min FROM faixa_horario ORDER BY dia_semana, inicio_min, id').all() as {
      id: number;
      tipo: Faixa['tipo'];
      dia_semana: number;
      inicio_min: number;
      fim_min: number;
    }[]
  ).map((f) => ({ id: f.id, tipo: f.tipo, dia: f.dia_semana, inicio: f.inicio_min, fim: f.fim_min }));
  const limites: (number | null)[] = Array(7).fill(null);
  for (const l of db.prepare('SELECT dia_semana, minutos FROM limite_dia').all() as { dia_semana: number; minutos: number }[]) {
    limites[l.dia_semana] = l.minutos;
  }
  const concluido =
    (db.prepare('SELECT concluido_em FROM cadastro WHERE id = 1').get() as { concluido_em: string | null } | undefined)
      ?.concluido_em != null;
  return { concluido, edital, prova, semana, limites };
}

// Forma da entrada ----------------------------------------------------------

const obj = (v: unknown): Record<string, unknown> => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Malformado('objeto esperado');
  return v as Record<string, unknown>;
};
const lista = (v: unknown): unknown[] => {
  if (!Array.isArray(v)) throw new Malformado('lista esperada');
  return v;
};
const texto = (v: unknown): string => {
  if (typeof v !== 'string') throw new Malformado('texto esperado');
  return v;
};
const idOpc = (v: unknown): number | undefined => {
  if (v === undefined || v === null) return undefined;
  if (!Number.isSafeInteger(v) || (v as number) <= 0) throw new Malformado('id inválido');
  return v as number;
};
const modoDe = (v: unknown): Modo => {
  if (v !== 'rascunho' && v !== 'aba') throw new Malformado('modo deve ser "rascunho" ou "aba"');
  return v;
};

function lerEdital(v: unknown): Materia[] {
  return lista(v).map((mv) => {
    const m = obj(mv);
    const peso = m.peso;
    if (peso !== null && peso !== undefined && typeof peso !== 'number') throw new Malformado('peso deve ser número');
    return {
      id: idOpc(m.id),
      nome: texto(m.nome),
      peso: (peso as number | null | undefined) ?? null,
      faixaBase: m.faixaBase === true,
      assuntos: lista(m.assuntos ?? []).map((av) => {
        const a = obj(av);
        return {
          id: idOpc(a.id),
          nome: texto(a.nome),
          topicos: lista(a.topicos ?? []).map((tv) => {
            const t = obj(tv);
            return { id: idOpc(t.id), nome: texto(t.nome) };
          }),
        };
      }),
    };
  });
}

function lerSemana(v: unknown): Faixa[] {
  return lista(v).map((fv) => {
    const f = obj(fv);
    if (typeof f.tipo !== 'string' || !TIPOS.includes(f.tipo as Faixa['tipo'])) throw new Malformado('tipo inválido');
    const n = (x: unknown) => {
      if (!Number.isInteger(x)) throw new Malformado('número inteiro esperado');
      return x as number;
    };
    return { id: idOpc(f.id), tipo: f.tipo as Faixa['tipo'], dia: n(f.dia), inicio: n(f.inicio), fim: n(f.fim) };
  });
}

/** Sete limites em minutos, por dia_semana (nulo = não informado), e o motivo de cada recusa. */
function lerLimites(v: unknown): { limites: (number | null)[]; erros: string[] } {
  const l = lista(v);
  if (l.length !== 7) throw new Malformado('limites deve ter sete posições');
  const erros: string[] = [];
  const limites = l.map((x, dia) => {
    if (x === null) return null;
    const e = typeof x === 'number' ? limiteErro(x) : LIMITE_TEXTO;
    if (e) erros.push(`Limite de ${NOME_DIA[dia]}: ${e}`);
    return e ? null : (x as number);
  });
  return { limites, erros };
}

function protegido(fn: () => Resultado): Resultado {
  try {
    return fn();
  } catch (err) {
    if (err instanceof Malformado) return { ok: false, status: 400, erros: [err.message] };
    throw err;
  }
}

/**
 * O rascunho é do primeiro acesso: com o cadastro concluído, vem de uma tela antiga e apagaria o que está
 * gravado. Vem depois de conferir a forma do corpo (400) e antes das regras de conteúdo.
 */
function recusarRascunho(db: DatabaseSync, modo: Modo): Resultado | null {
  return modo === 'rascunho' && lerCadastro(db).concluido ? { ok: false, status: 422, erros: [JA_CONCLUIDO] } : null;
}

// Edital --------------------------------------------------------------------

/**
 * Tira do edital os itens fora de `manter`, inclusive os que já estavam retirados: guarda (com a
 * primeira data de retirada) o que ainda tem vínculo e apaga o resto. Nenhum registro muda, a não
 * ser `bloco_id`, que fica nulo quando o bloco sai com a matéria. A ordem importa: cada passo já
 * apagou o que podia sair, então o que resta abaixo de um item é motivo para guardá-lo.
 */
function tirarAusentes(db: DatabaseSync, manter: Record<keyof Marcas, number[]>, quando: string): void {
  const ausentes = (tabela: keyof Marcas) => {
    const ficam = new Set(manter[tabela]);
    return (db.prepare(`SELECT id FROM ${tabela}`).all() as { id: number }[]).map((r) => r.id).filter((id) => !ficam.has(id));
  };
  const [materias, assuntos, topicos] = [ausentes('materia'), ausentes('assunto'), ausentes('topico')];
  /** `vinculos`: tabela e coluna do que segura o item no banco. */
  const tirar = (tabela: keyof Marcas, ids: number[], vinculos: [tabela: string, coluna: string][]) => {
    const presos = vinculos.map(([t, coluna]) => db.prepare(`SELECT 1 FROM ${t} WHERE ${coluna} = ? LIMIT 1`));
    const guardar = db.prepare(`UPDATE ${tabela} SET retirado_em = COALESCE(retirado_em, ?) WHERE id = ?`);
    const apagar = db.prepare(`DELETE FROM ${tabela} WHERE id = ?`);
    for (const id of ids) {
      if (presos.some((p) => p.get(id) !== undefined)) guardar.run(quando, id);
      else apagar.run(id);
    }
  };

  const semBlocos = db.prepare('DELETE FROM bloco_planejado WHERE materia_id = ?');
  for (const id of materias) {
    apagarCronometroDaMateria(db, id);
    semBlocos.run(id);
  }
  // O pendente não segura o assunto: sem ele, o ciclo o refaz.
  const soltar = db.prepare("UPDATE bloco_planejado SET assunto_id = NULL WHERE assunto_id = ? AND estado = 'pendente'");
  for (const id of assuntos) soltar.run(id);
  tirar('topico', topicos, [['registro_bloco', 'topico_id']]);
  tirar('assunto', assuntos, [['registro_bloco', 'assunto_id'], ['topico', 'assunto_id'], ['bloco_planejado', 'assunto_id']]);
  tirar('materia', materias, [['assunto', 'materia_id']]);
}

/**
 * Grava o edital inteiro: atualiza por id, insere o que vem sem id (ou com id que não existe mais,
 * caso do Desfazer) e tira do edital o que não veio: guarda como retirado o que ainda tem registro
 * ou bloco, apaga o resto. O id de um item retirado o devolve ao edital, com os registros. Com o
 * cadastro concluído, refaz os blocos pendentes. Tudo numa transação.
 */
export function salvarEdital(db: DatabaseSync, corpo: unknown, hoje = hojeLocal(), agora = new Date()): Resultado {
  return protegido(() => {
    const b = obj(corpo);
    const modo = modoDe(b.modo);
    const edital = lerEdital(b.edital);

    const erros: string[] = [];
    const vistos = { m: new Set<number>(), a: new Set<number>(), t: new Set<number>() };
    const repetido = (s: Set<number>, id: number | undefined) => {
      if (id === undefined) return false;
      if (s.has(id)) return true;
      s.add(id);
      return false;
    };
    edital.forEach((m) => {
      if (repetido(vistos.m, m.id)) throw new Malformado('id de matéria repetido');
      if (!m.nome.trim()) erros.push('Toda matéria precisa de um nome.');
      if (m.peso !== null) {
        const e = pesoErro(m.peso);
        if (e) erros.push(`${m.nome.trim() || 'Matéria sem nome'}: ${e}`);
      }
      m.assuntos.forEach((a) => {
        if (repetido(vistos.a, a.id)) throw new Malformado('id de assunto repetido');
        if (!a.nome.trim()) erros.push(`${m.nome}: todo assunto precisa de um nome.`);
        a.topicos.forEach((t) => {
          if (repetido(vistos.t, t.id)) throw new Malformado('id de tópico repetido');
          if (!t.nome.trim()) erros.push(`${m.nome}: todo tópico precisa de um nome.`);
        });
      });
    });
    const recusa = recusarRascunho(db, modo);
    if (recusa) return recusa;
    if (modo === 'aba') {
      for (const f of faltas({ edital, prova: null, semana: [], limites: [] }, hoje, 'edital')) erros.push(f.texto);
    }
    if (erros.length) return { ok: false, status: 422, erros: [...new Set(erros)] };

    transacao(db, () => {
      const antes = antesDeSalvar(db, lerCadastro(db), hoje);
      const existe = (tabela: string, id: number) =>
        db.prepare(`SELECT 1 FROM ${tabela} WHERE id = ?`).get(id) !== undefined;
      const manter = { materia: [] as number[], assunto: [] as number[], topico: [] as number[] };
      // Itens novos recebem id acima de qualquer id já usado enquanto o servidor roda (o esquema
      // não tem AUTOINCREMENT): um id liberado por exclusão nunca vai para um item novo, e o
      // Desfazer pode devolver o item com o id antigo sem colidir.
      const proximo = marcas(db);
      const ver = (t: keyof Marcas, id: number | undefined) => {
        if (id !== undefined && id >= proximo[t]) proximo[t] = id + 1;
      };
      for (const m of edital) {
        ver('materia', m.id);
        for (const a of m.assuntos) {
          ver('assunto', a.id);
          for (const t of a.topicos) ver('topico', t.id);
        }
      }

      const gravarMateria = (m: Materia, ordem: number): number => {
        const vals = [m.nome.trim(), m.peso, m.faixaBase ? 1 : 0, ordem] as const;
        if (m.id !== undefined && existe('materia', m.id)) {
          db.prepare('UPDATE materia SET nome = ?, peso = ?, faixa_base = ?, ordem = ?, retirado_em = NULL WHERE id = ?').run(...vals, m.id);
          return m.id;
        }
        const r = db
          .prepare('INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (?, ?, ?, ?, ?)')
          .run(m.id ?? proximo.materia++, ...vals);
        return Number(r.lastInsertRowid);
      };
      const gravarAssunto = (a: Assunto, materiaId: number, ordem: number): number => {
        if (a.id !== undefined && existe('assunto', a.id)) {
          db.prepare('UPDATE assunto SET materia_id = ?, nome = ?, ordem = ?, retirado_em = NULL WHERE id = ?').run(materiaId, a.nome.trim(), ordem, a.id);
          return a.id;
        }
        const r = db
          .prepare('INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (?, ?, ?, ?)')
          .run(a.id ?? proximo.assunto++, materiaId, a.nome.trim(), ordem);
        return Number(r.lastInsertRowid);
      };
      const gravarTopico = (t: Topico, assuntoId: number, ordem: number): number => {
        if (t.id !== undefined && existe('topico', t.id)) {
          db.prepare('UPDATE topico SET assunto_id = ?, nome = ?, ordem = ?, retirado_em = NULL WHERE id = ?').run(assuntoId, t.nome.trim(), ordem, t.id);
          return t.id;
        }
        const r = db
          .prepare('INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (?, ?, ?, ?)')
          .run(t.id ?? proximo.topico++, assuntoId, t.nome.trim(), ordem);
        return Number(r.lastInsertRowid);
      };

      edital.forEach((m, i) => {
        const mid = gravarMateria(m, i + 1);
        manter.materia.push(mid);
        m.assuntos.forEach((a, j) => {
          const aid = gravarAssunto(a, mid, j + 1);
          manter.assunto.push(aid);
          a.topicos.forEach((t, k) => manter.topico.push(gravarTopico(t, aid, k + 1)));
        });
      });

      tirarAusentes(db, manter, agoraLocal(agora));
      refazerCiclo(db, antes, lerCadastro(db), hoje);
    });
    return { ok: true, cadastro: lerCadastro(db) };
  });
}

// Data da prova -------------------------------------------------------------

export function salvarProva(db: DatabaseSync, corpo: unknown, hoje = hojeLocal()): Resultado {
  return protegido(() => {
    const b = obj(corpo);
    const modo = modoDe(b.modo);
    const data = b.data === null || b.data === undefined || b.data === '' ? null : texto(b.data);
    const recusa = recusarRascunho(db, modo);
    if (recusa) return recusa;
    // Rascunho aceita apagar a data (fica sem data); o que vier preenchido segue a mesma regra da tela.
    if (data !== null || modo === 'aba') {
      const e = dataErro(data, hoje);
      if (e) return { ok: false, status: 422, erros: [e] };
    }
    transacao(db, () => {
      db.prepare('INSERT INTO prova (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data').run(data);
      atualizarCiclo(db, lerCadastro(db), hoje, 'completo');
    });
    return { ok: true, cadastro: lerCadastro(db) };
  });
}

// Semana-tipo ---------------------------------------------------------------

/**
 * Substitui todas as faixas e os limites, depois de conferir cada um e as sobreposições.
 * Sem `limites` no corpo, ficam os que já estavam salvos. Se o cadastro já estava concluído,
 * refaz os blocos pendentes (ou monta o 1º ciclo, se faltavam os limites) na mesma transação.
 */
export function salvarSemana(db: DatabaseSync, corpo: unknown, hoje = hojeLocal()): Resultado {
  return protegido(() => {
    const b = obj(corpo);
    const modo = modoDe(b.modo);
    const semana = lerSemana(b.semana);
    const { limites, erros } =
      b.limites === undefined ? { limites: lerCadastro(db).limites, erros: [] as string[] } : lerLimites(b.limites);
    const recusa = recusarRascunho(db, modo);
    if (recusa) return recusa;

    for (const f of semana) {
      const e = faixaErro(f);
      if (e) erros.push(e);
    }
    if (!erros.length) for (const c of sobreposicoes(semana)) erros.push(textoConflito(c));
    if (!erros.length && modo === 'aba') {
      for (const f of faltas({ edital: [], prova: null, semana, limites }, hoje, 'semana')) erros.push(f.texto);
    }
    if (erros.length) return { ok: false, status: 422, erros: [...new Set(erros)] };

    transacao(db, () => {
      const antes = antesDeSalvar(db, lerCadastro(db), hoje);
      db.exec('DELETE FROM faixa_horario');
      const ins = db.prepare('INSERT INTO faixa_horario (id, tipo, dia_semana, inicio_min, fim_min) VALUES (?, ?, ?, ?, ?)');
      const usados = new Set<number>();
      for (const f of semana) {
        const id = f.id !== undefined && !usados.has(f.id) ? f.id : null;
        if (id !== null) usados.add(id);
        ins.run(id, f.tipo, f.dia, f.inicio, f.fim);
      }
      db.exec('DELETE FROM limite_dia');
      const insLimite = db.prepare('INSERT INTO limite_dia (dia_semana, minutos) VALUES (?, ?)');
      limites.forEach((m, dia) => {
        if (m !== null) insLimite.run(dia, m);
      });
      refazerCiclo(db, antes, lerCadastro(db), hoje);
    });
    return { ok: true, cadastro: lerCadastro(db) };
  });
}

// Conclusão -----------------------------------------------------------------

/** Conclui o cadastro se nada faltar: grava concluido_em e o 1º ciclo, ou nenhum dos dois. */
export function concluir(db: DatabaseSync, hoje = hojeLocal(), agora = new Date()): Resultado {
  const atual = lerCadastro(db);
  const f = faltas(atual, hoje);
  if (f.length) return { ok: false, status: 422, erros: f.map((x) => x.texto) };
  transacao(db, () => {
    if (!atual.concluido) db.prepare('UPDATE cadastro SET concluido_em = ? WHERE id = 1').run(agoraLocal(agora));
    atualizarCiclo(db, lerCadastro(db), hoje);
  });
  return { ok: true, cadastro: lerCadastro(db) };
}
