// Juntar o edital em tela com o texto lido e dizer o que entra e o que sai (história 8.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerEdital } from './importar.ts';
import {
  avisosDeSaida,
  diferenca,
  emLista,
  juntar,
  textoResumo,
  total,
  type AssuntoTela,
  type Jeito,
  type MateriaTela,
  type Saida,
  type TopicoTela,
} from './juntar.ts';

const JEITOS: Jeito[] = ['acrescentar', 'trocar'];
let seq = 0;
const nova = () => `n${++seq}`;

// Montar editais: tudo salvo (com id), a não ser que `novo` tire o id.
let id = 0;
const t = (nome: string): TopicoTela => ({ chave: `k${++id}`, id, nome });
const a = (nome: string, ...topicos: (string | TopicoTela)[]): AssuntoTela => ({
  chave: `k${++id}`,
  id,
  nome,
  topicos: topicos.map((x) => (typeof x === 'string' ? t(x) : x)),
});
const m = (nome: string, ...assuntos: AssuntoTela[]): MateriaTela => ({
  chave: `k${++id}`,
  id,
  nome,
  pesoTexto: '10',
  peso: 10,
  faixaBase: false,
  assuntos,
});
const novo = <T extends { id?: number; assuntos?: AssuntoTela[]; topicos?: TopicoTela[] }>(x: T): T => {
  delete x.id;
  x.assuntos?.forEach(novo);
  x.topicos?.forEach(novo);
  return x;
};
const partida = (): MateriaTela[] => [
  { ...m('Língua Portuguesa', a('Sintaxe', 'Concordância', 'Regência')), pesoTexto: '20', peso: 20, faixaBase: true },
  { ...m('Direito Administrativo', a('Atos', 'Atributos')), pesoTexto: '25', peso: 25 },
];
const O_TEXTO = 'LINGUA PORTUGUESA: 1 SINTAXE. 1.1 Regencia. 1.2 Crase. 2 Ortografia.\nINFORMÁTICA: 1 Redes.';

/** Uma linha por matéria: "Nome: Assunto [Tópico · Tópico] / Assunto". "∅" = sem nome. */
const ver = (e: MateriaTela[]): string[] =>
  e.map(
    (x) =>
      `${x.nome || '∅'}: ${x.assuntos
        .map((y) => `${y.nome || '∅'}${y.topicos.length ? ` [${y.topicos.map((z) => z.nome || '∅').join(' · ')}]` : ''}`)
        .join(' / ')}`,
  );
const itens = (e: MateriaTela[]) => e.flatMap((x) => [x, ...x.assuntos.flatMap((y) => [y, ...y.topicos])]);
const semFilhos = ({ assuntos: _a, topicos: _t, ...x }: any) => x;

/** Junta, conferindo o que vale sempre: `antes` não muda, chaves não se repetem, e o item que fica é o mesmo. */
function junta(antes: MateriaTela[], texto: string, jeito: Jeito) {
  const copia = structuredClone(antes);
  const lidas = lerEdital(texto).materias;
  assert.ok(lidas.length, 'o texto foi lido');
  const r = juntar(antes, lidas, jeito, nova);
  assert.deepEqual(antes, copia);
  const depois = itens(r.edital);
  assert.equal(new Set(depois.map((x) => x.chave)).size, depois.length);
  const velhos = new Map(itens(antes).map((x) => [x.chave, x]));
  for (const x of depois) {
    const velho = velhos.get(x.chave);
    if (velho) assert.deepEqual(semFilhos(x), semFilhos(velho));
    else assert.equal('id' in x, false);
  }
  return { ...r, dif: diferenca(antes, r.edital) };
}
const resumo = (antes: MateriaTela[], depois: MateriaTela[]) => textoResumo(diferenca(antes, depois));
const NADA_MUDA = 'Nada muda: a lista está igual ao edital de antes.';
const SO_ORDEM = 'Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui.';

const A2 =
  'Se alguma só mudou de nome, volte ao texto e ponha o nome acima no lugar do novo, em maiúsculas se os outros títulos vierem assim. Assim ela continua a mesma.';
const A3 = 'Os registros de estudo do que sai ficam guardados e continuam nos dias estudados.';
const A4 = 'Os dos assuntos que saem deixam de contar no acerto das matérias e no edital fechado.';
const A5 =
  'Os dos tópicos que saem de assuntos que ficam continuam no acerto das matérias, mas esses tópicos deixam de contar no edital fechado.';
const A6 = 'Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos e o que estiver em andamento.';
const A7 = 'Depois de salvar, o app não traz de volta o que saiu.';

/** "- Nome (fica)", um nível por recuo. */
const linhas = (l: Saida[], recuo = ''): string[] =>
  l.flatMap((x) => [`${recuo}${x.nome}${x.fica ? ' (fica)' : ''}`, ...linhas(x.dentro, `${recuo}  `)]);
const quantosSaem = (l: Saida[]): number => l.reduce((n, x) => n + (x.fica ? 0 : 1) + quantosSaem(x.dentro), 0);

// Acrescentar -------------------------------------------------------------------

test('E08-REQ-29/31/32: acrescentar põe só o que falta, no fim, e mantém nomes, ids, pesos e Base', () => {
  const antes = partida();
  const r = junta(antes, O_TEXTO, 'acrescentar');
  assert.deepEqual(ver(r.edital), [
    'Língua Portuguesa: Sintaxe [Concordância · Regência · Crase] / Ortografia',
    'Direito Administrativo: Atos [Atributos]',
    'Informática: Redes [Redes]',
  ]);
  assert.equal(textoResumo(r.dif), 'Entram 1 matéria, 2 assuntos e 2 tópicos. O que já estava no edital continua.');
  assert.deepEqual([r.base, r.mesmoNome, r.ficaramTopicos], [[], true, false]);
  assert.deepEqual(avisosDeSaida(r.dif, true), []);
  assert.deepEqual([r.edital[2].pesoTexto, r.edital[2].peso], ['', null]);
});

