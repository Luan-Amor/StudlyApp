// Conversa com o servidor e modelo da tela (história 1.2).
import {
  limiteErro,
  limiteMinutos,
  pesoNumero,
  tempo,
  type Aba,
  type Cadastro,
  type CadastroRegra,
  type Faixa,
  type Materia,
  type Modo,
} from '../../shared/cadastro.ts';
import type { Ciclo } from '../../shared/ciclo.ts';
import type { Caderno } from '../../shared/caderno.ts';
import type { EditalFechado, Entregas } from '../../shared/entregas.ts';
import type { PedidoComecar, PedidoCorrigir, PedidoCronometro, PedidoDesfazer, PedidoDevolver, Proximo } from '../../shared/proximo.ts';
import type { ErrosRegistro, PedidoRegistro } from '../../shared/registro.ts';

// Modelo da tela ----------------------------------------------------------
// Cada item tem uma chave local (estável enquanto a tela vive); o id vem do servidor.

export interface TopicoT {
  chave: string;
  id?: number;
  nome: string;
}
export interface AssuntoT {
  chave: string;
  id?: number;
  nome: string;
  topicos: TopicoT[];
}
export interface MateriaT {
  chave: string;
  id?: number;
  nome: string;
  /** O que está escrito no campo (pode ser inválido). */
  pesoTexto: string;
  /** Último peso válido (é o que o primeiro acesso grava). */
  peso: number | null;
  faixaBase: boolean;
  assuntos: AssuntoT[];
}
export interface FaixaT extends Faixa {
  chave: string;
}
export interface LimiteT {
  /** O que está escrito no campo (pode ser inválido). */
  texto: string;
  /** Último limite válido, em minutos (é o que o primeiro acesso grava). */
  min: number | null;
}
export interface Dados {
  edital: MateriaT[];
  /** O que está no campo de data ('' se vazio). */
  prova: string;
  /** Última data válida (é o que o primeiro acesso grava). */
  provaValida: string | null;
  semana: FaixaT[];
  /** Por dia_semana (sete posições). */
  limites: LimiteT[];
}

let seq = 0;
export const novaChave = (): string => `k${++seq}`;

export const pesoParaTexto = (p: number | null): string => (p === null ? '' : String(p).replace('.', ','));

const limiteParaTexto = (min: number | null): string => (min === null ? '' : min === 0 ? '0' : tempo(min));

export function deCadastro(c: Cadastro): Dados {
  return {
    edital: c.edital.map((m) => ({
      chave: novaChave(),
      id: m.id,
      nome: m.nome,
      pesoTexto: pesoParaTexto(m.peso),
      peso: m.peso,
      faixaBase: m.faixaBase,
      assuntos: m.assuntos.map((a) => ({
        chave: novaChave(),
        id: a.id,
        nome: a.nome,
        topicos: a.topicos.map((t) => ({ chave: novaChave(), id: t.id, nome: t.nome })),
      })),
    })),
    prova: c.prova ?? '',
    provaValida: c.prova,
    semana: c.semana.map((f) => ({ ...f, chave: novaChave() })),
    limites: c.limites.map((min) => ({ texto: limiteParaTexto(min), min })),
  };
}

/** Troca em `para` a seção da aba pela de `de` (salvar e descartar na edição). */
export function trocarSecao(para: Dados, de: Dados, aba: Aba): void {
  if (aba === 'edital') para.edital = copia(de.edital);
  else if (aba === 'prova') {
    para.prova = de.prova;
    para.provaValida = de.provaValida;
  } else {
    para.semana = copia(de.semana);
    para.limites = copia(de.limites);
  }
}

/** Cópia com as mesmas chaves (para a edição trabalhar sobre o que está salvo). */
export const copia = <T>(v: T): T => structuredClone(v);

