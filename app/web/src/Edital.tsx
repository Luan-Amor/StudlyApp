import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { participacoes, pesoErro, pesoNumero, plural } from '../../shared/cadastro.ts';
import { novaChave, type MateriaT } from './api.ts';
import { achar, contarTopicos, type Achado, type Ctx } from './ctx.ts';
import { estaVazio, tirarVazio } from './itens.ts';

interface NomeProps {
  id: string;
  nome: string;
  placeholder: string;
  rotulo: string;
  /** Nome não vazio digitado (o model só guarda nome não vazio). */
  aoMudar(nome: string): void;
  /** Enter: `vazio` = o item não tem nome nenhum (nem salvo). */
  aoEnter(vazio: boolean): void;
  aoFocar?(): void;
}

/** Nome editável no lugar. Apagar o nome inteiro devolve o nome anterior. */
function Nome({ id, nome, placeholder, rotulo, aoMudar, aoEnter, aoFocar }: NomeProps) {
  const [texto, setTexto] = useState(nome);
  const focado = useRef(false);
  useEffect(() => {
    if (!focado.current) setTexto(nome);
  }, [nome]);
  return (
    <input
      id={id}
      className="quiet"
      type="text"
      value={texto}
      placeholder={placeholder}
      aria-label={rotulo}
      onFocus={() => {
        focado.current = true;
        aoFocar?.();
      }}
      onChange={(e) => {
        setTexto(e.target.value);
        if (e.target.value.trim()) aoMudar(e.target.value);
      }}
      onBlur={() => {
        focado.current = false;
        if (!texto.trim()) setTexto(nome);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (!texto.trim() && nome.trim()) setTexto(nome);
        aoEnter(!texto.trim() && !nome.trim());
      }}
    />
  );
}

/**
 * A linha do item em que o elemento está: a da matéria tem nome, peso, Base e "×"; a do tópico, nome e "×"; a do assunto,
 * também "Adicionar tópico", que fica fora dela na tela (D233).
 */
const linhaDe = (e: EventTarget | null): string | null => (e instanceof Element && e.closest('[data-linha]')?.getAttribute('data-linha')) || null;

const itemDe = (r: Achado) => (r.tipo === 'm' ? r.m : r.tipo === 'a' ? r.a : r.t);

interface Props {
  ctx: Ctx;
  sel: string | null;
  setSel(chave: string): void;
  excluir(chave: string): void;
  /** Abre a importação. O botão só aparece com o edital vazio. */
  aoColar?(): void;
  /** Na conferência da importação, o título e a abertura são os dela. */
  semAbertura?: boolean;
}

