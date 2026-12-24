// Regras do cadastro (história 1.2): uma fonte só, usada pela tela e pelo servidor.
// Contrato de textos e regras: ux-epic-onboarding/EXPERIENCE.md (Voice and Tone, State Patterns).
// Dias: dia_semana 0 = domingo … 6 = sábado (modelo da história 1). A tela mostra
// Seg…Dom; a conversão fica só aqui (ORDEM_SEMANA).

export type Tipo = 'trabalho' | 'curso' | 'sono';
export const TIPOS: readonly Tipo[] = ['trabalho', 'curso', 'sono'];
export const NOME_TIPO: Record<Tipo, string> = { trabalho: 'Trabalho', curso: 'Curso', sono: 'Sono' };

export interface Topico {
  id?: number;
  nome: string;
}
export interface Assunto {
  id?: number;
  nome: string;
  topicos: Topico[];
}
export interface Materia {
  id?: number;
  nome: string;
  /** Último peso válido; nulo enquanto não informado. */
  peso: number | null;
  faixaBase: boolean;
  assuntos: Assunto[];
}
export interface Faixa {
  id?: number;
  tipo: Tipo;
  /** dia_semana em que a faixa começa: 0 = domingo … 6 = sábado. */
  dia: number;
  /** Minutos desde 00:00 (0..1439). */
  inicio: number;
  /** 0..1439; fim < início = termina no dia seguinte; 0 = meia-noite. */
  fim: number;
}
export interface Cadastro {
  concluido: boolean;
  edital: Materia[];
  /** 'AAAA-MM-DD' ou nulo. */
  prova: string | null;
  semana: Faixa[];
  /** Limite de estudo em minutos, por dia_semana (sete posições); nulo enquanto não informado. */
  limites: (number | null)[];
}

export type Aba = 'edital' | 'prova' | 'semana';
export type Modo = 'rascunho' | 'aba';

// Dias --------------------------------------------------------------------

/** Ordem da tela (Seg…Dom) em dia_semana. */
export const ORDEM_SEMANA: readonly number[] = [1, 2, 3, 4, 5, 6, 0];
export const DIAS_UTEIS: readonly number[] = [1, 2, 3, 4, 5];
export const NOME_DIA: readonly string[] = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const CURTO_DIA: readonly string[] = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Ordena dias (dia_semana) na ordem da tela. */
export function ordenarDias(dias: readonly number[]): number[] {
  return [...new Set(dias)].sort((a, b) => ORDEM_SEMANA.indexOf(a) - ORDEM_SEMANA.indexOf(b));
}

// Horários ----------------------------------------------------------------