test('E08-REQ-29: com o edital vazio, entra o que a leitura deu', () => {
  const r = junta([], 'LÍNGUA PORTUGUESA: 1 Crase.\nDIREITO: 1 Atos. 1.1 Forma. 2 Penas.\nRACIOCÍNIO LÓGICO: Conjuntos.', 'acrescentar');
  assert.deepEqual(ver(r.edital), ['Língua Portuguesa: Crase [Crase]', 'Direito: Atos [Forma] / Penas', 'Raciocínio Lógico: Conjuntos [Conjuntos]']);
  assert.deepEqual([r.base, r.mesmoNome], [['Língua Portuguesa', 'Raciocínio Lógico'], true]);
});

test('E08-REQ-32: Base só é marcada, e só é citada, em matéria nova', () => {
  const antes = [m('Língua Portuguesa', a('Crase', 'Uso'))];
  for (const jeito of JEITOS) {
    const r = junta(antes, 'LÍNGUA PORTUGUESA: Crase.\nRACIOCÍNIO LÓGICO: Conjuntos.', jeito);
    assert.deepEqual(r.base, ['Raciocínio Lógico']);
    assert.deepEqual(r.edital.map((x) => x.faixaBase), [false, true]);
  }
});

// Trocar ------------------------------------------------------------------------

test('E08-REQ-30/32: trocar segue a ordem do texto e tira o que tem nome e não está nele', () => {
  const antes = partida();
  const r = junta(antes, O_TEXTO, 'trocar');
  assert.deepEqual(ver(r.edital), ['Língua Portuguesa: Sintaxe [Regência · Crase] / Ortografia', 'Informática: Redes [Redes]']);
  assert.equal(textoResumo(r.dif), 'Entram 1 matéria, 2 assuntos e 2 tópicos. Saem 1 matéria, 1 assunto e 2 tópicos.');
  assert.deepEqual([r.edital[0].id, r.edital[0].pesoTexto, r.edital[0].faixaBase], [antes[0].id, '20', true]);
  const ordem = junta(antes, 'INFORMÁTICA: Redes.\nDIREITO ADMINISTRATIVO: Atos.\nLÍNGUA PORTUGUESA: Sintaxe.', 'trocar');
  assert.deepEqual(ordem.edital.map((x) => x.nome), ['Informática', 'Direito Administrativo', 'Língua Portuguesa']);
});

test('E08-REQ-33/06: assunto lido sem subitem mantém os tópicos; o de mesmo nome só entra se a matéria ficou sem nenhum', () => {
  const r = junta(partida(), 'LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase.', 'trocar');
  assert.deepEqual(ver(r.edital), ['Língua Portuguesa: Sintaxe [Concordância · Regência] / Crase']);
  assert.deepEqual([r.mesmoNome, r.ficaramTopicos], [false, true]);
  const s = junta(partida(), 'LÍNGUA PORTUGUESA: 1 Crase.', 'trocar');
  assert.deepEqual(ver(s.edital), ['Língua Portuguesa: Crase [Crase]']);
  assert.deepEqual([s.mesmoNome, s.ficaramTopicos], [true, false]);
  // Também com subitem em outro assunto: "Sintaxe" continua sem estar subdividida no texto.
  const u = junta(partida(), 'LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase. 2.1 Uso.', 'trocar');
  assert.deepEqual(ver(u.edital), ['Língua Portuguesa: Sintaxe [Concordância · Regência] / Crase [Uso]']);
  assert.equal(u.ficaramTopicos, true);
});

test('E08-REQ-33: o aviso de tópicos mantidos não vale para o de mesmo nome do assunto nem ao acrescentar', () => {
  assert.equal(junta([m('Direito', a('Atos', 'ATOS'))], 'DIREITO: Atos.', 'trocar').ficaramTopicos, false);
  assert.equal(junta([m('Direito', a('Atos', 'Forma'))], 'DIREITO: Atos.', 'acrescentar').ficaramTopicos, false);
  assert.equal(junta([m('Direito', a('Atos', ''))], 'DIREITO: Atos.', 'trocar').ficaramTopicos, false);
});

test('E08-REQ-06: tópico de mesmo nome antigo sai se o texto subdivide o assunto', () => {
  const r = junta([m('Informática', a('Redes', 'Redes'))], 'INFORMÁTICA: 1 Redes. 1.1 LAN.', 'trocar');
  assert.deepEqual(ver(r.edital), ['Informática: Redes [LAN]']);
});

test('E08-REQ-06: ao acrescentar, só o assunto do texto ganha o tópico de mesmo nome', () => {
  const r = junta([m('Direito', a('Atos'))], 'DIREITO: Penas.', 'acrescentar');
  assert.deepEqual(ver(r.edital), ['Direito: Atos / Penas [Penas]']);
  assert.equal(r.mesmoNome, true);
});

// O que é igual -------------------------------------------------------------------

test('E08-REQ-31: assunto só casa dentro da matéria de mesmo nome', () => {
  const antes = partida();
  const r = junta(antes, 'DIREITO CIVIL: 1 Atos.', 'trocar');
  assert.deepEqual(ver(r.edital), ['Direito Civil: Atos [Atos]']);
  assert.ok(itens(r.edital).every((x) => x.id === undefined));
  // E tópico, só dentro do assunto.
  const s = junta(antes, 'LÍNGUA PORTUGUESA: 1 Período. 1.1 Concordância.', 'acrescentar');
  assert.deepEqual(ver(s.edital)[0], 'Língua Portuguesa: Sintaxe [Concordância · Regência] / Período [Concordância]');
});

