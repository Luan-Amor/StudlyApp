// História 8.2: acrescentar ou trocar o edital não muda registro nenhum, e tudo o que sai aparece em "O que sai".
// Do texto ao banco, com as funções de verdade: lerEdital, juntar, editalParaEnvio e salvarEdital. Os registros e os
// estados dos blocos são gravados direto no banco temporário.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Materia, Modo } from '../shared/cadastro.ts';
import { chaveNome, lerEdital } from '../shared/importar.ts';
import { avisosDeSaida, diferenca, juntar, textoResumo, type Contagem, type Jeito, type Saida } from '../shared/juntar.ts';
import { deCadastro, editalParaEnvio, novaChave, type MateriaT } from '../web/src/api.ts';
import { tirarItem } from '../web/src/itens.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { openDb } from './db/open.ts';
import { lerEntregas } from './entregas.ts';
import { diasEstudados } from './registro.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-juntar-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const HOJE = '2026-12-23';
const AGORA = new Date(2026, 11, 23, 14, 5, 9);
const RETIRADA = '2026-12-23T14:05:09';
const JEITOS: Jeito[] = ['acrescentar', 'trocar'];

type Linha = Record<string, any>;
type Tabela = 'materia' | 'assunto' | 'topico';
const linhas = (db: DatabaseSync, sql: string, ...p: (string | number)[]): Linha[] => db.prepare(sql).all(...p).map((r) => ({ ...r }));
const item = (db: DatabaseSync, tabela: Tabela, id: number): Linha | undefined => linhas(db, `SELECT * FROM ${tabela} WHERE id = ?`, id)[0];
const registros = (db: DatabaseSync) => linhas(db, 'SELECT * FROM registro_bloco ORDER BY id');
const blocos = (db: DatabaseSync) => linhas(db, 'SELECT id, materia_id, assunto_id, estado FROM bloco_planejado ORDER BY id');
const dias = (db: DatabaseSync) => diasEstudados(db, '2026-12-01', '2026-12-31')!;

const assunto = (nome: string, ...topicos: string[]) => ({ nome, topicos: topicos.map((t) => ({ nome: t })) });
const materia = (nome: string, ...assuntos: Materia['assuntos']): Materia => ({ nome, peso: 10, faixaBase: false, assuntos });
const PARTIDA: Materia[] = [
  { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [assunto('Sintaxe', 'Concordância', 'Regência')] },
  { nome: 'Direito Administrativo', peso: 25, faixaBase: false, assuntos: [assunto('Atos', 'Atributos')] },
];

/** Roda o teste com o cadastro concluído, e portanto com ciclo, e fecha o banco no fim. */
function com(edital: Materia[], fn: (db: DatabaseSync) => void) {
  const db = openDb(join(tmp, `j${++n}.db`));
  try {
    assert.ok(salvarEdital(db, { modo: 'aba', edital }, HOJE).ok);
    assert.ok(salvarProva(db, { modo: 'aba', data: '2027-06-12' }, HOJE).ok);
    const semana = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ tipo: 'sono', dia, inicio: 1380, fim: 420 }));
    assert.ok(salvarSemana(db, { modo: 'aba', semana, limites: Array(7).fill(60) }, HOJE).ok);
    assert.ok(concluir(db, HOJE, AGORA).ok);
    fn(db);
  } finally {
    db.close();
  }
}
const registrar = (db: DatabaseSync, assuntoId: number, r: { topico?: number; bloco?: number; em?: string; novas?: number } = {}) =>
  Number(
    db
      .prepare(
        `INSERT INTO registro_bloco (bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
         VALUES (?, ?, ?, 'questoes', 'ativo', ?, 30, ?, 5)`,
      )
      .run(r.bloco ?? null, assuntoId, r.topico ?? null, r.em ?? '2026-12-22T08:00:00', r.novas ?? 12).lastInsertRowid,
  );
const bloco = (db: DatabaseSync, assuntoId: number, estado: string): number =>
  Number(
    db
      .prepare(
        `INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, ciclo_id, iniciado_em)
         SELECT CASE m.faixa_base WHEN 1 THEN 'base' ELSE 'especifica' END, m.id, a.id, 'questoes', 20, 0, ?, ?, (SELECT MAX(id) FROM ciclo), ?
           FROM assunto a JOIN materia m ON m.id = a.materia_id WHERE a.id = ?`,
      )
      .run(estado, HOJE, estado === 'pendente' ? null : '2026-12-23T08:00:00', assuntoId).lastInsertRowid,
  );

