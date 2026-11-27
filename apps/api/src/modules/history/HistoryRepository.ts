import pg from "pg";

const { Pool } = pg;
type PoolType = InstanceType<typeof Pool>;

export type HistoryStatus = "ok" | "rejected" | "error";

export interface HistoryEntry {
  sessionId: string;
  question: string;
  generatedSql: string | null;
  explanation: string | null;
  status: HistoryStatus;
  rejectReason: string | null;
  rowsReturned: number | null;
  durationMs: number | null;
  retried: boolean;
}

export interface HistoryRecord {
  id: number;
  question: string;
  generatedSql: string | null;
  explanation: string | null;
  status: HistoryStatus;
  rejectReason: string | null;
  rowsReturned: number | null;
  durationMs: number | null;
  retried: boolean;
  createdAt: string;
  favorite: boolean;
}

interface HistoryRow {
  id: string;
  question: string;
  generated_sql: string | null;
  explanation: string | null;
  status: HistoryStatus;
  reject_reason: string | null;
  rows_returned: number | null;
  duration_ms: number | null;
  retried: boolean;
  created_at: Date;
  favorite: boolean;
}

function mapRow(row: HistoryRow): HistoryRecord {
  return {
    id: Number(row.id),
    question: row.question,
    generatedSql: row.generated_sql,
    explanation: row.explanation,
    status: row.status,
    rejectReason: row.reject_reason,
    rowsReturned: row.rows_returned,
    durationMs: row.duration_ms,
    retried: row.retried,
    createdAt: row.created_at.toISOString(),
    favorite: row.favorite,
  };
}

export class HistoryRepository {
  private readonly pool: PoolType;

  constructor(options: { connectionString: string }) {
    this.pool = new Pool({
      connectionString: options.connectionString,
      max: 4,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 2_000,
      application_name: "askdb-history",
    });
  }

  async save(entry: HistoryEntry): Promise<number> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO app.query_history
        (session_id, question, generated_sql, explanation, status, reject_reason,
         rows_returned, duration_ms, retried)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        entry.sessionId,
        entry.question,
        entry.generatedSql,
        entry.explanation,
        entry.status,
        entry.rejectReason,
        entry.rowsReturned,
        entry.durationMs,
        entry.retried,
      ],
    );

    return Number(result.rows[0]?.id);
  }

  async list(sessionId: string, limit: number, offset: number): Promise<HistoryRecord[]> {
    const result = await this.pool.query<HistoryRow>(
      `SELECT h.id, h.question, h.generated_sql, h.explanation, h.status,
              h.reject_reason, h.rows_returned, h.duration_ms, h.retried, h.created_at,
              (f.id IS NOT NULL) AS favorite
       FROM app.query_history h
       LEFT JOIN app.favorites f
         ON f.history_id = h.id AND f.session_id = h.session_id
       WHERE h.session_id = $1
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT $2 OFFSET $3`,
      [sessionId, limit, offset],
    );

    return result.rows.map(mapRow);
  }

  async setFavorite(sessionId: string, historyId: number, favorite: boolean): Promise<boolean> {
    if (favorite) {
      await this.pool.query(
        `INSERT INTO app.favorites (session_id, history_id)
         VALUES ($1, $2)
         ON CONFLICT (session_id, history_id) DO NOTHING`,
        [sessionId, historyId],
      );
    } else {
      await this.pool.query("DELETE FROM app.favorites WHERE session_id = $1 AND history_id = $2", [
        sessionId,
        historyId,
      ]);
    }
    return favorite;
  }

  async listFavorites(sessionId: string): Promise<HistoryRecord[]> {
    const result = await this.pool.query<HistoryRow>(
      `SELECT h.id, h.question, h.generated_sql, h.explanation, h.status,
              h.reject_reason, h.rows_returned, h.duration_ms, h.retried, h.created_at,
              TRUE AS favorite
       FROM app.favorites f
       JOIN app.query_history h ON h.id = f.history_id
       WHERE f.session_id = $1
       ORDER BY f.created_at DESC`,
      [sessionId],
    );

    return result.rows.map(mapRow);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
