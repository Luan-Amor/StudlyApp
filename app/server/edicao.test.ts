// Correção 8.4: a edição inteira, do texto ao banco, com a resposta de "Salvar edital" chegando em momentos diferentes.
// Usa as funções de verdade da tela: juntar, itens.ts, aplicarResposta e barraComIds. Aqui só há a ordem dos acontecimentos.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Aba, Cadastro, Materia } from '../shared/cadastro.ts';
import { lerEdital } from '../shared/importar.ts';
import { juntar } from '../shared/juntar.ts';
import {
  aplicarResposta,
  assinatura,
  barraComIds,
  copia,
  deCadastro,
  editalParaEnvio,
  novaChave,
  trocarSecao,
  type Dados,
  type MateriaT,
} from '../web/src/api.ts';
import { conteudo, devolverItem, guardarItem, tirarItem, type Excluido } from '../web/src/itens.ts';
import { lerCadastro, salvarEdital } from './cadastro.ts';
import { openDb } from './db/open.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-edicao-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;

const HOJE = '2026-12-23';
const AGORA = new Date(2026, 11, 23, 14, 5, 9);

const assunto = (nome: string, ...topicos: string[]) => ({ nome, topicos: topicos.map((t) => ({ nome: t })) });
const materia = (nome: string, ...assuntos: Materia['assuntos']): Materia => ({ nome, peso: 10, faixaBase: false, assuntos });
const itens = (e: MateriaT[]) => e.flatMap((m) => [m, ...m.assuntos.flatMap((a) => [a, ...a.topicos])]);
const salvarNoServidor = (db: DatabaseSync, edital: Materia[]): Cadastro => {
  // Rascunho: o sorteio traz matéria sem tópico, que "Salvar edital" recusa. O que se grava é o mesmo.
  const r = salvarEdital(db, { modo: 'rascunho', edital }, HOJE, AGORA);
  assert.ok(r.ok, r.ok ? '' : r.erros.join(' '));
  return r.cadastro;
};

// A resposta, aba por aba -------------------------------------------------------------

const CADASTRO: Cadastro = {
  concluido: true,
  edital: [
    { id: 1, nome: 'Direito', peso: 10, faixaBase: false, assuntos: [{ id: 1, nome: 'Atos', topicos: [{ id: 1, nome: 'Forma' }] }] },
  ],
  prova: '2027-06-12',
  semana: [
    { tipo: 'sono', dia: 1, inicio: 1380, fim: 420 },
    { tipo: 'curso', dia: 2, inicio: 600, fim: 660 },
  ],
  limites: Array(7).fill(60),
} as Cadastro;

/** A tela com `antes`, o envio, `depois` mudado durante o pedido e a resposta, que devolve o que foi enviado. */
function responder(aba: Aba, antes: (d: Dados) => void, depois: (d: Dados) => void) {
  const enviado = deCadastro(CADASTRO);
  antes(enviado);
  const { edital, chaves } = editalParaEnvio(enviado.edital, 'aba');
  const c = structuredClone(CADASTRO);
  let id = 100;
  c.edital = edital.map((m) => ({
    ...m,
    id: m.id ?? ++id,
    assuntos: m.assuntos.map((a) => ({ ...a, id: a.id ?? ++id, topicos: a.topicos.map((t) => ({ ...t, id: t.id ?? ++id })) })),
  }));
  c.prova = enviado.prova;
  c.semana = enviado.semana.map(({ chave: _c, ...f }) => f).reverse();
  const tela = copia(enviado);
  depois(tela);
  const copias = structuredClone([tela, enviado]);
  const r = aplicarResposta(tela, enviado, chaves, c, aba);
  assert.deepEqual([tela, enviado], copias, 'não modifica o que recebe');
  assert.equal(r.mudou, assinatura(r.tela, aba) !== assinatura(r.salvo, aba), '"mudou" e "(não salvo)" dizem o mesmo');
  return { ...r, enviado, antesDaResposta: tela };
}
const nada = () => {};
const novaMateria = (d: Dados) => d.edital.push(...deCadastro({ ...CADASTRO, edital: [materia('Ética', assunto('Valores', 'Uso'))] }).edital);

