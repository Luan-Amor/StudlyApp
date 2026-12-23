// Conversa com o servidor e modelo da tela (história 1.2).
import {
  pesoNumero,
  type Aba,
  type Cadastro,
  type CadastroRegra,
  type Faixa,
  type Materia,
  type Modo,
} from '../../shared/cadastro.ts';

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
export interface Dados {
  edital: MateriaT[];
  /** O que está no campo de data ('' se vazio). */
  prova: string;
  /** Última data válida (é o que o primeiro acesso grava). */
  provaValida: string | null;
  semana: FaixaT[];
}

let seq = 0;
export const novaChave = (): string => `k${++seq}`;

export const pesoParaTexto = (p: number | null): string => (p === null ? '' : String(p).replace('.', ','));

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
  };
}

/** Cópia com chaves novas (para a edição trabalhar sobre o que está salvo). */
export const copia = <T>(v: T): T => structuredClone(v);

/** O que as regras de shared/cadastro.ts leem: peso e data como estão na tela. */
export function regra(d: Dados): CadastroRegra {
  return {
    edital: d.edital.map((m) => ({ nome: m.nome, peso: m.pesoTexto, assuntos: m.assuntos })),
    prova: d.prova || null,
    semana: d.semana,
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
  return JSON.stringify(
    d.semana.map((f) => [f.tipo, f.dia, f.inicio, f.fim]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  );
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

/** Aplica os ids no edital da tela (modifica no lugar). */
export function aplicarIds(edital: MateriaT[], mapa: Map<string, number>): void {
  for (const m of edital) {
    m.id = mapa.get(m.chave) ?? m.id;
    for (const a of m.assuntos) {
      a.id = mapa.get(a.chave) ?? a.id;
      for (const t of a.topicos) t.id = mapa.get(t.chave) ?? t.id;
    }
  }
}

export function semanaParaEnvio(semana: FaixaT[]): Faixa[] {
  return semana.map(({ tipo, dia, inicio, fim }) => ({ tipo, dia, inicio, fim }));
}

// HTTP --------------------------------------------------------------------

export type Resposta = { ok: true; cadastro: Cadastro } | { ok: false; erros: string[] };

/** Falha de rede ou do servidor (não é recusa): a tela mostra "Não consegui salvar". */
export class FalhaRede extends Error {}

async function chamar(method: string, path: string, body?: unknown): Promise<Resposta> {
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
    const j = (await r.json().catch(() => ({}))) as { erros?: string[] };
    return { ok: false, erros: j.erros ?? [] };
  }
  if (!r.ok) throw new FalhaRede(`status ${r.status}`);
  return { ok: true, cadastro: (await r.json()) as Cadastro };
}

export const api = {
  ler: async (): Promise<Cadastro> => {
    const r = await chamar('GET', '/api/cadastro');
    if (!r.ok) throw new FalhaRede('recusado');
    return r.cadastro;
  },
  edital: (edital: Materia[], modo: Modo) => chamar('PUT', '/api/cadastro/edital', { modo, edital }),
  prova: (data: string | null, modo: Modo) => chamar('PUT', '/api/cadastro/prova', { modo, data }),
  semana: (semana: Faixa[], modo: Modo) => chamar('PUT', '/api/cadastro/semana', { modo, semana }),
  concluir: () => chamar('POST', '/api/cadastro/concluir'),
};

// Fila de gravação do primeiro acesso ----------------------------------------

/**
 * Serializa as gravações (não chegam fora de ordem) e junta pedidos repetidos da mesma seção.
 * O conteúdo é montado na hora do envio, a partir do estado mais novo.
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
