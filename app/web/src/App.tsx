import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  conflitos,
  faltas,
  hojeLocal,
  minutos,
  NAO_SALVOU_UM,
  NAO_SALVOU_VARIOS,
  INICIO_IGUAL_FIM,
  JA_CONCLUIDO,
  ordenarDias,
  textoConflito,
  type Aba,
  type Alvo,
  type Cadastro,
} from '../../shared/cadastro.ts';
import {
  api,
  aplicarIds,
  aplicarResposta,
  assinatura,
  barraComIds,
  copia,
  deCadastro,
  editalParaEnvio,
  Fila,
  mapaIds,
  novaChave,
  regra,
  semanaParaEnvio,
  trocarSecao,
  type Dados,
  type FaixaT,
  type Resposta,
  type MateriaT,
} from './api.ts';
import { BarraDesfazer } from './BarraDesfazer.tsx';
import type { Ctx } from './ctx.ts';
import { Edital } from './Edital.tsx';
import { Data } from './Data.tsx';
import { Semana, formVazio, temHorario, type FormFaixa } from './Semana.tsx';
import { Caderno } from './Caderno.tsx';
import { Entregas } from './Entregas.tsx';
import { Faltas, type ItemFalta } from './Faltas.tsx';
import { Importar } from './Importar.tsx';
import { Inicio } from './Inicio.tsx';
import { conteudo, devolverItem, guardarItem, semPeso, textoContagem, tirarItem, voltaParaVazio, type Excluido } from './itens.ts';
import { useLembrete } from './lembrete.ts';
import { Limites } from './Limites.tsx';
import { MeuCiclo, type EstadoCiclo } from './MeuCiclo.tsx';
import { useRelogio } from './relogio.ts';
import { NOMES_ABA, SeuCadastro } from './SeuCadastro.tsx';
import { useTocados } from './tocados.ts';

type Vista =
  | { t: 'abrindo' }
  | { t: 'falha' }
  | { t: 'onboarding'; passo: number }
  | { t: 'inicio' }
  | { t: 'ciclo' }
  | { t: 'entregas' }
  | { t: 'caderno' }
  | { t: 'edicao'; aba: number };

const ABAS: Aba[] = ['edital', 'prova', 'semana'];
const VAZIO: Dados = {
  edital: [],
  prova: '',
  provaValida: null,
  semana: [],
  limites: Array.from({ length: 7 }, () => ({ texto: '', min: null })),
};

/** Um item excluído ou, depois de importar, o edital inteiro de antes e o que ficou no lugar dele. */
type Desfazer = (Excluido | { tipo: 'importacao'; msg: string; antes: MateriaT[]; importado: string }) & {
  /** Qual barra é: a que existia ao salvar some com a resposta; a que veio depois fica. */
  barra: string;
};

/** A lista de faltas: as da aba, ou de todas no primeiro acesso, e as recusas do servidor. */
interface Lista {
  aba: Aba | 'todas';
  erros: string[];
}

/** O mesmo passo ou a mesma aba. */
const mesmaTela = (a: Vista, b: Vista): boolean => JSON.stringify(a) === JSON.stringify(b);

/** chave → id dos itens que já foram gravados. */
function idsPorChave(edital: MateriaT[]): Map<string, number> {
  const mapa = new Map<string, number>();
  const ver = (x: { chave: string; id?: number }) => {
    if (x.id !== undefined) mapa.set(x.chave, x.id);
  };
  for (const m of edital) {
    ver(m);
    for (const a of m.assuntos) {
      ver(a);
      a.topicos.forEach(ver);
    }
  }
  return mapa;
}