test('BUG-13/14 (E08-REQ-38): sem mudança, a tela fica com o salvo e as mesmas chaves; mudar e desmudar é não mudar', () => {
  const r = responder('edital', novaMateria, nada);
  assert.equal(r.mudou, false);
  assert.deepEqual(r.tela.edital, r.salvo.edital);
  assert.deepEqual(itens(r.tela.edital).map((x) => x.chave), itens(r.enviado.edital).map((x) => x.chave));
  assert.ok(itens(r.tela.edital).every((x) => x.id !== undefined));
  assert.equal(responder('edital', novaMateria, (d) => (d.edital[0].pesoTexto = '10 ')).mudou, false);
});

test('BUG-13/14 (E08-REQ-38): com mudança, a tela fica como está e só recebe os ids', () => {
  const r = responder('edital', novaMateria, (d) => (d.edital[0].pesoTexto = '33'));
  assert.equal(r.mudou, true);
  assert.equal(conteudo(r.tela.edital), conteudo(r.antesDaResposta.edital));
  assert.deepEqual(r.salvo.edital.map((m) => m.pesoTexto), ['10', '10']);
  assert.deepEqual(itens(r.tela.edital).map((x) => x.id), itens(r.salvo.edital).map((x) => x.id));
});

test('BUG-13 (E08-REQ-38): excluir e digitar outro igual conta como mudança', () => {
  const r = responder('edital', nada, (d) => {
    d.edital.pop();
    novaMateria(d);
    Object.assign(d.edital[0], { nome: 'Direito', assuntos: [{ ...d.edital[0].assuntos[0], nome: 'Atos' }] });
    d.edital[0].assuntos[0].topicos[0].nome = 'Forma';
  });
  assert.equal(conteudo(r.tela.edital), conteudo(r.salvo.edital));
  assert.deepEqual([r.mudou, r.tela.edital[0].id], [true, undefined]);
});

test('E08-REQ-38: o servidor tira os espaços do nome: igual ao que foi enviado ou ao que ficou salvo não é mudança', () => {
  const comEspaco = (d: Dados) => (d.edital[0].nome = 'Direito ');
  for (const depois of [nada, (d: Dados) => (d.edital[0].nome = 'Direito')]) {
    const r = responder('edital', comEspaco, depois);
    assert.deepEqual([r.mudou, r.tela.edital[0].nome], [false, 'Direito']);
  }
});

test('BUG-16/19 (E08-REQ-38): cada aba só mexe na seção dela, e a semana mantém as chaves das faixas', () => {
  const tudo = (d: Dados) => {
    d.edital[0].pesoTexto = '33';
    d.prova = '2027-07-01';
    d.limites[1].texto = '2';
  };
  for (const aba of ['edital', 'prova', 'semana'] as const) {
    const r = responder(aba, nada, tudo);
    assert.equal(r.mudou, true, aba);
    assert.deepEqual(r.tela, r.antesDaResposta, aba);
  }
  const outra = responder('edital', nada, (d) => (d.prova = '2027-07-01'));
  assert.deepEqual([outra.mudou, outra.tela.prova], [false, '2027-07-01']);
  const semana = responder('semana', nada, nada);
  const chaves = (d: Dados) => Object.fromEntries(d.semana.map((f) => [f.tipo, f.chave]));
  assert.equal(semana.mudou, false);
  assert.deepEqual(chaves(semana.tela), chaves(semana.enviado));
});

// Sorteio ---------------------------------------------------------------------------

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

type Barra = Excluido | { tipo: 'importacao'; antes: MateriaT[] };