const emTela = (db: DatabaseSync): MateriaT[] => deCadastro(lerCadastro(db)).edital;
/** O que a tela faz: junta o texto, dá peso ao que entrou e salva. */
function importar(db: DatabaseSync, antes: MateriaT[], texto: string, jeito: Jeito, modo: Modo = 'aba') {
  const lidas = lerEdital(texto).materias;
  assert.ok(lidas.length);
  const { edital } = juntar(antes, lidas, jeito, novaChave);
  const dif = diferenca(antes, edital);
  for (const m of edital) if (!m.pesoTexto) Object.assign(m, { pesoTexto: '15', peso: 15 });
  const envio = editalParaEnvio(edital, modo).edital;
  const r = salvarEdital(db, { modo, edital: envio }, HOJE, AGORA);
  assert.ok(r.ok, r.ok ? '' : r.erros.join(' '));
  return { edital, dif, envio };
}

test('E08-REQ-30/32/36: trocar e salvar mantém o que ficou e guarda o que saiu com registro', () =>
  com(PARTIDA, (db) => {
    const antes = emTela(db);
    const [lp, da] = antes;
    const [sintaxe, atos] = [lp.assuntos[0], da.assuntos[0]];
    const [concordancia, regencia] = sintaxe.topicos;
    registrar(db, sintaxe.id!, { topico: concordancia.id });
    registrar(db, sintaxe.id!, { em: '2026-12-21T08:00:00' });
    registrar(db, atos.id!, { em: '2026-12-20T08:00:00' });
    const [reg, estudados] = [registros(db), dias(db)];

    importar(db, antes, 'LINGUA PORTUGUESA: 1 SINTAXE. 1.1 Regencia. 1.2 Crase. 2 Ortografia.\nINFORMÁTICA: 1 Redes.', 'trocar');
    const { edital } = lerCadastro(db);
    assert.deepEqual(edital.map((m) => [m.nome, m.peso, m.faixaBase]), [['Língua Portuguesa', 20, true], ['Informática', 15, false]]);
    assert.deepEqual([edital[0].id, edital[0].assuntos[0].id, edital[0].assuntos[0].topicos[0].id], [lp.id, sintaxe.id, regencia.id]);
    assert.deepEqual(edital[0].assuntos.map((a) => [a.nome, a.topicos.map((t) => t.nome)]), [['Sintaxe', ['Regência', 'Crase']], ['Ortografia', []]]);
    for (const [tabela, id] of [['topico', concordancia.id], ['materia', da.id], ['assunto', atos.id]] as const) {
      assert.equal(item(db, tabela, id!)?.retirado_em, RETIRADA, tabela);
    }
    assert.equal(item(db, 'assunto', sintaxe.id!)!.retirado_em, null);
    assert.deepEqual(registros(db), reg);
    assert.deepEqual(dias(db), estudados);
  }));

test('E08-REQ-32/36: trocar e salvar mantém o peso, o acerto e os dias estudados, ao sair outra matéria ou só um tópico', () => {
  for (const [texto, sobraram] of [
    ['LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.', ['Língua Portuguesa']],
    // Sai só "Concordância", que tem registros.
    ['LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência.\nDIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.', ['Língua Portuguesa', 'Direito Administrativo']],
  ] as const) {
    com(PARTIDA, (db) => {
      const antes = emTela(db);
      const [sintaxe, atos] = [antes[0].assuntos[0], antes[1].assuntos[0]];
      registrar(db, sintaxe.id!, { topico: sintaxe.topicos[0].id });
      registrar(db, sintaxe.id!, { topico: sintaxe.topicos[1].id, em: '2026-12-21T08:00:00', novas: 20 });
      registrar(db, atos.id!, { em: '2026-12-20T08:00:00', novas: 15 });
      // O acerto como em "Minhas entregas".
      const ler = () => {
        const { edital } = lerCadastro(db);
        return lerEntregas(db, null, HOJE)!.materias.map(({ nome, limpas, novas }, i) => ({ nome, peso: edital[i].peso, limpas, novas }));
      };
      const [de, estudados] = [ler(), dias(db)];
      assert.deepEqual(de, [
        { nome: 'Língua Portuguesa', peso: 20, limpas: 10, novas: 32 },
        { nome: 'Direito Administrativo', peso: 25, limpas: 5, novas: 15 },
      ]);
      const { dif } = importar(db, antes, texto, 'trocar');
      assert.equal(dif.saem.topicos, 1);
      assert.deepEqual(ler(), de.slice(0, sobraram.length));
      assert.deepEqual(lerCadastro(db).edital.map((m) => m.nome), sobraram);
      assert.deepEqual(dias(db), estudados);
    });
  }
});