/** O que as regras de shared/cadastro.ts leem: peso, data e limites como estão na tela. */
export function regra(d: Dados): CadastroRegra {
  return {
    edital: d.edital.map((m) => ({ nome: m.nome, peso: m.pesoTexto, assuntos: m.assuntos })),
    prova: d.prova || null,
    semana: d.semana,
    limites: d.limites.map((l) => l.texto),
  };
}

/** Forma comparável de uma seção, para saber se a aba tem alteração não salva. */
export function assinatura(d: Dados, aba: Aba): string {
  if (aba === 'edital') {
    return JSON.stringify(
      d.edital.map((m) => [
        m.id,
        m.nome,
        m.pesoTexto.trim(),
        m.faixaBase,
        m.assuntos.map((a) => [a.id, a.nome, a.topicos.map((t) => [t.id, t.nome])]),
      ]),
    );
  }
  if (aba === 'prova') return JSON.stringify(d.prova);
  return JSON.stringify([
    d.semana.map((f) => [f.tipo, f.dia, f.inicio, f.fim]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    // "4" e "4 h" são o mesmo limite.
    d.limites.map((l) => (limiteErro(l.texto) ? l.texto.trim() : limiteMinutos(l.texto))),
  ]);
}

/** Chaves paralelas ao edital enviado, para casar os ids devolvidos. */
interface ChavesEdital {
  m: string;
  a: { a: string; t: string[] }[];
}

/**
 * Edital no formato do servidor. Itens sem nome não vão (o app os descarta).
 * Rascunho manda o último peso válido; aba manda o peso escrito.
 */
export function editalParaEnvio(edital: MateriaT[], modo: Modo): { edital: Materia[]; chaves: ChavesEdital[] } {
  const chaves: ChavesEdital[] = [];
  const out: Materia[] = [];
  for (const m of edital) {
    if (!m.nome.trim()) continue;
    const ck: ChavesEdital = { m: m.chave, a: [] };
    const peso = modo === 'rascunho' ? m.peso : pesoNumero(m.pesoTexto);
    out.push({
      id: m.id,
      nome: m.nome.trim(),
      peso: peso === null || Number.isNaN(peso) ? null : peso,
      faixaBase: m.faixaBase,
      assuntos: m.assuntos
        .filter((a) => a.nome.trim())
        .map((a) => {
          const topicos = a.topicos.filter((t) => t.nome.trim());
          ck.a.push({ a: a.chave, t: topicos.map((t) => t.chave) });
          return { id: a.id, nome: a.nome.trim(), topicos: topicos.map((t) => ({ id: t.id, nome: t.nome.trim() })) };
        }),
    });
    chaves.push(ck);
  }
  return { edital: out, chaves };
}

/** chave → id, casando o edital devolvido (mesma ordem do enviado) com as chaves enviadas. */
export function mapaIds(chaves: ChavesEdital[], resposta: Materia[]): Map<string, number> {
  const mapa = new Map<string, number>();
  chaves.forEach((cm, i) => {
    const m = resposta[i];
    if (!m || m.id === undefined) return;
    mapa.set(cm.m, m.id);
    cm.a.forEach((ca, j) => {
      const a = m.assuntos[j];
      if (!a || a.id === undefined) return;
      mapa.set(ca.a, a.id);
      ca.t.forEach((ct, k) => {
        const t = a.topicos[k];
        if (t?.id !== undefined) mapa.set(ct, t.id);
      });
    });
  });
  return mapa;
}

/** Aplica os ids num item solto (matéria, assunto ou tópico) e no que há dentro dele (modifica no lugar). */
function idsNoItem(item: { chave: string; id?: number; assuntos?: AssuntoT[]; topicos?: TopicoT[] }, mapa: Map<string, number>): void {
  item.id = mapa.get(item.chave) ?? item.id;
  for (const x of item.assuntos ?? item.topicos ?? []) idsNoItem(x, mapa);
}

/** Aplica os ids no edital da tela (modifica no lugar). */
export function aplicarIds(edital: MateriaT[], mapa: Map<string, number>): void {
  for (const m of edital) idsNoItem(m, mapa);
}

/** A barra "Desfazer" com os ids recebidos: no item excluído ou, depois de importar, no edital de antes. Não modifica `barra`. */
export function barraComIds<T extends { item: MateriaT | AssuntoT | TopicoT } | { antes: MateriaT[] }>(barra: T, mapa: Map<string, number>): T {
  const n = copia(barra);
  if ('antes' in n) aplicarIds(n.antes, mapa);
  else idsNoItem(n.item, mapa);
  return n;
}

export interface SemanaEnvio {
  semana: Faixa[];
  limites: (number | null)[];
}

/** Faixas e limites. Rascunho manda o último limite válido; aba manda o escrito. */
export function semanaParaEnvio(d: Dados, modo: Modo): SemanaEnvio {
  return {
    semana: d.semana.map(({ tipo, dia, inicio, fim }) => ({ tipo, dia, inicio, fim })),
    limites: d.limites.map((l) => (modo === 'rascunho' ? l.min : limiteMinutos(l.texto))),
  };
}

/** O que fica depois que o servidor aceita o salvamento de uma aba. */
export interface Salvamento {
  /** O cadastro devolvido, com as chaves do que foi enviado: a tela não troca de campo nem perde o foco. Só a seção da aba vale. */
  salvo: Dados;
  /** A tela com a resposta: na aba salva, o que foi salvo ou, se algo mudou depois do envio, o que estava, com os ids novos. */
  tela: Dados;
  /** chave → id do edital enviado. */
  ids: Map<string, number>;
  /** Algo da aba mudou depois do envio, e ainda não está salvo. */
  mudou: boolean;
}

/** Aplica a resposta de um salvamento da edição (D259). Não modifica `tela` nem `enviado`. */
export function aplicarResposta(tela: Dados, enviado: Dados, chaves: ChavesEdital[], c: Cadastro, aba: Aba): Salvamento {
  const salvo = deCadastro(c);
  if (aba === 'edital') {
    salvo.edital.forEach((m, i) => {
      m.chave = chaves[i].m;
      m.assuntos.forEach((a, j) => {
        a.chave = chaves[i].a[j].a;
        a.topicos.forEach((t, k) => (t.chave = chaves[i].a[j].t[k]));
      });
    });
  }
  // As faixas voltam em outra ordem: casam pelo que são.
  const forma = (f: Faixa) => `${f.tipo} ${f.dia} ${f.inicio} ${f.fim}`;
  const faixas = new Map(enviado.semana.map((f) => [forma(f), f.chave]));
  if (aba === 'semana') for (const f of salvo.semana) f.chave = faixas.get(forma(f)) ?? f.chave;

  const ids = aba === 'edital' ? mapaIds(chaves, c.edital) : new Map<string, number>();
  const comIds = (d: Dados): Dados => {
    const n = copia(d);
    aplicarIds(n.edital, ids);
    return n;
  };
  const nova = comIds(tela);
  // Igual ao que foi enviado ou ao que ficou salvo: assim, "mudou" e "(não salvo)" nunca se contradizem.
  const agora = assinatura(nova, aba);
  const mudou = agora !== assinatura(comIds(enviado), aba) && agora !== assinatura(salvo, aba);
  if (!mudou) trocarSecao(nova, salvo, aba);
  return { salvo, tela: nova, ids, mudou };
}

// HTTP --------------------------------------------------------------------

export type Resposta = { ok: true; cadastro: Cadastro } | { ok: false; erros: string[] };

/** Falha de rede ou do servidor (não é recusa): a tela mostra "Não consegui salvar". */
export class FalhaRede extends Error {}

/** Recusa (422): `erros` como veio, uma lista ou, no registro, um motivo por campo. */
type Bruta = { ok: true; corpo: unknown } | { ok: false; erros: unknown };

const EDITAL_FECHADO = '/api/edital-fechado';
/** Pedidos que podem mudar a "% do edital fechado". */
const MUDAM_A_BARRA = ['/api/cadastro/edital', '/api/cadastro/concluir', '/api/proximo/registrar', '/api/proximo/corrigir'];
const ouvintes = new Set<(mudou: boolean) => void>();

/**
 * Avisa depois de cada pedido, menos o da própria barra: `mudou` = a conta pode ter mudado, mesmo que
 * a resposta tenha se perdido; senão, é só um pedido que deu certo. Devolve como parar de ouvir.
 */
export function aoResponder(ao: (mudou: boolean) => void): () => void {
  ouvintes.add(ao);
  return () => void ouvintes.delete(ao);
}

async function pedir(method: string, path: string, body?: unknown): Promise<Bruta> {
  const mudou = MUDAM_A_BARRA.includes(path);
  let respondeu = false;
  try {
    const r = await enviar(method, path, body);
    respondeu = true;
    return r;
  } finally {
    if (mudou || (respondeu && path !== EDITAL_FECHADO)) for (const ao of ouvintes) ao(mudou);
  }
}

async function enviar(method: string, path: string, body?: unknown): Promise<Bruta> {
  const texto = body === undefined ? undefined : JSON.stringify(body);
  let r: Response;
  try {
    r = await fetch(path, {
      method,
      headers: texto === undefined ? undefined : { 'content-type': 'application/json' },
      body: texto,
      // Fechar a aba logo depois de sair do campo não deve perder o valor.
      keepalive: texto !== undefined && texto.length < 60_000,
    });
  } catch {
    throw new FalhaRede('sem resposta');
  }
  if (r.status === 422) {
    const j = (await r.json().catch(() => ({}))) as { erros?: unknown };
    return { ok: false, erros: j.erros };
  }
  if (!r.ok) throw new FalhaRede(`status ${r.status}`);
  return { ok: true, corpo: await r.json() };
}

async function chamar(method: string, path: string, body?: unknown): Promise<Resposta> {
  const r = await pedir(method, path, body);
  return r.ok ? { ok: true, cadastro: r.corpo as Cadastro } : { ok: false, erros: (r.erros as string[] | undefined) ?? [] };
}

async function pedirProximo(method: string, path: string, body?: unknown): Promise<Proximo> {
  const r = await pedir(method, path, body);
  if (!r.ok) throw new FalhaRede('recusado');
  return r.corpo as Proximo;
}

export const api = {
  ler: async (): Promise<Cadastro> => {
    const r = await chamar('GET', '/api/cadastro');
    if (!r.ok) throw new FalhaRede('recusado');
    return r.cadastro;
  },
  edital: (edital: Materia[], modo: Modo) => chamar('PUT', '/api/cadastro/edital', { modo, edital }),
  prova: (data: string | null, modo: Modo) => chamar('PUT', '/api/cadastro/prova', { modo, data }),
  semana: (s: SemanaEnvio, modo: Modo) => chamar('PUT', '/api/cadastro/semana', { modo, ...s }),
  concluir: () => chamar('POST', '/api/cadastro/concluir'),
  ciclo: async (): Promise<Ciclo> => {
    const r = await pedir('GET', '/api/ciclo');
    if (!r.ok) throw new FalhaRede('recusado');
    return r.corpo as Ciclo;
  },
  editalFechado: async (): Promise<EditalFechado> => {
    const r = await pedir('GET', EDITAL_FECHADO);
    if (!r.ok) throw new FalhaRede('recusado');
    return r.corpo as EditalFechado;
  },
  /** `semana`: um dia dela; nulo = a atual. */
  entregas: async (semana: string | null): Promise<Entregas> => {
    const r = await pedir('GET', `/api/entregas${semana ? `?semana=${semana}` : ''}`);
    if (!r.ok) throw new FalhaRede('recusado');
    return r.corpo as Entregas;
  },
  caderno: async (): Promise<Caderno> => {
    const r = await pedir('GET', '/api/caderno');
    if (!r.ok) throw new FalhaRede('recusado');
    return r.corpo as Caderno;
  },
  proximo: () => pedirProximo('GET', '/api/proximo'),
  comecar: ({ materia, assunto, duracao, leitura, revisao, cronometro }: PedidoComecar) =>
    pedirProximo('POST', '/api/proximo/comecar', { materia, assunto, duracao, leitura, revisao, cronometro }),
  desfazer: (p: PedidoDesfazer) => pedirProximo('POST', '/api/proximo/desfazer', p),
  pausar: (p: PedidoCronometro) => pedirProximo('POST', '/api/proximo/pausar', p),
  continuar: (p: PedidoCronometro) => pedirProximo('POST', '/api/proximo/continuar', p),
  devolver: (p: PedidoDevolver) => pedirProximo('POST', '/api/proximo/devolver', p),
  voltar: (p: PedidoDevolver) => pedirProximo('POST', '/api/proximo/voltar', p),
  corrigir: (p: PedidoCorrigir) => pedirProximo('POST', '/api/proximo/corrigir', p),
  /** O estado novo com o resumo, ou o motivo de cada campo recusado. */
  registrar: async (p: PedidoRegistro): Promise<Proximo | { erros: ErrosRegistro }> => {
    const r = await pedir('POST', '/api/proximo/registrar', p);
    return r.ok ? (r.corpo as Proximo) : { erros: (r.erros as ErrosRegistro | undefined) ?? {} };
  },
};

// Fila de gravação -----------------------------------------------------------

/**
 * Serializa as gravações (não chegam fora de ordem) e junta pedidos repetidos da mesma seção.
 * O conteúdo é montado na hora do envio, a partir do estado mais novo. O primeiro acesso e a edição têm cada um a sua.
 */
export class Fila {
  private pendentes = new Set<Aba>();
  private rodando = false;
  private esperando: (() => void)[] = [];
  readonly falhas = new Set<Aba>();
  private enviar: (aba: Aba) => Promise<void>;
  private aoMudar: () => void;

  constructor(enviar: (aba: Aba) => Promise<void>, aoMudar: () => void) {
    this.enviar = enviar;
    this.aoMudar = aoMudar;
  }

  pedir(aba: Aba): void {
    this.pendentes.add(aba);
    void this.rodar();
  }

  /** Tenta de novo as seções que falharam. */
  refazer(): void {
    for (const a of this.falhas) this.pendentes.add(a);
    this.falhas.clear();
    this.aoMudar();
    void this.rodar();
  }

  /** Resolve quando não houver nada pendente nem em envio. */
  ocioso(): Promise<void> {
    if (!this.rodando && !this.pendentes.size) return Promise.resolve();
    return new Promise((ok) => this.esperando.push(ok));
  }

  /** Seções que ainda não foram enviadas (para mandar ao fechar a página). */
  tirarPendentes(): Aba[] {
    const l = [...this.pendentes];
    this.pendentes.clear();
    return l;
  }

  /** Desiste do que ainda não foi enviado desta seção. */
  cancelar(aba: Aba): void {
    this.pendentes.delete(aba);
  }

  /** Fechando a página: manda já, sem esperar a fila, o que ainda não foi enviado (keepalive). */
  descarregar(): void {
    for (const a of this.tirarPendentes()) this.enviar(a).catch(() => {});
  }

  private async rodar(): Promise<void> {
    if (this.rodando) return;
    this.rodando = true;
    while (this.pendentes.size) {
      const aba = this.pendentes.values().next().value as Aba;
      this.pendentes.delete(aba);
      try {
        await this.enviar(aba);
        this.falhas.delete(aba);
      } catch {
        this.falhas.add(aba);
      }
      this.aoMudar();
    }
    this.rodando = false;
    for (const ok of this.esperando.splice(0)) ok();
  }
}
