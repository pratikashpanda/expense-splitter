import oracledb from "oracledb";
import { config } from "./config.js";

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

let pool: oracledb.Pool | undefined;

export async function initPool() {
  pool = await oracledb.createPool({
    user: config.DB_USER,
    password: config.APP_USER_PASSWORD,
    connectString: config.DB_CONNECT_STRING,
    poolMin: 1,
    poolMax: 10,
  });
}

export async function closePool() {
  await pool?.close(10);
}

// Pass actorId on audited writes: the audit triggers record it as the person
// who made the change. It is reset on every call, because pooled connections are
// reused and must not carry over the previous user.
export async function withConnection<T>(
  fn: (conn: oracledb.Connection) => Promise<T>,
  actorId?: number,
): Promise<T> {
  if (!pool) throw new Error("DB pool not initialized");
  const conn = await pool.getConnection();
  try {
    conn.clientId = actorId === undefined ? "" : String(actorId);
    return await fn(conn);
  } finally {
    conn.close();
  }
}

export const isUniqueViolation = (err: unknown): boolean =>
  (err as { errorNum?: number })?.errorNum === 1;

// Runs multiple sql statements on one connection and commits only if all succeed or else rollbacks
export async function withTransaction<T>(
  fn: (conn: oracledb.Connection) => Promise<T>,
): Promise<T> {
  return withConnection(async (conn) => {
    try {
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    }
  });
}
