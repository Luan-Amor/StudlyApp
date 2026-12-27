// Cronômetro do bloco (histórias 7.1 a 7.3) no banco: só fatos (início, pausas e quando o registro o parou). O
// contado sai deles, em shared/cronometro.ts. Quem chama abre a transação e confere o bloco. A sessão é
// sempre o bloco com o início: um bloco parcial recomeçado tem um cronômetro para cada início.
import type { DatabaseSync } from 'node:sqlite';
import { agoraLocal } from '../shared/cadastro.ts';
import {
  aplicarFalha,
  aplicarLeitura,
  FOCO_MIN,
  PAUSA_MIN,
  pausaDoClique,
  pausaEmCurso,
  pausasAoParar,
  sinalGravavel,
  situacao,
  type BlocoContado,
  type Cronometro,
  type ModoCronometro,
  type MudancaDeUso,
  type Pausa,
} from '../shared/cronometro.ts';

interface Linha {
  id: number;
  modo: ModoCronometro;
  /** Nulos no modo simples. */
  focoMin: number | null;
  pausaMin: number | null;
  paradoEm: string | null;
  sinalEm: string;
}
interface Achado {
  id: number;
  cronometro: Cronometro;
  /** Último uso conhecido do computador. */
  sinalEm: string;
}
const maior = (...horas: string[]) => horas.reduce((a, b) => (a > b ? a : b));

/** `blocoId` nulo = a sessão registrada que perdeu o bloco. */
export function achar(db: DatabaseSync, blocoId: number | null, iniciadoEm: string): Achado | undefined {
  const l = db
    .prepare('SELECT id, modo, foco_min AS focoMin, pausa_min AS pausaMin, parado_em AS paradoEm, sinal_em AS sinalEm FROM cronometro WHERE bloco_id IS ? AND iniciado_em = ?')
    .get(blocoId, iniciadoEm) as Linha | undefined;
  if (!l) return undefined;
  const pausas = db
    .prepare('SELECT id, tipo, inicio_em AS inicio, fim_em AS fim, devolvida FROM pausa WHERE cronometro_id = ? ORDER BY inicio_em, id')
    .all(l.id) as unknown as (Omit<Pausa, 'devolvida'> & { devolvida: number })[];
  const pomodoro = l.focoMin !== null && l.pausaMin !== null ? { focoMin: l.focoMin, pausaMin: l.pausaMin } : {};
  return {
    id: l.id,
    sinalEm: l.sinalEm,
    cronometro: { modo: l.modo, ...pomodoro, paradoEm: l.paradoEm, pausas: pausas.map((p) => ({ ...p, devolvida: p.devolvida === 1 })) },
  };
}

export const lerCronometro = (db: DatabaseSync, blocoId: number | null, iniciadoEm: string): Cronometro | undefined =>
  achar(db, blocoId, iniciadoEm)?.cronometro;

export function iniciarCronometro(db: DatabaseSync, blocoId: number, iniciadoEm: string, modo: ModoCronometro): void {
  const [foco, pausa] = modo === 'pomodoro' ? [FOCO_MIN, PAUSA_MIN] : [null, null];
  db.prepare('INSERT INTO cronometro (bloco_id, iniciado_em, modo, foco_min, pausa_min, sinal_em) VALUES (?, ?, ?, ?, ?, ?)').run(
    blocoId,
    iniciadoEm,
    modo,
    foco,
    pausa,
    sinalGravavel(iniciadoEm, iniciadoEm),
  );
}

/** Põe o cronômetro em dia com uma leitura do uso do computador, feita em `em`: o último uso foi em `sinal`. */
export function aplicarUso(db: DatabaseSync, blocoId: number, b: BlocoContado, em: Date, sinal: Date): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  if (a) gravarMudanca(db, a, aplicarLeitura(a.cronometro, b, a.sinalEm, em, sinal));
}

/** O mesmo com a leitura que falhou em `em`; `semDeteccao`: já são três ou mais seguidas (D101); `anterior`: a hora da leitura de antes. */
export function aplicarFalhaDeUso(db: DatabaseSync, blocoId: number, b: BlocoContado, em: Date, semDeteccao: boolean, anterior: Date | null): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  if (a) gravarMudanca(db, a, aplicarFalha(a.cronometro, b, a.sinalEm, em, semDeteccao, anterior));
}

function gravarMudanca(db: DatabaseSync, a: Achado, mudanca: MudancaDeUso | null): void {
  if (!mudanca) return;
  const { sinalEm, corrigir, fechar, novas } = mudanca;
  // Antes das novas: só pode haver uma pausa aberta.
  if (corrigir?.inicio) db.prepare('UPDATE pausa SET inicio_em = ? WHERE id = ?').run(corrigir.inicio, corrigir.id);
  else if (corrigir) db.prepare('DELETE FROM pausa WHERE id = ?').run(corrigir.id);
  if (fechar !== undefined) fecharPausa(db, a.id, fechar);
  for (const nova of novas) gravarPausa(db, a.id, nova);
  if (sinalEm !== a.sinalEm) db.prepare('UPDATE cronometro SET sinal_em = ? WHERE id = ?').run(sinalEm, a.id);
}

/** Abre uma pausa do usuário, se está contando. */
export function pausarCronometro(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  if (!a || situacao(a.cronometro, b, agora) !== 'contando') return;
  // Com o relógio atrasado, nunca antes do início nem de uma pausa anterior: o mesmo tempo sairia duas vezes.
  const inicio = maior(agoraLocal(agora), b.iniciadoEm, ...a.cronometro.pausas.map((p) => p.fim!));
  gravarPausa(db, a.id, { tipo: 'manual', inicio, fim: null });
}