export function hm(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** "HH:MM" → minutos; nulo se o texto não for um horário. */
export function minutos(texto: string): number | null {
  const r = /^(\d{1,2}):(\d{2})$/.exec(texto.trim());
  if (!r) return null;
  const h = Number(r[1]);
  const m = Number(r[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** "9 h" ou "9 h 30 min". */
export function duracao(min: number): string {
  return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

/** "40 min", "9 h" ou "9 h 30 min". */
export function tempo(min: number): string {
  return min < 60 ? `${min} min` : duracao(min);
}

/** "Curso de segunda, 16:00–19:00". */
export function rotuloFaixa(f: Faixa): string {
  return `${NOME_TIPO[f.tipo]} de ${NOME_DIA[f.dia]}, ${hm(f.inicio)}–${hm(f.fim)}`;
}

/** Fim menor que o início: termina no dia seguinte (fim 00:00 = meia-noite, mesmo dia). */
export function terminaNoDiaSeguinte(inicio: number, fim: number): boolean {
  return fim < inicio && fim !== 0;
}

export interface Segmento {
  dia: number;
  /** Minutos desde 00:00 do dia. */
  de: number;
  /** Exclusivo, até 1440. */
  ate: number;
}

/** Pedaços da faixa por dia: a que cruza a meia-noite vira dois (domingo continua na segunda). */
export function segmentos(f: Faixa): Segmento[] {
  if (f.fim > f.inicio) return [{ dia: f.dia, de: f.inicio, ate: f.fim }];
  const s: Segmento[] = [{ dia: f.dia, de: f.inicio, ate: 1440 }];
  if (f.fim > 0) s.push({ dia: (f.dia + 1) % 7, de: 0, ate: f.fim });
  return s;
}

const SEMANA_MIN = 7 * 1440;

function intervalo(f: Faixa): [number, number] {
  const a = f.dia * 1440 + f.inicio;
  const dur = f.fim > f.inicio ? f.fim - f.inicio : f.fim + 1440 - f.inicio;
  return [a, a + dur];
}

/** Duas faixas se sobrepõem (encostar não conta; a semana dá a volta de sábado para domingo). */
export function sobrepoe(a: Faixa, b: Faixa): boolean {
  const [x, y] = intervalo(a);
  const [u, v] = intervalo(b);
  return [-SEMANA_MIN, 0, SEMANA_MIN].some((k) => x < v + k && u + k < y);
}

export interface Conflito<T extends Faixa = Faixa> {
  nova: T;
  existente: T;
}

/** Pares em conflito entre faixas novas e existentes, e entre as próprias novas. */
export function conflitos<T extends Faixa>(novas: readonly T[], existentes: readonly T[]): Conflito<T>[] {
  const out: Conflito<T>[] = [];
  novas.forEach((n, i) => {
    for (const e of existentes) if (sobrepoe(n, e)) out.push({ nova: n, existente: e });
    for (const e of novas.slice(0, i)) if (sobrepoe(n, e)) out.push({ nova: n, existente: e });
  });
  return out;
}

export function textoConflito(c: Conflito): string {
  return `${rotuloFaixa(c.nova)} bate com ${rotuloFaixa(c.existente)}.`;
}

export const NAO_SALVOU_UM = 'A faixa não foi salva. Mude o horário de uma das duas.';
export const NAO_SALVOU_VARIOS = 'Nenhum dos dias foi salvo. Mude o horário ou tire os dias em conflito.';
/** Recusa do rascunho com o cadastro concluído; a tela a reconhece por este texto e o usa no aviso. */
export const JA_CONCLUIDO = 'O cadastro foi concluído enquanto esta tela estava aberta.';
export const INICIO_IGUAL_FIM = 'O início e o fim são iguais. Mude um dos dois.';

/** Todos os pares em conflito numa semana inteira (o servidor confere assim). */
export function sobreposicoes<T extends Faixa>(faixas: readonly T[]): Conflito<T>[] {
  const out: Conflito<T>[] = [];
  faixas.forEach((a, i) => {
    for (const b of faixas.slice(i + 1)) if (sobrepoe(b, a)) out.push({ nova: b, existente: a });
  });
  return out;
}

/** Dias (dia_semana, na ordem da tela) sem nenhuma parte de faixa de sono. */
export function diasSemSono(faixas: readonly Faixa[]): number[] {
  const com = new Set(faixas.filter((f) => f.tipo === 'sono').flatMap((f) => segmentos(f).map((s) => s.dia)));
  return ORDEM_SEMANA.filter((d) => !com.has(d));
}

export function textoFaltaSono(dias: readonly number[]): string {
  if (dias.length === 7) return 'Falta o sono dos sete dias.';
  return `Falta o sono em: ${ordenarDias(dias)
    .map((d) => NOME_DIA[d])
    .join(', ')}.`;
}

/** Minutos livres no dia (1440 menos os pedaços de faixa que caem nele). */
export function minutosLivres(faixas: readonly Faixa[], dia: number): number {
  let ocupado = 0;
  for (const f of faixas) for (const s of segmentos(f)) if (s.dia === dia) ocupado += s.ate - s.de;
  return Math.max(0, 1440 - ocupado);
}

/** Erro de uma faixa isolada (domínio e início = fim), ou ''. */
export function faixaErro(f: Faixa): string {
  if (!TIPOS.includes(f.tipo)) return 'Escolha o que é a faixa: trabalho, curso ou sono.';
  if (!Number.isInteger(f.dia) || f.dia < 0 || f.dia > 6) return 'Escolha pelo menos um dia.';
  const ok = (m: number) => Number.isInteger(m) && m >= 0 && m <= 1439;
  if (!ok(f.inicio) || !ok(f.fim)) return 'Informe o início e o fim da faixa.';
  if (f.inicio === f.fim) return INICIO_IGUAL_FIM;
  return '';
}

// Peso --------------------------------------------------------------------

export const PESO_VAZIO = 'Informe o peso. Copie do edital o número de questões ou de pontos da matéria.';
export const PESO_ZERO = 'O peso precisa ser maior que zero.';
export const PESO_TEXTO = 'O peso precisa ser um número, como 20 ou 1,5.';

/** Peso digitado → número (vírgula ou ponto); nulo se vazio; NaN se não for número. */
export function pesoNumero(v: string | number | null): number | null {
  if (v === null) return null;
  if (typeof v === 'number') return v;
  const t = v.trim().replace(',', '.').replace('−', '-');
  if (t === '') return null;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
  return Number(t);
}

/** Motivo da recusa do peso, ou '' se válido. */
export function pesoErro(v: string | number | null): string {
  const n = pesoNumero(v);
  if (n === null) return PESO_VAZIO;
  if (!Number.isFinite(n)) return PESO_TEXTO;
  if (n <= 0) return PESO_ZERO;
  return '';
}

/** Participação de cada peso válido na soma, em % inteiros; nulo sem peso válido. */
export function participacoes(pesos: readonly (string | number | null)[]): (number | null)[] {
  const validos = pesos.map((p) => (pesoErro(p) ? null : (pesoNumero(p) as number)));
  const total = validos.reduce<number>((a, p) => a + (p ?? 0), 0);
  return validos.map((p) => (p === null || !total ? null : Math.round((p / total) * 100)));
}

// Limite de estudo por dia ------------------------------------------------

export const LIMITE_VAZIO = 'Informe o limite. Se não vai estudar nesse dia, escreva 0.';
export const LIMITE_NEGATIVO = 'O limite não pode ser negativo. Se não vai estudar nesse dia, escreva 0.';
export const LIMITE_TEXTO = 'O limite precisa ser um tempo, como 4, 1h30 ou 40 min.';
export const LIMITE_ALTO = 'O limite não pode passar de 24 horas. Para minutos, escreva “40 min”.';

/** Menor tempo de estudo que vira bloco, no dia e em cada faixa. */
export const PISO_MIN = 15;

/**
 * Limite → minutos. Número já está em minutos; texto sem unidade é em horas
 * ("4", "1,5", "1h30", "1:30", "40min"). Nulo se vazio; NaN se não for um tempo.
 */
export function limiteMinutos(v: string | number | null): number | null {
  if (v === null || typeof v === 'number') return v;
  const t = v.trim().toLowerCase().replace('−', '-');
  if (t === '') return null;
  const negativo = t.startsWith('-');
  const s = t.replace(/^[-+]\s*/, '');
  let min = NaN;
  let r: RegExpExecArray | null;
  if ((r = /^(\d+[.,]?\d*|[.,]\d+)\s*(?:h(?:oras?)?)?$/.exec(s))) min = Math.round(Number(r[1].replace(',', '.')) * 60);
  else if ((r = /^(\d+):([0-5]\d)$/.exec(s) ?? /^(\d+)\s*h(?:oras?)?\s*([0-5]?\d)\s*(?:m(?:in(?:utos?)?)?)?$/.exec(s)))
    min = Number(r[1]) * 60 + Number(r[2]);
  else if ((r = /^(\d+)\s*m(?:in(?:utos?)?)?$/.exec(s))) min = Number(r[1]);
  return negativo && min !== 0 ? -min : min;
}

/** Motivo da recusa do limite, ou '' se válido. */
export function limiteErro(v: string | number | null): string {
  const n = limiteMinutos(v);
  if (n === null) return LIMITE_VAZIO;
  if (!Number.isInteger(n)) return LIMITE_TEXTO;
  if (n < 0) return LIMITE_NEGATIVO;
  if (n > 1440) return LIMITE_ALTO;
  return '';
}

/** Tempo de estudo do dia: o menor entre o limite e o tempo livre. */
export function tempoEstudo(semana: readonly Faixa[], limites: readonly (number | null)[], dia: number): number {
  return Math.min(limites[dia] ?? 0, minutosLivres(semana, dia));
}

export function textoFaltaLimite(dias: readonly number[]): string {
  if (dias.length === 7) return 'Falta o limite de estudo dos sete dias.';
  return `Falta o limite de estudo em: ${ordenarDias(dias)
    .map((d) => NOME_DIA[d])
    .join(', ')}.`;
}

export const SEMANA_SEM_ESTUDO =
  'Os sete dias estão sem estudo. Informe um limite maior que zero em pelo menos um dia para o app montar o ciclo.';
export const SEMANA_CURTA = `Nenhum dia chega a ${PISO_MIN} min de estudo. Aumente o limite de algum dia ou libere tempo na semana-tipo.`;

/** O que falta nos limites: dias vazios, recusados, ou semana em que nenhum bloco cabe. */
function faltasLimites(semana: readonly Faixa[], limites: readonly (string | number | null)[]): Falta[] {
  const out: Falta[] = [];
  const alvo = (dia: number): Alvo => ({ aba: 'semana', campo: 'limite', dia });
  const erros = ORDEM_SEMANA.map((dia) => ({ dia, erro: limiteErro(limites[dia] ?? null) }));
  const vazios = erros.filter((x) => x.erro === LIMITE_VAZIO).map((x) => x.dia);
  if (vazios.length) out.push({ texto: textoFaltaLimite(vazios), alvo: alvo(vazios[0]) });
  for (const x of erros) {
    if (x.erro && x.erro !== LIMITE_VAZIO) {
      out.push({ texto: `Limite de ${NOME_DIA[x.dia]}: o valor informado não é válido.`, alvo: alvo(x.dia) });
    }
  }
  if (out.length) return out;
  const min = limites.map(limiteMinutos);
  if (min.every((m) => m === 0)) return [{ texto: SEMANA_SEM_ESTUDO, alvo: alvo(ORDEM_SEMANA[0]) }];
  if (ORDEM_SEMANA.every((d) => tempoEstudo(semana, min, d) < PISO_MIN)) {
    return [{ texto: SEMANA_CURTA, alvo: alvo(ORDEM_SEMANA[0]) }];
  }
  return [];
}

// Data --------------------------------------------------------------------

/** Data local de hoje, 'AAAA-MM-DD'. */
export function hojeLocal(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Data e hora locais, 'AAAA-MM-DDTHH:MM:SS'. */
export function agoraLocal(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${hojeLocal(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function dataValida(s: string): boolean {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!r) return false;
  const d = new Date(Number(r[1]), Number(r[2]) - 1, Number(r[3]));
  return d.getFullYear() === Number(r[1]) && d.getMonth() === Number(r[2]) - 1 && d.getDate() === Number(r[3]);
}

/** 'AAAA-MM-DD' → 'dd/mm/aaaa'. */
export function dataBr(s: string): string {
  const [a, m, d] = s.split('-');
  return `${d}/${m}/${a}`;
}

export const DATA_VAZIA = 'Informe a data da prova.';

/** Motivo da recusa da data da prova, ou '' se válida (hoje é aceito). */
export function dataErro(data: string | null, hoje: string): string {
  if (!data) return DATA_VAZIA;
  if (!dataValida(data)) return 'Informe uma data válida, como 15/06/2027.';
  if (data < hoje) return `Essa data já passou (${dataBr(data)}). Informe a data de hoje ou uma data futura.`;
  return '';
}

/** Dias inteiros de hoje até a data. */
export function diasAte(data: string, hoje: string): number {
  const ms = (s: string) => {
    const [a, m, d] = s.split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((ms(data) - ms(hoje)) / 86_400_000);
}

/** "quinta-feira, 24 de dezembro". */
export function diaPorExtenso(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a, m - 1, d, 12).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "24 de dezembro". */
export function diaMes(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a, m - 1, d, 12).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}

/** "sábado, 12 de junho de 2027: faltam 171 dias". */
export function dataPorExtenso(data: string, hoje: string): string {
  const [a, m, d] = data.split('-').map(Number);
  const texto = new Date(a, m - 1, d, 12).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const n = diasAte(data, hoje);
  return `${texto}${n === 0 ? ': é hoje' : n === 1 ? ': falta 1 dia' : `: faltam ${n} dias`}`;
}

// Faltas para concluir ----------------------------------------------------

/** Onde a falta se resolve (a tela leva o foco até lá). */
export type Alvo =
  | { aba: 'edital'; campo: 'materia' }
  | { aba: 'edital'; campo: 'peso' | 'topico'; materia: number }
  | { aba: 'prova' }
  | { aba: 'semana'; dias: number[] }
  | { aba: 'semana'; campo: 'limite'; dia: number };

export interface Falta {
  texto: string;
  alvo: Alvo;
}

/** Forma mínima que as regras de falta leem (a tela passa peso e limite digitados, o servidor os números). */
export interface CadastroRegra {
  edital: readonly { nome: string; peso: string | number | null; assuntos: readonly { topicos: readonly unknown[] }[] }[];
  prova: string | null;
  semana: readonly Faixa[];
  /** Por dia_semana: texto digitado ou minutos. */
  limites: readonly (string | number | null)[];
}

/** O que falta para concluir (ou para salvar a aba): textos de Voice and Tone. */
export function faltas(c: CadastroRegra, hoje: string, aba?: Aba): Falta[] {
  const out: Falta[] = [];
  if (!aba || aba === 'edital') {
    if (!c.edital.length) {
      out.push({ texto: 'Edital: cadastre pelo menos uma matéria com um tópico.', alvo: { aba: 'edital', campo: 'materia' } });
    }
    c.edital.forEach((m, i) => {
      const nome = m.nome.trim() || 'Matéria sem nome';
      const e = pesoErro(m.peso);
      if (e) {
        out.push({
          texto: `${nome}: ${e === PESO_VAZIO ? 'falta o peso' : 'o peso informado não é válido'}.`,
          alvo: { aba: 'edital', campo: 'peso', materia: i },
        });
      }
      if (!m.assuntos.some((a) => a.topicos.length)) {
        out.push({ texto: `${nome}: falta pelo menos um tópico.`, alvo: { aba: 'edital', campo: 'topico', materia: i } });
      }
    });
  }
  if (!aba || aba === 'prova') {
    const e = dataErro(c.prova, hoje);
    if (e) {
      out.push({
        texto: e === DATA_VAZIA ? 'Data da prova: falta informar.' : 'Data da prova: a data informada já passou.',
        alvo: { aba: 'prova' },
      });
    }
  }
  if (!aba || aba === 'semana') {
    const dias = diasSemSono(c.semana);
    if (dias.length) out.push({ texto: textoFaltaSono(dias), alvo: { aba: 'semana', dias } });
    out.push(...faltasLimites(c.semana, c.limites));
  }
  return out;
}

/** Contagem com singular/plural: "1 tópico", "3 tópicos". */
export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}
