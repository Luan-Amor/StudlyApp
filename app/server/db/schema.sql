-- Esquema do Studly, versão 8.
-- Contrato: _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
-- Aplicado na abertura do banco; todo comando é idempotente (IF NOT EXISTS / OR IGNORE).
-- Coluna nova em tabela que já existe entra também em MIGRACOES (open.ts).
-- Datas: 'AAAA-MM-DD'. Data e hora: ISO 8601 local, 'AAAA-MM-DDTHH:MM:SS'.
-- INV-12: nenhuma tabela ou coluna guarda leitura automática do QConcursos;
-- os resultados entram só por registro manual.

-- Edital em árvore: matéria -> assunto -> tópico ---------------------------
-- retirado_em: data e hora em que o item saiu do edital. Nulo = está no edital. O item é
-- guardado se tem registro, bloco ou item guardado abaixo dele; sem isso, é apagado ao
-- salvar o edital. Telas e regras só leem itens com retirado_em nulo.

CREATE TABLE IF NOT EXISTS materia (
  id          INTEGER PRIMARY KEY,
  nome        TEXT    NOT NULL,
  -- Peso no edital. Nulo enquanto o usuário não informar um valor válido
  -- (o primeiro acesso salva campo a campo).
  peso        REAL    CHECK (peso IS NULL OR peso > 0),
  -- 1 = faixa base (doses diárias); 0 = faixa específica (rotação no ciclo).
  faixa_base  INTEGER NOT NULL DEFAULT 0 CHECK (faixa_base IN (0, 1)),
  ordem       INTEGER NOT NULL,
  retirado_em TEXT
);

CREATE TABLE IF NOT EXISTS assunto (
  id          INTEGER PRIMARY KEY,
  materia_id  INTEGER NOT NULL REFERENCES materia(id) ON DELETE CASCADE,
  nome        TEXT    NOT NULL,
  ordem       INTEGER NOT NULL,
  retirado_em TEXT
);
CREATE INDEX IF NOT EXISTS assunto_materia ON assunto(materia_id);

CREATE TABLE IF NOT EXISTS topico (
  id          INTEGER PRIMARY KEY,
  assunto_id  INTEGER NOT NULL REFERENCES assunto(id) ON DELETE CASCADE,
  nome        TEXT    NOT NULL,
  ordem       INTEGER NOT NULL,
  retirado_em TEXT
);
CREATE INDEX IF NOT EXISTS topico_assunto ON topico(assunto_id);

-- Data da prova: linha única ------------------------------------------------

CREATE TABLE IF NOT EXISTS prova (
  id    INTEGER PRIMARY KEY CHECK (id = 1),
  data  TEXT    -- 'AAAA-MM-DD'; nula enquanto não informada
);

-- Estado do cadastro: linha única ------------------------------------------

CREATE TABLE IF NOT EXISTS cadastro (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  -- Nulo = cadastro não concluído (o app abre no passo 1).
  concluido_em  TEXT
);
INSERT OR IGNORE INTO cadastro (id, concluido_em) VALUES (1, NULL);

-- Semana-tipo ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS faixa_horario (
  id          INTEGER PRIMARY KEY,
  tipo        TEXT    NOT NULL CHECK (tipo IN ('trabalho', 'curso', 'sono')),
  -- 0 = domingo ... 6 = sábado. A faixa pertence ao dia em que começa.
  dia_semana  INTEGER NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  -- Minutos desde 00:00 (0..1439).
  inicio_min  INTEGER NOT NULL CHECK (inicio_min BETWEEN 0 AND 1439),
  -- fim_min < inicio_min: a faixa termina no dia seguinte (ex.: sono 23:00-07:00).
  -- fim_min = inicio_min é recusado; terminar à meia-noite grava fim_min = 0.
  fim_min     INTEGER NOT NULL CHECK (fim_min BETWEEN 0 AND 1439),
  CHECK (fim_min <> inicio_min)
);
CREATE INDEX IF NOT EXISTS faixa_horario_dia ON faixa_horario(dia_semana);

-- Limite de estudo de cada dia da semana. Sem linha = ainda não informado.
CREATE TABLE IF NOT EXISTS limite_dia (
  -- 0 = domingo ... 6 = sábado.
  dia_semana  INTEGER PRIMARY KEY CHECK (dia_semana BETWEEN 0 AND 6),
  -- 0 = dia sem estudo.
  minutos     INTEGER NOT NULL CHECK (minutos BETWEEN 0 AND 1440)
);

-- Ciclo de estudos (épico 2) ------------------------------------------------