export function App() {
  const [vista, setVistaNaTela] = useState<Vista>({ t: 'abrindo' });
  const vistaRef = useRef<Vista>(vista);
  /** O clique que espera um salvamento para abrir a importação, a edição ou o ciclo. Um novo o troca; sair da tela o esquece. */
  const pedidoAbrir = useRef<object | null>(null);
  /** Muda a cada troca de tela: a resposta de um salvamento pedido em outra só atualiza o que está salvo (D260). */
  const sessao = useRef({});
  /** Salvamentos da edição e de "Meu ciclo": um por vez, e no máximo um à espera por aba (D262). */
  const filaEdicao = useRef<Fila | null>(null);
  const salvarSecaoRef = useRef<(aba: Aba) => Promise<void>>(async () => {});
  if (!filaEdicao.current) {
    filaEdicao.current = new Fila(
      (aba) => salvarSecaoRef.current(aba),
      () => setFalhaSalvar(filaEdicao.current!.falhas.size > 0),
    );
  }
  const setVista = useCallback((v: Vista) => {
    if (!mesmaTela(vistaRef.current, v)) pedidoAbrir.current = null;
    if (vistaRef.current.t !== v.t) {
      sessao.current = {};
      filaEdicao.current!.tirarPendentes();
      filaEdicao.current!.falhas.clear();
    }
    vistaRef.current = v;
    setVistaNaTela(v);
  }, []);
  /** Salvamentos e conclusão à espera de resposta. Podem se sobrepor. */
  const emVoo = useRef(new Set<Promise<void>>());
  const acompanhar = (fn: () => Promise<void>) => (): Promise<void> => {
    const p = fn().finally(() => emVoo.current.delete(p));
    emVoo.current.add(p);
    return p;
  };
  /** Faz já ou, com algo sem resposta, depois dela, se até lá o usuário não sair da tela nem pedir outra coisa. */
  const semNadaEmVoo = (fn: () => void) => {
    pedidoAbrir.current = null;
    if (!emVoo.current.size) return fn();
    const pedido = {};
    pedidoAbrir.current = pedido;
    void (async () => {
      while (emVoo.current.size) await Promise.allSettled(emVoo.current);
      if (pedidoAbrir.current !== pedido) return;
      pedidoAbrir.current = null;
      fn();
    })();
  };
  const [dados, setDados] = useState<Dados>(VAZIO);
  const dadosRef = useRef<Dados>(VAZIO);
  const [salvo, setSalvoNaTela] = useState<Dados>(VAZIO);
  /** O mesmo, já na hora da resposta: "Editar cadastro" à espera lê antes de a tela redesenhar. */
  const salvoRef = useRef<Dados>(VAZIO);
  const setSalvo = useCallback((d: Dados) => {
    salvoRef.current = d;
    setSalvoNaTela(d);
  }, []);
  const [sel, setSel] = useState<string | null>(null);
  const { tocados, tocar, aposClique, concluir: concluirEspera, limpar: limparTocados } = useTocados();
  const [lista, setLista] = useState<Lista | null>(null);
  const [desfazer, setDesfazer] = useState<Desfazer | null>(null);
  /** O que foi no salvamento sem resposta: a tela que voltou ao salvo de antes também difere do que vai ficar gravado. */
  const envio = useRef<{ aba: Aba; assinatura: string } | null>(null);
  /** Por aba, a barra "Desfazer" que estava na tela no clique em salvar. */
  const barraNoClique = useRef(new Map<Aba, string | undefined>());
  /** A importação está aberta, no lugar do passo ou das abas. Não é uma vista: a gravação e os avisos seguem o modo de baixo. */
  const [importando, setImportando] = useState(false);
  /** O texto do campo da importação: fica depois de cancelar, enquanto a página estiver aberta. */
  const [textoImportar, setTextoImportar] = useState('');
  const [form, setFormState] = useState<FormFaixa>(formVazio());
  const formRef = useRef<FormFaixa>(form);
  const [falhaSalvar, setFalhaSalvar] = useState(false);
  /** O servidor recusou um rascunho porque o cadastro já foi concluído. A referência é para quem espera a fila. */
  const [jaConcluido, setJaConcluido] = useState(false);
  const jaConcluidoRef = useRef(false);
  const [msg, setMsg] = useState('');
  const [ciclo, setCiclo] = useState<EstadoCiclo>({ t: 'abrindo' });
  const [sairAberto, setSairAberto] = useState(false);
  const [, setTique] = useState(0);
  const foco = useRef<string | null>(null);
  const modo = useRef<Vista['t']>('abrindo');
  modo.current = vista.t;
  /** O que foi gravado por último no primeiro acesso (evita regravar a mesma coisa). */
  const ultimo = useRef<Partial<Record<Aba, string>>>({});
  /** O que "Tentar de novo" refaz além das seções que falharam (a conclusão). */
  const refazerConcluir = useRef(false);
  const hoje = hojeLocal();
  /** Dia em que "Meu ciclo" foi buscado. */
  const diaDoCiclo = useRef(hoje);

  // "Meu ciclo" aberto quando o dia vira: busca de novo. A tela inicial cuida da dela.
  useRelogio(() => {
    if (vista.t === 'ciclo' && ciclo.t === 'pronto' && diaDoCiclo.current !== hojeLocal()) abrirCiclo();
  });

  const editar = useCallback((fn: (d: Dados) => void) => {
    const n = copia(dadosRef.current);
    fn(n);
    dadosRef.current = n;
    setDados(n);
    setMsg('');
    // Desfazer a importação devolve o edital inteiro: na primeira mudança ele já apagaria o que veio depois.
    setDesfazer((u) => (u?.tipo === 'importacao' && conteudo(n.edital) !== u.importado ? null : u));
  }, []);

  const setForm = useCallback((fn: (f: FormFaixa) => FormFaixa) => {
    formRef.current = fn(formRef.current);
    setFormState(formRef.current);
  }, []);

  const focar = useCallback((id: string) => {
    foco.current = id;
    setTique((n) => n + 1);
  }, []);

  // Foco logo depois de desenhar (antes da próxima tecla): o edital é digitado em sequência.
  useLayoutEffect(() => {
    const id = foco.current;
    if (!id) return;
    foco.current = null;
    const el = document.getElementById(id);
    if (!el) return;
    el.focus();
    if (el instanceof HTMLInputElement && el.type === 'text') el.select();
    if (id === 'faltas') el.scrollIntoView({ block: 'start' });
  });

  // Gravação do primeiro acesso: seção inteira, com os últimos valores válidos.
  const fila = useRef<Fila | null>(null);
  if (!fila.current) {
    /** O cadastro gravado, ou erro se foi recusado. Recusa que chega já fora do primeiro acesso não avisa. */
    const aceito = (r: Resposta): Cadastro => {
      if (r.ok) return r.cadastro;
      if (r.erros.includes(JA_CONCLUIDO) && modo.current === 'onboarding') {
        jaConcluidoRef.current = true;
        setJaConcluido(true);
      }
      throw new Error(r.erros.join(' '));
    };
    fila.current = new Fila(
      async (aba) => {
        const d = dadosRef.current;
        if (aba === 'edital') {
          const { edital, chaves } = editalParaEnvio(d.edital, 'rascunho');
          if (ultimo.current.edital === JSON.stringify(edital)) return;
          const c = aceito(await api.edital(edital, 'rascunho'));
          ultimo.current.edital = JSON.stringify(c.edital);
          const mapa = mapaIds(chaves, c.edital);
          const n = copia(dadosRef.current);
          aplicarIds(n.edital, mapa);
          dadosRef.current = n;
          setDados(n);
          setDesfazer((u) => u && barraComIds(u, mapa));
        } else if (aba === 'prova') {
          if (ultimo.current.prova === JSON.stringify(d.provaValida)) return;
          const c = aceito(await api.prova(d.provaValida, 'rascunho'));
          ultimo.current.prova = JSON.stringify(c.prova);
        } else {
          const envio = semanaParaEnvio(d, 'rascunho');
          if (ultimo.current.semana === JSON.stringify(envio)) return;
          aceito(await api.semana(envio, 'rascunho'));
          ultimo.current.semana = JSON.stringify(envio);
        }
      },
      () => {
        if (modo.current === 'onboarding') setFalhaSalvar(fila.current!.falhas.size > 0);
      },
    );
  }

  const gravar = useCallback((aba: Aba) => {
    if (modo.current === 'onboarding') fila.current!.pedir(aba);
  }, []);

  // Fechar a página: manda já o que ainda estava na fila.
  useEffect(() => {
    const ao = () => fila.current!.descarregar();
    window.addEventListener('pagehide', ao);
    return () => window.removeEventListener('pagehide', ao);
  }, []);

  const abrir = useCallback(async () => {
    setVista({ t: 'abrindo' });
    try {
      const c = await api.ler();
      const d = deCadastro(c);
      dadosRef.current = d;
      setDados(d);
      setSalvo(d);
      ultimo.current = {
        edital: JSON.stringify(c.edital),
        prova: JSON.stringify(c.prova),
        semana: JSON.stringify(semanaParaEnvio(d, 'rascunho')),
      };
      setSel(d.edital[0]?.chave ?? null);
      setVista(c.concluido ? { t: 'inicio' } : { t: 'onboarding', passo: 0 });
    } catch {
      setVista({ t: 'falha' });
    }
  }, []);

  useEffect(() => {
    void abrir();
  }, [abrir]);

  const limparAvisos = () => {
    setLista(null);
    filaEdicao.current!.falhas.clear();
    setDesfazer(null);
    setMsg('');
    setFalhaSalvar(false);
    jaConcluidoRef.current = false;
    setJaConcluido(false);
  };

  /** Saída da tela antiga do primeiro acesso: descarta o digitado e abre o que está gravado. */
  const irAoInicio = () => {
    limparAvisos();
    limparTocados();
    setForm(() => formVazio());
    void abrir();
  };

  /** Tira só os avisos da aba: a lista e a falha de outra continuam à vista (D263). */
  const limparAvisosDa = (aba: Aba) => {
    setLista((l) => (l?.aba === aba ? null : l));
    filaEdicao.current!.falhas.delete(aba);
    setFalhaSalvar(filaEdicao.current!.falhas.size > 0);
  };

  /** Troca de passo (primeiro acesso) ou de aba (edição). `comLista`: a lista de faltas, que levou à aba, continua à vista. */
  const ir = (i: number, comLista = false) => {
    concluirEspera();
    setDesfazer(null);
    setForm(() => formVazio());
    if (vista.t === 'edicao') {
      if (!comLista) setLista(null);
      setMsg('');
      filaEdicao.current!.falhas.clear();
      setFalhaSalvar(false);
      setVista({ t: 'edicao', aba: i });
    } else if (vista.t === 'onboarding') {
      setVista({ t: 'onboarding', passo: i });
    }
  };

  const irFalta = (alvo: Alvo) => {
    // A posição é a da lista na tela: a matéria é achada antes de sair o item vazio que espera o clique.
    const materia = alvo.aba === 'edital' && alvo.campo !== 'materia' ? dadosRef.current.edital[alvo.materia]?.chave : undefined;
    concluirEspera();
    // Na edição, uma falta da aba já aberta só leva ao campo: a lista e os erros continuam à vista.
    // "Meu ciclo" só tem os campos que está pedindo, então também não sai do lugar.
    const mesmaAba = vista.t === 'ciclo' || (vista.t === 'edicao' && vista.aba === ABAS.indexOf(alvo.aba));
    if (!mesmaAba) ir(ABAS.indexOf(alvo.aba), true);
    if (alvo.aba === 'edital') {
      const m = dadosRef.current.edital.find((x) => x.chave === materia);
      if (!m) return focar('add-materia');
      setSel(m.chave);
      focar(alvo.campo === 'peso' ? `peso-${m.chave}` : 'add-assunto');
    } else if (alvo.aba === 'prova') {
      focar('data');
    } else if ('campo' in alvo) {
      focar(`limite-${alvo.dia}`);
    } else {
      setForm(() => ({ ...formVazio('sono'), dias: alvo.dias }));
      focar('f-inicio');
    }
  };

  // Edital: excluir sem confirmação, com Desfazer.
  const excluir = (chave: string) => {
    concluirEspera();
    const r = guardarItem(dadosRef.current.edital, chave);
    if (!r) return focar('add-materia'); // era o item vazio que esperava o clique para sair
    editar((d) => tirarItem(d.edital, chave));
    gravar('edital');
    if (r.excluido) setDesfazer({ ...r.excluido, barra: novaChave() });
    focar(r.excluido ? 'desfazer' : 'add-materia');
  };

  const acionarDesfazer = () => {
    if (!desfazer) return;
    const u = desfazer;
    // O item de cima, vazio e sem nome, pode estar esperando o clique para sair: aí ele recebe o filho de volta e fica.
    if (u.tipo === 'importacao' || !voltaParaVazio(dadosRef.current.edital, u)) concluirEspera();
    setDesfazer(null);
    let devolveu = true;
    editar((d) => {
      if (u.tipo === 'importacao') d.edital = copia(u.antes);
      else devolveu = devolverItem(d.edital, u);
    });
    concluirEspera();
    if (!devolveu) return;
    gravar('edital');
    focar('add-materia');
  };

  // Importação: o edital só muda, e só é gravado, em "Usar este edital".
  // A importação congela a tela e o salvo: aberta antes da resposta, compararia com um salvo velho (D260).
  const abrirImportacao = () =>
    semNadaEmVoo(() => {
      concluirEspera();
      setImportando(true);
      focar('imp-texto');
    });
  const cancelarImportacao = () => {
    setImportando(false);
    focar('colar-edital');
  };
  const usarImportado = (lista: MateriaT[]) => {
    const antes = dadosRef.current.edital;
    // No primeiro acesso, a gravação pedida antes de abrir pode ter respondido depois: os ids estão só no edital da tela.
    const edital = copia(lista);
    aplicarIds(edital, idsPorChave(antes));
    editar((d) => {
      d.edital = edital;
    });
    const msg = `Edital importado: ${textoContagem(edital)}.`;
    setDesfazer({ tipo: 'importacao', msg, antes, importado: conteudo(edital), barra: novaChave() });
    setImportando(false);
    setTextoImportar('');
    const falta = semPeso(edital)[0];
    setSel((falta ?? edital[0]).chave);
    focar(falta ? `peso-${falta.chave}` : vista.t === 'edicao' ? 'salvar-aba' : 'continuar');
    gravar('edital');
  };

  // Semana: adicionar ou alterar faixa (nada é gravado se houver conflito).
  const adicionarFaixa = (): boolean => {
    const f = formRef.current;
    const erros: string[] = [];
    if (!f.dias.length) erros.push('Escolha pelo menos um dia.');
    const ini = minutos(f.inicio);
    const fim = minutos(f.fim);
    if (ini === null || fim === null) erros.push('Informe o início e o fim da faixa.');
    else if (ini === fim) erros.push(INICIO_IGUAL_FIM);
    if (erros.length || ini === null || fim === null) {
      setForm((x) => ({ ...x, erros, ruins: [], fantasmas: [] }));
      return false;
    }
    const novas: FaixaT[] = ordenarDias(f.dias).map((dia, i) => ({
      chave: i === 0 && f.editando ? f.editando : novaChave(),
      tipo: f.tipo,
      dia,
      inicio: ini,
      fim,
    }));
    const existentes = dadosRef.current.semana.filter((x) => x.chave !== f.editando);
    const cs = conflitos(novas, existentes);
    if (cs.length) {
      const chavesExistentes = new Set(existentes.map((x) => x.chave));
      setForm((x) => ({
        ...x,
        erros: [...cs.map(textoConflito), novas.length > 1 ? NAO_SALVOU_VARIOS : NAO_SALVOU_UM],
        ruins: [...new Set(cs.map((c) => c.existente.chave).filter((k) => chavesExistentes.has(k)))],
        fantasmas: [...new Set(cs.map((c) => c.nova))],
      }));
      return false;
    }
    editar((d) => {
      d.semana = [...existentes, ...novas];
    });
    setForm(() => formVazio(f.tipo));
    gravar('semana');
    focar('f-inicio');
    return true;
  };

  const excluirFaixa = () => {
    const k = formRef.current.editando;
    editar((d) => {
      d.semana = d.semana.filter((x) => x.chave !== k);
    });
    setForm(() => formVazio());
    gravar('semana');
    focar('f-inicio');
  };

  const selecionarFaixa = (chave: string) => {
    const b = dadosRef.current.semana.find((x) => x.chave === chave);
    if (!b) return;
    const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    setForm(() => ({ ...formVazio(b.tipo), editando: b.chave, dias: [b.dia], inicio: hm(b.inicio), fim: hm(b.fim) }));
    focar('f-inicio');
  };

  // Conclusão do primeiro acesso.
  const concluirCadastro = acompanhar(async () => {
    refazerConcluir.current = false;
    /** O cadastro já foi concluído: leva o foco ao aviso. */
    const avisou = () => {
      if (jaConcluidoRef.current) focar('ja-concluido');
      return jaConcluidoRef.current;
    };
    const saiu = () => modo.current !== 'onboarding';
    if (avisou()) return;
    if (temHorario(formRef.current) && !adicionarFaixa()) return;
    const f = faltas(regra(dadosRef.current), hoje);
    if (f.length) {
      setLista({ aba: 'todas', erros: [] });
      focar('faltas');
      return;
    }
    setLista((l) => l && { ...l, erros: [] });
    const q = fila.current!;
    await q.ocioso();
    if (saiu() || avisou()) return;
    if (q.falhas.size) {
      refazerConcluir.current = true;
      setFalhaSalvar(true);
      return;
    }
    try {
      const r = await api.concluir();
      if (saiu() || avisou()) return;
      if (!r.ok) {
        setLista({ aba: 'todas', erros: r.erros });
        focar('faltas');
        return;
      }
      // O que mudou durante o pedido é recusado: sair do campo o envia, e a tela só muda depois da resposta.
      const campo = document.activeElement instanceof HTMLInputElement ? document.activeElement : null;
      campo?.blur();
      await q.ocioso();
      if (saiu() || avisou()) return;
      if (q.falhas.size) {
        refazerConcluir.current = true;
        setFalhaSalvar(true);
        if (document.activeElement === document.body) campo?.focus();
        return;
      }
      const d = deCadastro(r.cadastro);
      dadosRef.current = d;
      setDados(d);
      setSalvo(d);
      limparAvisos();
      limparTocados();
      setForm(() => formVazio());
      setVista({ t: 'inicio' });
    } catch {
      if (saiu() || avisou()) return;
      refazerConcluir.current = true;
      setFalhaSalvar(true);
    }
  });

  const buscarCiclo = async () => {
    diaDoCiclo.current = hojeLocal();
    try {
      setCiclo({ t: 'pronto', ciclo: await api.ciclo() });
    } catch {
      setCiclo({ t: 'falha' });
    }
  };
  const mostrarCiclo = () => {
    limparAvisos();
    limparTocados();
    setForm(() => formVazio());
    setCiclo({ t: 'abrindo' });
    setVista({ t: 'ciclo' });
  };
  /** Abre "Meu ciclo" com o que está gravado: à espera de um salvamento, só busca o ciclo depois da resposta (D264). */
  const abrirCiclo = () => {
    mostrarCiclo();
    semNadaEmVoo(() => void buscarCiclo());
  };

  /** O que "Meu ciclo" está pedindo: os limites que faltavam (vão com a semana já salva) ou a nova data da prova. */
  const abaDoCiclo: Aba = ciclo.t === 'pronto' && !ciclo.ciclo.faltamLimites ? 'prova' : 'semana';

  /** O usuário está vendo os campos desta aba. "Meu ciclo" só salva a que ele pede. */
  const estaAberta = (aba: Aba) => {
    const v = vistaRef.current;
    return v.t === 'ciclo' || (v.t === 'edicao' && ABAS[v.aba] === aba);
  };

  /** Recusa: a lista é a da aba recusada, e o foco só vai a ela se a aba está aberta (D263). */
  const recusar = (aba: Aba, erros: string[]) => {
    setLista({ aba, erros });
    if (!estaAberta(aba)) return;
    setMsg('');
    focar('faltas');
  };

  /** Chegou a vez da aba na fila: salva como ela está na tela. Falha de rede é lançada, para a fila guardar a aba. */
  const salvarSecao = async (aba: Aba) => {
    const s = sessao.current;
    const barra = barraNoClique.current.get(aba);
    const enviado = dadosRef.current;
    if (faltas(regra(enviado), hojeLocal(), aba).length) return recusar(aba, []);
    setLista((l) => (l?.aba === aba ? { aba, erros: [] } : l));
    const { edital, chaves } = editalParaEnvio(enviado.edital, 'aba');
    let r: Resposta;
    envio.current = { aba, assinatura: assinatura(enviado, aba) };
    try {
      r =
        aba === 'edital'
          ? await api.edital(edital, 'aba')
          : aba === 'prova'
            ? await api.prova(enviado.prova || null, 'aba')
            : await api.semana(semanaParaEnvio(enviado, 'aba'), 'aba');
    } catch (e) {
      if (sessao.current !== s) return;
      if (estaAberta(aba)) setMsg('');
      throw e;
    } finally {
      envio.current = null;
      setTique((n) => n + 1);
    }
    const saiu = sessao.current !== s;
    if (!r.ok) {
      if (!saiu) recusar(aba, r.erros);
      return;
    }

    const f = aplicarResposta(dadosRef.current, enviado, chaves, r.cadastro, aba);
    const novoSalvo = copia(salvoRef.current);
    trocarSecao(novoSalvo, f.salvo, aba);
    setSalvo(novoSalvo);
    // Quem já saiu deixou para trás o que mudou: a seção fica com o que foi salvo.
    if (saiu) trocarSecao(f.tela, f.salvo, aba);
    dadosRef.current = f.tela;
    setDados(f.tela);
    if (aba === 'edital') void lembrete.conferirEdital();
    if (saiu) return;

    if (vistaRef.current.t === 'ciclo' && !f.mudou) {
      // Outro salvamento à espera levaria o mesmo. Aqui não se espera a fila: este ainda está nela.
      filaEdicao.current!.tirarPendentes();
      mostrarCiclo();
      void buscarCiclo();
      return;
    }
    limparAvisosDa(aba);
    setDesfazer((u) => (u && u.barra !== barra ? barraComIds(u, f.ids) : null));
    if (estaAberta(aba)) setMsg(f.mudou ? 'Alterações salvas. O que você mudou depois ainda não foi salvo.' : 'Alterações salvas.');
  };
  salvarSecaoRef.current = salvarSecao;

  /** O clique em salvar: arruma a tela e põe a aba na fila. */
  const pedirSalvar = (aba: Aba) => {
    concluirEspera();
    setMsg('');
    if (aba === 'semana' && temHorario(formRef.current) && !adicionarFaixa()) return;
    barraNoClique.current.set(aba, desfazer?.barra);
    filaEdicao.current!.pedir(aba);
    void acompanhar(() => filaEdicao.current!.ocioso())();
  };

  // Edição: salvar só a aba aberta; em "Meu ciclo", o que ele está pedindo.
  const salvarAba = () => {
    if (vista.t === 'ciclo') pedirSalvar(abaDoCiclo);
    else if (vista.t === 'edicao') pedirSalvar(ABAS[vista.aba]);
  };

  /** A aba tem algo que não está salvo nem, com um salvamento sem resposta, no que foi enviado. Lê sempre o mais novo. */
  const pendente = (i: number): boolean => {
    const agora = assinatura(dadosRef.current, ABAS[i]);
    if (envio.current?.aba === ABAS[i] && agora !== envio.current.assinatura) return true;
    return agora !== assinatura(salvoRef.current, ABAS[i]);
  };

  const voltarAoInicio = () => {
    pedidoAbrir.current = null;
    concluirEspera();
    if (ABAS.some((_, j) => pendente(j))) setSairAberto(true);
    else sairEdicao();
  };

  const descartar = () => {
    if (vista.t !== 'edicao') return;
    const aba = ABAS[vista.aba];
    concluirEspera();
    filaEdicao.current!.cancelar(aba);
    editar((x) => trocarSecao(x, salvoRef.current, aba));
    limparAvisosDa(aba);
    setDesfazer(null);
    limparTocados();
    setForm(() => formVazio());
  };

  // Aberta antes da resposta, a edição partiria de um cadastro velho, e salvar de novo desfaria o que acabou de ser gravado.
  const entrarEdicao = () =>
    semNadaEmVoo(() => {
      const d = copia(salvoRef.current);
      dadosRef.current = d;
      setDados(d);
      setSel(d.edital[0]?.chave ?? null);
      limparTocados();
      limparAvisos();
      setImportando(false);
      setForm(() => formVazio());
      setVista({ t: 'edicao', aba: 0 });
    });

  const sairEdicao = () => {
    setSairAberto(false);
    const d = copia(salvoRef.current);
    dadosRef.current = d;
    setDados(d);
    limparAvisos();
    setVista({ t: 'inicio' });
  };

  const sairCiclo = () => {
    limparAvisos();
    setVista({ t: 'inicio' });
  };

  // Clique na notificação: tela inicial, se nada digitado se perder com isso.
  const lembrete = useLembrete(() => {
    if (vista.t === 'edicao') {
      if (importando && textoImportar.trim()) return;
      const { inicio, fim } = formRef.current;
      if (!inicio && !fim && !ABAS.some((_, j) => pendente(j))) sairEdicao();
    } else if (vista.t === 'ciclo') {
      const pede = ciclo.t === 'pronto' && (ciclo.ciclo.faltamLimites || ciclo.ciclo.provaPassada);
      if (!pede || !pendente(ABAS.indexOf(abaDoCiclo))) sairCiclo();
    } else if (vista.t === 'entregas' || vista.t === 'caderno') setVista({ t: 'inicio' });
  });

  const tentarDeNovo = () => {
    if (vista.t !== 'onboarding') {
      // Todas as abas da falha à vista, e não a que está aberta (D263).
      const abas = [...filaEdicao.current!.falhas];
      filaEdicao.current!.falhas.clear();
      setFalhaSalvar(false);
      abas.forEach(pedirSalvar);
      return;
    }
    setFalhaSalvar(false);
    fila.current!.refazer();
    if (refazerConcluir.current) void concluirCadastro();
  };

  // Vistas ----------------------------------------------------------------

  if (vista.t === 'abrindo') {
    return (
      <main className="wrap">
        <p className="muted" role="status">
          Abrindo seu cadastro…
        </p>
      </main>
    );
  }
  if (vista.t === 'falha') {
    return (
      <main className="wrap">
        <h1>Não consegui abrir seu cadastro</h1>
        <p>Seus dados continuam guardados neste computador. Confira se o app ainda está rodando e tente de novo.</p>
        <button type="button" className="btn pri" onClick={() => void abrir()}>
          Tentar de novo
        </button>
      </main>
    );
  }
  if (vista.t === 'inicio') {
    return (
      <Inicio
        lembrete={lembrete}
        aoEditar={entrarEdicao}
        aoCiclo={abrirCiclo}
        aoEntregas={() => setVista({ t: 'entregas' })}
        aoCaderno={() => setVista({ t: 'caderno' })}
      />
    );
  }
  if (vista.t === 'entregas') return <Entregas aoVoltar={() => setVista({ t: 'inicio' })} />;
  if (vista.t === 'caderno') return <Caderno aoVoltar={() => setVista({ t: 'inicio' })} />;

  const edicao = vista.t === 'edicao';
  const i = vista.t === 'edicao' ? vista.aba : vista.t === 'onboarding' ? vista.passo : ABAS.indexOf(abaDoCiclo);
  const ctx: Ctx = {
    modo: vista.t === 'onboarding' ? 'onboarding' : 'edicao',
    dados,
    hoje,
    editar,
    gravar,
    focar,
    mostrarErros: !!lista && (lista.aba === 'todas' || lista.aba === ABAS[i]),
    tocados,
    tocar,
    aposClique,
  };

  const itens: ItemFalta[] = [];
  if (lista) {
    const vistos = new Set<string>();
    for (const f of faltas(regra(dados), hoje, lista.aba === 'todas' ? undefined : lista.aba)) {
      vistos.add(f.texto);
      itens.push(f);
    }
    for (const t of lista.erros) if (!vistos.has(t)) itens.push({ texto: t });
  }

  const avisos = (
    <>
      {jaConcluido && (
        <div className="gaps" id="ja-concluido" role="alert" tabIndex={-1}>
          <h2>{JA_CONCLUIDO}</h2>
          <p style={{ margin: '6px 0 0' }}>
            O que você acabou de mudar aqui não foi salvo. Para mudar o cadastro, vá para a tela inicial e use “Editar cadastro”.
          </p>
          <button type="button" className="link" onClick={irAoInicio}>
            Ir para a tela inicial
          </button>
        </div>
      )}
      {falhaSalvar && !jaConcluido && (
        <div className="gaps" role="alert">
          <h2>Não consegui salvar.</h2>
          <p style={{ margin: '6px 0 0' }}>
            O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo.
          </p>
          <button type="button" className="link" onClick={tentarDeNovo}>
            Tentar de novo
          </button>
        </div>
      )}
      {itens.length > 0 && !jaConcluido && (
        <Faltas titulo={vista.t === 'onboarding' ? 'Falta isto para concluir' : 'Corrija antes de salvar'} itens={itens} aoIr={irFalta} />
      )}
      {desfazer && <BarraDesfazer msg={desfazer.msg} aoDesfazer={acionarDesfazer} />}
    </>
  );

  if (vista.t === 'ciclo') {
    return (
      <MeuCiclo
        estado={ciclo}
        hoje={hoje}
        msg={msg}
        aoVoltar={sairCiclo}
        aoTentar={abrirCiclo}
        aoSalvar={salvarAba}
        limites={
          <>
            {avisos}
            <Limites ctx={ctx} />
          </>
        }
        data={
          <>
            {avisos}
            <Data ctx={ctx} />
          </>
        }
      />
    );
  }

  // Os avisos da tela do edital esperam a volta: a importação mostra só ela.
  if (importando) {
    return (
      <Importar
        modo={ctx.modo}
        hoje={hoje}
        emTela={dados.edital}
        salvo={ctx.modo === 'edicao' ? salvo.edital : []}
        texto={textoImportar}
        setTexto={setTextoImportar}
        focar={focar}
        aoCancelar={cancelarImportacao}
        aoUsar={usarImportado}
      />
    );
  }

  const corpo =
    i === 0 ? (
      <Edital ctx={ctx} sel={sel} setSel={setSel} excluir={excluir} aoColar={abrirImportacao} />
    ) : i === 1 ? (
      <Data ctx={ctx} />
    ) : (
      <Semana
        ctx={ctx}
        form={form}
        setForm={setForm}
        adicionar={() => void adicionarFaixa()}
        excluirFaixa={excluirFaixa}
        selecionar={selecionarFaixa}
      />
    );

  if (edicao) {
    return (
      <SeuCadastro
        aba={i}
        pendentes={ABAS.map((_, j) => pendente(j))}
        msg={msg}
        aoAba={ir}
        aoVoltar={voltarAoInicio}
        aoSalvar={salvarAba}
        aoDescartar={descartar}
        sairAberto={sairAberto}
        aoFicar={() => setSairAberto(false)}
        aoSair={sairEdicao}
      >
        {avisos}
        {corpo}
      </SeuCadastro>
    );
  }

  return (
    <main className="wrap">
      <nav aria-label="Passos do cadastro">
        <ol className="steps">
          {NOMES_ABA.map((n, j) => {
            const ok = faltas(regra(dados), hoje, ABAS[j]).length === 0;
            return (
              <li key={n}>
                <button
                  type="button"
                  className={ok ? 'ok' : ''}
                  aria-current={i === j ? 'step' : undefined}
                  onClick={() => ir(j)}
                >
                  <span className="bub" aria-hidden="true">
                    {j + 1}
                  </span>
                  {n}
                  <span className="sr">{ok ? ' (completo)' : ' (falta algo)'}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {avisos}
      {corpo}
      <div className="foot">
        {i > 0 && (
          <button type="button" className="btn" onClick={() => ir(i - 1)}>
            Voltar
          </button>
        )}
        <span className="muted small">Tudo o que é válido fica salvo enquanto você preenche.</span>
        <span className="sp" />
        {i < 2 ? (
          <button type="button" className="btn pri" id="continuar" onClick={() => ir(i + 1)}>
            Continuar para {NOMES_ABA[i + 1].toLowerCase()}
          </button>
        ) : (
          <button type="button" className="btn pri" onClick={() => void concluirCadastro()}>
            Concluir cadastro
          </button>
        )}
      </div>
    </main>
  );
}
