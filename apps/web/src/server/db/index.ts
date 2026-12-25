import { mkdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { Pool } from "pg";

const schema = `
CREATE TABLE IF NOT EXISTS accounts(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
 email TEXT UNIQUE, password TEXT, scope TEXT NOT NULL, profile TEXT, updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
 token TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expiry TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS offers(
 id TEXT PRIMARY KEY, seller TEXT NOT NULL REFERENCES accounts(id),
 buyer TEXT NOT NULL REFERENCES accounts(id), payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_rooms(
 id TEXT PRIMARY KEY, buyer TEXT NOT NULL, supplier TEXT NOT NULL,
 created TEXT NOT NULL, updated TEXT NOT NULL,
 UNIQUE(buyer, supplier)
);
CREATE TABLE IF NOT EXISTS chat_messages(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES chat_rooms(id),
 sender TEXT NOT NULL, role TEXT NOT NULL, body TEXT NOT NULL,
 created TEXT NOT NULL, read_at TEXT NOT NULL DEFAULT '',
 simulated TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS chat_messages_room ON chat_messages(room, created);
CREATE TABLE IF NOT EXISTS deals(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES chat_rooms(id),
 buyer TEXT NOT NULL, supplier TEXT NOT NULL, status TEXT NOT NULL,
 buyer_agreed TEXT NOT NULL DEFAULT '', supplier_agreed TEXT NOT NULL DEFAULT '',
 created TEXT NOT NULL, updated TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS deals_room ON deals(room);
CREATE TABLE IF NOT EXISTS reviews(
 id TEXT PRIMARY KEY, deal TEXT NOT NULL UNIQUE REFERENCES deals(id),
 room TEXT NOT NULL, buyer TEXT NOT NULL, supplier TEXT NOT NULL,
 counterpart TEXT NOT NULL, rating INTEGER NOT NULL, body TEXT NOT NULL,
 created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reviews_supplier ON reviews(supplier);
CREATE TABLE IF NOT EXISTS chatbot_usage(
 subject TEXT PRIMARY KEY, count INTEGER NOT NULL, updated TEXT NOT NULL
);
`;
type Row = Record<string, string>;
export type Query = (sql: string, ...params: string[]) => Promise<Row[]>;

interface Store {
  tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
  ro: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
}

async function initialize(): Promise<Store> {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.STORAGE_DATABASE_URL ||
    process.env.NEON_DATABASE_URL;
  if (url) {
    const isLocal = /localhost|127\.0\.0\.1/i.test(url);
    const disableSsl = /sslmode=disable/i.test(url);
    const pool = new Pool({
      connectionString: url,
      max: process.env.VERCEL ? 5 : 10,
      ssl: isLocal || disableSsl ? undefined : { rejectUnauthorized: false },
    });
    await pool.query(schema);
    const directQuery: Query = async (sql, ...args) => {
      let i = 0;
      return (
        await pool.query(
          sql.replace(/\?/g, () => "$" + ++i),
          args,
        )
      ).rows;
    };
    return {
      // Lock-free read path: eliminates BEGIN / pg_advisory_xact_lock / COMMIT
      // round-trips and allows parallel SELECT queries on Neon Postgres.
      ro: (fn) => fn(directQuery),
      tx: async <T>(fn: (q: Query) => Promise<T>) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          // Serialize mutating workspace operations across app instances.
          await client.query("SELECT pg_advisory_xact_lock(2871521)");
          const result = await fn(async (sql, ...args) => {
            let i = 0;
            return (
              await client.query(
                sql.replace(/\?/g, () => "$" + ++i),
                args,
              )
            ).rows;
          });
          await client.query("COMMIT");
          return result;
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      },
    };
  }
  const { DatabaseSync } = await import("node:sqlite");
  const baseDir = process.env.VERCEL
    ? tmpdir()
    : process.env.LOCALAPPDATA || homedir();
  const folder = join(baseDir, "EXPORTARA");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(folder, "workspace.sqlite"));
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;" + schema);
  let queue = Promise.resolve();
  const sqliteQuery: Query = async (sql, ...args) =>
    db.prepare(sql).all(...args) as Row[];
  return {
    ro: <T>(fn: (q: Query) => Promise<T>) => {
      const task = queue.then(() => fn(sqliteQuery));
      queue = task.then(
        () => {},
        () => {},
      );
      return task;
    },
    tx: <T>(fn: (q: Query) => Promise<T>) => {
      const task = queue.then(async () => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const result = await fn(sqliteQuery);
          db.exec("COMMIT");
          return result;
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      });
      queue = task.then(
        () => {},
        () => {},
      );
      return task;
    },
  };
}
const shared = globalThis as typeof globalThis & {
  exportStore?: ReturnType<typeof initialize>;
};
async function getStore(): Promise<Store> {
  return (shared.exportStore ??= initialize().catch((e) => {
    shared.exportStore = undefined;
    throw e;
  }));
}
export async function transaction<T>(fn: (q: Query) => Promise<T>) {
  return (await getStore()).tx(fn);
}
export async function readOnly<T>(fn: (q: Query) => Promise<T>) {
  return (await getStore()).ro(fn);
}