-- Um ciclo por linha; o de maior id é o atual.
CREATE TABLE IF NOT EXISTS ciclo (
  id            INTEGER PRIMARY KEY,
  -- Maior registro_bloco.id quando o ciclo foi gerado (0 = nenhum). Registro
  -- posterior só muda a prioridade no ciclo seguinte.
  registro_ate  INTEGER NOT NULL CHECK (registro_ate >= 0),
  -- Maior bloco_planejado.id antes de criar os blocos do ciclo: corrigir o registro que
  -- o gerou devolve os mesmos blocos. 0 = não se sabe; uma edição que refaz o ciclo o zera.
  bloco_ate     INTEGER NOT NULL DEFAULT 0 CHECK (bloco_ate >= 0)
);

CREATE TABLE IF NOT EXISTS bloco_planejado (
  id           INTEGER PRIMARY KEY,
  faixa        TEXT    NOT NULL CHECK (faixa IN ('base', 'especifica')),
  materia_id   INTEGER NOT NULL REFERENCES materia(id) ON DELETE CASCADE,
  assunto_id   INTEGER REFERENCES assunto(id) ON DELETE SET NULL,
  atividade    TEXT    NOT NULL
               CHECK (atividade IN ('questoes', 'resumo', 'revisao', 'leitura', 'aula')),
  duracao_min  INTEGER NOT NULL CHECK (duracao_min > 0),
  -- Posição no ciclo. INV-9: bloco não feito não sai da sequência.
  ordem        INTEGER NOT NULL,
  estado       TEXT    NOT NULL DEFAULT 'pendente'
               CHECK (estado IN ('pendente', 'em_andamento', 'feito')),
  -- Dia planejado, 'AAAA-MM-DD'. Nulo = na sequência, mas sem dia até a prova.
  dia          TEXT,
  -- Minutos iniciais de leitura ou resumo; > 0 = assunto novo.
  leitura_min  INTEGER NOT NULL DEFAULT 0 CHECK (leitura_min >= 0),
  -- Ciclo a que o bloco pertence. Bloco da base que sobra passa para o ciclo seguinte.
  ciclo_id     INTEGER REFERENCES ciclo(id),
  -- Início do bloco, data e hora local. Nulo enquanto pendente, e em bloco posto
  -- em andamento sem a hora: o app não inventa uma.
  iniciado_em  TEXT
);
CREATE INDEX IF NOT EXISTS bloco_planejado_ordem ON bloco_planejado(ordem);

-- Registro de fim de bloco (épico 4) ---------------------------------------

CREATE TABLE IF NOT EXISTS registro_bloco (
  id                 INTEGER PRIMARY KEY,
  bloco_id           INTEGER REFERENCES bloco_planejado(id) ON DELETE SET NULL,
  assunto_id         INTEGER NOT NULL REFERENCES assunto(id) ON DELETE RESTRICT,
  topico_id          INTEGER REFERENCES topico(id) ON DELETE RESTRICT,
  atividade          TEXT    NOT NULL
                     CHECK (atividade IN ('questoes', 'resumo', 'revisao', 'leitura', 'aula')),
  -- INV-10: ativo = questões, resumo, revisão; passivo = leitura, aula.
  tempo_tipo         TEXT    NOT NULL CHECK (tempo_tipo IN ('ativo', 'passivo')),
  iniciado_em        TEXT    NOT NULL,
  minutos            INTEGER NOT NULL CHECK (minutos >= 0),
  -- Revisão: questões erradas refeitas. Não decidem nada (INV-3).
  refeitas           INTEGER NOT NULL DEFAULT 0 CHECK (refeitas >= 0),
  refeitas_certas    INTEGER NOT NULL DEFAULT 0 CHECK (refeitas_certas BETWEEN 0 AND refeitas),
  -- Questões novas: as únicas que decidem (INV-3, INV-4, INV-5).
  novas              INTEGER NOT NULL DEFAULT 0 CHECK (novas >= 0),
  novas_certas       INTEGER NOT NULL DEFAULT 0 CHECK (novas_certas BETWEEN 0 AND novas),
  -- Acertos marcados como chute antes do gabarito (INV-1: contam como erro).
  novas_chutes       INTEGER NOT NULL DEFAULT 0 CHECK (novas_chutes BETWEEN 0 AND novas_certas),
  -- Acertos com consulta (não são acerto limpo, INV-2).
  novas_consultadas  INTEGER NOT NULL DEFAULT 0
                     CHECK (novas_consultadas >= 0 AND novas_chutes + novas_consultadas <= novas_certas),
  -- 0 = contado pelo cronômetro e aceito sem mudança; 1 = informado ou mudado à mão, e todo registro
  -- sem cronômetro.
  ajustado           INTEGER NOT NULL DEFAULT 0 CHECK (ajustado IN (0, 1)),
  CHECK (
    (atividade IN ('questoes', 'resumo', 'revisao') AND tempo_tipo = 'ativo') OR
    (atividade IN ('leitura', 'aula') AND tempo_tipo = 'passivo')
  )
);
CREATE INDEX IF NOT EXISTS registro_bloco_assunto ON registro_bloco(assunto_id);
CREATE INDEX IF NOT EXISTS registro_bloco_topico ON registro_bloco(topico_id);
CREATE INDEX IF NOT EXISTS registro_bloco_inicio ON registro_bloco(iniciado_em);

