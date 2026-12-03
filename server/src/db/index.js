import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import config from '../config/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;

let pgPool = null;
let pgliteInstance = null;
let initPromise = null;

async function createDb() {
  if (config.databaseUrl) {
    const pool = new Pool({
      connectionString: config.databaseUrl,
      ssl:
        config.databaseUrl.includes('supabase') || config.nodeEnv === 'production'
          ? { rejectUnauthorized: false }
          : false,
    });
    await pool.query('SELECT 1');
    pgPool = pool;
    console.log('[DB] Connected to external PostgreSQL / Supabase');
  } else {
    fs.mkdirSync(config.pgDataDir, { recursive: true });
    pgliteInstance = new PGlite(config.pgDataDir);
    await pgliteInstance.waitReady;
    console.log(`[DB] Connected to embedded PostgreSQL (PGlite) at ${config.pgDataDir}`);
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
  if (pgPool) {
    await pgPool.query(schemaSql);
  } else {
    await pgliteInstance.exec(schemaSql);
  }
}

export async function initDb() {
  if (!initPromise) {
    initPromise = createDb().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function query(text, params = []) {
  await initDb();
  if (pgPool) {
    return pgPool.query(text, params);
  }
  return pgliteInstance.query(text, params);
}

export async function withTransaction(fn) {
  await initDb();
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    return pgliteInstance.transaction(async (tx) => {
      return fn({
        query: (sql, params = []) => tx.query(sql, params),
      });
    });
  }
}

export async function closeDb() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
  initPromise = null;
}

export default { initDb, query, withTransaction, closeDb };
