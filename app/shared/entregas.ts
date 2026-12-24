// Tópicos fechados, "% do edital fechado" (história 5.1) e "Minhas entregas" (5.2): funções puras, sem banco nem relógio.
import { diaMes, plural, tempo, type Materia } from './cadastro.ts';
import { NOVAS_MIN } from './registro.ts';

/** INV-4: acerto limpo mínimo, em %, para fechar um tópico. */
export const LIMIAR = 70;

/** Questões novas de um registro. `limpas` = certas, menos chutes, menos consultadas. */
export interface RegistroNovas {
  assuntoId: number;
  /** Nulo = o assunto todo. */
  topicoId: number | null;
  novas: number;
  limpas: number;
}
export interface TopicosMateria {
  id: number;
  fechados: number;
  total: number;
}
/** O que a barra recebe de GET /api/edital-fechado. */
export interface EditalFechado {
  /** Nulo = não dá para calcular: cadastro concluído sem matéria ou com matéria sem peso. */
  porcento: number | null;
}

/**
 * Tópicos fechados de cada matéria. Decide o último bloco com 10 ou mais novas (INV-5) de cada tópico;
 * o registro do assunto todo vale para todos os tópicos dele. Assunto sem tópico conta como um, com
 * todos os registros que tem, inclusive os de tópicos retirados do edital.
 * `registros` vem em ordem, do mais antigo ao mais novo.
 */
export function topicosFechados(edital: readonly Materia[], registros: readonly RegistroNovas[]): TopicosMateria[] {
  const validos = registros.filter((r) => r.novas >= NOVAS_MIN);
  const fechado = (vale: (r: RegistroNovas) => boolean) => {
    const r = validos.findLast(vale);
    return r !== undefined && r.limpas * 100 >= r.novas * LIMIAR;
  };
  return edital.map((m) => {
    const itens = m.assuntos.flatMap((a) =>
      a.topicos.length
        ? a.topicos.map((t) => fechado((r) => r.assuntoId === a.id && (r.topicoId === null || r.topicoId === t.id)))
        : [fechado((r) => r.assuntoId === a.id)],
    );
    return { id: m.id!, fechados: itens.filter(Boolean).length, total: itens.length };
  });
}

/** Cada matéria vale o seu peso, dividido por igual entre os tópicos dela. Inteiro, para baixo; nulo se faltar matéria ou peso. */
export function porcentoFechado(edital: readonly Materia[], topicos: readonly TopicosMateria[]): number | null {
  if (!edital.length || edital.some((m) => m.peso === null)) return null;
  const total = topicos.reduce((n, t) => n + t.total, 0);
  const fechados = topicos.reduce((n, t) => n + t.fechados, 0);
  if (!fechados) return 0;
  if (fechados === total) return 100;
  const peso = edital.map((m) => m.peso!);
  const soma = peso.reduce((a, b) => a + b, 0);
  const parte = topicos.reduce((n, t, i) => n + (t.total ? (peso[i] * t.fechados) / t.total : 0), 0);
  // A folga desfaz o erro das frações: 29,999999999 é 30. Só chega a 100 com tudo fechado.
  return Math.min(99, Math.floor((parte / soma) * 100 + 1e-9));
}

// Minhas entregas (história 5.2) --------------------------------------------

export interface Acerto {
  /** Questões novas certas, sem chute nem consulta (INV-2). */
  limpas: number;
  novas: number;
}
export interface MateriaEntregas extends TopicosMateria, Acerto {
  nome: string;
}
export interface Horas {
  /** Minutos. Nulo = dia anterior à conclusão do cadastro; na semana, todos os dias são. */
  previsto: number | null;
  /** INV-10. */
  ativo: number;
  passivo: number;
}
export interface DiaEntregas extends Horas {
  dia: string;
}
/** O que "Minhas entregas" recebe de GET /api/entregas. */
export interface Entregas {
  /** Com 10 ou mais questões novas (INV-5), também os de itens retirados do edital. */
  blocos: number;
  /** Só com os assuntos que estão no edital. */
  materias: MateriaEntregas[];
  retirados: Acerto;
  /** Todas as questões novas já registradas. */
  total: Acerto;
  /** De segunda a domingo. */
  semana: Horas & { dias: DiaEntregas[]; temAnterior: boolean; temProxima: boolean };
}

/** 'AAAA-MM-DD' a `n` dias de `data`. */
export function somarDias(data: string, n: number): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** A segunda-feira da semana de `data`. */
export function segundaDe(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  return somarDias(data, -((new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7));
}

/** "71% em 168 questões", para baixo; nulo sem questões. */
export function textoAcerto({ limpas, novas }: Acerto, uma = 'questão', varias = 'questões'): string | null {
  return novas ? `${Math.floor((100 * limpas) / novas)}% em ${plural(novas, uma, varias)}` : null;
}

/** "Semana de 21 a 27 de dezembro"; "Semana de 28 de dezembro a 3 de janeiro". */
export function textoSemana(inicio: string): string {
  const fim = somarDias(inicio, 6);
  const mesmoMes = inicio.slice(0, 7) === fim.slice(0, 7);
  return `Semana de ${mesmoMes ? Number(inicio.slice(8)) : diaMes(inicio)} a ${diaMes(fim)}`;
}

/** "1 h 20 min de 2 h"; sem previsão, ou com previsão zero, só o feito. */
export function textoFeito({ previsto, ativo, passivo }: Horas): string {
  const feito = tempo(ativo + passivo);
  return previsto ? `${feito} de ${tempo(previsto)}` : feito;
}

/** "Ativo 1 h · Passivo 20 min"; nulo sem tempo. */
export function textoAtivoPassivo({ ativo, passivo }: Horas): string | null {
  return ativo + passivo ? `Ativo ${tempo(ativo)} · Passivo ${tempo(passivo)}` : null;
}