-- Caderno de erros (épico 6) -----------------------------------------------

-- O caderno é calculado de registro_bloco (shared/caderno.ts). Aqui fica só onde termina o histórico:
-- o maior registro_bloco.id quando o caderno foi ligado (0 = nenhum). Linha única.
CREATE TABLE IF NOT EXISTS caderno (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  registro_ate  INTEGER NOT NULL CHECK (registro_ate >= 0)
);
INSERT OR IGNORE INTO caderno (id, registro_ate) SELECT 1, COALESCE(MAX(id), 0) FROM registro_bloco;

-- Sem uso: nunca foi preenchida, e continua aqui porque a migração não apaga nada.
CREATE TABLE IF NOT EXISTS caderno_erro (
  id               INTEGER PRIMARY KEY,
  assunto_id       INTEGER NOT NULL REFERENCES assunto(id) ON DELETE CASCADE,
  -- Degraus da revisão: 1 -> 7 -> 30 dias (INV-6).
  degrau           INTEGER NOT NULL DEFAULT 1 CHECK (degrau IN (1, 7, 30)),
  proxima_revisao  TEXT    NOT NULL,  -- 'AAAA-MM-DD'
  entrou_em        TEXT    NOT NULL,
  -- Nulo = assunto ainda no caderno.
  saiu_em          TEXT
);
-- Um assunto está no caderno no máximo uma vez por vez.
CREATE UNIQUE INDEX IF NOT EXISTS caderno_erro_aberto
  ON caderno_erro(assunto_id) WHERE saiu_em IS NULL;
CREATE INDEX IF NOT EXISTS caderno_erro_proxima ON caderno_erro(proxima_revisao);

-- Cronômetro do bloco (épico 7) ---------------------------------------------
-- Só fatos: o tempo contado sai do início, das pausas e da duração do bloco (shared/cronometro.ts).
-- Pausa nunca entra em registro_bloco (INV-10).

CREATE TABLE IF NOT EXISTS cronometro (
  id           INTEGER PRIMARY KEY,
  -- Nulo se o bloco foi apagado depois de registrado.
  bloco_id     INTEGER REFERENCES bloco_planejado(id) ON DELETE SET NULL,
  -- O mesmo de bloco_planejado e de registro_bloco: junto com o bloco, identifica a sessão.
  iniciado_em  TEXT    NOT NULL,
  modo         TEXT    NOT NULL CHECK (modo IN ('simples', 'pomodoro')),
  -- Minutos de foco e de pausa usados; nulos no modo simples.
  foco_min     INTEGER CHECK (foco_min > 0),
  pausa_min    INTEGER CHECK (pausa_min > 0),
  -- Último uso conhecido do computador.
  sinal_em     TEXT    NOT NULL,
  -- Quando o registro parou o cronômetro. Com o bloco de novo em andamento, espera "Continuar" (D89).
  parado_em    TEXT,
  CHECK ((modo = 'pomodoro') = (foco_min IS NOT NULL) AND (foco_min IS NULL) = (pausa_min IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS cronometro_sessao ON cronometro(bloco_id, iniciado_em);

CREATE TABLE IF NOT EXISTS pausa (
  id             INTEGER PRIMARY KEY,
  cronometro_id  INTEGER NOT NULL REFERENCES cronometro(id) ON DELETE CASCADE,
  tipo           TEXT    NOT NULL CHECK (tipo IN ('manual', 'inatividade', 'pomodoro')),
  inicio_em      TEXT    NOT NULL,
  fim_em         TEXT,   -- Nulo = pausa aberta.
  -- 1 = "Eu estava estudando": o tempo voltou a contar.
  devolvida      INTEGER NOT NULL DEFAULT 0 CHECK (devolvida IN (0, 1)),
  CHECK (fim_em IS NULL OR fim_em >= inicio_em),
  CHECK (devolvida = 0 OR (tipo = 'inatividade' AND fim_em IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS pausa_cronometro ON pausa(cronometro_id);
CREATE UNIQUE INDEX IF NOT EXISTS pausa_aberta ON pausa(cronometro_id) WHERE fim_em IS NULL;