/** Fecha a pausa aberta. Parado por um registro que foi corrigido: a pausa é sua, desde que ele parou (D89). */
export function continuarCronometro(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  if (!a || situacao(a.cronometro, b, agora) !== 'pausado') return;
  const hora = agoraLocal(agora);
  fecharPausa(db, a.id, hora);
  const { paradoEm } = a.cronometro;
  if (paradoEm !== null) {
    gravarPausa(db, a.id, { tipo: 'manual', inicio: paradoEm, fim: maior(paradoEm, hora) });
    db.prepare('UPDATE cronometro SET parado_em = NULL WHERE id = ?').run(a.id);
  }
  trocarNoClique(db, blocoId, b, agora);
}

/** Depois de um clique que mudou o contado: se ele passou do fim de um foco, a pausa do Pomodoro começa aqui (D97). */
function trocarNoClique(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  const nova = a && pausaDoClique(a.cronometro, b, agora);
  if (nova) gravarPausa(db, a.id, { tipo: 'pomodoro', ...nova });
}

/**
 * "Voltar ao foco": a pausa do Pomodoro em curso termina aqui, se é a que a tela mostrava. `pausaId` 0 = a tela
 * trocou antes de saber o id: vale a que está em curso. A leitura do clique já a gravou.
 */
export function voltarAoFoco(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date, pausaId: number): void {
  const a = achar(db, blocoId, b.iniciadoEm);
  const pausa = a && pausaEmCurso(a.cronometro, b, agora);
  if (pausa && [0, pausa.id].includes(pausaId)) encurtarPausa(db, pausa.id, agoraLocal(agora));
}

/**
 * "Eu estava estudando": o tempo da pausa volta a contar; aberta, ela termina aqui. Só vale para a última,
 * por inatividade e ainda não devolvida. Parado por um registro que foi corrigido, continua parado (D89).
 */
export function devolverPausa(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date, pausaId: number): void {
  const ultima = achar(db, blocoId, b.iniciadoEm)?.cronometro.pausas.at(-1);
  if (!ultima || ultima.id !== pausaId || ultima.tipo !== 'inatividade' || ultima.devolvida) return;
  db.prepare('UPDATE pausa SET fim_em = COALESCE(fim_em, MAX(inicio_em, ?)), devolvida = 1 WHERE id = ?').run(agoraLocal(agora), pausaId);
  trocarNoClique(db, blocoId, b, agora);
}

/** O bloco foi registrado: a pausa aberta e a do Pomodoro em curso terminam aqui. Salvar de novo sem continuar mantém a primeira hora. */
export function pararCronometro(db: DatabaseSync, blocoId: number, b: BlocoContado, agora: Date): void {
  // Antes de calcular a hora: a pausa do Pomodoro é gravada com o fim no futuro.
  const antes = achar(db, blocoId, b.iniciadoEm);
  if (!antes) return;
  for (const p of pausasAoParar(antes.cronometro, b, agora)) {
    if (p.id) encurtarPausa(db, p.id, p.fim!);
    else gravarPausa(db, antes.id, p);
  }
  const a = achar(db, blocoId, b.iniciadoEm)!;
  const hora = agoraLocal(agora);
  // Com o relógio atrasado, nunca antes do início: "Continuar" descontaria minutos que não contaram.
  const fim = maior(hora, b.iniciadoEm, ...a.cronometro.pausas.map((p) => p.fim ?? p.inicio));
  fecharPausa(db, a.id, hora);
  db.prepare('UPDATE cronometro SET parado_em = COALESCE(parado_em, ?) WHERE id = ?').run(fim, a.id);
}

const gravarPausa = (db: DatabaseSync, id: number, { tipo, inicio, fim }: Pick<Pausa, 'tipo' | 'inicio' | 'fim'>) =>
  db.prepare('INSERT INTO pausa (cronometro_id, tipo, inicio_em, fim_em) VALUES (?, ?, ?, ?)').run(id, tipo, inicio, fim);
const encurtarPausa = (db: DatabaseSync, pausaId: number, hora: string) =>
  db.prepare('UPDATE pausa SET fim_em = MAX(inicio_em, ?) WHERE id = ?').run(hora, pausaId);
const fecharPausa = (db: DatabaseSync, id: number, hora: string) =>
  db.prepare('UPDATE pausa SET fim_em = MAX(inicio_em, ?) WHERE cronometro_id = ? AND fim_em IS NULL').run(hora, id);

/** O início foi desfeito. As pausas saem junto. */
export function apagarCronometro(db: DatabaseSync, blocoId: number, iniciadoEm: string): void {
  db.prepare('DELETE FROM cronometro WHERE bloco_id = ? AND iniciado_em = ?').run(blocoId, iniciadoEm);
}

/** Antes de apagar os blocos da matéria: o do bloco em andamento sai; os de sessões registradas ficam, sem bloco. */
export function apagarCronometroDaMateria(db: DatabaseSync, materiaId: number): void {
  db.prepare(
    `DELETE FROM cronometro WHERE EXISTS (
       SELECT 1 FROM bloco_planejado b
        WHERE b.id = cronometro.bloco_id AND b.iniciado_em = cronometro.iniciado_em AND b.estado = 'em_andamento' AND b.materia_id = ?)`,
  ).run(materiaId);
}
