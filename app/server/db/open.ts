import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

/** Versão do esquema gravada em PRAGMA user_version. */
export const SCHEMA_VERSION = 7;

/**
 * O que schema.sql não alcança num banco que já existe (colunas novas), por versão de chegada.
 * Só acrescenta: nenhum dado é alterado ou apagado.
 */
const MIGRACOES: Record<number, string> = {
  2: `ALTER TABLE bloco_planejado ADD COLUMN dia TEXT;
      ALTER TABLE bloco_planejado ADD COLUMN leitura_min INTEGER NOT NULL DEFAULT 0 CHECK (leitura_min >= 0);`,
  // Os blocos que já existiam formam o primeiro ciclo.
  3: `ALTER TABLE bloco_planejado ADD COLUMN ciclo_id INTEGER REFERENCES ciclo(id);
      INSERT INTO ciclo (id, registro_ate)
        SELECT 1, COALESCE((SELECT MAX(id) FROM registro_bloco), 0) WHERE EXISTS (SELECT 1 FROM bloco_planejado);
      UPDATE bloco_planejado SET ciclo_id = 1;`,
  4: 'ALTER TABLE bloco_planejado ADD COLUMN iniciado_em TEXT;',
  5: `ALTER TABLE materia ADD COLUMN retirado_em TEXT;
      ALTER TABLE assunto ADD COLUMN retirado_em TEXT;
      ALTER TABLE topico ADD COLUMN retirado_em TEXT;`,
  6: 'ALTER TABLE ciclo ADD COLUMN bloco_ate INTEGER NOT NULL DEFAULT 0 CHECK (bloco_ate >= 0);',
};
/** Migração → versão em que nasceu a tabela que ela altera. Em banco mais antigo, schema.sql acabou de criá-la completa. */
const TABELA_DESDE: Record<number, number> = { 6: 3 };

const SCHEMA_PATH = join(import.meta.dirname, 'schema.sql');

/**
 * Onde fica o arquivo de dados:
 * STUDLY_DB, se definido; senão $XDG_DATA_HOME/studlyapp/studly.db
 * (padrão ~/.local/share/studlyapp/studly.db).
 */
export function resolveDbPath(env: NodeJS.ProcessEnv = process.env): string {
  if (env.STUDLY_DB) return env.STUDLY_DB;
  const dataHome = env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
  return join(dataHome, 'studlyapp', 'studly.db');
}

/**
 * Abre (ou cria vazio) o arquivo de dados e aplica o esquema.
 * Rodar de novo sobre um banco existente não apaga nada.
 */
export function openDb(path: string = resolveDbPath()): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  // busy_timeout: espera a gravação de outro processo em vez de falhar na hora.
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

  const current = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  if (current > SCHEMA_VERSION) {
    db.close();
    throw new Error(
      `O arquivo de dados ${path} é de uma versão mais nova do app (esquema ${current}; este app conhece até ${SCHEMA_VERSION}).`,
    );
  }

  db.exec('BEGIN');
  try {
    db.exec(readFileSync(SCHEMA_PATH, 'utf8'));
    // Versão 0 = arquivo novo: o esquema acima já o criou completo.
    if (current > 0) {
      for (let v = current + 1; v <= SCHEMA_VERSION; v++) {
        if (MIGRACOES[v] && current >= (TABELA_DESDE[v] ?? 0)) db.exec(MIGRACOES[v]);
      }
    }
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    db.close();
    throw err;
  }
  return db;
}

/** Roda `fn` numa transação: ou tudo é gravado, ou nada. Não aninha. */
export function transacao<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function schemaVersion(db: DatabaseSync): number {
  return (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
}
