// E08-REQ-24: o edital importado gera o mesmo ciclo do mesmo edital digitado.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Materia } from '../shared/cadastro.ts';
import { lerEdital } from '../shared/importar.ts';
import { openDb, transacao } from './db/open.ts';
import { concluir, lerCadastro, salvarEdital, salvarProva, salvarSemana } from './cadastro.ts';
import { atualizarCiclo, lerCiclo } from './ciclo.ts';

const tmp = mkdtempSync(join(tmpdir(), 'studly-importar-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const HOJE = '2026-12-23';
const DOC = readFileSync(
  new URL('../../_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md', import.meta.url),
  'utf8',
);
const trecho = (n: number): string => new RegExp(`^## ${n}\\. [\\s\\S]*?\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``, 'm').exec(DOC)![1];

const materia = (nome: string, peso: number, faixaBase: boolean, assuntos: [string, ...string[]][]): Materia => ({
  nome,
  peso,
  faixaBase,
  assuntos: assuntos.map(([a, ...topicos]) => ({ nome: a, topicos: topicos.map((t) => ({ nome: t })) })),
});

/** O trecho 4 (Vunesp) e mais três matérias, uma delas com subitens, escritos à mão como o usuário digitaria. */
const TEXTO = `${trecho(4)}\nDireito: 1) Atos. 1.1) Forma. 1.2) Prazo. 2) Penas.
Informática: 1) Redes. 2) Planilhas. 3) Dados.
Atualidades: 1) Economia.
`;
const iguais = (nomes: string[]): [string, ...string[]][] => nomes.map((n) => [n, n]);
const DIGITADO: Materia[] = [
  materia(
    'Língua Portuguesa',
    20,
    true,
    iguais([
      'Leitura e interpretação de diversos tipos de textos (literários e não literários)',
      'Sinônimos e antônimos',
      'Sentido próprio e figurado das palavras',
      'Pontuação',
      'Classes de palavras: substantivo, adjetivo, numeral, artigo, pronome, verbo, advérbio, preposição e conjunção – emprego e sentido que imprimem às relações que estabelecem',
      'Concordância verbal e nominal',
      'Regência verbal e nominal',
      'Colocação pronominal',
      'Crase',
    ]),
  ),
  materia(
    'Matemática e Raciocínio Lógico',
    12.5,
    true,
    iguais([
      'Situações-problema envolvendo: adição, subtração, multiplicação, divisão, potenciação e radiciação com números racionais nas suas representações fracionária ou decimal',
      'Mínimo múltiplo comum',
      'Máximo divisor comum',
      'Porcentagem',
      'Razão e proporção',
      'Regra de três simples ou composta',
      'Equações do 1º ou do 2º graus',
      'Sistema de equações do 1º grau',
      'Grandezas e medidas – quantidade, tempo, comprimento, superfície, capacidade e massa',
      'Relação entre grandezas – tabela ou gráfico',
      'Tratamento da informação – média aritmética simples',
      'Noções de Geometria – forma, ângulos, área, perímetro, volume, teoremas de Pitágoras e de Tales',
      'Raciocínio Lógico: estruturas lógicas, lógicas de argumentação, diagramas lógicos, sequências',
    ]),
  ),
  materia('Direito', 30, false, [['Atos', 'Forma', 'Prazo'], ['Penas']]),
  materia('Informática', 15, false, iguais(['Redes', 'Planilhas', 'Dados'])),
  materia('Atualidades', 5, false, iguais(['Economia'])),
];

function banco(nome: string, gravarEdital: (db: DatabaseSync) => void): DatabaseSync {
  const db = openDb(join(tmp, `${nome}.db`));
  gravarEdital(db);
  assert.ok(salvarProva(db, { modo: 'rascunho', data: '2027-02-20' }, HOJE).ok);
  const semana = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 }));
  assert.ok(salvarSemana(db, { modo: 'rascunho', semana, limites: [0, 90, 120, 60, 45, 180, 240] }, HOJE).ok);
  assert.ok(concluir(db, HOJE).ok);
  return db;
}
const blocos = (db: DatabaseSync) =>
  transacao(db, () => {
    atualizarCiclo(db, lerCadastro(db), HOJE);
    return lerCiclo(db, lerCadastro(db), HOJE).blocos;
  }).map(({ faixa, materia: m, assunto, dia, duracao, leitura }) => ({ faixa, materia: m, assunto, dia, duracao, leitura }));

test('E08-REQ-24: o mesmo edital, digitado e importado, gera blocos iguais', () => {
  // Digitado: gravado aos poucos, como no primeiro acesso, uma matéria a mais de cada vez.
  const digitado = banco('digitado', (db) => {
    for (const m of DIGITADO) assert.ok(salvarEdital(db, { modo: 'rascunho', edital: [...lerCadastro(db).edital, m] }, HOJE).ok);
  });
  // Importado: gravado de uma vez, com a Base que a leitura marcou, e os pesos depois.
  const importado = banco('importado', (db) => {
    const lidas = lerEdital(TEXTO).materias.map((m) => ({
      nome: m.nome,
      peso: null,
      faixaBase: m.faixaBase,
      assuntos: m.assuntos.map((a) => ({ nome: a.nome, topicos: a.topicos.map((t) => ({ nome: t })) })),
    }));
    assert.ok(salvarEdital(db, { modo: 'rascunho', edital: lidas }, HOJE).ok);
    const comPeso = lerCadastro(db).edital.map((m, i) => ({ ...m, peso: DIGITADO[i].peso }));
    assert.ok(salvarEdital(db, { modo: 'rascunho', edital: comPeso }, HOJE).ok);
  });
  const esperados = blocos(digitado);
  assert.ok(esperados.length >= 10, `${esperados.length} blocos`);
  assert.deepEqual(new Set(esperados.map((b) => b.faixa)), new Set(['base', 'especifica']));
  assert.deepEqual(blocos(importado), esperados);
  digitado.close();
  importado.close();
});