test('E08-REQ-29/32: acrescentar e salvar mantém todos os ids, os registros e os blocos feitos', () =>
  com(PARTIDA, (db) => {
    const antes = emTela(db);
    const feito = bloco(db, antes[1].assuntos[0].id!, 'feito');
    registrar(db, antes[1].assuntos[0].id!, { bloco: feito });
    const reg = registros(db);
    importar(db, antes, 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Vícios.\nINFORMÁTICA: 1 Redes.', 'acrescentar');
    const { edital } = lerCadastro(db);
    assert.deepEqual(edital[0], editalParaEnvio(antes, 'aba').edital[0]);
    assert.deepEqual([edital[1].id, edital[1].assuntos[0].id], [antes[1].id, antes[1].assuntos[0].id]);
    assert.deepEqual(edital.map((m) => m.nome), ['Língua Portuguesa', 'Direito Administrativo', 'Informática']);
    assert.deepEqual(registros(db), reg);
    assert.ok(blocos(db).some((b) => b.id === feito && b.estado === 'feito'));
  }));

test('E08-REQ-31: assunto de mesmo nome em outra matéria é novo, sem registros; o antigo fica guardado', () =>
  com(PARTIDA, (db) => {
    const antes = emTela(db);
    const atos = antes[1].assuntos[0].id!;
    registrar(db, atos);
    const reg = registros(db);
    importar(db, antes, 'DIREITO CIVIL: 1 Atos.', 'trocar');
    const [civil] = lerCadastro(db).edital;
    assert.deepEqual([civil.nome, civil.assuntos[0].nome], ['Direito Civil', 'Atos']);
    assert.notEqual(civil.assuntos[0].id, atos);
    assert.deepEqual(linhas(db, 'SELECT id FROM registro_bloco WHERE assunto_id = ?', civil.assuntos[0].id!), []);
    assert.equal(item(db, 'assunto', atos)!.retirado_em, RETIRADA);
    assert.deepEqual(registros(db), reg);
  }));

test('E08-REQ-31: item já retirado não volta pelo nome, nos dois modos', () => {
  for (const jeito of JEITOS) {
    com(PARTIDA, (db) => {
      const [lp, da] = emTela(db);
      const atos = da.assuntos[0].id!;
      registrar(db, atos);
      assert.ok(salvarEdital(db, { modo: 'aba', edital: editalParaEnvio([lp], 'aba').edital }, HOJE, AGORA).ok);
      const reg = registros(db);
      importar(db, emTela(db), 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.', jeito);
      const novo = lerCadastro(db).edital.at(-1)!;
      assert.equal(novo.nome, 'Direito Administrativo');
      assert.notEqual(novo.id, da.id);
      assert.notEqual(novo.assuntos[0].id, atos);
      assert.deepEqual([item(db, 'materia', da.id!)!.retirado_em, item(db, 'assunto', atos)!.retirado_em], [RETIRADA, RETIRADA]);
      assert.deepEqual(registros(db), reg);
    });
  }
});

test('E08-REQ-31/34: colar o próprio edital, com iguais nos três níveis e registros nos segundos: ids e registros iguais', () => {
  const edital = [
    materia('Direito', assunto('Atos', 'Forma', 'Forma'), assunto('Penas', 'Multa'), assunto('Atos', 'Prazo')),
    materia('Informática', assunto('Redes', 'LAN')),
    materia('Direito', assunto('Atos', 'Forma')),
  ];
  const texto = 'DIREITO: 1 Atos. 1.1 Forma. 1.2 Prazo. 2 Penas. 2.1 Multa.\nINFORMÁTICA: 1 Redes. 1.1 LAN.';
  for (const jeito of JEITOS) {
    com(edital, (db) => {
      const antes = emTela(db);
      registrar(db, antes[0].assuntos[0].id!, { topico: antes[0].assuntos[0].topicos[1].id });
      registrar(db, antes[0].assuntos[2].id!);
      registrar(db, antes[2].assuntos[0].id!, { topico: antes[2].assuntos[0].topicos[0].id });
      const reg = registros(db);
      const { dif } = importar(db, antes, texto, jeito);
      assert.deepEqual([dif.entram, dif.saem], Array(2).fill({ materias: 0, assuntos: 0, topicos: 0 }));
      const depois = lerCadastro(db).edital;
      const [d1, info, d2] = antes.map((m) => m.id);
      assert.deepEqual(depois.map((m) => m.id), jeito === 'trocar' ? [d1, d2, info] : [d1, info, d2]);
      const [x, y, z] = antes[0].assuntos.map((a) => a.id);
      assert.deepEqual(depois[0].assuntos.map((a) => a.id), jeito === 'trocar' ? [x, z, y] : [x, y, z]);
      for (const t of ['materia', 'assunto', 'topico']) assert.deepEqual(linhas(db, `SELECT id FROM ${t} WHERE retirado_em IS NOT NULL`), []);
      assert.deepEqual(registros(db), reg);
    });
  }
});

test('E08-REQ-31: "C#" mantém o id, "C++" é novo, e "C" mantém os registros', () =>
  com([materia('Informática', assunto('C', 'Ponteiros'), assunto('C#', 'Classes'))], (db) => {
    const antes = emTela(db);
    const [c, cs] = antes[0].assuntos.map((a) => a.id!);
    registrar(db, c);
    const reg = registros(db);
    importar(db, antes, 'INFORMÁTICA: 1 C#. 2 C++.', 'acrescentar');
    const { assuntos } = lerCadastro(db).edital[0];
    assert.deepEqual(assuntos.map((a) => a.nome), ['C', 'C#', 'C++']);
    assert.deepEqual(assuntos.slice(0, 2).map((a) => a.id), [c, cs]);
    assert.deepEqual(linhas(db, 'SELECT id FROM registro_bloco WHERE assunto_id = ?', assuntos[2].id!), []);
    assert.deepEqual(registros(db), reg);
  }));

test('E08-REQ-35/36: sai a matéria com bloco feito e em andamento: os blocos saem, os registros e os dias ficam', () =>
  com(PARTIDA, (db) => {
    const antes = emTela(db);
    const [lp, da] = antes;
    const atos = da.assuntos[0].id!;
    const feito = bloco(db, atos, 'feito');
    bloco(db, atos, 'em_andamento');
    registrar(db, atos, { bloco: feito, em: '2026-12-21T08:00:00' });
    registrar(db, atos, { em: '2026-12-20T08:00:00', novas: 10 });
    registrar(db, lp.assuntos[0].id!, { em: '2026-12-22T08:00:00' });
    const [reg, estudados] = [registros(db), dias(db)];
    assert.equal(estudados.total, 3);
    const { dif } = importar(db, antes, 'LÍNGUA PORTUGUESA: 1 Sintaxe.', 'trocar');
    assert.ok(avisosDeSaida(dif, true).some((a) => a.endsWith('inclusive os já feitos e o que estiver em andamento.')));
    assert.deepEqual(blocos(db).filter((b) => b.materia_id === da.id), []);
    assert.ok(blocos(db).some((b) => b.materia_id === lp.id));
    assert.deepEqual(registros(db), reg.map((r) => (r.bloco_id === feito ? { ...r, bloco_id: null } : r)));
    assert.deepEqual(dias(db), estudados);
  }));

test('BUG-01/02 (E08-REQ-31/32): trocar em duas partes e salvar: edital, ids, registros e blocos iguais', () => {
  for (const segundo of JEITOS) {
    com(PARTIDA, (db) => {
      const salvo = emTela(db);
      registrar(db, salvo[0].assuntos[0].id!, { topico: salvo[0].assuntos[0].topicos[0].id });
      registrar(db, salvo[1].assuntos[0].id!, { bloco: bloco(db, salvo[1].assuntos[0].id!, 'feito'), em: '2026-12-21T08:00:00' });
      const estado = () => [lerCadastro(db).edital, registros(db), blocos(db)];
      const antes = estado();
      const [lp, da] = ['LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.', 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.'];
      const parte = juntar(salvo, lerEdital(lp).materias, 'trocar', novaChave, salvo).edital;
      assert.equal(parte.length, 1);
      const tudo = juntar(parte, lerEdital(segundo === 'trocar' ? `${lp}\n${da}` : da).materias, segundo, novaChave, salvo).edital;
      assert.ok(salvarEdital(db, { modo: 'aba', edital: editalParaEnvio(tudo, 'aba').edital }, HOJE, AGORA).ok);
      assert.deepEqual(estado(), antes);
    });
  }
});

// Sorteio ---------------------------------------------------------------------

/** mulberry32: a mesma semente dá sempre os mesmos casos. */
function sorteador(semente: number) {
  let s = semente;
  return (max: number): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % max;
  };
}

test('E08-REQ-29/30/35/36: editais e textos sorteados: nenhum registro muda, e tudo o que some do pedido está em "O que sai"', () => {
  const r = sorteador(82);
  const NOMES = ['Alfa', 'Beta', 'Gama', 'Delta'];
  const vezes = <T>(quantos: number, fn: () => T): T[] => Array.from({ length: quantos }, fn);
  const nome = (tipo: string) => `${NOMES[r(4)]} ${tipo}`;
  const sortear = () => vezes(1 + r(4), () => materia(nome('Geral'), ...vezes(r(4), () => assunto(nome('assunto'), ...vezes(r(3), () => nome('tópico'))))));
  const comoTexto = (e: Materia[]) =>
    e
      .map(
        (m) =>
          `${m.nome.toUpperCase()}: ${m.assuntos.map((a, i) => `${i + 1} ${a.nome}. ${a.topicos.map((t, j) => `${i + 1}.${j + 1} ${t.nome}.`).join(' ')}`).join(' ')}`,
      )
      .join('\n');
  const idsDe = (e: Materia[]) => ({
    materia: e.map((m) => m.id),
    assunto: e.flatMap((m) => m.assuntos.map((a) => a.id)),
    topico: e.flatMap((m) => m.assuntos.flatMap((a) => a.topicos.map((t) => t.id))),
  });
  const saidas = (l: Saida[]): string[] => l.flatMap((x) => [...(x.fica ? [] : [x.chave]), ...saidas(x.dentro)]);

  let [casos, comSaida, comBlocoSolto, repetidos] = [0, 0, 0, 0];
  for (let i = 0; i < 80; i++) {
    const inicial = sortear();
    // Metade dos textos parte do próprio edital, para casar mais.
    const texto = comoTexto([...(r(2) ? inicial.slice(r(inicial.length)) : []), ...sortear(), materia('Final Geral', assunto('Fim'))]);
    if (new Set(inicial.map((m) => m.nome)).size < inicial.length) repetidos++;
    for (const jeito of JEITOS) {
      const db = openDb(join(tmp, `s${++n}.db`));
      try {
        // Rascunho: o sorteio traz matéria sem tópico, que "Salvar edital" recusa.
        assert.ok(salvarEdital(db, { modo: 'rascunho', edital: inicial }, HOJE, AGORA).ok);
        const antes = emTela(db);
        for (const m of antes) {
          for (const a of m.assuntos) {
            if (r(2)) registrar(db, a.id!, { bloco: r(2) ? bloco(db, a.id!, r(2) ? 'feito' : 'em_andamento') : undefined });
            for (const t of a.topicos) if (r(3) === 0) registrar(db, a.id!, { topico: t.id });
          }
        }
        // Mudanças ainda não salvas: um item sem nome, com um novo dentro, e uma matéria renomeada.
        if (r(3) === 0) antes.splice(r(antes.length + 1), 0, { ...deCadastro({ ...lerCadastro(db), edital: [materia('', assunto('Solto'))] }).edital[0] });
        if (r(4) === 0) antes[r(antes.length)].nome = nome('Geral');
        const [reg, blc] = [registros(db), blocos(db)];

        const { edital, dif, envio } = importar(db, antes, texto, jeito, 'rascunho');
        casos++;
        const [de, para] = [idsDe(editalParaEnvio(antes, 'rascunho').edital), idsDe(envio)];
        const saiu = new Set(saidas(dif.arvore));
        assert.equal(saiu.size, dif.saem.materias + dif.saem.assuntos + dif.saem.topicos);
        const chaveDe = new Map<string, string>();
        for (const m of antes) {
          chaveDe.set(`materia${m.id}`, m.chave);
          for (const a of m.assuntos) {
            chaveDe.set(`assunto${a.id}`, a.chave);
            for (const t of a.topicos) chaveDe.set(`topico${t.id}`, t.chave);
          }
        }
        for (const tabela of ['materia', 'assunto', 'topico'] as const) {
          const ids = para[tabela].filter((x) => x !== undefined);
          assert.equal(new Set(ids).size, ids.length, `${tabela}: id repetido no pedido`);
          for (const id of de[tabela]) {
            if (id === undefined) continue;
            assert.equal(saiu.has(chaveDe.get(`${tabela}${id}`)!), !ids.includes(id), `${tabela} ${id}`);
            if (jeito === 'acrescentar') assert.ok(ids.includes(id), `acrescentar perdeu ${tabela} ${id}`);
          }
        }
        // Item sem nome não sai.
        assert.equal(edital.filter((m) => !m.nome).length, antes.filter((m) => !m.nome).length);

        const soltos = new Set(blc.filter((b) => !para.materia.includes(b.materia_id)).map((b) => b.id));
        assert.deepEqual(registros(db), reg.map((x) => (soltos.has(x.bloco_id) ? { ...x, bloco_id: null } : x)));
        if (saiu.size) comSaida++;
        if (reg.some((x) => soltos.has(x.bloco_id))) comBlocoSolto++;

        // Colar de novo o mesmo texto não faz entrar nem sair nada.
        const outra = juntar(edital, lerEdital(texto).materias, jeito, novaChave);
        const { entram, saem } = diferenca(edital, outra.edital);
        assert.deepEqual([entram, saem], Array(2).fill({ materias: 0, assuntos: 0, topicos: 0 }));
      } finally {
        db.close();
      }
    }
  }
  // O sorteio passou pelos casos que importam.
  assert.equal(casos, 160);
  assert.ok(comSaida > 40 && comBlocoSolto > 10 && repetidos > 20, `${comSaida} ${comBlocoSolto} ${repetidos}`);
});

test('BUG-01/06/09/10 (E08-REQ-31/34/35): até 3 importações, com exclusões no meio, e salvar no fim: nada perde o vínculo sem aparecer', () => {
  const r = sorteador(84);
  const vezes = <T>(quantos: number, fn: () => T): T[] => Array.from({ length: quantos }, fn);
  const nome = (tipo: string) => `${['Alfa', 'Beta', 'Gama', 'Delta'][r(4)]} ${tipo}`;
  const sortear = () => vezes(1 + r(4), () => materia(nome('Geral'), ...vezes(r(4), () => assunto(nome('assunto'), ...vezes(r(3), () => nome('tópico'))))));
  const comoTexto = (e: Materia[]) =>
    e
      .map((m) => {
        const assuntos = m.assuntos.map((a, i) => `${i + 1} ${a.nome}. ${a.topicos.map((t, j) => `${i + 1}.${j + 1} ${t.nome}.`).join(' ')}`);
        return `${m.nome.toUpperCase()}: ${assuntos.join(' ')}`;
      })
      .join('\n');
  /** Todos os itens, com o nível e o caminho de nomes. */
  const itens = (e: MateriaT[]) =>
    e.flatMap((m) => [
      { x: m, id: `materia${m.id}`, caminho: chaveNome(m.nome) },
      ...m.assuntos.flatMap((a) => [
        { x: a, id: `assunto${a.id}`, caminho: `${chaveNome(m.nome)}>${chaveNome(a.nome)}` },
        ...a.topicos.map((t) => ({ x: t, id: `topico${t.id}`, caminho: `${chaveNome(m.nome)}>${chaveNome(a.nome)}>${chaveNome(t.nome)}` })),
      ]),
    ]);
  const saidas = (l: Saida[]): string[] => l.flatMap((x) => [...(x.fica ? [] : [x.chave]), ...saidas(x.dentro)]);
  const soma = (c: Contagem) => c.materias + c.assuntos + c.topicos;
  const semRepetir = (l: unknown[], o: string) => assert.equal(new Set(l).size, l.length, o);

  const passou = { importacoes: 0, exclusoes: 0, comVolta: 0, comJaSaiu: 0, repetidos: 0 };
  for (let i = 0; i < 200; i++) {
    const db = openDb(join(tmp, `p${++n}.db`));
    try {
      const inicial = sortear();
      assert.ok(salvarEdital(db, { modo: 'rascunho', edital: inicial }, HOJE, AGORA).ok);
      if (new Set(inicial.map((m) => m.nome)).size < inicial.length) passou.repetidos++;
      const salvo = emTela(db);
      for (const a of salvo.flatMap((m) => m.assuntos)) {
        if (r(2)) registrar(db, a.id!);
        for (const t of a.topicos) if (r(3) === 0) registrar(db, a.id!, { topico: t.id });
      }
      const reg = registros(db);

      let tela = structuredClone(salvo);
      /** O que a última conferência disse que sai. */
      let dito = new Set<string>();
      for (let vez = 1 + r(3); vez > 0; vez--) {
        const todos = itens(tela);
        if (todos.length && r(3) === 0) {
          tirarItem(tela, todos[r(todos.length)].x.chave);
          passou.exclusoes++;
        }
        const partes = r(2) ? inicial.filter(() => r(2)) : [];
        // "Final" tem sempre assunto: o texto nunca é recusado.
        const texto = comoTexto([...partes, ...(partes.length && r(2) ? [] : sortear()), materia('Final Geral', assunto('Fim'))]);
        const lidas = lerEdital(texto).materias;
        const jeito = JEITOS[r(2)];
        const lista = juntar(tela, lidas, jeito, novaChave, salvo).edital;
        const dif = diferenca(tela, lista, salvo);
        const caso = JSON.stringify({ i, inicial: comoTexto(inicial), jeito, texto });
        passou.importacoes++;

        const naLista = itens(lista);
        semRepetir(naLista.map((y) => y.x.chave), `chave repetida ${caso}`);
        const ids = naLista.filter((y) => y.x.id !== undefined).map((y) => y.id);
        semRepetir(ids, `id repetido ${caso}`);
        const foraDaLista = itens(salvo).filter((y) => !ids.includes(y.id));
        const novos = new Set(naLista.filter((y) => y.x.id === undefined).map((y) => y.caminho));
        for (const y of foraDaLista) assert.ok(!novos.has(y.caminho), `nasceu outro no lugar de ${y.caminho} ${caso}`);

        dito = new Set(saidas(dif.arvore));
        assert.equal(dito.size, soma(dif.saem) + soma(dif.jaSairam), caso);
        for (const y of foraDaLista) assert.ok(dito.has(y.x.chave), `${y.caminho} sai sem aparecer ${caso}`);
        if (foraDaLista.length) assert.doesNotMatch(textoResumo(dif), /continua|Nada/, caso);
        if (soma(dif.voltam)) passou.comVolta++;
        if (soma(dif.jaSairam)) passou.comJaSaiu++;

        // Colar de novo o mesmo texto não muda nada, a não ser a ordem.
        const outra = diferenca(lista, juntar(lista, lidas, jeito, novaChave, salvo).edital, salvo);
        assert.deepEqual([outra.entram, outra.voltam, outra.saem].map(soma), [0, 0, 0], caso);
        tela = lista;
      }

      assert.ok(salvarEdital(db, { modo: 'rascunho', edital: editalParaEnvio(tela, 'rascunho').edital }, HOJE, AGORA).ok);
      const ficaram = new Set(itens(emTela(db)).map((y) => y.id));
      for (const y of itens(salvo)) assert.equal(ficaram.has(y.id), !dito.has(y.x.chave), y.caminho);
      assert.deepEqual(registros(db), reg);
    } finally {
      db.close();
    }
  }
  // O sorteio passou pelos casos que importam.
  assert.ok(Object.values(passou).every((x) => x > 40), JSON.stringify(passou));
});
