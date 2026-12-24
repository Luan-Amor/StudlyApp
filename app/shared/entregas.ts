// Tópicos fechados e "% do edital fechado" (história 5.1): função pura, sem banco nem relógio.
import type { Materia } from './cadastro.ts';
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
  porcento: number;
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

/** Cada matéria vale o seu peso, dividido por igual entre os tópicos dela. Inteiro, para baixo. */
export function porcentoFechado(edital: readonly Materia[], topicos: readonly TopicosMateria[]): number {
  const total = topicos.reduce((n, t) => n + t.total, 0);
  const fechados = topicos.reduce((n, t) => n + t.fechados, 0);
  if (!fechados) return 0;
  if (fechados === total) return 100;
  const peso = edital.map((m) => m.peso ?? 0);
  const soma = peso.reduce((a, b) => a + b, 0);
  const parte = topicos.reduce((n, t, i) => n + (t.total ? (peso[i] * t.fechados) / t.total : 0), 0);
  // A folga desfaz o erro das frações: 29,999999999 é 30. Só chega a 100 com tudo fechado.
  return Math.min(99, Math.floor((parte / soma) * 100 + 1e-9));
}