export function Edital({ ctx, sel, setSel, excluir, aoColar, semAbertura }: Props) {
  const { dados, editar, gravar, focar } = ctx;
  const edital = dados.edital;
  const m: MateriaT | undefined = edital.find((x) => x.chave === sel) ?? edital[0];
  const part = participacoes(edital.map((x) => x.pesoTexto));

  const mudarNome = (chave: string, nome: string) =>
    editar((d) => {
      const r = achar(d.edital, chave);
      if (r) itemDe(r).nome = nome;
    });

  /**
   * Ao sair de um campo ou botão de uma linha. Com nome ou conteúdo, sair do nome grava. O item novo ainda vazio é
   * descartado se o foco saiu da linha, depois do clique (D224 e D233).
   */
  const aoSairDoCampo = (e: FocusEvent) => {
    const chave = linhaDe(e.target);
    if (!chave) return;
    if (!estaVazio(edital, chave)) {
      if (e.target.id === `n-${chave}`) gravar('edital');
      return;
    }
    // Ao trocar de janela não há destino, e o campo continua a ser o ativo. Com Tab, só `relatedTarget` já diz o destino.
    const destino = e.relatedTarget ?? document.activeElement;
    let saindo = true;
    ctx.aposClique(() => {
      const foco = saindo ? destino : document.activeElement;
      if (saindo && linhaDe(foco) === chave) return;
      // Enquanto esperava, o item pode ter ganhado nome ou conteúdo, saído da lista ou voltado a ter o foco.
      let preencheu = false;
      editar((d) => {
        const tirou = tirarVazio(d.edital, chave, (k) => linhaDe(foco) === k);
        preencheu = !tirou && !estaVazio(d.edital, chave);
      });
      if (preencheu) gravar('edital');
    });
    saindo = false;
  };

  const remover = (chave: string) => editar((d) => void tirarVazio(d.edital, chave));

  const novaMateria = () => {
    const k = novaChave();
    editar((d) => {
      d.edital.push({ chave: k, nome: '', pesoTexto: '', peso: null, faixaBase: false, assuntos: [] });
    });
    setSel(k);
    focar(`n-${k}`);
  };

  const novoAssunto = (materia: string, depoisDe?: string) => {
    const k = novaChave();
    editar((d) => {
      const r = achar(d.edital, materia);
      if (r?.tipo !== 'm') return;
      const i = depoisDe ? r.m.assuntos.findIndex((a) => a.chave === depoisDe) + 1 : r.m.assuntos.length;
      r.m.assuntos.splice(i || r.m.assuntos.length, 0, { chave: k, nome: '', topicos: [] });
    });
    focar(`n-${k}`);
  };

  const novoTopico = (assunto: string, depoisDe?: string) => {
    const k = novaChave();
    editar((d) => {
      const r = achar(d.edital, assunto);
      if (r?.tipo !== 'a') return;
      const i = depoisDe ? r.a.topicos.findIndex((t) => t.chave === depoisDe) + 1 : r.a.topicos.length;
      r.a.topicos.splice(i || r.a.topicos.length, 0, { chave: k, nome: '' });
    });
    focar(`n-${k}`);
  };

  return (
    <>
      {!semAbertura && (
        <>
          {ctx.modo === 'onboarding' && <h1>O que cai na sua prova?</h1>}
          <p className="muted">
            Copie as matérias do edital, com o peso de cada uma. Se o edital novo ainda não saiu, use o anterior e corrija depois.
          </p>
        </>
      )}
      {aoColar && !edital.length && (
        <div className="colar">
          <button type="button" className="btn" id="colar-edital" onClick={aoColar}>
            Colar o texto do edital
          </button>
          <span className="muted small">
            O app lê o conteúdo programático e monta as matérias, os assuntos e os tópicos para você conferir.
          </span>
        </div>
      )}
      <div className="edital" onBlur={aoSairDoCampo}>
        <section className="panel" aria-label="Matérias">
          <div className="mrow mhead" aria-hidden="true">
            <span style={{ paddingLeft: 10 }}>Matéria</span>
            <span style={{ textAlign: 'right' }}>Peso</span>
            <span />
            <span style={{ textAlign: 'center' }}>Base</span>
            <span />
          </div>
          {edital.map((x, i) => {
            const erro = pesoErro(x.pesoTexto);
            const mostra = !!erro && (ctx.tocados.has(`peso-${x.chave}`) || ctx.mostrarErros);
            const nome = x.nome.trim() || 'nova matéria';
            return (
              <div key={x.chave} data-linha={x.chave} className={`mrow ${x.chave === m?.chave ? 'sel' : ''}`}>
                <Nome
                  id={`n-${x.chave}`}
                  nome={x.nome}
                  placeholder="Nome da matéria"
                  rotulo="Nome da matéria"
                  aoFocar={() => setSel(x.chave)}
                  aoMudar={(v) => mudarNome(x.chave, v)}
                  aoEnter={() => focar(`peso-${x.chave}`)}
                />
                <input
                  className="p"
                  type="text"
                  inputMode="decimal"
                  id={`peso-${x.chave}`}
                  value={x.pesoTexto}
                  aria-label={`Peso de ${nome}`}
                  aria-invalid={mostra}
                  aria-describedby={`e-${x.chave}`}
                  onFocus={() => setSel(x.chave)}
                  onChange={(e) => {
                    const v = e.target.value;
                    editar((d) => {
                      const r = achar(d.edital, x.chave);
                      if (r?.tipo === 'm') r.m.pesoTexto = v;
                    });
                  }}
                  onBlur={(e) => {
                    const v = e.currentTarget.value;
                    ctx.tocar(`peso-${x.chave}`);
                    if (pesoErro(v)) return; // o último peso válido continua salvo
                    editar((d) => {
                      const r = achar(d.edital, x.chave);
                      if (r?.tipo === 'm') r.m.peso = pesoNumero(v);
                    });
                    gravar('edital');
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    // Depois de importar, há vários pesos a preencher em seguida.
                    const proxima = edital.slice(i + 1).find((y) => pesoErro(y.pesoTexto));
                    focar(proxima ? `peso-${proxima.chave}` : 'add-assunto');
                  }}
                />
                <span className="share">{part[i] === null ? '' : `${part[i]}%`}</span>
                <input
                  type="checkbox"
                  checked={x.faixaBase}
                  aria-label={`${x.nome.trim() || 'Nova matéria'} é da faixa base`}
                  onChange={(e) => {
                    const v = e.target.checked;
                    editar((d) => {
                      const r = achar(d.edital, x.chave);
                      if (r?.tipo === 'm') r.m.faixaBase = v;
                    });
                    gravar('edital');
                  }}
                />
                <button type="button" className="x" aria-label={`Excluir ${nome}`} onClick={() => excluir(x.chave)}>
                  ×
                </button>
                <span className="err" id={`e-${x.chave}`}>
                  {mostra ? erro : ''}
                </span>
                <span className="pend">
                  {x.nome.trim() && !contarTopicos(x) && (x.chave !== m?.chave || ctx.mostrarErros) ? 'Ainda sem tópico.' : ''}
                </span>
              </div>
            );
          })}
          <div className="add">
            <button type="button" className="btn" id="add-materia" onClick={novaMateria}>
              Adicionar matéria
            </button>
          </div>
          <p className="muted small" style={{ padding: '0 14px 12px', margin: 0 }}>
            Peso é o número de questões ou de pontos no edital. Marque Base nas matérias que você quer estudar todo dia.
          </p>
        </section>

        <section className="panel tree" aria-label="Assuntos e tópicos">
          {!m ? (
            <>
              <h2>Assuntos e tópicos</h2>
              <p className="muted" style={{ margin: '8px 0 0' }}>
                Adicione a primeira matéria para abrir os assuntos dela aqui.
              </p>
            </>
          ) : (
            <>
              <h2>{m.nome.trim() || 'Nova matéria'}</h2>
              <p className="muted small" style={{ margin: '2px 0 0' }}>
                {m.assuntos.length
                  ? `${plural(m.assuntos.length, 'assunto', 'assuntos')}, ${plural(contarTopicos(m), 'tópico', 'tópicos')}. Enter cria o próximo item. Enter em um item vazio sobe um nível.`
                  : 'Nenhum assunto ainda. Comece pelo primeiro assunto do edital.'}
              </p>
              {m.assuntos.map((a) => (
                <div className="ass" key={a.chave}>
                  <div className="item" data-linha={a.chave}>
                    <Nome
                      id={`n-${a.chave}`}
                      nome={a.nome}
                      placeholder="Nome do assunto"
                      rotulo="Nome do assunto"
                      aoMudar={(v) => mudarNome(a.chave, v)}
                      aoEnter={(vazio) => {
                        if (vazio) {
                          remover(a.chave);
                          focar('add-materia');
                        } else if (a.topicos.length) novoAssunto(m.chave, a.chave);
                        else novoTopico(a.chave);
                      }}
                    />
                    <button
                      type="button"
                      className="x"
                      aria-label={`Excluir assunto ${a.nome.trim() || 'sem nome'}`}
                      onClick={() => excluir(a.chave)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="tops">
                    {a.topicos.map((t) => (
                      <div className="item" key={t.chave} data-linha={t.chave}>
                        <Nome
                          id={`n-${t.chave}`}
                          nome={t.nome}
                          placeholder="Nome do tópico"
                          rotulo={`Nome do tópico de ${a.nome.trim() || 'assunto sem nome'}`}
                          aoMudar={(v) => mudarNome(t.chave, v)}
                          aoEnter={(vazio) => {
                            if (vazio) {
                              // Nesta ordem: o assunto novo mantém a matéria sem nome em que ele entra.
                              novoAssunto(m.chave, a.chave);
                              remover(t.chave);
                            } else novoTopico(a.chave, t.chave);
                          }}
                        />
                        <button
                          type="button"
                          className="x"
                          aria-label={`Excluir tópico ${t.nome.trim() || 'sem nome'}`}
                          onClick={() => excluir(t.chave)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="link"
                      id={`add-topico-${a.chave}`}
                      data-linha={a.chave}
                      onClick={() => novoTopico(a.chave)}
                    >
                      Adicionar tópico
                    </button>
                    {!a.topicos.length && a.nome.trim() && (
                      <>
                        <br />
                        <button
                          type="button"
                          className="link"
                          onClick={() => {
                            editar((d) => {
                              const r = achar(d.edital, a.chave);
                              if (r?.tipo === 'a') r.a.topicos.push({ chave: novaChave(), nome: r.a.nome });
                            });
                            gravar('edital');
                            focar('add-assunto');
                          }}
                        >
                          O edital não subdivide: usar o assunto como tópico
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 16 }}>
                <button type="button" className="btn" id="add-assunto" onClick={() => novoAssunto(m.chave)}>
                  Adicionar assunto
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