test('E08-REQ-31: sem semelhança: "Português" não é "Língua Portuguesa"', () => {
  const antes = [m('Língua Portuguesa', a('Crase', 'Uso'))];
  const texto = 'PORTUGUÊS: 1 Crase. 1.1 Uso.';
  assert.equal(textoResumo(junta(antes, texto, 'acrescentar').dif), 'Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  const r = junta(antes, texto, 'trocar');
  assert.equal(textoResumo(r.dif), 'Entram 1 matéria, 1 assunto e 1 tópico. Saem 1 matéria, 1 assunto e 1 tópico.');
  assert.deepEqual(avisosDeSaida(r.dif, false), ['Matérias que saem: Língua Portuguesa.', A2]);
});

test('E08-REQ-31: "C", "C#" e "C++" são três assuntos', () => {
  const antes = [m('Informática', a('C', 'Ponteiros'), a('C#', 'Classes'))];
  const r = junta(antes, 'INFORMÁTICA: 1 C#. 2 C++.', 'acrescentar');
  assert.deepEqual(ver(r.edital), ['Informática: C [Ponteiros] / C# [Classes] / C++']);
  assert.deepEqual(r.edital[0].assuntos.map((x) => x.id), [antes[0].assuntos[0].id, antes[0].assuntos[1].id, undefined]);
});

test('E08-REQ-31: vale o nome em tela, renomeado e ainda não salvo', () => {
  const antes = [{ ...m('Português', a('Crase', 'Uso')), nome: 'Língua Portuguesa' }];
  assert.equal(junta(antes, 'LÍNGUA PORTUGUESA: Crase.', 'trocar').edital[0].id, antes[0].id);
});

test('E08-REQ-31: nome só de símbolos não casa nem é repetido: em "Trocar" sai, com o aviso 2', () => {
  const antes = [m('…', a('!!!', '???'), a('***')), m('…'), m('Direito', a('Atos', 'Forma'))];
  const texto = 'DIREITO: 1 Atos. 1.1 Forma.';
  assert.equal(textoResumo(junta(antes, texto, 'acrescentar').dif), NADA_MUDA);
  const r = junta(antes, texto, 'trocar');
  assert.deepEqual(ver(r.edital), ['Direito: Atos [Forma]']);
  assert.equal(textoResumo(r.dif), 'Saem 2 matérias, 2 assuntos e 1 tópico.');
  assert.deepEqual(avisosDeSaida(r.dif, false), ['Matérias que saem: … e ….', A2]);
  assert.deepEqual(linhas(r.dif.arvore), ['…', '  !!!', '    ???', '  ***', '…']);
});

// Repetidos (D226) ------------------------------------------------------------------

test('E08-REQ-31/34: colar o próprio edital, com iguais nos três níveis, não faz entrar nem sair nada', () => {
  const antes = [
    m('Direito', a('Atos', 'Forma', 'Prazo', 'Forma'), a('Penas', 'Multa'), a('Atos', 'Prazo')),
    m('Informática', a('Redes', 'LAN')),
    m('Direito', a('Atos', 'Forma'), a('Danos', 'Moral')),
  ];
  const texto =
    'DIREITO: 1 Atos. 1.1 Forma. 1.2 Prazo. 2 Penas. 2.1 Multa. 3 Danos. 3.1 Moral.\nINFORMÁTICA: 1 Redes. 1.1 LAN.';
  assert.equal(textoResumo(junta(antes, texto, 'acrescentar').dif), NADA_MUDA);
  const r = junta(antes, texto, 'trocar');
  assert.equal(textoResumo(r.dif), SO_ORDEM);
  assert.deepEqual(ver(r.edital), [
    'Direito: Atos [Forma · Forma · Prazo] / Atos [Prazo] / Penas [Multa]',
    'Direito: Atos [Forma] / Danos [Moral]',
    'Informática: Redes [LAN]',
  ]);
  assert.deepEqual(r.edital[0].assuntos.map((x) => x.chave), [0, 2, 1].map((i) => antes[0].assuntos[i].chave));
});

test('E08-REQ-29/31: com pais iguais, o novo entra no primeiro, e só se nenhum deles o tem', () => {
  const antes = [m('Direito', a('Atos', 'Forma')), m('Direito', a('Atos', 'Prazo'), a('Penas', 'Multa'))];
  const texto = 'DIREITO: 1 Atos. 1.1 Prazo. 1.2 Vício. 2 Penas. 2.1 Dano. 3 Bens.';
  assert.deepEqual(ver(junta(antes, texto, 'acrescentar').edital), ['Direito: Atos [Forma · Vício] / Bens', 'Direito: Atos [Prazo] / Penas [Multa · Dano]']);
  // Em cada repetido sai o que não está no texto; o assunto fica mesmo sem tópico.
  const r = junta([m('Direito', a('Atos', 'Prazo'), a('Atos', 'Forma'))], 'DIREITO: 1 Atos. 1.1 Prazo.', 'trocar');
  assert.deepEqual(ver(r.edital), ['Direito: Atos [Prazo] / Atos']);
});

test('E08-REQ-30/35: a matéria repetida que fica sem assunto sai, com "há outra", e sem o aviso 2; a primeira fica', () => {
  const antes = [m('Direito Civil', a('Bens', 'Posse')), m('Direito Civil', a('Multa', 'Juros'))];
  const texto = 'DIREITO CIVIL: 1 Bens. 1.1 Posse.';
  const r = junta(antes, texto, 'trocar');
  assert.deepEqual(r.edital.map((x) => x.id), [antes[0].id]);
  const primeiro = 'Matérias que saem: Direito Civil (há outra com esse nome na lista).';
  assert.deepEqual(avisosDeSaida(r.dif, true), [primeiro, `${A3} ${A4}`, A6, A7]);
  assert.deepEqual(avisosDeSaida(r.dif, false), [primeiro]);
  // Na ordem contrária, a primeira perde o que tinha e fica.
  const s = junta([antes[1], antes[0]], texto, 'trocar');
  assert.deepEqual(ver(s.edital), ['Direito Civil: ', 'Direito Civil: Bens [Posse]']);
  assert.equal(textoResumo(s.dif), 'Saem 1 assunto e 1 tópico.');
  assert.equal(junta(antes, texto, 'acrescentar').edital.length, 2);
});

test('E08-REQ-30: a repetida que ainda tem assunto sem nome fica', () => {
  const antes = [m('Direito', a('Bens', 'Posse')), m('Direito', a('Multa', 'Juros'), a('', 'Solto'))];
  assert.deepEqual(ver(junta(antes, 'DIREITO: 1 Bens. 1.1 Posse.', 'trocar').edital), ['Direito: Bens [Posse]', 'Direito: ∅ [Solto]']);
});

test('E08-REQ-33/06: com iguais, os tópicos ficam em todos, e basta um deles ter tópico para não criar o de mesmo nome', () => {
  const antes = [m('Direito', a('Atos')), m('Direito', a('Atos', 'Forma'))];
  for (const jeito of JEITOS) {
    const r = junta(antes, 'DIREITO: Atos. Bens.', jeito);
    assert.deepEqual(ver(r.edital), ['Direito: Atos / Bens', 'Direito: Atos [Forma]']);
    assert.deepEqual([r.mesmoNome, r.ficaramTopicos], [false, jeito === 'trocar']);
    // Sem nenhum tópico no conjunto, entra um só por assunto do texto.
    const s = junta([m('Direito', a('Atos')), m('Direito', a('Atos'))], 'DIREITO: Atos.', jeito);
    assert.deepEqual(ver(s.edital), ['Direito: Atos [Atos]', 'Direito: Atos']);
    assert.equal(textoResumo(s.dif), 'Entra 1 tópico. O que já estava no edital continua.');
  }
});

test('E08-REQ-35: "há outra com esse nome" olha a lista em conferência', () => {
  const antes = [m('Direito', a('Bens', 'Posse')), m('Ética', a('Valores', 'Uso'))];
  const refeita = [novo(m('DIREITO')), antes[1]];
  assert.deepEqual(avisosDeSaida(diferenca(antes, refeita), false), ['Matérias que saem: Direito (há outra com esse nome na lista).']);
  // Uma com outra igual e uma sem: o aviso 2 aparece.
  assert.deepEqual(avisosDeSaida(diferenca(antes, [refeita[0]]), false), [
    'Matérias que saem: Direito (há outra com esse nome na lista) e Ética.',
    A2,
  ]);
});

// Sem nome (D225) -------------------------------------------------------------------

test('E08-REQ-28/29/34: item sem nome fica no lugar ou, ao trocar, no fim do pai; não conta até ganhar nome', () => {
  const antes = [
    novo(m('', a('Redes', 'LAN'))),
    m('Direito', novo(a('', 'Solto')), a('Atos', '', 'Forma')),
  ];
  const texto = 'DIREITO: 1 Penas. 2 Atos. 2.1 Forma. 2.2 Prazo.';
  const s = junta(antes, texto, 'acrescentar');
  assert.deepEqual(ver(s.edital), ['∅: Redes [LAN]', 'Direito: ∅ [Solto] / Atos [∅ · Forma · Prazo] / Penas']);
  const r = junta(antes, texto, 'trocar');
  assert.deepEqual(ver(r.edital), ['Direito: Penas / Atos [Forma · Prazo · ∅] / ∅ [Solto]', '∅: Redes [LAN]']);
  for (const x of [r, s]) assert.equal(textoResumo(x.dif), 'Entram 1 assunto e 1 tópico. O que já estava no edital continua.');
  assert.deepEqual(avisosDeSaida(r.dif, true), []);

  const comNome = structuredClone(r.edital);
  comNome[1].nome = 'Informática';
  assert.equal(resumo(antes, comNome), 'Entram 1 matéria, 2 assuntos e 2 tópicos. O que já estava no edital continua.');
});

test('E08-REQ-34: excluir item sem nome não é saída, mas a lista deixa de ser igual', () => {
  const antes = [m('Direito', a('Atos', 'Forma')), novo(m('', a('Redes')))];
  assert.equal(resumo(antes, [antes[0]]), SO_ORDEM);
  assert.equal(resumo(antes, structuredClone(antes)), NADA_MUDA);
});

test('E08-REQ-06: tópico dentro de assunto sem nome não conta como tópico da matéria', () => {
  const r = junta([m('Direito', novo(a('', 'Solto')))], 'DIREITO: Atos.', 'acrescentar');
  assert.deepEqual(ver(r.edital), ['Direito: ∅ [Solto] / Atos [Atos]']);
});

// Conta e resumo ----------------------------------------------------------------------

test('E08-REQ-34: colar o próprio edital, nos dois modos: nada muda', () => {
  const texto = 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.\nDIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.';
  for (const jeito of JEITOS) {
    const r = junta(partida(), texto, jeito);
    assert.equal(textoResumo(r.dif), NADA_MUDA);
    assert.deepEqual(avisosDeSaida(r.dif, true), []);
    assert.deepEqual(r.dif.arvore, []);
  }
});

test('E08-REQ-34: só ordem, peso, nome ou Base; e o que entrou e foi excluído', () => {
  const antes = partida();
  assert.equal(textoResumo(junta(antes, 'DIREITO ADMINISTRATIVO: Atos.\nLÍNGUA PORTUGUESA: Sintaxe.', 'trocar').dif), SO_ORDEM);
  const mudar = (fn: (e: MateriaTela[]) => void) => {
    const e = structuredClone(antes);
    fn(e);
    return resumo(antes, e);
  };
  assert.equal(mudar((e) => (e[0].pesoTexto = '21')), SO_ORDEM);
  assert.equal(mudar((e) => (e[0].pesoTexto = ' 20 ')), NADA_MUDA);
  assert.equal(mudar((e) => (e[0].nome = 'Português')), SO_ORDEM);
  assert.equal(mudar((e) => (e[0].assuntos[0].topicos[0].nome = 'Outra')), SO_ORDEM);
  assert.equal(mudar((e) => (e[1].faixaBase = true)), SO_ORDEM);
  assert.equal(mudar((e) => e[0].assuntos[0].topicos.reverse()), SO_ORDEM);
  const r = junta(antes, 'INFORMÁTICA: Redes.', 'acrescentar');
  assert.equal(resumo(antes, r.edital.slice(0, 2)), NADA_MUDA);
});

test('E08-REQ-34: conta por item: excluir e digitar igual é uma saída e uma entrada', () => {
  const antes = partida();
  const e = structuredClone(antes);
  e[1].assuntos[0].topicos = [{ chave: nova(), nome: 'Atributos' }];
  assert.equal(resumo(antes, e), 'Entra 1 tópico. Sai 1 tópico.');
});

test('E08-REQ-34: excluir uma matéria antiga ao acrescentar mostra "Saem" e os avisos', () => {
  const antes = partida();
  const r = junta(antes, 'INFORMÁTICA: 1 Redes. 1.1 LAN.', 'acrescentar');
  const d = diferenca(antes, r.edital.filter((x) => x.nome !== 'Direito Administrativo'));
  assert.equal(textoResumo(d), 'Entram 1 matéria, 1 assunto e 1 tópico. Saem 1 matéria, 1 assunto e 1 tópico.');
  assert.deepEqual(avisosDeSaida(d, true), ['Matérias que saem: Direito Administrativo.', A2, `${A3} ${A4}`, A6, A7]);
});

test('E08-REQ-34: parte com zero não é escrita, e o verbo só é singular com um item ao todo', () => {
  const nada = { materias: 0, assuntos: 0, topicos: 0 };
  const d = (entram: object, saem: object) => textoResumo({ ...diferenca([], []), entram: { ...nada, ...entram }, saem: { ...nada, ...saem } });
  assert.equal(d({ materias: 1 }, {}), 'Entra 1 matéria. O que já estava no edital continua.');
  assert.equal(d({}, { topicos: 1 }), 'Sai 1 tópico.');
  assert.equal(d({ assuntos: 2 }, { materias: 1, topicos: 3 }), 'Entram 2 assuntos. Saem 1 matéria e 3 tópicos.');
  assert.equal(
    d({ materias: 3, assuntos: 40, topicos: 12 }, { materias: 2, assuntos: 14, topicos: 20 }),
    'Entram 3 matérias, 40 assuntos e 12 tópicos. Saem 2 matérias, 14 assuntos e 20 tópicos.',
  );
  assert.deepEqual([[], ['A'], ['A', 'B'], ['A', 'B', 'C']].map(emLista), ['', 'A', 'A e B', 'A, B e C']);
});

// Avisos e "O que sai" ------------------------------------------------------------------

test('E08-REQ-34/35: a árvore de "O que sai", com o pai que fica, e o número igual à soma do resumo', () => {
  const r = junta(partida(), 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência. 1.2 Crase.', 'trocar');
  assert.equal(textoResumo(r.dif), 'Entra 1 tópico. Saem 1 matéria, 1 assunto e 2 tópicos.');
  assert.deepEqual(linhas(r.dif.arvore), [
    'Língua Portuguesa (fica)',
    '  Sintaxe (fica)',
    '    Concordância',
    'Direito Administrativo',
    '  Atos',
    '    Atributos',
  ]);
  assert.equal(total(r.dif.saem), 4);
  assert.equal(quantosSaem(r.dif.arvore), 4);
  assert.deepEqual(avisosDeSaida(r.dif, true), ['Matérias que saem: Direito Administrativo.', A2, `${A3} ${A4} ${A5}`, A6, A7]);
});

test('E08-REQ-35: "O que sai" usa os nomes de antes e não mostra item sem nome', () => {
  const antes = [m('Direito', a('Atos', 'Forma'), a('', 'Solto')), m('Ética', a('', 'x'), a('Valores', '', 'Uso'))];
  const depois = structuredClone(antes.slice(0, 1));
  depois[0].nome = 'Direito Civil';
  depois[0].assuntos = [];
  const d = diferenca(antes, depois);
  assert.deepEqual(linhas(d.arvore), ['Direito (fica)', '  Atos', '    Forma', 'Ética', '  Valores', '    Uso']);
  assert.equal(total(d.saem), quantosSaem(d.arvore));
});

test('E08-REQ-35: cada aviso de registros e de blocos, só na edição e só do que já foi salvo', () => {
  const casos: [string, MateriaTela[], (e: MateriaTela[]) => void, string[]][] = [
    ['só um tópico', partida(), (e) => e[0].assuntos[0].topicos.pop(), [`${A3} ${A5}`, A7]],
    ['um assunto', partida(), (e) => e[0].assuntos.pop(), [`${A3} ${A4}`, A7]],
    ['um tópico e um assunto', partida(), (e) => (e[0].assuntos[0].topicos.pop(), e[1].assuntos.pop()), [`${A3} ${A4} ${A5}`, A7]],
    ['uma matéria', partida(), (e) => e.pop(), ['Matérias que saem: Direito Administrativo.', A2, `${A3} ${A4}`, A6, A7]],
    ['uma matéria salva sem assunto', [m('Ética'), m('Direito')], (e) => e.pop(), ['Matérias que saem: Direito.', A2, A6, A7]],
    ['uma matéria não salva', [m('Ética'), novo(m('Direito', a('Atos', 'Forma')))], (e) => e.pop(), ['Matérias que saem: Direito.', A2]],
    [
      'uma matéria salva, com o assunto não salvo',
      [m('Ética'), m('Direito', novo(a('Atos', 'Forma')))],
      (e) => e.pop(),
      ['Matérias que saem: Direito.', A2, A6, A7],
    ],
    ['um assunto não salvo', [m('Direito', a('Atos'), novo(a('Penas', 'Multa')))], (e) => e[0].assuntos.pop(), []],
    ['um tópico não salvo', [m('Direito', a('Atos', 'Forma', novo(t('Prazo'))))], (e) => e[0].assuntos[0].topicos.pop(), []],
    [
      'uma salva e uma não salva',
      [m('Ética', a('Valores', 'Uso')), m('Direito', a('Atos', 'Forma')), novo(m('Redação', a('Coesão')))],
      (e) => e.splice(1),
      ['Matérias que saem: Direito e Redação.', A2, `${A3} ${A4}`, A6, A7],
    ],
  ];
  for (const [nome, antes, mudar, esperados] of casos) {
    const depois = structuredClone(antes);
    mudar(depois);
    const d = diferenca(antes, depois);
    assert.deepEqual(avisosDeSaida(d, true), esperados, nome);
    assert.deepEqual(avisosDeSaida(d, false), esperados.filter((x) => x.startsWith('Matérias') || x === A2), nome);
    assert.ok(total(d.saem) > 0 && total(d.saem) === quantosSaem(d.arvore), nome);
  }
});

test('E08-REQ-35: três matérias que saem vêm em lista', () => {
  const antes = ['Ética', 'Direito', 'Redação', 'Artes'].map((n) => m(n));
  assert.equal(avisosDeSaida(diferenca(antes, antes.slice(3)), false)[0], 'Matérias que saem: Ética, Direito e Redação.');
});

test('E08-REQ-31: seguir o aviso 2, com o nome em tela em maiúsculas, mantém a matéria', () => {
  const antes = [{ ...m('Direito', a('Atos', 'Forma')), nome: 'Direito do Trabalho' }];
  const texto = 'DIREITO TRABALHISTA: Atos.';
  assert.deepEqual(junta(antes, texto, 'trocar').dif.materiasQueSaem, [{ nome: 'Direito do Trabalho', outra: false }]);
  assert.equal(junta(antes, texto.replace('DIREITO TRABALHISTA', 'DIREITO DO TRABALHO'), 'trocar').edital[0].id, antes[0].id);
});

// O que está salvo e saiu da tela (correção 8.4) --------------------------------------------

const SO_LP = 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.';
const SO_DA = 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.';
const CONTINUA = 'O que já estava no edital continua.';

/** Junta contra a tela e o salvo, conferindo o que vale sempre: nada é modificado, nada se repete, e quem volta é o próprio item. */
function comSalvo(tela: MateriaTela[], salvo: MateriaTela[], texto: string, jeito: Jeito = 'acrescentar') {
  const copias = structuredClone([tela, salvo]);
  const lidas = lerEdital(texto).materias;
  assert.ok(lidas.length, 'o texto foi lido');
  const r = juntar(tela, lidas, jeito, nova, salvo);
  const dif = diferenca(tela, r.edital, salvo);
  assert.deepEqual([tela, salvo], copias);
  const depois = itens(r.edital);
  assert.equal(new Set(depois.map((x) => x.chave)).size, depois.length);
  const ids = depois.filter((x) => x.id !== undefined).map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  // A tela vence o salvo: é nela que está o nome mudado.
  const velhos = new Map([...itens(salvo), ...itens(tela)].map((x) => [x.chave, x]));
  for (const x of depois) {
    const velho = velhos.get(x.chave);
    if (velho) assert.deepEqual(semFilhos(x), semFilhos(velho));
    else assert.equal('id' in x, false);
  }
  assert.equal(quantosSaem(dif.arvore), total(dif.saem) + total(dif.jaSairam));
  return { ...r, dif, resumo: textoResumo(dif) };
}
/** O salvo e a tela, igual a ele a não ser pelo que `mudar` faz. */
function partindo(salvo: MateriaTela[], mudar: (tela: MateriaTela[]) => void): [MateriaTela[], MateriaTela[]] {
  const tela = structuredClone(salvo);
  mudar(tela);
  return [tela, salvo];
}

test('BUG-01/02/08/09 (E08-REQ-31/32/34): trocar por uma parte e acrescentar a outra devolve o edital salvo', () => {
  const salvo = partida();
  const parte = comSalvo(salvo, salvo, SO_LP, 'trocar');
  assert.equal(parte.resumo, 'Saem 1 matéria, 1 assunto e 1 tópico.');
  const r = comSalvo(parte.edital, salvo, SO_DA);
  assert.deepEqual(r.edital, salvo);
  assert.equal(r.resumo, `Voltam 1 matéria, 1 assunto e 1 tópico. ${CONTINUA}`);
  assert.deepEqual([avisosDeSaida(r.dif, true), r.dif.arvore, r.mesmoNome, r.ficaramTopicos], [[], [], false, false]);
  // Trocar com o texto inteiro dá o mesmo, na ordem do texto.
  assert.deepEqual(comSalvo(parte.edital, salvo, `${SO_DA}\n${SO_LP}`, 'trocar').edital, [salvo[1], salvo[0]]);
});

test('BUG-09/10 (E08-REQ-34/35): o que já tinha saído conta à parte, e entra nos avisos e em "O que sai"', () => {
  const salvo = partida();
  const { edital: tela } = comSalvo(salvo, salvo, SO_LP, 'trocar');
  const JA = 'Antes desta importação, já tinham saído 1 matéria, 1 assunto e 1 tópico, que saem ao salvar.';
  const r = comSalvo(tela, salvo, 'INFORMÁTICA: 1 Redes.');
  assert.equal(r.resumo, `Entram 1 matéria, 1 assunto e 1 tópico. ${JA}`);
  assert.deepEqual(avisosDeSaida(r.dif, true), ['Matérias que saem: Direito Administrativo.', A2, `${A3} ${A4}`, A6, A7]);
  assert.deepEqual(linhas(r.dif.arvore), ['Direito Administrativo', '  Atos', '    Atributos']);
  assert.equal(comSalvo(tela, salvo, SO_LP, 'trocar').resumo, `Esta importação não muda nada. ${JA}`);
  const peso = structuredClone(tela);
  peso[0].pesoTexto = '21';
  assert.equal(textoResumo(diferenca(tela, peso, salvo)), `Esta importação só muda a ordem ou o que você corrigiu aqui. ${JA}`);
});

test('BUG-08 (E08-REQ-34): trocar por uma parte e depois pela outra: volta uma, sai a outra', () => {
  const salvo = partida();
  const { edital: tela } = comSalvo(salvo, salvo, SO_LP, 'trocar');
  const r = comSalvo(tela, salvo, SO_DA, 'trocar');
  assert.deepEqual(r.edital, [salvo[1]]);
  assert.equal(r.resumo, 'Voltam 1 matéria, 1 assunto e 1 tópico. Saem 1 matéria, 1 assunto e 2 tópicos.');
});

test('BUG-04/08 (E08-REQ-31): a matéria volta com o que o texto tem; o resto entra ou já tinha saído', () => {
  const [tela, salvo] = partindo(partida(), (e) => e.pop());
  const mais = comSalvo(tela, salvo, 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos. 1.2 Espécies. 2 Poderes.');
  assert.equal(mais.resumo, `Entram 1 assunto e 1 tópico. Voltam 1 matéria, 1 assunto e 1 tópico. ${CONTINUA}`);
  const menos = comSalvo(tela, salvo, 'DIREITO ADMINISTRATIVO: 1 Poderes. 1.1 Polícia.');
  assert.deepEqual(ver(menos.edital)[1], 'Direito Administrativo: Poderes [Polícia]');
  assert.equal(
    menos.resumo,
    'Entram 1 assunto e 1 tópico. Volta 1 matéria. Antes desta importação, já tinham saído 1 assunto e 1 tópico, que saem ao salvar.',
  );
  assert.deepEqual(linhas(menos.dif.arvore), ['Direito Administrativo (fica)', '  Atos', '    Atributos']);
});

test('BUG-05 (E08-REQ-31): assunto que volta sem subitem no texto traz os tópicos salvos, com o aviso 9, nos dois modos', () => {
  const [tela, salvo] = partindo(partida(), (e) => e.pop());
  for (const jeito of JEITOS) {
    const r = comSalvo(tela, salvo, 'DIREITO ADMINISTRATIVO: 1 Atos. 2 Poderes.', jeito);
    assert.deepEqual(ver(r.edital).at(-1), 'Direito Administrativo: Atos [Atributos] / Poderes');
    assert.ok(r.resumo.startsWith('Entra 1 assunto. Voltam 1 matéria, 1 assunto e 1 tópico.'), r.resumo);
    assert.deepEqual([r.ficaramTopicos, r.mesmoNome], [true, false]);
  }
  // Se só volta o tópico de mesmo nome, não há o que avisar.
  const redes = [m('Ética', a('Valores', 'Uso')), m('Informática', a('Redes', 'Redes'))];
  assert.equal(comSalvo(redes.slice(0, 1), redes, 'INFORMÁTICA: 1 Redes.').ficaramTopicos, false);
});

test('BUG-01/09/10 (E08-REQ-31): só o tópico saiu: volta com o texto que o traz, e continua fora com o que não o traz', () => {
  const [tela, salvo] = partindo(partida(), (e) => e[0].assuntos[0].topicos.pop());
  const r = comSalvo(tela, salvo, 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência.');
  assert.equal(r.resumo, `Volta 1 tópico. ${CONTINUA}`);
  assert.deepEqual(r.edital, salvo);
  const s = comSalvo(tela, salvo, 'LÍNGUA PORTUGUESA: 1 Sintaxe.');
  assert.equal(s.resumo, 'Esta importação não muda nada. Antes desta importação, já tinha saído 1 tópico, que sai ao salvar.');
  assert.deepEqual(avisosDeSaida(s.dif, true), [`${A3} ${A5}`, A7]);
  assert.equal(s.ficaramTopicos, false);
});

test('BUG-03/06 (E08-REQ-31): a matéria renomeada na tela não é guardada: o nome antigo cria outra, sem o id', () => {
  const [tela, salvo] = partindo(partida(), (e) => (e[1].nome = 'Direito Público'));
  const r = comSalvo(tela, salvo, SO_DA);
  assert.deepEqual(r.edital.map((x) => [x.nome, x.id]), [
    ['Língua Portuguesa', salvo[0].id],
    ['Direito Público', salvo[1].id],
    ['Direito Administrativo', undefined],
  ]);
  assert.equal(r.resumo, `Entram 1 matéria, 1 assunto e 1 tópico. ${CONTINUA}`);
  // O assunto excluído de uma matéria renomeada é achado pelo nome em tela dela.
  const [sem, com] = partindo(partida(), (e) => Object.assign(e[1], { nome: 'Direito Público', assuntos: [] }));
  assert.equal(comSalvo(sem, com, 'DIREITO PÚBLICO: 1 Atos. 1.1 Atributos.').edital[1].assuntos[0].id, com[1].assuntos[0].id);
});

test('BUG-07 (E08-REQ-31): o texto casa com a matéria digitada à mão, e a salva continua a sair', () => {
  const [tela, salvo] = partindo(partida(), (e) => e.splice(1, 1, novo(m('Direito Administrativo'))));
  const r = comSalvo(tela, salvo, SO_DA);
  assert.deepEqual(r.edital.map((x) => x.id), [salvo[0].id, undefined]);
  assert.equal(r.edital[1].chave, tela[1].chave);
  assert.equal(avisosDeSaida(r.dif, true)[0], 'Matérias que saem: Direito Administrativo (há outra com esse nome na lista).');
  assert.ok(!avisosDeSaida(r.dif, true).includes(A2));
});

test('BUG-11 (E08-REQ-35, D258): com tudo excluído, "Encontrei …" e a frase do que já tinha saído', () => {
  const salvo = partida();
  const { dif } = comSalvo([], salvo, SO_DA);
  assert.equal(
    textoResumo(dif, 'Encontrei 1 matéria.'),
    'Encontrei 1 matéria. Antes desta importação, já tinham saído 1 matéria, 1 assunto e 2 tópicos, que saem ao salvar.',
  );
  assert.equal(total(dif.saem) + total(dif.jaSairam), 4);
  assert.equal(textoResumo(comSalvo([], salvo, `${SO_LP}\n${SO_DA}`).dif, 'Encontrei tudo.'), 'Encontrei tudo.');
});

test('E08-REQ-31 (D226, D251): repetidos guardados voltam todos, mesmo com um igual já salvo em tela', () => {
  const salvo = [m('Direito', a('Atos', 'Forma'), a('Penas', 'Multa'), a('Atos', 'Forma', 'Prazo'))];
  const [tela] = partindo(salvo, (e) => e[0].assuntos.pop());
  for (const jeito of JEITOS) {
    const r = comSalvo(tela, salvo, 'DIREITO: 1 Atos. 1.1 Forma. 2 Penas. 2.1 Multa.', jeito);
    const atos = r.edital[0].assuntos.filter((x) => x.nome === 'Atos');
    assert.deepEqual(atos.map((x) => x.id), [salvo[0].assuntos[0].id, salvo[0].assuntos[2].id]);
    assert.deepEqual(atos[1].topicos.map((x) => x.nome), ['Forma']);
    assert.equal(r.resumo, 'Voltam 1 assunto e 1 tópico. Antes desta importação, já tinha saído 1 tópico, que sai ao salvar.');
  }
  // Tópico: idem.
  const topicos = [m('Direito', a('Atos', 'Forma', 'Forma'))];
  const [um] = partindo(topicos, (e) => e[0].assuntos[0].topicos.pop());
  assert.deepEqual(comSalvo(um, topicos, 'DIREITO: 1 Atos. 1.1 Forma.').edital, topicos);
  // Com um igual não salvo em tela, o texto casa com ele, e o guardado continua fora.
  const [comNovo] = partindo(topicos, (e) => (e[0].assuntos[0].topicos = [novo(t('Forma'))]));
  assert.deepEqual(comSalvo(comNovo, topicos, 'DIREITO: 1 Atos. 1.1 Forma.').edital, comNovo);
});

test('E08-REQ-31 (D251): de matérias repetidas guardadas, volta a que tem assunto no texto e, se nenhuma está em tela, a primeira', () => {
  const salvo = [m('Direito', a('Atos', 'Forma')), m('Direito', a('Penas', 'Multa')), m('Direito', a('Bens', 'Posse')), m('Ética', a('Valores', 'Uso'))];
  const [d1, d2, , etica] = salvo.map((x) => x.id);
  assert.deepEqual(comSalvo(salvo.slice(3), salvo, 'DIREITO: 1 Penas. 1.1 Multa.').edital.map((x) => x.id), [etica, d1, d2]);
  // Com uma igual já salva em tela, só a do assunto.
  const [tela] = partindo(salvo, (e) => e.splice(1, 2));
  assert.deepEqual(comSalvo(tela, salvo, 'DIREITO: 1 Penas. 1.1 Multa.').edital.map((x) => x.id), [d1, etica, d2]);
});

test('E08-REQ-31 (D206, D251): o tópico de mesmo nome guardado volta, no próprio pai, e não nasce outro', () => {
  const salvo = [m('Informática', a('Redes', 'Redes'))];
  const [tela] = partindo(salvo, (e) => e[0].assuntos[0].topicos.pop());
  for (const jeito of JEITOS) {
    const r = comSalvo(tela, salvo, 'INFORMÁTICA: 1 Redes.', jeito);
    assert.deepEqual(r.edital, salvo);
    assert.equal(r.resumo, `Volta 1 tópico. ${CONTINUA}`);
    assert.equal(r.mesmoNome, false);
  }
  // Em qualquer um dos assuntos iguais.
  const dois = [m('Informática', a('Redes'), a('Redes', 'Redes'))];
  const [semTopico] = partindo(dois, (e) => e[0].assuntos[1].topicos.pop());
  assert.deepEqual(comSalvo(semTopico, dois, 'INFORMÁTICA: 1 Redes.').edital, dois);
  // Outro tópico guardado não serve: nasce o de mesmo nome.
  const lan = [m('Informática', a('Redes', 'LAN'))];
  const [semLan] = partindo(lan, (e) => e[0].assuntos[0].topicos.pop());
  const r = comSalvo(semLan, lan, 'INFORMÁTICA: 1 Redes.');
  assert.deepEqual([ver(r.edital), r.mesmoNome], [['Informática: Redes [Redes]'], true]);
});

test('BUG-12: sem o salvo, como no primeiro acesso, só há o que entra e o que sai', () => {
  const [tela] = partindo(partida(), (e) => e.pop());
  const r = junta(tela, SO_DA, 'acrescentar');
  assert.deepEqual([total(r.dif.voltam), total(r.dif.jaSairam)], [0, 0]);
  assert.equal(textoResumo(r.dif), `Entram 1 matéria, 1 assunto e 1 tópico. ${CONTINUA}`);
  assert.equal(r.edital[1].id, undefined);
});