test('BUG-01/06/13/14 (E08-REQ-31/38): importar, desfazer, excluir, digitar, descartar e salvar, em qualquer ordem: um id por chave, e nenhum registro muda', () => {
  const r = sorteador(260);
  const vezes = <T>(quantos: number, fn: () => T): T[] => Array.from({ length: quantos }, fn);
  const nome = (tipo: string) => `${['Alfa', 'Beta', 'Gama', 'Delta'][r(4)]} ${tipo}`;
  const sortear = () => vezes(1 + r(3), () => materia(nome('Geral'), ...vezes(r(3), () => assunto(nome('assunto'), ...vezes(r(3), () => nome('tópico'))))));
  const comoTexto = (e: Materia[]) =>
    e
      .map((m) => {
        const assuntos = m.assuntos.map((a, i) => `${i + 1} ${a.nome}. ${a.topicos.map((t, j) => `${i + 1}.${j + 1} ${t.nome}.`).join(' ')}`);
        return `${m.nome.toUpperCase()}: ${assuntos.join(' ')}`;
      })
      .join('\n');

  const passou = { importar: 0, desfazer: 0, excluir: 0, digitar: 0, descartar: 0, salvar: 0, mudou: 0, naoMudou: 0, barraNova: 0 };
  for (let i = 0; i < 250; i++) {
    const db = openDb(join(tmp, `e${++n}.db`));
    try {
      const inicial = sortear();
      salvarNoServidor(db, inicial);
      let salvo = deCadastro(lerCadastro(db));
      let tela = copia(salvo);
      let barra: Barra | null = null;
      for (const a of salvo.edital.flatMap((m) => m.assuntos)) {
        for (const topico of [null, ...a.topicos.map((t) => t.id!)]) {
          if (r(2)) continue;
          db.prepare(
            `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
             VALUES (?, ?, 'questoes', 'ativo', '2026-12-22T08:00:00', 30, 12, 5)`,
          ).run(a.id!, topico);
        }
      }
      const registros = () => JSON.stringify(db.prepare('SELECT * FROM registro_bloco ORDER BY id').all());
      const reg = registros();

      // Cada chave tem um id só, e cada id uma chave só, na tela, no salvo e na barra, do começo ao fim.
      const idDe = new Map<string, string>();
      const chaveDe = new Map<string, string>();
      const passos: string[] = [];
      const conferir = () => {
        const ver = (nivel: string, x: { chave: string; id?: number }) => {
          if (x.id === undefined) return;
          const id = `${nivel}${x.id}`;
          assert.equal(idDe.get(x.chave) ?? id, id, `${i}: a chave trocou de id: ${passos}`);
          assert.equal(chaveDe.get(id) ?? x.chave, x.chave, `${i}: o id está em outra chave: ${passos}`);
          idDe.set(x.chave, id);
          chaveDe.set(id, x.chave);
        };
        const verEdital = (e: MateriaT[]) => {
          for (const m of e) {
            ver('m', m);
            for (const a of m.assuntos) {
              ver('a', a);
              for (const t of a.topicos) ver('t', t);
            }
          }
          const chaves = itens(e).map((x) => x.chave);
          assert.equal(new Set(chaves).size, chaves.length, `${i}: chave repetida: ${passos}`);
        };
        verEdital(tela.edital);
        verEdital(salvo.edital);
        if (barra?.tipo === 'importacao') verEdital(barra.antes);
        else if (barra) ver(barra.tipo, barra.item);
      };

      let voo: { enviado: Dados; chaves: ReturnType<typeof editalParaEnvio>['chaves']; resposta: Cadastro; barra: Barra | null } | null = null;
      const salvar = () => {
        const { edital, chaves } = editalParaEnvio(tela.edital, 'aba');
        for (const nivel of [edital, edital.flatMap((m) => m.assuntos), edital.flatMap((m) => m.assuntos.flatMap((a) => a.topicos))]) {
          const ids = nivel.map((x) => x.id).filter((x) => x !== undefined);
          assert.equal(new Set(ids).size, ids.length, `${i}: id repetido no pedido: ${passos}`);
        }
        voo = { enviado: tela, chaves, resposta: salvarNoServidor(db, edital), barra };
        passou.salvar++;
      };
      const receber = () => {
        const { enviado, chaves, resposta, barra: doClique } = voo!;
        voo = null;
        const f = aplicarResposta(tela, enviado, chaves, resposta, 'edital');
        if (f.mudou) assert.equal(conteudo(f.tela.edital), conteudo(tela.edital), `${i}: a resposta mudou a tela: ${passos}`);
        assert.equal(assinatura(f.tela, 'edital') !== assinatura(f.salvo, 'edital'), f.mudou);
        passou[f.mudou ? 'mudou' : 'naoMudou']++;
        [tela, salvo] = [f.tela, f.salvo];
        if (barra && barra !== doClique) {
          barra = barraComIds(barra, f.ids);
          passou.barraNova++;
        } else barra = null;
      };
      /** Muda uma cópia, como a tela: o que foi enviado não muda junto. */
      const editar = (fn: (d: Dados) => void) => {
        tela = copia(tela);
        fn(tela);
      };

      for (let passo = 0; passo < 14; passo++) {
        const todos = itens(tela.edital);
        const um = todos.length ? todos[r(todos.length)] : undefined;
        const q = r(8);
        if (voo && r(3) === 0) {
          passos.push('resposta');
          receber();
        } else if (q <= 1 && !voo) {
          // A importação espera a resposta.
          passos.push('importar');
          const partes = r(2) ? inicial.filter(() => r(2)) : sortear();
          const lidas = lerEdital(comoTexto([...partes, materia('Final Geral', assunto('Fim'))])).materias;
          const antes = tela.edital;
          const { edital } = juntar(antes, lidas, r(2) ? 'trocar' : 'acrescentar', novaChave, salvo.edital);
          for (const m of edital) if (m.peso === null) Object.assign(m, { pesoTexto: '15', peso: 15 });
          editar((d) => (d.edital = edital));
          barra = { tipo: 'importacao', antes };
          passou.importar++;
        } else if (q === 2 && barra) {
          passos.push('desfazer');
          const u: Barra = barra;
          barra = null;
          editar((d) => (u.tipo === 'importacao' ? (d.edital = copia(u.antes)) : devolverItem(d.edital, u)));
          passou.desfazer++;
        } else if (q === 3 && um) {
          passos.push('excluir');
          barra = guardarItem(tela.edital, um.chave)!.excluido;
          editar((d) => tirarItem(d.edital, um.chave));
          passou.excluir++;
        } else if (q === 4) {
          passos.push('digitar');
          // A mudança tira a barra da importação; a de uma exclusão fica.
          if (barra?.tipo === 'importacao') barra = null;
          editar((d) => {
            const m = d.edital[r(d.edital.length || 1)];
            const o = r(4);
            if (!m || o === 0) d.edital.push(...deCadastro({ ...CADASTRO, edital: [materia(nome('Geral'), assunto(nome('assunto')))] }).edital);
            else if (o === 1) Object.assign(m, { pesoTexto: String(1 + r(30)) });
            else if (o === 2) m.nome = nome('Geral');
            else m.assuntos.push({ chave: novaChave(), nome: nome('assunto'), topicos: [{ chave: novaChave(), nome: nome('tópico') }] });
          });
          passou.digitar++;
        } else if (q === 5 && r(2)) {
          passos.push('descartar');
          editar((d) => trocarSecao(d, salvo, 'edital'));
          barra = null;
          passou.descartar++;
        } else if (q >= 6 && !voo) {
          passos.push('salvar');
          salvar();
        }
        conferir();
      }
      if (voo) receber();
      conferir();
      salvar();
      receber();
      conferir();
      const gravado = lerCadastro(db).edital;
      assert.deepEqual(gravado, editalParaEnvio(tela.edital, 'aba').edital, `${i}: ${passos}`);
      assert.equal(registros(), reg, `${i}: ${passos}`);
    } finally {
      db.close();
    }
  }
  // O sorteio passou pelos casos que importam.
  assert.ok(Object.values(passou).every((x) => x > 50), JSON.stringify(passou));
});
