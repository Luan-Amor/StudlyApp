// Uso do computador simulado, para os testes de unidade e ponta a ponta: a hora só anda quando o teste manda, e
// o computador está em uso o tempo todo, menos nos períodos dados. Só os testes usam este arquivo.
import type { LerSemUso, Uso } from '../server/uso.ts';

export interface Cenario {
  /** Períodos sem uso, em milissegundos: o último uso é no começo de cada um, e o seguinte, no fim. */
  semUso: [de: number, ate: number][];
  /** O computador não informa o uso. */
  falha: boolean;
}

export class UsoSimulado {
  hora: number;
  cenario: Cenario;
  /** As horas em que o app leu, uma por tentativa. */
  leituras: Date[] = [];
  /** Quantas das próximas tentativas falham, mesmo que o computador informe o uso. */
  falham = 0;

  constructor(hora: number, cenario: Cenario = { semUso: [], falha: false }) {
    this.hora = hora;
    this.cenario = cenario;
  }

  agora = (): Date => new Date(this.hora);
  ler: LerSemUso = async () => {
    this.leituras.push(this.agora());
    if (this.cenario.falha || (this.falham > 0 && this.falham--)) throw new Error('sem detecção');
    const periodo = this.cenario.semUso.find(([de, ate]) => de <= this.hora && this.hora < ate);
    return periodo ? this.hora - periodo[0] : 0;
  };

  /** Leva a hora até `ate` com o app aberto: faz, na hora de cada uma, as leituras que o tempo real faria. */
  async passar(uso: Uso, ate: number): Promise<void> {
    for (;;) {
      const proxima = uso.proxima()?.getTime();
      if (proxima === undefined || proxima > ate) break;
      this.hora = Math.max(this.hora, proxima);
      await uso.emDia();
    }
    this.hora = ate;
  }
}
