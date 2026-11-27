import pg from "pg";
import type { PoolClient } from "pg";

const { Pool } = pg;
type PoolType = InstanceType<typeof Pool>;

export interface ColumnInfo {
  name: string;
  type: "text" | "number" | "boolean" | "date" | "json" | "unknown";
}

export interface QueryResult {
  columns: ColumnInfo[];
  rows: unknown[][];
  truncated: boolean;
  durationMs: number;
}

export interface ExecutorOptions {
  connectionString: string;
  timeoutMs: number;
  maxRows: number;
}

export class QueryTimeoutError extends Error {
  constructor() {
    super("La consulta superó el tiempo máximo permitido.");
    this.name = "QueryTimeoutError";
  }
}

export class QueryExecutionError extends Error {
  override readonly cause?: unknown;
  readonly detail?: string;

  constructor(cause?: unknown) {
    super("No se pudo ejecutar la consulta.");
    this.name = "QueryExecutionError";
    this.cause = cause;
    this.detail = cause instanceof Error ? cause.message : undefined;
  }
}

const TYPE_BY_OID: Record<number, ColumnInfo["type"]> = {
  16: "boolean",
  20: "number",
  21: "number",
  23: "number",
  25: "text",
  114: "json",
  700: "number",
  701: "number",
  1042: "text",
  1043: "text",
  1082: "date",
  1083: "text",
  1114: "date",
  1184: "date",
  1266: "text",
  1700: "number",
  2950: "text",
  3802: "json",
};

function mapType(oid: number): ColumnInfo["type"] {
  return TYPE_BY_OID[oid] ?? "unknown";
}

function isTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === "57014";
}

/**
 * Ejecuta SQL ya validado con defensa en profundidad:
 * - conexión con el rol de solo lectura
 * - transacción de solo lectura
 * - statement_timeout local
 * - límite de filas (se piden maxRows + 1 para detectar truncamiento)
 * - ROLLBACK siempre
 */
export class QueryExecutor {
  private readonly pool: PoolType;
  private readonly timeoutMs: number;
  private readonly maxRows: number;

  constructor(options: ExecutorOptions) {
    this.timeoutMs = Math.trunc(options.timeoutMs);
    this.maxRows = Math.trunc(options.maxRows);
    this.pool = new Pool({
      connectionString: options.connectionString,
      max: 4,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 2_000,
      application_name: "askdb-api",
    });
  }

  async run(sql: string): Promise<QueryResult> {
    const client: PoolClient = await this.pool.connect();
    const startedAt = performance.now();

    try {
      await client.query("BEGIN TRANSACTION READ ONLY");
      await client.query(`SET LOCAL statement_timeout = ${this.timeoutMs}`);

      const wrapped = `SELECT * FROM (${sql}) AS askdb_result LIMIT ${this.maxRows + 1}`;
      const result = await client.query({ text: wrapped, rowMode: "array" });

      const durationMs = Math.round(performance.now() - startedAt);
      const allRows = result.rows as unknown[][];

      return {
        columns: result.fields.map((field) => ({
          name: field.name,
          type: mapType(field.dataTypeID),
        })),
        rows: allRows.slice(0, this.maxRows),
        truncated: allRows.length > this.maxRows,
        durationMs,
      };
    } catch (error) {
      if (isTimeoutError(error)) throw new QueryTimeoutError();
      throw new QueryExecutionError(error);
    } finally {
      await client.query("ROLLBACK").catch(() => undefined);
      client.release();
    }
  }

  async ping(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
