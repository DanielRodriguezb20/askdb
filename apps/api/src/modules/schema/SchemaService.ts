import pg from "pg";

const { Pool } = pg;
type PoolType = InstanceType<typeof Pool>;

export interface SchemaColumn {
  name: string;
  type: string;
  nullable: boolean;
  comment: string | null;
}

export interface SchemaTable {
  schema: string;
  name: string;
  comment: string | null;
  columns: SchemaColumn[];
}

export interface SchemaSnapshot {
  text: string;
  tables: SchemaTable[];
  loadedAt: number;
}

interface SchemaRow {
  table_name: string;
  table_comment: string | null;
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_comment: string | null;
}

const SCHEMA_QUERY = `
  SELECT
    c.table_name,
    obj_description(format('%I.%I', c.table_schema, c.table_name)::regclass, 'pg_class') AS table_comment,
    c.column_name,
    c.data_type,
    c.is_nullable,
    col_description(format('%I.%I', c.table_schema, c.table_name)::regclass, c.ordinal_position) AS column_comment
  FROM information_schema.columns c
  WHERE c.table_schema = 'retail'
  ORDER BY c.table_name, c.ordinal_position
`;

export function renderSchemaText(tables: SchemaTable[]): string {
  const lines: string[] = ["Esquema retail. Los montos están en soles (S/).", ""];

  for (const table of tables) {
    lines.push(`Tabla ${table.schema}.${table.name}${table.comment ? ` — ${table.comment}` : ""}`);
    for (const column of table.columns) {
      const nullable = column.nullable ? "" : " NOT NULL";
      const comment = column.comment ? ` — ${column.comment}` : "";
      lines.push(`  ${column.name} ${column.type}${nullable}${comment}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}

export class SchemaService {
  private readonly pool: PoolType;
  private readonly ttlMs: number;
  private cache: SchemaSnapshot | null = null;

  constructor(options: { connectionString: string; ttlMs?: number }) {
    this.ttlMs = options.ttlMs ?? 5 * 60_000;
    this.pool = new Pool({
      connectionString: options.connectionString,
      max: 1,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 2_000,
      application_name: "askdb-schema",
    });
  }

  async getSchema(force = false): Promise<SchemaSnapshot> {
    const now = Date.now();
    if (!force && this.cache && now - this.cache.loadedAt < this.ttlMs) {
      return this.cache;
    }

    const result = await this.pool.query<SchemaRow>(SCHEMA_QUERY);
    const byTable = new Map<string, SchemaTable>();

    for (const row of result.rows) {
      const table = byTable.get(row.table_name) ?? {
        schema: "retail",
        name: row.table_name,
        comment: row.table_comment,
        columns: [],
      };
      table.columns.push({
        name: row.column_name,
        type: row.data_type,
        nullable: row.is_nullable === "YES",
        comment: row.column_comment,
      });
      byTable.set(row.table_name, table);
    }

    const tables = [...byTable.values()].sort((a, b) => a.name.localeCompare(b.name));
    const snapshot: SchemaSnapshot = {
      tables,
      text: renderSchemaText(tables),
      loadedAt: now,
    };

    this.cache = snapshot;
    return snapshot;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
